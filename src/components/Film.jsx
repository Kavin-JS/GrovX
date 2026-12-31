import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { history, amplitudesAt, iterationAt, MARKS, N, KO, TARGET, phase } from '../film/timeline.js';
import '../film/film.css';

const pct = (x) => `${(x * 100).toFixed(x > 0.99 ? 2 : 1)}%`;

const chapters = () => [
  { title: 'The haystack', at: 0.15, text: 'Each pillar is one of 1,024 items and exactly one is the answer. A classical search checks them one at a time, about 512 checks on average.', stat: ['items', '1,024'] },
  { title: 'Superposition', at: 0.3, text: 'Hadamard gates put the register into every item at once. All 1,024 pillars rise to the same amplitude.', stat: ['amplitude each', '1/√1024 = 0.03125'] },
  { title: 'Oracle', at: 0.43, text: 'The oracle flips the sign of the target. It now hangs below the floor, although its probability has not changed yet.', stat: ['target amplitude', '−0.03125'] },
  { title: 'Diffusion', at: 0.57, text: 'Every amplitude is reflected about the mean, the pale plane. The flipped target lands far above it.', stat: ['probability of target', pct(history()[1].p)] },
  { title: 'Repeat', at: 0.8, text: `Oracle, then diffusion, ${KO} times. The tower is the real amplitude of the target.`, stat: ['probability of target', pct(history()[KO].p)], live: true },
  { title: 'Measure', at: 0.95, text: `Measuring collapses the state to a single item. After ${KO} iterations it is the target with probability ${pct(history()[KO].p)}.`, stat: ['queries used', String(KO)] },
];

const canRun = () => {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
};

// Static stand-in: the same field drawn once in isometric 2D.
function Still({ p }) {
  const ref = useRef(null);
  useEffect(() => {
    const g = ref.current.getContext('2d'), amps = amplitudesAt(p, new Float32Array(N));
    g.clearRect(0, 0, 640, 560);
    for (let j = 0; j < N; j++) {
      const c = j % 32, r = Math.floor(j / 32), x = 320 + (c - r) * 9.5, y = 320 + (c + r - 31) * 4.8;
      const h = p < MARKS[2] ? 2 : amps[j] * 280;
      g.fillStyle = j === TARGET && p > MARKS[3] ? '#ff4d6d' : '#7c5cff';
      g.fillRect(x - 3, Math.min(y, y - h), 6, Math.max(2, Math.abs(h)));
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.fillRect(x - 3, y - h, 6, 1.5);
    }
  }, [p]);
  return <canvas ref={ref} width="640" height="560" aria-hidden="true" />;
}

function Hero({ children }) {
  return (
    <div className="film-hero">
      <div className="film-kicker">Quantum computing · Grover's search algorithm</div>
      <h1>Quantum <span>Search Lab</span></h1>
      <p>An implementation and evaluation of Grover's algorithm against classical linear search, on queries, run time, qubits, gates and noise.</p>
      <div className="actions">
        <Link className="btn" to="/lab">Open the lab</Link>
        <Link className="btn ghost" to="/benchmarks">View the results</Link>
      </div>
      {children}
    </div>
  );
}

export default function Film() {
  const [live, setLive] = useState(canRun);
  const root = useRef(null), stage = useRef(null);
  const list = chapters();

  useEffect(() => {
    if (!live) return;
    let stop, dead = false;
    const el = root.current;
    const hero = el.querySelector('.film-hero'), items = [...el.querySelectorAll('.film-chapter')];
    const bar = el.querySelector('.film-bar i'), shade = el.querySelector('.film-shade'), kEl = el.querySelector('[data-k]'), pEl = el.querySelector('[data-p]');
    const getProgress = () => {
      const r = el.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
    };
    const show = (node, v) => { node.style.opacity = v; node.style.setProperty('--in', v); };
    const onFrame = (p) => {
      const h = 1 - phase(p, 0.035, 0.08);
      show(hero, h);
      // on phones the bottom shade is for captions; the title frame has none there
      shade.style.opacity = window.innerWidth <= 900 ? 1 - h : 1;
      hero.style.visibility = h > 0.01 ? 'visible' : 'hidden';
      items.forEach((node, i) => {
        const a = MARKS[i + 1], b = MARKS[i + 2];
        show(node, phase(p, a, a + 0.018) * (i === items.length - 1 ? 1 : 1 - phase(p, b - 0.022, b)));
      });
      bar.style.transform = `scaleX(${p})`;
      const k = Math.floor(iterationAt(p) + 0.05);
      if (kEl.textContent !== String(k)) { kEl.textContent = k; pEl.textContent = pct(history()[k].p); }
    };
    import('../film/scene.js')
      .then(({ createFilm }) => { if (!dead) stop = createFilm(stage.current, { getProgress, onFrame, onLost: () => setLive(false) }); })
      .catch(() => { if (!dead) setLive(false); });
    return () => { dead = true; stop?.(); };
  }, [live]);

  if (!live) {
    return (
      <section className="film film-static" aria-label="Grover's algorithm, step by step">
        <div className="film-row"><Hero /><Still p={0.8} /></div>
        {list.map((c, i) => (
          <div className="film-row" key={c.title}>
            <div>
              <h2>{c.title}</h2>
              <p>{c.text}</p>
              <div className="film-stat"><span>{c.stat[0]}</span><b>{c.stat[1]}</b></div>
            </div>
            <Still p={i === 5 ? MARKS[6] : c.at} />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className="film film-live" ref={root} aria-label="Grover's algorithm, step by step">
      <div className="film-pin">
        <div className="film-stage" ref={stage} aria-hidden="true" />
        <div className="film-shade" />
        <Hero><div className="film-cue">Scroll to run the search</div></Hero>
        {list.map((c, i) => (
          <div className="film-chapter" key={c.title} style={{ opacity: 0 }}>
            <div className="film-num">{String(i + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}</div>
            <h2>{c.title}</h2>
            <p>{c.text}</p>
            {c.live ? (
              <div className="film-readout">
                <div className="film-stat"><span>iteration</span><b><em data-k>1</em> / {KO}</b></div>
                <div className="film-stat hot"><span>probability of target</span><b data-p>{pct(history()[1].p)}</b></div>
              </div>
            ) : (
              <div className="film-stat"><span>{c.stat[0]}</span><b>{c.stat[1]}</b></div>
            )}
          </div>
        ))}
        <div className="film-bar"><i /></div>
      </div>
    </section>
  );
}
