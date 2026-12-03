// Machine Design Guides — Auto / Light / Dark theme toggle wiring (shared by every page and the hub).
//
// Load at the end of <body>:  calculator page <script src="../../assets/js/mdg-theme.js"></script>
//                              hub (index.html) <script src="assets/js/mdg-theme.js"></script>
// Needs the #mdg-theme-toggle button. The synchronous one-line script right after <meta name="viewport">
// stays inline on each page: it applies the saved theme before the styles load, so there is no flash.
// See structure-and-conventions.md ("Dark mode toggle").
(function(){
  var STATES = ['auto','light','dark'];
  var LABELS = {auto:'Auto', light:'Light', dark:'Dark'};
  var btn = document.getElementById('mdg-theme-toggle');
  var root = document.documentElement;
  function current(){
    var t = root.getAttribute('data-theme');
    return (t === 'light' || t === 'dark') ? t : 'auto';
  }
  // Newest saved choice: localStorage (shared by same-origin pages) vs window.name (follows the tab,
  // covers browsers that give each file:// page its own storage). Timestamps decide which is newer.
  function saved(){
    var s = null, t = 0, m;
    try { s = localStorage.getItem('mdg-theme'); t = +localStorage.getItem('mdg-theme-ts') || 0; } catch (e) {}
    m = /^mdg-theme=(auto|light|dark)@(\d+)$/.exec(window.name || '');
    if (m && +m[2] > t) { s = m[1]; }
    return STATES.indexOf(s) > -1 ? s : null;
  }
  function show(state){
    if (state === 'auto') { root.removeAttribute('data-theme'); }
    else { root.setAttribute('data-theme', state); }
    if (btn) { btn.textContent = LABELS[state]; }
  }
  function save(state){
    var ts = Date.now();
    try { localStorage.setItem('mdg-theme', state); localStorage.setItem('mdg-theme-ts', String(ts)); } catch (e) {}
    if (!window.name || /^mdg-theme=/.test(window.name)) { window.name = 'mdg-theme=' + state + '@' + ts; }
  }
  // Re-apply the saved choice when the page is shown from the back/forward cache, when the tab regains
  // focus, or when another tab changes it, so the toggle never shows a stale state.
  function sync(){ var s = saved(); if (s && s !== current()) { show(s); } }
  show(current());
  sync();
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) { sync(); } });
  window.addEventListener('storage', function(e){ if (!e.key || e.key.indexOf('mdg-theme') === 0) { sync(); } });
  if (btn) {
    btn.addEventListener('click', function(){
      var next = STATES[(STATES.indexOf(current()) + 1) % STATES.length];
      show(next);
      save(next);
    });
  }
})();
