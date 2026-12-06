"""End-to-end Playwright suite covering core flows, keyboard navigation,
mobile viewports, exports/imports, theme switching, and offline shell."""

import json
import os
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, format, *args):
        pass


def launch_browser(p):
    try:
        return p.chromium.launch(headless=True)
    except Exception:
        return p.chromium.launch(headless=True, channel="chrome")


def main():
    server = ThreadingHTTPServer(("localhost", 0), QuietHandler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    base_url = f"http://localhost:{port}/index.html"

    with sync_playwright() as p:
        browser = launch_browser(p)

        # Desktop workflow checks
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "gstatic.com" not in (m.location or {}).get("url", "") else None)
        page.route("https://www.gstatic.com/**", lambda r: r.abort())

        page.route("https://api.jikan.moe/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"data":[]}'))
        page.goto(base_url, wait_until="domcontentloaded")
        page.wait_for_selector("#itemsList .card", timeout=6000)

        # 1. Add item
        page.select_option("#addCategorySelect", "movies")
        page.fill("#addInput", "E2E Smoke Film (2024)")
        page.click("#addBtn")
        page.click(".cat-btn[data-tab='movies']")
        page.wait_for_selector(".card:has-text('E2E Smoke Film')", timeout=3000)
        assert page.locator(".card", has_text="E2E Smoke Film").count() == 1

        # 2. Mark watched + rate (click + keyboard ArrowRight)
        card = page.locator(".card", has_text="E2E Smoke Film")
        card.locator("[data-action='toggle-watched']").click()
        page.click("#viewWatched")
        watched_card = page.locator(".card", has_text="E2E Smoke Film")
        watched_card.locator(".star").nth(1).focus()
        page.keyboard.press("ArrowRight")
        assert watched_card.locator(".star").nth(2).get_attribute("aria-checked") == "true"

        # 3. Search shortcut "/" + clear
        page.click("body", position={"x": 5, "y": 5})
        page.keyboard.press("/")
        assert page.evaluate("() => document.activeElement?.id === 'searchInput'")
        page.fill("#searchInput", "E2E Smoke")
        page.wait_for_timeout(220)
        assert page.locator(".card").count() == 1
        page.click("#clearSearchBtn")

        # 4. Delete via card overflow menu + Undo
        page.locator(".card", has_text="E2E Smoke Film").locator("[data-action='toggle-card-menu']").click()
        page.click("#cardMenu [data-action='delete-item']")
        assert page.locator(".card", has_text="E2E Smoke Film").count() == 0
        page.click("#toast .toast-undo")
        assert page.locator(".card", has_text="E2E Smoke Film").count() == 1

        # 5. Theme toggle (via overflow menu) + View Mode toggle (list -> posters -> compact -> list)
        assert "view-list" in page.get_attribute("#itemsList", "class")
        page.click("#headerMenuBtn")
        page.click("#themeBtn")
        assert page.get_attribute("html", "data-theme") in ("dark", "light")
        page.click("#viewModePosters")
        page.wait_for_selector("#itemsList.view-posters", timeout=3000)
        assert "view-posters" in page.get_attribute("#itemsList", "class")
        page.click("#viewModeCompact")
        page.wait_for_selector("#itemsList.view-compact", timeout=3000)
        assert "view-compact" in page.get_attribute("#itemsList", "class")
        page.click("#viewModeList")
        page.wait_for_selector("#itemsList.view-list", timeout=3000)
        assert "view-list" in page.get_attribute("#itemsList", "class")

        # 6. Export downloads (TXT / CSV / JSON)
        for action_name in ("download-txt", "download-csv", "download-json"):
            page.click("#headerMenuBtn")
            page.click("#headerMenu [data-action='open-backup']")
            with page.expect_download() as dl_info:
                page.click(f"#backupDialog [data-action='{action_name}']")
            dl = dl_info.value
            assert dl.suggested_filename
            page.keyboard.press("Escape")

        # 7. Import Preview Merge + Undo
        backup = {
            "items": [
                {"id": "11111111-1111-4111-8111-111111111111", "c": "movies", "t": "Backup Merged Film", "y": "2022", "d": 0, "r": 0}
            ]
        }
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tmp:
            json.dump(backup, tmp)
            tmp_path = tmp.name
        try:
            page.click("#headerMenuBtn")
            page.click("#headerMenu [data-action='open-backup']")
            page.set_input_files("#fileInput", tmp_path)
            page.wait_for_selector("#importPreviewDialog[open]")
            page.click("#importMergeBtn")
            page.click("#viewToWatch")
            page.wait_for_selector(".card:has-text('Backup Merged Film')", timeout=3000)
            assert page.locator(".card", has_text="Backup Merged Film").count() == 1
            page.click("#toast .toast-undo")
            assert page.locator(".card", has_text="Backup Merged Film").count() == 0
        finally:
            os.unlink(tmp_path)

        assert not errors, f"Desktop E2E console/page errors: {errors}"
        ctx.close()

        # Blocked Firebase CDN fallback check (renders guest mode without uncaught errors)
        ctx_blocked = browser.new_context(viewport={"width": 1280, "height": 800})
        pb = ctx_blocked.new_page()
        pb_errors = []
        pb.on("pageerror", lambda e: pb_errors.append(str(e)))
        pb.route("https://www.gstatic.com/**", lambda r: r.abort())
        pb.route("https://api.jikan.moe/**", lambda r: r.abort())
        pb.goto(base_url, wait_until="domcontentloaded")
        pb.wait_for_selector("#itemsList .card", timeout=5000)
        pb.wait_for_selector("#cloudFallbackBanner:not([hidden])", timeout=6000)
        assert pb.locator("#itemsList .card").count() == 60
        assert "155" in pb.locator("#progressText").inner_text()
        pb.click("[data-action='load-more']")
        assert pb.locator("#itemsList .card").count() == 120
        assert not pb_errors, f"Uncaught page errors with blocked CDN: {pb_errors}"
        ctx_blocked.close()

        # Mobile & tablet viewports (320px, 390px, 768px in light and dark; single Add button; 0 overflow)
        for width in (320, 390, 768):
            for theme in ("light", "dark"):
                ctx_m = browser.new_context(viewport={"width": width, "height": 844})
                page_m = ctx_m.new_page()
                page_m.route("https://api.jikan.moe/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"data":[]}'))
                page_m.goto(base_url, wait_until="domcontentloaded")
                page_m.wait_for_selector("#itemsList .card", timeout=5000)
                page_m.evaluate(f"document.documentElement.setAttribute('data-theme', '{theme}')")
                res_m = page_m.evaluate("""() => {
                  const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
                  const addButtons = Array.from(document.querySelectorAll('button')).filter(
                    b => b.offsetParent !== null && /^Add$/i.test(b.innerText.trim())
                  );
                  const visibleCards = Array.from(document.querySelectorAll('#itemsList .card')).filter(c => {
                    const r = c.getBoundingClientRect();
                    return r.top < window.innerHeight - 64 && r.bottom > 0;
                  }).length;
                  return { overflow, addCount: addButtons.length, hasFab: Boolean(document.getElementById('mobileAddFab')), visibleCards };
                }""")
                assert not res_m["overflow"], f"Horizontal overflow on {width}px ({theme})"
                assert res_m["addCount"] == 1 and not res_m["hasFab"], f"Bad Add button state at {width}px ({theme}): {res_m}"
                if width == 390:
                    assert res_m["visibleCards"] >= 2, f"Expected >=2 visible cards without scroll at 390px: {res_m}"
                ctx_m.close()

        browser.close()

    server.shutdown()
    print("E2E suite passed cleanly.")


if __name__ == "__main__":
    main()
