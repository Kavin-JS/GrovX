import { QuantumState } from './simulator.js';

// ---------- Theory ----------

// Calculate the Grover rotation angle
export const theta = (N, M = 1) =>
  Math.asin(Math.sqrt(M / N));

// Calculate the best number of Grover iterations
export const optimalIterations = (N, M = 1) =>
  Math.max(0, Math.round(Math.PI / (4 * theta(N, M)) - 0.5));

// Calculate the expected success probability after k iterations
export const theoreticalProbability = (N, M, k) =>
  Math.pow(Math.sin((2 * k + 1) * theta(N, M)), 2);

// Create the list of target states
export function targetsFor(N, M, t0) {
  const out = [];
  for (let j = 0; j < M; j++)
    out.push((t0 + Math.floor((j * N) / M)) % N);
  return out;
}


// ---------- Circuit construction ----------

// Create qubit numbers: 0, 1, 2, ... n-1
const range = (n) => Array.from({ length: n }, (_, i) => i);

// Apply H to every qubit to create superposition
export const initOps = (n) =>
  range(n).map((q) => ({ g: 'H', q }));


// Oracle: flip the phase of the target state
export function oracleOps(n, target) {

  // Find target bits that are 0 and flip them to 1
  const flips = range(n)
    .filter((q) => !((target >> q) & 1))
    .map((q) => ({ g: 'X', q }));

  // Map target → all-1s → phase flip → map back
  return [
    ...flips,
    { g: 'MCZ', qs: range(n) },
    ...flips
  ];
}


// Diffusion: amplify the target using inversion about the mean
export function diffusionOps(n) {
  const qs = range(n);

  return [
    // Change to the computational basis
    ...qs.map((q) => ({ g: 'H', q })),

    // Flip all qubits
    ...qs.map((q) => ({ g: 'X', q })),

    // Phase flip of the all-1s state
    { g: 'MCZ', qs },

    // Undo the X gates
    ...qs.map((q) => ({ g: 'X', q })),

    // Return to the original basis
    ...qs.map((q) => ({ g: 'H', q })),

    // Fix the global phase used by the simulator
    { g: 'GP' },
  ];
}


// One Grover iteration = Oracle + Diffusion
export function iterationOps(n, targets) {
  const ops = [];

  // Apply oracle to each target
  for (const t of targets)
    ops.push(...oracleOps(n, t));

  // Then amplify using diffusion
  ops.push(...diffusionOps(n));

  return ops;
}


// Count the gates used in one Grover iteration
export function countGates(ops) {
  const c = { H: 0, X: 0, MCZ: 0 };

  for (const op of ops)
    if (op.g in c)
      c[op.g]++;

  return c;
}


// ---------- Execution ----------

// Run Grover on the state-vector simulator
export function runGrover({
  n,
  targets,
  maxIterations,
  keepAmplitudes = true
}) {

  // Start the timer
  const t0 = performance.now();

  // Create the quantum state
  const state = new QuantumState(n);

  // Create the initial superposition
  state.applyAll(initOps(n));

  // Build one complete Grover iteration
  const ops = iterationOps(n, targets);

  // Save probability and amplitudes after each iteration
  const snap = (k) => ({
    k,
    p: state.probabilityOf(targets),
    amps: keepAmplitudes
      ? Float32Array.from(state.a)
      : null,
  });

  // Record the initial state before Grover iterations
  const history = [snap(0)];

  // Run Grover repeatedly
  for (let k = 1; k <= maxIterations; k++) {

    // Apply Oracle + Diffusion
    state.applyAll(ops);

    // Save the result of this iteration
    history.push(snap(k));
  }

  // Return everything needed by the UI
  return {
    n,
    N: state.N,
    history,
    gatesPerIteration: countGates(ops),
    timeMs: performance.now() - t0,
  };
}