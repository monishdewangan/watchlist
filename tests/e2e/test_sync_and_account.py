"""Two-device Firestore subcollection sync, legacy doc migration, offline queue,
and re-auth-first account deletion safety tests."""

import json
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LOCK = threading.Lock()
STATE = {
    "docs": {},
    "fail_writes": False,
    "reauth_mode": "ok",
    "fail_delete_batch": False,
    "call_order": [],
}


def launch_browser(p):
    try:
        return p.chromium.launch(headless=True)
    except Exception:
        return p.chromium.launch(headless=True, channel="chrome")


def reset_store(docs=None, reauth_mode="ok", fail_writes=False, fail_delete_batch=False):
    with LOCK:
        STATE["docs"] = docs if docs is not None else {}
        STATE["fail_writes"] = fail_writes
        STATE["reauth_mode"] = reauth_mode
        STATE["fail_delete_batch"] = fail_delete_batch
        STATE["call_order"] = []


FIREBASE_APP_ESM = """
const apps = [];
export function initializeApp(cfg) { const a = { name: '[DEFAULT]', options: cfg }; if (!apps.length) apps.push(a); return a; }
export function getApps() { return apps; }
export function getApp() { return apps[0] || initializeApp({}); }
"""

FIREBASE_AUTH_ESM = """
let currentUser = window.__MOCK_USER__ || null;
const listeners = new Set();
export function getAuth(app) { return { app, get currentUser() { return currentUser; } }; }
export function onAuthStateChanged(auth, cb) {
  listeners.add(cb);
  setTimeout(() => cb(currentUser), 15);
  return () => listeners.delete(cb);
}
export async function getRedirectResult() { return null; }
export class GoogleAuthProvider {}
export class EmailAuthProvider { static credential(email, pw) { return { email, pw }; } }
export async function reauthenticateWithCredential(u, cred) {
  const res = await fetch('/__mock_fs__/reauth', { method: 'POST', body: JSON.stringify({ kind: 'password', pw: cred.pw }) });
  const j = await res.json();
  if (!res.ok) throw Object.assign(new Error(j.code), { code: j.code });
}
export async function reauthenticateWithPopup() {
  const res = await fetch('/__mock_fs__/reauth', { method: 'POST', body: JSON.stringify({ kind: 'popup' }) });
  const j = await res.json();
  if (!res.ok) throw Object.assign(new Error(j.code), { code: j.code });
}
export async function deleteUser() {
  const res = await fetch('/__mock_fs__/delete_user', { method: 'POST' });
  if (!res.ok) throw Object.assign(new Error('delete-failed'), { code: 'auth/internal-error' });
  currentUser = null;
  for (const cb of listeners) cb(null);
}
export async function signOut() { currentUser = null; for (const cb of listeners) cb(null); }
"""

FIREBASE_FIRESTORE_ESM = """
const API = '/__mock_fs__';
export function persistentLocalCache(opts) { return { kind: 'persistent', opts }; }
export function persistentMultipleTabManager() { return { kind: 'multi-tab' }; }
export function initializeFirestore(app, settings) {
  window.__firestoreInitSettings = settings;
  return { app, settings };
}
export function getFirestore(app) { return { app }; }
export function doc(parentOrDb, ...segments) {
  const fullPath = parentOrDb && parentOrDb.path ? [parentOrDb.path, ...segments].join('/') : segments.join('/');
  const parts = fullPath.split('/');
  return { type: 'doc', path: fullPath, id: parts[parts.length - 1] };
}
export function collection(parentOrDb, ...segments) {
  const fullPath = parentOrDb && parentOrDb.path ? [parentOrDb.path, ...segments].join('/') : segments.join('/');
  return { type: 'collection', path: fullPath };
}
export async function getDoc(ref) {
  const res = await fetch(`${API}/doc?path=${encodeURIComponent(ref.path)}`);
  const json = await res.json();
  return { id: ref.id, exists: () => json.exists, data: () => json.data };
}
export async function setDoc(ref, data, opts) {
  const res = await fetch(`${API}/doc?path=${encodeURIComponent(ref.path)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data, merge: !!(opts && opts.merge) })
  });
  if (!res.ok) throw Object.assign(new Error('unavailable'), { code: 'unavailable' });
}
export async function getDocs(colRef) {
  const res = await fetch(`${API}/col?path=${encodeURIComponent(colRef.path)}`);
  const json = await res.json();
  const docs = json.docs.map(d => ({
    id: d.id,
    ref: { path: `${colRef.path}/${d.id}` },
    exists: () => true,
    data: () => d.data
  }));
  return { empty: docs.length === 0, docs, forEach: cb => docs.forEach(cb) };
}
export async function deleteDoc(ref) {
  const res = await fetch(`${API}/delete_root`, { method: 'POST', body: JSON.stringify({ path: ref.path }) });
  if (!res.ok) throw Object.assign(new Error('unavailable'), { code: 'unavailable' });
}
export function writeBatch() {
  const ops = [];
  return {
    set(ref, data, opts) { ops.push({ type: 'set', path: ref.path, data, merge: !!(opts && opts.merge) }); },
    delete(ref) { ops.push({ type: 'delete', path: ref.path }); },
    async commit() {
      const res = await fetch(`${API}/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ops })
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw Object.assign(new Error(j.code || 'unavailable'), { code: j.code || 'unavailable' });
      }
    }
  };
}
export function onSnapshot(ref, optOrNext, nextOrErr, maybeErr) {
  const onNext = typeof optOrNext === 'function' ? optOrNext : nextOrErr;
  const onErr = typeof optOrNext === 'function' ? nextOrErr : maybeErr;
  let stopped = false;
  let lastSig = '';
  async function poll() {
    if (stopped) return;
    try {
      if (ref.type === 'doc') {
        const snap = await getDoc(ref);
        const sig = JSON.stringify(snap.exists() ? snap.data() : null);
        if (sig !== lastSig) { lastSig = sig; onNext(snap); }
      } else {
        const snap = await getDocs(ref);
        const sig = JSON.stringify(snap.docs.map(d => [d.id, d.data()]));
        if (sig !== lastSig) {
          lastSig = sig;
          onNext({ docs: snap.docs, empty: snap.empty, metadata: { hasPendingWrites: false, fromCache: false }, forEach: cb => snap.docs.forEach(cb) });
        }
      }
    } catch (e) {
      if (onErr) onErr(e);
    }
    if (!stopped) setTimeout(poll, 120);
  }
  poll();
  return () => { stopped = true; };
}
"""


class MockHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, format, *args):
        pass

    def _send(self, status, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/__mock_fs__/doc":
            p = parse_qs(parsed.query).get("path", [""])[0]
            with LOCK:
                d = STATE["docs"].get(p)
                self._send(200, {"exists": d is not None, "data": d})
            return
        if parsed.path == "/__mock_fs__/col":
            prefix = parse_qs(parsed.query).get("path", [""])[0] + "/"
            with LOCK:
                docs = [{"id": k[len(prefix):], "data": v} for k, v in STATE["docs"].items() if k.startswith(prefix) and "/" not in k[len(prefix):]]
                self._send(200, {"docs": docs})
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
        with LOCK:
            if parsed.path == "/__mock_fs__/doc":
                p = parse_qs(parsed.query).get("path", [""])[0]
                if STATE["fail_writes"]:
                    self._send(503, {"code": "unavailable"})
                    return
                if body.get("merge") and isinstance(STATE["docs"].get(p), dict):
                    STATE["docs"][p] = {**STATE["docs"][p], **body["data"]}
                else:
                    STATE["docs"][p] = body["data"]
                self._send(200, {"ok": True})
                return
            if parsed.path == "/__mock_fs__/batch":
                STATE["call_order"].append("batch")
                if STATE["fail_writes"] or (STATE["fail_delete_batch"] and any(o["type"] == "delete" for o in body.get("ops", []))):
                    self._send(503, {"code": "unavailable"})
                    return
                for op in body.get("ops", []):
                    p = op["path"]
                    if op["type"] == "delete":
                        STATE["docs"].pop(p, None)
                    elif op["type"] == "set":
                        STATE["docs"][p] = {**STATE["docs"][p], **op["data"]} if op.get("merge") and isinstance(STATE["docs"].get(p), dict) else op["data"]
                self._send(200, {"ok": True})
                return
            if parsed.path == "/__mock_fs__/reauth":
                STATE["call_order"].append("reauth")
                if STATE["reauth_mode"] == "cancel":
                    self._send(400, {"code": "auth/popup-closed-by-user"})
                    return
                self._send(200, {"ok": True})
                return
            if parsed.path == "/__mock_fs__/delete_root":
                STATE["call_order"].append("delete_root")
                STATE["docs"].pop(body["path"], None)
                self._send(200, {"ok": True})
                return
            if parsed.path == "/__mock_fs__/delete_user":
                STATE["call_order"].append("delete_user")
                self._send(200, {"ok": True})
                return
        self._send(404, {})


def route_mocks(page):
    def handle(route):
        url = route.request.url
        if url.endswith("firebase-app.js"):
            route.fulfill(status=200, content_type="application/javascript", body=FIREBASE_APP_ESM)
        elif url.endswith("firebase-auth.js"):
            route.fulfill(status=200, content_type="application/javascript", body=FIREBASE_AUTH_ESM)
        elif url.endswith("firebase-firestore.js"):
            route.fulfill(status=200, content_type="application/javascript", body=FIREBASE_FIRESTORE_ESM)
        else:
            route.continue_()
    page.route("https://www.gstatic.com/firebasejs/10.14.1/*", handle)
    page.route("https://api.jikan.moe/**", lambda r: r.fulfill(status=200, content_type="application/json", body='{"data":[]}'))


def main():
    server = ThreadingHTTPServer(("localhost", 0), MockHandler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    base_url = f"http://localhost:{port}/index.html"

    with sync_playwright() as p:
        browser = launch_browser(p)

        # 1. Legacy single-doc migration + two-device concurrent edits & tombstones & retry
        reset_store({
            "watchlists/uid-test-1": {
                "ownerName": "LegacyUser",
                "updatedAt": 1700000000000,
                "items": [
                    {"id": "i0", "c": "movies", "t": "Legacy Film", "y": "2020", "d": 1, "r": 5, "o": 1},
                    {"id": "i1", "c": "anime", "t": "Legacy Anime", "y": "2021", "d": 0, "r": 0, "o": 2}
                ]
            }
        })

        user_js = """
          window.__MOCK_USER__ = {
            uid: 'uid-test-1', email: 'test@example.com', emailVerified: true,
            displayName: 'LegacyUser', providerData: [{ providerId: 'password' }]
          };
        """
        ctx1 = browser.new_context(viewport={"width": 1280, "height": 800})
        page1 = ctx1.new_page()
        route_mocks(page1)
        page1.add_init_script(user_js)
        page1.goto(base_url, wait_until="domcontentloaded")
        page1.wait_for_selector("#itemsList .card", timeout=6000)
        page1.click(".cat-btn[data-tab='anime']")
        page1.wait_for_selector("text=Legacy Anime", timeout=6000)
        page1.click(".cat-btn[data-tab='all']")
        page1.click("[data-view='1']")
        page1.wait_for_selector("text=Legacy Film", timeout=6000)
        page1.click("[data-view='0']")
        page1.wait_for_timeout(400)
        with LOCK:
            assert STATE["docs"]["watchlists/uid-test-1"].get("migratedV3") is True
            assert len([k for k in STATE["docs"] if k.startswith("watchlists/uid-test-1/items/")]) == 2
        assert page1.evaluate("() => window.__firestoreInitSettings?.localCache?.kind === 'persistent'")

        ctx2 = browser.new_context(viewport={"width": 1280, "height": 800})
        page2 = ctx2.new_page()
        route_mocks(page2)
        page2.add_init_script(user_js)
        page2.goto(base_url, wait_until="domcontentloaded")
        page2.wait_for_selector("#itemsList .card", timeout=10000)
        page2.click(".cat-btn[data-tab='anime']")
        page2.wait_for_selector("text=Legacy Anime", timeout=6000)

        page1.click(".cat-btn[data-tab='movies']")
        page2.click(".cat-btn[data-tab='movies']")
        page1.fill("#addInput", "Device One Movie (2024)")
        page1.click("#addBtn")
        page2.fill("#addInput", "Device Two Movie (2023)")
        page2.click("#addBtn")
        page2.wait_for_selector("text=Device One Movie", timeout=6000)
        page1.wait_for_selector("text=Device Two Movie", timeout=6000)

        page1.locator(".card", has_text="Device Two Movie").locator("[data-action='toggle-card-menu']").click()
        page1.click("#cardMenu [data-action='delete-item']")
        page2.wait_for_function("() => !Array.from(document.querySelectorAll('.card')).some(c => c.innerText.includes('Device Two Movie'))", timeout=6000)

        with LOCK:
            STATE["fail_writes"] = True
        page1.fill("#addInput", "Queued Offline Film (2025)")
        page1.click("#addBtn")
        page1.wait_for_selector("#headerMenuBtn.is-error", timeout=5000)
        page1.click("#headerMenuBtn")
        page1.click("#authBtn")
        with LOCK:
            STATE["fail_writes"] = False
        page1.click("[data-action='retry-sync']")
        page1.wait_for_selector("#headerMenuBtn.is-synced", timeout=5000)
        page2.wait_for_selector("text=Queued Offline Film", timeout=5000)
        ctx1.close()
        ctx2.close()

        # 2. Account deletion safety (cancel re-auth -> 0 deletes; batch fail -> retry; success order)
        docs_seed = {
            "watchlists/uid-test-1": {"ownerName": "Del", "migratedV3": True, "viewMode": "list"},
            "watchlists/uid-test-1/items/11111111-1111-4111-8111-111111111111": {
                "id": "11111111-1111-4111-8111-111111111111", "c": "movies", "t": "Keep Me", "y": "2022", "d": 0, "r": 0, "o": 1, "k": 0, "u": 100, "deleted": False
            }
        }
        reset_store(dict(docs_seed), reauth_mode="cancel")
        ctx_g = browser.new_context(viewport={"width": 1280, "height": 800})
        pg = ctx_g.new_page()
        route_mocks(pg)
        pg.add_init_script("window.__MOCK_USER__ = { uid: 'uid-test-1', email: 'g@example.com', emailVerified: true, displayName: 'G', providerData: [{ providerId: 'google.com' }] };")
        pg.goto(base_url, wait_until="domcontentloaded")
        pg.wait_for_selector("#headerMenuBtn.is-synced", timeout=5000)
        pg.click(".cat-btn[data-tab='movies']")
        pg.wait_for_selector("text=Keep Me", timeout=5000)
        pg.click("#headerMenuBtn")
        pg.click("#authBtn")
        pg.click("[data-action='open-delete-account']")
        pg.fill("#deleteConfirmInput", "DELETE")
        pg.click("#confirmDeleteAccountBtn")
        pg.wait_for_selector("#deleteErrorMsg:not([hidden])", timeout=4000)
        with LOCK:
            assert len(STATE["docs"]) == 2
            assert STATE["call_order"] == ["reauth"]
        ctx_g.close()

        reset_store(dict(docs_seed), reauth_mode="ok", fail_delete_batch=True)
        ctx_p = browser.new_context(viewport={"width": 1280, "height": 800})
        pp = ctx_p.new_page()
        route_mocks(pp)
        pp.add_init_script(user_js)
        pp.goto(base_url, wait_until="domcontentloaded")
        pp.wait_for_selector("#headerMenuBtn.is-synced", timeout=5000)
        pp.click(".cat-btn[data-tab='movies']")
        pp.wait_for_selector("text=Keep Me", timeout=5000)
        pp.click("#headerMenuBtn")
        pp.click("#authBtn")
        pp.click("[data-action='open-delete-account']")
        pp.fill("#deleteReauthPassword", "pass123")
        pp.fill("#deleteConfirmInput", "DELETE")
        pp.click("#confirmDeleteAccountBtn")
        pp.wait_for_selector("#deleteErrorMsg:not([hidden])", timeout=4000)
        with LOCK:
            assert "delete_user" not in STATE["call_order"]
            STATE["fail_delete_batch"] = False
        pp.click("#confirmDeleteAccountBtn")
        pp.wait_for_function("() => !document.getElementById('deleteAccountDialog').open", timeout=5000)
        with LOCK:
            assert len(STATE["docs"]) == 0
            assert STATE["call_order"][-2:] == ["delete_root", "delete_user"]
        ctx_p.close()

        browser.close()

    server.shutdown()
    print("Sync and account deletion safety tests passed cleanly.")


if __name__ == "__main__":
    main()
