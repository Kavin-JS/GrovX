import { runGrover, optimalIterations } from '../quantum/grover.js';

export const n = 10, N = 1 << n;
export const TARGET = 31 * 32 + 19; // front row, so the flipped pillar is not hidden behind others
export const KO = optimalIterations(N, 1);

let hist;
export const history = () => (hist ??= runGrover({ n, targets: [TARGET], maxIterations: KO }).history);

// chapter boundaries in scroll progress
export const MARKS = [0, 0.09, 0.2, 0.32, 0.45, 0.58, 0.83, 1];
export const clamp = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const phase = (p, a, b) => smooth((p - a) / (b - a));

// Fractional Grover iteration shown at progress p (1..KO during the "repeat" chapter).
export const iterationAt = (p) => 1 + clamp((p - MARKS[5]) / (MARKS[6] - 0.04 - MARKS[5])) * (KO - 1);

// Writes the N amplitudes shown at progress p (before the superposition rise, which the scene staggers).
export function amplitudesAt(p, out) {
  const h = history(), u = h[0].amps;
  if (p >= MARKS[5]) {
    const k = iterationAt(p), i = Math.floor(k), f = smooth(k - i), a = h[i].amps, b = h[Math.min(KO, i + 1)].amps;
    for (let j = 0; j < N; j++) out[j] = a[j] + (b[j] - a[j]) * f;
    return out;
  }
  const flip = phase(p, 0.355, 0.41), reflect = phase(p, 0.485, 0.555);
  out.set(u);
  out[TARGET] = u[TARGET] * (1 - 2 * flip);
  // straight line from a to 2·mean − a is exactly the reflection about the mean
  if (reflect > 0) for (let j = 0; j < N; j++) out[j] += (h[1].amps[j] - out[j]) * reflect;
  return out;
}
