// ============================================================
// firebase-config.js — Sentrix Workout Tracker
// ============================================================
// STEP: Replace the placeholder values below with YOUR Firebase
// project config. Get it from:
//   Firebase Console → Project Settings → Your Apps → SDK setup
// ============================================================

const FIREBASE_CONFIG = {
  apiKey:            "REPLACE_WITH_YOUR_API_KEY",
  authDomain:        "REPLACE_WITH_YOUR_AUTH_DOMAIN",       // e.g. sentrix-app.firebaseapp.com
  projectId:         "REPLACE_WITH_YOUR_PROJECT_ID",         // e.g. sentrix-app
  storageBucket:     "REPLACE_WITH_YOUR_STORAGE_BUCKET",     // e.g. sentrix-app.appspot.com
  messagingSenderId: "REPLACE_WITH_YOUR_MESSAGING_SENDER_ID",
  appId:             "REPLACE_WITH_YOUR_APP_ID"
};

// ---- Firebase SDK (loaded via CDN in index.html) ----
// Initialize the app once and export shared instances
let _app, _auth, _db;

function initFirebase() {
  if (_app) return; // already initialized
  _app  = firebase.initializeApp(FIREBASE_CONFIG);
  _auth = firebase.auth();
  _db   = firebase.firestore();

  // Enable Firestore offline persistence (works offline, syncs when back online)
  _db.enablePersistence({ synchronizeTabs: true }).catch(err => {
    if (err.code === 'failed-precondition') {
      console.warn('Firestore persistence: multiple tabs open, persistence enabled in one tab only.');
    } else if (err.code === 'unimplemented') {
      console.warn('Firestore persistence not supported in this browser.');
    }
  });
}

function getAuth() { return _auth; }
function getDb()   { return _db;   }
