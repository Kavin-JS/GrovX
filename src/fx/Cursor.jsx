import { useEffect, useRef } from 'react';
import { finePointer, fitCanvas, reducedMotion } from './motion.js';

const HOT = 'a, button, select, input, label, summary, [role="button"], .recharts-bar-rectangle';

/** Glowing cursor with a particle trail; grows over interactive things. Mouse-like pointers only. */
export default function Cursor() {
  const ref = useRef(null);
  useEffect(() => {
    if (!finePointer() || reducedMotion()) return undefined;
    const canvas = ref.current;
    let ctx = fitCanvas(canvas);
    if (!ctx) return undefined;
    let raf = 0, x = -100, y = -100, rx = -100, ry = -100, r = 14, hot = false, down = false, seen = false;
    let parts = [];

    const loop = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      const goal = down ? 10 : hot ? 30 : 14;
      r += (goal - r) * 0.2;
      if (seen) {
        ctx.globalCompositeOperation = 'lighter';
        parts = parts.filter((p) => (p.life -= 0.03) > 0);
        for (const p of parts) {
          p.x += p.vx;
          p.y += p.vy;
          ctx.fillStyle = `rgba(${p.c},${p.life * 0.8})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.life * 3, 0, 7);
          ctx.fill();
        }
        ctx.shadowBlur = 18;
        ctx.shadowColor = hot ? '#ff4d6d' : '#7c5cff';
        ctx.strokeStyle = hot ? '#ff4d6d' : '#a994ff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, 7);
        ctx.stroke();
        if (hot) { ctx.fillStyle = 'rgba(255,77,109,.12)'; ctx.fill(); }
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, 7);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'source-over';
      }
      // sleep once everything has settled
      raf = parts.length || Math.abs(x - rx) + Math.abs(y - ry) + Math.abs(goal - r) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(loop); };
    const move = (e) => {
      if (e.pointerType === 'touch') return;
      x = e.clientX;
      y = e.clientY;
      if (!seen) { seen = true; rx = x; ry = y; document.documentElement.classList.add('fx-cursor'); }
      hot = !!e.target.closest?.(HOT);
      if (parts.length < 90) {
        parts.push({ x, y, vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6 + 0.3, life: 1, c: Math.random() < 0.3 ? '255,77,109' : '124,92,255' });
      }
      wake();
    };
    const press = () => { down = true; wake(); };
    const release = () => { down = false; wake(); };
    const leave = () => { seen = false; parts = []; document.documentElement.classList.remove('fx-cursor'); wake(); };
    const resize = () => { ctx = fitCanvas(canvas); wake(); };

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', press);
    window.addEventListener('pointerup', release);
    window.addEventListener('resize', resize);
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('fx-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('resize', resize);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);
  return <canvas ref={ref} className="fx-cursor-layer" aria-hidden="true" />;
}
