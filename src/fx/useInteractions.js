import { useEffect } from 'react';
import { finePointer, reducedMotion } from './motion.js';

const MAGNET = '.btn, .nav a, .brand';
const SURFACE = '.card, .demo, .controls, .toc a';
const REVEAL = '.block > h2, .block > p, .abstract, .demo, .card, .toc li, .callout, .formula, .steps > li, ul.tight, ol.tight, main .scroll';

/** Magnetic buttons plus spotlight and 3D tilt on cards, delegated so late content works too. */
export function usePointerEffects() {
  useEffect(() => {
    if (!finePointer() || reducedMotion()) return undefined;
    let magnet = null, surface = null;
    const drop = () => { if (magnet) magnet.style.translate = ''; magnet = null; };
    const flat = () => {
      surface?.style.removeProperty('--rx');
      surface?.style.removeProperty('--ry');
      surface = null;
    };
    const move = (e) => {
      const m = e.target.closest?.(MAGNET) ?? null;
      if (m !== magnet) drop();
      if (m && !m.disabled) {
        magnet = m;
        // measure without the current offset so the element does not chase itself
        const [ox, oy] = [0, 1].map((i) => parseFloat(m.style.translate.split(' ')[i]) || 0);
        const b = m.getBoundingClientRect();
        const dx = e.clientX - (b.left - ox + b.width / 2), dy = e.clientY - (b.top - oy + b.height / 2);
        m.style.translate = `${dx * 0.28}px ${dy * 0.4}px`;
      }
      const s = e.target.closest?.(SURFACE) ?? null;
      if (s !== surface) flat();
      if (!s) return;
      surface = s;
      const b = s.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
      s.style.setProperty('--mx', `${px * 100}%`);
      s.style.setProperty('--my', `${py * 100}%`);
      // never tilt under a form control or while dragging: it would move the target
      if (e.buttons || e.target.closest('input, select')) return;
      const max = Math.min(7, 2600 / Math.max(b.width, b.height));
      s.style.setProperty('--rx', `${(0.5 - py) * max}deg`);
      s.style.setProperty('--ry', `${(px - 0.5) * max}deg`);
    };
    const out = () => { drop(); flat(); };
    document.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', out);
    return () => {
      out();
      document.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', out);
    };
  }, []);
}

/**
 * Scroll reveals, progress bar and hero parallax.
 * Content is only hidden after this code has run, and visibility is decided from plain layout
 * measurements (no IntersectionObserver), with a timer as a second chance for late content.
 */
export function useScrollEffects(barRef) {
  useEffect(() => {
    const still = reducedMotion();
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement, sy = window.scrollY, vh = window.innerHeight;
      const range = doc.scrollHeight - vh;
      if (barRef.current) barRef.current.style.transform = `scaleX(${range > 0 ? Math.min(1, sy / range) : 0})`;
      if (still) return;
      document.querySelector('main > .page-head')?.style.setProperty('--sy', Math.min(sy, 700));
      for (const el of document.querySelectorAll('[data-rv="0"]')) {
        if (el.getBoundingClientRect().top < vh * 0.94 || sy >= range - 4) el.dataset.rv = '1';
      }
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    const mark = () => {
      if (!still) {
        for (const el of document.querySelectorAll(REVEAL)) {
          if (el.dataset.rv || el.parentElement.closest('[data-rv]')) continue;
          el.style.setProperty('--d', `${Math.min([...el.parentElement.children].indexOf(el), 4) * 70}ms`);
          el.dataset.rv = '0';
        }
      }
      queue();
    };
    mark();
    const mo = window.MutationObserver ? new MutationObserver(mark) : null;
    mo?.observe(document.body, { childList: true, subtree: true });
    const timer = setInterval(update, 600);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      mo?.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      document.querySelectorAll('[data-rv="0"]').forEach((el) => { el.dataset.rv = '1'; });
    };
  }, [barRef]);
}
