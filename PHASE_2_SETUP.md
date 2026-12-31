# Phase 2 — MDS Lead Management System

Phase 2 adds a private administrator workspace to the existing React + Firebase website. The public Contact and Packages forms continue to submit to the existing `contacts` and `package_inquiries` collections. Their records are combined in the lead dashboard; no public form workflow is replaced.

## Included features

- Private sign-in at `/secretlogin` using Firebase Authentication Email/Password.
- Protected dashboard at `/secretlogin/dashboard` requiring the trusted Firebase custom claim `admin: true`.
- Live Contact Inquiry and Quotation Request records from Firestore.
- Lead statuses: New, Contacted, Quoted, Negotiating, Won, and Lost.
- Search and filtering by status and inquiry type.
- Customer record editing for name, email, company/organization, and phone.
- Administrator-only internal notes for each lead.
- Follow-up reminders with due date/time, completion state, and overdue view.
- Quotation history stored under each lead, with downloadable PDF generation.
- CSV export of the current filtered lead view.
- Firestore rules that preserve validated public create-only form submissions while restricting reads and lead-management writes to administrators.

## Required Firebase setup (before using the dashboard)

### 1. Enable Email/Password Authentication

In Firebase Console for the `mdstechservices-ph` project:

1. Open **Authentication → Sign-in method**.
2. Enable **Email/Password**.
3. Open **Authentication → Users → Add user**.
4. Create the administrator account using the intended admin email address and a strong, unique password.

There is no public sign-up page in this application.

### 2. Grant the administrator custom claim

The dashboard does not trust an email address or a browser-side role field. It checks the signed Firebase ID token for `admin: true`, and Firestore checks that same trusted claim in its rules.

Grant the claim from a trusted machine or Google Cloud Shell using the Firebase Admin SDK. Do not place a service-account key in `public/`, `src/`, Hosting, or the Git repository.

Example from the project directory in a secure environment:

```bash
npm install --no-save firebase-admin
export GOOGLE_APPLICATION_CREDENTIALS="/secure/path/to/service-account.json"
node scripts/set-admin-claim.cjs admin@example.com
```

Use the service account for the same Firebase project. Protect the JSON key and delete it from the environment when finished. The included script preserves any existing custom claims and adds `admin: true` to the specified existing Authentication user.

After the claim is granted, the administrator must sign out and sign in again so the browser receives a refreshed ID token.

### 3. Deploy the updated Firestore rules

Review `firestore.rules`, confirm `.firebaserc` selects the intended project, then deploy:

```bash
firebase login
firebase deploy --only firestore:rules
```

You can alternatively paste `firestore.rules` into **Firebase Console → Firestore Database → Rules** and publish it.

The existing public Contact and Packages forms still have create-only access to their original collections. Only a user whose Firebase ID token has `admin: true` can read those leads, update the lead record, and use the private `notes`, `follow_ups`, and `quotation_history` subcollections. Lead records and the added history are not deletable through these rules.

### 4. Build and deploy the website

```bash
npm install
npm run build
firebase deploy --only hosting
```

Use `/secretlogin` to open the private sign-in page. Do not add the admin route to public navigation or publish it in public marketing material. The route is not linked from the public website, and both admin pages include `noindex, nofollow`; the actual protection is Firebase Authentication, the custom claim, and Firestore rules—not route secrecy.

## Data model

Existing collections remain unchanged for public submission:

- `contacts/{leadId}` — contact inquiry fields submitted by the Contact page.
- `package_inquiries/{leadId}` — package request fields submitted by the Packages page.

Administrator-managed data is stored beneath each lead:

- `notes/{noteId}` — internal note body, timestamp, and administrator identity.
- `follow_ups/{followUpId}` — reminder title, due timestamp, completion state, and creator.
- `quotation_history/{quotationId}` — quotation number, title, amount, scope description, validity, notes, timestamp, and creator.

Lead status and editable customer details are stored on the existing lead document. Existing records without a status appear as **New** until updated in the dashboard.

## Quotation PDF behavior

Creating a quotation saves its structured details to Firestore and generates a PDF in the administrator's browser. Existing quotation history can be downloaded again by regenerating the PDF from the saved quotation data. This phase does not upload PDF binaries to Firebase Storage. Follow-up reminders are stored and surfaced in the dashboard as upcoming/overdue items; this phase does not send scheduled email, SMS, or browser push notifications. The dashboard labels quotation details for review; administrators should verify the amount, scope, and any validity or terms before sending a PDF to a customer.

## Verification checklist

After deployment, test with a non-admin account and the administrator account:

1. An unauthenticated visitor cannot read either lead collection.
2. A normal authenticated account without `admin: true` cannot read or update lead records.
3. An administrator can see both Contact inquiries and Packages quotation requests.
4. An administrator can update customer details and all six lead statuses.
5. Notes and reminders are private and persist after refresh.
6. A quotation can be created, downloaded, and downloaded again from quotation history.
7. Search, both filters, CSV export, and overdue reminder display work as expected.
8. Public Contact and Packages forms can still create submissions after the rules are deployed.

The source changes cannot grant the custom claim, enable Authentication, publish Firestore rules, or verify the live Firebase project automatically. Those steps require an authorized Firebase project administrator.


## Local source verification

The updated project passed a production React build and the existing automated homepage/navigation test in the supplied project environment. These checks validate compilation and the existing website smoke test; they do not replace deployment checks against the live Firebase Authentication and Firestore project. Firestore rule publication, administrator custom-claim assignment, live form submissions, and authenticated dashboard operations remain deployment-time checks.


Quotation PDF handling: quotation details are saved in Firestore. The branded PDF is generated in the administrator browser and downloaded locally; PDF files are not uploaded to Firebase Storage and no public download links are created. Customers receive quotation details by email. When a customer requests a PDF, download it again from the quotation history and attach it manually to your reply.
