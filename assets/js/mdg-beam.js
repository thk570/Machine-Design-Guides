// Machine Design Guides — shared beam calculations: deflection and first lateral critical speed of a stepped shaft.
// Plain JS loaded via <script src> (works under file://). Used by Shaft Design Guide; no DOM code here.
// Euler–Bernoulli beam elements (deflection w, slope θ), lengths mm, forces N, E in GPa, masses kg.
// Shear deflection, gyroscopic effects and rotary inertia are not included.
window.MDG_BEAM = (function () {
  'use strict';

  // Symmetric positive-definite solve for a matrix with half bandwidth 3 (two DOF per node, elements join neighbours).
  // Band storage: A[i][k] = K[i][i + k], k = 0..3.
  const BW = 3;
  function factor(A) { // LDLt in place
    const n = A.length;
    for (let i = 0; i < n; i++) {
      for (let k = Math.max(0, i - BW); k < i; k++) A[i][0] -= A[k][i - k] * A[k][i - k] * A[k][0];
      for (let j = i + 1; j <= Math.min(n - 1, i + BW); j++) {
        for (let k = Math.max(0, j - BW); k < i; k++) A[i][j - i] -= A[k][i - k] * A[k][j - k] * A[k][0];
        A[i][j - i] /= A[i][0];
      }
    }
    return A;
  }
  function solve(L, b) {
    const n = L.length, x = b.slice();
    for (let i = 0; i < n; i++) for (let k = Math.max(0, i - BW); k < i; k++) x[i] -= L[k][i - k] * x[k];
    for (let i = 0; i < n; i++) x[i] /= L[i][0];
    for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j <= Math.min(n - 1, i + BW); j++) x[i] -= L[i][j - i] * x[j];
    return x;
  }

  // Polar second moment is not needed for bending: I = π/64 (d⁴ − di⁴)
  const inertia = (d, di) => Math.PI / 64 * (Math.pow(d, 4) - Math.pow(di || 0, 4));

  // m = { x: sorted node positions, el: [{ EI (N·mm²), mass (kg) }] (one fewer than nodes), supports: [{ i (node), k (N/mm, 0 = rigid) }],
  //       extra: [kg at each node] (lumped masses in addition to the element masses) }
  function build(m) {
    const n = m.x.length * 2, A = Array.from({ length: n }, () => [0, 0, 0, 0]);
    m.el.forEach((e, j) => {
      const L = m.x[j + 1] - m.x[j], c = e.EI / (L * L * L);
      const K = [[12, 6 * L, -12, 6 * L], [6 * L, 4 * L * L, -6 * L, 2 * L * L], [-12, -6 * L, 12, -6 * L], [6 * L, 2 * L * L, -6 * L, 4 * L * L]];
      for (let r = 0; r < 4; r++) for (let s = r; s < 4; s++) A[2 * j + r][s - r] += c * K[r][s];
    });
    const fixed = new Set();
    m.supports.forEach(s => { if (s.k > 0) A[2 * s.i][0] += s.k; else fixed.add(2 * s.i); });
    fixed.forEach(d => { // rigid support: w = 0 (row and column removed, unit diagonal)
      for (let k = 1; k <= BW; k++) { if (d + k < n) A[d][k] = 0; if (d - k >= 0) A[d - k][k] = 0; }
      A[d][0] = 1;
    });
    const L = factor(A);
    // response to loads [{ i, F (N), M (N·mm) }] → displacement vector [w0, θ0, w1, θ1, …]
    const response = loads => {
      const b = new Array(n).fill(0);
      loads.forEach(q => { b[2 * q.i] += q.F || 0; b[2 * q.i + 1] += q.M || 0; });
      fixed.forEach(d => { b[d] = 0; });
      return solve(L, b);
    };
    // lumped mass at each node
    const mass = m.x.map((_, i) => (m.extra && m.extra[i] || 0) + (i ? m.el[i - 1].mass / 2 : 0) + (i < m.el.length ? m.el[i].mass / 2 : 0));
    // lowest natural frequency ω (rad/s) by inverse iteration on K φ = ω² M φ. K is N/mm, so ω² = 1000 λ.
    const omega = () => {
      let v = m.x.flatMap(() => [1, 0]), lam = 0;
      for (let it = 0; it < 60; it++) {
        const b = v.map((q, i) => i % 2 ? 0 : mass[i / 2] * q);
        fixed.forEach(d => { b[d] = 0; });
        const y = solve(L, b), num = y.reduce((s, q, i) => i % 2 ? s : s + q * mass[i / 2] * v[i], 0), den = y.reduce((s, q, i) => i % 2 ? s : s + q * q * mass[i / 2], 0);
        if (!(den > 0)) return null;
        const next = num / den, max = y.reduce((s, q, i) => i % 2 ? s : Math.max(s, Math.abs(q)), 0);
        v = y.map(q => q / max);
        if (Math.abs(next - lam) <= 1e-10 * next) { lam = next; break; }
        lam = next;
      }
      return lam > 0 ? Math.sqrt(1000 * lam) : null;
    };
    return { response, omega, mass };
  }

  // value and slope at any x from a displacement vector, using the element's cubic shape functions
  function at(x, u, q) {
    let j = 0;
    while (j < x.length - 2 && q > x[j + 1]) j++;
    const L = x[j + 1] - x[j], s = (q - x[j]) / L, a = u[2 * j], b = u[2 * j + 1], c = u[2 * j + 2], d = u[2 * j + 3];
    const w = a * (1 - 3 * s * s + 2 * s * s * s) + b * L * (s - 2 * s * s + s * s * s) + c * (3 * s * s - 2 * s * s * s) + d * L * (s * s * s - s * s);
    const t = (a * (6 * s * s - 6 * s) + c * (6 * s - 6 * s * s)) / L + b * (1 - 4 * s + 3 * s * s) + d * (3 * s * s - 2 * s);
    return { w, t };
  }

  return { inertia, build, at };
})();
