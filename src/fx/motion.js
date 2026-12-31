export const media = (q) => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches;
export const reducedMotion = () => media('(prefers-reduced-motion: reduce)');
export const finePointer = () => media('(hover: hover) and (pointer: fine)');

/** Size a fixed full-window canvas for the device and return its 2d context (or null). */
export function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
