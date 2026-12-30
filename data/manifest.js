// Machine Design Guides — registry of every calculator/page, source of truth for the hub's nav.
// Plain JS (not .json) loaded via a <script> tag rather than fetch(), specifically so index.html
// works by double-clicking it (file://) with no local server — <script src> isn't subject to the
// same-origin/CORS block that fetch() hits under file://. Edit this file to add/update a page.
//
// Keep each page's "description" to about 3 lines on a homepage card (~110-140 characters) — it's
// meant to be a short summary, fully visible, not the page's full feature list. Longer detail belongs
// on the page itself.
window.MDG_MANIFEST = {
  "rev": 65,
  "updated": "2026-12-30",
  "categories": [
    {
      "slug": "fits",
      "title": "Fits",
      "color": "#3b6ea5"
    },
    {
      "slug": "fasteners",
      "title": "Fasteners & Torque",
      "color": "#a5623b"
    },
    {
      "slug": "seals",
      "title": "Seals & O-Rings",
      "color": "#3ba573"
    },
    {
      "slug": "electrical",
      "title": "Electrical",
      "color": "#a53b8f"
    },
    {
      "slug": "materials",
      "title": "Materials",
      "color": "#6b5ba5"
    },
    {
      "slug": "component-libraries",
      "title": "Component Libraries",
      "color": "#5b5b5b"
    },
    {
      "slug": "reference-libraries",
      "title": "Reference Libraries",
      "color": "#5b5b5b"
    },
    {
      "slug": "thermal",
      "title": "Thermal & Fluids",
      "color": "#2b8799"
    },
    {
      "slug": "drawings",
      "title": "Drawings",
      "color": "#a5893b"
    },
    {
      "slug": "shafts",
      "title": "Shafts & Bearings",
      "color": "#5f7f1f"
    }
  ],
  "pages": [
    {
      "id": "material-library",
      "title": "Material Library",
      "category": "reference-libraries",
      "path": "calculators/materials/material-library.html",
      "standard": "MMPDS-14 (hand re-keyed) / datasheets",
      "description": "Density, modulus, strength, thermal and electrical properties by material and grade, basis stated — shared by other calculators.",
      "tags": ["materials", "MMPDS", "properties", "density", "elastic modulus", "yield strength", "CTE", "thermal conductivity", "cost", "compare", "insulating", "polymer", "dielectric strength", "steel", "tool steel", "aluminum", "titanium", "copper"],
      "status": "done",
      "rev": 21
    },
    {
      "id": "equation-library",
      "title": "Equation Library",
      "category": "reference-libraries",
      "path": "calculators/equations/equation-library.html",
      "standard": "Course notes / published references",
      "description": "Engineering equations on cards by topic. Select one for its symbols and units, related forms, assumptions and limitations.",
      "tags": ["equations", "formula", "formulas", "beam", "bending", "deflection", "buckling", "torsion", "stress", "strain", "von Mises", "principal stress", "pressure vessel", "hoop stress", "fatigue", "Goodman", "vibration", "natural frequency", "heat transfer", "conduction", "convection", "thermodynamics", "fluid mechanics", "Bernoulli", "motor", "power"],
      "status": "done",
      "rev": 1
    },
    {
      "id": "supplier-library",
      "title": "Supplier Library",
      "category": "reference-libraries",
      "path": "calculators/components/supplier-library.html",
      "standard": "Supplier homepages",
      "description": "Searchable UK and online suppliers by supply type: fasteners, mechanical, hydraulic and pneumatic, materials, tooling.",
      "tags": ["suppliers", "vendors", "sourcing", "distributor", "fasteners", "bearings", "springs", "seals", "O-rings", "pneumatic", "electrical components", "raw materials", "stockholder", "tooling", "lifting", "plating"],
      "status": "done",
      "rev": 6
    },
    {
      "id": "hardness-converter",
      "title": "Hardness Converter",
      "category": "materials",
      "path": "calculators/materials/hardness-converter.html",
      "standard": "ASTM E140 / ASTM D2240",
      "description": "Convert HRC, HRB, Brinell and Vickers hardness for non-austenitic steel, plus Shore A/D rubber and plastics lookup.",
      "tags": ["hardness", "conversion", "Rockwell", "HRC", "HRB", "Brinell", "HB", "Vickers", "HV", "ASTM E140", "Shore A", "Shore D", "durometer", "ASTM D2240", "steel"],
      "status": "done",
      "rev": 8
    },
    {
      "id": "o-ring-sizing",
      "title": "O-Ring Design",
      "category": "seals",
      "path": "calculators/seals/o-ring-sizing.html",
      "standard": "Metric",
      "description": "Material and cross-section selection, Parker-style groove/gland design for four seal types, and thermal-fit sizing.",
      "tags": ["o-ring", "seal", "metric", "groove", "gland", "elastomer", "working fluid", "thermal expansion", "CTE", "cost"],
      "status": "done",
      "rev": 20
    },
    {
      "id": "iso-6149-ports",
      "title": "ISO 6149-1 Ports",
      "category": "seals",
      "path": "calculators/seals/iso-6149-ports.html",
      "standard": "ISO 6149-1",
      "description": "ISO 6149-1 metric hydraulic port dimensions, M8×1 to M60×2: spotface, tap-drill and thread depths, section drawing and cautions.",
      "tags": ["port", "hydraulic", "ISO 6149", "metric", "spotface", "tap drill", "O-ring boss", "stud end", "M14", "diagnostic"],
      "status": "done",
      "rev": 1
    },
    {
      "id": "hole-basis-fits",
      "title": "Fits (Hole Basis)",
      "category": "fits",
      "path": "calculators/fits-tolerances/hole-basis-fits.html",
      "standard": "ISO 286",
      "description": "Hole-basis fit classes and limit dimensions to ISO 286, plus an interference-fit assembly and press-off force estimate.",
      "tags": ["fit", "tolerance", "ISO 286", "limits", "clearance", "interference", "press fit", "force estimate"],
      "status": "done",
      "rev": 19
    },
    {
      "id": "iso2768-general-tolerances",
      "title": "General Tolerances (ISO 2768-1)",
      "category": "fits",
      "path": "calculators/fits-tolerances/iso2768-general-tolerances.html",
      "standard": "ISO 2768-1",
      "description": "Permissible deviations for untoleranced linear, external radius/chamfer and angular dimensions by ISO 2768-1 class f, m, c or v.",
      "tags": ["general tolerances", "ISO 2768", "ISO 2768-1", "DIN ISO 2768", "untoleranced dimensions", "title block", "linear", "angular", "chamfer", "radius", "fine", "medium", "coarse", "very coarse"],
      "status": "done",
      "rev": 6
    },
    {
      "id": "creepage-clearance",
      "title": "Creepage & Clearance",
      "category": "electrical",
      "path": "calculators/electrical-clearance/creepage-clearance.html",
      "standard": "IEC 60664-1",
      "description": "Minimum clearance and creepage distance for equipment insulation, with altitude and pollution-degree correction.",
      "tags": ["creepage", "clearance", "IEC 60664", "insulation", "pollution degree", "CTI", "overvoltage category", "altitude correction", "substrate material"],
      "status": "done",
      "rev": 9
    },
    {
      "id": "keyways",
      "title": "Keyways & Keys",
      "category": "shafts",
      "path": "calculators/shaft-connections/keyways.html",
      "standard": "DIN 6885-1 / ISO/R 773",
      "description": "Parallel key and keyway sizing by shaft diameter to DIN 6885-1, plus a torque-capacity check for minimum key length.",
      "tags": ["keyway", "key", "shaft", "DIN 6885", "ISO 773", "spline", "torque capacity", "shear stress", "bearing stress", "factor of safety"],
      "status": "done",
      "rev": 16
    },
    {
      "id": "splines-din5480",
      "title": "Involute Splines (DIN 5480)",
      "category": "shafts",
      "path": "calculators/shaft-connections/splines-din5480.html",
      "standard": "DIN 5480-1 / -2 · Machinery's Handbook (stress)",
      "description": "DIN 5480 hub and shaft drawing data with a Pass/Fail stress check, plus a finder for library sizes capable of a given torque.",
      "tags": ["spline", "involute spline", "DIN 5480", "module", "pin diameter", "base tangent", "Wk", "M1", "M2", "profile shift", "flank centred", "shaft connection", "torque capacity", "shear stress", "wear", "size finder", "drawing data"],
      "status": "done",
      "rev": 11
    },
    {
      "id": "shaft-design-guide",
      "title": "Shaft Design Guide",
      "category": "shafts",
      "path": "calculators/shaft-connections/shaft-design-guide.html",
      "standard": "ISO 281 · DIN 5480 · DIN 6885-1 · ISO 286",
      "description": "Lay out a shaft on two bearing positions: yield and fatigue safety, bearing life, deflection, critical speed, fits and tolerance stack.",
      "tags": ["shaft", "shaft design", "stress concentration", "fatigue", "Goodman", "shoulder", "fillet", "undercut", "keyway", "spline", "bearing life", "angular contact", "matched pair", "bearing clearance", "bearing seat", "lock nut", "clamp load", "wave spring", "shaft seal", "spacer", "interference fit", "tolerance stack", "datum", "RSS", "unbalance", "deflection", "critical speed", "flange bolts", "retaining ring groove", "rotor"],
      "status": "done",
      "rev": 5
    },
    {
      "id": "cardan-shaft-bearing-loads",
      "title": "Cardan Shaft Bearing Loads",
      "category": "shafts",
      "path": "calculators/shaft-connections/cardan-shaft-bearing-loads.html",
      "standard": "GWB technical instructions · ISO 281 · ISO 1940-1",
      "description": "Motor bearing loads from a Z or W cardan shaft: GWB radial and slip forces, shaft checks, and duty-cycle bearing and joint life.",
      "tags": ["cardan shaft", "driveshaft", "universal joint", "Hooke's joint", "propshaft", "GWB", "bearing load", "secondary couple", "slip spline", "axial force", "bearing life", "ISO 281", "duty cycle", "unbalance", "motor bearings"],
      "status": "done",
      "rev": 6
    },
    {
      "id": "screw-torque",
      "title": "Screw Torques",
      "category": "fasteners",
      "path": "calculators/fasteners/screw-torque.html",
      "standard": "ISO 898-1 / ISO 3506-1 / NASA/TM-2017-219475 / PEM data",
      "description": "Tightening torque for bolted, PEM clinch-nut and tapped-hole joints, plus clamp load design for the number of screws.",
      "tags": ["screw", "bolt", "torque", "preload", "ISO 898", "ISO 3506", "nyloc", "rivnut", "self-clinching nut", "PEM", "clinch nut", "pullout", "thread stripping", "NASA", "fine pitch", "Stover", "prevailing torque", "all-metal lock nut", "clamp load", "thermal expansion", "preload loss", "CTE", "temperature"],
      "status": "done",
      "rev": 23
    },
    {
      "id": "fastener-library",
      "title": "Fastener Library",
      "category": "component-libraries",
      "path": "calculators/fasteners/fastener-library.html",
      "standard": "ISO 898-1 / ISO 3506-1 / ISO 4762 / ISO 7380-1 / ISO 7380-3 / ISO 10642 / ISO 10664",
      "description": "Metric screw reference, M3–M30: head/drive dimensions, thread geometry, tap drills, holes and strengths, with a 2–3 fastener comparison.",
      "tags": ["fastener", "screw", "bolt", "socket head cap screw", "button head", "countersunk", "low head", "hex head", "flange bolt", "Torx", "hexalobular", "hex key", "property class", "ISO 898", "ISO 3506", "ISO 4762", "ISO 7380", "ISO 10642", "DIN 7984", "ISO 4017", "ISO 4162", "ISO 10664", "clearance hole", "counterbore", "countersink", "tap drill", "fine pitch"],
      "status": "done",
      "rev": 17
    },
    {
      "id": "din76-thread-undercuts",
      "title": "Thread Undercuts (DIN 76)",
      "category": "fasteners",
      "path": "calculators/fasteners/din76-thread-undercuts.html",
      "standard": "DIN 76-1",
      "description": "Thread run-out and undercut reference: pick a size, pitch and relief form for a dimensioned diagram and standard values.",
      "tags": ["DIN 76", "thread undercut", "thread relief", "thread run-out", "groove", "neck", "shaft end", "tapped hole"],
      "status": "done",
      "rev": 12
    },
    {
      "id": "bsp-threads",
      "title": "BSP Pipe Threads",
      "category": "fasteners",
      "path": "calculators/fasteners/bsp-threads.html",
      "standard": "ISO 228-1 / ISO 7-1",
      "description": "BSPP (G) and BSPT (R, Rc, Rp) pipe threads 1/16 to 6: diameters, pitch, drill size, tolerances and mating pairs.",
      "tags": ["BSP", "BSPP", "BSPT", "G thread", "R thread", "Rc", "Rp", "pipe thread", "Whitworth", "ISO 228", "ISO 7-1", "EN 10226", "tap drill"],
      "status": "done",
      "rev": 3
    },
    {
      "id": "hv-cable-sizing",
      "title": "HV Cable Sizing",
      "category": "electrical",
      "path": "calculators/cabling/hv-cable-sizing.html",
      "standard": "IEC 60287-style (internal method)",
      "description": "Screened HV cable current rating with ambient, skin-effect and grouping derating, plus transient overload, conductor life and dimensions.",
      "tags": ["HV cable", "current rating", "ampacity", "derating", "IEC 60287", "traction", "skin effect", "conductor life", "Coroflex", "Radox", "transient overload", "short-circuit", "adiabatic", "IEC 60949"],
      "status": "done",
      "rev": 11
    },
    {
      "id": "busbar-sizing",
      "title": "Busbar Sizing",
      "category": "electrical",
      "path": "calculators/busbars/busbar-sizing.html",
      "standard": "IEC 60943 / IEC 61439-1 (rule-of-thumb method)",
      "description": "Busbar cross-section from target current density, aspect-ratio options, a skin-depth check and a dimensioned diagram.",
      "tags": ["busbar", "current density", "cross section", "aspect ratio", "skin effect", "skin depth", "IEC 60943", "IEC 61439", "copper", "aluminium", "C101", "1350", "6101"],
      "status": "done",
      "rev": 13
    },
    {
      "id": "capacitor-discharge",
      "title": "Capacitor Discharge",
      "category": "electrical",
      "path": "calculators/capacitors/capacitor-discharge.html",
      "standard": "RC discharge (TT electronics Design Tool #4)",
      "description": "Bleed resistor and discharge time for a capacitor, with power, energy, a discharge curve and TT resistor selection.",
      "tags": ["capacitor", "discharge", "bleed resistor", "bleeder", "RC time constant", "DC link", "stored energy", "safe voltage", "TT electronics", "Welwyn", "HV"],
      "status": "done",
      "rev": 6
    },
    {
      "id": "gdt-tightness-guide",
      "title": "GD&T Tightness Guide",
      "category": "fits",
      "path": "calculators/gdt/gdt-tightness-guide.html",
      "standard": "ASME Y14.5-2018 / ISO 1101:2017",
      "description": "Achievability of each GD&T characteristic — tolerance band, typical processes and relative cost — plus a characteristic dictionary.",
      "tags": ["GD&T", "geometric tolerancing", "ASME Y14.5", "ISO 1101", "position", "flatness", "circularity", "cylindricity", "profile", "angularity", "perpendicularity", "parallelism", "concentricity", "symmetry", "runout", "achievability", "process capability", "dictionary", "tolerance zone", "datum", "MMC"],
      "status": "done",
      "rev": 11
    },
    {
      "id": "thermal-expansion",
      "title": "Thermal Expansion",
      "category": "thermal",
      "path": "calculators/thermal/thermal-expansion.html",
      "standard": "ASTM E228 (CTE basis)",
      "description": "Size at one or two temperatures with a size-vs-temperature plot, restrained stress, required-temperature solver and optional second material.",
      "tags": ["thermal expansion", "CTE", "linear expansion", "temperature", "shrink fit", "differential expansion", "ASTM E228", "material comparison", "thermal stress"],
      "status": "done",
      "rev": 13
    },
    {
      "id": "pipe-pressure-drop",
      "title": "Pipe Pressure Drop",
      "category": "thermal",
      "path": "calculators/thermal/pipe-pressure-drop.html",
      "standard": "Darcy–Weisbach · Swamee–Jain",
      "description": "Pressure drop, velocity and Reynolds number for liquid flow in round, rectangular and annular ducts, with ΣK by fitting count.",
      "tags": ["pressure drop", "pipe flow", "Darcy-Weisbach", "Swamee-Jain", "friction factor", "Reynolds number", "head loss", "minor losses", "fittings", "hydraulic diameter", "rectangular duct", "annulus", "coolant", "ethylene glycol", "propylene glycol", "water", "hydraulic oil", "ATF", "gear oil", "viscosity", "ASTM D341"],
      "status": "done",
      "rev": 10
    },
    {
      "id": "bearing-library",
      "title": "Bearing Library",
      "category": "component-libraries",
      "path": "calculators/components/bearing-library.html",
      "standard": "SKF catalogue data · ISO 15 / ISO 104 / ISO 281",
      "description": "SKF bearings d 10–130 mm: deep groove, cylindrical roller, angular contact, four-point and thrust — dimensions, ratings, speeds, seat fits.",
      "tags": ["bearing", "rolling bearing", "SKF", "deep groove", "cylindrical roller", "angular contact", "four-point contact", "thrust bearing", "load rating", "limiting speed", "abutment", "2RS", "2Z", "COTS"],
      "status": "done",
      "rev": 14
    },
    {
      "id": "clinch-nut-library",
      "title": "Clinch Nut Library",
      "category": "component-libraries",
      "path": "calculators/components/clinch-nut-library.html",
      "standard": "PEM catalogue data",
      "description": "PEM metric self-clinching nuts M2–M12: axial strength and mating-screw tightening torque by screw class.",
      "tags": ["clinch nut", "self-clinching nut", "PEM", "PennEngineering", "sheet metal", "axial strength", "tightening torque", "COTS"],
      "status": "done",
      "rev": 2
    },
    {
      "id": "driveshaft-library",
      "title": "Driveshaft Library",
      "category": "component-libraries",
      "path": "calculators/components/driveshaft-library.html",
      "standard": "Manufacturers' catalogue data · GWB (Release 05/2022)",
      "description": "Industrial cardan shafts: torque ratings, joint angle, flange, length, mass, inertia and stiffness. GWB series 390–687/688.",
      "tags": ["driveshaft", "cardan shaft", "universal joint", "propshaft", "GWB", "Dana", "Spicer", "length compensation", "slip spline", "flange", "COTS"],
      "status": "done",
      "rev": 8
    },
    {
      "id": "wave-spring-library",
      "title": "Wave Spring Library",
      "category": "component-libraries",
      "path": "calculators/components/wave-spring-library.html",
      "standard": "Smalley catalogue data",
      "description": "Smalley metric wave springs by housing bore, with load at your installed height range, a linear-range check and a stress check.",
      "tags": ["wave spring", "Smalley", "bearing preload", "crest-to-crest", "nested", "single turn", "spring rate", "work height", "COTS"],
      "status": "done",
      "rev": 16
    },
    {
      "id": "retaining-ring-library",
      "title": "Retaining Ring Library",
      "category": "component-libraries",
      "path": "calculators/components/retaining-ring-library.html",
      "standard": "Smalley catalogue data · DIN 471/472",
      "description": "Smalley metric retaining rings by shaft or housing diameter, with thrust capacity, edge margin and groove checks.",
      "tags": ["retaining ring", "circlip", "snap ring", "Spirolox", "Smalley", "DIN 471", "DIN 472", "groove", "thrust load", "COTS"],
      "status": "done",
      "rev": 7
    },
    {
      "id": "locknut-library",
      "title": "Lock Nut Library",
      "category": "component-libraries",
      "path": "calculators/components/locknut-library.html",
      "standard": "SKF catalogue data · ISO 2982-2 / DIN 981",
      "description": "SKF KM, KMFE and KMT lock nut library, M10–M60, with MB lock washers, shaft-slot size, 6g shaft thread limits and axial load capacity.",
      "tags": ["lock nut", "locknut", "KM", "KMFE", "KMT", "MB", "lock washer", "SKF", "shaft nut", "bearing retention", "DIN 981", "COTS"],
      "status": "done",
      "rev": 14
    },
    {
      "id": "shaft-seal-library",
      "title": "Shaft Seal Library",
      "category": "component-libraries",
      "path": "calculators/seals/shaft-seal-library.html",
      "standard": "SKF catalogue data · ISO 6194-1 / DIN 3760",
      "description": "SKF radial shaft seals for 10–60 mm shafts, filtered by size, design, lip material, temperature and lip speed, with shaft finish and lead-in chamfer sizes.",
      "tags": ["shaft seal", "radial shaft seal", "rotary seal", "oil seal", "lip seal", "SKF", "HMS5", "HMSA10", "CRW1", "NBR", "FKM", "DIN 3760", "ISO 6194", "COTS"],
      "status": "done",
      "rev": 13
    },
    {
      "id": "fluid-library",
      "title": "Fluid Library",
      "category": "reference-libraries",
      "path": "calculators/thermal/fluid-library.html",
      "standard": "Datasheet values · ASTM D341",
      "description": "Density and viscosity of water, glycol mixes and oils at any temperature, with property plots and sources.",
      "tags": ["fluid", "coolant", "glycol", "ethylene glycol", "propylene glycol", "water", "oil", "hydraulic oil", "ATF", "gear oil", "viscosity", "density", "ISO VG"],
      "status": "done",
      "rev": 2
    },
    {
      "id": "drawing-notes-library",
      "title": "Drawing Notes Library",
      "category": "reference-libraries",
      "path": "calculators/drawing-notes/drawing-notes-library.html",
      "standard": "BS 8888 style · internal drawing notes",
      "description": "Copy-ready drawing notes by process, with types, comments, applicable materials and cost. Search by phrase, keyword or material.",
      "tags": ["drawing notes", "notes", "drawing", "BS 8888", "coating", "anodise", "plating", "heat treatment", "NDT", "part marking", "engraving", "casting", "3D printing", "VPI", "composites", "laminations", "magnets", "pressure test", "e-coat", "laser cutting", "welding"],
      "status": "done",
      "rev": 10
    },
    {
      "id": "drawing-notes-generator",
      "title": "Drawing Notes Generator",
      "category": "drawings",
      "path": "calculators/drawing-notes/drawing-notes-generator.html",
      "standard": "BS 8888 style · Drawing Notes Library",
      "description": "Build a drawing notes block from a standard template or material and process choices, fill values, drag to order, and copy for CAD.",
      "tags": ["drawing notes", "notes", "drawing", "generator", "BS 8888", "CAD", "process", "part marking", "polymer", "3D printing", "template"],
      "status": "done",
      "rev": 8
    }
  ]
};
