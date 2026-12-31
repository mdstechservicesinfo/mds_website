# MDS Phase 2 — EmailJS setup using only two templates

This version reuses the two EmailJS templates already in the MDS project. **Do not create any additional templates.** Edit the two existing templates in the EmailJS dashboard so their IDs remain unchanged.

## Template IDs already configured in the website

| Purpose | Existing Template ID |
|---|---|
| Internal notification for both Contact and Packages inquiries | `template_f7zna3a` |
| All customer emails: acknowledgement, quotation details, and manual follow-up | `template_hsz2rod` |

The EmailJS service ID and public key remain unchanged in `src/config/emailjs.js`.

## 1. Edit the internal notification template

In EmailJS, open the existing template whose ID is `template_f7zna3a`. Rename it (if desired) to **MDS Internal Lead Notification**. Do not delete it or change its Template ID.

Set these fields:

- **To Email:** `mdstechservices.info@gmail.com` (fixed address)
- **From Name:** `MDS Website`
- **From Email:** use the default address from your connected Gmail service
- **Reply To:** `{{reply_to}}`
- **Subject:** `New {{inquiry_type}} — {{name}}`
- **Content type:** HTML

Replace the content with:

```html
<div style="margin:0;padding:24px 12px;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#222;">
  <div style="max-width:650px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;">
    <div style="padding:20px 24px;background:#202020;color:#fff;">
      <div style="font-size:20px;font-weight:700;">MDS Software Development Services</div>
      <div style="margin-top:5px;font-size:12px;color:#ccc;">New website lead notification</div>
    </div>
    <div style="padding:24px;">
      <h2 style="margin:0 0 18px;font-size:18px;">{{inquiry_type}}</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:13px;">
        <tr><td style="width:135px;padding:9px;background:#f4f4f4;border:1px solid #e5e7eb;font-weight:700;">Customer</td><td style="padding:9px;border:1px solid #e5e7eb;">{{name}}</td></tr>
        <tr><td style="padding:9px;background:#f4f4f4;border:1px solid #e5e7eb;font-weight:700;">Email</td><td style="padding:9px;border:1px solid #e5e7eb;">{{email}}</td></tr>
        <tr><td style="padding:9px;background:#f4f4f4;border:1px solid #e5e7eb;font-weight:700;">Company</td><td style="padding:9px;border:1px solid #e5e7eb;">{{company}}</td></tr>
        <tr><td style="padding:9px;background:#f4f4f4;border:1px solid #e5e7eb;font-weight:700;">Subject / Project</td><td style="padding:9px;border:1px solid #e5e7eb;">{{title}}</td></tr>
        <tr><td style="padding:9px;background:#f4f4f4;border:1px solid #e5e7eb;font-weight:700;">Received</td><td style="padding:9px;border:1px solid #e5e7eb;">{{time}}</td></tr>
      </table>
      <div style="margin-top:18px;padding:14px;background:#fafafa;border:1px solid #e5e7eb;">
        <div style="font-weight:700;font-size:13px;margin-bottom:8px;">Inquiry details</div>
        <div style="font-size:13px;line-height:1.7;white-space:pre-wrap;">{{details}}</div>
      </div>
      <p style="margin:18px 0 0;font-size:12px;color:#666;">Reply directly to this email to respond to the customer.</p>
    </div>
  </div>
</div>
```

Save the template.

## 2. Edit the customer communication template

Open the existing template whose ID is `template_hsz2rod`. Rename it (if desired) to **MDS Customer Communication**. Do not delete it or change its Template ID.

Set these fields:

- **To Email:** `{{to_email}}`
- **From Name:** `MDS Software Development Services`
- **From Email:** use the default address from your connected Gmail service
- **Reply To:** `{{reply_to}}`
- **Subject:** `{{email_subject}}`
- **Content type:** HTML

Replace the content with:

```html
<div style="margin:0;padding:28px 12px;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#222;">
  <div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;">
    <div style="padding:22px 26px;background:#202020;color:#fff;">
      <div style="font-size:21px;font-weight:700;">MDS Software Development Services</div>
      <div style="margin-top:5px;font-size:12px;color:#ccc;">mdstechservices-ph.online</div>
    </div>
    <div style="padding:26px;">
      <p style="margin:0 0 16px;">Hello {{customer_name}},</p>

      {{#is_acknowledgement}}
      <h2 style="font-size:18px;margin:0 0 12px;">We received your inquiry</h2>
      <p style="font-size:13px;line-height:1.8;">Thank you for contacting MDS. We have received your {{inquiry_type}} and saved your request. Our team will review the details and contact you using the email address you provided.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:13px;margin-top:16px;">
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;width:140px;font-weight:700;">Inquiry</td><td style="padding:10px;border:1px solid #e5e7eb;">{{inquiry_title}}</td></tr>
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-weight:700;">Received</td><td style="padding:10px;border:1px solid #e5e7eb;">{{submitted_at}}</td></tr>
      </table>
      <div style="margin-top:18px;padding:14px;background:#fafafa;border:1px solid #e5e7eb;">
        <div style="font-size:12px;font-weight:700;margin-bottom:7px;">Request summary</div>
        <div style="font-size:13px;line-height:1.7;white-space:pre-line;">{{request_summary}}</div>
      </div>
      {{/is_acknowledgement}}

      {{#is_quotation}}
      <h2 style="font-size:18px;margin:0 0 12px;">Your MDS quotation</h2>
      <p style="font-size:13px;line-height:1.8;">Thank you for considering MDS. Here are the quotation details for your review.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:13px;margin-top:16px;">
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;width:140px;font-weight:700;">Quotation No.</td><td style="padding:10px;border:1px solid #e5e7eb;">{{quotation_no}}</td></tr>
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-weight:700;">Project</td><td style="padding:10px;border:1px solid #e5e7eb;">{{quotation_title}}</td></tr>
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-weight:700;">Amount</td><td style="padding:10px;border:1px solid #e5e7eb;">{{quotation_amount}}</td></tr>
        <tr><td style="padding:10px;background:#f3f4f6;border:1px solid #e5e7eb;font-weight:700;">Validity</td><td style="padding:10px;border:1px solid #e5e7eb;">{{validity}}</td></tr>
      </table>
      <div style="margin-top:18px;font-size:13px;line-height:1.8;"><strong>Scope / Description</strong><br>{{description}}</div>
      <div style="margin-top:14px;font-size:13px;line-height:1.8;"><strong>Additional notes</strong><br>{{notes}}</div>
      <p style="font-size:13px;line-height:1.8;margin-top:20px;">Please reply to this email if you have questions or would like to discuss the proposal.</p>
      {{/is_quotation}}

      {{#is_follow_up}}
      <h2 style="font-size:18px;margin:0 0 12px;">Following up on your inquiry</h2>
      <p style="font-size:13px;line-height:1.8;">We are following up regarding your {{inquiry_type}} about <strong>{{inquiry_title}}</strong>.</p>
      <div style="margin:16px 0;padding:14px;background:#fafafa;border:1px solid #e5e7eb;font-size:13px;line-height:1.8;">{{follow_up_title}}</div>
      <p style="font-size:13px;line-height:1.8;">Please let us know if you have any updates, questions, or would like to discuss the next steps. You may reply directly to this email.</p>
      {{/is_follow_up}}
    </div>
    <div style="padding:17px 26px;background:#202020;color:#bdbdbd;text-align:center;font-size:11px;line-height:1.7;">MDS Software Development Services<br>mdstechservices.info@gmail.com · mdstechservices-ph.online</div>
  </div>
</div>
```

Save the template. The app passes one of `is_acknowledgement`, `is_quotation`, or `is_follow_up` as `true`, so only the matching section is rendered. EmailJS supports these conditional sections in dynamic templates.

## How this works in MDS

- **Automatic customer acknowledgement:** sent after a Contact or Packages inquiry is successfully saved to Firestore.
- **Internal inquiry notification:** both forms use the same internal template to notify `mdstechservices.info@gmail.com`.
- **Manual quotation email:** an administrator clicks **Email quotation** in Quotation History. The quote details are included in the email.
- **Manual follow-up email:** an administrator clicks **Email customer** beside a reminder.
- **No SMS and no automatic timed follow-up emails.**

## Important limitation on the EmailJS Free plan

The Free plan lists 2 templates and does not include an attachment allowance. Therefore, this two-template implementation sends quotation details in the email body but does **not** attach the generated PDF. The quotation PDF remains downloadable from the dashboard; download it and attach it manually in Gmail when you need to send the PDF file.

EmailJS also lists 200 monthly requests on the Free plan. Each new website inquiry sends one internal notification and one customer acknowledgement, so each inquiry uses two requests. Manual quotation and follow-up emails use one request each.

## Test after saving both templates

1. Submit a test Contact inquiry using your own email address. Confirm the lead is saved, the internal notification arrives at MDS, and the customer acknowledgement arrives at your test email.
2. Submit a test Packages inquiry and verify the same two emails arrive.
3. In the admin dashboard, open a test lead, create a quotation, and click **Email quotation**. Confirm the quotation details arrive. Download the PDF separately if you want to attach it manually.
4. Add a follow-up reminder and click **Email customer**. Confirm the manual follow-up message arrives.
