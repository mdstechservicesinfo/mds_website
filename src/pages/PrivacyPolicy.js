import React from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import SiteFooter from "../components/SiteFooter";
import PageTransition from "../components/PageTransition";
import "./PrivacyPolicy.css";
import { reopenAnalyticsSettings } from "../utils/analyticsConsent";

const sections = [
  {
    id: "controller",
    title: "1. Who is responsible for your information",
    paragraphs: [
      "MDS Software Development Services (\"MDS\", \"we\", \"us\", or \"our\") is responsible for the personal information described in this Privacy Policy in connection with this website and our inquiry and quotation workflows.",
      "Privacy inquiries and requests may be sent to mdstechservices.info@gmail.com. Please use the subject line \"Privacy Request\" so we can route your message appropriately. MDS is based in the Philippines.",
    ],
  },
  {
    id: "information",
    title: "2. Information we collect",
    paragraphs: [
      "Contact inquiries. If you use the Contact form, we collect your name, email address, subject, and message.",
      "Package and quotation requests. If you use the Packages tool, we collect your name, email address, optional company or organization, project type, selected features, project scale, target timeline, selected add-ons, estimated total, and any additional notes you provide.",
      "Quotation PDF. You can choose to generate a PDF estimate. If you then submit the quotation request, a copy of that PDF may be stored with the related inquiry in MDS's private administrative records. If you do not generate and submit the PDF, that PDF copy is not sent to MDS through this workflow.",
      "Client feedback and portfolio information. Where a client has agreed to publication, MDS may publish their name, role, organization, project details, testimonial, rating, project screenshots, or other materials they have authorized us to display.",
      "Website usage information. If you allow analytics in the website privacy-choice notice, Google Analytics 4 measures page views and website usage. Depending on the provider's configuration and your browser settings, it may process technical information such as browser and device details, page paths, approximate location derived by the provider, and online identifiers or cookies. If you reject analytics, MDS does not initialize Google Analytics for that browser preference.",
      "MDS administrator accounts. For internal administration, Firebase Authentication processes administrator email addresses and authentication/security information. Passwords are handled by Firebase Authentication; MDS does not receive or display the password in the website dashboard.",
    ],
  },
  {
    id: "purposes",
    title: "3. How we use information",
    paragraphs: [
      "We use inquiry and quotation information to respond to your questions, understand your requirements, prepare estimates and proposals, communicate about revisions, and maintain records of discussions and quotations. We may also use your details to send the inquiry acknowledgment or a message you have requested, and to follow up about the specific inquiry or project.",
      "The Packages tool calculates an indicative estimate from the project type, features, scale, timeline, and add-ons that you select. This calculation is not automated profiling or a decision on whether MDS will accept a project; MDS reviews requests and confirms final scope, pricing, and schedule separately.",
      "We use authorized testimonial and project materials to present MDS's work and client feedback on the website. We use website analytics to understand which pages are visited and improve the website experience.",
      "We may also use information to maintain website and account security, prevent misuse, resolve technical issues, comply with legal obligations, and establish, exercise, or defend legal claims.",
    ],
  },
  {
    id: "basis",
    title: "4. Why we are allowed to process information",
    paragraphs: [
      "Depending on the activity and the circumstances, MDS processes personal information on a lawful basis recognized by the Philippine Data Privacy Act of 2012. This may include taking steps at your request before entering into a service agreement, performing an agreement, complying with a legal obligation, pursuing a legitimate interest that is not overridden by your rights, or your consent where consent is the appropriate basis.",
      "Where MDS relies on consent, you may withdraw that consent for future processing. Withdrawal does not affect processing that took place before withdrawal or processing supported by another lawful basis.",
      "The acknowledgment checkbox on our Contact and Packages forms records that the Privacy Policy was presented to you. It is not a blanket consent to unrelated processing or marketing messages.",
    ],
  },
  {
    id: "sharing",
    title: "5. Who may receive information",
    paragraphs: [
      "Access to inquiry, quotation, and archived PDF records is limited to MDS personnel whose accounts have been manually provisioned by the project owner. Public visitors cannot read these private inquiry records.",
      "We use service providers to operate the website and requested workflows. These include Google Firebase services for website infrastructure, authentication, and database storage; Google Analytics for website measurement; and EmailJS with the connected email provider to transmit inquiry notifications and customer communications. These providers process information as needed to provide their services and under their own terms and privacy documentation.",
      "We may also disclose information where required by law, a valid legal process, or where reasonably necessary to protect rights, safety, and security. We do not make customer inquiry records publicly available.",
    ],
  },
  {
    id: "transfers",
    title: "6. Processing outside the Philippines",
    paragraphs: [
      "Some service providers used by this website operate infrastructure outside the Philippines. Depending on the service and its configuration, information may be processed in the United States or other countries where the providers or their infrastructure operate. Those providers' own privacy and data-processing terms also apply to their handling of information.",
    ],
  },
  {
    id: "retention",
    title: "7. How long we keep information",
    paragraphs: [
      "MDS keeps personal information only for as long as it is reasonably needed for the purpose for which it was collected, to manage an inquiry or client relationship, to maintain relevant quotation and project records, to comply with applicable recordkeeping obligations, or to establish, exercise, or defend legal claims.",
      "Inquiry and unsuccessful quotation records are reviewed periodically and should not be kept indefinitely. If an inquiry becomes a client engagement, relevant quotation, project, and business records may be kept for the duration of the relationship and any applicable legal or business record-retention period. Archived customer-generated PDF estimates are retained with their related inquiry record while that record is retained.",
      "Analytics information is retained according to the settings of the Google Analytics property and the provider's applicable retention controls. When information is no longer needed, MDS will take reasonable steps to delete it, securely dispose of it, or remove identifying details, subject to applicable law and technical backup cycles.",
    ],
  },
  {
    id: "security",
    title: "8. How we protect information",
    paragraphs: [
      "MDS uses administrative and technical measures intended to protect information against unauthorized access, alteration, disclosure, or loss. Private inquiry and quotation records are stored in Firebase and protected by Firestore access rules. Administrative access is limited to accounts created by the MDS project owner; public self-registration is disabled for the administrative system.",
      "No website, database, or transmission method can be guaranteed to be completely secure. Please avoid sending passwords, payment card details, government identification numbers, or other sensitive information through general inquiry forms unless MDS specifically requests it through an appropriate channel.",
    ],
  },
  {
    id: "rights",
    title: "9. Your rights",
    paragraphs: [
      "Subject to the conditions and exceptions under applicable law, you may have the right to be informed, access your personal information, object to certain processing, request correction or erasure/blocking, withdraw consent where consent is the basis, request damages where provided by law, and lodge a complaint with the National Privacy Commission. Data portability may also apply in circumstances provided by law.",
      "To exercise a right, email mdstechservices.info@gmail.com with the subject \"Privacy Request\" and describe what you need. We may ask for reasonable information to verify your identity and protect information from disclosure to the wrong person. We will respond in accordance with applicable requirements and explain if a request cannot be fully granted.",
    ],
  },
  {
    id: "public-content",
    title: "10. Testimonials and portfolio publication",
    paragraphs: [
      "MDS publishes client testimonials, project case studies, client names, logos, screenshots, and related project materials only after recording that the necessary permission or rights to publish have been confirmed. If you believe material about you or your organization was published without authorization, contact us at mdstechservices.info@gmail.com so we can review it.",
      "You may ask MDS to update or remove a testimonial or portfolio reference. Removal may not affect copies already lawfully distributed or records MDS must retain for legitimate or legal purposes.",
    ],
  },
  {
    id: "cookies",
    title: "11. Cookies and analytics",
    paragraphs: [
      'Google Analytics 4 is optional on this website. The analytics script is initialized only after you choose "Allow analytics" in the privacy-choice notice. If you choose "Reject analytics", page-view analytics remain disabled for that saved browser preference. Your choice is saved in your browser storage so the notice does not need to appear on every visit. You can change the choice at any time using the "Change analytics preference" control below.', 
      "When analytics is allowed, Google Analytics may use cookies or similar technologies and process technical information as described in Google's documentation. You can also manage or delete cookies through your browser settings.",
      "For more information, review Google's Privacy Policy and Firebase's Privacy and Security information using the links below.",
    ],
  },
  {
    id: "changes",
    title: "12. Changes to this policy",
    paragraphs: [
      "MDS may update this Privacy Policy when the website, services, or applicable requirements change. The effective date at the top of this page will be updated when a revised version is published. Please review this page periodically.",
    ],
  },
];

function PrivacyPolicy() {
  return (
    <PageTransition>
      <div className="privacy-page">
        <Helmet>
          <title>Privacy Policy | MDS Software Development Services</title>
          <meta name="description" content="Learn how MDS Software Development Services collects, uses, stores, and protects information submitted through its website." />
          <meta name="robots" content="index, follow" />
          <link rel="canonical" href="https://mdstechservices-ph.online/privacy-policy" />
        </Helmet>
        <Navbar />
        <main id="main-content" tabIndex="-1" className="privacy-main">
          <header className="privacy-hero">
            <span className="privacy-eyebrow">MDS / YOUR INFORMATION</span>
            <h1>Privacy <span>Policy</span></h1>
            <p>How MDS Software Development Services handles information shared through this website.</p>
            <div className="privacy-meta"><span>Effective date: January 2, 2027</span><span>Version 1.0</span></div>
          </header>

          <div className="privacy-layout">
            <aside className="privacy-contents" aria-label="Privacy Policy contents">
              <span>ON THIS PAGE</span>
              {sections.map((section) => <a key={section.id} href={`#${section.id}`}>{section.title.replace(/^\d+\. /, "")}</a>)}
            </aside>
            <div className="privacy-sections">
              <div className="privacy-intro">
                <strong>Your privacy matters.</strong>
                <p>This notice explains what information may be collected when you browse MDS, send an inquiry, request a project estimate, or interact with our published client and project content.</p>
              </div>
              {sections.map((section) => (
                <section className="privacy-section" id={section.id} key={section.id}>
                  <h2>{section.title}</h2>
                  {section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                </section>
              ))}
              <section className="privacy-section privacy-resources">
                <h2>Official privacy resources</h2>
                <ul>
                  <li><a href="https://privacy.gov.ph/Data-Privacy-Act/" target="_blank" rel="noopener noreferrer">Philippine Data Privacy Act of 2012 (RA 10173)</a></li>
                  <li><a href="https://privacy.gov.ph/the-right-to-be-informed/" target="_blank" rel="noopener noreferrer">National Privacy Commission — Right to be informed</a></li>
                  <li><a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer">Firebase Privacy and Security</a></li>
                  <li><a href="https://www.emailjs.com/legal/privacy-policy/" target="_blank" rel="noopener noreferrer">EmailJS Privacy Policy</a></li>
                  <li><a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></li>
                </ul>
                <button type="button" className="privacy-preferences-button" onClick={reopenAnalyticsSettings}>Change analytics preference</button>
              </section>
              <div className="privacy-contact-card">
                <span>PRIVACY QUESTIONS OR REQUESTS</span>
                <h2>Contact MDS</h2>
                <p>For access, correction, objection, or other privacy-related requests, email our team.</p>
                <a href="mailto:mdstechservices.info@gmail.com?subject=Privacy%20Request">mdstechservices.info@gmail.com ↗</a>
              </div>
            </div>
          </div>
          <div className="privacy-back"><Link to="/contact">Contact MDS</Link><span>·</span><Link to="/">Return to home</Link></div>
        </main>
        <SiteFooter />
      </div>
    </PageTransition>
  );
}

export default PrivacyPolicy;
