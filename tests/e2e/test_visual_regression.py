"""Visual layout regression suite: verifies zero horizontal overflow,
CLS < 0.05, visible hero cards on 390x844 mobile, 0 console/page errors,
and clean renders across 320px..1920px in Light & Dark modes."""

import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def launch_browser(p):
    try:
        return p.chromium.launch(headless=True)
    except Exception:
        return p.chromium.launch(headless=True, channel="chrome")


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, format, *args):
        pass


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base_url = f"http://127.0.0.1:{port}/index.html"

    matrix = [
        (320, 640, "light", "list"),
        (320, 640, "dark", "posters"),
        (390, 844, "light", "list"),
        (390, 844, "dark", "posters"),
        (768, 1024, "light", "list"),
        (768, 1024, "dark", "posters"),
        (1280, 800, "light", "list"),
        (1280, 800, "dark", "posters"),
        (1920, 1080, "dark", "posters"),
    ]

    with sync_playwright() as p:
        browser = launch_browser(p)
        for width, height, theme, mode in matrix:
            ctx = browser.new_context(viewport={"width": width, "height": height})
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "gstatic.com" not in (m.location or {}).get("url", "") else None)
            page.route("https://www.gstatic.com/**", lambda r: r.abort())
            page.route(
                "https://api.jikan.moe/**",
                lambda r: r.fulfill(status=200, content_type="application/json", body='{"data":[]}'),
            )
            page.add_init_script("""
              window.__clsTotal = 0;
              try {
                new PerformanceObserver((list) => {
                  for (const entry of list.getEntries()) {
                    if (!entry.hadRecentInput) window.__clsTotal += entry.value;
                  }
                }).observe({ type: 'layout-shift', buffered: true });
              } catch {}
            """)
            page.goto(base_url, wait_until="domcontentloaded")
            page.wait_for_selector("#itemsList .card", timeout=6000)
            page.evaluate(f"document.documentElement.setAttribute('data-theme', '{theme}')")
            if mode == "posters":
                page.click("#viewModePosters")
                page.wait_for_selector("#itemsList.view-posters", timeout=3000)
            page.wait_for_timeout(160)

            metrics = page.evaluate("""() => {
              const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
              const visibleCards = Array.from(document.querySelectorAll('#itemsList .card')).filter(c => {
                const r = c.getBoundingClientRect();
                return r.top < window.innerHeight - 64 && r.bottom > 0;
              }).length;
              return { overflow, visibleCards, cls: Number((window.__clsTotal || 0).toFixed(4)) };
            }""")
            assert not metrics["overflow"], f"Overflow on {width}x{height} ({theme}/{mode})"
            assert metrics["cls"] < 0.05, f"High CLS on {width}x{height}: {metrics['cls']}"
            if width == 390:
                assert metrics["visibleCards"] >= 2, f"Expected >=2 rows on 390px: {metrics}"
            assert not errors, f"Console/page errors on {width}x{height}: {errors}"
            ctx.close()
        browser.close()

    server.shutdown()
    print("Visual regression checks passed across 320px-1920px cleanly.")


if __name__ == "__main__":
    main()
