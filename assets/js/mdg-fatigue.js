// Machine Design Guides — shared fatigue calculations for steel shafts: Marin factors, Neuber notch sensitivity and the Goodman criterion.
// Plain JS loaded via <script src> (works under file://). Used by Shaft Design Guide; no DOM code here. Stresses in MPa, lengths in mm, temperature in °C.
// Source: Budynas and Nisbett, Shigley's Mechanical Engineering Design, 8th ed., chapters 6 and 7 (McGraw-Hill publisher sample pages):
// surface factor Table 6-2, size factor Eq. 6-20, temperature Table 6-4, reliability Table 6-5, Neuber constant Eq. 6-35, DE-Goodman Eq. 7-7.
// Surface factors cross-checked against the IIT Madras Machine Design II notes (NPTEL).
window.MDG_FATIGUE = (function () {
  'use strict';
  const source = [
    { label: 'Shigley’s Mechanical Engineering Design, chapter 6, fatigue failure', url: 'https://highered.mheducation.com/sites/dl/free/0070668612/365766/chapter06.pdf' },
    { label: 'Shigley’s Mechanical Engineering Design, chapter 7, shafts', url: 'https://highered.mheducation.com/sites/dl/free/0070668612/365766/chapter07.pdf' },
    { label: 'IIT Madras Machine Design II, endurance limit modification factors', url: 'https://archive.nptel.ac.in/content/storage2/courses/112106137/pdf/1_4.pdf' }
  ];
  // surface factor ka = a·Sut^b (Sut in MPa), capped at 1
  const FINISH = { ground: ['Ground', 1.58, -0.085], machined: ['Machined or cold drawn', 4.51, -0.265], rolled: ['Hot rolled', 57.7, -0.718], forged: ['As forged', 272, -0.995] };
  const RELIABILITY = { '50': 1, '90': 0.897, '95': 0.868, '99': 0.814, '99.9': 0.753, '99.99': 0.702, '99.999': 0.659, '99.9999': 0.620 };
  // tensile strength at temperature over room temperature, carbon and alloy steels
  const ST = [[20, 1], [50, 1.010], [100, 1.020], [150, 1.025], [200, 1.020], [250, 1], [300, 0.975], [350, 0.943], [400, 0.900], [450, 0.843], [500, 0.768], [550, 0.672], [600, 0.549]];

  const ka = (finish, Sut) => { const f = FINISH[finish] || FINISH.machined; return Math.min(1, f[1] * Math.pow(Sut, f[2])); };
  // size factor for a rotating round in bending or torsion: 1.24 d^-0.107 from 2.79 to 51 mm, 1.51 d^-0.157 to 254 mm
  const kb = d => d < 2.79 ? 1 : d <= 51 ? 1.24 * Math.pow(d, -0.107) : 1.51 * Math.pow(Math.min(d, 254), -0.157);
  // temperature factor, held at 1 where the table rises above room temperature (a deliberate, safe-side choice)
  function kd(T) {
    if (!(T > 20)) return 1;
    for (let i = 1; i < ST.length; i++) if (T <= ST[i][0]) return Math.min(1, ST[i - 1][1] + (ST[i][1] - ST[i - 1][1]) * (T - ST[i - 1][0]) / (ST[i][0] - ST[i - 1][0]));
    return ST[ST.length - 1][1];
  }
  // Neuber notch sensitivity for steel: √a from a cubic in Sut (kpsi, √in); torsion takes Sut + 20 kpsi
  function q(Sut, r, torsion) {
    const S = Math.min(250, Math.max(50, Sut / 6.894757)) + (torsion ? 20 : 0);
    const ra = 0.245799 - 0.307794e-2 * S + 0.150874e-4 * S * S - 0.266978e-7 * S * S * S;
    return 1 / (1 + Math.max(0, ra) / Math.sqrt(r / 25.4));
  }
  const Kf = (Kt, notch) => 1 + notch * (Kt - 1);

  // von Mises Goodman: stresses are nominal { ba, bm, aa, am, ta, tm } (bending, axial, shear; alternating and mean), k the fatigue factors { b, a, t }
  // applied to both parts. Se and Sut already carry their modifying factors. n = Infinity where there is no stress.
  function goodman(s, k, Se, Sut) {
    const eq = (b, a, t) => Math.sqrt(Math.pow(k.b * b + k.a * a, 2) + 3 * Math.pow(k.t * t, 2));
    const sa = eq(s.ba, s.aa, s.ta), sm = eq(s.bm, s.am, s.tm), use = sa / Se + sm / Sut;
    return { sa, sm, n: use > 0 ? 1 / use : Infinity };
  }
  return { source, FINISH, RELIABILITY, ka, kb, kd, q, Kf, goodman };
})();
