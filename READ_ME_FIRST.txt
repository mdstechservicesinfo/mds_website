MDS PHASE 2 — EMAIL-ONLY UPDATE

Apply this update to your existing mds_website project:
1. Extract this ZIP directly into the existing mds_website folder.
2. Allow the extracted files to replace matching files.
3. Do not upload your Firebase service-account JSON key into this folder or to any website/repository.
4. No new npm package is required; @emailjs/browser is already part of the project.

Email workflow included:
- Automatic customer acknowledgement after a Contact or Packages inquiry is successfully saved in Firestore.
- Manual quotation email with generated PDF attachment.
- Manual follow-up email using the Email customer button in an open reminder.
- No SMS and no automatic follow-up emails at reminder due time.

IMPORTANT:
The three new EmailJS template IDs are placeholders in src/config/emailjs.js.
Create the templates described in EMAILJS_PHASE_2_AUTOMATION_SETUP.md, then replace those three ADD_... values with the IDs from your EmailJS dashboard. Keep the existing service ID, public key, and two existing internal-notification template IDs unchanged.
