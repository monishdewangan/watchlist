"""Core flows, starter-only seeding, duplicate check, import preview/undo,
keyed rendering reuse, >300 pagination, and offline SW shell checks."""

import json
import os
import tempfile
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
    server = ThreadingHTTPServer(("localhost", 0), QuietHandler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    base_url = f"http://localhost:{port}/index.html"

    with sync_playwright() as p:
        browser = launch_browser(p)
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("https://api.jikan.moe/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"data":[]}'))

        page.goto(base_url, wait_until="domcontentloaded")
        page.wait_for_selector("#itemsList .card", timeout=6000)

        # Curated default (67 watched / 166 total) + JioHotstar first + platform filter
        pt = page.inner_text("#progressText")
        assert pt.startswith("67 / 166") and "40%" in pt
        assert page.locator("#itemsList .card .card-title").first.inner_text() == "Schindler's List"
        page.select_option("#platformFilter", "Prime Video")
        assert page.locator(".card").count() >= 10
        assert "Leaving Prime around 30 Dec" in page.locator(".card", has_text="The Truman Show").inner_text()
        page.select_option("#platformFilter", "")

        # Rating sort hidden in To Watch + blank years sort last
        r_opt = page.locator("#sortSelect option[value='r-desc']")
        assert r_opt.evaluate("el => el.hidden && el.disabled")
        page.click(".cat-btn[data-tab='movies']")
        page.fill("#addInput", "Aardvark Untimed Film")
        page.click("#addBtn")
        page.select_option("#sortSelect", "y-desc")
        assert page.locator(".card .card-title").all_text_contents()[-1] == "Aardvark Untimed Film"
        page.select_option("#sortSelect", "y-asc")
        assert page.locator(".card .card-title").all_text_contents()[-1] == "Aardvark Untimed Film"
        page.select_option("#sortSelect", "o")

        # On 'All', Add opens pickCategoryDialog + duplicate detection + 160-char cap
        page.click(".cat-btn[data-tab='all']")
        page.fill("#addInput", "Prompted Title (2025)")
        page.click("#addBtn")
        page.wait_for_selector("#pickCategoryDialog[open]", timeout=3000)
        page.click("#pickCategoryButtons button[data-category='web']")
        page.click(".cat-btn[data-tab='web']")
        page.wait_for_selector(".card-title:has-text('Prompted Title')", timeout=3000)
        assert page.locator(".card-title", has_text="Prompted Title").count() == 1

        page.fill("#addInput", "fight-club!!")
        page.select_option("#addCategorySelect", "anime")
        page.click("#addBtn")
        page.wait_for_selector("#duplicateDialog[open]", timeout=3000)
        page.click("[data-action='open-existing-duplicate']")
        assert page.locator(".card.is-highlight", has_text="Fight Club").count() == 1
        page.click("#viewToWatch")

        page.fill("#addInput", "x" * 170)
        assert len(page.input_value("#addInput")) == 160
        assert page.inner_text("#addCharCount") == "160/160"
        page.fill("#addInput", "")

        # Possessive ending in 's'
        page.evaluate("""() => {
          const s = JSON.parse(localStorage.getItem('monish-watchlist-v1'));
          s.ownerName = 'James';
          localStorage.setItem('monish-watchlist-v1', JSON.stringify(s));
        }""")
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("#itemsList .card", timeout=5000)
        assert "James’ Watchlist" in page.inner_text("#appHeading")

        # Keyed rendering node reuse + zero leaked globals (before adding metadata-enriched quick add)
        page.evaluate("window.__reusedCard = document.querySelectorAll('#itemsList .card')[1];")
        page.select_option("#addCategorySelect", "movies")
        page.fill("#addInput", "Keyed Check Movie (2025)")
        page.click("#addBtn")
        assert page.evaluate("() => window.__reusedCard === document.querySelectorAll('#itemsList .card')[1]")
        assert page.evaluate("() => ['state', 'SEED_DATA', 'CATEGORIES', 'addItem'].filter(k => k in window).length === 0")

        # Phase 4: Ctrl+K Quick Add live match + inline toast star + Detail Sheet note/watchedAt + Surprise dialog + Auth autocomplete
        page.route(
            "https://api.jikan.moe/v4/anime**",
            lambda r: r.fulfill(
                status=200,
                content_type="application/json",
                body=json.dumps(
                    {
                        "data": [
                            {
                                "mal_id": 99999,
                                "title_english": "Mocked Cinema Anime",
                                "year": 2024,
                                "type": "TV",
                                "episodes": 12,
                                "score": 8.9,
                                "synopsis": "A crisp mock anime synopsis.",
                                "genres": [{"name": "Drama"}],
                                "images": {"jpg": {"image_url": "https://cdn.myanimelist.net/images/mock.jpg"}},
                            }
                        ]
                    }
                ),
            ),
        )
        page.keyboard.press("Control+k")
        page.wait_for_selector("#quickAddDialog[open]", timeout=3000)
        page.fill("#quickAddInput", "Mocked Cinema")
        page.wait_for_selector("#quickAddResults [data-action='pick-quick-add']", timeout=4000)
        page.click("#quickAddResults [data-action='pick-quick-add']")
        page.click(".cat-btn[data-tab='anime']")
        page.wait_for_selector(".card:has-text('Mocked Cinema Anime')", timeout=3000)
        card_qa = page.locator(".card", has_text="Mocked Cinema Anime")
        assert card_qa.count() == 1
        card_qa.locator("[data-action='toggle-watched']").click()
        page.wait_for_selector("#toast .toast-star-btn", timeout=3000)
        page.locator("#toast .toast-star-btn").nth(4).click()
        page.click("#viewWatched")
        page.locator(".card .card-title", has_text="Mocked Cinema Anime").click()
        page.wait_for_selector("#detailSheet[open]", timeout=3000)
        assert "?item=" in page.url
        page.fill("#detailNoteInput", "Unforgettable finale.")
        page.fill("#detailWatchedAtInput", "2026-05-01")
        page.click("#detailSaveBtn")
        page.keyboard.press("Escape")
        page.wait_for_function("() => !document.getElementById('detailSheet').open && !window.location.search.includes('item=')", timeout=3000)
        assert not page.evaluate("() => window.location.search.includes('item=')")
        assert "Note" in page.locator(".card", has_text="Mocked Cinema Anime").inner_text()
        page.click("#viewToWatch")
        page.click(".cat-btn[data-tab='all']")

        page.click("#surpriseBtn")
        page.wait_for_selector("#surpriseDialog[open]", timeout=3000)
        page.select_option("#surpriseLengthSelect", "quick")
        assert page.locator("#surpriseRevealBody .surprise-reveal-card").count() == 1
        page.keyboard.press("Escape")

        page.click("#headerMenuBtn")
        page.click("#authBtn")
        page.wait_for_selector("#authDialog[open]", timeout=3000)
        assert page.get_attribute("#authPasswordInput", "autocomplete") == "current-password"
        page.click("#authTabSignup")
        assert page.get_attribute("#authPasswordInput", "autocomplete") == "new-password"
        page.keyboard.press("Escape")

        page.click("#headerMenuBtn")
        page.click("#headerMenu [data-action='open-insights']")
        page.wait_for_selector("#insightsDialog[open]", timeout=3000)
        assert page.locator("#insightsBody svg.insights-svg").count() >= 1
        page.keyboard.press("Escape")

        # Import preview (Merge / Replace + Undo)
        backup = {
            "items": [
                {"id": "11111111-1111-4111-8111-111111111111", "c": "movies", "t": "Fight Club", "y": "1999", "d": 0, "r": 0},
                {"id": "22222222-2222-4222-8222-222222222222", "c": "movies", "t": "Preview Imported Movie", "y": "2024", "d": 0, "r": 0},
                {"id": "bad", "c": "badcat", "t": "Invalid", "y": "2024", "d": 0, "r": 0}
            ]
        }
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as tmp:
            json.dump(backup, tmp)
            tmp_path = tmp.name
        try:
            page.click("#headerMenuBtn")
            page.click("#headerMenu [data-action='open-backup']")
            page.set_input_files("#fileInput", tmp_path)
            page.wait_for_selector("#importPreviewDialog[open]", timeout=3000)
            page.click("#importMergeBtn")
            page.click(".cat-btn[data-tab='movies']")
            page.wait_for_selector(".card-title:has-text('Preview Imported Movie')", timeout=3000)
            assert page.locator(".card-title", has_text="Preview Imported Movie").count() == 1
            page.click("#toast .toast-undo")
            assert page.locator(".card-title", has_text="Preview Imported Movie").count() == 0
        finally:
            os.unlink(tmp_path)

        # >300 pagination check
        page.click(".cat-btn[data-tab='all']")
        page.evaluate("""() => {
          const store = JSON.parse(localStorage.getItem('monish-watchlist-v1'));
          for (let i = 0; i < 200; i++) {
            store.items.push({
              id: crypto.randomUUID(), c: 'movies', t: `Bulk ${i}`, y: '2024',
              d: 0, r: 0, o: 1000 + i, k: 0, u: Date.now(), deleted: false
            });
          }
          localStorage.setItem('monish-watchlist-v1', JSON.stringify(store));
        }""")
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("[data-action='load-more']", timeout=5000)
        assert page.locator("#itemsList .card").count() == 60
        page.click("[data-action='load-more']")
        assert page.locator("#itemsList .card").count() == 120

        # PWA & offline SW reload
        sw_ready = page.evaluate("""async () => {
          if (!('serviceWorker' in navigator)) return false;
          await navigator.serviceWorker.ready;
          return true;
        }""")
        assert sw_ready
        ctx.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("#itemsList .card", timeout=5000)
        assert page.locator("#itemsList .card").count() == 60
        assert not errors, f"Page errors: {errors}"
        ctx.close()
        browser.close()

    server.shutdown()
    print("Flows, keyed rendering, pagination, and offline SW checks passed cleanly.")


if __name__ == "__main__":
    main()
