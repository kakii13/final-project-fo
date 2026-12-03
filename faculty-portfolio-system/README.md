# SorSU Faculty Portfolio Portal

A responsive Vite + React + TypeScript application for managing SorSU Bulan Campus faculty portfolios. Faculty profiles and portfolio metadata are stored in Firebase Cloud Firestore. Uploaded documents are stored in Firebase Storage. Authentication uses Firebase Authentication and role data in the `users` collection.

## Run locally

```bash
npm install
npm run dev
```

Create a Firebase project, enable Cloud Firestore and Firebase Storage, then copy `.env.example` to `.env.local` and fill in the Firebase web app configuration values.
This workspace's ignored `.env.local` currently targets Firebase project `faculty-vr1`, and `.firebaserc` selects the same project for Firebase CLI commands. Verify that this is the project shown as **faculty v1** in your Firebase Console before deploying.

Enable **Authentication → Sign-in method → Email/Password** and create the Firestore database. To provision an administrator, first create the user in Firebase Authentication, then create `users/{that user's UID}` in Firestore with `uid` (the same UID), `name`, `email`, and `role: "admin"`. Do not assign administrator roles from the public sign-up form. Faculty accounts created through the app receive their own `users` and `faculty` documents automatically.

New faculty registrations are stored with `role: "faculty"` and `status: "pending"`. Administrators approve them from **Account Approvals**; only profiles with `status: "approved"` can read or write faculty records and portfolio files. Existing faculty profiles must also be explicitly marked approved in Firestore.

Deploy the included Firestore and Storage rules to the selected project with `firebase deploy --only firestore:rules,storage`. Faculty data listeners are scoped to the signed-in faculty UID; administrator listeners require an administrator profile.

Open the local URL printed by Vite. In Visual Studio Code, open this folder, run the commands in the integrated terminal, then use **Run and Debug** or the terminal to start the development server.

## Account setup

Create Firebase Authentication users, then create matching `users` documents. Set `role: "admin"` for administrators or `role: "faculty"` for faculty, and set `facultyId` to the matching UID for faculty accounts.

New faculty can register on the sign-in screen. Password management is handled entirely by Firebase Authentication.

## Features

- Role-aware navigation and dashboards for administrators and faculty
- Faculty self-registration with an administrator approval queue; portfolio access is denied until approval
- Faculty CRUD, search, portfolio category document upload/replacement/removal, progress indicators, and administrator review with approval or revision feedback per document
- File validation for PDF, Word, Excel, JPG, and PNG documents up to 2 GB
- Cloud-persisted faculty data and portfolio metadata, analytics, department summaries, CSV report export, and print/PDF workflow
- Responsive layout for desktop and mobile

Uploaded file content is stored in Firebase Storage. Faculty profiles and document metadata are stored in Cloud Firestore. Configure Firebase Security Rules, secure authentication, and authorization before production deployment.
