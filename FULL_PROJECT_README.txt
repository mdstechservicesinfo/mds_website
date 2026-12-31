MDS SOFTWARE DEVELOPMENT SERVICES — COMPLETE PROJECT SOURCE

This archive contains the complete MDS React + Firebase project source, including:
- Public website pages and components
- Firebase client configuration and Firestore security rules
- Phase 2 lead-management dashboard and admin login
- Two-template EmailJS integration (internal notification + customer communication)
- MDS-branded quotation PDF generator with PHP currency formatting
- Enlarged admin dashboard typography
- Private admin routes: /secretlogin and /secretlogin/dashboard
- Firebase Admin custom-claim setup script

INSTALLATION
1. Extract this archive. The extracted folder is named mds_website.
2. Open that folder in VS Code.
3. Open Terminal in the project folder.
4. Run: npm install
5. Run: npm start

To create a production build: npm run build

IMPORTANT
- node_modules is intentionally not included; npm install restores dependencies from package-lock.json.
- .git history and local build/cache files are not included.
- Never put your Firebase service-account JSON key in this project, src/, public/, Git, or Firebase Hosting.
- The Firebase client config in src/firebase/config.js is the public web-app configuration, not an Admin SDK private key.
- Existing Firebase Authentication, custom admin claim, and Firestore rules are required for the private dashboard.
- EmailJS templates remain configured in your EmailJS account. The project is configured to reuse template_f7zna3a and template_hsz2rod.
- Quotation PDFs are generated and downloaded locally in the administrator's browser. They are not uploaded to Firebase Storage and no public customer PDF links are created.
- The admin route name is less obvious, but route secrecy is not a security control. Firebase Authentication, the admin custom claim, and Firestore rules enforce access.
