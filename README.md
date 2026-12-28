<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/hero.svg">
    <img src=".github/readme/light/hero.svg" alt="GrovX: Grover&#x27;s search, run gate by gate against linear search." width="100%">
  </picture>
</p>

I built **GrovX** (Quantum Search Lab), an application-driven implementation and evaluation of **Grover's search algorithm**, as a multi-page React website.

**Live site:** https://Kavin-JS.github.io/GrovX/

The application: recovering one secret item (an n-bit unlock code, or a record in an unsorted table) from a yes/no check, compared against classical linear search on queries, time, qubits, gate counts, noise tolerance and practical advantage.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/stats.svg">
    <img src=".github/readme/light/stats.svg" alt="O(sqrt N) oracle queries; 96.1% success, N = 16, k = 3; 6 pages; 0 servers or API keys" width="100%">
  </picture>
</p>

<p align="center">
  <img src=".github/readme/screenshots/lab.png" alt="The lab: linear search and Grover on the same problem" width="49%">
  <img src=".github/readme/screenshots/benchmarks.png" alt="Benchmarks page with query counts and success probability" width="49%">
</p>

<p align="center"><sub>The lab and the benchmarks page.</sub></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/card-1.svg">
    <img src=".github/readme/light/card-1.svg" alt="Lab: Classical search and Grover side by side, with amplitudes per iteration." width="49%">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/card-2.svg">
    <img src=".github/readme/light/card-2.svg" alt="Benchmarks: Sweeps N = 2^n, checks the simulator against theory, exports CSV." width="49%">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/card-3.svg">
    <img src=".github/readme/light/card-3.svg" alt="Resources: Qubits, Toffoli and CNOT counts, and noise-aware success." width="49%">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/card-4.svg">
    <img src=".github/readme/light/card-4.svg" alt="Evaluation: Findings, comparison, limitations and references." width="49%">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/flow.svg">
    <img src=".github/readme/light/flow.svg" alt="The circuit: oracle and diffusion repeat about sqrt(N) times: H on all qubits, then Oracle, then Diffusion, then Measure" width="100%">
  </picture>
</p>

<a id="pages"></a>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/h-01.svg">
    <img src=".github/readme/light/h-01.svg" alt="Pages" width="100%">
  </picture>
</p>

| Page | What it does |
|---|---|
| Home | Problem statement, live animated Grover demo, headline results |
| Algorithm | Theory, four steps, circuit diagram, interactive rotation picture, complexity |
| Lab | Classical search and Grover side by side; amplitudes per iteration, shot-based measurement, probability curve, gate counts |
| Benchmarks | Sweeps N = 2^n, measures queries and time, validates the simulator against theory, CSV export |
| Resources | Qubits, Toffoli/CNOT counts, noise-aware success, quantum vs classical run time, crossover chart |
| Evaluation | Findings, comparison, key-search application, advantages, limitations, conclusion, references |

<a id="run-locally"></a>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/h-02.svg">
    <img src=".github/readme/light/h-02.svg" alt="Run locally" width="100%">
  </picture>
</p>

Requires Node 18 or newer.

```bash
npm install
npm run dev
```

Vite serves the site at **http://localhost:5173/GrovX/** (the `/GrovX/` path matches the GitHub Pages address).

Other commands:

```bash
npm run build      # production build into dist/
npm run build:docs # production build into docs/ (for Pages option A)
npm run preview    # serve the production build locally
npm test           # unit tests: simulator, Grover circuit, resource model
```

<a id="deploy-to-github-pages"></a>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/h-03.svg">
    <img src=".github/readme/light/h-03.svg" alt="Deploy to GitHub Pages" width="100%">
  </picture>
</p>

The repository is `Kavin-JS/GrovX`. There are two ways to publish; use either one.

### Option A: deploy from the `docs/` folder (no build step, no hidden files)

The repository already contains a ready-built copy of the site in `docs/`.

1. Push everything to the `main` branch.
2. Open **Settings > Pages**. Under **Source** choose **Deploy from a branch**, then branch `main` and folder `/docs`, and click Save.
3. The site appears at https://Kavin-JS.github.io/GrovX/ after a minute.

If you change the source code, rebuild the folder with `npm run build:docs` and commit `docs/` again.

### Option B: automatic build with GitHub Actions

1. Make sure `.github/workflows/deploy.yml` is in the repository. It is a hidden folder, and the GitHub web uploader can skip it, so use `git push` or GitHub Desktop, or create the file in the GitHub editor.
2. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. The workflow builds the Vite project and publishes `dist/` on every push to `main`. You can also run it by hand from the **Actions** tab.

### Configuration that makes this work

- `vite.config.js` sets `base: '/GrovX/'`, so all asset URLs start with `/GrovX/`.
- The app uses hash routing (`/#/lab`), so no server-side redirects or `404.html` are needed.
- No backend, database, API keys or environment variables are used. Everything runs in the browser.

<a id="how-the-quantum-part-is-implemented"></a>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/h-04.svg">
    <img src=".github/readme/light/h-04.svg" alt="How the quantum part is implemented" width="100%">
  </picture>
</p>

- `src/quantum/simulator.js`: state-vector simulator with the gates H, X and multi-controlled Z (all real-valued, so the simulation is exact).
- `src/quantum/grover.js`: builds Grover's circuit as an explicit gate list (oracle = X, MCZ, X; diffusion = H, X, MCZ, X, H) and runs it gate by gate.
- `src/quantum/resources.js`: estimates Toffoli/CNOT counts, fidelity and run time.
- `src/classical/linearSearch.js`: the classical baseline.
- `tests/grover.test.js`: checks that the simulated success probability equals sin^2((2k+1)theta) for every iteration count.

<a id="project-structure"></a>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/h-05.svg">
    <img src=".github/readme/light/h-05.svg" alt="Project structure" width="100%">
  </picture>
</p>

```
GrovX/
├── .github/workflows/deploy.yml   GitHub Pages deployment
├── docs/                          prebuilt site for GitHub Pages (option A)
├── public/                        static assets (favicon)
├── src/
│   ├── quantum/                   simulator, Grover circuit, resource model
│   ├── classical/                 linear search baseline
│   ├── experiments/               benchmark sweep and CSV export
│   ├── components/                charts, circuit and rotation diagrams
│   ├── pages/                     the six pages
│   ├── hooks/  utils/             chart colours, number formatting
│   ├── App.jsx  main.jsx  styles.css
├── tests/                         unit tests
├── index.html  vite.config.js  package.json  package-lock.json
├── LICENSE  README.md  .gitignore
```

<a id="note-on-the-results"></a>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/h-06.svg">
    <img src=".github/readme/light/h-06.svg" alt="Note on the results" width="100%">
  </picture>
</p>

The simulator runs on a classical CPU, so its wall-clock time is much larger than classical search. Grover's advantage is a reduction in oracle queries (O(N) to O(sqrt N)) on quantum hardware, not faster simulation. Resource and noise figures are back-of-envelope estimates and are labelled as such.

<a id="license"></a>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/dark/h-07.svg">
    <img src=".github/readme/light/h-07.svg" alt="License" width="100%">
  </picture>
</p>

MIT, see `LICENSE`.

---

<p align="center">
  Searched N developers in √N tries and measured <a href="https://github.com/Kavin-JS">Kavin J S</a>.<br>
  <a href="https://kavinjs.me">Portfolio</a> · <a href="https://www.linkedin.com/in/kavinjs/">LinkedIn</a> · <a href="https://leetcode.com/u/kavinjs/">LeetCode</a> · <a href="mailto:kavinjs.dev@gmail.com">Email</a>
</p>
