// Machine Design Guides — shared involute spline calculations: DIN 5480 geometry and Machinery's Handbook stress check.
// Plain JS loaded via <script src> (works under file://). Used by Involute Splines; no DOM code here.
// Sizes come from data/splines_din5480.js, material allowables from data/materials.js (`spline` tag).
// Sources: see the references on calculators/shaft-connections/splines-din5480.html.
window.MDG_SPLINES = (function () {
  'use strict';
  // ---------- DIN 5480 geometry + drawing data (port of "Spline Data" sheet) ----------
  const RAD = Math.PI / 180;
  const MFG = {            // dev. factors (ModF1, ModF2) by manufacturing method
    'Broaching':      [0.55, 0],
    'Hobbing':        [0.60, 0.1],
    'Mill-broaching': [0.65, 0.2],
    'Not specified':  [0.55, 0],
  };
  function solveBeta(inv) {            // tan(b) - b = inv(b)  (sheet uses circular ref iteration)
    let b = Math.max(0.05, Math.pow(3 * Math.max(inv, 1e-9), 1 / 3));
    for (let i = 0; i < 60; i++) {
      const t = Math.tan(b), f = t - b - inv, d = t * t;
      if (Math.abs(d) < 1e-12) break;
      const nb = b - f / d;
      if (Math.abs(nb - b) < 1e-14) { b = nb; break; }
      b = nb;
    }
    return b;
  }
  function splineData(p) {
    const { dref, m, z, alpha } = p, a = alpha * RAD;
    const [f1, f2] = MFG[p.method] || MFG['Not specified'];
    const x1 = (dref - m * z - 1.1 * m) / (2 * m), x2 = -x1;
    const s1 = m * Math.PI / 2 + 2 * x1 * m * Math.tan(a);
    const invA = Math.tan(a) - Math.PI * alpha / 180;
    const A = (z % 2 === 0) ? 1 : Math.cos((2 * Math.PI / 360) * 90 / z);
    const db = m * z * Math.cos(a);
    const o = { x1, x2, s1, e2: s1, invA, A, db, d: m * z, f1, f2 };
    // hub (internal) – space widths
    o.df2 = Math.abs(-m * z + 2 * x2 * m - 2 * f1 * m);
    o.da2 = Math.abs(-m * z + 2 * x2 * m + 0.9 * m);
    o.df2tol = (0.2 - f2) * m + 1.73 * (p.AeH + p.TGH);
    o.emax = s1 + p.AeH + p.TeffH + p.TactH;
    o.emin = s1 + p.AeH + p.TeffH;
    o.evmin = s1 + p.AeH;
    // shaft (external) – tooth thickness
    o.da1 = m * z + 2 * x1 * m + 0.9 * m;
    o.df1 = m * z + 2 * x1 * m - 2 * f1 * m;
    o.df1tol = (0.2 - f2) * m + 1.73 * (-p.AsS + p.TGS);
    o.dFf2 = o.da1 + 2 * p.cFmin;      // hub root form dia. (min)
    o.dFf1 = o.da2 - 2 * p.cFmin;      // shaft root form dia. (max)
    o.svmax = s1 + p.AsS;
    o.smax = s1 + p.AsS - p.TeffS;
    o.smin = s1 + p.AsS - p.TeffS - p.TactS;
    // measurement over/between pins
    const M2 = e => {            // hub, between pins
      const B = (Math.PI * m - e) / (m * -z);
      const inv = invA + p.DMH / (m * -z) / Math.cos(a) + B - Math.PI / -z;
      return -m * -z * Math.cos(a) * A / Math.cos(solveBeta(inv)) - p.DMH;
    };
    const M1 = s => {            // shaft, over pins
      const B = s / (m * z);
      const inv = invA + p.DMS / (m * z) / Math.cos(a) + B - Math.PI / z;
      return m * z * Math.cos(a) * A / Math.cos(solveBeta(inv)) + p.DMS;
    };
    o.M2max = M2(o.emax); o.M2minRef = M2(o.emin); o.M2minEff = M2(o.evmin);
    o.M1maxRef = M1(o.smax); o.M1min = M1(o.smin); o.M1maxEff = M1(o.svmax);
    // base tangent length (method B)
    o.Wkmax = p.Wk - 0.866 * (s1 - o.smax);
    o.Wkmin = p.Wk - 0.866 * (s1 - o.smin);
    o.rmin = 0.16 * m;
    o.designHub = `DIN 5480 - N${dref} x ${m} x ${z} x ${p.tolH}`;
    o.designShaft = `DIN 5480 - W${dref} x ${m} x ${z} x ${p.tolS}`;
    return o;
  }

  // ---------- stress check (port of "Spline Stress Calculations" sheet; Machinery's Handbook method) ----------
  const KSI = 145.038;
  function stressCheck(q) {
    const T = q.T, Ka = q.Ka, Km = q.Km, Kf = q.Kf, Kw = q.Kw;
    const D = q.m * q.N, h = (q.Dte - q.Dti) / 2, tw = (q.Doi - q.Dri) / 2;
    const flexible = q.type === 'Flexible', crowned = q.crowned;
    const Din = D / 25.4, Tlb = T * 8.8507, hin = h / 25.4;
    const Le = flexible ? ((q.Dref / 25.4 + 2.96) / 3.6) * 25.4 : 5000 * Math.pow(Din, 3.5) / Tlb * 25.4;
    const Lef = Math.min(q.L, Le);
    const r2 = q.crownH > 0 ? q.L * q.L / (8 * q.crownH) : Infinity;
    const KfS = 1.8, KwS = 4;          // short-term constants used by the sheet
    const kn = 1000 * T;
    const root0 = 16 * T * q.Dre / (Math.PI * (Math.pow(q.Dre, 4) - Math.pow(q.Dh, 4))) * 1000;
    const tooth0 = 4 * T * Km / (D * q.N * Lef * q.t) * 1000;
    let comp0, compS, compF;
    if (!crowned) {
      const base = 2 * T * Km / (D * q.N * Lef * h) * 1000;
      if (flexible) { comp0 = base; compS = base * Ka / KwS; compF = base * Ka / Kw; }
      else { comp0 = base / 9; compS = base / 9 * Ka / KfS; compF = base / 9 * Ka / Kf; }
    } else {
      comp0 = compS = compF = 2290 * Math.sqrt(2 * Tlb / (Din * q.N * hin * (r2 / 25.4))) / KSI;
    }
    const S1 = T * Math.tan(q.phi * RAD) / (Math.PI * D * tw * Lef) * 1000;
    const n = q.n;   // rpm
    const S2ksi = 1.656 * n * n * (Math.pow(q.Doi / 25.4, 2) + 0.212 * Math.pow(q.Dri / 25.4, 2)) / 1e6 / 1000;
    const S2 = S2ksi * 1000 / KSI;
    const S3 = 4 * T / (D * D * Lef * 1.5) * 1000;
    const tens0 = Ka * Km * (S1 + S3) + S2;
    const m = q.mat;
    const rows = [];
    const add = (key, name, sub, val, allow) => {   // allow in MPa (library, Table 11); null = no value
      rows.push({ key, name, sub, stress: val, allow, sf: allow == null ? null : allow / val,
        pass: allow == null ? null : val < allow });
    };
    add('rs', 'Shear at roots of external teeth', 'Short term', root0 * Ka / KfS, m.sh);
    add('rf', 'Shear at roots of external teeth', 'Fatigue', root0 * Ka / Kf, m.sh);
    add('ts', 'Shear at pitch diameter of teeth', 'Short term', tooth0 * Ka / KfS, m.sh);
    add('tf', 'Shear at pitch diameter of teeth', 'Fatigue', tooth0 * Ka / Kf, m.sh);
    const cAllow = crowned ? m.cc : m.cs;
    add('cs', 'Compression on tooth flanks', 'Short term', compS, cAllow);
    add('cf', 'Compression on tooth flanks', flexible ? 'Wear' : 'Fatigue', compF, cAllow);
    add('tns', 'Tensile in hub wall', 'Short term', tens0 / KfS, m.t);
    add('tn', 'Tensile in hub wall', 'Fatigue', tens0 / Kf, m.t);
    return { D, h, tw, Le, Lef, r2, S1, S2, S3, rows,
      minCrown: 0.5 * q.L * Math.tan(q.misalign * RAD),
      allPass: rows.every(r => r.pass !== false), nFail: rows.filter(r => r.pass === false).length };
  }

  function capability(q) {            // highest torque (N·m) at which every check passes
    const ok = T => stressCheck({ ...q, T }).allPass;
    if (!ok(0.001)) return 0;
    let lo = 0.001, hi = 1e8; if (ok(hi)) return hi;
    for (let i = 0; i < 30; i++) { const mid = Math.sqrt(lo * hi); if (ok(mid)) lo = mid; else hi = mid; }
    return lo;
  }

  // Geometry of a standard library size. lib = the data file's object, r = one of its size rows ({ dB, z, k, DMh, DMs }), m = module.
  function libraryGeometry(lib, r, m, tolH, tolS, method) {
    const lp = lib.params(r.dB, m, tolH, tolS);
    return splineData({ dref:r.dB, m, z:r.z, alpha:30, method, AeH:lp.Ae, TGH:lp.TGH, TactH:lp.TactH, TeffH:lp.TeffH, AsS:lp.AsS, TGS:lp.TGS, TactS:lp.TactS, TeffS:lp.TeffS,
      cFmin:lp.cFmin ?? 0, DMH:r.DMh, DMS:r.DMs, k:r.k, Wk:0, tolH, tolS });
  }
  // Allowable stresses (MPa) for stressCheck's `mat`, from a shared-library grade carrying a `spline` tag.
  function allowables(g) {
    return { sh: g.spline.shear_MPa, cs: g.spline.comp_straight_MPa, cc: g.spline.comp_crowned_MPa, t: g.spline.tensile_MPa };
  }

  return { MFG, splineData, stressCheck, capability, libraryGeometry, allowables };
})();
