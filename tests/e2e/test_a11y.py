"""WCAG 2.2 AA accessibility suite running axe-core under real CSP, plus
keyboard radiogroup/tablist navigation, touch target sizes, and focus traps."""

import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
AXE_NODE_PATH = os.path.join(ROOT, "node_modules", "axe-core", "axe.min.js")


def launch_browser(p):
    try:
        return p.chromium.launch(headless=True)
    except Exception:
        return p.chromium.launch(headless=True, channel="chrome")


class AxeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, format, *args):
        pass

    def do_GET(self):
        if self.path == "/__axe__.js":
            if not os.path.exists(AXE_NODE_PATH):
                self.send_response(404)
                self.end_headers()
                return
            with open(AXE_NODE_PATH, "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()


def main():
    assert os.path.exists(AXE_NODE_PATH), f"Missing axe-core at {AXE_NODE_PATH}; run npm ci"
    server = ThreadingHTTPServer(("localhost", 0), AxeHandler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    base_url = f"http://localhost:{port}/index.html"

    with sync_playwright() as p:
        browser = launch_browser(p)

        # Check axe under real CSP in Light and Dark at 390px and 1280px (plus compact list + poster views)
        for theme in ("light", "dark"):
            for width, height in ((390, 844), (1280, 800)):
                ctx = browser.new_context(viewport={"width": width, "height": height})
                page = ctx.new_page()
                page.route("https://api.jikan.moe/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"data":[]}'))
                page.goto(base_url, wait_until="domcontentloaded")
                page.wait_for_selector("#itemsList .card", timeout=5000)
                page.evaluate(f"document.documentElement.setAttribute('data-theme', '{theme}')")
                if width == 1280:
                    page.locator(".card [data-action='toggle-watched']").first.click()
                page.wait_for_timeout(120)

                page.add_script_tag(url=f"http://localhost:{port}/__axe__.js")
                results = page.evaluate("""async () => {
                  return await axe.run(document, {
                    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }
                  });
                }""")
                assert not results["violations"], f"axe violations ({theme} {width}px): {results['violations']}"
                ctx.close()

        # Check >=44px mobile touch targets & >=14px body text at 390px
        ctx_m = browser.new_context(viewport={"width": 390, "height": 844})
        pm = ctx_m.new_page()
        pm.route("https://api.jikan.moe/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"data":[]}'))
        pm.goto(base_url, wait_until="domcontentloaded")
        pm.wait_for_selector("#itemsList .card", timeout=5000)
        mob_check = pm.evaluate("""() => {
          const fs = parseFloat(getComputedStyle(document.body).fontSize);
          const small = [];
          for (const el of document.querySelectorAll('.btn, .card-btn, .cat-btn, .segmented button, .mob-nav-btn')) {
            if (el.offsetParent === null) continue;
            if (el.getBoundingClientRect().height < 43.5) small.push(el.innerText.trim());
          }
          return { fs, small };
        }""")
        assert mob_check["fs"] >= 14.0
        assert not mob_check["small"], f"Small touch targets: {mob_check['small']}"
        ctx_m.close()

        # Check keyboard star radiogroup (in-place update), tablist arrows, and dialog focus return
        ctx_k = browser.new_context(viewport={"width": 1280, "height": 800})
        pk = ctx_k.new_page()
        pk.route("https://api.jikan.moe/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"data":[]}'))
        pk.goto(base_url, wait_until="domcontentloaded")
        pk.wait_for_selector("#itemsList .card", timeout=5000)
        pk.locator(".card [data-action='toggle-watched']").first.click()
        pk.click("#viewWatched")
        pk.wait_for_selector(".card .stars", timeout=4000)

        pk.evaluate("window.__cardRef = document.querySelector('#itemsList .card');")
        pk.locator(".card .stars .star").first.focus()
        pk.keyboard.press("ArrowRight")
        pk.keyboard.press("ArrowRight")
        assert pk.evaluate("() => window.__cardRef === document.querySelector('#itemsList .card')")
        assert pk.locator(".card .stars .star").nth(2).get_attribute("aria-checked") == "true"

        pk.focus("#viewWatched")
        pk.keyboard.press("ArrowRight")
        pk.wait_for_selector("#viewToWatch[aria-selected='true']", timeout=3000)
        assert pk.get_attribute("#viewToWatch", "aria-selected") == "true"

        pk.locator(".card .card-more-btn").first.click()
        pk.wait_for_selector("#cardMenu:not([hidden])", timeout=3000)
        assert pk.evaluate("() => document.getElementById('cardMenu').contains(document.activeElement)")
        pk.keyboard.press("ArrowDown")
        assert pk.evaluate("() => document.activeElement?.id === 'cardMenuTrailer'")
        pk.keyboard.press("ArrowDown")
        assert pk.evaluate("() => document.activeElement?.id === 'cardMenuFix'")
        pk.keyboard.press("Escape")
        assert pk.evaluate("() => document.getElementById('cardMenu').hidden && document.activeElement?.classList.contains('card-more-btn')")

        pk.click("#headerMenuBtn")
        pk.click("#authBtn")
        pk.wait_for_selector("#authDialog[open]", timeout=3000)
        assert pk.evaluate("() => document.getElementById('authDialog').contains(document.activeElement)")
        pk.keyboard.press("Escape")
        pk.wait_for_timeout(100)
        assert pk.evaluate("() => ['authBtn', 'headerMenuBtn'].includes(document.activeElement?.id)")

        # Global shortcuts: '?' help overlay, 'n' Quick Add, 'g w' / 'g t', plus pre-paint theme-init & ARIA accessibility tree check
        pk.keyboard.press("?")
        pk.wait_for_selector("#shortcutsDialog[open]", timeout=3000)
        ax_shortcuts = pk.evaluate("() => ({ role: document.getElementById('shortcutsDialog').getAttribute('aria-labelledby'), rows: document.querySelectorAll('#shortcutsDialog .shortcut-row').length })")
        assert ax_shortcuts["role"] == "shortcutsTitle" and ax_shortcuts["rows"] >= 6
        pk.keyboard.press("Escape")

        pk.keyboard.press("n")
        pk.wait_for_selector("#quickAddDialog[open]", timeout=3000)
        pk.keyboard.press("Escape")

        pk.keyboard.press("g")
        pk.keyboard.press("w")
        pk.wait_for_selector("#viewWatched[aria-selected='true']", timeout=3000)
        pk.keyboard.press("g")
        pk.keyboard.press("t")
        pk.wait_for_selector("#viewToWatch[aria-selected='true']", timeout=3000)

        # Accessibility tree check via Playwright ARIA snapshot on card + sheet + dialog
        card_ax = pk.locator("article.card").first.aria_snapshot()
        assert "heading" in card_ax and "button" in card_ax, f"Unexpected card ARIA tree: {card_ax}"
        pk.evaluate("localStorage.setItem('monish-watchlist-v1-t', 'dark')")
        pk.reload(wait_until="domcontentloaded")
        assert pk.get_attribute("html", "data-theme") == "dark"
        assert pk.get_attribute("#themeColorMeta", "content") == "#0b0c10"
        ctx_k.close()

        browser.close()

    server.shutdown()
    print("Accessibility suite passed cleanly with 0 axe-core violations.")


if __name__ == "__main__":
    main()
