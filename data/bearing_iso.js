// Machine Design Guides — rolling bearing values used where a bearing has no live SKF data, and for clearance after fitting. Used by Shaft Design Guide.
// Ring tolerances: ISO 492 Normal class, radial bearings (free sample pages of ISO 492:1981 and 1986, standards.iteh.ai). Δdmp / ΔDmp: low limit, high limit 0.
// Radial internal clearance CN (ISO 5753): SKF General Catalog (USA), docs.rs-online.com. Bearing steel CTE: ideal-tek.com data sheet for 100Cr6, 20–100 °C.
// Each table is [d or D up to and including (mm), value(s)]; values in µm.
window.MDG_BEARING_ISO = {
  cte_um_per_mK: 12,
  inner: [[10, -8], [18, -8], [30, -10], [50, -12], [80, -15], [120, -20], [180, -25], [250, -30], [315, -35], [400, -40], [500, -45]],
  width: [[2.5, -40], [50, -120], [80, -150], [120, -200], [180, -250], [250, -300], [315, -350], [400, -400], [500, -450]],
  outer: [[18, -8], [30, -9], [50, -11], [80, -13], [120, -15], [150, -18], [180, -25], [250, -30], [315, -35], [400, -40], [500, -45]],
  // radial clearance CN, [d up to and including, min, max]
  cn: {
    dgbb: [[6, 2, 13], [10, 2, 13], [18, 3, 18], [24, 5, 20], [30, 5, 20], [40, 6, 20], [50, 6, 23], [65, 8, 28], [80, 10, 30], [100, 12, 36], [120, 15, 41], [140, 18, 48], [160, 18, 53], [180, 20, 61], [200, 25, 71], [225, 25, 85], [250, 30, 95], [280, 35, 105], [315, 40, 115], [355, 45, 125], [400, 55, 145], [450, 60, 170], [500, 70, 190]],
    crb: [[24, 20, 45], [30, 20, 45], [40, 25, 50], [50, 30, 60], [65, 40, 70], [80, 40, 75], [100, 50, 85], [120, 50, 90], [140, 60, 105], [160, 70, 120], [180, 75, 125], [200, 90, 145], [225, 105, 165], [250, 110, 175], [280, 125, 195], [315, 130, 205], [355, 145, 225], [400, 190, 280], [450, 210, 310], [500, 220, 330]]
  }
};
