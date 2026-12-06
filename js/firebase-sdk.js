// ============================================================================
// Optional Dynamic Loader for Firebase v10 Modular ESM SDK
// ============================================================================

const SDK_BASE = 'https://www.gstatic.com/firebasejs/10.14.1';

let sdkPromise = null;
let loadedSdk = null;
let loadFailed = false;

export async function loadFirebaseSdk(forceRetry = false) {
  if (loadedSdk) return loadedSdk;
  if (loadFailed && !forceRetry) return null;

  if (!sdkPromise || forceRetry) {
    loadFailed = false;
    sdkPromise = Promise.all([
      import(`${SDK_BASE}/firebase-app.js`),
      import(`${SDK_BASE}/firebase-auth.js`),
      import(`${SDK_BASE}/firebase-firestore.js`)
    ])
      .then(([appMod, authMod, firestoreMod]) => {
        loadedSdk = { ...appMod, ...authMod, ...firestoreMod };
        loadFailed = false;
        return loadedSdk;
      })
      .catch(() => {
        loadFailed = true;
        sdkPromise = null;
        return null;
      });
  }

  return sdkPromise;
}

export function getLoadedFirebaseSdk() {
  return loadedSdk;
}

export function didFirebaseFail() {
  return loadFailed;
}
