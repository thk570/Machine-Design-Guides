// Machine Design Guides — shared fits calculations: ISO 286 limits, fit at temperature, interference fit (Lamé).
// Plain JS loaded via <script src> (works under file://). Used by Fits (Hole Basis) and Bearing Library; no DOM code here.
// Deviations are µm, sizes mm, E GPa, stress/pressure MPa, forces N, torques N·mm. Sizes over 0 up to 500 mm.
// Sources: ISO 286-1:1988 Tables 1-3 as reproduced in IS 919 (Part 1):1993,
// https://law.resource.org/pub/in/bis/S01/is.919.1.1993.pdf, plus the references on the Fits page.
window.MDG_FITS = (function () {
  'use strict';
  // =====================================================================
  // ISO 286 data. Fine size-range breakpoints for fundamental deviations
  // (24 ranges, 0-500mm) and coarser breakpoints for standard-tolerance
  // (IT) width (13 ranges) — this split matches the actual standard: the
  // fundamental-deviation tables use finer size steps than the IT-grade
  // table. See references 4 and 2 in the footer.
  // =====================================================================
  const FINE_RANGES = [
    [0,3],[3,6],[6,10],[10,14],[14,18],[18,24],[24,30],[30,40],[40,50],
    [50,65],[65,80],[80,100],[100,120],[120,140],[140,160],[160,180],
    [180,200],[200,225],[225,250],[250,280],[280,315],[315,355],[355,400],
    [400,450],[450,500]
  ];
  const COARSE_RANGES = [
    [0,3],[3,6],[6,10],[10,18],[18,30],[30,50],[50,80],[80,120],
    [120,180],[180,250],[250,315],[315,400],[400,500]
  ];
  // IT3..IT11 standard tolerance, µm, per COARSE_RANGES row (ISO 286-1 Table 1)
  const IT_MIN = 3, IT_MAX = 11;
  const IT_TABLE = [
    [2,3,4,6,10,14,25,40,60],
    [2.5,4,5,8,12,18,30,48,75],
    [2.5,4,6,9,15,22,36,58,90],
    [3,5,8,11,18,27,43,70,110],
    [4,6,9,13,21,33,52,84,130],
    [4,7,11,16,25,39,62,100,160],
    [5,8,13,19,30,46,74,120,190],
    [6,10,15,22,35,54,87,140,220],
    [8,12,18,25,40,63,100,160,250],
    [10,14,20,29,46,72,115,185,290],
    [12,16,23,32,52,81,130,210,320],
    [13,18,25,36,57,89,140,230,360],
    [15,20,27,40,63,97,155,250,400]
  ];
  // Fundamental (upper) deviation es, µm, for clearance-type shaft letters
  // c, d, e, f, g — grade-independent — per FINE_RANGES row (ref 1). h is
  // always 0 and is not tabulated.
  const ES_CDEFG = [
    [-60,-20,-14,-6,-2],[-70,-30,-20,-10,-4],[-80,-40,-25,-13,-5],
    [-95,-50,-32,-16,-6],[-95,-50,-32,-16,-6],[-110,-65,-40,-20,-7],
    [-110,-65,-40,-20,-7],[-120,-80,-50,-25,-9],[-130,-80,-50,-25,-9],
    [-140,-100,-60,-30,-10],[-150,-100,-60,-30,-10],[-170,-120,-72,-36,-12],
    [-180,-120,-72,-36,-12],[-200,-145,-85,-43,-14],[-210,-145,-85,-43,-14],
    [-230,-145,-85,-43,-14],[-240,-170,-100,-50,-15],[-260,-170,-100,-50,-15],
    [-280,-170,-100,-50,-15],[-300,-190,-110,-56,-17],[-330,-190,-110,-56,-17],
    [-360,-210,-125,-62,-18],[-400,-210,-125,-62,-18],[-440,-230,-135,-68,-20],
    [-480,-230,-135,-68,-20]
  ];
  // Fundamental (lower) deviation ei, µm, for k at grades 4-7 only (0 outside
  // that grade range) — per FINE_RANGES row (ref 1)
  const EI_K = [0,1,1,1,1,2,2,2,2,2,2,3,3,3,3,3,4,4,4,4,4,4,4,5,5];
  // Fundamental (lower) deviation ei, µm, for r — per FINE_RANGES row (ref 1). r is
  // the geometric mean of p and s at each range (ISO 286-1's own definition for r);
  // tabulated directly here rather than computed, since the un-rounded geometric
  // mean disagrees with the standard's own rounding at the smallest size step.
  const EI_R = [10,15,19,23,23,28,28,34,34,41,43,51,54,63,65,68,77,80,84,94,98,108,114,126,132];
  // Fundamental (lower) deviation ei, µm, for m, n, p, s, u — grade-independent
  // — per FINE_RANGES row (ref 1). The u column at the 14-18 and 18-24mm rows
  // is corrected from ref 1's own reproduction (33 and 41 µm respectively, not
  // 39/47) to match ISO 286-1.
  const EI_MNPSU = [
    [2,4,6,14,18],[4,8,12,19,23],[6,10,15,23,28],[7,12,18,28,33],
    [7,12,18,28,33],[8,15,22,35,41],[8,15,22,35,48],[9,17,26,43,60],
    [9,17,26,43,70],[11,20,32,53,87],[11,20,32,59,102],[13,23,37,71,124],
    [13,23,37,79,144],[15,27,43,92,170],[15,27,43,100,190],[15,27,43,108,210],
    [17,31,50,122,236],[17,31,50,130,258],[17,31,50,140,284],[20,34,56,158,315],
    [20,34,56,170,350],[21,37,62,190,390],[21,37,62,208,435],[23,40,68,232,490],
    [23,40,68,252,540]
  ];

  // Fundamental (lower) deviation ei, µm, for shaft j at IT5/IT6 and at IT7, per COARSE_RANGES row (ISO 286-1 Table 2)
  const EI_J56 = [-2,-2,-2,-3,-4,-5,-7,-9,-11,-13,-16,-18,-20];
  const EI_J7 = [-4,-4,-5,-6,-8,-10,-12,-15,-18,-21,-26,-28,-32];
  // Fundamental (upper) deviation ES, µm, for hole J at IT6, IT7, IT8, per COARSE_RANGES row (ISO 286-1 Table 3)
  const ES_J678 = [
    [2,4,6],[5,6,10],[5,8,12],[6,10,15],[8,12,20],[10,14,24],[13,18,28],[16,22,34],
    [18,26,41],[22,30,47],[25,36,55],[29,39,60],[33,43,66]
  ];

  function rangeIdx(ranges, D){
    for (let i = 0; i < ranges.length; i++) if (D <= ranges[i][1]) return i;
    return -1;
  }
  const fineIdx = D => rangeIdx(FINE_RANGES, D);
  const coarseIdx = D => rangeIdx(COARSE_RANGES, D);
  const sizeOk = D => D > 0 && D <= 500;
  // Standard tolerance IT<grade> in µm, or null outside IT3-IT11 / 0-500 mm.
  function itWidth(D, grade){
    return sizeOk(D) && grade >= IT_MIN && grade <= IT_MAX ? IT_TABLE[coarseIdx(D)][grade - IT_MIN] : null;
  }

  // Shaft limits {es, ei} in µm, or null if the class isn't covered (j is IT5-IT7 only).
  function shaftDeviation(letter, grade, D){
    const IT = itWidth(D, grade);
    if (IT === null) return null;
    const fi = fineIdx(D), up = 'cdefg'.indexOf(letter), lo = 'mnpsu'.indexOf(letter);
    if (letter === 'h') return { es: 0, ei: -IT };
    if (letter === 'js') return { es: IT/2, ei: -IT/2 };
    if (letter.length !== 1) return null;
    if (up >= 0){ const es = ES_CDEFG[fi][up]; return { es, ei: es - IT }; }
    let ei;
    if (letter === 'j'){
      if (grade < 5 || grade > 7) return null;
      ei = (grade === 7 ? EI_J7 : EI_J56)[coarseIdx(D)];
    }
    else if (letter === 'k') ei = grade >= 4 && grade <= 7 ? EI_K[fi] : 0;
    else if (letter === 'r') ei = EI_R[fi];
    else if (lo >= 0) ei = EI_MNPSU[fi][lo];
    else return null;
    return { es: ei + IT, ei };
  }

  // Δ (ISO 286-1 Table 3) = IT(n) - IT(n-1), and 0 up to 3 mm. Added to ES for K, M, N up to IT8 and for P-ZC up to IT7.
  function delta(grade, D){ return D <= 3 ? 0 : itWidth(D, grade) - itWidth(D, grade - 1); }

  // Hole limits {es, ei} in µm, or null if the class isn't covered (J is IT6-IT8 only; K, M, N are IT4-IT8 only).
  function holeDeviation(letter, grade, D){
    const IT = itWidth(D, grade);
    if (IT === null) return null;
    const fi = fineIdx(D), up = 'CDEFG'.indexOf(letter), lo = 'MNPSU'.indexOf(letter);
    if (letter === 'H') return { es: IT, ei: 0 };
    if (letter === 'JS') return { es: IT/2, ei: -IT/2 };
    if (letter.length !== 1) return null;
    if (up >= 0){ const ei = -ES_CDEFG[fi][up]; return { es: ei + IT, ei }; }
    let es;
    if (letter === 'J'){
      if (grade < 6 || grade > 8) return null;
      es = ES_J678[coarseIdx(D)][grade - 6];
    } else {
      if (grade < 4) return null;                                 // Δ would need IT2
      const eiShaft = letter === 'K' ? EI_K[fi] : letter === 'R' ? EI_R[fi] : lo >= 0 ? EI_MNPSU[fi][lo] : null;
      if (eiShaft === null) return null;
      const kmn = 'KMN'.includes(letter);
      if (kmn && grade > 8) return null;
      es = 0 - eiShaft + (grade <= (kmn ? 8 : 7) ? delta(grade, D) : 0);
      if (letter === 'M' && grade === 6 && D > 250 && D <= 315) es = -9;   // ISO 286-1 Table 3 special case (not -11)
    }
    return { es, ei: es - IT };
  }

  // Limits for a class written as text: 'k6', 'JS7', or SKF's shifted 'r6 + IT6' (whole zone moved up by that IT width).
  // Upper-case letters are holes. Returns {es, ei} or null.
  function classLimits(cls, D){
    const m = /^([A-Za-z]{1,2})(\d+)(?:\s*\+\s*IT(\d+))?$/.exec(cls || '');
    if (!m) return null;
    const hole = m[1] === m[1].toUpperCase();
    const d = (hole ? holeDeviation : shaftDeviation)(m[1], +m[2], D);
    if (!d || !m[3]) return d;
    const shift = itWidth(D, +m[3]);
    return shift === null ? null : { es: d.es + shift, ei: d.ei + shift };
  }

  // ---------- fit at temperature ----------
  const T_REF = 20; // ISO 1 standard reference temperature, °C
  const gapKind = (mn, mx) => mn >= 0 ? 'clearance' : (mx <= 0 ? 'interference' : 'transition');
  // Change in gap (hole growth - shaft growth), µm. aHub/aShaft = mean CTE in µm/m·K; temperatures in °C.
  function gapShift(D, aHub, tHub, aShaft, tShaft){
    return D*1000*(aHub*1e-6*(tHub - T_REF) - aShaft*1e-6*(tShaft - T_REF));
  }

  // ---------- interference fit ----------
  function lameCase(deltaUm, D, Do, Di, Eh, nuh, Es, nus){
    const delta = deltaUm / 1000; // mm
    if (delta <= 0) return { delta: 0, p: 0, sigmaHoop: 0, sigmaVM: 0 };
    const kh = (Do*Do + D*D) / (Do*Do - D*D);
    const ks = Di > 0 ? (D*D + Di*Di) / (D*D - Di*Di) : 1;
    const Ch = kh + nuh, Cs = ks - nus;
    // E in GPa -> N/mm^2 (MPa): 1 GPa = 1000 MPa
    const p = delta / (D * (Ch/(Eh*1000) + Cs/(Es*1000))); // MPa
    const sigmaHoop = p * kh; // MPa, hub hoop stress at bore
    const sigmaVM = Math.sqrt(sigmaHoop*sigmaHoop + sigmaHoop*p + p*p); // plane-stress, sigma_r=-p at bore
    return { delta, p, sigmaHoop, sigmaVM };
  }

  // Drawings specify Ra, but the flattening formula uses Rz (peak-to-valley); Rz ≈ 4×Ra is a planning-level
  // approximation for machined surfaces, not an ISO conversion. Returns the diametral loss of interference, µm.
  const RA_TO_RZ = 4;
  function roughnessLoss(hubRa, shaftRa){ return 0.8 * RA_TO_RZ * (hubRa + shaftRa); }
  // Pressure, stress, axial force and torque for one diametral interference (µm, before roughness loss).
  // o = { interference, rough, D, Do, Di, L, mu, hub, shaft }; hub and shaft are shared-library materials.
  function interferenceFit(o){
    const eff = Math.max(0, o.interference - o.rough);
    const r = lameCase(eff, o.D, o.Do, o.Di, o.hub.E_GPa, o.hub.poisson, o.shaft.E_GPa, o.shaft.poisson);
    const sf = (r.p > 0 && o.hub.yield_MPa) ? o.hub.yield_MPa / r.sigmaVM : null;
    return { eff, p: r.p, vm: r.sigmaVM, hoop: r.sigmaHoop, F: o.mu*r.p*Math.PI*o.D*o.L, T: o.mu*r.p*Math.PI*o.D*o.D*o.L/2, sf };
  }

  // Citation entry for pages that build their reference list from data.
  const source = { label: 'IS 919 (Part 1):1993 / ISO 286-1:1988', url: 'https://law.resource.org/pub/in/bis/S01/is.919.1.1993.pdf',
    domain: 'law.resource.org', backs: 'standard tolerances and fundamental deviations behind the µm limits and run-outs' };

  return { source, IT_MIN, IT_MAX, T_REF, itWidth, shaftDeviation, holeDeviation, classLimits, gapKind, gapShift, lameCase, roughnessLoss, interferenceFit };
})();
