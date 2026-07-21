// ============================================================
// auth.js — Sentrix Workout Tracker
// Handles: Email/Password Sign Up + Sign In + Google Sign-In
//          Auth state watching, profile display, sign out
// ============================================================

// ---- Google Auth Provider ----
let googleProvider;

function setupAuthProviders() {
  googleProvider = new firebase.auth.GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

// ---- Auth State Observer ----
// Called once on app load. Shows login screen or main app based on auth state.
function watchAuthState() {
  getAuth().onAuthStateChanged(user => {
    if (user) {
      // Signed in — show the main app
      showMainApp(user);
    } else {
      // Not signed in — show login screen
      showLoginScreen();
    }
  });
}

function showLoginScreen() {
  document.getElementById('screen-auth').classList.remove('hidden');
  document.getElementById('app-shell').classList.add('hidden');
  clearAuthError();
}

function showMainApp(user) {
  document.getElementById('screen-auth').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');

  // Update profile screen with real user info
  updateProfileUI(user);

  // Migrate any existing localStorage data to Firestore (first login only)
  migrateLocalStorageToFirestore(user.uid);

  // Load cloud data and render
  loadDataFromFirestore(user.uid).then(() => {
    renderToday();
    renderDayPills();
    renderWeekDay(selectedWeekDay);
    renderProgress();
  });
}

// ---- Profile UI ----
function updateProfileUI(user) {
  const nameEl   = document.getElementById('profileUserName');
  const emailEl  = document.getElementById('profileUserEmail');
  const avatarEl = document.getElementById('profileAvatar');

  if (nameEl)  nameEl.textContent  = user.displayName || 'Sentrix Member';
  if (emailEl) emailEl.textContent = user.email || '';
  if (avatarEl) {
    if (user.photoURL) {
      avatarEl.innerHTML = `<img src="${user.photoURL}" alt="avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    } else {
      // Initials avatar
      const initials = (user.displayName || user.email || 'S')
        .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
      avatarEl.textContent = initials;
    }
  }
}

// ---- Email / Password Sign Up ----
async function handleSignUp() {
  const email = document.getElementById('authEmail').value.trim();
  const pass  = document.getElementById('authPassword').value;
  const name  = document.getElementById('authName').value.trim();

  if (!email || !pass) { showAuthError('Email and password are required.'); return; }
  if (pass.length < 6) { showAuthError('Password must be at least 6 characters.'); return; }

  setAuthLoading(true);
  try {
    const cred = await getAuth().createUserWithEmailAndPassword(email, pass);
    if (name) await cred.user.updateProfile({ displayName: name });
    // onAuthStateChanged fires automatically — no manual redirect needed
  } catch (err) {
    showAuthError(friendlyAuthError(err.code));
  } finally {
    setAuthLoading(false);
  }
}

// ---- Email / Password Sign In ----
async function handleSignIn() {
  const email = document.getElementById('authEmail').value.trim();
  const pass  = document.getElementById('authPassword').value;

  if (!email || !pass) { showAuthError('Please enter your email and password.'); return; }

  setAuthLoading(true);
  try {
    await getAuth().signInWithEmailAndPassword(email, pass);
  } catch (err) {
    showAuthError(friendlyAuthError(err.code));
  } finally {
    setAuthLoading(false);
  }
}

// ---- Google Sign-In ----
async function handleGoogleSignIn() {
  setAuthLoading(true);
  try {
    await getAuth().signInWithPopup(googleProvider);
  } catch (err) {
    if (err.code !== 'auth/popup-closed-by-user') {
      showAuthError(friendlyAuthError(err.code));
    }
  } finally {
    setAuthLoading(false);
  }
}

// ---- Sign Out ----
async function handleSignOut() {
  if (!confirm('Sign out of Sentrix?')) return;
  await getAuth().signOut();
  // Clear in-memory data on sign out
  data = {};
}

// ---- Toggle Sign Up / Sign In mode ----
let isSignUpMode = false;
function toggleAuthMode() {
  isSignUpMode = !isSignUpMode;
  clearAuthError();

  const nameRow   = document.getElementById('authNameRow');
  const submitBtn = document.getElementById('authSubmitBtn');
  const toggleMsg = document.getElementById('authToggleMsg');
  const toggleBtn = document.getElementById('authToggleBtn');
  const titleEl   = document.getElementById('authTitle');

  if (isSignUpMode) {
    nameRow.classList.remove('hidden');
    submitBtn.textContent = 'Create Account';
    toggleMsg.textContent = 'Already have an account?';
    toggleBtn.textContent = 'Sign In';
    titleEl.textContent   = 'Create Account';
  } else {
    nameRow.classList.add('hidden');
    submitBtn.textContent = 'Sign In';
    toggleMsg.textContent = "Don't have an account?";
    toggleBtn.textContent = 'Sign Up';
    titleEl.textContent   = 'Welcome Back';
  }
}

function authSubmit() {
  if (isSignUpMode) handleSignUp();
  else              handleSignIn();
}

// ---- UI Helpers ----
function showAuthError(msg) {
  const el = document.getElementById('authError');
  if (el) { el.textContent = msg; el.classList.remove('hidden'); }
}
function clearAuthError() {
  const el = document.getElementById('authError');
  if (el) { el.textContent = ''; el.classList.add('hidden'); }
}
function setAuthLoading(loading) {
  const btn = document.getElementById('authSubmitBtn');
  const gBtn = document.getElementById('googleSignInBtn');
  if (btn)  btn.disabled  = loading;
  if (gBtn) gBtn.disabled = loading;
  if (btn)  btn.textContent = loading ? 'Please wait…' : (isSignUpMode ? 'Create Account' : 'Sign In');
}

// ---- Friendly error messages ----
function friendlyAuthError(code) {
  const map = {
    'auth/invalid-email':           'That email address looks invalid.',
    'auth/user-disabled':           'This account has been disabled.',
    'auth/user-not-found':          'No account found with that email.',
    'auth/wrong-password':          'Incorrect password.',
    'auth/email-already-in-use':    'An account already exists with that email.',
    'auth/weak-password':           'Password is too weak — use 6+ characters.',
    'auth/network-request-failed':  'Network error. Check your connection.',
    'auth/too-many-requests':       'Too many attempts. Try again in a moment.',
    'auth/invalid-credential':      'Incorrect email or password.',
  };
  return map[code] || `Sign-in failed (${code}). Try again.`;
}

// ---- Firestore: save weight data ----
async function saveDataToFirestore(key, value) {
  const user = getAuth().currentUser;
  if (!user) return;

  const weekKey = getCurrentWeekKey();
  try {
    await getDb()
      .collection('users').doc(user.uid)
      .collection('workouts').doc(weekKey)
      .set({ [key]: value }, { merge: true });
  } catch (err) {
    console.error('Firestore save error:', err);
  }
}

async function deleteDataFromFirestore(key) {
  const user = getAuth().currentUser;
  if (!user) return;

  const weekKey = getCurrentWeekKey();
  try {
    await getDb()
      .collection('users').doc(user.uid)
      .collection('workouts').doc(weekKey)
      .update({ [key]: firebase.firestore.FieldValue.delete() });
  } catch (err) {
    // Field didn't exist — that's fine
  }
}

// ---- Firestore: load all workout data ----
async function loadDataFromFirestore(uid) {
  const weekKey = getCurrentWeekKey();
  try {
    const doc = await getDb()
      .collection('users').doc(uid)
      .collection('workouts').doc(weekKey)
      .get();

    if (doc.exists) {
      data = doc.data() || {};
    } else {
      data = {};
    }
  } catch (err) {
    console.error('Firestore load error:', err);
    data = {};
  }
}

// ---- Week key helper (e.g. "2026-W29") ----
function getCurrentWeekKey() {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekNum = Math.ceil(((now - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

// ---- Migrate localStorage → Firestore on first login ----
async function migrateLocalStorageToFirestore(uid) {
  const MIGRATED_KEY = `sentrix_migrated_${uid}`;
  if (localStorage.getItem(MIGRATED_KEY)) return; // Already done

  const weekKey = getCurrentWeekKey();
  const payload = {};
  let hasSomething = false;

  // Collect all wt_* keys from localStorage
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('wt_')) {
      const val = localStorage.getItem(key);
      if (val) { payload[key] = val; hasSomething = true; }
    }
  }

  if (hasSomething) {
    try {
      await getDb()
        .collection('users').doc(uid)
        .collection('workouts').doc(weekKey)
        .set(payload, { merge: true });
      console.log('✅ Migrated localStorage data to Firestore');
    } catch (err) {
      console.error('Migration failed:', err);
    }
  }

  localStorage.setItem(MIGRATED_KEY, '1');
}
