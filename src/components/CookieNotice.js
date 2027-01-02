import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getAnalyticsPreference, initializeAnalyticsIfAllowed, saveAnalyticsPreference, trackPageView } from "../utils/analyticsConsent";
import "./CookieNotice.css";

function CookieNotice() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const preference = getAnalyticsPreference();
    if (preference === "accepted") initializeAnalyticsIfAllowed();
    setVisible(preference === "unset");

    const reopen = () => setVisible(true);
    window.addEventListener("mds-open-analytics-settings", reopen);
    return () => window.removeEventListener("mds-open-analytics-settings", reopen);
  }, []);

  useEffect(() => {
    if (location.pathname.startsWith("/secretlogin")) {
      setVisible(false);
    }
  }, [location.pathname]);

  const choose = (preference) => {
    saveAnalyticsPreference(preference);
    setVisible(false);
    if (preference === "accepted") trackPageView(window.location.pathname);
  };

  if (!visible || location.pathname.startsWith("/secretlogin")) return null;

  return (
    <div className="mds-cookie-notice" role="dialog" aria-label="Website analytics preferences">
      <div className="mds-cookie-notice-copy">
        <strong>Privacy choices</strong>
        <p>MDS uses Google Analytics to understand website visits. Analytics stays off unless you allow it. You can change this choice later in our <Link to="/privacy-policy">Privacy Policy</Link>.</p>
      </div>
      <div className="mds-cookie-notice-actions">
        <button type="button" className="mds-cookie-reject" onClick={() => choose("rejected")}>Reject analytics</button>
        <button type="button" className="mds-cookie-accept" onClick={() => choose("accepted")}>Allow analytics</button>
      </div>
    </div>
  );
}

export default CookieNotice;
