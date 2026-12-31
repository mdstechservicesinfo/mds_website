import React, { useEffect } from 'react';
import Navbar from '../components/Navbar';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import PageTransition from '../components/PageTransition';

function About() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('visible');
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

    return () => {
      observer.disconnect();
    };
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

          .about * { box-sizing: border-box; margin: 0; padding: 0; }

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
          @keyframes scanLine {
            0% { top: -10%; opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 0.4; }
            100% { top: 110%; opacity: 0; }
          }
          @keyframes badgePop {
            0% { transform: scale(0.6); opacity: 0; }
            70% { transform: scale(1.1); }
            100% { transform: scale(1); opacity: 1; }
          }
          @keyframes nameFadeIn {
            from { opacity: 0; transform: translateX(-12px); }
            to { opacity: 1; transform: translateX(0); }
          }
          @keyframes glowPulse {
            0%,100% { box-shadow: 0 0 20px rgba(210,210,210,0.2), 0 0 0 1px rgba(210,210,210,0.15); }
            50% { box-shadow: 0 0 40px rgba(132,132,132,0.35), 0 0 0 1px rgba(132,132,132,0.3); }
          }
          @keyframes dotBlink {
            0%,100% { opacity: 1; box-shadow: 0 0 6px #eeeeee; }
            50% { opacity: 0.3; box-shadow: none; }
          }
          @keyframes modalBackdropIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes modalSlideUp {
            from { opacity: 0; transform: translateY(40px) scale(0.97); }
            to { opacity: 1; transform: translateY(0) scale(1); }
          }
          @keyframes tabFadeIn {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes skillPop {
            from { opacity: 0; transform: scale(0.85); }
            to { opacity: 1; transform: scale(1); }
          }
          @keyframes orbFloat {
            0%,100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(12px, -18px) scale(1.06); }
            66% { transform: translate(-8px, 10px) scale(0.97); }
          }
          @keyframes orbFloat2 {
            0%,100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(-14px, 12px) scale(1.04); }
            66% { transform: translate(10px, -8px) scale(0.98); }
          }
          @keyframes cardShimmer {
            0% { background-position: -200% center; }
            100% { background-position: 200% center; }
          }

          @keyframes avatarGlow {
            0%,100% { box-shadow: 0 0 0 3px rgba(210,210,210,0.35), 0 0 24px rgba(210,210,210,0.2); }
            50% { box-shadow: 0 0 0 3px rgba(132,132,132,0.45), 0 0 40px rgba(132,132,132,0.3); }
          }
          @keyframes tagSlideIn {
            from { opacity: 0; transform: translateX(-8px); }
            to { opacity: 1; transform: translateX(0); }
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

          .overview {
            padding: 80px 40px;
            background: var(--bg2);
            border-top: 1px solid var(--border);
            border-bottom: 1px solid var(--border);
          }
          .overview-inner {
            max-width: 800px;
            margin: 0 auto;
            text-align: center;
          }
          .overview-left h2 {
            font-family: 'Manrope', sans-serif;
            font-size: clamp(24px, 2.5vw, 36px);
            font-weight: 800;
            letter-spacing: -0.03em;
            line-height: 1.2;
            margin-bottom: 20px;
          }
          .overview-left p {
            font-family: 'Manrope', sans-serif;
            font-size: 15px;
            color: var(--muted);
            line-height: 1.8;
            margin-bottom: 16px;
            font-weight: 400;
          }
          .mv-section { padding: 100px 40px; max-width: 1280px; margin: 0 auto; }
          .mv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 56px; }
          .mv-card { padding: 40px; border-radius: 20px; border: 1px solid var(--border); position: relative; overflow: hidden; transition: all 0.3s ease; }
          .mv-card.mission { background: linear-gradient(135deg, rgba(210,210,210,0.08) 0%, rgba(132,132,132,0.04) 100%); border-color: rgba(210,210,210,0.2); }
          .mv-card.vision { background: linear-gradient(135deg, rgba(132,132,132,0.08) 0%, rgba(210,210,210,0.04) 100%); border-color: rgba(132,132,132,0.2); }
          .mv-card:hover { transform: translateY(-4px); box-shadow: 0 20px 40px rgba(0,0,0,0.3); }
          .mv-label { font-family: 'DM Mono', monospace; font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 16px; display: block; }
          .mv-card.mission .mv-label { color: #d3d3d3; }
          .mv-card.vision .mv-label { color: #eeeeee; }
          .mv-card h3 { font-family: 'Manrope', sans-serif; font-size: 22px; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 16px; color: #fff; }
          .mv-card p { font-family: 'Manrope', sans-serif; font-size: 15px; color: var(--muted); line-height: 1.8; font-weight: 400; }

          .values-section { padding: 100px 40px; background: var(--bg2); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
          .values-inner { max-width: 1280px; margin: 0 auto; }
          .values-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 56px; }
          .value-card { padding: 28px; background: rgba(255,255,255,0.02); border: 1px solid var(--border); border-radius: 16px; transition: all 0.3s ease; position: relative; overflow: hidden; }
          .value-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, rgba(210,210,210,0.5), rgba(132,132,132,0.5), transparent); opacity: 0; transition: opacity 0.4s; }
          .value-card:hover::before { opacity: 1; }
          .value-card:hover { border-color: rgba(210,210,210,0.3); background: rgba(210,210,210,0.05); transform: translateY(-4px); box-shadow: 0 16px 32px rgba(0,0,0,0.25); }
          .value-num { font-family: 'DM Mono', monospace; font-size: 11px; color: rgba(210,210,210,0.5); letter-spacing: 0.1em; margin-bottom: 12px; }
          .value-card h3 { font-family: 'Manrope', sans-serif; font-size: 17px; font-weight: 700; color: #fff; margin-bottom: 8px; letter-spacing: -0.02em; }
          .value-card p { font-family: 'Manrope', sans-serif; font-size: 13px; color: var(--muted); line-height: 1.7; font-weight: 400; }

          .obj-section { padding: 100px 40px; max-width: 1280px; margin: 0 auto; }
          .obj-list { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 56px; }
          .obj-item { display: flex; align-items: flex-start; gap: 16px; padding: 24px; background: rgba(255,255,255,0.02); border: 1px solid var(--border); border-radius: 14px; transition: all 0.3s ease; }
          .obj-item:hover { border-color: rgba(210,210,210,0.25); background: rgba(210,210,210,0.04); transform: translateX(4px); }
          .obj-dot { width: 8px; height: 8px; background: linear-gradient(135deg, #c9c9c9, #858585); border-radius: 50%; flex-shrink: 0; margin-top: 6px; transition: transform 0.2s, box-shadow 0.2s; }
          .obj-item:hover .obj-dot { transform: scale(1.4); box-shadow: 0 0 8px rgba(210,210,210,0.5); }
          .obj-item p { font-family: 'Manrope', sans-serif; font-size: 14px; color: rgba(255,255,255,0.65); line-height: 1.6; font-weight: 400; }

          .cta-wrap { padding: 100px 40px; text-align: center; position: relative; overflow: hidden; }
          .cta-glow { position: absolute; width: 600px; height: 400px; border-radius: 50%; background: radial-gradient(circle, rgba(210,210,210,0.1) 0%, transparent 70%); top: 50%; left: 50%; transform: translate(-50%, -50%); pointer-events: none; animation: glow1Pulse 6s ease-in-out infinite; }
          .cta-wrap h2 { font-family: 'Manrope', sans-serif; font-size: clamp(28px, 4vw, 48px); font-weight: 900; letter-spacing: -0.04em; line-height: 1.1; margin-bottom: 16px; position: relative; }
          .cta-wrap p { font-family: 'Manrope', sans-serif; font-size: 16px; color: var(--muted); max-width: 440px; margin: 0 auto 40px; line-height: 1.7; position: relative; font-weight: 400; }
          .btn-main { padding: 14px 32px; background: linear-gradient(135deg, #c9c9c9, #858585); border-radius: 12px; font-family: 'Manrope', sans-serif; font-weight: 700; font-size: 15px; color: #fff; text-decoration: none; box-shadow: 0 8px 32px rgba(210,210,210,0.35); transition: all 0.3s ease; display: inline-block; position: relative; overflow: hidden; }
          .btn-main:hover { transform: translateY(-3px); box-shadow: 0 12px 48px rgba(210,210,210,0.55); }

          .footer { padding: 32px 40px; border-top: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; max-width: 1280px; margin: 0 auto; }
          .footer-brand { font-family: 'Manrope', sans-serif; font-size: 14px; font-weight: 700; color: rgba(255,255,255,0.5); }
          .footer-right { font-family: 'Manrope', sans-serif; font-size: 13px; color: var(--muted); }
          .footer-right a { color: #d3d3d3; text-decoration: none; }

          /* RESPONSIVE */
          @media (max-width: 768px) {
            .page-hero { padding: 120px 20px 60px; }
            .overview { padding: 60px 20px; }
            .mv-section, .obj-section, .cta-wrap { padding: 60px 20px; }
            .mv-grid { grid-template-columns: 1fr; }
            .values-section { padding: 60px 20px; }
            .values-grid { grid-template-columns: 1fr 1fr; }
            .obj-list { grid-template-columns: 1fr; }
            .footer { padding: 24px 20px; justify-content: center; text-align: center; }
          }
          @media (max-width: 480px) {
            .values-grid { grid-template-columns: 1fr; }
            .page-hero { padding: 110px 16px 50px; }
            .mv-card { padding: 28px 20px; }
            .cta-wrap { padding: 50px 16px; }
          }
        `}</style>

        <Navbar />

        <Helmet>
          <title>About Us | MDS Software Development Services</title>
          <meta name="description" content="Learn about MDS Software Development Services — a Philippine-based startup founded by Arem Jay Mendoza, focused on websites, web applications, mobile applications, and desktop or locally deployed systems." />
          <meta property="og:type" content="website" />
          <meta property="og:url" content="https://mdstechservices-ph.online/about" />
          <meta property="og:title" content="About Us | MDS Software Development Services" />
          <meta property="og:description" content="Learn about MDS Software Development Services — a Philippine-based startup founded by Arem Jay Mendoza, focused on websites, web applications, mobile applications, and desktop or locally deployed systems." />
          <meta property="og:image" content="https://mdstechservices-ph.online/logo.png" />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content="About Us | MDS Software Development Services" />
          <meta name="twitter:description" content="Learn about MDS Software Development Services — a Philippine-based startup founded by Arem Jay Mendoza, focused on websites, web applications, mobile applications, and desktop or locally deployed systems." />
          <meta name="twitter:image" content="https://mdstechservices-ph.online/logo.png" />
          <link rel="canonical" href="https://mdstechservices-ph.online/about" />
        </Helmet>

        <section className="page-hero">
          <div className="page-hero-glow" />
          <span className="section-tag" style={{ animation: 'fadeUp 0.5s ease both' }}>{'// about us'}</span>
          <h1 className="page-title">
            Who We Are &<br />
            <span>What Drives Us</span>
          </h1>
          <p className="page-desc">
            MDS Software Development Services is a Philippine-based startup dedicated to building innovative, secure, and high-quality digital solutions for businesses and organizations.
          </p>
        </section>

        <div className="overview">
          <div className="overview-inner">
            <div className="overview-left reveal">
              <span className="section-tag">{'// company overview'}</span>
              <h2>Built to Help Businesses<br />Go Digital</h2>
              <p>Founded by Arem Jay Mendoza, MDS was established to help clients modernize their operations through reliable software systems, websites, and mobile applications.</p>
              <p>We serve startups, small-to-medium enterprises, and organizations that require customized software solutions tailored to their specific operational needs.</p>
              <p>We believe technology should empower businesses — not complicate them.</p>
            </div>
          </div>
        </div>

        <div className="mv-section">
          <span className="section-tag reveal">{'// mission & vision'}</span>
          <h2 className="reveal" style={{ fontFamily: "'Manrope', sans-serif", fontSize: 'clamp(28px, 3vw, 42px)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Our Purpose &<br /><span style={{ color: '#d3d3d3' }}>Our Direction</span>
          </h2>
          <div className="mv-grid">
            <div className="mv-card mission reveal reveal-d1">
              <span className="mv-label">{'// mission'}</span>
              <h3>Our Mission</h3>
              <p>To deliver high-quality, secure, and innovative software solutions that help businesses improve efficiency, productivity, and digital transformation.</p>
            </div>
            <div className="mv-card vision reveal reveal-d2">
              <span className="mv-label">{'// vision'}</span>
              <h3>Our Vision</h3>
              <p>To become a trusted and leading software development company in the Philippines and internationally, known for reliability, professionalism, and excellence in technology services.</p>
            </div>
          </div>
        </div>

        <div className="values-section">
          <div className="values-inner">
            <span className="section-tag reveal">{'// core values'}</span>
            <h2 className="reveal" style={{ fontFamily: "'Manrope', sans-serif", fontSize: 'clamp(28px, 3vw, 42px)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
              What We Stand For
            </h2>
            <div className="values-grid">
              {[
                { num: '01', title: 'Quality & Excellence', desc: 'We work toward dependable engineering and thoughtful design on every project.' },
                { num: '02', title: 'Integrity & Transparency', desc: 'Honest communication and clear documentation at every stage.' },
                { num: '03', title: 'Client Satisfaction', desc: 'Your success is our success. We go above and beyond for every client.' },
                { num: '04', title: 'Continuous Learning', desc: 'We continually improve our skills and apply technologies that fit each project’s requirements.' },
                { num: '05', title: 'Innovation', desc: 'We bring creative, forward-thinking solutions to every challenge.' },
                { num: '06', title: 'Long-Term Support', desc: 'We discuss post-launch support and maintenance as part of each project agreement.' },
              ].map((v, i) => (
                <div className={`value-card reveal reveal-d${(i % 3) + 1}`} key={i}>
                  <div className="value-num">{v.num}</div>
                  <h3>{v.title}</h3>
                  <p>{v.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="obj-section">
          <span className="section-tag reveal">{'// business objectives'}</span>
          <h2 className="reveal" style={{ fontFamily: "'Manrope', sans-serif", fontSize: 'clamp(28px, 3vw, 42px)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Where We&apos;re <span style={{ color: '#d3d3d3' }}>Headed</span>
          </h2>
          <div className="obj-list">
            {[
              'Deliver high-quality and cost-effective software solutions to clients.',
              'Continuously improve technical expertise and adopt modern technologies.',
              'Establish long-term partnerships through dependable service and support.',
              'Contribute to the digital transformation of organizations and businesses.',
              'Expand capabilities in website, web application, mobile application, and desktop or locally deployed system development.',
              'Build enterprise-level software solutions and partner with institutions.',
            ].map((obj, i) => (
              <div className={`obj-item reveal reveal-d${(i % 2) + 1}`} key={i}>
                <div className="obj-dot" />
                <p>{obj}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="cta-wrap">
          <div className="cta-glow" />
          <h2 className="reveal">Ready to Work<br /><span style={{ color: '#d3d3d3' }}>With Us?</span></h2>
          <p className="reveal reveal-d1">Let&apos;s build something great together. Reach out and let&apos;s talk about your project.</p>
          <Link to="/contact" className="btn-main reveal reveal-d2">Get In Touch →</Link>
        </div>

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

export default About;