# MDS Phase 2 — Email Automation Setup

This update keeps the existing EmailJS service and the existing two internal-notification templates. It adds three customer-facing templates:

1. **Customer acknowledgement** — sent automatically after a Contact or Packages inquiry is successfully saved to Firestore.
2. **Quotation email** — sent by an administrator from a customer's Quotation History. The generated quotation PDF is attached.
3. **Follow-up email** — sent by an administrator using the **Email customer** button beside an open follow-up reminder.

No SMS feature is included.

## Existing EmailJS service

Keep the current service and public key already configured in `src/config/emailjs.js`:

- Service ID: `service_khkpyee`
- Public key: already in `src/config/emailjs.js`
- Existing Contact notification template: `template_f7zna3a`
- Existing Package Inquiry notification template: `template_hsz2rod`

Do not replace or delete the two existing internal-notification templates.

## Create the three new templates

In EmailJS, open **Email Templates** and create each template below. Use the same connected Gmail service.

For all three templates, set:

- **To Email:** `{{to_email}}`
- **From Name:** `MDS Software Development Services`
- **From Email:** use the default address from the connected Gmail service
- **Reply To:** `mdstechservices.info@gmail.com`
- **Content Type:** HTML

After saving each template, copy its actual Template ID. In `src/config/emailjs.js`, replace the three `ADD_...` placeholder values with those IDs.

### 1. Customer acknowledgement

Suggested template name: `MDS Customer Acknowledgement`

Subject:

```text
We received your inquiry — MDS Software Development Services
```

HTML body:

```html
<div style="margin:0;padding:28px 12px;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#222;">
  <div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;">
    <div style="padding:22px 26px;background:#171717;color:#fff;">
      <div style="font-size:21px;font-weight:700;">MDS Software Development Services</div>
      <div style="margin-top:5px;font-size:12px;color:#c9c9c9;">Inquiry acknowledgement</div>
    </div>
    <div style="padding:26px;">
      <p style="margin:0 0 14px;">Hello {{customer_name}},</p>
      <p style="margin:0 0 14px;line-height:1.7;">Thank you for contacting MDS. We have received your {{inquiry_type}} and saved your request. Our team will review the details and contact you using the email address you provided.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:13px;">
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;width:145px;font-weight:700;">Inquiry</td><td style="padding:10px;border:1px solid #e5e7eb;">{{inquiry_title}}</td></tr>
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-weight:700;">Received</td><td style="padding:10px;border:1px solid #e5e7eb;">{{submitted_at}}</td></tr>
      </table>
      <div style="margin-top:18px;padding:14px;background:#fafafa;border:1px solid #e5e7eb;">
        <div style="font-size:12px;font-weight:700;margin-bottom:7px;">Request summary</div>
        <div style="font-size:13px;line-height:1.7;white-space:pre-wrap;">{{request_summary}}</div>
      </div>
      <p style="margin:20px 0 0;font-size:13px;line-height:1.7;">This is an automatic confirmation that your inquiry was received. Please reply to this email if you need to add information.</p>
    </div>
    <div style="padding:17px 26px;background:#171717;color:#bdbdbd;text-align:center;font-size:11px;line-height:1.7;">MDS Software Development Services<br>mdstechservices.info@gmail.com · mdstechservices-ph.online</div>
  </div>
</div>
```

### 2. Quotation email

Suggested template name: `MDS Customer Quotation`

Subject:

```text
Your MDS quotation {{quotation_no}}
```

HTML body:

```html
<div style="margin:0;padding:28px 12px;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#222;">
  <div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;">
    <div style="padding:22px 26px;background:#171717;color:#fff;font-size:21px;font-weight:700;">MDS Software Development Services</div>
    <div style="padding:26px;">
      <p>Hello {{customer_name}},</p>
      <p style="line-height:1.7;">Thank you for considering MDS. Please find your quotation attached for your review.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:13px;">
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;width:150px;font-weight:700;">Quotation No.</td><td style="padding:10px;border:1px solid #e5e7eb;">{{quotation_no}}</td></tr>
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-weight:700;">Project</td><td style="padding:10px;border:1px solid #e5e7eb;">{{quotation_title}}</td></tr>
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-weight:700;">Amount</td><td style="padding:10px;border:1px solid #e5e7eb;">{{quotation_amount}}</td></tr>
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-weight:700;">Validity</td><td style="padding:10px;border:1px solid #e5e7eb;">{{validity}}</td></tr>
      </table>
      <div style="margin-top:18px;font-size:13px;line-height:1.7;"><strong>Scope / Description</strong><br>{{description}}</div>
      <div style="margin-top:14px;font-size:13px;line-height:1.7;"><strong>Additional notes</strong><br>{{notes}}</div>
      <p style="margin-top:22px;font-size:13px;line-height:1.7;">Please review the attached PDF and reply to this email if you have questions or would like to discuss the proposal.</p>
    </div>
    <div style="padding:17px 26px;background:#171717;color:#bdbdbd;text-align:center;font-size:11px;line-height:1.7;">MDS Software Development Services<br>mdstechservices.info@gmail.com · mdstechservices-ph.online</div>
  </div>
</div>
```

In the template's **Attachments** tab, add one **Variable Attachment**:

- **Parameter name:** `quotation_pdf`
- **Filename:** `{{quotation_filename}}`
- **Content type:** `application/pdf`

The app passes the generated PDF as a Base64 data URI. EmailJS documents programmatic variable attachments here: https://www.emailjs.com/docs/user-guide/file-attachments/

### 3. Follow-up email

Suggested template name: `MDS Customer Follow-up`

Subject:

```text
Following up on your inquiry with MDS
```

HTML body:

```html
<div style="margin:0;padding:28px 12px;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#222;">
  <div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;">
    <div style="padding:22px 26px;background:#171717;color:#fff;font-size:21px;font-weight:700;">MDS Software Development Services</div>
    <div style="padding:26px;">
      <p>Hello {{customer_name}},</p>
      <p style="font-size:13px;line-height:1.8;">We are following up regarding your {{inquiry_type}} about <strong>{{inquiry_title}}</strong>.</p>
      <p style="font-size:13px;line-height:1.8;">{{follow_up_title}}</p>
      <p style="font-size:13px;line-height:1.8;">Please let us know if you have any updates, questions, or would like to discuss the next steps. You may reply directly to this email.</p>
    </div>
    <div style="padding:17px 26px;background:#171717;color:#bdbdbd;text-align:center;font-size:11px;line-height:1.7;">MDS Software Development Services<br>mdstechservices.info@gmail.com · mdstechservices-ph.online</div>
  </div>
</div>
```

## Add the actual template IDs to the website

Open `src/config/emailjs.js` and replace only these values:

```js
customerAcknowledgement: 'ADD_CUSTOMER_ACKNOWLEDGEMENT_TEMPLATE_ID',
quotationEmail: 'ADD_QUOTATION_EMAIL_TEMPLATE_ID',
followUpEmail: 'ADD_FOLLOW_UP_EMAIL_TEMPLATE_ID',
```

For example, paste the ID shown by EmailJS for each template. Do not change the existing service ID, public key, or the two existing notification template IDs.

## What sends automatically and what requires a click

- **Automatic:** A customer acknowledgement is sent after a Contact or Packages inquiry is successfully saved to Firestore.
- **Administrator action:** Click **Email PDF** in Quotation History to send the quotation with its PDF attached.
- **Administrator action:** Click **Email customer** beside a follow-up reminder to send the follow-up email.
- **Not automatic:** A follow-up reminder does not email the customer by itself at its due time. Scheduled emails while the admin dashboard is closed require a server-side scheduled function. Firebase scheduled functions use Cloud Scheduler and require the Firebase Blaze billing plan; check billing and budget alerts before enabling that separate feature.

## Security and testing

- Keep the EmailJS private key out of the React website. The existing browser public key is designed for client-side use.
- In EmailJS Account > Security, restrict allowed origins to your production website domain and `localhost` only while testing. Enable rate limiting / abuse protection where available.
- Test with your own email address before sending to actual customers.
- Test one Contact submission and one Packages submission. Confirm that the inquiry is still saved in Firestore and that the customer receives the acknowledgement.
- Open an admin lead and test **Email PDF**. Confirm that the received email includes the correct PDF attachment.
- Add a test follow-up reminder and click **Email customer**. Confirm that the message arrives at the lead's saved email address.
