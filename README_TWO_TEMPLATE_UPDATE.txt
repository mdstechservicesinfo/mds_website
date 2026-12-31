MDS PHASE 2 — TWO-TEMPLATE EMAIL UPDATE

This update replaces the previous three-new-template setup with a two-template setup.

1. Extract this ZIP directly into your existing mds_website project folder.
2. Choose Replace when macOS asks about duplicate files.
3. Open EMAILJS_TWO_TEMPLATE_SETUP.md and follow its instructions to EDIT the two existing EmailJS templates. Do not create new templates.
4. Keep the two existing Template IDs unchanged:
   - template_f7zna3a = internal notification
   - template_hsz2rod = customer communication
5. The quotation PDF remains downloadable in the dashboard. On EmailJS Free, the email contains quotation details but does not attach the PDF; download the PDF and attach it manually in Gmail if needed.

Changed source files are limited to:
- src/config/emailjs.js
- src/pages/Contact.js
- src/pages/Packages.js
- src/pages/AdminDashboard.js

No Firebase rules or authentication settings need to be changed for this email update.
