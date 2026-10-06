# Webmasters Esports Tournament Manager

## Firebase setup

1. Create a Firebase project and add a Web app in Firebase Console.
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. In **Authentication → Users**, create an account for each organizer. The site has no public sign-up flow.
4. Create a **Cloud Firestore** database.
5. Copy `.env.example` to `.env.local` and replace each placeholder with the matching value from the Firebase Web app configuration. These `VITE_FIREBASE_*` values are public client configuration, not server secrets. Analytics initializes when a measurement ID is configured and the browser supports it.
6. For each organizer, copy their Authentication user UID and create an empty Firestore document in the `organizers` collection with that UID as its document ID.
7. Publish the rules in `firestore.rules` from **Firestore Database → Rules**. Tournament data can be read publicly for the standings pages; only users with an `organizers/{uid}` record can write it.
8. Run `npm run dev` again after changing `.env.local`.

The app stores the shared tournament in the Firestore document `tournaments/current`. Changes are synced live to visitors and organizers. Existing data in this browser's local storage is retained as a fallback and is uploaded when an organizer signs in if no cloud tournament exists. Without Firebase configuration, the app continues to use local browser storage.

The organizer routes use Firebase Authentication. Firestore rules independently require an organizer UID allowlist record, so simply signing in is not sufficient to write tournament data.

## Deploy with Firebase Hosting

1. Install Node.js if it is not installed.
2. From the project folder, sign in to Firebase CLI:

   ```powershell
   npx firebase-tools login
   ```

3. Build and deploy the site and Firestore security rules:

   ```powershell
   npm run build
   npx firebase-tools deploy --only hosting,firestore:rules
   ```

   The Firebase project alias in `.firebaserc` is `ucb-intramurals`; the deployment command will show the Hosting URL when it finishes.

4. In Firebase Console, open **Authentication → Settings → Authorized domains** and ensure your Hosting domain is listed. Then create the organizer UID document described above in Firestore.

For later updates, run the build and deploy commands again. The `.env.local` values are embedded in the built client bundle by Vite; never put private server credentials in `VITE_*` variables.
