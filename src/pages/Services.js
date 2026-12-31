import React, { useEffect } from 'react';
import Navbar from '../components/Navbar';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import PageTransition from '../components/PageTransition';

function Services() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('visible');
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal, .reveal-left').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <PageTransition>
      <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', overflowX: 'hidden' }}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@300;400;500;600;700;800&display=swap');

          :root {
            --blue: #c9c9c9;
            --cyan: #858585;
            --bg: #080808;
            --bg2: #101010;
            --border: rgba(255,255,255,0.07);
            --muted: rgba(255,255,255,0.45);
          }

          .services * { box-sizing: border-box; margin: 0; padding: 0; }

          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(24px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes blink {
            0%,100% { opacity: 1; }
            50% { opacity: 0.2; }
          }
          @keyframes glow1Pulse {
            0%,100% { opacity: 0.6; transform: scale(1); }
            50% { opacity: 1; transform: scale(1.08); }
          }
          @keyframes gradientShift {
            0%,100% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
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
          .reveal-left {
            opacity: 0;
            transform: translateX(-24px);
            transition: opacity 0.6s cubic-bezier(0.4,0,0.2,1), transform 0.6s cubic-bezier(0.4,0,0.2,1);
          }
          .reveal-left.visible { opacity: 1; transform: translateX(0); }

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
          .hero-eyebrow {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 5px 14px 5px 10px;
            background: rgba(210,210,210,0.1);
            border: 1px solid rgba(210,210,210,0.25);
            border-radius: 100px;
            font-family: 'DM Mono', monospace;
            font-size: 11px;
            color: #d3d3d3;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            margin-bottom: 28px;
            animation: fadeUp 0.5s ease both;
          }
          .eyebrow-dot {
            width: 6px; height: 6px;
            background: #d3d3d3;
            border-radius: 50%;
            animation: blink 2s ease infinite;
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
            animation: fadeUp 0.65s ease 0.1s both;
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
            animation: fadeUp 0.65s ease 0.2s both;
          }

          /* MAIN SERVICES */
          .main-services {
            padding: 80px 40px;
            background: var(--bg2);
            border-top: 1px solid var(--border);
            border-bottom: 1px solid var(--border);
          }
          .main-services-inner { max-width: 1280px; margin: 0 auto; }
          .services-list { display: flex; flex-direction: column; gap: 2px; margin-top: 48px; }
          .service-row {
            display: grid;
            grid-template-columns: 80px 1fr 1fr auto;
            align-items: center;
            gap: 32px;
            padding: 28px 32px;
            background: rgba(255,255,255,0.02);
            border: 1px solid var(--border);
            border-radius: 14px;
            transition: all 0.3s cubic-bezier(0.4,0,0.2,1);
            cursor: default;
            position: relative;
            overflow: hidden;
          }
          .service-row::before {
            content: '';
            position: absolute;
            left: 0; top: 0; bottom: 0;
            width: 2px;
            background: linear-gradient(to bottom, #c9c9c9, #858585);
            opacity: 0;
            transition: opacity 0.3s;
          }
          .service-row:hover::before { opacity: 1; }
          .service-row:hover {
            background: rgba(210,210,210,0.06);
            border-color: rgba(210,210,210,0.25);
            transform: translateX(8px);
          }
          .service-row-num {
            font-family: 'DM Mono', monospace;
            font-size: 13px;
            color: rgba(210,210,210,0.5);
            letter-spacing: 0.1em;
          }
          .service-row-main h3 {
            font-family: 'Manrope', sans-serif;
            font-size: 18px; font-weight: 700; color: #fff;
            letter-spacing: -0.02em; margin-bottom: 4px;
          }
          .service-row-main p {
            font-family: 'Manrope', sans-serif;
            font-size: 13px; color: var(--muted); font-weight: 400;
          }
          .service-row-tags { display: flex; flex-wrap: wrap; gap: 8px; }
          .tag {
            padding: 4px 12px;
            background: rgba(210,210,210,0.1);
            border: 1px solid rgba(210,210,210,0.2);
            border-radius: 100px;
            font-family: 'DM Mono', monospace;
            font-size: 11px; color: #d3d3d3; letter-spacing: 0.05em;
            transition: all 0.2s;
          }
          .service-row:hover .tag { background: rgba(210,210,210,0.15); border-color: rgba(210,210,210,0.35); }
          .service-row-icon { font-size: 28px; transition: transform 0.3s ease; }
          .service-row:hover .service-row-icon { transform: scale(1.2) rotate(-8deg); }

          /* TECH STACK */
          .tech-section { padding: 100px 40px; max-width: 1280px; margin: 0 auto; }
          .tech-grid {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 14px;
            margin-top: 48px;
          }
          .tech-card {
            padding: 20px;
            background: rgba(255,255,255,0.025);
            border: 1px solid var(--border);
            border-radius: 12px;
            text-align: center;
            transition: all 0.3s ease;
            cursor: default;
          }
          .tech-card:hover {
            border-color: rgba(210,210,210,0.3);
            background: rgba(210,210,210,0.05);
            transform: translateY(-4px);
            box-shadow: 0 12px 24px rgba(0,0,0,0.2), 0 0 0 1px rgba(210,210,210,0.1);
          }
          .tech-card span {
            font-family: 'Manrope', sans-serif;
            font-size: 14px; font-weight: 600;
            color: rgba(255,255,255,0.7); transition: color 0.2s;
          }
          .tech-card:hover span { color: rgba(255,255,255,0.95); }

          /* PROCESS */
          .process-section {
            padding: 100px 40px;
            background: var(--bg2);
            border-top: 1px solid var(--border);
            border-bottom: 1px solid var(--border);
          }
          .process-inner { max-width: 1280px; margin: 0 auto; }
          .process-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            margin-top: 48px;
          }
          .process-card {
            padding: 32px;
            background: rgba(255,255,255,0.02);
            border: 1px solid var(--border);
            border-radius: 16px;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
          }
          .process-card::after {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0;
            height: 2px;
            background: linear-gradient(90deg, #c9c9c9, #858585);
            transform: scaleX(0);
            transform-origin: left;
            transition: transform 0.4s ease;
          }
          .process-card:hover::after { transform: scaleX(1); }
          .process-card:hover {
            border-color: rgba(210,210,210,0.25);
            background: rgba(210,210,210,0.04);
            transform: translateY(-4px);
            box-shadow: 0 16px 32px rgba(0,0,0,0.2);
          }
          .process-step {
            font-family: 'DM Mono', monospace;
            font-size: 11px; color: rgba(210,210,210,0.5);
            letter-spacing: 0.1em; margin-bottom: 12px;
          }
          .process-card h3 {
            font-family: 'Manrope', sans-serif;
            font-size: 18px; font-weight: 700; color: #fff;
            letter-spacing: -0.02em; margin-bottom: 10px;
          }
          .process-card p {
            font-family: 'Manrope', sans-serif;
            font-size: 14px; color: var(--muted); line-height: 1.7; font-weight: 400;
          }

          /* CTA */
          .cta-wrap {
            padding: 100px 40px;
            text-align: center;
            position: relative;
            overflow: hidden;
          }
          .cta-glow {
            position: absolute;
            width: 600px; height: 400px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(210,210,210,0.1) 0%, transparent 70%);
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            pointer-events: none;
            animation: glow1Pulse 6s ease-in-out infinite;
          }
          .cta-wrap h2 {
            font-family: 'Manrope', sans-serif;
            font-size: clamp(28px, 4vw, 48px);
            font-weight: 900; letter-spacing: -0.04em; line-height: 1.1;
            margin-bottom: 16px; position: relative;
          }
          .cta-wrap p {
            font-family: 'Manrope', sans-serif;
            font-size: 16px; color: var(--muted);
            max-width: 440px; margin: 0 auto 40px;
            line-height: 1.7; position: relative; font-weight: 400;
          }
          .btn-main {
            padding: 14px 32px;
            background: linear-gradient(135deg, #c9c9c9, #858585);
            border-radius: 12px;
            font-family: 'Manrope', sans-serif;
            font-weight: 700; font-size: 15px; color: #fff;
            text-decoration: none;
            box-shadow: 0 8px 32px rgba(210,210,210,0.35);
            transition: all 0.3s ease;
            display: inline-block;
            position: relative; overflow: hidden;
          }
          .btn-main::before {
            content: ''; position: absolute; inset: 0;
            background: linear-gradient(rgba(255,255,255,0.12), transparent);
            opacity: 0; transition: opacity 0.3s;
          }
          .btn-main:hover::before { opacity: 1; }
          .btn-main:hover { transform: translateY(-3px); box-shadow: 0 12px 48px rgba(210,210,210,0.55); }

          /* FOOTER */
          .footer {
            padding: 32px 40px; border-top: 1px solid var(--border);
            display: flex; align-items: center; justify-content: space-between;
            flex-wrap: wrap; gap: 12px; max-width: 1280px; margin: 0 auto;
          }
          .footer-brand { font-family: 'Manrope', sans-serif; font-size: 14px; font-weight: 700; color: rgba(255,255,255,0.5); }
          .footer-right { font-family: 'Manrope', sans-serif; font-size: 13px; color: var(--muted); }
          .footer-right a { color: #d3d3d3; text-decoration: none; }

          @media (max-width: 1024px) {
            .tech-grid { grid-template-columns: repeat(3, 1fr); }
            .process-grid { grid-template-columns: repeat(2, 1fr); }
            .service-row { grid-template-columns: 60px 1fr; }
            .service-row-tags, .service-row-icon { display: none; }
          }
          @media (max-width: 768px) {
            .page-hero { padding: 120px 20px 60px; }
            .main-services, .process-section { padding: 60px 20px; }
            .tech-section, .cta-wrap { padding: 60px 20px; }
            .tech-grid { grid-template-columns: repeat(2, 1fr); }
            .process-grid { grid-template-columns: 1fr; }
            .footer { padding: 24px 20px; justify-content: center; text-align: center; }
            .service-row { padding: 20px 16px; gap: 16px; }
          }
          @media (max-width: 480px) {
            .page-hero { padding: 110px 16px 50px; }
            .tech-grid { grid-template-columns: repeat(2, 1fr); }
            .service-row { padding: 18px 14px; }
            .service-row-main h3 { font-size: 15px; }
            .cta-wrap { padding: 50px 16px; }
          }
        `}</style>

        <Navbar />

        <Helmet>
          <title>Services | MDS Software Development Services</title>
          <meta name="description" content="Explore MDS website development, web applications, mobile applications, and desktop or locally deployed business systems." />
          <meta property="og:type" content="website" />
          <meta property="og:url" content="https://mdstechservices-ph.online/services" />
          <meta property="og:title" content="Services | MDS Software Development Services" />
          <meta property="og:description" content="Explore MDS website development, web applications, mobile applications, and desktop or locally deployed business systems." />
          <meta property="og:image" content="https://mdstechservices-ph.online/logo.png" />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content="Services | MDS Software Development Services" />
          <meta name="twitter:description" content="Explore MDS website development, web applications, mobile applications, and desktop or locally deployed business systems." />
          <meta name="twitter:image" content="https://mdstechservices-ph.online/logo.png" />
          <link rel="canonical" href="https://mdstechservices-ph.online/services" />
        </Helmet>

        {/* PAGE HERO */}
        <section className="page-hero">
          <div className="page-hero-glow" />
          <div className="hero-eyebrow">
            <span className="eyebrow-dot" />
            End-to-End Digital Solutions
          </div>
          <h1 className="page-title">
            What We Build &<br />
            <span>How We Do It</span>
          </h1>
          <p className="page-desc">
            We build websites, web applications, mobile applications, and desktop or locally deployed systems around your business requirements.
          </p>
        </section>

        {/* SERVICES LIST */}
        <div className="main-services">
          <div className="main-services-inner">
            <span className="section-tag reveal">{'// service offerings'}</span>
            <h2 className="reveal" style={{ fontFamily: "'Manrope',sans-serif", fontSize: 'clamp(24px,2.5vw,36px)', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Everything You Need to <span style={{ color: '#d3d3d3' }}>Go Digital</span>
            </h2>
            <div className="services-list">
              {[
                { num: '01', icon: '🌐', title: 'Website Development', desc: 'Responsive business websites and digital experiences shaped around your brand and goals.', tags: ['HTML', 'CSS', 'JavaScript', 'Bootstrap'] },
                { num: '02', icon: '🧩', title: 'Web Application Development', desc: 'Custom browser-based applications, portals, and management platforms for business needs.', tags: ['ReactJS', 'C#', '.NET', 'Firebase'] },
                { num: '03', icon: '📱', title: 'Mobile Application Development', desc: 'Mobile app projects are reviewed individually and scoped through a direct consultation; they are not available through the instant quote builder.', tags: ['Mobile', 'Custom Scope', 'Consultation'] },
                { num: '04', icon: '🖥️', title: 'Desktop & Local System Development', desc: 'Purpose-built desktop and locally deployed systems for records, operations, and everyday business processes.', tags: ['C#', '.NET', 'SQL Server', 'Local Deployment'] },
              ].map((s, i) => (
                <div className="service-row reveal-left" key={i} style={{ transitionDelay: `${i * 0.07}s` }}>
                  <div className="service-row-num">{s.num}</div>
                  <div className="service-row-main">
                    <h3>{s.title}</h3>
                    <p>{s.desc}</p>
                  </div>
                  <div className="service-row-tags">
                    {s.tags.map(t => <span key={t} className="tag">{t}</span>)}
                  </div>
                  <div className="service-row-icon">{s.icon}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* TECH STACK */}
        <div className="tech-section">
          <span className="section-tag reveal">{'// technologies'}</span>
          <h2 className="reveal" style={{ fontFamily: "'Manrope',sans-serif", fontSize: 'clamp(24px,2.5vw,36px)', fontWeight: 800, letterSpacing: '-0.03em' }}>
            Tools & Technologies <span style={{ color: '#d3d3d3' }}>We Use</span>
          </h2>
          <div className="tech-grid">
            {['C#', '.NET', 'ReactJS', 'JavaScript', 'HTML', 'CSS', 'Firebase', 'SQL Server Management Studio', 'Bootstrap', 'GitHub'].map((t, i) => (
              <div className="tech-card reveal" key={t} style={{ transitionDelay: `${(i % 5) * 0.08}s` }}>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* PROCESS */}
        <div className="process-section">
          <div className="process-inner">
            <span className="section-tag reveal">{'// our process'}</span>
            <h2 className="reveal" style={{ fontFamily: "'Manrope',sans-serif", fontSize: 'clamp(24px,2.5vw,36px)', fontWeight: 800, letterSpacing: '-0.03em' }}>
              How We <span style={{ color: '#d3d3d3' }}>Deliver</span>
            </h2>
            <div className="process-grid">
              {[
                { step: 'Step 01', title: 'Requirement Analysis', desc: 'We carefully gather and understand your business needs, goals, and objectives before anything else.' },
                { step: 'Step 02', title: 'System Design', desc: 'We design the architecture, database structure, and user interface before development begins.' },
                { step: 'Step 03', title: 'Development', desc: 'We implement the system using industry-standard programming practices and modern frameworks.' },
                { step: 'Step 04', title: 'Testing & QA', desc: 'We perform thorough testing to ensure stability, security, and performance across all devices.' },
                { step: 'Step 05', title: 'Deployment', desc: 'We prepare and carry out deployment based on the agreed hosting or local environment and rollout requirements.' },
                { step: 'Step 06', title: 'Maintenance & Support', desc: 'Post-launch support and maintenance can be included or scoped separately in the project agreement.' },
              ].map((p, i) => (
                <div className={`process-card reveal reveal-d${(i % 3) + 1}`} key={i}>
                  <div className="process-step">{p.step}</div>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="cta-wrap">
          <div className="cta-glow" />
          <h2 className="reveal">Need a Custom<br /><span style={{ color: '#d3d3d3' }}>Solution?</span></h2>
          <p className="reveal reveal-d1">Tell us about your project and we'll put together the perfect plan for you.</p>
          <Link to="/contact" className="btn-main reveal reveal-d2">Start Your Project →</Link>
        </div>

        {/* FOOTER */}
        <footer style={{ background: '#080808', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="footer">
            <div className="footer-brand">MDS Software Development Services</div>
            <div className="footer-right">
              📧 <a href="mailto:mdstechservices.info@gmail.com">mdstechservices.info@gmail.com</a> · © {new Date().getFullYear()} All rights reserved.
            </div>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
}

export default Services;