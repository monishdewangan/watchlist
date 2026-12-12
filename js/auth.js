// ============================================================================
// Firebase Authentication, Verification, Onboarding & Account Deletion
// ============================================================================

import { loadFirebaseSdk, getLoadedFirebaseSdk, didFirebaseFail } from './firebase-sdk.js';

import {
  STORAGE_KEY,
  FIREBASE_CONFIG,
  MAX_OWNER_NAME_LENGTH,
  sanitizeTitle,
  mapFirebaseError
} from './data.js';
import { state, cloudSync, runtime, nextTimestamp, getOwnerDisplayName } from './state.js';
import {
  showToast,
  showError,
  clearError,
  openDialog,
  closeDialog,
  updateAppBranding,
  syncAddControlsToViewAndTab
} from './ui.js';
import {
  activeStorageKey,
  activePendingKey,
  loadPendingQueue,
  savePendingQueue,
  seedStarterToWatch,
  save,
  load,
  syncCuratedBannerState
} from './storage.js';
import { render } from './render.js';
import {
  setAuthUiUpdater,
  tearDownSyncListeners,
  attachPerItemListeners,
  flushPendingItems,
  initializeUserCloudDocument,
  deleteAllCloudDocsForUser
} from './sync.js';

export function updateCloudFallbackBanner(show) {
  const banner = document.getElementById('cloudFallbackBanner');
  if (banner) banner.hidden = !show;
}

export function isFirebaseConfigured() {
  return Boolean(FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
}

function isPasswordUserUnverified(user) {
  if (!user || user.emailVerified) return false;
  if (!Array.isArray(user.providerData)) return false;
  return user.providerData.some((p) => p && p.providerId === 'password');
}

export function updateVerifyBanner() {
  const banner = document.getElementById('verifyBanner');
  const textEl = document.getElementById('verifyEmailText');
  const tag = document.getElementById('accountVerifiedTag');

  if (!runtime.currentUser) {
    if (banner) banner.hidden = true;
    return;
  }

  const unverified = isPasswordUserUnverified(runtime.currentUser);
  if (banner) banner.hidden = !unverified;
  if (textEl && runtime.currentUser.email) {
    textEl.textContent = `Check ${runtime.currentUser.email} for a verification link to secure your account.`;
  }
  if (tag) {
    tag.textContent = unverified ? 'Email not verified yet' : 'Verified account';
    tag.className = `account-verified-tag ${unverified ? 'unverified' : 'verified'}`;
  }
}

export function updateAuthUI() {
  const authBtn = document.getElementById('authBtn');
  const menuBtn = document.getElementById('headerMenuBtn');
  const menuLabel = document.getElementById('headerMenuLabel');
  const authLabel = document.getElementById('authLabel');
  const badge = document.getElementById('cloudSyncStatusBadge');
  const lastTime = document.getElementById('cloudLastSyncText');
  const retryRow = document.getElementById('syncRetryRow');
  const errMsg = document.getElementById('cloudSyncErrorMsg');
  const avatar = document.getElementById('accountAvatar');
  const nameText = document.getElementById('accountDisplayName');
  const emailText = document.getElementById('accountEmail');
  const nameInput = document.getElementById('profileDisplayNameInput');

  if (!authBtn || !authLabel) return;

  const syncClasses = ['is-synced', 'is-syncing', 'is-error', 'is-offline'];
  authBtn.classList.remove(...syncClasses);
  if (menuBtn) menuBtn.classList.remove(...syncClasses);

  if (!runtime.currentUser) {
    authLabel.textContent = didFirebaseFail() ? 'Local Mode' : 'Sign In';
    if (menuLabel) menuLabel.textContent = didFirebaseFail() ? 'Local' : 'Menu';
    return;
  }

  const displayName = getOwnerDisplayName();
  const shortName = displayName.split(/\s+/)[0];
  authLabel.textContent = `Account (${shortName})`;
  if (menuLabel) menuLabel.textContent = shortName;

  if (retryRow) retryRow.hidden = true;

  let syncClass = 'is-synced';
  if (cloudSync.status === 'offline') {
    syncClass = 'is-offline';
    if (badge) badge.textContent = 'Offline (saved locally)';
    if (retryRow && (cloudSync.pendingIds.size > 0 || cloudSync.pendingRoot)) {
      retryRow.hidden = false;
      if (errMsg) errMsg.textContent = `${cloudSync.pendingIds.size} pending update(s) queued.`;
    }
  } else if (cloudSync.status === 'syncing') {
    syncClass = 'is-syncing';
    if (badge) badge.textContent = 'Saving to Cloud…';
  } else if (cloudSync.status === 'error') {
    syncClass = 'is-error';
    if (badge) badge.textContent = 'Sync Paused';
    if (retryRow) {
      retryRow.hidden = false;
      if (errMsg) errMsg.textContent = cloudSync.error || 'Could not reach Firestore.';
    }
  } else {
    if (badge) badge.textContent = 'Synced in Real Time';
  }
  authBtn.classList.add(syncClass);
  if (menuBtn) menuBtn.classList.add(syncClass);

  if (lastTime) {
    lastTime.textContent = cloudSync.lastSyncedAt
      ? 'Updated ' +
        new Date(cloudSync.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Real-time sync active across your signed-in devices.';
  }
  if (avatar) avatar.textContent = displayName.charAt(0).toUpperCase();
  if (nameText) nameText.textContent = displayName;
  if (emailText) emailText.textContent = runtime.currentUser.email || '';
  if (nameInput && document.activeElement !== nameInput) nameInput.value = displayName;
}

setAuthUiUpdater(updateAuthUI);

export function openOnboardingDialog() {
  const keepBtn = document.getElementById('onboardKeepLocalBtn');
  if (keepBtn) {
    let hasLocal = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length) {
          const wCount = parsed.items.filter((i) => i.d).length;
          const tCount = parsed.items.length - wCount;
          const keepSpan = keepBtn.querySelector('span');
          const msgText = `Keep My Current List (${wCount} Watched, ${tCount} To Watch)`;
          if (keepSpan) keepSpan.textContent = msgText;
          else keepBtn.textContent = msgText;
          hasLocal = true;
        }
      }
    } catch {}
    keepBtn.hidden = !hasLocal;
  }
  openDialog('onboardingDialog');
}

async function handleAuthStateChanged(user) {
  const wasSignedIn = Boolean(runtime.currentUser);
  tearDownSyncListeners();

  if (!user) {
    runtime.currentUser = null;
    cloudSync.pendingIds.clear();
    cloudSync.pendingRoot = false;
    cloudSync.status = 'idle';
    cloudSync.error = '';
    if (wasSignedIn) {
      load(STORAGE_KEY, true);
      document.getElementById('sortSelect').value = state.sort || 'o';
      syncAddControlsToViewAndTab();
      updateAppBranding();
      render();
    }
    updateAuthUI();
    updateVerifyBanner();
    syncCuratedBannerState();
    return;
  }

  runtime.currentUser = user;
  closeDialog('authDialog');
  updateVerifyBanner();
  loadPendingQueue();

  const cachedLoaded = load(activeStorageKey(), false);
  if (cachedLoaded) {
    document.getElementById('sortSelect').value = state.sort || 'o';
    syncAddControlsToViewAndTab();
    updateAppBranding();
    render();
  }

  cloudSync.status = navigator.onLine === false ? 'offline' : 'syncing';
  updateAuthUI();

  const uid = user.uid;
  try {
    const status = await initializeUserCloudDocument(uid);
    if (status === 'aborted') return;
    if (status === 'needs-onboarding') {
      openOnboardingDialog();
      return;
    }
  } catch (initErr) {
    cloudSync.status = navigator.onLine === false ? 'offline' : 'error';
    cloudSync.error = mapFirebaseError(initErr);
    updateAuthUI();
    if (navigator.onLine !== false) showToast(cloudSync.error);
  }

  attachPerItemListeners(uid);
  if (cloudSync.pendingIds.size > 0 || cloudSync.pendingRoot) {
    flushPendingItems();
  }
}

export async function initFirebase(forceRetry = false) {
  if (!isFirebaseConfigured()) {
    updateAuthUI();
    syncCuratedBannerState();
    return false;
  }

  const sdk = await loadFirebaseSdk(forceRetry);
  if (!sdk) {
    updateCloudFallbackBanner(true);
    updateAuthUI();
    syncCuratedBannerState();
    return false;
  }

  try {
    const app = sdk.getApps().length ? sdk.getApp() : sdk.initializeApp(FIREBASE_CONFIG);
    runtime.fbAuth = sdk.getAuth(app);
    try {
      runtime.fbDb = sdk.initializeFirestore(app, {
        localCache: sdk.persistentLocalCache({ tabManager: sdk.persistentMultipleTabManager() })
      });
    } catch {
      runtime.fbDb = sdk.getFirestore(app);
    }

    updateCloudFallbackBanner(false);

    sdk.getRedirectResult(runtime.fbAuth).catch((err) => {
      if (err && err.code && err.code !== 'auth/null-user') {
        const friendly = mapFirebaseError(err);
        if (friendly) showToast(friendly);
      }
    });

    sdk.onAuthStateChanged(runtime.fbAuth, handleAuthStateChanged);
    updateAuthUI();
    return true;
  } catch {
    updateCloudFallbackBanner(true);
    updateAuthUI();
    syncCuratedBannerState();
    return false;
  }
}

export async function retryFirebaseConnection() {
  const ok = await initFirebase(true);
  if (ok) {
    showToast('Cloud sync connected');
  } else {
    showToast('Cloud sync still unavailable — continuing in local mode');
  }
}

export function openAuthOrAccount() {
  if (runtime.currentUser) {
    updateAuthUI();
    updateVerifyBanner();
    openDialog('accountDialog');
    return;
  }
  clearError('authErrorMsg');
  openDialog('authDialog');
}

export async function finishOnboarding(choice) {
  if (!runtime.currentUser || !runtime.fbDb) return;

  if (choice === 'local') {
    load(STORAGE_KEY, true);
    const ts = nextTimestamp();
    state.items.forEach((item) => {
      item.u = ts;
    });
  } else if (choice === 'starter') {
    seedStarterToWatch();
  } else {
    state.items = [];
  }

  state.ownerName = getOwnerDisplayName();
  state.updatedAt = new Date().toISOString();
  state.items.forEach((item) => cloudSync.pendingIds.add(item.id));
  cloudSync.pendingRoot = true;
  savePendingQueue();
  save(false);
  updateAppBranding();
  render();
  closeDialog('onboardingDialog');

  await flushPendingItems();
  attachPerItemListeners(runtime.currentUser.uid);
  showToast('Your personal watchlist is ready!');
}

export function switchAuthMode(mode) {
  runtime.authMode = mode;
  clearError('authErrorMsg');
  const isSignup = mode === 'signup';
  const loginTab = document.getElementById('authTabLogin');
  const signupTab = document.getElementById('authTabSignup');
  if (loginTab) {
    loginTab.className = `auth-tab ${!isSignup ? 'active' : ''}`;
    loginTab.setAttribute('aria-selected', String(!isSignup));
  }
  if (signupTab) {
    signupTab.className = `auth-tab ${isSignup ? 'active' : ''}`;
    signupTab.setAttribute('aria-selected', String(isSignup));
  }
  document.getElementById('authNameGroup').hidden = !isSignup;
  document.getElementById('forgotRow').hidden = isSignup;
  const pwInput = document.getElementById('authPasswordInput');
  if (pwInput) pwInput.autocomplete = isSignup ? 'new-password' : 'current-password';
  document.getElementById('authSubmitBtn').textContent = isSignup ? 'Create Account' : 'Sign In';
  const titleSpan = document.querySelector('#authModalTitle span');
  if (titleSpan)
    titleSpan.textContent = isSignup ? 'Create Your Watchlist Account' : 'Sign In to Your Watchlist';
}

function requireFirebaseConfigured() {
  const sdk = getLoadedFirebaseSdk();
  if (isFirebaseConfigured() && sdk && runtime.fbAuth) return true;
  showError(
    'authErrorMsg',
    'Cloud sign-in is unavailable right now. Working in local mode — click Retry when online.'
  );
  return false;
}

export async function signInWithGoogle() {
  clearError('authErrorMsg');
  if (!requireFirebaseConfigured()) return;
  const sdk = getLoadedFirebaseSdk();
  const provider = new sdk.GoogleAuthProvider();
  try {
    await sdk.signInWithPopup(runtime.fbAuth, provider);
    showToast('Signed in with Google!');
  } catch (err) {
    if (
      err.code === 'auth/popup-blocked' ||
      err.code === 'auth/operation-not-supported-in-this-environment'
    ) {
      showError('authErrorMsg', mapFirebaseError({ code: 'auth/popup-blocked' }));
      await sdk.signInWithRedirect(runtime.fbAuth, provider);
    } else if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
      showError('authErrorMsg', mapFirebaseError(err));
    }
  }
}

export async function submitEmailAuth(event) {
  event.preventDefault();
  clearError('authErrorMsg');
  if (!requireFirebaseConfigured()) return;
  const sdk = getLoadedFirebaseSdk();

  const emailEl = document.getElementById('authEmailInput');
  const pwEl = document.getElementById('authPasswordInput');
  const submitBtn = document.getElementById('authSubmitBtn');
  const email = (emailEl?.value || '').trim();
  const password = pwEl?.value || '';
  const name = sanitizeTitle(document.getElementById('authNameInput').value).slice(0, MAX_OWNER_NAME_LENGTH);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError('authErrorMsg', 'Enter a valid email address.');
    emailEl?.focus();
    return;
  }
  if (password.length < 6) {
    showError('authErrorMsg', 'Password must be at least 6 characters.');
    pwEl?.focus();
    return;
  }

  const prevLabel = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = runtime.authMode === 'signup' ? 'Creating account…' : 'Signing in…';
  }

  try {
    if (runtime.authMode === 'signup') {
      const cred = await sdk.createUserWithEmailAndPassword(runtime.fbAuth, email, password);
      if (name && cred.user) {
        await sdk.updateProfile(cred.user, { displayName: name });
      }
      if (cred.user) {
        sdk.sendEmailVerification(cred.user).catch(() => {});
      }
      state.ownerName = name || email.split('@')[0];
      showToast('Account created! Verification email sent.');
    } else {
      await sdk.signInWithEmailAndPassword(runtime.fbAuth, email, password);
      showToast('Welcome back!');
    }
  } catch (err) {
    showError('authErrorMsg', mapFirebaseError(err));
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = prevLabel || (runtime.authMode === 'signup' ? 'Create Account' : 'Sign In');
    }
  }
}

export async function resendVerificationEmail() {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.currentUser) return;
  try {
    await sdk.sendEmailVerification(runtime.currentUser);
    showToast('Verification link sent to your email.');
  } catch (err) {
    showToast(mapFirebaseError(err));
  }
}

export async function refreshVerificationStatus() {
  if (!runtime.currentUser || !runtime.currentUser.reload) return;
  try {
    await runtime.currentUser.reload();
    runtime.currentUser = runtime.fbAuth?.currentUser || runtime.currentUser;
    updateVerifyBanner();
    if (runtime.currentUser.emailVerified) {
      showToast('Email verified!');
    } else {
      showToast('Not verified yet — please click the link in your email.');
    }
  } catch (err) {
    showToast(mapFirebaseError(err));
  }
}

export async function resetUserPassword() {
  clearError('authErrorMsg');
  if (!requireFirebaseConfigured()) return;
  const sdk = getLoadedFirebaseSdk();
  const email = document.getElementById('authEmailInput').value.trim();
  if (!email) {
    showError('authErrorMsg', 'Enter your email address above first, then click Forgot password.');
    document.getElementById('authEmailInput').focus();
    return;
  }
  try {
    await sdk.sendPasswordResetEmail(runtime.fbAuth, email);
    showToast('Password reset email sent!');
  } catch (err) {
    showError('authErrorMsg', mapFirebaseError(err));
  }
}

export async function saveDisplayName() {
  if (!runtime.currentUser) return;
  const sdk = getLoadedFirebaseSdk();
  const input = document.getElementById('profileDisplayNameInput');
  const newName = sanitizeTitle(input.value).slice(0, MAX_OWNER_NAME_LENGTH);
  if (!newName) return;

  state.ownerName = newName;
  if (sdk) sdk.updateProfile(runtime.currentUser, { displayName: newName }).catch(() => {});
  updateAppBranding();
  save(true, [], true);
  updateAuthUI();
  showToast('Display name updated!');
}

export async function signOutUser() {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.fbAuth) return;
  if (cloudSync.pendingIds.size > 0 || cloudSync.pendingRoot) {
    await flushPendingItems();
  }
  await sdk.signOut(runtime.fbAuth);
  closeDialog('accountDialog');
  showToast('Signed out');
}

export function openDeleteAccountDialog() {
  clearError('deleteErrorMsg');
  document.getElementById('deleteConfirmInput').value = '';
  const pwInput = document.getElementById('deleteReauthPassword');
  if (pwInput) pwInput.value = '';
  const needsPassword = Boolean(
    runtime.currentUser &&
    Array.isArray(runtime.currentUser.providerData) &&
    runtime.currentUser.providerData.some((p) => p && p.providerId === 'password')
  );
  document.getElementById('deleteReauthPasswordGroup').hidden = !needsPassword;
  closeDialog('accountDialog');
  openDialog('deleteAccountDialog');
}

export async function handleDeleteAccountSubmit(event) {
  event.preventDefault();
  clearError('deleteErrorMsg');
  if (!runtime.currentUser || !runtime.fbDb) return;

  const confirmText = document.getElementById('deleteConfirmInput').value.trim();
  if (confirmText !== 'DELETE') {
    showError('deleteErrorMsg', 'Please type DELETE in all caps to confirm.');
    return;
  }

  const uid = runtime.currentUser.uid;
  const cacheKey = activeStorageKey();
  const pendingKey = activePendingKey();
  const isPasswordUser =
    Array.isArray(runtime.currentUser.providerData) &&
    runtime.currentUser.providerData.some((p) => p && p.providerId === 'password');
  const pw = document.getElementById('deleteReauthPassword').value;

  const sdk = getLoadedFirebaseSdk();
  if (!sdk) {
    showError('deleteErrorMsg', 'Cloud sync is unavailable right now. Please try again later.');
    return;
  }

  const submitBtn = document.getElementById('confirmDeleteAccountBtn');
  if (submitBtn) submitBtn.disabled = true;

  try {
    // Step 1: Re-authenticate FIRST before deleting any cloud data
    try {
      if (isPasswordUser) {
        if (!pw) {
          document.getElementById('deleteReauthPasswordGroup').hidden = false;
          showError('deleteErrorMsg', 'Please enter your password to confirm deletion.');
          return;
        }
        const cred = sdk.EmailAuthProvider.credential(runtime.currentUser.email, pw);
        await sdk.reauthenticateWithCredential(runtime.currentUser, cred);
      } else {
        const provider = new sdk.GoogleAuthProvider();
        await sdk.reauthenticateWithPopup(runtime.currentUser, provider);
      }
    } catch (reauthErr) {
      if (
        reauthErr?.code === 'auth/popup-closed-by-user' ||
        reauthErr?.code === 'auth/cancelled-popup-request'
      ) {
        showError('deleteErrorMsg', 'Re-authentication cancelled. No data or account was deleted.');
      } else {
        showError('deleteErrorMsg', mapFirebaseError(reauthErr));
      }
      return;
    }

    // Step 2: Delete Firestore cloud items & root doc (if this fails partway, keep auth active so user can retry)
    tearDownSyncListeners();
    try {
      await deleteAllCloudDocsForUser(uid);
    } catch {
      showError(
        'deleteErrorMsg',
        'Failed while deleting your cloud watchlist items (some items may still remain). Your login is intact — click Permanently Delete to retry.'
      );
      return;
    }

    // Step 3: Delete Firebase Auth account and clear local cache
    await sdk.deleteUser(runtime.currentUser);
    try {
      localStorage.removeItem(cacheKey);
      if (pendingKey) localStorage.removeItem(pendingKey);
    } catch {}
    closeDialog('deleteAccountDialog');
    showToast('Your account and cloud data have been permanently deleted.');
  } catch (err) {
    showError('deleteErrorMsg', mapFirebaseError(err));
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}
