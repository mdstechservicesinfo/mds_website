import React from "react";
import { Link } from "react-router-dom";
import "./CustomerPrivacyNotice.css";

function CustomerPrivacyNotice({ checked, onChange, error, id = "privacy-notice-ack" , children }) {
  return (
    <div className={`customer-privacy-notice${error ? " has-error" : ""}`}>
      <label className="customer-privacy-notice-check" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          required
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : `${id}-help`}
        />
        <span>{children || <>I have read the <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</Link> and understand how MDS handles the information I submit for this request.</>}</span>
      </label>
      <p id={`${id}-help`} className="customer-privacy-notice-help">
        This confirms that the privacy notice was presented to you. It is not a subscription to marketing messages.
      </p>
      {error && <p id={`${id}-error`} className="customer-privacy-notice-error" role="alert">Please review the Privacy Policy and tick the acknowledgment box before continuing.</p>}
    </div>
  );
}

export default CustomerPrivacyNotice;
