import { describe, it, expect } from 'vitest';
import { amplitudesAt, history, KO, N, TARGET, MARKS } from '../src/film/timeline.js';

describe('film timeline shows real Grover amplitudes', () => {
  const a = new Float32Array(N);
  it('flips the target after the oracle', () => {
    amplitudesAt(0.43, a);
    expect(a[TARGET]).toBeCloseTo(-1 / 32);
    expect(a[0]).toBeCloseTo(1 / 32);
  });
  it('matches iteration 1 after diffusion and iteration 25 at the end', () => {
    expect(amplitudesAt(0.57, a)[TARGET]).toBeCloseTo(history()[1].amps[TARGET]);
    expect(KO).toBe(25);
    expect(amplitudesAt(MARKS[6], a)[TARGET] ** 2).toBeCloseTo(history()[KO].p);
  });
});
