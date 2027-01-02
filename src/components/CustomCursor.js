import { useEffect, useRef, useState } from 'react';

const CHARS = 'ｦｱｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789@#$%<>{}=+*'.split('');
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const FONT_SIZE = 13;

// ─────────────────────────────────────────────
//  MOBILE LAYER  — falling matrix rain, no cursor
// ─────────────────────────────────────────────
function MobileEffect() {
  const canvasRef = useRef(null);
  const columns   = useRef([]);
  const raf       = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext('2d');

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
      initColumns();
    };

    function initColumns() {
      const count = Math.ceil(window.innerWidth / 42);
      columns.current = Array.from({ length: count }, (_, i) => {
        const length = 7 + Math.floor(Math.random() * 7);
        return {
          x: i * 42 + Math.random() * 14,
          y: Math.random() * -window.innerHeight,
          speed: 0.4 + Math.random() * 0.5,
          chars: Array.from({ length }, () => rand(CHARS)),
          mutate: Array.from({ length }, () => Math.random() * 30 | 0),
          length,
          opacity: 0.04 + Math.random() * 0.06,
        };
      });
    }

    resize();
    window.addEventListener('resize', resize);

    let lastFrameTime = 0;
    const frameInterval = 1000 / 20;

    const tick = (timestamp) => {
      if (timestamp - lastFrameTime < frameInterval) {
        raf.current = requestAnimationFrame(tick);
        return;
      }
      lastFrameTime = timestamp;
      const W = canvas.width;
      const H = canvas.height;

      ctx.clearRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `${FONT_SIZE}px "DM Mono", monospace`;

      columns.current.forEach(col => {
        col.y += col.speed;
        if (col.y > H + col.length * FONT_SIZE) {
          col.y = -col.length * FONT_SIZE;
          col.speed = 0.4 + Math.random() * 0.5;
          col.chars = Array.from({ length: col.length }, () => rand(CHARS));
        }

        for (let ci = 0; ci < col.length; ci++) {
          if (col.mutate[ci] <= 0) {
            col.chars[ci] = rand(CHARS);
            col.mutate[ci] = Math.random() * 40 | 0;
          } else {
            col.mutate[ci] -= 1;
          }
        }

        for (let ci = 0; ci < col.length; ci++) {
          const cy = col.y + ci * FONT_SIZE;
          if (cy < -FONT_SIZE || cy > H) continue;

          const isHead = ci === col.length - 1;
          const fade   = ci / col.length;

          let alpha;
          if (isHead) {
            alpha = col.opacity * 5;
            ctx.fillStyle = `rgba(232,232,232,${Math.min(alpha, 0.35)})`;
          } else {
            alpha = fade * col.opacity * 3.5;
            ctx.fillStyle = `rgba(132,132,132,${Math.min(alpha, 0.22)})`;
          }

          ctx.fillText(col.chars[ci] || rand(CHARS), col.x, cy);
        }
      });

      raf.current = requestAnimationFrame(tick);
    };
    const startAnimation = () => {
      if (!document.hidden && raf.current === null) {
        lastFrameTime = 0;
        raf.current = requestAnimationFrame(tick);
      }
    };
    const stopAnimation = () => {
      if (raf.current !== null) {
        cancelAnimationFrame(raf.current);
        raf.current = null;
      }
    };
    const onVisibilityChange = () => (document.hidden ? stopAnimation() : startAnimation());
    document.addEventListener('visibilitychange', onVisibilityChange);
    startAnimation();

    return () => {
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopAnimation();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position:      'fixed',
        inset:         0,
        pointerEvents: 'none',
        zIndex:        1,
      }}
    />
  );
}

// ─────────────────────────────────────────────
//  DESKTOP EFFECTS  (mouse, normal system pointer)
// ─────────────────────────────────────────────
function DesktopCursor() {
  const ambientRef   = useRef(null);
  const trailRef     = useRef(null);

  const particles    = useRef([]);
  const columns      = useRef([]);

  const mouse        = useRef({ x: -300, y: -300 });
  const prevMouse    = useRef({ x: -300, y: -300 });
  const lastSpawnPos = useRef({ x: -999, y: -999 });
  const raf          = useRef(null);
  const idleTimer    = useRef(null);
  const idleAlpha    = useRef(0);
  const targetIdle   = useRef(0);

  useEffect(() => {
    const ambCanvas   = ambientRef.current;
    const trailCanvas = trailRef.current;
    const ambCtx      = ambCanvas.getContext('2d');
    const trailCtx    = trailCanvas.getContext('2d');

    const resize = () => {
      ambCanvas.width   = trailCanvas.width  = window.innerWidth;
      ambCanvas.height  = trailCanvas.height = window.innerHeight;
      initColumns();
    };

    function initColumns() {
      const count = Math.floor(window.innerWidth / 28);
      columns.current = Array.from({ length: count }, (_, i) => ({
        x:       i * 28 + Math.random() * 14,
        y:       Math.random() * -window.innerHeight,
        speed:   0.4 + Math.random() * 0.5,
        chars:   Array.from({ length: 20 }, () => rand(CHARS)),
        mutate:  Array.from({ length: 20 }, () => Math.random() * 30 | 0),
        length:  8 + Math.floor(Math.random() * 12),
        opacity: 0.04 + Math.random() * 0.06,
      }));
    }

    resize();
    window.addEventListener('resize', resize);

    function resetIdle() {
      targetIdle.current = 0;
      clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => { targetIdle.current = 1; }, 1500);
    }

    const SPAWN_INTERVAL = 14;

    const onMove = (e) => {
      prevMouse.current = { ...mouse.current };
      mouse.current     = { x: e.clientX, y: e.clientY };
      resetIdle();

      const lx   = lastSpawnPos.current.x;
      const ly   = lastSpawnPos.current.y;
      const dx   = mouse.current.x - lx;
      const dy   = mouse.current.y - ly;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist >= SPAWN_INTERVAL) {
        const steps = Math.floor(dist / SPAWN_INTERVAL);
        for (let s = 0; s < steps; s++) {
          const t = (s + 1) / steps;
          spawnChar(lx + dx * t, ly + dy * t);
        }
        lastSpawnPos.current = { x: mouse.current.x, y: mouse.current.y };
      }
    };

    const onDown  = () => spawnBurst();

    document.addEventListener('mousemove',  onMove);
    document.addEventListener('mousedown',  onDown);

    resetIdle();

    function spawnChar(x, y, burst = false) {
      const maxLife = burst ? 55 + Math.random() * 30 : 50 + Math.random() * 30;
      particles.current.push({
        x, y,
        char:        rand(CHARS),
        vy:          burst ? 0.5 + Math.random() * 1.0 : 0.25 + Math.random() * 0.45,
        vx:          (Math.random() - 0.5) * (burst ? 1.2 : 0.35),
        life:        maxLife,
        maxLife,
        size:        burst ? 11 + Math.random() * 6 : 10 + Math.random() * 5,
        mutateTimer: Math.floor(Math.random() * 14) + 6,
        mutateCount: 0,
      });
    }

    function spawnBurst() {
      for (let i = 0; i < 14; i++) spawnChar(mouse.current.x, mouse.current.y, true);
    }

    function trailColor(p) {
      const t = p.life / p.maxLife;
      if (t > 0.8)  return `rgba(220,245,255,${((t - 0.8) / 0.2) * 0.85})`;
      if (t > 0.45) return `rgba(132,132,132,${0.2 + ((t - 0.45) / 0.35) * 0.55})`;
      return `rgba(210,210,210,${(t / 0.45) * 0.4})`;
    }

    const tick = () => {
      const W = ambCanvas.width;
      const H = ambCanvas.height;

      idleAlpha.current += (targetIdle.current - idleAlpha.current) * 0.025;

      ambCtx.clearRect(0, 0, W, H);

      if (idleAlpha.current > 0.005) {
        columns.current.forEach(col => {
          col.y += col.speed;
          if (col.y > H + col.length * FONT_SIZE) {
            col.y     = -col.length * FONT_SIZE;
            col.speed = 0.4 + Math.random() * 0.5;
            col.chars = Array.from({ length: 20 }, () => rand(CHARS));
          }

          col.mutate = col.mutate.map((m, ci) => {
            if (m <= 0) {
              col.chars[ci] = rand(CHARS);
              return Math.random() * 40 | 0;
            }
            return m - 1;
          });

          for (let ci = 0; ci < col.length; ci++) {
            const cy = col.y + ci * FONT_SIZE;
            if (cy < -FONT_SIZE || cy > H) continue;

            const isHead = ci === col.length - 1;
            const fade   = ci / col.length;

            let alpha;
            if (isHead) {
              alpha = col.opacity * 5 * idleAlpha.current;
              ambCtx.fillStyle = `rgba(232,232,232,${Math.min(alpha, 0.35)})`;
            } else {
              alpha = fade * col.opacity * idleAlpha.current * 3.5;
              ambCtx.fillStyle = `rgba(132,132,132,${Math.min(alpha, 0.22)})`;
            }

            ambCtx.font         = `${FONT_SIZE}px "DM Mono", monospace`;
            ambCtx.textAlign    = 'center';
            ambCtx.textBaseline = 'top';
            ambCtx.fillText(col.chars[ci] || rand(CHARS), col.x, cy);
          }
        });
      }

      trailCtx.clearRect(0, 0, W, H);
      trailCtx.textAlign    = 'center';
      trailCtx.textBaseline = 'middle';

      particles.current.forEach(p => {
        p.vy  *= 1.011;
        p.x   += p.vx;
        p.y   += p.vy;
        p.life--;

        p.mutateCount++;
        if (p.mutateCount >= p.mutateTimer) {
          p.char        = rand(CHARS);
          p.mutateTimer = Math.floor(Math.random() * 14) + 5;
          p.mutateCount = 0;
        }

        trailCtx.save();
        trailCtx.shadowColor = `rgba(132,132,132,${(p.life / p.maxLife) * 0.5})`;
        trailCtx.shadowBlur  = 8;
        trailCtx.font        = `${p.size}px "DM Mono", monospace`;
        trailCtx.fillStyle   = trailColor(p);
        trailCtx.fillText(p.char, p.x, p.y);
        trailCtx.restore();
      });

      particles.current = particles.current.filter(p => p.life > 0);

      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);

    return () => {
      clearTimeout(idleTimer.current);
      window.removeEventListener('resize', resize);
      document.removeEventListener('mousemove',  onMove);
      document.removeEventListener('mousedown',  onDown);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  return (
    <>
      <style>{`
        .cc-ambient {
          position: fixed; inset: 0;
          pointer-events: none;
          z-index: 1;
        }
        .cc-trail {
          position: fixed; inset: 0;
          pointer-events: none;
          z-index: 2;
        }
      `}</style>

      <canvas ref={ambientRef} className="cc-ambient" />
      <canvas ref={trailRef}   className="cc-trail" />
    </>
  );
}

// ─────────────────────────────────────────────
//  ROOT EXPORT — SSR-safe device detection
// ─────────────────────────────────────────────
function CustomCursor() {
  const [device, setDevice] = useState(null);

  useEffect(() => {
    setDevice({
      isTouch: window.matchMedia('(pointer: coarse)').matches,
      reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }, []);

  if (device === null || device.reduceMotion) return null;
  return device.isTouch ? <MobileEffect /> : <DesktopCursor />;
}

export default CustomCursor;