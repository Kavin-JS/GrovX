import { it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Lab's only null-initialised state is `result`; inject a finished run whose classical
// search hit the second secret (28) before the first (60).
vi.mock('react', async (load) => {
  const react = await load();
  const history = [{ p: 1, amps: Float32Array.of(1) }];
  const result = {
    n: 6, N: 64, M: 2, targets: [60, 28], ko: 0, maxK: 0, scenario: 'record',
    classical: { index: 28, queries: 29, timeMs: 0 },
    grover: { history, timeMs: 0, gatesPerIteration: { H: 0, X: 0, MCZ: 0 } },
  };
  return { ...react, useState: (init) => react.useState(init === null ? result : init) };
});

it('classical card shows the item linear search actually found', async () => {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
  const { default: Lab } = await import('../src/pages/Lab.jsx');
  const html = renderToStaticMarkup(createElement(Lab));
  expect(html).toContain('<span>found</span><b class="">REC-00028</b>');
});
