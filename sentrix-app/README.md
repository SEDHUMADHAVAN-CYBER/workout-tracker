# Sentrix Workout Tracker

A compact, installable workout tracker app for **Sentrix Cyber Club**, built as a
Progressive Web App (PWA) — meaning it behaves like a native app (full-screen,
home-screen icon, offline shell) on both Android and iOS from a single codebase.

## What's inside
```
sentrix-app/
├── index.html          → app shell + all screens (Today / Week / Progress / Profile)
├── app.js               → app logic (rendering, storage, navigation, demo modal)
├── app-data.js           → your 6-day workout split + real exercise demo data
├── manifest.webmanifest  → PWA install config (name, icons, theme color)
├── service-worker.js     → offline caching
└── icons/                → app icons generated from your Sentrix logo,
                             with a gym barbell accent added
```

## Try it right now (no build step)
1. Unzip the folder.
2. From inside `sentrix-app/`, run a local server (needed because service workers
   require http, not `file://`):
   ```
   python3 -m http.server 8080
   ```
3. On your phone, open `http://<your-computer's-LAN-IP>:8080` in Chrome (Android)
   or Safari (iPhone) — make sure your phone is on the same Wi-Fi.
4. **Android/Chrome:** tap ⋮ → "Add to Home screen".
   **iPhone/Safari:** tap the Share icon → "Add to Home Screen".
5. Launch it from your home screen — it opens full-screen with your Sentrix icon,
   no browser bars, just like a native app.

You can also just double-click `index.html` to preview it in a desktop browser
(the demo photos and install prompt need real hosting/HTTPS to fully work, but
the tracker itself works fine locally).

## Turning this into a real installable .apk / .ipa
A PWA is the practical MVP I can hand you directly from this chat — I can't compile
and sign native binaries here. To get an actual `.apk` (Android) or `.ipa` (iOS)
from this exact code, the fastest path is **Capacitor**:

```bash
npm install -g @capacitor/cli
npm init -y
npm install @capacitor/core @capacitor/android @capacitor/ios
npx cap init "Sentrix Workout Tracker" "com.sentrixcyberclub.workouttracker"
# copy this sentrix-app folder's contents into ./www
npx cap add android
npx cap add ios
npx cap open android   # opens Android Studio → Build > Build APK
npx cap open ios       # opens Xcode → Product > Archive (needs a Mac + Apple dev account)
```
Capacitor wraps the existing HTML/CSS/JS as-is (no rewrite needed) and gives you
real app icons/splash from the `icons/` folder already included.

## Data & privacy
- All logged weights are stored locally on-device (`localStorage`) — nothing is
  sent to a server, no account needed.
- Exercise demo photos load from **Free Exercise DB** (public domain / Unlicense),
  hosted on GitHub — a connection is needed the first time each demo is viewed.

## Customizing the split
Edit `app-data.js` → the `DAYS` array. Each day has `day`, `label`, `name`, `type`
(`push`/`pull`/`legs`/`rest`), `tip`, and an `exercises` array of `{name, sets, reps}`.
If you rename or add an exercise, add a matching entry to `EXERCISE_MEDIA` (same
file) with `images: ["Folder_Name/0.jpg","Folder_Name/1.jpg"]` from
https://github.com/yuhonas/free-exercise-db, or it'll fall back to a generic tip.

---
Developed by [Sedhu Madhavan](https://www.linkedin.com/in/sedhu-madhavan-cyber)
