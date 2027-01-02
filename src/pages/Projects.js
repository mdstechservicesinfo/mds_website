import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import LiveProjectImageCarousel from '../components/LiveProjectImageCarousel';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import PageTransition from '../components/PageTransition';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';

function Projects() {
  const [caseStudies, setCaseStudies] = useState([]);
  const [caseStudiesLoading, setCaseStudiesLoading] = useState(true);
  const [caseStudiesError, setCaseStudiesError] = useState('');
  const [liveProjects, setLiveProjects] = useState([]);
  const [liveProjectsError, setLiveProjectsError] = useState('');

  useEffect(() => {
    const publishedQuery = query(collection(db, 'case_studies'), where('published', '==', true));
    const unsubscribe = onSnapshot(publishedQuery, (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      rows.sort((a, b) => {
        if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
        return Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || String(a.title || '').localeCompare(String(b.title || ''));
      });
      setCaseStudies(rows);
      setCaseStudiesLoading(false);
      setCaseStudiesError('');
    }, (error) => {
      console.error('Public portfolio case studies listener error', error);
      setCaseStudiesError('Detailed case studies are temporarily unavailable. Please contact MDS for project information.');
      setCaseStudiesLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const publishedLiveProjectsQuery = query(collection(db, 'live_projects'), where('published', '==', true));
    const unsubscribe = onSnapshot(publishedLiveProjectsQuery, (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      rows.sort((a, b) => {
        if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
        return Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || String(a.title || '').localeCompare(String(b.title || ''));
      });
      setLiveProjects(rows);
      setLiveProjectsError('');
    }, (error) => {
      console.error('Public live projects listener error', error);
      setLiveProjectsError('Managed live project listings are temporarily unavailable.');
      setLiveProjects([]);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('visible');
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [liveProjects, caseStudies]);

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
          }

          .projects * { box-sizing: border-box; margin: 0; padding: 0; }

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
          @keyframes shimmer {
            0% { background-position: -200% center; }
            100% { background-position: 200% center; }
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

          /* PROJECTS GRID */
          .projects-section {
            padding: 80px 40px;
            background: var(--bg2);
            border-top: 1px solid var(--border);
            border-bottom: 1px solid var(--border);
          }
          .projects-inner { max-width: 1280px; margin: 0 auto; }
          .projects-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 20px;
            margin-top: 48px;
          }
          .project-card {
            padding: 36px;
            background: rgba(255,255,255,0.02);
            border: 1px solid var(--border);
            border-radius: 20px;
            transition: all 0.35s cubic-bezier(0.4,0,0.2,1);
            display: flex;
            flex-direction: column;
            gap: 16px;
            position: relative;
            overflow: hidden;
          }
          .project-card::before {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(210,210,210,0.6), rgba(132,132,132,0.5), transparent);
            opacity: 0;
            transition: opacity 0.4s;
          }
          .project-card:hover::before { opacity: 1; }
          .project-card:hover {
            border-color: rgba(210,210,210,0.3);
            background: rgba(210,210,210,0.05);
            transform: translateY(-6px);
            box-shadow: 0 24px 48px rgba(0,0,0,0.3), 0 0 0 1px rgba(210,210,210,0.1);
          }
          .project-card.featured {
            grid-column: span 2;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            align-items: start;
          }
          .project-type {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 12px;
            background: rgba(210,210,210,0.1);
            border: 1px solid rgba(210,210,210,0.2);
            border-radius: 100px;
            font-family: 'DM Mono', monospace;
            font-size: 11px;
            color: #d3d3d3;
            letter-spacing: 0.08em;
            width: fit-content;
          }
          .project-card h3 {
            font-family: 'Manrope', sans-serif;
            font-size: 22px;
            font-weight: 800;
            color: #fff;
            letter-spacing: -0.03em;
            line-height: 1.2;
          }
          .project-card p {
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            color: var(--muted);
            line-height: 1.7;
            font-weight: 400;
          }
          .project-features { display: flex; flex-direction: column; gap: 8px; }
          .project-features h4 {
            font-family: 'DM Mono', monospace;
            font-size: 11px;
            color: rgba(255,255,255,0.35);
            letter-spacing: 0.1em;
            text-transform: uppercase;
            margin-bottom: 4px;
          }
          .feature-item {
            display: flex;
            align-items: center;
            gap: 10px;
            font-family: 'Manrope', sans-serif;
            font-size: 13px;
            color: rgba(255,255,255,0.6);
            transition: color 0.2s;
          }
          .feature-item:hover { color: rgba(255,255,255,0.9); }
          .feature-dot {
            width: 6px; height: 6px;
            background: linear-gradient(135deg, #c9c9c9, #858585);
            border-radius: 50%;
            flex-shrink: 0;
            transition: transform 0.2s, box-shadow 0.2s;
          }
          .feature-item:hover .feature-dot { transform: scale(1.4); box-shadow: 0 0 6px rgba(210,210,210,0.5); }
          .project-link {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 10px 20px;
            background: rgba(210,210,210,0.15);
            border: 1px solid rgba(210,210,210,0.3);
            border-radius: 10px;
            font-family: 'Manrope', sans-serif;
            font-size: 13px;
            font-weight: 600;
            color: #d3d3d3;
            text-decoration: none;
            transition: all 0.3s ease;
            width: fit-content;
            margin-top: 8px;
            position: relative;
            overflow: hidden;
          }
          .project-link::before {
            content: '';
            position: absolute; inset: 0;
            background: linear-gradient(90deg, transparent, rgba(210,210,210,0.15), transparent);
            background-size: 200%;
            animation: shimmer 2.5s linear infinite;
            opacity: 0;
            transition: opacity 0.3s;
          }
          .project-link:hover::before { opacity: 1; }
          .project-link:hover {
            background: rgba(210,210,210,0.25);
            color: #fff;
            transform: translateX(4px);
            border-color: rgba(210,210,210,0.5);
          }
          .project-action-buttons { display:flex; align-items:center; flex-wrap:wrap; gap:10px; margin-top:8px; }
          .project-action-buttons .project-link { margin-top:0; }
          /* Live project screenshots must show the complete page, including its top navigation. */
          .live-project-media { display:flex; flex-direction:column; gap:12px; width:100%; margin-bottom:4px; min-width:0; }
          .live-project-cover-frame { width:100%; display:flex; align-items:flex-start; justify-content:center; overflow:visible; border:1px solid rgba(255,255,255,.12); border-radius:12px; background:#101010; }
          .live-project-cover { display:block; width:100%; height:auto; object-fit:contain; object-position:top center; background:#101010; border-radius:12px; }
          .live-project-gallery { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:10px; width:100%; align-items:start; }
          .live-project-gallery-item { display:flex; align-items:flex-start; justify-content:center; min-width:0; overflow:visible; border:1px solid rgba(255,255,255,.1); border-radius:9px; background:#101010; }
          .live-project-gallery-item img { display:block; width:100%; height:auto; object-fit:contain; object-position:top center; border-radius:9px; }
          .live-project-tech { display:flex; flex-wrap:wrap; gap:6px; margin-top:2px; }
          .live-project-tech span { padding:4px 8px; border:1px solid rgba(255,255,255,.1); border-radius:5px; color:rgba(255,255,255,.6); font:11px 'DM Mono',monospace; }
          .project-link.case-study-link { background:transparent; border-color:rgba(255,255,255,.2); color:#f0f0f0; }
          .project-link.case-study-link:hover { background:rgba(255,255,255,.1); border-color:rgba(255,255,255,.42); }

          /* EXPERIENCE */
          .exp-section { padding: 100px 40px; max-width: 1280px; margin: 0 auto; }
          .exp-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            margin-top: 48px;
          }
          .exp-card {
            padding: 28px;
            background: rgba(255,255,255,0.02);
            border: 1px solid var(--border);
            border-radius: 16px;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
          }
          .exp-card::after {
            content: '';
            position: absolute;
            bottom: 0; left: 0; right: 0;
            height: 2px;
            background: linear-gradient(90deg, #c9c9c9, #858585);
            transform: scaleX(0);
            transform-origin: left;
            transition: transform 0.4s ease;
          }
          .exp-card:hover::after { transform: scaleX(1); }
          .exp-card:hover {
            border-color: rgba(210,210,210,0.25);
            background: rgba(210,210,210,0.04);
            transform: translateY(-4px);
            box-shadow: 0 16px 32px rgba(0,0,0,0.2);
          }
          .exp-icon { font-size: 24px; margin-bottom: 14px; display: block; transition: transform 0.3s; }
          .exp-card:hover .exp-icon { transform: scale(1.15) rotate(-5deg); }
          .exp-card h3 {
            font-family: 'Manrope', sans-serif;
            font-size: 16px; font-weight: 700; color: #fff;
            letter-spacing: -0.02em; margin-bottom: 8px;
          }
          .exp-card p {
            font-family: 'Manrope', sans-serif;
            font-size: 13px; color: var(--muted); line-height: 1.6; font-weight: 400;
          }

          /* CTA */
          .cta-wrap {
            padding: 100px 40px;
            background: var(--bg2);
            border-top: 1px solid var(--border);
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

          .case-studies-public-section { padding: 0 40px 82px; background: var(--bg2); }
          .case-studies-public-inner { max-width: 1280px; margin: 0 auto; }
          .case-studies-public-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 18px; margin-top: 28px; }
          .case-study-public-card { min-width: 0; overflow: hidden; border: 1px solid rgba(255,255,255,.10); border-radius: 12px; background: rgba(255,255,255,.025); transition: transform .25s ease,border-color .25s ease,background .25s ease; }
          .case-study-public-card:hover { transform: translateY(-4px); border-color: rgba(220,220,220,.32); background: rgba(255,255,255,.045); }
          .case-study-public-cover { display: block; width: 100%; aspect-ratio: 16/8.5; object-fit: cover; background: linear-gradient(135deg,#252525,#101010); }
          .case-study-public-placeholder { display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 16/8.5; background: radial-gradient(circle at 70% 20%,rgba(220,220,220,.13),transparent 42%),linear-gradient(135deg,#252525,#101010); color:#bbb; font:700 38px 'Manrope',sans-serif; letter-spacing:-.06em; }
          .case-study-public-body { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 24px; }
          .case-study-public-meta { display: flex; flex-wrap: wrap; gap: 7px; }
          .case-study-public-meta span { padding: 5px 8px; border: 1px solid rgba(255,255,255,.12); border-radius: 3px; color: #aaa; font: 10px 'DM Mono',monospace; letter-spacing: .04em; text-transform: uppercase; }
          .case-study-public-body h3 { color:#f2f2f2; font:800 22px/1.25 'Manrope',sans-serif; letter-spacing:-.03em; }
          .case-study-public-body p { color:#aaa; font:14px/1.75 'Manrope',sans-serif; }
          .case-study-public-tech { display:flex; flex-wrap:wrap; gap:6px; }
          .case-study-public-tech span { padding:5px 8px; border-radius:3px; background:rgba(255,255,255,.06); color:#bcbcbc; font:11px 'Manrope',sans-serif; }
          .case-study-public-link { display:inline-flex; align-items:center; gap:8px; margin-top:3px; color:#e1e1e1; font:700 13px 'Manrope',sans-serif; text-decoration:none; }
          .case-study-public-link:hover { color:#fff; }
          .case-study-public-state { margin-top:24px; padding:22px; border:1px solid rgba(255,255,255,.1); border-radius:8px; color:#aaa; font:13px/1.7 'Manrope',sans-serif; }

          @media (max-width: 1024px) {
            .exp-grid { grid-template-columns: repeat(2, 1fr); }
          }
          @media (max-width: 768px) {
            .live-project-gallery { grid-template-columns:1fr; }
            .page-hero { padding: 120px 20px 60px; }
            .projects-section, .cta-wrap { padding: 60px 20px; }
            .exp-section { padding: 60px 20px; }
            .projects-grid, .case-studies-public-grid { grid-template-columns: 1fr; }
            .case-studies-public-section { padding: 0 20px 60px; }
            .project-card.featured { grid-column: span 1; grid-template-columns: 1fr; gap: 20px; }
            .exp-grid { grid-template-columns: 1fr; }
            .footer { padding: 24px 20px; justify-content: center; text-align: center; }
            .project-card { padding: 24px 20px; }
          }
          @media (max-width: 480px) {
            .page-hero { padding: 110px 16px 50px; }
            .projects-section { padding: 50px 16px; }
            .case-studies-public-section { padding: 0 16px 50px; }
            .exp-section { padding: 50px 16px; }
            .cta-wrap { padding: 50px 16px; }
            .project-card { padding: 20px 16px; }
            .project-card h3 { font-size: 18px; }
          }

          /* Refined Live Project cards */
          .projects-grid {
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
            gap: 26px;
            align-items: stretch;
          }
          .project-card.live-project-card,
          .project-card.live-project-card.featured {
            display: flex;
            flex-direction: column;
            grid-column: auto;
            gap: 0;
            min-width: 0;
            padding: 0;
            border: 1px solid rgba(255,255,255,.11);
            border-radius: 20px;
            background: linear-gradient(155deg, rgba(37,37,37,.98), rgba(17,17,17,.99) 68%);
            box-shadow: 0 12px 34px rgba(0,0,0,.22);
            isolation: isolate;
          }
          .project-card.live-project-card::before {
            height: 2px;
            background: linear-gradient(90deg, transparent, #f1f1f1 35%, #9b9b9b 70%, transparent);
            opacity: .45;
          }
          .project-card.live-project-card:hover {
            transform: translateY(-7px);
            border-color: rgba(230,230,230,.32);
            background: linear-gradient(155deg, rgba(43,43,43,.99), rgba(20,20,20,.99) 68%);
            box-shadow: 0 24px 54px rgba(0,0,0,.38), 0 0 0 1px rgba(230,230,230,.06);
          }
          .live-project-card-media {
            position: relative;
            width: 100%;
            padding: 12px 12px 0;
            background: linear-gradient(180deg, rgba(255,255,255,.035), transparent);
          }
          .live-project-card-media .live-project-carousel { gap: 9px; }
          .live-project-card-media .live-project-carousel-stage {
            min-height: 205px;
            max-height: 250px;
            aspect-ratio: 16 / 9;
            border: 1px solid rgba(255,255,255,.1);
            border-radius: 13px;
            background: radial-gradient(ellipse at 50% 15%, #292929, #090909 74%);
            box-shadow: inset 0 1px 0 rgba(255,255,255,.04);
          }
          .live-project-card-media .live-project-carousel-image-trigger {
            min-height: 205px;
            max-height: 250px;
            background: transparent;
          }
          .live-project-card-media .live-project-carousel-image-trigger img {
            max-height: 250px;
            object-fit: contain;
            object-position: center;
          }
          .live-project-card-media .live-project-carousel-footer { gap: 7px; }
          .live-project-card-media .live-project-carousel-thumbnails button {
            flex-basis: 66px;
            width: 66px;
            height: 44px;
            border-radius: 6px;
            background: #080808;
          }
          .live-project-card-placeholder {
            min-height: 205px;
            max-height: 250px;
            aspect-ratio: 16 / 9;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 9px;
            border: 1px solid rgba(255,255,255,.1);
            border-radius: 13px;
            background: radial-gradient(ellipse at 50% 20%, rgba(230,230,230,.12), transparent 55%), linear-gradient(145deg,#242424,#090909);
            color: rgba(255,255,255,.72);
          }
          .live-project-placeholder-mark {
            font: 800 40px/1 'Manrope',sans-serif;
            letter-spacing: -.09em;
            color: #f0f0f0;
          }
          .live-project-placeholder-caption {
            font: 10px/1.2 'DM Mono',monospace;
            letter-spacing: .18em;
            color: rgba(255,255,255,.42);
          }
          .live-project-card-content {
            display: flex;
            flex: 1;
            flex-direction: column;
            gap: 19px;
            min-width: 0;
            padding: 22px 24px 23px;
          }
          .live-project-card-meta {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
          }
          .live-project-card-meta .project-type {
            padding: 5px 10px;
            border-color: rgba(255,255,255,.17);
            background: rgba(255,255,255,.075);
            color: #e8e8e8;
            font-size: 10px;
            letter-spacing: .07em;
          }
          .live-project-kind,
          .live-project-featured-label {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            min-height: 25px;
            padding: 4px 9px;
            border: 1px solid rgba(255,255,255,.1);
            border-radius: 99px;
            color: rgba(255,255,255,.6);
            font: 10px/1.2 'DM Mono',monospace;
            letter-spacing: .04em;
            text-transform: uppercase;
          }
          .live-project-featured-label {
            margin-left: auto;
            border-color: rgba(232,232,232,.23);
            background: rgba(232,232,232,.09);
            color: #ededed;
          }
          .live-project-featured-label span { color: #fff; }
          .live-project-card-heading { display: flex; flex-direction: column; gap: 9px; }
          .project-card.live-project-card h3 {
            color: #fff;
            font: 800 clamp(21px, 2vw, 25px)/1.2 'Manrope',sans-serif;
            letter-spacing: -.045em;
          }
          .project-card.live-project-card .live-project-card-summary {
            display: -webkit-box;
            overflow: hidden;
            min-height: 4.9em;
            color: rgba(255,255,255,.65);
            font: 14px/1.65 'Manrope',sans-serif;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 3;
          }
          .live-project-card-section-label {
            margin-bottom: 9px;
            color: rgba(255,255,255,.38);
            font: 10px/1.2 'DM Mono',monospace;
            letter-spacing: .13em;
            text-transform: uppercase;
          }
          .live-project-highlight-list { display: flex; flex-wrap: wrap; gap: 7px; }
          .live-project-highlight {
            display: inline-flex;
            align-items: flex-start;
            gap: 6px;
            max-width: 100%;
            padding: 7px 9px;
            border: 1px solid rgba(255,255,255,.09);
            border-radius: 7px;
            background: rgba(255,255,255,.035);
            color: rgba(255,255,255,.73);
            font: 11px/1.35 'Manrope',sans-serif;
          }
          .live-project-highlight-check { color: #e6e6e6; font-weight: 800; }
          .live-project-highlight-more {
            display: inline-flex;
            align-items: center;
            padding: 7px 9px;
            color: rgba(255,255,255,.48);
            font: 11px/1.35 'DM Mono',monospace;
          }
          .live-project-card-technologies .live-project-tech { gap: 6px; }
          .live-project-card-technologies .live-project-tech span {
            padding: 5px 8px;
            border-color: rgba(255,255,255,.08);
            border-radius: 5px;
            background: rgba(0,0,0,.18);
            color: rgba(255,255,255,.52);
            font-size: 10px;
          }
          .live-project-card-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin-top: auto;
            padding-top: 17px;
            border-top: 1px solid rgba(255,255,255,.1);
          }
          .live-project-card-domain {
            min-width: 0;
            overflow: hidden;
            color: rgba(255,255,255,.4);
            font: 10px/1.4 'DM Mono',monospace;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .live-project-visit-link {
            display: inline-flex;
            flex: 0 0 auto;
            align-items: center;
            justify-content: center;
            gap: 12px;
            min-height: 42px;
            padding: 0 15px;
            border: 1px solid #e5e5e5;
            border-radius: 8px;
            background: #e5e5e5;
            color: #111;
            font: 700 12px/1 'Manrope',sans-serif;
            text-decoration: none;
            transition: background .2s ease, color .2s ease, transform .2s ease, border-color .2s ease;
          }
          .live-project-visit-link:hover {
            transform: translateY(-2px);
            border-color: #fff;
            background: #fff;
            color: #000;
          }
          .live-project-visit-arrow { font-size: 17px; line-height: 1; }
          @media (max-width: 768px) {
            .projects-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 18px; }
            .project-card.live-project-card, .project-card.live-project-card.featured { grid-column: auto; }
          }
          @media (max-width: 480px) {
            .projects-grid { grid-template-columns: minmax(0,1fr); }
            .live-project-card-content { padding: 19px 18px 20px; gap: 16px; }
            .live-project-card-media { padding: 9px 9px 0; }
            .live-project-card-footer { align-items: stretch; flex-direction: column; }
            .live-project-visit-link { width: 100%; }
            .live-project-card-media .live-project-carousel-stage,
            .live-project-card-media .live-project-carousel-image-trigger { min-height: 180px; max-height: 220px; }
          }
        `}</style>

        <Navbar />

        <Helmet>
          <title>Projects | MDS Software Development Services</title>
          <meta name="description" content="View MDS Software Development Services deployed projects including web apps, business systems, and e-commerce platforms built for real clients." />
          <meta property="og:type" content="website" />
          <meta property="og:url" content="https://mdstechservices-ph.online/projects" />
          <meta property="og:title" content="Projects | MDS Software Development Services" />
          <meta property="og:description" content="View MDS Software Development Services deployed projects including web apps, business systems, and e-commerce platforms built for real clients." />
          <meta property="og:image" content="https://mdstechservices-ph.online/logo.png" />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content="Projects | MDS Software Development Services" />
          <meta name="twitter:description" content="View MDS Software Development Services deployed projects including web apps, business systems, and e-commerce platforms built for real clients." />
          <meta name="twitter:image" content="https://mdstechservices-ph.online/logo.png" />
          <link rel="canonical" href="https://mdstechservices-ph.online/projects" />
        </Helmet>

        <main id="main-content" tabIndex="-1">

        {/* PAGE HERO */}
        <section className="page-hero">
          <div className="page-hero-glow" />
          <div className="hero-eyebrow">
            <span className="eyebrow-dot" />
            Real Clients · Real Results
          </div>
          <h1 className="page-title">
            Work We're<br />
            <span>Proud Of</span>
          </h1>
          <p className="page-desc">
            Real projects, real clients, real results. Here's a look at what we've built and deployed for businesses and personal development.
          </p>
        </section>

        {/* DETAILED CASE STUDIES — published content is maintained in the admin dashboard */}
        {caseStudiesLoading || caseStudiesError || caseStudies.length > 0 ? (
          <section className="case-studies-public-section">
            <div className="case-studies-public-inner">
              <span className="section-tag">{'// detailed case studies'}</span>
              <h2 style={{ fontFamily: "'Manrope',sans-serif", fontSize: 'clamp(24px,2.5vw,36px)', fontWeight: 800, letterSpacing: '-0.03em' }}>
                Projects in <span style={{ color: '#d3d3d3' }}>Focus</span>
              </h2>
              {caseStudiesLoading ? (
                <div className="case-study-public-state">Loading published case studies…</div>
              ) : caseStudiesError ? (
                <div className="case-study-public-state">{caseStudiesError}</div>
              ) : (
                <div className="case-studies-public-grid">
                  {caseStudies.map((item) => (
                    <article className="case-study-public-card" key={item.id}>
                      {item.coverImageUrl ? (
                        <img className="case-study-public-cover" src={item.coverImageUrl} alt={`${item.title} project preview`} loading="lazy" />
                      ) : (
                        <div className="case-study-public-placeholder" aria-hidden="true">MDS</div>
                      )}
                      <div className="case-study-public-body">
                        <div className="case-study-public-meta">
                          <span>{item.projectType || 'Project'}</span>
                          {item.industry && <span>{item.industry}</span>}
                          {item.featured && <span>Featured</span>}
                        </div>
                        <h3>{item.title}</h3>
                        <p>{item.summary}</p>
                        {Array.isArray(item.technologies) && item.technologies.length > 0 && (
                          <div className="case-study-public-tech">{item.technologies.slice(0, 5).map((technology, index) => <span key={`${technology}-${index}`}>{technology}</span>)}</div>
                        )}
                        <Link className="case-study-public-link" to={`/projects/${item.slug}`}>Read case study <span>→</span></Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : null}

        {/* PROJECTS */}
        <div className="projects-section">
          <div className="projects-inner">
            <span className="section-tag reveal">{'// deployed projects'}</span>
            <h2 className="reveal" style={{ fontFamily: "'Manrope',sans-serif", fontSize: 'clamp(24px,2.5vw,36px)', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Live & <span style={{ color: '#d3d3d3' }}>Deployed</span>
            </h2>
            <div className="projects-grid">
              {liveProjects.map((project) => {
                const features = Array.isArray(project.features) ? project.features : [];
                const technologies = Array.isArray(project.technologies) ? project.technologies : [];
                const hasProjectImages = Boolean(project.coverImageUrl || (Array.isArray(project.galleryImageUrls) && project.galleryImageUrls.some(Boolean)));
                const liveSiteLabel = String(project.liveUrl || '').replace(/^https?:\/\//i, '').replace(/\/$/, '');

                return (
                  <article className={`project-card live-project-card reveal ${project.featured ? 'is-featured' : ''}`} key={project.id}>
                    <div className="live-project-card-media">
                      {hasProjectImages ? (
                        <LiveProjectImageCarousel
                          title={project.title}
                          coverImageUrl={project.coverImageUrl}
                          galleryImageUrls={project.galleryImageUrls}
                        />
                      ) : (
                        <div className="live-project-card-placeholder" aria-label={`${project.title} image preview unavailable`}>
                          <span className="live-project-placeholder-mark">MDS</span>
                          <span className="live-project-placeholder-caption">PROJECT PREVIEW</span>
                        </div>
                      )}
                    </div>

                    <div className="live-project-card-content">
                      <div className="live-project-card-meta">
                        <span className="project-type">{project.projectType || 'Project'}</span>
                        <span className="live-project-kind">{project.projectKind || 'MDS Project'}</span>
                        {project.featured && <span className="live-project-featured-label"><span aria-hidden="true">✦</span> Featured</span>}
                      </div>

                      <div className="live-project-card-heading">
                        <h3>{project.title}</h3>
                        <p className="live-project-card-summary">{project.summary || 'Explore this project delivered by MDS Software Development Services.'}</p>
                      </div>

                      {features.length > 0 && (
                        <div className="live-project-card-highlights">
                          <div className="live-project-card-section-label">Project highlights</div>
                          <div className="live-project-highlight-list">
                            {features.slice(0, 4).map((feature, index) => (
                              <span className="live-project-highlight" key={`${feature}-${index}`}>
                                <span className="live-project-highlight-check" aria-hidden="true">✓</span>{feature}
                              </span>
                            ))}
                            {features.length > 4 && <span className="live-project-highlight-more">+{features.length - 4} more</span>}
                          </div>
                        </div>
                      )}

                      {technologies.length > 0 && (
                        <div className="live-project-card-technologies">
                          <div className="live-project-card-section-label">Built with</div>
                          <div className="live-project-tech">{technologies.slice(0, 5).map((technology, index) => <span key={`${technology}-${index}`}>{technology}</span>)}{technologies.length > 5 && <span>+{technologies.length - 5}</span>}</div>
                        </div>
                      )}

                      <div className="live-project-card-footer">
                        <div className="live-project-card-domain" title={liveSiteLabel}>{liveSiteLabel || 'MDS project'}</div>
                        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="live-project-visit-link" aria-label={`Visit ${project.title} live website`}>
                          <span>Visit live site</span><span className="live-project-visit-arrow" aria-hidden="true">↗</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}

              {!liveProjectsError && liveProjects.length === 0 && (
                <div className="case-study-public-state" role="status">
                  No live projects have been published yet. Please check back soon.
                </div>
              )}
            </div>
            {liveProjectsError && <p className="case-study-public-state" role="alert">{liveProjectsError} Unpublished project listings are not displayed.</p>}
          </div>
        </div>

        {/* EXPERIENCE HIGHLIGHTS */}
        <div className="exp-section">
          <span className="section-tag reveal">{'// expertise'}</span>
          <h2 className="reveal" style={{ fontFamily: "'Manrope',sans-serif", fontSize: 'clamp(24px,2.5vw,36px)', fontWeight: 800, letterSpacing: '-0.03em' }}>
            What We've <span style={{ color: '#d3d3d3' }}>Mastered</span>
          </h2>
          <div className="exp-grid">
            {[
              { icon: '🌐', title: 'Web App Development', desc: 'End-to-end web application development from design to deployment.' },
              { icon: '🏢', title: 'Business Systems', desc: 'Custom business management systems tailored to operational workflows.' },
              { icon: '🗄️', title: 'Database Management', desc: 'Structured, secure database design and management.' },
              { icon: '🎨', title: 'UI/UX Design', desc: 'User-centered interface design that is both beautiful and functional.' },
              { icon: '🚀', title: 'System Deployment', desc: 'Professional deployment and configuration for live production use.' },
              { icon: '🛠️', title: 'Maintenance & Support', desc: 'Ongoing system support and continuous improvements post-launch.' },
            ].map((e, i) => (
              <div className={`exp-card reveal reveal-d${(i % 3) + 1}`} key={i}>
                <span className="exp-icon">{e.icon}</span>
                <h3>{e.title}</h3>
                <p>{e.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="cta-wrap">
          <div className="cta-glow" />
          <h2 className="reveal">Want Us to Build<br /><span style={{ color: '#d3d3d3' }}>Your Project?</span></h2>
          <p className="reveal reveal-d1">Let's create something amazing together. Reach out and let's get started.</p>
          <Link to="/contact" className="btn-main reveal reveal-d2">Start Your Project →</Link>
        </div>

        {/* FOOTER */}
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

export default Projects;