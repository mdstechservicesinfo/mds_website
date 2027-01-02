import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useParams } from "react-router-dom";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import Navbar from "../components/Navbar";
import PageTransition from "../components/PageTransition";
import { db } from "../firebase/config";
import "./CaseStudyDetail.css";

const listOrEmpty = (value) => Array.isArray(value) ? value.filter(Boolean) : [];

function CaseStudyDetail() {
  const { slug } = useParams();
  const [caseStudy, setCaseStudy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    setLoading(true);
    const publishedQuery = query(collection(db, "case_studies"), where("published", "==", true));
    const unsubscribe = onSnapshot(publishedQuery, (snapshot) => {
      const match = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .find((item) => item.slug === slug) || null;
      setCaseStudy(match);
      setLoading(false);
      setLoadError("");
    }, (error) => {
      console.error("Case study detail listener error", error);
      setLoadError("This project story is temporarily unavailable. Please return to the portfolio or contact MDS.");
      setLoading(false);
    });
    return unsubscribe;
  }, [slug]);

  if (loading) {
    return <PageTransition><div className="case-study-state"><Navbar /><p>Loading project story…</p></div></PageTransition>;
  }

  if (loadError || !caseStudy) {
    return (
      <PageTransition>
        <div className="case-study-state">
          <Navbar />
          <div className="case-study-state-card">
            <span className="case-study-eyebrow">MDS PROJECT PORTFOLIO</span>
            <h1>{loadError ? "Unable to load this case study" : "Project story not found"}</h1>
            <p>{loadError || "This case study may be unpublished or the link may have changed."}</p>
            <Link to="/projects">← Back to projects</Link>
          </div>
        </div>
      </PageTransition>
    );
  }

  const features = listOrEmpty(caseStudy.keyFeatures);
  const technologies = listOrEmpty(caseStudy.technologies);
  const gallery = listOrEmpty(caseStudy.galleryImageUrls);

  return (
    <PageTransition>
      <div className="case-study-page">
        <Helmet>
          <title>{caseStudy.title} | MDS Case Study</title>
          <meta name="description" content={caseStudy.summary} />
          <link rel="canonical" href={`https://mdstechservices-ph.online/projects/${caseStudy.slug}`} />
          <meta property="og:title" content={`${caseStudy.title} | MDS Software Development Services`} />
          <meta property="og:description" content={caseStudy.summary} />
          {caseStudy.coverImageUrl && <meta property="og:image" content={caseStudy.coverImageUrl} />}
        </Helmet>
        <Navbar />

        <main id="main-content" tabIndex="-1">
          <section className="case-study-hero">
            <div className="case-study-hero-inner">
              <Link className="case-study-back" to="/projects">← All projects</Link>
              <div className="case-study-kickers">
                <span>{caseStudy.projectType || "Project"}</span>
                {caseStudy.industry && <span>{caseStudy.industry}</span>}
                {caseStudy.featured && <span>Featured case study</span>}
              </div>
              <h1>{caseStudy.title}</h1>
              <p className="case-study-summary">{caseStudy.summary}</p>
              <div className="case-study-facts">
                {caseStudy.clientName && <div><small>CLIENT</small><strong>{caseStudy.clientName}</strong></div>}
                {caseStudy.industry && <div><small>INDUSTRY</small><strong>{caseStudy.industry}</strong></div>}
                <div><small>PROJECT TYPE</small><strong>{caseStudy.projectType || "Custom project"}</strong></div>
              </div>
            </div>
          </section>

          {caseStudy.coverImageUrl && (
            <section className="case-study-cover-wrap">
              <img className="case-study-cover" src={caseStudy.coverImageUrl} alt={`${caseStudy.title} project preview`} loading="eager" />
            </section>
          )}

          <section className="case-study-content">
            <div className="case-study-main-column">
              <article className="case-study-section">
                <span className="case-study-section-label">01 / CONTEXT</span>
                <h2>Project background</h2>
                <p>{caseStudy.background}</p>
              </article>
              <article className="case-study-section">
                <span className="case-study-section-label">02 / THE CHALLENGE</span>
                <h2>What needed to be solved</h2>
                <p>{caseStudy.challenge}</p>
              </article>
              <article className="case-study-section">
                <span className="case-study-section-label">03 / THE APPROACH</span>
                <h2>Solution delivered</h2>
                <p>{caseStudy.solution}</p>
              </article>
              {caseStudy.outcomes && (
                <article className="case-study-section">
                  <span className="case-study-section-label">04 / THE RESULT</span>
                  <h2>Outcomes and deliverables</h2>
                  <p>{caseStudy.outcomes}</p>
                </article>
              )}
              {gallery.length > 0 && (
                <section className="case-study-gallery-section">
                  <span className="case-study-section-label">PROJECT GALLERY</span>
                  <h2>Selected screens and views</h2>
                  <div className="case-study-gallery">
                    {gallery.map((url, index) => <img key={`${url}-${index}`} src={url} alt={`${caseStudy.title} screenshot ${index + 1}`} loading="lazy" />)}
                  </div>
                </section>
              )}
            </div>

            <aside className="case-study-sidebar">
              <div className="case-study-side-card">
                <span className="case-study-section-label">KEY FEATURES</span>
                <ul>{features.map((feature, index) => <li key={`${feature}-${index}`}>{feature}</li>)}</ul>
              </div>
              <div className="case-study-side-card">
                <span className="case-study-section-label">TECHNOLOGIES</span>
                <div className="case-study-tech-list">{technologies.map((technology, index) => <span key={`${technology}-${index}`}>{technology}</span>)}</div>
              </div>
              {caseStudy.liveUrl && (
                <a className="case-study-live-link" href={caseStudy.liveUrl} target="_blank" rel="noopener noreferrer">Visit live project <span>↗</span></a>
              )}
            </aside>
          </section>

          <section className="case-study-cta">
            <div><span className="case-study-section-label">HAVE A SIMILAR PROJECT?</span><h2>Let's plan your next solution.</h2><p>Tell MDS what you want to build, improve, or streamline.</p></div>
            <Link to="/contact">Discuss a project →</Link>
          </section>
        </main>
        <footer className="case-study-footer"><span>MDS SOFTWARE DEVELOPMENT SERVICES</span><span>Build · Innovate · Beyond</span><Link to="/privacy-policy">Privacy Policy</Link><Link to="/projects">Back to portfolio ↑</Link></footer>
      </div>
    </PageTransition>
  );
}

export default CaseStudyDetail;
