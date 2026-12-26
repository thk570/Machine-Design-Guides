// Machine Design Guides — shared parallel-key calculations: DIN 6885-1 sizes, fits and static key strength.
// Plain JS loaded via <script src> (works under file://). Used by Keyways; no DOM code here.
// Sources: see the references on calculators/shaft-connections/keyways.html (ref numbers below are that page's).
window.MDG_KEYWAYS = (function () {
  'use strict';
  // ---------- DIN 6885-1 dimension table (Deep Pattern / "Type A") ----------
  // { dMin, dMax, b, h, t1, t2 } — dMin/dMax bound the shaft-diameter band "over dMin up to and
  // including dMax" (first row includes its own dMin). Source: see ref1.
  const DIN_TABLE = [
    { dMin: 6,   dMax: 8,   b: 2,   h: 2,  t1: 1.2,  t2: 1.0 },
    { dMin: 8,   dMax: 10,  b: 3,   h: 3,  t1: 1.8,  t2: 1.4 },
    { dMin: 10,  dMax: 12,  b: 4,   h: 4,  t1: 2.5,  t2: 1.8 },
    { dMin: 12,  dMax: 17,  b: 5,   h: 5,  t1: 3.0,  t2: 2.3 },
    { dMin: 17,  dMax: 22,  b: 6,   h: 6,  t1: 3.5,  t2: 2.8 },
    { dMin: 22,  dMax: 30,  b: 8,   h: 7,  t1: 4.0,  t2: 3.3 },
    { dMin: 30,  dMax: 38,  b: 10,  h: 8,  t1: 5.0,  t2: 3.3 },
    { dMin: 38,  dMax: 44,  b: 12,  h: 8,  t1: 5.0,  t2: 3.3 },
    { dMin: 44,  dMax: 50,  b: 14,  h: 9,  t1: 5.5,  t2: 3.8 },
    { dMin: 50,  dMax: 58,  b: 16,  h: 10, t1: 6.0,  t2: 4.3 },
    { dMin: 58,  dMax: 65,  b: 18,  h: 11, t1: 7.0,  t2: 4.4 },
    { dMin: 65,  dMax: 75,  b: 20,  h: 12, t1: 7.5,  t2: 4.9 },
    { dMin: 75,  dMax: 85,  b: 22,  h: 14, t1: 9.0,  t2: 5.4 },
    { dMin: 85,  dMax: 95,  b: 25,  h: 14, t1: 9.0,  t2: 5.4 },
    { dMin: 95,  dMax: 110, b: 28,  h: 16, t1: 10.0, t2: 6.4 },
    { dMin: 110, dMax: 130, b: 32,  h: 18, t1: 11.0, t2: 7.4 },
    { dMin: 130, dMax: 150, b: 36,  h: 20, t1: 12.0, t2: 8.4 },
    { dMin: 150, dMax: 170, b: 40,  h: 22, t1: 13.0, t2: 9.4 },
    { dMin: 170, dMax: 200, b: 45,  h: 25, t1: 15.0, t2: 10.4 },
    { dMin: 200, dMax: 230, b: 50,  h: 28, t1: 17.0, t2: 11.4 },
    { dMin: 230, dMax: 260, b: 56,  h: 32, t1: 20.0, t2: 12.4 },
    { dMin: 260, dMax: 290, b: 63,  h: 32, t1: 20.0, t2: 12.4 },
    { dMin: 290, dMax: 330, b: 70,  h: 36, t1: 22.0, t2: 14.4 },
    { dMin: 330, dMax: 380, b: 80,  h: 40, t1: 25.0, t2: 15.4 },
    { dMin: 380, dMax: 440, b: 90,  h: 45, t1: 28.0, t2: 17.4 },
    { dMin: 440, dMax: 500, b: 100, h: 50, t1: 31.0, t2: 19.5 },
  ];

  function findRow(d) {
    for (const row of DIN_TABLE) {
      if (d <= row.dMax) return row;
    }
    return DIN_TABLE[DIN_TABLE.length - 1];
  }
  const FIT_TYPES = {
    sliding: { label: 'Sliding', shaftTol: 'H9', hubTol: 'D10',
      note: 'Sliding — loosest fit, for a hub that slides axially under load (e.g. a sliding gear).' },
    normal:  { label: 'Normal', shaftTol: 'N9', hubTol: 'JS9',
      note: 'Normal — the standard choice for a hub fixed axially and rotationally, with no sliding.' },
    tight:   { label: 'Tight', shaftTol: 'P9', hubTol: 'P9',
      note: 'Tight — light interference both sides, for a permanent assembly with no relative movement.' },
  };

  // Static key check. q = { d mm, T N·m, Sy MPa or null, FS, L mm (optional) }.
  // Returns the DIN row, tangential force F (N), allowables and actual stresses (MPa), minimum lengths (mm) and,
  // when L is given, utilisation as % of allowable. Strength fields are null without a yield strength.
  function keyCheck(q){
    const row = findRow(q.d), F = 2 * q.T * 1000 / q.d;
    const o = { row, F, allowShear: null, allowBearing: null, Lshear: null, Lbearing: null, Lreq: null, governedBy: null };
    if (q.Sy === null || q.Sy === undefined) return o;
    o.allowShear = 0.577 * q.Sy / q.FS;
    o.allowBearing = q.Sy / q.FS;
    o.Lshear = F / (row.b * o.allowShear);
    o.Lbearing = F / ((row.h / 2) * o.allowBearing);
    o.Lreq = Math.max(o.Lshear, o.Lbearing);
    o.governedBy = o.Lbearing >= o.Lshear ? 'bearing' : 'shear';
    if (q.L > 0){
      o.shear = F / (row.b * q.L);
      o.bearing = F / ((row.h / 2) * q.L);
      o.utilShear = (o.shear / o.allowShear) * 100;
      o.utilBearing = (o.bearing / o.allowBearing) * 100;
      o.util = Math.max(o.utilShear, o.utilBearing);
      o.governedBy = o.utilBearing >= o.utilShear ? 'bearing' : 'shear';
    }
    return o;
  }

  return { DIN_TABLE, FIT_TYPES, findRow, keyCheck };
})();
