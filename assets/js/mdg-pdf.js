// Machine Design Guides — Save PDF, condensed print and script API (window.mdg).
//
// Shared script (same exception as requests.js), see MDG/structure-and-conventions.md ("Save as PDF").
// Load it at the end of <body>, after the page's own scripts:
//   <script src="../../assets/js/mdg-pdf.js"></script>
//
// Page markup it needs: the #mdg-save-pdf button in the header and the .mdg-print-header block (with
// #mdg-print-date) as the first child of <main>. It adds the "Save compact PDF" button, the PDF-mode CSS
// and the rev to the print header itself.
//
// Buttons
//   Save PDF        full page, browser print dialog (open collapsibles only, auto-fit A4, min zoom 0.65).
//   Save compact PDF  inputs and results only, tighter layout; drops static notes, references, figures,
//                   reference collapsibles (open calculation sections with inputs or tiles stay), the footer
//                   and any card with no inputs or results. Ctrl+P is unchanged.
//
// Script API (console, Playwright, etc.)
//   mdg.page()                      {id, title, category, standard, rev, url}
//   mdg.inputs()                    input descriptors [{key, label, group, unit, type, value, display, visible}]
//   mdg.getState()                  {key: value} for every input (id, or name for radio groups) + page extras
//   await mdg.setState(obj, opts)   sets inputs in key order, fires input/change, waits for the page to update;
//                                   returns {applied, unknown, invalid}. opts.strict: reject on unknown/invalid.
//   mdg.results()                   {page, saved, inputs, tiles, tables, messages} as structured data
//   await mdg.exportPdf(opts)       condensed PDF built in the browser (jsPDF, vendored), no print dialog.
//       opts.filename  default "<page-id>_<YYYY-MM-DD>.pdf"
//       opts.download  default true; false just returns the data
//       opts.output    "blob" (default) | "base64" | "arraybuffer" — adds that field to the result
//       opts.cases     array of states: one PDF with a summary table (varied inputs + result tiles)
//                      followed by each case; the page state is restored afterwards
//       returns {filename, size, blob[, base64 | arrayBuffer]}
//   mdg.print({condensed})          opens the print dialog in full or condensed PDF mode
//
// Page hooks (optional), read at call time:
//   window.mdgPage = {
//     state:   { key: { get: fn, set: fn(value) } },  // state held outside form inputs (e.g. mode pills)
//     results: fn(generic) -> object                  // replace or extend the generic scrape
//   };
// Result tiles: .result(.k/.v), .stat(.label/.value), .tile(.lbl/.val), .kpi(.l/.v).
// Markup hints: data-mdg-result="Title" on a table/element marks it as a result (once any table is marked,
// only marked tables are returned); data-mdg-condensed="drop" | "keep" overrides condensed visibility;
// data-mdg-state="off" excludes an input from get/setState; data-mdg-label="..." overrides an input's label;
// class mdg-diagram drops an explanatory drawing from the compact PDF; data-mdg-print-open on a non-collapsible
// <details> opens it for Ctrl+P (and hides it in Save PDF when closed); .mdg-scroll-capped tables print in full.
//
// Ctrl+P: hides the header and .mdg-no-print, opens every collapsible and restores them afterwards.
(function () {
  'use strict';
  var VERSION = '1.0';
  var script = document.currentScript;
  var BASE = script && script.src ? script.src.replace(/[^\/]*$/, '') : '../../assets/js/';
  var VENDOR = ['vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js', 'vendor/dejavu-sans-subset.js'];

  // ---------- print geometry ----------
  var PAGE_W_MM = 210, PAGE_H_MM = 297, MARGIN_MM = 12;
  var PX_PER_MM = 96 / 25.4;
  var AVAIL_W_PX = (PAGE_W_MM - MARGIN_MM * 2) * PX_PER_MM;
  var AVAIL_H_PX = (PAGE_H_MM - MARGIN_MM * 2) * PX_PER_MM;
  // Legibility floor: a 1-page PDF nobody can read is worse than 2 legible pages.
  var MIN_SCALE = 0.65;

  // ---------- CSS ----------
  var css = [
    // Ctrl+P (plain print): chrome hidden; collapsibles are opened by the beforeprint handler below
    '@media print { .mdg-header, .mdg-no-print { display: none !important; } .mdg-collapsible > summary::before { display: none; }' +
      ' .mdg-scroll-capped { max-height: none !important; overflow: visible !important; } }',
    '@page { size: A4; margin: 12mm; }',
    '.mdg-print-header { display: none; }',
    ':root.mdg-pdf-mode { --mdg-bg: #ffffff; --mdg-surface: #ffffff; --mdg-border: #d0d0cc; --mdg-text: #1c1c1a; --mdg-text-muted: #6b6b64; }',
    'html.mdg-pdf-mode body { background: #ffffff; }',
    // keep backgrounds (diagram lines, band fills, tints) that browsers drop when printing
    'html.mdg-pdf-mode, html.mdg-pdf-mode * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
    'html.mdg-pdf-mode .mdg-header, html.mdg-pdf-mode .mdg-no-print { display: none !important; }',
    'html.mdg-pdf-mode .mdg-collapsible:not([open]), html.mdg-pdf-mode details[data-mdg-print-open]:not([open]) { display: none !important; }',
    'html.mdg-pdf-mode .mdg-scroll-capped { max-height: none !important; overflow: visible !important; }',
    'html.mdg-pdf-mode .mdg-print-header { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem;' +
      ' padding-bottom: 0.5rem; margin-bottom: 0.9rem; border-bottom: 2px solid #1c1c1a; }',
    'html.mdg-pdf-mode .mdg-print-header .mdg-print-title { font-size: 1.05rem; font-weight: 700; color: #1c1c1a; }',
    'html.mdg-pdf-mode .mdg-print-header .mdg-print-title .mdg-print-tag { font-weight: 600; font-size: 0.7rem; color: #6b6b64; margin-left: 0.5rem; }',
    'html.mdg-pdf-mode .mdg-print-header .mdg-print-meta { font-size: 0.72rem; color: #6b6b64; white-space: nowrap; }',
    // condensed
    'html.mdg-condensed .mdg-collapsible:not(.mdg-cond-content), html.mdg-condensed .mdg-footer, html.mdg-condensed .note:not([id]),' +
      ' html.mdg-condensed .lib-note, html.mdg-condensed .ref-list, html.mdg-condensed sup, html.mdg-condensed figure,' +
      ' html.mdg-condensed .diagram-wrap, html.mdg-condensed .mdg-diagram, html.mdg-condensed svg.mdg-svg-diagram, html.mdg-condensed [data-mdg-condensed="drop"],' +
      ' html.mdg-condensed .mdg-cond-drop { display: none !important; }',
    'html.mdg-condensed [data-mdg-condensed="keep"]:not([hidden]) { display: revert !important; }',
    'html.mdg-condensed .mdg-print-header { margin-bottom: 0.4rem; padding-bottom: 0.3rem; }',
    'html.mdg-condensed .mdg-card { padding: 0.35rem 0.6rem; margin-bottom: 0.35rem; border-radius: 4px; }',
    'html.mdg-condensed h2 { font-size: 0.9rem; margin: 0.1rem 0 0.3rem; }',
    'html.mdg-condensed h3 { font-size: 0.8rem; margin: 0.3rem 0 0.2rem; }',
    'html.mdg-condensed .row { gap: 0.3rem 0.8rem; margin-bottom: 0.3rem; }',
    'html.mdg-condensed label { font-size: 0.7rem; margin-bottom: 0.05rem; }',
    'html.mdg-condensed input, html.mdg-condensed select { padding: 0.1rem 0.3rem; font-size: 0.78rem; min-height: 0; }',
    'html.mdg-condensed .note[id] { font-size: 0.72rem; margin: 0.15rem 0; }',
    'html.mdg-condensed table.mdg-table th, html.mdg-condensed table.mdg-table td { padding: 0.12rem 0.35rem; font-size: 0.72rem; }',
    'html.mdg-condensed .result-grid { gap: 0.3rem; margin: 0.2rem 0 0.4rem; }',
    'html.mdg-condensed .result { padding: 0.25rem 0.45rem; }',
    'html.mdg-condensed .result .v { font-size: 0.88rem; }',
    'html.mdg-condensed .warn, html.mdg-condensed .caution { padding: 0.25rem 0.5rem; margin-top: 0.3rem; font-size: 0.72rem; }',
    'html.mdg-condensed hr { margin: 0.3rem 0; }'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.setAttribute('data-mdg', 'pdf');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ---------- helpers ----------
  var SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', k: 'ₖ', l: 'ₗ', m: 'ₘ',
    n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' };
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ' };
  function mapChars(s, map, fallback) {
    var out = '';
    for (var i = 0; i < s.length; i++) { if (!map[s[i]]) return fallback + s; out += map[s[i]]; }
    return out;
  }
  // Clean text of a node: drops citation superscripts, nested form controls, scripts; sub/sup → Unicode.
  function cleanText(node) {
    if (!node) return '';
    var c = node.cloneNode(true);
    c.querySelectorAll('script, style, input, select, textarea, button, .mdg-no-export').forEach(function (n) { n.remove(); });
    c.querySelectorAll('sup').forEach(function (n) {
      if (n.querySelector('a')) n.remove();
      else n.replaceWith(document.createTextNode(mapChars(n.textContent, SUP, '^')));
    });
    c.querySelectorAll('sub').forEach(function (n) { n.replaceWith(document.createTextNode(mapChars(n.textContent, SUB, '_'))); });
    c.querySelectorAll('br').forEach(function (n) { n.replaceWith(document.createTextNode(' ')); });
    return c.textContent.replace(/[   ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function parseNum(s) {
    if (typeof s !== 'string') return null;
    var t = s.replace(/[   \s]/g, '').replace(/[−–]/g, '-').replace(/^\+/, '').replace(/,(?=\d{3}(\D|$))/g, '');
    return /^-?\d+(\.\d+)?([eE]-?\d+)?$/.test(t) ? Number(t) : null;
  }
  function visible(el) { return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }
  function main() { return document.querySelector('main') || document.body; }
  function inHeader(el) { return !!el.closest('.mdg-header'); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function isoDate(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function pageHooks() { return window.mdgPage || {}; }

  // Result tile markup in use across pages: [tile, label, value]
  var TILES = [['.result', '.k', '.v'], ['.stat', '.label', '.value'], ['.tile', '.lbl', '.val'], ['.kpi', '.l', '.v']];
  var TILE_SEL = TILES.map(function (t) { return t[0]; }).join(', ');
  // A collapsible is "content" (a calculation section) if it holds inputs or result tiles, or is marked keep;
  // otherwise it is a reference table, left out of results() and the compact PDF.
  function isContent(d) {
    if (d.getAttribute('data-mdg-condensed') === 'keep') return true;
    if (d.querySelector(TILE_SEL + ', [data-mdg-result]')) return true;
    return Array.prototype.some.call(d.querySelectorAll('input, select, textarea'), function (el) { return el.type !== 'hidden'; });
  }
  function inReference(el) {
    for (var d = el.closest('.mdg-collapsible'); d; d = d.parentElement && d.parentElement.closest('.mdg-collapsible')) {
      if (!isContent(d)) return true;
    }
    return false;
  }

  // ---------- page info ----------
  function page() {
    var file = location.pathname.split('/').pop() || '';
    var strong = document.querySelector('.mdg-header strong');
    var tag = document.querySelector('.mdg-header .mdg-tag');
    var meta = document.querySelector('.mdg-print-header .mdg-print-meta');
    var std = '';
    if (meta) {
      var mc = meta.cloneNode(true);
      mc.querySelectorAll('#mdg-print-date, #mdg-print-rev').forEach(function (n) { n.remove(); });
      std = cleanText(mc).replace(/[\s·]+$/, '');
    }
    var footers = document.querySelectorAll('.mdg-footer');
    var text = footers.length ? footers[footers.length - 1].textContent : document.body.textContent;
    var revs = text.match(/Rev\s+(\d+)/g);
    return {
      id: decodeURIComponent(file.replace(/\.html?$/i, '')),
      title: strong ? strong.textContent.trim() : document.title.split(' — ')[0],
      category: tag ? tag.textContent.trim() : '',
      standard: std,
      rev: revs ? Number(revs[revs.length - 1].replace(/\D/g, '')) : null,
      url: location.href.split('#')[0]
    };
  }

  // ---------- inputs ----------
  function controls() {
    var list = [], seenRadio = {};
    main().querySelectorAll('input, select, textarea').forEach(function (el) {
      if (inHeader(el) || el.getAttribute('data-mdg-state') === 'off') return;
      var type = (el.type || el.tagName).toLowerCase();
      if (/^(button|submit|reset|file|hidden|image)$/.test(type)) return;
      if (type === 'radio') {
        if (!el.name || seenRadio[el.name]) return;
        seenRadio[el.name] = true;
        list.push({ key: el.name, type: 'radio', els: Array.prototype.slice.call(main().querySelectorAll('input[type=radio][name="' + el.name + '"]')) });
        return;
      }
      if (!el.id) return;
      list.push({ key: el.id, type: type, els: [el] });
    });
    return list;
  }
  function readValue(c) {
    var el = c.els[0];
    if (c.type === 'radio') { var on = c.els.filter(function (r) { return r.checked; })[0]; return on ? on.value : null; }
    if (c.type === 'checkbox') return el.checked;
    if (c.type === 'number' || c.type === 'range') return el.value === '' ? null : Number(el.value);
    if (c.type === 'select-multiple') return Array.prototype.filter.call(el.options, function (o) { return o.selected; }).map(function (o) { return o.value; });
    return el.value;
  }
  function labelFor(el) {
    var l = el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
    if (!l) l = el.closest('label');
    if (!l && el.getAttribute('aria-label')) return el.getAttribute('aria-label');
    return l ? cleanText(l) : (el.id || el.name || '');
  }
  function unitFor(el) {
    var row = el.closest('.input-row');
    var u = row && row.querySelector('.unit');
    return u ? cleanText(u) : '';
  }
  function groupFor(el) {
    // nearest preceding heading inside the same card/section, else the card's h2
    var card = el.closest('.mdg-card, details, section') || main();
    var hs = card.querySelectorAll('h2, h3, h4');
    var best = null;
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING || hs[i].contains(el)) best = hs[i];
    }
    if (!best) {
      // collapsible band: the group is its summary text (without the "(optional)" marker)
      var dt = el.closest('details'), sm = dt && dt.querySelector(':scope > summary');
      if (!sm) return '';
      var sc = sm.cloneNode(true);
      sc.querySelectorAll('.opt, .hint, label').forEach(function (n) { n.remove(); });
      return cleanText(sc);
    }
    var bc = best.cloneNode(true);
    bc.querySelectorAll('label').forEach(function (n) { n.remove(); });
    return cleanText(bc);
  }
  function displayValue(c) {
    var el = c.els[0];
    if (c.type === 'radio') {
      var on = c.els.filter(function (r) { return r.checked; })[0];
      if (!on) return '';
      return on.getAttribute('aria-label') ? on.getAttribute('aria-label').replace(/^Use\s+/i, '') : on.value;
    }
    if (c.type === 'checkbox') return el.checked ? 'Yes' : 'No';
    if (c.type === 'select-one' || c.type === 'select-multiple') {
      return Array.prototype.filter.call(el.options, function (o) { return o.selected; }).map(function (o) { return o.textContent.trim(); }).join(', ');
    }
    return el.value;
  }
  function inputs() {
    var out = controls().map(function (c) {
      var el = c.type === 'radio' ? (c.els.filter(function (r) { return r.checked; })[0] || c.els[0]) : c.els[0];
      var label = el.getAttribute('data-mdg-label') ||
        (c.type === 'radio' ? c.key.charAt(0).toUpperCase() + c.key.slice(1).replace(/[-_]/g, ' ') : labelFor(el));
      return { key: c.key, label: label, group: groupFor(el), unit: unitFor(el), type: c.type,
        value: readValue(c), display: displayValue(c), visible: c.els.some(visible), disabled: !!el.disabled };
    });
    var extra = pageHooks().state || {};
    Object.keys(extra).forEach(function (k) {
      var h = extra[k];
      out.push({ key: k, label: h.label || k, group: h.group || '', unit: h.unit || '', type: 'page',
        value: h.get(), display: h.display ? h.display() : String(h.get()), visible: true, disabled: false });
    });
    return out;
  }
  function getState() {
    var s = {};
    controls().forEach(function (c) { s[c.key] = readValue(c); });
    var extra = pageHooks().state || {};
    Object.keys(extra).forEach(function (k) { s[k] = extra[k].get(); });
    return s;
  }
  function fire(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function setOne(c, v) {
    var el = c.els[0];
    if (c.type === 'radio') {
      var r = c.els.filter(function (x) { return x.value === String(v); })[0];
      if (!r) return false;
      r.checked = true; fire(r); r.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true;
    }
    if (c.type === 'checkbox') { el.checked = !!v; fire(el); return true; }
    if (c.type === 'select-one' || c.type === 'select-multiple') {
      var vals = Array.isArray(v) ? v.map(String) : [String(v)];
      var opts = Array.prototype.slice.call(el.options), hit = 0;
      opts.forEach(function (o) {
        var m = vals.indexOf(o.value) >= 0 || vals.some(function (t) { return t.toLowerCase() === o.textContent.trim().toLowerCase(); });
        if (c.type === 'select-one') { if (m && !hit) { el.value = o.value; hit++; } }
        else { o.selected = m; if (m) hit++; }
      });
      if (!hit) return false;
      fire(el); return true;
    }
    if (c.type === 'number' && v !== null && v !== '' && isNaN(Number(v))) return false;
    el.value = v === null || v === undefined ? '' : String(v);
    fire(el); return true;
  }
  function settle() { return wait(0).then(function () { return wait(30); }); }
  function setState(obj, opts) {
    opts = opts || {};
    var byKey = {};
    controls().forEach(function (c) { byKey[c.key] = c; });
    var extra = pageHooks().state || {};
    var res = { applied: [], unknown: [], invalid: [] };
    Object.keys(obj || {}).forEach(function (k) {
      var v = obj[k];
      if (extra[k]) { try { extra[k].set(v); res.applied.push(k); } catch (e) { res.invalid.push(k); } return; }
      // controls can appear/disappear as others change, so look up again if missing
      var c = byKey[k] || controls().filter(function (x) { return x.key === k; })[0];
      if (!c) { res.unknown.push(k); return; }
      (setOne(c, v) ? res.applied : res.invalid).push(k);
    });
    return settle().then(function () {
      if (opts.strict && (res.unknown.length || res.invalid.length)) {
        var err = new Error('mdg.setState: unknown [' + res.unknown.join(', ') + '], invalid [' + res.invalid.join(', ') + ']');
        err.result = res; throw err;
      }
      return res;
    });
  }

  // ---------- results ----------
  function headingBefore(el) {
    var n = el;
    while (n && n !== document.body) {
      var p = n.previousElementSibling;
      while (p) {
        if (/^H[1-4]$/.test(p.tagName)) return cleanText(p);
        var h = p.querySelectorAll && p.querySelectorAll('h1, h2, h3, h4');
        if (h && h.length) return cleanText(h[h.length - 1]);
        p = p.previousElementSibling;
      }
      n = n.parentElement;
      if (n && n.matches('.mdg-card, section, details')) {
        var own = n.querySelector('h2, h3, summary');
        if (!own) return '';
        var oc = own.cloneNode(true);
        oc.querySelectorAll('.opt, .hint, label').forEach(function (x) { x.remove(); });
        return cleanText(oc);
      }
    }
    return '';
  }
  function cellText(td) {
    var r = td.querySelector('input[type=radio], input[type=checkbox]');
    var t = cleanText(td);
    if (r && !t) return r.checked ? '✓' : '';
    return t;
  }
  function tableData(t) {
    // expand header rows (rowspan/colspan) to one name per column
    var headRows = t.tHead ? Array.prototype.slice.call(t.tHead.rows) : [];
    var grid = [];
    headRows.forEach(function (tr, ri) {
      grid[ri] = grid[ri] || [];
      var ci = 0;
      Array.prototype.forEach.call(tr.cells, function (cell) {
        while (grid[ri][ci] !== undefined) ci++;
        var txt = cleanText(cell), rs = cell.rowSpan || 1, cs = cell.colSpan || 1;
        for (var r = 0; r < rs; r++) for (var c = 0; c < cs; c++) {
          grid[ri + r] = grid[ri + r] || [];
          grid[ri + r][ci + c] = txt;
        }
        ci += cs;
      });
    });
    var ncol = grid.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    var columns = [];
    for (var c = 0; c < ncol; c++) {
      var parts = [];
      grid.forEach(function (r) { var v = r[c]; if (v && parts[parts.length - 1] !== v) parts.push(v); });
      columns.push(parts.join(' / '));
    }
    var bodyRows = [];
    Array.prototype.forEach.call(t.tBodies, function (tb) {
      Array.prototype.forEach.call(tb.rows, function (tr) {
        if (!visible(tr)) return;
        var row = [];
        Array.prototype.forEach.call(tr.cells, function (td) {
          row.push(cellText(td));
          for (var k = 1; k < (td.colSpan || 1); k++) row.push('');
        });
        bodyRows.push(row);
      });
    });
    if (!headRows.length && bodyRows.length) { columns = bodyRows[0].map(function (_, i) { return 'Col ' + (i + 1); }); }
    var names = [], used = {};
    columns.forEach(function (n, i) { var k = n || ('Col ' + (i + 1)); if (used[k]) k += ' (' + (++used[k]) + ')'; else used[k] = 1; names.push(k); });
    var records = bodyRows.map(function (r) {
      var o = {};
      names.forEach(function (n, i) { var v = r[i] === undefined ? '' : r[i]; var num = parseNum(v); o[n] = num === null ? v : num; });
      return o;
    });
    return { columns: columns, rows: bodyRows, records: records };
  }
  function genericResults() {
    var m = main();
    var tiles = [];
    TILES.forEach(function (kind) {
      m.querySelectorAll(kind[0]).forEach(function (r) {
        if (!visible(r) || inReference(r)) return;
        var k = r.querySelector(kind[1]), v = r.querySelector(kind[2]);
        if (!k || !v) return;
        var unitEl = v.querySelector('.unit-sm, .unit');
        var unit = unitEl ? cleanText(unitEl) : '';
        var vc = v.cloneNode(true);
        vc.querySelectorAll('.unit-sm, .unit').forEach(function (n) { n.remove(); });
        var text = cleanText(vc), value = parseNum(text);
        if (value === null && !unit) {
          var mm = /^([+\-−]?\d[\d,]*(?:\.\d+)?)\s+([^\d\s].{0,15})$/.exec(text);
          if (mm) { value = parseNum(mm[1]); unit = mm[2]; text = mm[1]; }
        }
        tiles.push({ label: cleanText(k), text: unit ? text + ' ' + unit : text, value: value, unit: unit });
      });
    });
    m.querySelectorAll('[data-mdg-result]:not(table)').forEach(function (el) {
      if (!visible(el) || el.getAttribute('data-mdg-result') === 'off') return;
      var text = el.tagName === 'PRE' ? el.textContent.replace(/\s+$/, '') : cleanText(el);
      if (text) tiles.push({ label: el.getAttribute('data-mdg-result') || headingBefore(el), text: text, value: parseNum(text), unit: '' });
    });
    var all = Array.prototype.slice.call(m.querySelectorAll('table')).filter(function (t) {
      return visible(t) && !inReference(t) && !t.closest('.mdg-footer, [data-mdg-condensed="drop"]') &&
        t.getAttribute('data-mdg-result') !== 'off' && !t.querySelector('input:not([type=radio]):not([type=checkbox]), select');
    });
    var marked = all.filter(function (t) { return t.hasAttribute('data-mdg-result'); });
    var tables = (marked.length ? marked : all).map(function (t) {
      var d = tableData(t);
      d.title = t.getAttribute('data-mdg-result') || headingBefore(t);
      return d;
    }).filter(function (d) { return d.rows.length; });
    var messages = [];
    m.querySelectorAll('.warn, .caution, .ok, .fail, .flag, [data-mdg-message], .note[id]').forEach(function (el) {
      if (!visible(el) || inReference(el) || el.closest('table, .mdg-footer, [data-mdg-condensed="drop"]')) return;
      if (el.parentElement && el.parentElement.closest('.warn, .caution, .ok, .fail, .flag, [data-mdg-message]')) return;
      var text = cleanText(el);
      if (!text || text === '–') return;
      var kind = el.classList.contains('warn') || el.classList.contains('fail') ? 'warning' :
        el.classList.contains('caution') || el.classList.contains('flag') ? 'caution' :
        el.classList.contains('ok') ? 'ok' : 'note';
      if (kind === 'note') { var g = groupFor(el); if (g && !/^\d+\./.test(g)) text = g + ': ' + text; }
      messages.push({ kind: kind, text: text });
    });
    return { tiles: tiles, tables: tables, messages: messages };
  }
  function results() {
    var opened = [];
    main().querySelectorAll('details:not([open])').forEach(function (d) {
      if (isContent(d)) { d.open = true; opened.push(d); }
    });
    var g;
    try { g = genericResults(); } finally { opened.forEach(function (d) { d.open = false; }); }
    var out = { page: page(), saved: new Date().toISOString(), state: getState(), inputs: inputs(),
      tiles: g.tiles, tables: g.tables, messages: g.messages };
    var hook = pageHooks().results;
    if (typeof hook === 'function') {
      var r = hook(out);
      if (r && typeof r === 'object') out = r;
    }
    return out;
  }

  // ---------- print modes ----------
  function markCondensed(on) {
    var m = main();
    m.querySelectorAll('.mdg-cond-drop, .mdg-cond-content').forEach(function (n) { n.classList.remove('mdg-cond-drop', 'mdg-cond-content'); });
    if (!on) return;
    m.querySelectorAll('.mdg-collapsible').forEach(function (d) { if (isContent(d)) d.classList.add('mdg-cond-content'); });
    function counts(el) { return !el.closest('[data-mdg-condensed="drop"], .mdg-collapsible:not([open])') && !inReference(el); }
    Array.prototype.forEach.call(m.children, function (sec) {
      if (sec.classList.contains('mdg-print-header')) return;
      if (sec.getAttribute('data-mdg-condensed') === 'keep') return;
      var hasIn = Array.prototype.some.call(sec.querySelectorAll('input, select, textarea'), function (el) {
        return el.type !== 'hidden' && counts(el);
      });
      var hasOut = Array.prototype.some.call(sec.querySelectorAll(TILE_SEL + ', [data-mdg-result], .warn, .caution, table'), counts);
      if (!hasIn && !hasOut) sec.classList.add('mdg-cond-drop');
    });
  }
  function fillPrintMeta() {
    var d = document.getElementById('mdg-print-date');
    if (d) d.textContent = new Date().toLocaleDateString();
    var meta = document.querySelector('.mdg-print-header .mdg-print-meta');
    if (meta && !document.getElementById('mdg-print-rev')) {
      var s = document.createElement('span');
      s.id = 'mdg-print-rev';
      meta.appendChild(s);
    }
    var rv = document.getElementById('mdg-print-rev');
    var p = page();
    if (rv) rv.textContent = p.rev != null ? ' · Rev ' + p.rev : '';
  }
  var savedTheme;  // data-theme before PDF mode (undefined = not in PDF mode)
  function enterPdfMode(opts) {
    var condensed = !!(opts && opts.condensed);
    var root = document.documentElement;
    // light theme while in PDF mode, so printed backgrounds are never dark; restored on exit
    if (savedTheme === undefined) { savedTheme = root.getAttribute('data-theme'); root.setAttribute('data-theme', 'light'); }
    root.classList.add('mdg-pdf-mode');
    root.classList.toggle('mdg-condensed', condensed);
    markCondensed(condensed);
    fillPrintMeta();
    var m = document.querySelector('main');
    if (!m) return;
    m.style.maxWidth = 'none';
    m.style.margin = '0';
    m.style.zoom = '';
    m.style.width = AVAIL_W_PX + 'px';
    void m.offsetHeight;
    var scale = Math.min(1, AVAIL_H_PX / m.scrollHeight);
    if (scale < MIN_SCALE) scale = MIN_SCALE;
    if (scale < 1) {
      m.style.width = (AVAIL_W_PX / scale) + 'px';
      m.style.zoom = scale;
    }
  }
  function exitPdfMode() {
    var root = document.documentElement;
    root.classList.remove('mdg-pdf-mode', 'mdg-condensed');
    if (savedTheme !== undefined) {
      if (savedTheme === null) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', savedTheme);
      savedTheme = undefined;
    }
    markCondensed(false);
    var m = document.querySelector('main');
    if (m) { m.style.maxWidth = ''; m.style.margin = ''; m.style.width = ''; m.style.zoom = ''; }
  }
  function print(opts) { enterPdfMode(opts); window.print(); }

  // ---------- jsPDF export ----------
  var vendorPromise = null;
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve;
      s.onerror = function () { reject(new Error('mdg.exportPdf: could not load ' + src + ' (is assets/js/vendor/ alongside this page?)')); };
      document.head.appendChild(s);
    });
  }
  function loadVendor() {
    if (window.jspdf && window.MDG_PDF_FONTS) return Promise.resolve();
    if (!vendorPromise) {
      vendorPromise = VENDOR.reduce(function (p, f) { return p.then(function () { return loadScript(BASE + f); }); }, Promise.resolve())
        .catch(function (e) { vendorPromise = null; throw e; });
    }
    return vendorPromise;
  }
  function newDoc() {
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    doc.addFileToVFS('DejaVuSans.ttf', window.MDG_PDF_FONTS.regular);
    doc.addFont('DejaVuSans.ttf', 'DejaVu', 'normal');
    doc.addFileToVFS('DejaVuSans-Bold.ttf', window.MDG_PDF_FONTS.bold);
    doc.addFont('DejaVuSans-Bold.ttf', 'DejaVu', 'bold');
    doc.setFont('DejaVu', 'normal');
    return doc;
  }
  function autoTable(doc, o) {
    if (typeof doc.autoTable === 'function') return doc.autoTable(o);
    return window.autoTable(doc, o);
  }
  var M = MARGIN_MM, PW = PAGE_W_MM, PH = PAGE_H_MM;
  var TBL = { font: 'DejaVu', fontSize: 7.5, cellPadding: 0.9, lineColor: [208, 208, 204], lineWidth: 0.15, textColor: [28, 28, 26], overflow: 'linebreak' };
  var HEAD = { fillColor: [240, 240, 236], textColor: [28, 28, 26], fontStyle: 'bold' };
  function lastY(doc) { return doc.lastAutoTable ? doc.lastAutoTable.finalY : M; }
  function header(doc, p, saved) {
    doc.setFont('DejaVu', 'bold'); doc.setFontSize(12.5); doc.setTextColor(28, 28, 26);
    doc.text(p.title, M, M + 4);
    var tw = doc.getTextWidth(p.title);
    doc.setFont('DejaVu', 'normal'); doc.setFontSize(7.5); doc.setTextColor(107, 107, 100);
    if (p.category) doc.text(p.category, M + tw + 3, M + 4);
    var meta = [p.standard, 'Saved ' + saved, p.rev != null ? 'Rev ' + p.rev : ''].filter(Boolean).join(' · ');
    doc.text(meta, PW - M, M + 4, { align: 'right' });
    doc.setDrawColor(28, 28, 26); doc.setLineWidth(0.5); doc.line(M, M + 6, PW - M, M + 6);
    return M + 9;
  }
  function footer(doc, p) {
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFont('DejaVu', 'normal'); doc.setFontSize(6.5); doc.setTextColor(107, 107, 100);
      doc.text(p.title + ' · ' + p.id + (p.rev != null ? ' · Rev ' + p.rev : '') + ' · condensed export', M, PH - 6);
      doc.text('Page ' + i + ' of ' + n, PW - M, PH - 6, { align: 'right' });
    }
  }
  function sectionTitle(doc, y, txt) {
    if (y > PH - M - 15) { doc.addPage(); y = M; }
    doc.setFont('DejaVu', 'bold'); doc.setFontSize(9); doc.setTextColor(28, 28, 26);
    doc.text(txt, M, y + 3.2);
    return y + 4.5;
  }
  function caseBlock(doc, y, r, label) {
    if (label) {
      doc.setFont('DejaVu', 'bold'); doc.setFontSize(10.5); doc.setTextColor(59, 110, 165);
      doc.text(label, M, y + 3.5); y += 6;
    }
    var ins = r.inputs.filter(function (i) { return i.visible; });
    if (ins.length) {
      y = sectionTitle(doc, y, 'Inputs');
      autoTable(doc, { startY: y, margin: { left: M, right: M, bottom: M + 4 }, styles: TBL, headStyles: HEAD, theme: 'grid',
        head: [['Section', 'Parameter', 'Value', 'Unit']],
        body: ins.map(function (i) { return [i.group, i.label, i.display, i.unit]; }),
        columnStyles: { 0: { cellWidth: 42 }, 2: { cellWidth: 48 }, 3: { cellWidth: 18 } } });
      y = lastY(doc) + 3;
    }
    if (r.tiles.length) {
      y = sectionTitle(doc, y, 'Results');
      autoTable(doc, { startY: y, margin: { left: M, right: M, bottom: M + 4 }, styles: TBL, headStyles: HEAD, theme: 'grid',
        head: [['Result', 'Value']], body: r.tiles.map(function (t) { return [t.label, t.text]; }),
        columnStyles: { 1: { cellWidth: 70 } } });
      y = lastY(doc) + 3;
    }
    r.tables.forEach(function (t) {
      y = sectionTitle(doc, y, t.title || 'Table');
      autoTable(doc, { startY: y, margin: { left: M, right: M, bottom: M + 4 }, styles: TBL, headStyles: HEAD, theme: 'grid',
        head: [t.columns], body: t.rows });
      y = lastY(doc) + 3;
    });
    var msgs = r.messages.filter(function (mm) { return mm.text; });
    if (msgs.length) {
      y = sectionTitle(doc, y, 'Checks and notes');
      var col = { warning: [181, 72, 77], caution: [181, 132, 42], ok: [46, 125, 74], note: [107, 107, 100] };
      autoTable(doc, { startY: y, margin: { left: M, right: M, bottom: M + 4 }, styles: TBL, theme: 'plain',
        body: msgs.map(function (mm) { return [mm.kind, mm.text]; }),
        columnStyles: { 0: { cellWidth: 16, fontStyle: 'bold' } },
        didParseCell: function (d) { if (d.column.index === 0) d.cell.styles.textColor = col[d.cell.raw] || col.note; } });
      y = lastY(doc) + 3;
    }
    return y;
  }
  function summaryBlock(doc, y, runs) {
    // inputs that vary between cases, then every result tile
    var keys = [];
    runs[0].r.inputs.forEach(function (i) { keys.push(i.key); });
    runs.forEach(function (x) { x.r.inputs.forEach(function (i) { if (keys.indexOf(i.key) < 0) keys.push(i.key); }); });
    var lookup = function (x, k) { return x.r.inputs.filter(function (i) { return i.key === k; })[0]; };
    var varied = keys.filter(function (k) {
      var vals = runs.map(function (x) { var i = lookup(x, k); return i ? i.display : ''; });
      return vals.some(function (v) { return v !== vals[0]; });
    });
    var tileLabels = [];
    runs.forEach(function (x) { x.r.tiles.forEach(function (t) { if (tileLabels.indexOf(t.label) < 0) tileLabels.push(t.label); }); });
    var head = ['Case'].concat(varied.map(function (k) {
      var i = runs.map(function (x) { return lookup(x, k); }).filter(Boolean)[0];
      return i.label + (i.unit ? ' (' + i.unit + ')' : '');
    }), tileLabels);
    var body = runs.map(function (x, n) {
      return [String(n + 1)].concat(varied.map(function (k) { var i = lookup(x, k); return i ? i.display : ''; }),
        tileLabels.map(function (l) { var t = x.r.tiles.filter(function (tt) { return tt.label === l; })[0]; return t ? t.text : ''; }));
    });
    y = sectionTitle(doc, y, 'Summary — ' + runs.length + ' cases');
    var wide = head.length > 9;
    autoTable(doc, { startY: y, margin: { left: M, right: M, bottom: M + 4 }, theme: 'grid', head: [head], body: body,
      styles: Object.assign({}, TBL, { fontSize: wide ? 6 : 7 }), headStyles: HEAD, columnStyles: { 0: { cellWidth: 9 } } });
    return lastY(doc) + 3;
  }
  function exportPdf(opts) {
    opts = opts || {};
    var p = page();
    var now = new Date();
    var saved = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    var filename = opts.filename || (p.id + '_' + isoDate(now) + '.pdf');
    if (!/\.pdf$/i.test(filename)) filename += '.pdf';
    return loadVendor().then(function () {
      var cases = Array.isArray(opts.cases) && opts.cases.length ? opts.cases : null;
      if (!cases) return [{ r: results() }];
      var before = getState(), runs = [];
      return cases.reduce(function (pr, st) {
        return pr.then(function () {
          return setState(st).then(function (res) { runs.push({ r: results(), set: res }); });
        });
      }, Promise.resolve()).then(function () { return setState(before); }).then(function () { return runs; });
    }).then(function (runs) {
      var doc = newDoc();
      var y = header(doc, p, saved);
      if (runs.length > 1) {
        y = summaryBlock(doc, y, runs);
        runs.forEach(function (x, n) {
          doc.addPage(); y = header(doc, p, saved);
          var skipped = x.set && (x.set.unknown.length || x.set.invalid.length)
            ? ' (not applied: ' + x.set.unknown.concat(x.set.invalid).join(', ') + ')' : '';
          caseBlock(doc, y, x.r, 'Case ' + (n + 1) + skipped);
        });
      } else {
        caseBlock(doc, y, runs[0].r, '');
      }
      footer(doc, p);
      doc.setProperties({ title: p.title + ' — ' + saved, subject: 'Machine Design Guides condensed export', creator: 'Machine Design Guides' });
      var blob = doc.output('blob');
      var out = { filename: filename, size: blob.size, blob: blob, cases: runs.length };
      if (opts.download !== false) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
      }
      if (opts.output === 'base64') out.base64 = doc.output('datauristring').split(',')[1];
      if (opts.output === 'arraybuffer') out.arrayBuffer = doc.output('arraybuffer');
      return out;
    });
  }

  // ---------- buttons ----------
  var btn = document.getElementById('mdg-save-pdf');
  if (btn) {
    btn.addEventListener('click', function () { print({ condensed: false }); });
    if (!document.getElementById('mdg-save-condensed')) {
      var b2 = document.createElement('button');
      b2.type = 'button'; b2.id = 'mdg-save-condensed';
      b2.className = btn.className;
      b2.setAttribute('aria-label', 'Save inputs and results only as a compact PDF');
      b2.textContent = 'Save compact PDF';
      btn.insertAdjacentElement('afterend', b2);
      b2.addEventListener('click', function () { print({ condensed: true }); });
    }
  }
  // Ctrl+P prints every collapsible (and any details[data-mdg-print-open]) open, then restores them.
  // Save PDF skips this: it sets mdg-pdf-mode first and exports sections as they are on screen.
  var printOpened = [];
  window.addEventListener('beforeprint', function () {
    if (document.documentElement.classList.contains('mdg-pdf-mode')) return;
    main().querySelectorAll('details.mdg-collapsible:not([open]), details[data-mdg-print-open]:not([open])').forEach(function (d) {
      d.open = true; printOpened.push(d);
    });
  });
  window.addEventListener('afterprint', function () {
    printOpened.forEach(function (d) { d.open = false; });
    printOpened = [];
  });
  window.addEventListener('afterprint', exitPdfMode);
  window.addEventListener('focus', function () {
    if (document.documentElement.classList.contains('mdg-pdf-mode')) exitPdfMode();
  });

  window.mdg = {
    version: VERSION,
    page: page, inputs: inputs, getState: getState, setState: setState, results: results,
    exportPdf: exportPdf, print: print, enterPdfMode: enterPdfMode, exitPdfMode: exitPdfMode
  };
  window.__mdgEnterPdfMode = enterPdfMode;  // kept for existing tests/console use
  window.__mdgExitPdfMode = exitPdfMode;
})();

/* Citation numbering (shared). Superscript references are renumbered in order of first appearance among the
   VISIBLE text (hidden panels and tabs are skipped; closed collapsible bands count as visible), so every state reads
   1, 2, 3 … without gaps. Sources cited only in hidden states follow, then uncited sources, each in original order.
   Pages keep their own stable "original" numbers in the markup (href="#refN", id="refN"); this script remembers them in
   data-r and rewrites the visible numbers, link targets, list ids and list order. Idempotent: it only writes when the
   mapping changes, so its own edits never re-trigger it. */
(function () {
  'use strict';
  var timer = null, observer = null;
  function origOf(el, attr, prefixRe) {
    if (el.dataset && el.dataset.r) return +el.dataset.r;
    var m = prefixRe.exec(el.getAttribute(attr) || '');
    if (!m) return null;
    el.dataset.r = m[1];
    return +m[1];
  }
  function isHidden(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var cs = window.getComputedStyle(n);
      if (cs.display === 'none') return true;
      if (cs.visibility === 'hidden' && n === el) return true;
    }
    return false;
  }
  function run() {
    var main = document.querySelector('main') || document.body;
    var anchors = Array.prototype.slice.call(main.querySelectorAll('sup a[href^="#ref"]'));
    var items = Array.prototype.slice.call(main.querySelectorAll('.ref-list li[id^="ref"]'));
    if (!anchors.length || !items.length) return;
    var info = anchors.map(function (a) { return { a: a, o: origOf(a, 'href', /^#ref(\d+)$/), hid: isHidden(a) }; })
                      .filter(function (x) { return x.o != null; });
    var itemOrig = items.map(function (li) { return { li: li, o: origOf(li, 'id', /^ref(\d+)$/) }; })
                        .filter(function (x) { return x.o != null; });
    var map = {}, next = 1, o;
    info.forEach(function (x) { if (!x.hid && !(x.o in map)) map[x.o] = next++; });
    info.forEach(function (x) { if (!(x.o in map)) map[x.o] = next++; });
    itemOrig.slice().sort(function (a, b) { return a.o - b.o; })
            .forEach(function (x) { if (!(x.o in map)) map[x.o] = next++; });
    // compare with the current state; do nothing if already in place
    var changed = info.some(function (x) { return x.a.textContent !== String(map[x.o]) || x.a.getAttribute('href') !== '#ref' + map[x.o]; }) ||
                  itemOrig.some(function (x) { return x.li.id !== 'ref' + map[x.o]; });
    var sups = [];
    info.forEach(function (x) { var s = x.a.parentElement; if (sups.indexOf(s) < 0) sups.push(s); });
    if (!changed) {
      // also verify multi-ref sups are ascending and list order is right
      var okOrder = sups.every(function (s) {
        var ns = Array.prototype.map.call(s.querySelectorAll('a[href^="#ref"]'), function (a) { return +a.textContent; });
        return ns.every(function (v, i) { return i === 0 || ns[i - 1] <= v; });
      });
      var okList = itemOrig.every(function (x, i, arr) {
        return i === 0 || arr[i - 1].li.parentElement !== x.li.parentElement || +arr[i - 1].li.id.slice(3) <= +x.li.id.slice(3);
      });
      if (okOrder && okList) return;
    }
    if (observer) observer.disconnect();
    info.forEach(function (x) { x.a.textContent = String(map[x.o]); x.a.setAttribute('href', '#ref' + map[x.o]); });
    sups.forEach(function (s) {   // ascending, comma separated
      var as = Array.prototype.slice.call(s.querySelectorAll(':scope > a[href^="#ref"]'));
      if (as.length < 2) return;
      as.sort(function (a, b) { return +a.textContent - +b.textContent; });
      while (s.firstChild) s.removeChild(s.firstChild);
      as.forEach(function (a, i) { if (i) s.appendChild(document.createTextNode(',')); s.appendChild(a); });
    });
    itemOrig.forEach(function (x) { x.li.id = 'ref' + map[x.o]; });
    var parents = [];
    itemOrig.forEach(function (x) { if (parents.indexOf(x.li.parentElement) < 0) parents.push(x.li.parentElement); });
    parents.forEach(function (p) {
      itemOrig.filter(function (x) { return x.li.parentElement === p; })
              .sort(function (a, b) { return map[a.o] - map[b.o]; })
              .forEach(function (x) { p.appendChild(x.li); });
    });
    Array.prototype.forEach.call(main.querySelectorAll('[data-rn]'), function (el) {
      var k = +el.getAttribute('data-rn'); if (k in map) el.textContent = String(map[k]);
    });
    arm();
  }
  function schedule() { if (timer) return; timer = setTimeout(function () { timer = null; run(); }, 30); }
  function arm() {
    if (!observer) observer = new MutationObserver(schedule);
    observer.takeRecords();
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
  }
  function start() { run(); arm(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', schedule);
  window.mdgRenumberRefs = run;
})();
