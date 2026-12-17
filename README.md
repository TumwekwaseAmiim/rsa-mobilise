# Rwamwanja Students Association — RSA Mobilise

A responsive public-facing website for Rwamwanja Students Association. It is separate from the existing RSA Digital Platform used for official records.

## Included
- Public RSA Mobilise homepage and sections for AGM 2026, patron, activities, student stories, gallery and contacts.
- Actual photographs supplied in the conversation, organised into activity folders.
- Live countdown to **30 December 2026 at exactly 9:00 AM Africa/Kampala (UTC+3)**. At the target time it displays **AGM IS NOW**.
- Event date, venue and 9:00 AM arrival instruction always visible on the event section.
- RSA President contact: **Kasasira Kenneth — +256 788 336211**, with call and WhatsApp links.
- Responsive navigation and installable PWA foundation.
- Firebase admin portal for publishing public announcements, reviewing community comments, and viewing visitor statistics.
- Community comment form with administrator approval before public display.
- Privacy-conscious visit counting: one record per browser per Uganda calendar day, no IP address collection, with the administrator browser automatically excluded after admin sign-in.
- RSA logo retained in the public header, admin portal, favicon and installable PWA manifest.

## Run locally
Because the app uses JavaScript modules, serve the folder over HTTP rather than opening `index.html` as a file. For example:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Deploy to Firebase Hosting
1. Create or select the Firebase project for RSA Mobilise.
2. Copy the Firebase Web App configuration into `firebase-config.js`.
3. Install Firebase CLI and run `firebase login`.
4. From this project folder run `firebase init hosting` and choose this folder as the public directory. Configure as a single-page app: **No** (the project has `index.html` and `admin.html`).
5. Deploy with `firebase deploy --only hosting`.
6. Publish `firestore.rules` with `firebase deploy --only firestore:rules` after enabling Firestore.

A sample `firebase.json` is included; adjust project settings as needed.

## Admin portal setup
1. Enable Email/Password authentication in Firebase Authentication.
2. Create the administrator user in Firebase Console.
3. Grant the account the Firebase custom claim `admin: true` using a trusted server environment with Firebase Admin SDK. Never place service-account credentials in this website. Example Node.js Admin SDK snippet to run securely on a trusted machine:

```js
await getAuth().setCustomUserClaims('FIREBASE_AUTH_UID', { admin: true });
```

4. Sign in at `/admin.html`. The Firestore rules allow public read access only to the public announcement document and restrict writes to accounts with the `admin` custom claim.

The admin portal manages homepage announcements, visitor statistics and comment moderation. The AGM date and countdown are deliberately fixed in the source for this event build.

## Visitor statistics and community comments
1. Publish the included `firestore.rules` to the same Firebase project. Review the rules before deployment if you have other collections in this project; this ruleset denies access to collections not explicitly listed.
2. Visitor records are stored in `visits`. A browser is counted at most once per day while its local browser storage remains available. The administrator's browser is automatically excluded after successful admin sign-in; the admin dashboard also provides an exclusion checkbox.
3. The visitor figures are approximate, not audited analytics. Clearing browser storage, using another browser/device, or blocking browser storage can affect counting. No IP address is collected.
4. Community submissions are stored in `comments` with `status: pending`. Only comments approved by an administrator are shown publicly. Administrators can approve, reject or delete pending comments.
5. For stronger abuse protection before a high-traffic launch, configure Firebase App Check and consider additional rate-limiting controls. Public comment submissions can otherwise be spammed.

The public site queries only approved comments. Firestore security rules enforce that public visitors cannot read pending comments or approve their own submissions.

## Event configuration
- Date: Wednesday, 30 December 2026.
- Countdown target: 09:00 Africa/Kampala (UTC+3), equivalent to 06:00 UTC.
- Arrival instruction: Students should reach Nyumbani Social Hall by 9:00 AM.
- AGM and graduation venue: Nyumbani Social Hall.
- Football match venue: Rwamwanja Stadium.
- Programme: Annual General Meeting; Student Leadership Elections; Grand Graduation Ceremony; Football Match — Graduate Students vs S.6 and S.4 Vacists.

## Media and permissions
Photographs were supplied by the project owner and retained as project assets. Before publishing, confirm permission to publish identifiable people, especially students and school learners. Check names, dates, school identities and captions for accuracy. The Patron's support statement is presented as the Association's description and should be fact-checked/approved by RSA before public launch.

## Branding and developer credit
The supplied RSA logo is used. Footer credit: **Designed & Developed by Eng. Amiim Tumwekwase — Software Engineer | Digital Solutions Developer**.


## Responsive design and motion
This revision includes mobile-specific image framing, avoids reusing the same AGM photo in both the hero and first gallery tile, adds subtle entrance and hover animations, and respects reduced-motion accessibility settings. Review all supplied photographs on both desktop and mobile before publishing; image focal points can still vary by device.
