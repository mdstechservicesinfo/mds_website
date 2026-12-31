# MDS Website — Phase 1 / Phase 1.1 Review

**Review date:** 2026-12-31  
**Source reviewed:** uploaded `mds_website 2.zip`

## Result

**Source-level stabilization: pass after the fixes listed below. Production release: not yet fully verified.** The original source had build/test blockers and a few scope/SEO inconsistencies. Those have been corrected in this reviewed copy. Live Firebase, EmailJS, GA4, PDF-download, and physical-device checks remain outstanding and must be completed before Phase 2 is approved.

## Changes made

1. Corrected JSX text beginning with `//` on Contact, Projects, and Services pages so the production build no longer fails linting.
2. Added `TextEncoder` and `TextDecoder` setup for Jest so the test environment can load the jsPDF dependency.
3. Corrected the Website package description: the base package is static content, while CMS is an optional paid add-on.
4. Corrected the E-Commerce description to match the included cash-on-delivery checkout.
5. Renamed and clarified the paid mobile/tablet option as enhanced optimization beyond the basic responsive layout included in the base package.
6. Completed Open Graph, Twitter, and canonical metadata for Services, Projects, and Packages; marked the 404 page `noindex, nofollow`.
7. Updated the README with the actual local verification results and the remaining live checks.

## Verified in this local review

- `CI=true npm test -- --watchAll=false`: **PASS** — 1 suite / 1 test (homepage and primary navigation).
- `CI=true GENERATE_SOURCEMAP=false npm run build`: **PASS** — optimized production build compiled successfully.
- jsPDF + jspdf-autotable smoke test: **PASS** — generated non-empty PDF output using the installed libraries.
- Static Firestore review: both form payloads match the expected collection names and field types in `firestore.rules`.
- Firebase config review: `firebase.json` points to `firestore.rules`; `.firebaserc` targets `mdstechservices-ph`.
- Static responsive review: Home, About, Services, Projects, Contact, and Packages contain responsive breakpoints; the mobile navigation has a collapsed state and Escape-key close handling.
- Static SEO review: primary pages have route-specific titles/descriptions; Services, Projects, and Packages now include social metadata and canonical URLs.

## Still required before Phase 2

- Deploy the reviewed Firestore rules to the intended Firebase project, or verify them with the Firestore Emulator first.
- Submit a real Contact form and a real Package quotation in production/staging. Confirm each document is saved in the correct Firestore collection.
- Verify EmailJS receives both notifications and exercise all delivery outcomes (full success, Firestore-only, email-only, and total failure).
- Use a browser to export a real quote PDF from the Packages page and open the downloaded PDF to inspect its contents and page layout.
- Test all pages and forms interactively at desktop and mobile viewport sizes, preferably also on a physical phone.
- Confirm GA4 receives pageviews in the intended measurement property.
- Have MDS approve the advertised services, technology list, and every package price. Code can confirm arithmetic consistency, but cannot establish whether the business claims and prices are commercially correct.

## Firestore security note for Phase 2

The present rules intentionally permit validated public **create-only** submissions to `contacts` and `package_inquiries`, while denying public reads, updates, and deletes. This is appropriate for the public forms. Phase 2 must introduce administrator-only reads and any required updates/deletes through Firebase Authentication plus a trusted role/custom claim. Do not make either collection publicly readable.

## Non-blocking notices / coverage limits

- The build reports that `caniuse-lite` / Browserslist data is old. Refresh it during dependency maintenance.
- The current Jest suite contains only one homepage/navigation smoke test; it does not automate form submissions, Firestore rules, EmailJS, responsive visuals, or browser PDF export.
- This ZIP review did not deploy to Firebase or access the live EmailJS / GA4 accounts.

## Additional Contact form correction — 2026-12-31

- Updated the Contact page EmailJS payload to include `to_email`, `from_name`, and `reply_to`, matching the parameter pattern already used by the Packages quotation form.
- Kept the Firestore-first fallback behavior unchanged. A Firestore save and an EmailJS send are still independent operations.
- Re-ran the local automated suite: 1 test suite / 1 test passed.
- Re-ran the optimized production build with source maps disabled: compiled successfully.
- This source correction does not confirm that the live EmailJS template, connected email service, allowed domain list, or live Firebase rules are configured correctly. Those still require testing from the deployed site and service dashboards.

