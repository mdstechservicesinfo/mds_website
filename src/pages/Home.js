import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { Helmet } from "react-helmet-async";
import PageTransition from "../components/PageTransition";
import DeferredTestimonialsPreview from "../components/DeferredTestimonialsPreview";
import "./Home.css";

function Home() {
  const statsRef = useRef(null);
  const countersStarted = useRef(false);

  useEffect(() => {
    // Scroll reveal
    const revealEls = document.querySelectorAll(".reveal");
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("visible");
        });
      },
      { threshold: 0.12 },
    );
    revealEls.forEach((el) => revealObserver.observe(el));

    // Counter animation
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && !countersStarted.current) {
            countersStarted.current = true;
            document.querySelectorAll("[data-count]").forEach((el) => {
              const target = parseFloat(el.dataset.count);
              const duration = 1800;
              const start = performance.now();
              const update = (now) => {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                el.textContent =
                  Math.round(eased * target) + (el.dataset.suffix || "");
                if (progress < 1) requestAnimationFrame(update);
              };
              requestAnimationFrame(update);
            });
          }
        });
      },
      { threshold: 0.3 },
    );
    if (statsRef.current) counterObserver.observe(statsRef.current);

    return () => {
      revealObserver.disconnect();
      counterObserver.disconnect();
    };
  }, []);

  // FIX: Particles moved from dangerouslySetInnerHTML <script> to useEffect.
  // The old approach injected DOM nodes with no cleanup — they persisted after
  // navigation and bled through into other pages (the "crosshair/matrix" glitch).
  // Now they are properly removed when the Home component unmounts.
  useEffect(() => {
    const container = document.getElementById("home-particles");
    if (!container) return;
    const particles = [];
    for (let i = 0; i < 16; i++) {
      const p = document.createElement("div");
      p.className = "hero-particle";
      const size = Math.random() * 2.5 + 1;
      p.style.cssText = [
        `width:${size}px`,
        `height:${size}px`,
        `left:${Math.random() * 100}%`,
        `animation-duration:${Math.random() * 12 + 8}s`,
        `animation-delay:${Math.random() * 10}s`,
        `opacity:${Math.random() * 0.4 + 0.1}`,
      ].join(";");
      container.appendChild(p);
      particles.push(p);
    }
    // Cleanup: remove every injected particle when Home unmounts
    return () => {
      particles.forEach((p) => p.remove());
    };
  }, []);

  return (
    <PageTransition>
      <div
        style={{
          background: "#080808",
          minHeight: "100vh",
          color: "#fff",
          overflowX: "hidden",
        }}
      >
        

        <Navbar />

        <Helmet>
          <title>
            MDS Software Development Services | Build. Innovate. Beyond.
          </title>
          <meta
            name="description"
            content="MDS Software Development Services builds websites, web applications, mobile applications, and desktop or locally deployed systems for businesses in the Philippines."
          />
          <meta property="og:type" content="website" />
          <meta
            property="og:url"
            content="https://mdstechservices-ph.online/"
          />
          <meta
            property="og:title"
            content="MDS Software Development Services | Build. Innovate. Beyond."
          />
          <meta
            property="og:description"
            content="MDS Software Development Services builds websites, web applications, mobile applications, and desktop or locally deployed systems for businesses in the Philippines."
          />
          <meta
            property="og:image"
            content="https://mdstechservices-ph.online/logo.png"
          />
          <meta name="twitter:card" content="summary_large_image" />
          <meta
            name="twitter:title"
            content="MDS Software Development Services | Build. Innovate. Beyond."
          />
          <meta
            name="twitter:description"
            content="MDS Software Development Services builds websites, web applications, mobile applications, and desktop or locally deployed systems for businesses in the Philippines."
          />
          <meta
            name="twitter:image"
            content="https://mdstechservices-ph.online/logo.png"
          />
          <link rel="canonical" href="https://mdstechservices-ph.online/" />
        </Helmet>

        <main id="main-content" tabIndex="-1">

        {/* HERO */}
        <section className="hero">
          <div className="hero-glow-1" />
          <div className="hero-glow-2" />
          <div className="hero-grid" />
          <div className="hero-particles" id="home-particles" />
          <div className="hero-content">
            <div className="hero-eyebrow">
              <span className="eyebrow-dot" />
              Philippine-Based · Est. by Arem Jay Mendoza
            </div>
            <h1 className="hero-title">
              Build Smarter.
              <br />
              <span className="line2">Scale Faster.</span>
            </h1>
            <p className="hero-desc">
              MDS Software Development Services builds websites, web applications,
              mobile applications, and desktop or locally deployed systems for
              businesses in the Philippines.
            </p>
            <div className="hero-actions">
              <Link to="/services" className="btn-main">
                Explore Our Services
              </Link>
              <Link to="/contact" className="btn-ghost">
                Get a Free Quote →
              </Link>
            </div>
          </div>
        </section>

        {/* TRUSTED / TECH STACK */}
        <div className="trusted">
          <div className="trusted-inner">
            <span className="trusted-label">Built with</span>
            {[
              "C#",
              ".NET",
              "ReactJS",
              "JavaScript",
              "HTML",
              "CSS",
              "Firebase",
              "SQL Server Management Studio",
              "Bootstrap",
              "GitHub",
            ].map((t) => (
              <span key={t} className="tech-pill">
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* STATS */}
        <div style={{ padding: "0 24px" }} ref={statsRef}>
          <div className="stats">
            {[
              { num: "04", label: "Core Solution Areas", count: null },
              { num: "10", label: "Tools & Technologies", count: null },
              { num: "Custom", label: "Project Scope", count: null },
              { num: "Direct", label: "Client Communication", count: null },
            ].map((s, i) => (
              <div
                className="stat-box reveal"
                key={i}
                style={{ transitionDelay: `${i * 0.1}s` }}
              >
                <div className="stat-num">
                  {s.count ? (
                    <span data-count={s.count} data-suffix={s.suffix}>
                      0{s.suffix}
                    </span>
                  ) : (
                    s.num
                  )}
                </div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* SERVICES */}
        <div className="services-wrap">
          <div className="services-inner">
            <span className="section-tag reveal">{"// what we do"}</span>
            <h2 className="section-heading reveal">
              Services Built for
              <br />
              <span>Modern Businesses</span>
            </h2>
            <div className="services-grid">
              {[
                {
                  icon: "🌐",
                  num: "01",
                  title: "Website Development",
                  desc: "Responsive business websites and digital experiences built around your brand and goals.",
                },
                {
                  icon: "🧩",
                  num: "02",
                  title: "Web Application Development",
                  desc: "Custom browser-based applications, portals, and management platforms for business needs.",
                },
                {
                  icon: "📱",
                  num: "03",
                  title: "Mobile Application Development",
                  desc: "Mobile app projects are reviewed individually and scoped through a direct consultation.",
                },
                {
                  icon: "🖥️",
                  num: "04",
                  title: "Desktop & Local Systems",
                  desc: "Purpose-built desktop and locally deployed systems for records, operations, and daily workflows.",
                },
              ].map((s, i) => (
                <div
                  className={`svc-card reveal reveal-d${(i % 3) + 1}`}
                  key={i}
                >
                  <div className="svc-num">{s.num}</div>
                  <span className="svc-icon">{s.icon}</span>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* WHY CHOOSE US */}
        <div style={{ background: "var(--bg)" }}>
          <div className="why-wrap">
            <div className="why-left reveal">
              <span className="section-tag">{"// why mds"}</span>
              <h2>
                We Don't Just Build.
                <br />
                <span style={{ color: "#d3d3d3" }}>We Partner.</span>
              </h2>
              <p>
                Every project receives focused attention from the first discussion through delivery.
                Any post-launch support is defined and agreed as part of the project scope.
              </p>
              <ul className="check-list">
                {[
                  "Professional & dedicated development team",
                  "Client-centered approach on every project",
                  "Security- and scalability-minded development",
                  "Project scopes shaped around client requirements",
                  "Transparent communication at every stage",
                  "Support and maintenance options based on the agreed project scope",
                ].map((item, i) => (
                  <li key={i}>
                    <span className="check-icon">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="why-cards reveal reveal-d2">
              {[
                {
                  title: "Founded with Purpose",
                  desc: "Built to help Philippine businesses modernize through reliable, innovative software.",
                  span: true,
                },
                {
                  title: "Technology Stack",
                  desc: "C#, .NET, ReactJS, JavaScript, Firebase, SQL Server, HTML, CSS, Bootstrap, and GitHub.",
                },
                {
                  title: "Selected Projects",
                  desc: "A portfolio of website, e-commerce, and custom software work.",
                },
                {
                  title: "Always Learning",
                  desc: "We keep improving our skills and choose technologies that fit the project.",
                },
              ].map((c, i) => (
                <div className={`why-card ${c.span ? "span2" : ""}`} key={i}>
                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CLIENT TESTIMONIALS — displayed only after approved feedback is published */}
        <DeferredTestimonialsPreview />

        {/* CTA */}
        <div className="cta-wrap">
          <div className="cta-glow" />
          <h2 className="reveal">
            Ready to Build Something
            <br />
            <span style={{ color: "#d3d3d3" }}>Extraordinary?</span>
          </h2>
          <p className="reveal reveal-d1">
            Let's turn your idea into a powerful digital product. We're ready
            when you are.
          </p>
          <Link
            to="/contact"
            className="btn-main reveal reveal-d2"
            style={{ position: "relative", display: "inline-block" }}
          >
            Start Your Project →
          </Link>
        </div>

        {/* FOOTER */}
                </main>

        <footer
          style={{
            background: "var(--bg)",
            borderTop: "1px solid rgba(255,255,255,0.06)",
            padding: "32px 40px",
          }}
        >
          <div className="footer">
            <div className="footer-brand">
              MDS Software Development Services
            </div>
            <div className="footer-right">
              📧{" "}
              <a href="mailto:mdstechservices.info@gmail.com">
                mdstechservices.info@gmail.com
              </a>{" "}
              · © {new Date().getFullYear()} All rights reserved. · <Link to="/privacy-policy">Privacy Policy</Link>
            </div>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
}

export default Home;
