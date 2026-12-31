import emailjs from "@emailjs/browser";
import {
  EMAILJS_PUBLIC_KEY,
  EMAILJS_SERVICE_ID,
} from "../config/emailjs";

// EmailJS documents a 1 request/second limit. Queue all MDS email requests in
// this browser tab so the website does not accidentally burst requests when
// an inquiry triggers both an internal notification and a customer receipt.
let emailQueue = Promise.resolve();

export function isEmailTemplateConfigured(templateId) {
  return typeof templateId === "string"
    && templateId.trim().length > 0
    && !templateId.startsWith("ADD_");
}

export function sendMdsEmail(templateId, templateParams) {
  if (!isEmailTemplateConfigured(templateId)) {
    return Promise.reject(
      new Error("This EmailJS template has not been configured in src/config/emailjs.js."),
    );
  }

  const request = emailQueue.then(() => emailjs.send(
    EMAILJS_SERVICE_ID,
    templateId,
    templateParams,
    EMAILJS_PUBLIC_KEY,
  ));

  emailQueue = request
    .catch(() => undefined)
    .then(() => new Promise((resolve) => window.setTimeout(resolve, 1100)));

  return request;
}
