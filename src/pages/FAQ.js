import React, { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import Navbar from "../components/Navbar";
import PageTransition from "../components/PageTransition";
import { db } from "../firebase/config";
import { FAQ_CATEGORIES } from "../data/faqData";
import "./FAQ.css";
import SiteFooter from "../components/SiteFooter";

function FAQ() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All topics");
  const [expandedId, setExpandedId] = useState("");

  useEffect(() => {
    const faqQuery = query(collection(db, "faqs"), where("published", "==", true));
    const unsubscribe = onSnapshot(faqQuery, (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      rows.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || String(a.question || "").localeCompare(String(b.question || "")));
      setItems(rows);
      setLoading(false);
      setLoadError("");
    }, (error) => {
      console.error("FAQ listener error", error);
      setLoadError("We couldn't load the knowledge center right now. Please contact MDS and we'll be happy to assist.");
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const visibleItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const categoryMatch = activeCategory === "All topics" || item.category === activeCategory;
      const haystack = [item.question, item.answer, item.category, ...(Array.isArray(item.keywords) ? item.keywords : [])].join(" ").toLocaleLowerCase();
      return categoryMatch && (!term || haystack.includes(term));
    });
  }, [items, search, activeCategory]);

  const counts = useMemo(() => FAQ_CATEGORIES.reduce((acc, category) => {
    acc[category] = items.filter((item) => item.category === category).length;
    return acc;
  }, {}), [items]);

  return (
    <PageTransition>
      <div className="faq-page">
        <Helmet>
          <title>FAQ & Knowledge Center | MDS Software Development Services</title>
          <meta name="description" content="Find answers about MDS software development services, package estimates, project timelines, revisions, payments, handover, and support." />
          <link rel="canonical" href="https://mdstechservices-ph.online/faq" />
        </Helmet>
        <Navbar />

        <main id="main-content" tabIndex="-1">
          <section className="faq-hero">
            <div className="faq-hero-glow" />
            <span className="faq-eyebrow">MDS KNOWLEDGE CENTER</span>
            <h1>Questions, answered.<br /><span>Before your next step.</span></h1>
            <p>Explore practical information about our services, estimates, project process, revisions, and support.</p>
            <label className="faq-search">
              <span aria-hidden="true">⌕</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} type="search" placeholder="Search questions, services, pricing…" aria-label="Search frequently asked questions" />
              {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search">×</button>}
            </label>
            <div className="faq-hero-meta"><span>{loading ? "Loading knowledge center…" : `${items.length} published answers`}</span><span>Updated information from MDS</span></div>
          </section>

          <section className="faq-content-section">
            <div className="faq-content-inner">
              <div className="faq-section-heading">
                <div><span className="faq-section-kicker">BROWSE BY TOPIC</span><h2>How can we help?</h2></div>
                <p>Choose a topic or search for a specific question.</p>
              </div>

              <div className="faq-category-list" role="group" aria-label="FAQ categories">
                <button type="button" className={activeCategory === "All topics" ? "active" : ""} onClick={() => setActiveCategory("All topics")}>All topics <span>{items.length}</span></button>
                {FAQ_CATEGORIES.map((category) => (
                  <button key={category} type="button" className={activeCategory === category ? "active" : ""} onClick={() => setActiveCategory(category)}>{category}<span>{counts[category] || 0}</span></button>
                ))}
              </div>

              <div className="faq-results-heading"><span>{search ? `Search results for “${search}”` : activeCategory === "All topics" ? "POPULAR QUESTIONS & ANSWERS" : activeCategory.toUpperCase()}</span><span>{visibleItems.length} {visibleItems.length === 1 ? "answer" : "answers"}</span></div>

              {loading ? (
                <div className="faq-state-card">Loading published questions…</div>
              ) : loadError ? (
                <div className="faq-state-card faq-state-error">{loadError} <Link to="/contact">Contact MDS →</Link></div>
              ) : visibleItems.length ? (
                <div className="faq-list">
                  {visibleItems.map((item, index) => {
                    const isOpen = expandedId === item.id;
                    return (
                      <article className={`faq-item ${isOpen ? "is-open" : ""}`} key={item.id}>
                        <button className="faq-question" type="button" aria-expanded={isOpen} aria-controls={`faq-answer-${item.id}`} onClick={() => setExpandedId(isOpen ? "" : item.id)}>
                          <span className="faq-question-index">{String(index + 1).padStart(2, "0")}</span>
                          <span className="faq-question-text"><small>{item.category}</small><strong>{item.question}</strong></span>
                          <span className="faq-toggle" aria-hidden="true">{isOpen ? "−" : "+"}</span>
                        </button>
                        {isOpen && <div className="faq-answer" id={`faq-answer-${item.id}`}><p>{item.answer}</p></div>}
                      </article>
                    );
                  })}
                </div>
              ) : items.length === 0 ? (
                <div className="faq-state-card"><strong>The MDS Knowledge Center is being prepared.</strong><p>Please contact our team if you need information about a service or project estimate.</p><Link to="/contact">Contact MDS →</Link></div>
              ) : (
                <div className="faq-state-card"><strong>No matching questions found.</strong><p>Try another keyword or choose a different topic. You can also contact MDS for assistance.</p><Link to="/contact">Ask MDS a question →</Link></div>
              )}
            </div>
          </section>

          <section className="faq-knowledge-section">
            <div className="faq-knowledge-inner">
              <div className="faq-section-heading"><div><span className="faq-section-kicker">GETTING STARTED</span><h2>A few useful things to know</h2></div><p>A quick guide to help you prepare for a project conversation.</p></div>
              <div className="faq-guide-grid">
                <article className="faq-guide-card"><span>01 / ESTIMATE</span><h3>Prepare your project details</h3><p>Choose a project type and relevant features in Packages, or describe your needs through Contact. Clear requirements help MDS assess your request.</p><Link to="/packages">Explore packages →</Link></article>
                <article className="faq-guide-card"><span>02 / REVIEW</span><h3>Review the proposed scope</h3><p>An online estimate is an initial guide. Review the final scope, costs, timeline, and payment milestones in the proposal and service agreement before approval.</p><Link to="/contact">Discuss your requirements →</Link></article>
                <article className="faq-guide-card"><span>03 / CHANGES</span><h3>Keep changes documented</h3><p>If your needs change, tell MDS what to add, remove, or adjust. Changes can affect price and schedule, so confirm the revised scope before proceeding.</p><Link to="/contact">Talk to our team →</Link></article>
              </div>
            </div>
          </section>

          <section className="faq-contact-band">
            <div><span className="faq-section-kicker">STILL HAVE QUESTIONS?</span><h2>Let's talk about your project.</h2><p>Tell us what you're planning and we'll help you identify the right next step.</p></div>
            <Link to="/contact">Contact MDS <span>→</span></Link>
          </section>
        </main>

        <SiteFooter />
      </div>
    </PageTransition>
  );
}

export default FAQ;
