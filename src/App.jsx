import { useEffect, useRef, useState } from 'react';
import { Routes, Route, NavLink, Link, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Algorithm from './pages/Algorithm.jsx';
import Lab from './pages/Lab.jsx';
import Benchmarks from './pages/Benchmarks.jsx';
import Resources from './pages/Resources.jsx';
import Evaluation from './pages/Evaluation.jsx';
import Backdrop from './fx/Backdrop.jsx';
import Cursor from './fx/Cursor.jsx';
import { usePointerEffects, useScrollEffects } from './fx/useInteractions.js';
import { reducedMotion } from './fx/motion.js';

const links = [
  ['/', 'Home'],
  ['/algorithm', 'Algorithm'],
  ['/lab', 'Lab'],
  ['/benchmarks', 'Benchmarks'],
  ['/resources', 'Resources'],
  ['/evaluation', 'Evaluation'],
];

/** Holds the old page on screen while the curtain closes, then swaps routes behind it. */
function useCurtain() {
  const location = useLocation();
  const [shown, setShown] = useState(location);
  const [phase, setPhase] = useState('');

  useEffect(() => {
    if (location.pathname === shown.pathname) {
      setShown(location);
      setPhase((p) => (p === 'close' ? 'open' : p));
      return undefined;
    }
    if (reducedMotion()) {
      setShown(location);
      return undefined;
    }
    setPhase('close');
    const id = setTimeout(() => { setShown(location); setPhase('open'); }, 430);
    return () => clearTimeout(id);
  }, [location, shown.pathname]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [shown.pathname]);
  return [shown, phase];
}

export default function App() {
  const [shown, phase] = useCurtain();
  const bar = useRef(null);
  usePointerEffects();
  useScrollEffects(bar);
  return (
    <>
      <Backdrop />
      <Cursor />
      <div ref={bar} className="fx-progress" aria-hidden="true" />
      <div className={`fx-curtain ${phase}`} aria-hidden="true"><i /><i /><b>Quantum Search Lab</b></div>
      <header className={`site-header${shown.pathname === '/' ? '' : ' stick'}`}>
        <div className="inner">
          <Link to="/" className="brand">Quantum Search Lab</Link>
          <nav className="nav" aria-label="Main">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="container">
        <Routes location={shown}>
          <Route path="/" element={<Home />} />
          <Route path="/algorithm" element={<Algorithm />} />
          <Route path="/lab" element={<Lab />} />
          <Route path="/benchmarks" element={<Benchmarks />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/evaluation" element={<Evaluation />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="inner">
          Quantum Search Lab: an application-driven implementation and evaluation of Grover's search algorithm.
          All simulations run in your browser; nothing is sent to a server.
        </div>
      </footer>
    </>
  );
}
