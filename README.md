# MDS Software Development Services — Phase 1

This is the Phase 1 correction and stabilization update to the MDS website. It is based on the supplied MDS React project and retains its existing dark monochrome visual direction and original application features.

## Phase 1 changes

- Corrected service descriptions to reflect the four current service areas: websites, web applications, mobile applications, and desktop/local systems.
- Removed unsupported technology claims and standardized the public technology list to the stack currently identified by MDS.
- Clarified that mobile-app projects are scoped through consultation and are not available in the instant estimate builder.
- Removed unsupported response-time and continuous-support promises; post-launch support is described as part of an agreed project scope.
- Corrected the website base-page count, separated the basic included contact form from the paid advanced form option, and removed overlapping user-scale ranges.
- Reframed calculator totals as estimates, clarified that timeline ranges are planning targets, and made payment milestones/turnover subject to the approved proposal and service agreement.
- Removed hard-coded 50/50 payment amounts from generated quote PDFs and email quotations.
- Added semantic form submission, associated labels, accessible validation messages, and clearer PDF-generation error feedback.
- Corrected the mobile Contact button text contrast, ensured the brand slogan can display on mobile, and improved mobile menu keyboard/ARIA behavior.
- Consolidated analytics to the existing React GA4 property and explicit route pageviews; removed the second Firebase Analytics initializer.
- Updated page metadata, Open Graph/Twitter descriptions, browser title, and PWA manifest to use the current MDS name and slogan.
- Replaced the starter Create React App test with an MDS homepage/navigation test.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm start
```

The development server normally opens at `http://localhost:3000`.

## Test and build

```bash
npm test -- --watchAll=false
npm run build
```

## Firebase Hosting

```bash
npm run build
firebase deploy --only hosting
```

The project is configured to deploy the generated `build` folder through Firebase Hosting.

## Important notes

- `node_modules` is not included; install dependencies with `npm install`.
- The existing Firestore and EmailJS integrations remain in place. Confirm those services, credentials, and Firestore security rules in their respective accounts before production deployment.
- Analytics retains the existing GA4 property ID configured in `src/index.js`. The Firebase Analytics initializer was removed to avoid loading a second measurement property.
- The Packages configurator produces an indicative estimate. Final scope, schedule, pricing, payment milestones, quotation validity, and file handover must be confirmed in the approved proposal and service agreement.


## Firestore rules deployment (required for form storage)

The project includes `firestore.rules`, which permits validated public **create-only** submissions to the two collections used by the website:

- `contacts` — general contact form submissions.
- `package_inquiries` — package quotation requests.

Public users cannot read, update, or delete those records, and all other collections are denied by default.

Deploy the rules from the project folder after signing in to the Firebase CLI:

```bash
firebase login
firebase deploy --only firestore:rules
```

The selected Firebase project in `.firebaserc` is `mdstechservices-ph`. Confirm that this is the intended project before deployment. You can also copy the contents of `firestore.rules` into Firebase Console → Firestore Database → Rules and publish them there.

## Form delivery behavior

Both public forms attempt to save the enquiry to Firestore and send the notification email through EmailJS. The page now distinguishes between complete success, a saved enquiry with a failed email notification, an email delivered without a Firestore copy, and complete failure. A partial delivery is not presented as complete success, and users are warned not to submit the same enquiry again when either delivery path succeeded.

The Firestore rules must be deployed for database storage to work. EmailJS credentials and templates must also remain valid in the EmailJS account.

### EmailJS contact-template mapping

The Contact page now sends the same core recipient and reply-to parameters as the Packages quotation form: `to_email`, `from_name`, and `reply_to`, along with `name`, `email`, `company`, `title`, `message`, `notes`, and `time`. In the EmailJS template, confirm that the To Email field is either the fixed MDS inbox or `{{to_email}}`, Reply-To uses `{{reply_to}}`, From Name uses `{{from_name}}`, and the subject/body variables match the parameter names above. EmailJS replaces template variables using the names provided by the app; missing parameters become blank.

## Phase 1.1 stabilization fixes

- Contact and package quotation submissions now save to Firestore first, then send the EmailJS notification.
- Submission feedback distinguishes full success, saved-to-Firestore with a failed email notification, email-only fallback when Firestore is unavailable, and total failure. The UI no longer reports complete success when both delivery paths did not complete.
- Contact and package form limits now match the Firestore rules (name 100, email 254, subject 150, company 150, message 3,000 characters).
- Email validation uses the same accepted address format on both forms and in Firestore rules.
- Added `firestore.rules` for validated create-only writes to `contacts` and `package_inquiries`; public reads, updates, and deletes remain denied.
- Connected `firestore.rules` in `firebase.json` so Firebase CLI deployment uses the same rules file.

### Deploy the updated Firestore rules

The source ZIP cannot publish rules to your live Firebase project by itself. After reviewing the rules, deploy them with the Firebase CLI:

```bash
firebase login
firebase deploy --only firestore:rules
```

Before deploying, confirm `.firebaserc` points to the correct project (`mdstechservices-ph`). Alternatively, paste `firestore.rules` into Firebase Console → Firestore Database → Rules and publish it.

### Delivery status meanings

- **Success:** Firestore saved the record and EmailJS sent the notification.
- **Saved, notification warning:** Firestore saved the record, but EmailJS could not send the notification. Do not submit the form again.
- **Email-only fallback:** EmailJS delivered the notification, but Firestore could not save a copy. MDS has received the request; do not submit the form again.
- **Error:** Neither delivery path succeeded. The form remains populated so the user can retry or contact MDS directly.

### Local verification completed — 2026-12-31

The following checks were run against the updated source in the local project environment:

- `CI=true npm test -- --watchAll=false` — passed (1 test suite, 1 homepage/navigation test). React Router emitted two non-failing future-compatibility warnings.
- `CI=true GENERATE_SOURCEMAP=false npm run build` — production build compiled successfully. Browserslist emitted a non-blocking notice that its `caniuse-lite` data is old.
- A jsPDF + jspdf-autotable library smoke test generated non-empty PDF output.
- Source review confirmed the two form payloads match the expected field names/types in `firestore.rules`, and `firebase.json` points to that rules file.

The following checks still require a browser session or access to the live MDS accounts and have **not** been verified by this ZIP-only local review:

- Actual PDF download from the Packages page in a browser.
- Real Firestore submissions against the deployed `mdstechservices-ph` project and confirmation that both records appear in the expected collections.
- Real EmailJS notifications and the four delivery-status paths.
- Firebase Rules emulator testing or publication of `firestore.rules` to the live Firebase project.
- Confirmation that GA4 receives route pageviews in the intended property.
- Hands-on visual and interaction checks on physical desktop and mobile devices.
- Final approval of advertised services, technology claims, and all package prices by MDS. The website's displayed totals are internally calculated from the same project/feature/scale/timeline data, but their commercial correctness cannot be established from source code alone.

**Phase 2 security:** the updated rules now preserve public create-only form submissions and grant lead reads/management only to Firebase users with the trusted `admin: true` custom claim. Complete the Firebase setup in [PHASE_2_SETUP.md](./PHASE_2_SETUP.md) before using the dashboard; do not make either lead collection publicly readable.

## EmailJS template setup

See [EMAILJS_TEMPLATE_SETUP.md](./EMAILJS_TEMPLATE_SETUP.md) for the current service IDs, template IDs, and required HTML body for the Contact and Package Inquiry notifications. The Package Inquiry template must render `{{{quotation_html}}}` as HTML.


## Phase 2 — MDS Lead Management System

The private administrator dashboard is implemented at `/secretlogin` and `/secretlogin/dashboard`. It reuses the existing `contacts` and `package_inquiries` records and adds lead statuses, editable customer details, private internal notes, follow-up reminders, quotation history with generated PDF downloads, search/filtering, and CSV exports.

**Firebase configuration is required before the dashboard can be used.** Enable Email/Password Authentication, create an administrator user, grant that user the trusted `admin: true` custom claim through the Firebase Admin SDK, and deploy the updated `firestore.rules`. Detailed setup, security behavior, data model, and verification steps are in [PHASE_2_SETUP.md](./PHASE_2_SETUP.md). Do not make the lead collections publicly readable or store a Firebase service-account key in the website source.
