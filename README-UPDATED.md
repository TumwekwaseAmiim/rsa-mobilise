# RSA Mobilise — Updated Complete Project

This package preserves the existing RSA Mobilise website, Firebase configuration,
content, photos, daily AGM countdown cards, and sharing behaviour.

## What was updated

- `public/styles.css`: final animated yellow Share & Invite button with a dancing finger.
- `public/index.html`: cache-busting versions for CSS and JavaScript.
- `public/service-worker.js`: v14 service worker; network-first for HTML/CSS/JS so deployments are not hidden by stale cached code.
- `public/app.js`: requests an immediate service-worker update check.
- `firebase.json`: no-cache headers for HTML, CSS, JavaScript, web manifest and service worker.
- Matching root copies of the website files are kept in sync.

The original daily sharing captions and slogan inside `share.js` have been retained.
The original project assets and Firebase Hosting target are retained.

## Deploy

Open Command Prompt in this project folder and run:

```cmd
firebase deploy --only hosting
```

Do not deploy Firestore rules as part of this visual update.

## Test on the phone

1. Open the website in Chrome, not an old home-screen shortcut for the first test.
2. Visit `https://rwamwanja-students-association-1793e.web.app/?refresh=20261220`.
3. Confirm the yellow button displays a dancing finger and `TAP TO SHARE`.
4. If the installed PWA still shows an older version, close it fully and reopen Chrome once while online. The new service worker should activate and replace the old cache.

## Project layout

- `public/` is the Firebase Hosting deployment folder.
- Root-level HTML/CSS/JS copies are retained for editing convenience.
- Keep `assets/` and all existing image files in place.
