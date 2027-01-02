import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { Link } from 'react-router-dom';
import CustomerPrivacyNotice from '../components/CustomerPrivacyNotice';
import { PRIVACY_NOTICE_VERSION } from '../config/privacy';
import { db } from '../firebase/config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Helmet } from 'react-helmet-async';
import PageTransition from '../components/PageTransition';
import { EMAILJS_TEMPLATE_IDS } from '../config/emailjs';
import { isEmailTemplateConfigured, sendMdsEmail } from '../utils/emailjsClient';

// ─── Validation rules ───────────────────────────────────────────────────────
const validators = {
  name: (v) => {
    const value = v.trim();
    if (!value) return 'Name is required';
    if (value.length < 2) return 'Name must be at least 2 characters';
    if (value.length > 100) return 'Name must be 100 characters or fewer';
    return '';
  },
  email: (v) => {
    const value = v.trim();
    if (!value) return 'Email is required';
    if (value.length > 254) return 'Email must be 254 characters or fewer';
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}$/.test(value)) return 'Enter a valid email address';
    return '';
  },
  subject: (v) => {
    const value = v.trim();
    if (!value) return 'Subject is required';
    if (value.length < 3) return 'Subject must be at least 3 characters';
    if (value.length > 150) return 'Subject must be 150 characters or fewer';
    return '';
  },
  message: (v) => {
    const value = v.trim();
    if (!value) return 'Message is required';
    if (value.length < 20) return `At least 20 characters needed (${value.length}/20)`;
    if (value.length > 3000) return 'Message must be 3,000 characters or fewer';
    return '';
  },
};

function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({ name: '', email: '', subject: '', message: '' });
  const [touched, setTouched] = useState({ name: false, email: false, subject: false, message: false });
  const [status, setStatus] = useState('');
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('visible');
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const validateField = (name, value) => {
    return validators[name] ? validators[name](value) : '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    // Clear error live as user types — but only if they've already touched the field
    if (touched[name]) {
      setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
  };

  const validateAll = () => {
    const newErrors = {};
    const newTouched = {};
    let valid = true;
    Object.keys(form).forEach(key => {
      newTouched[key] = true;
      const err = validateField(key, form[key]);
      newErrors[key] = err;
      if (err) valid = false;
    });
    setTouched(newTouched);
    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !validateAll()) return;
    if (!privacyAcknowledged) {
      setStatus('privacy');
      document.getElementById('contact-privacy-ack')?.focus();
      return;
    }

    setLoading(true);
    setStatus('');

    const time = new Date().toLocaleString('en-PH', {
      timeZone: 'Asia/Manila',
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const submittedForm = {
      name: form.name.trim(),
      email: form.email.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
    };

    // Store the enquiry first so an email-service outage does not lose the lead.
    let firestoreSaved = false;
    let emailSent = false;

    try {
      await addDoc(collection(db, 'contacts'), {
        ...submittedForm,
        privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
        privacyNoticeAcknowledged: true,
        privacyNoticeAcknowledgedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
      firestoreSaved = true;
    } catch (firestoreError) {
      console.error('Firestore contact save failed:', firestoreError);
    }

    try {
      await sendMdsEmail(
        EMAILJS_TEMPLATE_IDS.internalNotification,
        {
          // Shared internal-notification template for Contact and Packages leads.
          from_name: submittedForm.name,
          reply_to: submittedForm.email,
          name: submittedForm.name,
          email: submittedForm.email,
          company: 'Not provided',
          inquiry_type: 'Contact inquiry',
          title: submittedForm.subject,
          details: submittedForm.message,
          time,
        }
      );
      emailSent = true;
    } catch (emailError) {
      console.error('EmailJS contact notification failed:', {
        status: emailError?.status,
        text: emailError?.text,
        error: emailError,
      });
    }

    // Send a customer-facing receipt only after Firestore has safely stored the
    // inquiry. If the receipt template has not been configured yet, keep the
    // existing contact form flow working and report the skipped email in logs.
    if (firestoreSaved && isEmailTemplateConfigured(EMAILJS_TEMPLATE_IDS.customerCommunication)) {
      try {
        await sendMdsEmail(EMAILJS_TEMPLATE_IDS.customerCommunication, {
          to_email: submittedForm.email,
          reply_to: 'mdstechservices.info@gmail.com',
          email_subject: 'We received your inquiry — MDS Software Development Services',
          customer_name: submittedForm.name,
          is_acknowledgement: true,
          is_quotation: false,
          is_follow_up: false,
          inquiry_type: 'Contact inquiry',
          inquiry_title: submittedForm.subject,
          request_summary: submittedForm.message,
          submitted_at: time,
        });
      } catch (acknowledgementError) {
        console.error('Customer contact acknowledgement failed:', {
          status: acknowledgementError?.status,
          text: acknowledgementError?.text,
          error: acknowledgementError,
        });
      }
    }

    if (firestoreSaved || emailSent) {
      if (firestoreSaved && emailSent) {
        setStatus('success');
      } else if (firestoreSaved) {
        setStatus('saved_email_warning');
      } else {
        setStatus('email_only');
      }
      setForm({ name: '', email: '', subject: '', message: '' });
      setErrors({ name: '', email: '', subject: '', message: '' });
      setTouched({ name: false, email: false, subject: false, message: false });
      setPrivacyAcknowledged(false);
    } else {
      setStatus('error');
    }

    setLoading(false);
  };

  // Helper: get input class based on validation state
  const inputClass = (name) => {
    if (!touched[name]) return 'form-input';
    if (errors[name]) return 'form-input input-error';
    return 'form-input input-valid';
  };

  const textareaClass = () => {
    if (!touched.message) return 'form-textarea';
    if (errors.message) return 'form-textarea input-error';
    return 'form-textarea input-valid';
  };

  const msgLen = form.message.trim().length;

  return (
    <PageTransition>
      <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', overflowX: 'hidden' }}>
        <style>{`
          
          :root {
            --blue: #c9c9c9;
            --cyan: #858585;
            --bg: #080808;
            --bg2: #101010;
            --border: rgba(255,255,255,0.07);
            --muted: rgba(255,255,255,0.45);
            --error: #ef4444;
            --error-bg: rgba(190,190,190,0.08);
            --error-border: rgba(190,190,190,0.45);
            --valid: #22c55e;
            --valid-bg: rgba(195,195,195,0.06);
            --valid-border: rgba(195,195,195,0.35);
          }

          .contact * { box-sizing: border-box; margin: 0; padding: 0; }

          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(24px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes glow1Pulse {
            0%,100% { opacity: 0.6; transform: scale(1); }
            50% { opacity: 1; transform: scale(1.08); }
          }
          @keyframes gradientShift {
            0%,100% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
          }
          @keyframes inputFocusPulse {
            0% { box-shadow: 0 0 0 0 rgba(210,210,210,0.3); }
            70% { box-shadow: 0 0 0 6px rgba(210,210,210,0); }
            100% { box-shadow: 0 0 0 0 rgba(210,210,210,0); }
          }
          @keyframes successSlide {
            from { opacity: 0; transform: translateY(-8px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes btnPulse {
            0%,100% { box-shadow: 0 8px 32px rgba(210,210,210,0.35); }
            50% { box-shadow: 0 8px 40px rgba(210,210,210,0.6); }
          }
          @keyframes errorShake {
            0%,100% { transform: translateX(0); }
            20% { transform: translateX(-5px); }
            40% { transform: translateX(5px); }
            60% { transform: translateX(-3px); }
            80% { transform: translateX(3px); }
          }
          @keyframes errorFadeIn {
            from { opacity: 0; transform: translateY(-4px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes checkPop {
            0% { transform: scale(0.5); opacity: 0; }
            70% { transform: scale(1.2); opacity: 1; }
            100% { transform: scale(1); opacity: 1; }
          }

          .reveal {
            opacity: 0;
            transform: translateY(28px);
            transition: opacity 0.65s cubic-bezier(0.4,0,0.2,1), transform 0.65s cubic-bezier(0.4,0,0.2,1);
          }
          .reveal.visible { opacity: 1; transform: translateY(0); }
          .reveal-d1 { transition-delay: 0.1s; }
          .reveal-d2 { transition-delay: 0.2s; }
          .reveal-d3 { transition-delay: 0.3s; }
          .reveal-d4 { transition-delay: 0.4s; }
          .reveal-d5 { transition-delay: 0.5s; }

          .page-hero {
            padding: 160px 40px 80px;
            max-width: 1280px;
            margin: 0 auto;
            position: relative;
          }
          .page-hero-glow {
            position: absolute;
            width: 500px; height: 500px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(210,210,210,0.1) 0%, transparent 70%);
            top: 0; right: 0;
            pointer-events: none;
            animation: glow1Pulse 6s ease-in-out infinite;
          }
          .section-tag {
            font-family: 'DM Mono', monospace;
            font-size: 11px;
            color: #d3d3d3;
            letter-spacing: 0.15em;
            text-transform: uppercase;
            margin-bottom: 16px;
            display: block;
          }
          .page-title {
            font-family: 'Manrope', sans-serif;
            font-size: clamp(36px, 5vw, 64px);
            font-weight: 900;
            letter-spacing: -0.04em;
            line-height: 1.05;
            margin-bottom: 24px;
            animation: fadeUp 0.65s ease 0.05s both;
          }
          .page-title span {
            background: linear-gradient(135deg, #c9c9c9, #858585, #eeeeee, #858585, #c9c9c9);
            background-size: 300%;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            animation: gradientShift 5s ease infinite;
          }
          .page-desc {
            font-family: 'Manrope', sans-serif;
            font-size: clamp(15px, 1.5vw, 18px);
            color: var(--muted);
            max-width: 600px;
            line-height: 1.8;
            font-weight: 400;
            animation: fadeUp 0.65s ease 0.15s both;
          }

          .contact-section {
            padding: 80px 40px 100px;
            max-width: 1280px;
            margin: 0 auto;
            display: grid;
            grid-template-columns: 1fr 1.6fr;
            gap: 60px;
            align-items: start;
          }

          .contact-info { display: flex; flex-direction: column; gap: 24px; }
          .contact-info-title {
            font-family: 'Manrope', sans-serif;
            font-size: 22px;
            font-weight: 800;
            letter-spacing: -0.02em;
            color: #fff;
            margin-bottom: 8px;
          }
          .contact-info-desc {
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            color: var(--muted);
            line-height: 1.7;
            font-weight: 400;
          }
          .contact-detail {
            display: flex;
            align-items: flex-start;
            gap: 14px;
            padding: 20px;
            background: rgba(255,255,255,0.025);
            border: 1px solid var(--border);
            border-radius: 14px;
            transition: all 0.3s ease;
          }
          .contact-detail:hover {
            border-color: rgba(210,210,210,0.25);
            background: rgba(210,210,210,0.04);
            transform: translateX(4px);
          }
          .contact-detail-icon {
            width: 40px; height: 40px;
            background: linear-gradient(135deg, rgba(210,210,210,0.2), rgba(132,132,132,0.2));
            border-radius: 10px;
            display: flex; align-items: center; justify-content: center;
            font-size: 18px;
            flex-shrink: 0;
            transition: transform 0.3s ease;
          }
          .contact-detail:hover .contact-detail-icon { transform: scale(1.1) rotate(-5deg); }
          .contact-detail-text h3 {
            font-family: 'DM Mono', monospace;
            font-size: 11px;
            color: #d3d3d3;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            margin-bottom: 4px;
          }
          .contact-detail-text p {
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            color: rgba(255,255,255,0.75);
            font-weight: 400;
          }

          /* ── Form wrap ── */
          .contact-form-wrap {
            padding: 40px;
            background: rgba(255,255,255,0.025);
            border: 1px solid var(--border);
            border-radius: 20px;
            transition: border-color 0.3s ease;
          }
          .contact-form-wrap:focus-within { border-color: rgba(210,210,210,0.2); }
          .form-title {
            font-family: 'Manrope', sans-serif;
            font-size: 20px;
            font-weight: 800;
            color: #fff;
            letter-spacing: -0.02em;
            margin-bottom: 8px;
          }
          .form-subtitle {
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            color: var(--muted);
            margin-bottom: 32px;
            font-weight: 400;
          }
          .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
            margin-bottom: 0;
          }
          .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
            margin-bottom: 16px;
            position: relative;
          }
          .form-group label {
            font-family: 'DM Mono', monospace;
            font-size: 11px;
            color: rgba(255,255,255,0.5);
            letter-spacing: 0.1em;
            text-transform: uppercase;
            display: flex;
            align-items: center;
            gap: 6px;
            transition: color 0.2s;
          }
          /* Label color shifts when field is touched */
          .form-group.is-error label { color: rgba(190,190,190,0.8); }
          .form-group.is-valid label { color: rgba(195,195,195,0.7); }

          /* ── Input wrapper for icon overlay ── */
          .input-wrap {
            position: relative;
            display: flex;
            align-items: center;
          }
          .input-icon {
            position: absolute;
            right: 14px;
            top: 50%;
            transform: translateY(-50%);
            font-size: 14px;
            pointer-events: none;
            transition: opacity 0.2s;
          }
          .textarea-icon {
            position: absolute;
            right: 14px;
            top: 16px;
            font-size: 14px;
            pointer-events: none;
          }

          /* ── Base input ── */
          .form-input {
            padding: 14px 40px 14px 16px;
            background: rgba(255,255,255,0.04);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 10px;
            font-family: 'Manrope', sans-serif;
            font-size: 15px;
            color: #fff;
            outline: none;
            transition: border-color 0.25s ease, background 0.25s ease, box-shadow 0.25s ease;
            width: 100%;
          }
          .form-input::placeholder { color: rgba(255,255,255,0.25); }
          .form-input:focus {
            border-color: rgba(210,210,210,0.5);
            background: rgba(210,210,210,0.06);
            box-shadow: 0 0 0 3px rgba(210,210,210,0.12);
          }

          /* ── Error state ── */
          .form-input.input-error {
            border-color: var(--error-border);
            background: var(--error-bg);
            animation: errorShake 0.35s ease;
          }
          .form-input.input-error:focus {
            border-color: var(--error-border);
            box-shadow: 0 0 0 3px rgba(190,190,190,0.15);
          }

          /* ── Valid state ── */
          .form-input.input-valid {
            border-color: var(--valid-border);
            background: var(--valid-bg);
          }
          .form-input.input-valid:focus {
            border-color: var(--valid-border);
            box-shadow: 0 0 0 3px rgba(195,195,195,0.12);
          }

          /* ── Textarea ── */
          .form-textarea {
            padding: 14px 40px 14px 16px;
            background: rgba(255,255,255,0.04);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 10px;
            font-family: 'Manrope', sans-serif;
            font-size: 15px;
            color: #fff;
            outline: none;
            transition: border-color 0.25s ease, background 0.25s ease, box-shadow 0.25s ease;
            width: 100%;
            resize: vertical;
            min-height: 140px;
          }
          .form-textarea::placeholder { color: rgba(255,255,255,0.25); }
          .form-textarea:focus {
            border-color: rgba(210,210,210,0.5);
            background: rgba(210,210,210,0.06);
            box-shadow: 0 0 0 3px rgba(210,210,210,0.12);
          }
          .form-textarea.input-error {
            border-color: var(--error-border);
            background: var(--error-bg);
            animation: errorShake 0.35s ease;
          }
          .form-textarea.input-error:focus {
            border-color: var(--error-border);
            box-shadow: 0 0 0 3px rgba(190,190,190,0.15);
          }
          .form-textarea.input-valid {
            border-color: var(--valid-border);
            background: var(--valid-bg);
          }
          .form-textarea.input-valid:focus {
            border-color: var(--valid-border);
            box-shadow: 0 0 0 3px rgba(195,195,195,0.12);
          }

          /* ── Field error message ── */
          .field-error {
            font-family: 'DM Mono', monospace;
            font-size: 11px;
            color: #c8c8c8;
            letter-spacing: 0.03em;
            animation: errorFadeIn 0.2s ease both;
            display: flex;
            align-items: center;
            gap: 5px;
            line-height: 1.4;
          }
          .field-error::before {
            content: '⚠';
            font-size: 10px;
            flex-shrink: 0;
          }

          /* ── Message footer row ── */
          .textarea-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            min-height: 18px;
          }
          .char-count {
            font-family: 'DM Mono', monospace;
            font-size: 11px;
            letter-spacing: 0.03em;
            transition: color 0.2s;
          }
          .char-count.insufficient { color: rgba(255,255,255,0.3); }
          .char-count.reaching { color: #bcbcbc; }
          .char-count.sufficient { color: var(--valid); }

          /* ── Submit button ── */
          .btn-submit {
            width: 100%;
            padding: 16px;
            background: linear-gradient(135deg, #c9c9c9, #858585);
            border: none;
            border-radius: 12px;
            font-family: 'Manrope', sans-serif;
            font-weight: 700;
            font-size: 16px;
            color: #fff;
            cursor: pointer;
            box-shadow: 0 8px 32px rgba(210,210,210,0.35);
            transition: all 0.3s ease;
            margin-top: 8px;
            position: relative;
            overflow: hidden;
          }
          .btn-submit::before {
            content: '';
            position: absolute; inset: 0;
            background: linear-gradient(rgba(255,255,255,0.12), transparent);
            opacity: 0;
            transition: opacity 0.3s;
          }
          .btn-submit:not(:disabled):hover::before { opacity: 1; }
          .btn-submit:not(:disabled) { animation: btnPulse 3s ease-in-out infinite; }
          .btn-submit:not(:disabled):hover {
            transform: translateY(-2px);
            box-shadow: 0 12px 48px rgba(210,210,210,0.55);
            animation: none;
          }
          .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; animation: none; }

          /* ── Status banners ── */
          .success-msg {
            padding: 16px 20px;
            background: rgba(195,195,195,0.1);
            border: 1px solid rgba(195,195,195,0.25);
            border-radius: 12px;
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            color: #d2d2d2;
            margin-top: 16px;
            text-align: center;
            animation: successSlide 0.4s ease both;
          }
          .warning-msg {
            padding: 14px 18px;
            margin-top: 16px;
            border: 1px solid rgba(210,180,120,0.35);
            border-radius: 10px;
            background: rgba(210,180,120,0.08);
            color: #d6c5a4;
            font-size: 13px;
            line-height: 1.7;
          }

          .error-msg {
            padding: 16px 20px;
            background: rgba(190,190,190,0.1);
            border: 1px solid rgba(190,190,190,0.25);
            border-radius: 12px;
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            color: #c8c8c8;
            margin-top: 16px;
            text-align: center;
            animation: successSlide 0.4s ease both;
          }

          /* ── Footer ── */
          .footer {
            padding: 32px 40px;
            border-top: 1px solid var(--border);
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 12px;
            max-width: 1280px;
            margin: 0 auto;
          }
          .footer-brand {
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            font-weight: 700;
            color: rgba(255,255,255,0.5);
          }
          .footer-right {
            font-family: 'Manrope', sans-serif;
            font-size: 13px;
            color: var(--muted);
          }
          .footer-right a { color: #d3d3d3; text-decoration: none; }

          @media (max-width: 768px) {
            .page-hero { padding: 120px 20px 60px; }
            .contact-section { grid-template-columns: 1fr; padding: 60px 20px; gap: 40px; }
            .form-row { grid-template-columns: 1fr; }
            .contact-form-wrap { padding: 24px; }
            .footer { padding: 24px 20px; justify-content: center; text-align: center; }
          }
          @media (max-width: 480px) {
            .page-hero { padding: 110px 16px 50px; }
            .contact-section { padding: 40px 16px; }
            .contact-form-wrap { padding: 20px 16px; }
            .form-input, .form-textarea { font-size: 14px; }
          }
        `}</style>

        <Navbar />

        <Helmet>
          <title>Contact Us | MDS Software Development Services</title>
          <meta name="description" content="Contact MDS Software Development Services about website development, web applications, mobile applications, and desktop or local systems." />
          <meta property="og:type" content="website" />
          <meta property="og:url" content="https://mdstechservices-ph.online/contact" />
          <meta property="og:title" content="Contact Us | MDS Software Development Services" />
          <meta property="og:description" content="Contact MDS Software Development Services about website development, web applications, mobile applications, and desktop or local systems." />
          <meta property="og:image" content="https://mdstechservices-ph.online/logo.png" />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content="Contact Us | MDS Software Development Services" />
          <meta name="twitter:description" content="Contact MDS Software Development Services about website development, web applications, mobile applications, and desktop or local systems." />
          <meta name="twitter:image" content="https://mdstechservices-ph.online/logo.png" />
          <link rel="canonical" href="https://mdstechservices-ph.online/contact" />
        </Helmet>

        <main id="main-content" tabIndex="-1">

        <section className="page-hero">
          <div className="page-hero-glow" />
          <span className="section-tag" style={{ animation: 'fadeUp 0.5s ease both' }}>{'// contact us'}</span>
          <h1 className="page-title">
            Let's Build Something<br />
            <span>Together</span>
          </h1>
          <p className="page-desc">
            Have a project in mind? We'd love to hear about it. Send us a message and we'll get back to you as soon as possible.
          </p>
        </section>

        <div className="contact-section">
          {/* ── Left: contact details ── */}
          <div className="contact-info">
            <div className="reveal">
              <h2 className="contact-info-title">Get In Touch</h2>
              <p className="contact-info-desc">We're always open to discussing new projects, creative ideas, or opportunities to be part of your vision.</p>
            </div>
            {[
              { icon: '📧', label: 'Email', value: 'mdstechservices.info@gmail.com' },
              { icon: '📍', label: 'Location', value: 'Malvar, Batangas, Philippines' },
              { icon: '🏢', label: 'Company', value: 'MDS Software Development Services' },
              { icon: '👤', label: 'Founder', value: 'Arem Jay Mendoza' },
              { icon: '✉️', label: 'Enquiries', value: 'Every message is reviewed individually' },
            ].map((d, i) => (
              <div className={`contact-detail reveal reveal-d${Math.min(i + 1, 5)}`} key={i}>
                <div className="contact-detail-icon">{d.icon}</div>
                <div className="contact-detail-text">
                  <h3>{d.label}</h3>
                  <p>{d.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* ── Right: form ── */}
          <form className="contact-form-wrap reveal reveal-d2" onSubmit={handleSubmit} noValidate>
            <h3 className="form-title">Send Us a Message</h3>
            <p className="form-subtitle">Fill out the form below and we'll review your enquiry and get back to you as soon as we can.</p>

            {/* Name + Email row */}
            <div className="form-row">
              <div className={`form-group ${touched.name ? (errors.name ? 'is-error' : 'is-valid') : ''}`}>
                <label htmlFor="contact-name">Your Name</label>
                <div className="input-wrap">
                  <input
                    className={inputClass('name')}
                    id="contact-name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                    aria-invalid={touched.name && Boolean(errors.name)}
                    aria-describedby={touched.name && errors.name ? "contact-name-error" : undefined}
                    placeholder="Juan dela Cruz"
                    value={form.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                  />
                  {touched.name && (
                    <span className="input-icon" style={{ animation: 'checkPop 0.3s ease both' }}>
                      {errors.name ? '✕' : '✓'}
                    </span>
                  )}
                </div>
                {touched.name && errors.name && <span id="contact-name-error" className="field-error" role="alert">{errors.name}</span>}
              </div>

              <div className={`form-group ${touched.email ? (errors.email ? 'is-error' : 'is-valid') : ''}`}>
                <label htmlFor="contact-email">Email Address</label>
                <div className="input-wrap">
                  <input
                    className={inputClass('email')}
                    id="contact-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    aria-invalid={touched.email && Boolean(errors.email)}
                    aria-describedby={touched.email && errors.email ? "contact-email-error" : undefined}
                    placeholder="juan@email.com"
                    value={form.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                  />
                  {touched.email && (
                    <span className="input-icon" style={{ animation: 'checkPop 0.3s ease both' }}>
                      {errors.email ? '✕' : '✓'}
                    </span>
                  )}
                </div>
                {touched.email && errors.email && <span id="contact-email-error" className="field-error" role="alert">{errors.email}</span>}
              </div>
            </div>

            {/* Subject */}
            <div className={`form-group ${touched.subject ? (errors.subject ? 'is-error' : 'is-valid') : ''}`}>
              <label htmlFor="contact-subject">Subject</label>
              <div className="input-wrap">
                <input
                  className={inputClass('subject')}
                  id="contact-subject"
                  type="text"
                  name="subject"
                  required
                  minLength={3}
                  maxLength={150}
                  aria-invalid={touched.subject && Boolean(errors.subject)}
                  aria-describedby={touched.subject && errors.subject ? "contact-subject-error" : undefined}
                  placeholder="Web App Development Project"
                  value={form.subject}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                {touched.subject && (
                  <span className="input-icon" style={{ animation: 'checkPop 0.3s ease both' }}>
                    {errors.subject ? '✕' : '✓'}
                  </span>
                )}
              </div>
              {touched.subject && errors.subject && <span id="contact-subject-error" className="field-error" role="alert">{errors.subject}</span>}
            </div>

            {/* Message */}
            <div className={`form-group ${touched.message ? (errors.message ? 'is-error' : 'is-valid') : ''}`}>
              <label htmlFor="contact-message">Message</label>
              <div className="input-wrap" style={{ alignItems: 'flex-start' }}>
                <textarea
                  id="contact-message"
                  className={textareaClass()}
                  name="message"
                  required
                  minLength={20}
                  maxLength={3000}
                  aria-invalid={touched.message && Boolean(errors.message)}
                  aria-describedby={touched.message && errors.message ? "contact-message-error" : "contact-message-count"}
                  placeholder="Tell us about your project, goals, and timeline..."
                  value={form.message}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                {touched.message && (
                  <span className="textarea-icon" style={{ animation: 'checkPop 0.3s ease both' }}>
                    {errors.message ? '✕' : '✓'}
                  </span>
                )}
              </div>
              <div className="textarea-footer">
                {touched.message && errors.message
                  ? <span id="contact-message-error" className="field-error" role="alert">{errors.message}</span>
                  : <span />
                }
                <span id="contact-message-count" className={`char-count ${msgLen === 0 ? 'insufficient' : msgLen < 20 ? 'reaching' : 'sufficient'}`}>
                  {msgLen}/20 min
                </span>
              </div>
            </div>

            <CustomerPrivacyNotice
              id="contact-privacy-ack"
              checked={privacyAcknowledged}
              onChange={(checked) => { setPrivacyAcknowledged(checked); if (status === 'privacy') setStatus(''); }}
              error={status === 'privacy'}
            >
              I have read the <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</Link> and understand that MDS will use the contact details and message I provide to review and respond to this inquiry.
            </CustomerPrivacyNotice>

            <button className="btn-submit" type="submit" disabled={loading} aria-busy={loading}>
              {loading ? 'Sending...' : 'Send Message →'}
            </button>

            {status === 'success' && (
              <div className="success-msg" role="status" aria-live="polite">Your enquiry has been received and recorded. Thank you for contacting MDS. We'll review your message and get back to you.</div>
            )}
            {status === 'saved_email_warning' && (
              <div className="warning-msg" role="status" aria-live="polite">Your enquiry has been safely recorded. Our email notification could not be sent automatically, but you do not need to submit again.</div>
            )}
            {status === 'email_only' && (
              <div className="warning-msg" role="status" aria-live="polite">Your message was emailed to MDS, but the website could not save a database copy. MDS has received your message; please do not submit it again.</div>
            )}
            {status === 'error' && (
              <div className="error-msg" role="alert">Something went wrong. Please try again or email us directly.</div>
            )}
          </form>
        </div>

                </main>

        <footer style={{ background: '#080808', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="footer">
            <div className="footer-brand">MDS Software Development Services</div>
            <div className="footer-right">
              📧 <a href="mailto:mdstechservices.info@gmail.com">mdstechservices.info@gmail.com</a> · © {new Date().getFullYear()} All rights reserved. · <Link to="/privacy-policy">Privacy Policy</Link>
            </div>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
}

export default Contact;