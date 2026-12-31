import { useEffect, useRef } from 'react';
import { fitCanvas, reducedMotion } from './motion.js';

/** Living background: two interfering ring sources (one follows the mouse), wave lines and a particle field. */
export default function Backdrop() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const still = reducedMotion();
    let ctx, W, H, raf = 0, last = 0;
    const mouse = { x: -1, y: -1 }, src = { x: 0, y: 0 };
    const dots = Array.from({ length: window.innerWidth < 700 ? 45 : 110 }, () => ({
      x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8,
    }));

    const draw = (ms) => {
      const t = still ? 0 : ms / 1000, sy = window.scrollY;
      const tx = mouse.x < 0 ? W * (0.72 + 0.12 * Math.sin(t * 0.3)) : mouse.x;
      const ty = mouse.y < 0 ? H * (0.35 + 0.15 * Math.cos(t * 0.23)) : mouse.y;
      src.x += (tx - src.x) * 0.05;
      src.y += (ty - src.y) * 0.05;
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      for (const [x, y, rgb] of [[src.x, src.y, '124,92,255'], [W * 0.12, H * 0.85 - (sy % H) * 0.15, '255,77,109']]) {
        for (let i = 0; i < 12; i++) {
          const r = ((i * 60 + t * 22 + sy * 0.25) % 720) + 4;
          ctx.strokeStyle = `rgba(${rgb},${0.22 * (1 - r / 724)})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 7);
          ctx.stroke();
        }
      }
      for (let l = 0; l < 4; l++) {
        const base = H * (0.55 + l * 0.11);
        ctx.strokeStyle = `rgba(${l % 2 ? '255,77,109' : '124,92,255'},${0.2 - l * 0.03})`;
        ctx.beginPath();
        for (let x = 0; x <= W + 12; x += 12) {
          const near = Math.exp(-(((x - src.x) / 160) ** 2)) * 30;
          const y = base + Math.sin(x * 0.011 + t * (0.8 + l * 0.2) + sy * 0.006 + l) * (22 + near);
          if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      for (const d of dots) {
        // depth: nearer dots move faster with scroll and drift away from the pointer
        let x = d.x * W + Math.sin(t * 0.2 + d.y * 9) * 20 * d.z;
        let y = (((d.y * H - sy * d.z * 0.35 - t * 6 * d.z) % H) + H) % H;
        const dx = x - src.x, dy = y - src.y, dist = Math.hypot(dx, dy) || 1;
        if (dist < 140) { const push = ((140 - dist) / 140) * 26 * d.z; x += (dx / dist) * push; y += (dy / dist) * push; }
        ctx.fillStyle = `rgba(214,205,255,${d.z * 0.55})`;
        ctx.beginPath();
        ctx.arc(x, y, d.z * 1.8, 0, 7);
        ctx.fill();
      }
    };

    const loop = (ms) => {
      raf = requestAnimationFrame(loop);
      if (ms - last < 30) return; // ~30 fps is plenty for a slow background
      last = ms;
      // the home page film covers the whole window: nothing to see, so do not draw
      if (document.querySelector('.film-live')?.getBoundingClientRect().bottom >= H) return;
      draw(ms);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (!still && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const resize = () => {
      ctx = fitCanvas(canvas);
      W = window.innerWidth;
      H = window.innerHeight;
      if (ctx) draw(last);
    };
    const move = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };

    resize();
    if (!ctx) return undefined;
    start();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', start);
    };
  }, []);
  return <canvas ref={ref} className="fx-backdrop" aria-hidden="true" />;
}
