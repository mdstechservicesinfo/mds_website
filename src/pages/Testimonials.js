import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import Navbar from "../components/Navbar";
import PageTransition from "../components/PageTransition";
import TestimonialCard from "../components/TestimonialCard";
import { db } from "../firebase/config";
import "../components/Testimonials.css";
import SiteFooter from "../components/SiteFooter";

function Testimonials() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const testimonialQuery = query(collection(db, "testimonials"), where("published", "==", true));
    const unsubscribe = onSnapshot(testimonialQuery, (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      rows.sort((a, b) => {
        if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
        return Number(a.sortOrder || 0) - Number(b.sortOrder || 0)
          || String(a.clientName || "").localeCompare(String(b.clientName || ""));
      });
      setItems(rows);
      setLoading(false);
      setLoadError("");
    }, (error) => {
      console.error("Public testimonial listener error", error);
      setLoadError("Client feedback is temporarily unavailable. Please contact MDS if you would like to discuss a project.");
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return (
    <PageTransition>
      <div className="testimonials-page">
        <Helmet>
          <title>Client Testimonials | MDS Software Development Services</title>
          <meta name="description" content="Read feedback shared by clients of MDS Software Development Services." />
          <link rel="canonical" href="https://mdstechservices-ph.online/testimonials" />
        </Helmet>
        <Navbar />
        <main id="main-content" tabIndex="-1">
          <section className="testimonials-page-hero">
            <span className="testimonials-eyebrow">MDS CLIENT EXPERIENCES</span>
            <h1>Built on trust.<br /><span>Shared through experience.</span></h1>
            <p>Read feedback that clients have chosen to share about working with MDS Software Development Services.</p>
          </section>
          <section className="testimonials-page-content">
            <div className="testimonials-page-inner">
              <div className="testimonials-page-meta"><span>CLIENT FEEDBACK</span><span>{loading ? "Loading…" : `${items.length} published ${items.length === 1 ? "testimonial" : "testimonials"}`}</span></div>
              {loading ? (
                <div className="testimonials-empty">Loading client testimonials…</div>
              ) : loadError ? (
                <div className="testimonials-empty">{loadError}</div>
              ) : items.length ? (
                <div className="testimonials-page-grid">{items.map((item) => <TestimonialCard key={item.id} item={item} featured={item.featured === true} />)}</div>
              ) : (
                <div className="testimonials-empty"><strong>Client stories are being prepared.</strong>MDS is preparing approved client feedback for this page. In the meantime, contact our team to discuss your project.<p><Link to="/contact">Contact MDS →</Link></p></div>
              )}
            </div>
          </section>
          <section className="testimonials-page-cta">
            <div><h2>Have a project in mind?</h2><p>Let's discuss your requirements and explore how MDS can help.</p></div>
            <Link to="/contact">Start a conversation →</Link>
          </section>
        </main>
        <SiteFooter />
      </div>
    </PageTransition>
  );
}

export default Testimonials;
