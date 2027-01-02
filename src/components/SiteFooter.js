import React from "react";
import { Link } from "react-router-dom";
import "./SiteFooter.css";

function SiteFooter() {
  return (
    <footer className="mds-site-footer">
      <div className="mds-site-footer-inner">
        <div className="mds-site-footer-brand">MDS Software Development Services</div>
        <div className="mds-site-footer-right">
          📧 <a href="mailto:mdstechservices.info@gmail.com">mdstechservices.info@gmail.com</a>
          <span className="mds-site-footer-separator"> · </span>
          © {new Date().getFullYear()} All rights reserved. <span className="mds-site-footer-separator"> · </span><Link to="/privacy-policy">Privacy Policy</Link>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
