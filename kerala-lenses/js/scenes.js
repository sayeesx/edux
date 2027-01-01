/* Scenes: every drawing on the lesson stage (1600 x 900 SVG).
   All drawing state lives in Scenes.S; render() turns S into SVG every frame,
   so the GSAP timeline and the learner's buttons only ever change numbers.
   Language labels come from window.I18N (English or Malayalam). */
(function () {
  const I = window.I18N || {};
  const IS_ML = I.lang === 'ml';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('svg');
  const CHALK = '#F2C14E', PAPER = '#ECE4CE', CYAN = '#7FD1E8', CORAL = '#F28C6B';
  const AXIS_Y = 480, LENS_X = 800, F_PX = 160, HO = 64, PX_PER_CM = 8;

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, attrs) {
    const t = el('text', Object.assign({ x, y }, attrs), parent);
    t.textContent = str;
    return t;
  }
  /* word-wrap into centered or left-aligned tspans; works for Malayalam too */
  function wrapText(parent, x, y, str, maxChars, lineH, attrs) {
    const t = el('text', Object.assign({ x, y }, attrs), parent);
    const words = String(str).split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? cur + ' ' + w : w;
      if (next.length > maxChars && cur) { lines.push(cur); cur = w; }
      else cur = next;
    }
    if (cur) lines.push(cur);
    lines.forEach((ln, i) => {
      const ts = el('tspan', { x, dy: i === 0 ? 0 : lineH }, t);
      ts.textContent = ln;
    });
    return { el: t, lines: lines.length };
  }
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtNum = (v, signed) => {
    const r = Math.round(v * 10) / 10;
    const s = Math.abs(r - Math.round(r)) < 0.05 ? String(Math.round(r)) : r.toFixed(1);
    if (r < 0) return '\u2212' + s.substr(0);
    return (signed ? '+' : '') + s;
  };

  /* ---------- defs ---------- */
  const defs = el('defs', null, svg);
  defs.innerHTML = `
    <linearGradient id="gStage" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#091221"/><stop offset=".55" stop-color="#0C1830"/><stop offset="1" stop-color="#0A1426"/>
    </linearGradient>
    <radialGradient id="gGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#3E7CB1" stop-opacity=".28"/><stop offset="1" stop-color="#3E7CB1" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gLens" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#CFEFFF" stop-opacity=".36"/><stop offset=".5" stop-color="#8FCBE8" stop-opacity=".16"/><stop offset="1" stop-color="#BFE6F2" stop-opacity=".30"/>
    </linearGradient>
    <linearGradient id="gPaper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F6F0E1"/><stop offset="1" stop-color="#E7DDC4"/>
    </linearGradient>
    <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFE29A"/><stop offset="1" stop-color="#E8A93B"/>
    </linearGradient>
    <pattern id="pGrid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56 0H0V56" fill="none" stroke="rgba(255,255,255,.045)" stroke-width="1"/>
    </pattern>
    <marker id="arrowGold" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" fill="#FFD46E"/>
    </marker>
    <marker id="arrowCyan" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" fill="#7FD1E8"/>
    </marker>`;

  function board(g) {
    el('rect', { width: 1600, height: 900, fill: 'url(#gStage)' }, g);
    el('rect', { width: 1600, height: 900, fill: 'url(#pGrid)' }, g);
  }

  /* ---------- shared lens shapes ---------- */
  function convexLens(parent, cx, cy, half, bulge) {
    const path = `M${cx} ${cy - half}Q${cx + bulge * 2.15} ${cy} ${cx} ${cy + half}Q${cx - bulge * 2.15} ${cy} ${cx} ${cy - half}Z`;
    const g = el('g', null, parent);
    el('path', { d: path, fill: 'url(#gLens)', stroke: '#BFE6F2', 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
    el('path', { d: `M${cx - bulge * 0.36} ${cy - half * 0.62}Q${cx - bulge * 0.86} ${cy} ${cx - bulge * 0.36} ${cy + half * 0.62}`, fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    return g;
  }
  function concaveLens(parent, cx, cy, half, edge) {
    const path = `M${cx - edge} ${cy - half}L${cx + edge} ${cy - half}Q${cx - edge * 0.55} ${cy} ${cx + edge} ${cy + half}L${cx - edge} ${cy + half}Q${cx + edge * 0.55} ${cy} ${cx - edge} ${cy - half}Z`;
    const g = el('g', null, parent);
    el('path', { d: path, fill: 'url(#gLens)', stroke: '#BFE6F2', 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
    el('path', { d: `M${cx - edge - 12} ${cy - half * 0.7}L${cx - edge - 12} ${cy - half * 0.1}`, fill: 'none', stroke: 'rgba(255,255,255,.5)', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    return g;
  }
  function upArrow(x, yTip, yBase, color, w) {
    el('line', { x1: x, y1: yBase, x2: x, y2: yTip + 12, stroke: color, 'stroke-width': w || 6, 'stroke-linecap': 'round' }, arguments[5]);
    el('polygon', { points: `${x - 11},${yTip + 16} ${x + 11},${yTip + 16} ${x},${yTip}`, fill: color }, arguments[5]);
  }
  function downArrow(x, yTip, yBase, color, w, parent) {
    el('line', { x1: x, y1: yBase, x2: x, y2: yTip - 12, stroke: color, 'stroke-width': w || 6, 'stroke-linecap': 'round' }, parent);
    el('polygon', { points: `${x - 11},${yTip - 16} ${x + 11},${yTip - 16} ${x},${yTip}`, fill: color }, parent);
  }

  /* ================= SCENE 1: the magnifying glass ================= */
  const intro = el('g', { id: 'sc-intro' }, svg);
  board(intro);
  el('ellipse', { cx: 1180, cy: 430, rx: 520, ry: 420, fill: 'url(#gGlow)' }, intro);

  const introKicker = text(intro, 112, 150, I.introKicker || '', { class: 'sans', 'font-size': 26, fill: '#8FA6C4', 'letter-spacing': 1 });
  const introTitle = text(intro, 106, 282, I.introTitle || '', { class: 'hand', 'font-size': IS_ML ? 114 : 132, fill: CHALK });
  const introSub = text(intro, 114, 358, I.introSub || '', { class: 'sans', 'font-size': 50, fill: PAPER, opacity: 0.92 });
  const introRule = el('path', { d: 'M114 392 Q300 380 560 388', fill: 'none', stroke: CHALK, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.55, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, intro);

  const introChips = [I.introChip1, I.introChip2, I.introChip3].map((s, i) => {
    const g = el('g', { opacity: 0 }, intro);
    const x = 114, y = 452 + i * 86;
    el('rect', { x, y, width: 410, height: 62, rx: 16, fill: 'rgba(255,255,255,.045)', stroke: 'rgba(236,228,206,.2)', 'stroke-width': 2 }, g);
    el('circle', { cx: x + 34, cy: y + 31, r: 7, fill: CHALK }, g);
    text(g, x + 60, y + 41, s || '', { class: 'sans', 'font-size': 30, fill: PAPER, 'font-weight': 600 });
    return g;
  });
  const bendDemo = el('g', { opacity: 0 }, intro);
  el('rect', { x: 112, y: 724, width: IS_ML ? 700 : 560, height: 112, rx: 18, fill: 'rgba(127,209,232,.07)', stroke: 'rgba(127,209,232,.25)', 'stroke-width': 2 }, bendDemo);
  (function () {
    const lx = 300, ly = 780;
    el('path', { d: `M${lx} ${ly - 32}Q${lx + 30} ${ly} ${lx} ${ly + 32}Q${lx - 30} ${ly} ${lx} ${ly - 32}Z`, fill: 'url(#gLens)', stroke: '#BFE6F2', 'stroke-width': 3 }, bendDemo);
    el('path', { d: `M160 ${ly - 12}L${lx} ${ly - 12}L${lx + 230} ${ly + 12}`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'marker-end': 'url(#arrowGold)' }, bendDemo);
    el('circle', { cx: lx + 230, cy: ly + 12, r: 5, fill: CHALK }, bendDemo);
    text(bendDemo, IS_ML ? 344 : 360, 748, I.hookAnswer || '', { class: 'sans', 'font-size': IS_ML ? 23 : 24, fill: CHALK });
  })();

  /* page + magnifier on the right */
  const pageG = el('g', { transform: 'rotate(-4 1190 470)' }, intro);
  el('rect', { x: 900, y: 150, width: 600, height: 660, rx: 26, fill: 'url(#gPaper)', stroke: 'rgba(0,0,0,.18)', 'stroke-width': 2 }, pageG);
  el('rect', { x: 900, y: 150, width: 600, height: 660, rx: 26, fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 3 }, pageG);
  (function () {
    const r = rng(5);
    for (let i = 0; i < 10; i++) {
      const y = 230 + i * 50;
      const w = i === 5 ? 170 : 300 + r() * 190;
      el('rect', { x: 966, y, width: w, height: 13, rx: 6.5, fill: 'rgba(40,52,70,.20)' }, pageG);
    }
    // the word the magnifier enlarges (small version on the page)
    text(pageG, 966, 492, 'LIGHT', { class: 'sans', 'font-size': 38, 'font-weight': 600, fill: '#283446', 'letter-spacing': 6 });
  })();
  const magnifier = el('g', null, intro);
  (function () {
    const cx = 1216, cy = 468, r = 168;
    el('circle', { cx: cx + 10, cy: cy + 14, r, fill: 'rgba(5,10,20,.35)' }, magnifier);
    const cp = el('clipPath', { id: 'magClip' }, defs);
    el('circle', { cx, cy, r }, cp);
    const inside = el('g', { 'clip-path': 'url(#magClip)' }, magnifier);
    el('circle', { cx, cy, r, fill: '#FBF7EC' }, inside);
    text(inside, cx, cy + 44, 'LIGHT', { class: 'sans', 'font-size': 112, 'font-weight': 600, fill: '#22304A', 'text-anchor': 'middle', 'letter-spacing': 8 });
    el('circle', { cx, cy, r, fill: 'rgba(160,215,240,.18)' }, magnifier);
    el('circle', { cx, cy, r, fill: 'none', stroke: '#C9A227', 'stroke-width': 16 }, magnifier);
    el('circle', { cx, cy, r: r - 16, fill: 'none', stroke: 'rgba(255,255,255,.5)', 'stroke-width': 3 }, magnifier);
    el('path', { d: `M${cx + r * 0.72} ${cy + r * 0.72}L${cx + r * 0.72 + 128} ${cy + r * 0.72 + 128}`, stroke: '#7A5A16', 'stroke-width': 34, 'stroke-linecap': 'round' }, magnifier);
    el('path', { d: `M${cx + r * 0.72 + 8} ${cy + r * 0.72 + 8}L${cx + r * 0.72 + 122} ${cy + r * 0.72 + 122}`, stroke: '#B98A28', 'stroke-width': 12, 'stroke-linecap': 'round' }, magnifier);
  })();

  /* ================= SCENE 2: two shapes of lens ================= */
  const shapes = el('g', { id: 'sc-shapes', opacity: 0, visibility: 'hidden' }, svg);
  board(shapes);
  text(shapes, 80, 104, I.chShapesTitle || '', { class: 'sans', 'font-size': 42, 'font-weight': 600, fill: PAPER });
  text(shapes, 80, 142, I.chShapesSub || '', { class: 'sans', 'font-size': 24, fill: '#8FA6C4' });

  /* --- convex panel (left) --- */
  const convexGroup = el('g', null, shapes);
  el('rect', { x: 64, y: 176, width: 704, height: 644, rx: 26, fill: 'rgba(255,255,255,.035)', stroke: 'rgba(236,228,206,.10)', 'stroke-width': 2 }, convexGroup);
  const convexFrame = el('rect', { x: 64, y: 176, width: 704, height: 644, rx: 26, fill: 'none', stroke: CHALK, 'stroke-width': 4, opacity: 0 }, convexGroup);
  const convexName = text(convexGroup, 416, 244, I.lensConvex || '', { class: 'hand', 'font-size': 50, fill: CHALK, 'text-anchor': 'middle' });
  const convexSub = text(convexGroup, 416, 284, I.lensConverging || '', { class: 'sans', 'font-size': 25, fill: PAPER, 'text-anchor': 'middle' });
  const convexTag = text(convexGroup, 416, 322, I.lensConvexTag || '', { class: 'sans', 'font-size': 22, fill: '#9FB3C8', 'text-anchor': 'middle' });
  const CCX = 420, CCY = 510, CHALF = 138;
  const convexLensG = convexLens(convexGroup, CCX, CCY, CHALF, 54);
  const convexRays = [
    el('path', { d: `M128 ${CCY - 68}L${CCX} ${CCY - 68}L${CCX + 186} ${CCY}L${CCX + 322} ${CCY + 50}`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'marker-end': 'url(#arrowGold)' }, convexGroup),
    el('path', { d: `M128 ${CCY}L${CCX + 324} ${CCY}`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4.5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'marker-end': 'url(#arrowGold)' }, convexGroup),
    el('path', { d: `M128 ${CCY + 68}L${CCX} ${CCY + 68}L${CCX + 186} ${CCY}L${CCX + 322} ${CCY - 50}`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'marker-end': 'url(#arrowGold)' }, convexGroup)
  ];
  const convexFocus = el('circle', { cx: CCX + 186, cy: CCY, r: 9, fill: CHALK, opacity: 0 }, convexGroup);
  const convexFocusLabel = text(convexGroup, CCX + 186, CCY + 168, I.lensFocusF || '', { class: 'hand', 'font-size': 32, fill: PAPER, 'text-anchor': 'middle', opacity: 0 });
  const convexFocusRing = el('circle', { cx: CCX + 186, cy: CCY, r: 26, fill: 'none', stroke: CHALK, 'stroke-width': 2.5, 'stroke-dasharray': '4 7', opacity: 0 }, convexGroup);
  const convexShapeTip = el('g', { opacity: 0 }, convexGroup);
  el('ellipse', { cx: CCX, cy: CCY, rx: 50, ry: 120, fill: 'rgba(242,193,78,.14)' }, convexShapeTip);

  /* --- concave panel (right) --- */
  const concaveGroup = el('g', null, shapes);
  el('rect', { x: 832, y: 176, width: 704, height: 644, rx: 26, fill: 'rgba(255,255,255,.035)', stroke: 'rgba(236,228,206,.10)', 'stroke-width': 2 }, concaveGroup);
  const concaveFrame = el('rect', { x: 832, y: 176, width: 704, height: 644, rx: 26, fill: 'none', stroke: CYAN, 'stroke-width': 4, opacity: 0 }, concaveGroup);
  const concaveName = text(concaveGroup, 1184, 244, I.lensConcave || '', { class: 'hand', 'font-size': 50, fill: CYAN, 'text-anchor': 'middle' });
  const concaveSub = text(concaveGroup, 1184, 284, I.lensDiverging || '', { class: 'sans', 'font-size': 25, fill: PAPER, 'text-anchor': 'middle' });
  const concaveTag = text(concaveGroup, 1184, 322, I.lensConcaveTag || '', { class: 'sans', 'font-size': 22, fill: '#9FB3C8', 'text-anchor': 'middle' });
  const CCX2 = 1140, CCY2 = 510, CF2 = 186;
  const concaveLensG = concaveLens(concaveGroup, CCX2, CCY2, CHALF, 42);
  const concaveVirt = [
    el('path', { d: `M${CCX2 - CF2} ${CCY2}L${CCX2} ${CCY2 - 68}L${CCX2 - CF2 - 36} ${CCY2 + 68 * 36 / CF2}`, fill: 'none', stroke: CYAN, 'stroke-width': 3, 'stroke-dasharray': '7 8', 'stroke-linecap': 'round', opacity: 0.85 }, concaveGroup),
    el('path', { d: `M${CCX2 - CF2} ${CCY2}L${CCX2} ${CCY2 + 68}L${CCX2 - CF2 - 36} ${CCY2 - 68 * 36 / CF2}`, fill: 'none', stroke: CYAN, 'stroke-width': 3, 'stroke-dasharray': '7 8', 'stroke-linecap': 'round', opacity: 0.85 }, concaveGroup)
  ];
  const half = 68, reach = 300, spread = half * reach / CF2;
  const concaveRays = [
    el('path', { d: `M892 ${CCY2 - half}L${CCX2} ${CCY2 - half}L${CCX2 + reach} ${CCY2 - half - spread}`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'marker-end': 'url(#arrowGold)' }, concaveGroup),
    el('path', { d: `M892 ${CCY2}L${CCX2 + reach} ${CCY2}`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4.5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'marker-end': 'url(#arrowGold)' }, concaveGroup),
    el('path', { d: `M892 ${CCY2 + half}L${CCX2} ${CCY2 + half}L${CCX2 + reach} ${CCY2 + half + spread}`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'marker-end': 'url(#arrowGold)' }, concaveGroup)
  ];
  const concaveFocus = el('circle', { cx: CCX2 - CF2, cy: CCY2, r: 9, fill: CYAN, opacity: 0 }, concaveGroup);
  const concaveFocusRing = el('circle', { cx: CCX2 - CF2, cy: CCY2, r: 26, fill: 'none', stroke: CYAN, 'stroke-width': 2.5, 'stroke-dasharray': '4 7', opacity: 0 }, concaveGroup);
  const concaveFocusLabel = text(concaveGroup, 876, CCY2 + 168, I.lensVirtualF || '', { class: 'hand', 'font-size': 32, fill: PAPER, 'text-anchor': 'start', opacity: 0 });

  /* ================= SCENE 3: reading a ray diagram ================= */
  const diagram = el('g', { id: 'sc-diagram', opacity: 0, visibility: 'hidden' }, svg);
  board(diagram);
  el('ellipse', { cx: 800, cy: 470, rx: 640, ry: 360, fill: 'url(#gGlow)', opacity: 0.7 }, diagram);
  const diagTitle = text(diagram, 80, 104, I.chDiagramTitle || '', { class: 'sans', 'font-size': 42, 'font-weight': 600, fill: PAPER });
  text(diagram, 80, 142, I.chDiagramSub || '', { class: 'sans', 'font-size': 24, fill: '#8FA6C4' });

  const DX = 800, DY = 470, DF = 170, DHALF = 176;
  const diagLens = convexLens(diagram, DX, DY, DHALF, 48);
  const diagAxis = el('line', { x1: 180, y1: DY, x2: 1420, y2: DY, stroke: 'rgba(236,228,206,.55)', 'stroke-width': 3, pathLength: 1, stroke: '#ECE4CE', 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, diagram);
  const axisEnds = [
    el('polygon', { points: `180,${DY - 8} 164,${DY} 180,${DY + 8}`, fill: 'rgba(236,228,206,.55)', opacity: 0 }, diagram),
    el('polygon', { points: `1420,${DY - 8} 1436,${DY} 1420,${DY + 8}`, fill: 'rgba(236,228,206,.55)', opacity: 0 }, diagram)
  ];
  const axisLabel = text(diagram, 250, DY - 22, I.diagAxis || '', { class: 'sans', 'font-size': 25, fill: '#A9BBD0', opacity: 0 });

  /* ray through O */
  const rayO = el('path', { d: `M360 650L${DX} ${DY}L1240 290`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4.5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, 'marker-end': 'url(#arrowGold)', opacity: 0 }, diagram);
  const rayOLabel = text(diagram, 1130, 250, I.diagRayO || '', { class: 'hand', 'font-size': 30, fill: CHALK, 'text-anchor': 'end', opacity: 0 });

  /* O, F, 2F markers */
  function markPoint(parent, x, label, labelY, anchor, labelAbove, attrs) {
    const g = el('g', { opacity: 0 }, parent);
    el('line', { x1: x, y1: DY - 14, x2: x, y2: DY + 14, stroke: CHALK, 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
    el('circle', { cx: x, cy: DY, r: 8, fill: CHALK }, g);
    text(g, x, labelY, label, Object.assign({ class: 'sans', 'font-size': 27, fill: PAPER, 'font-weight': 600, 'text-anchor': anchor || 'middle' }, attrs || {}));
    return g;
  }
  const markO = el('g', { opacity: 0 }, diagram);
  el('circle', { cx: DX, cy: DY, r: 10, fill: CHALK }, markO);
  text(markO, DX, DY + 56, 'O', { class: 'sans', 'font-size': 30, fill: CHALK, 'font-weight': 600, 'text-anchor': 'middle' });
  const markOLabel = text(markO, DX - 44, DY + 204, I.diagO || '', { class: 'sans', 'font-size': 25, fill: '#A9BBD0', 'text-anchor': 'end' });
  const markF = el('g', { opacity: 0 }, diagram);
  el('circle', { cx: DX + DF, cy: DY, r: 8, fill: CHALK }, markF);
  el('line', { x1: DX + DF, y1: DY - 12, x2: DX + DF, y2: DY + 12, stroke: CHALK, 'stroke-width': 3 }, markF);
  text(markF, DX + DF, DY + 56, 'F', { class: 'sans', 'font-size': 28, fill: CHALK, 'font-weight': 600, 'text-anchor': 'middle' });
  const markFLabel = text(markF, DX + DF + 26, DY - 30, I.diagF || '', { class: 'hand', 'font-size': 31, fill: CHALK, 'text-anchor': 'start' });
  const markFLeft = el('g', { opacity: 0 }, diagram);
  el('circle', { cx: DX - DF, cy: DY, r: 8, fill: CHALK }, markFLeft);
  el('line', { x1: DX - DF, y1: DY - 12, x2: DX - DF, y2: DY + 12, stroke: CHALK, 'stroke-width': 3 }, markFLeft);
  text(markFLeft, DX - DF, DY + 56, 'F', { class: 'sans', 'font-size': 28, fill: CHALK, 'font-weight': 600, 'text-anchor': 'middle' });
  const mark2F = el('g', { opacity: 0 }, diagram);
  [[DX - 2 * DF, '2F'], [DX + 2 * DF, '2F']].forEach(([x, l]) => {
    el('circle', { cx: x, cy: DY, r: 8, fill: '#A9BBD0' }, mark2F);
    el('line', { x1: x, y1: DY - 11, x2: x, y2: DY + 11, stroke: '#A9BBD0', 'stroke-width': 3 }, mark2F);
    text(mark2F, x, DY + 56, l, { class: 'sans', 'font-size': 26, fill: '#A9BBD0', 'font-weight': 600, 'text-anchor': 'middle' });
  });
  const focalBracket = el('g', { opacity: 0 }, diagram);
  el('path', { d: `M${DX} ${DY + 150}L${DX} ${DY + 172}M${DX} ${DY + 161}L${DX + DF} ${DY + 161}M${DX + DF} ${DY + 150}L${DX + DF} ${DY + 172}`, fill: 'none', stroke: CHALK, 'stroke-width': 4, 'stroke-linecap': 'round' }, focalBracket);
  text(focalBracket, DX + DF / 2, DY + 204, I.diagFocal || '', { class: 'hand', 'font-size': 32, fill: CHALK, 'text-anchor': 'middle' });

  /* concave note card */
  const concaveCard = el('g', { opacity: 0 }, diagram);
  el('rect', { x: 84, y: 142, width: 430, height: 246, rx: 22, fill: 'rgba(255,255,255,.04)', stroke: 'rgba(127,209,232,.32)', 'stroke-width': 2 }, concaveCard);
  (function () {
    const cx = 340, cy = 228, f = 72;
    concaveLens(concaveCard, cx, cy, 52, 20);
    el('line', { x1: 150, y1: cy, x2: 486, y2: cy, stroke: 'rgba(236,228,206,.4)', 'stroke-width': 2 }, concaveCard);
    [cy - 28, cy, cy + 28].forEach((y) => {
      el('line', { x1: 176, y1: y, x2: cx, y2: y, stroke: '#FFD46E', 'stroke-width': 3 }, concaveCard);
      const dir = y < cy ? -1 : 1;
      if (y !== cy) el('line', { x1: cx, y1: y, x2: 448, y2: y + dir * 28 * (448 - cx) / f * 0.62, stroke: '#FFD46E', 'stroke-width': 3 }, concaveCard);
    });
    el('circle', { cx: cx - f, cy, r: 5, fill: CYAN }, concaveCard);
    el('line', { x1: cx - f, y1: cy, x2: cx, y2: cy - 28, stroke: CYAN, 'stroke-width': 2, 'stroke-dasharray': '4 5' }, concaveCard);
    el('line', { x1: cx - f, y1: cy, x2: cx, y2: cy + 28, stroke: CYAN, 'stroke-width': 2, 'stroke-dasharray': '4 5' }, concaveCard);
    wrapText(concaveCard, 114, 326, I.diagConcaveNote || '', 34, 28, { class: 'sans', 'font-size': 22, fill: CYAN });
  })();

  /* ================= SCENE 4: convex lens image lab ================= */
  const labScene = el('g', { id: 'sc-lab', opacity: 0, visibility: 'hidden' }, svg);
  board(labScene);
  el('ellipse', { cx: 800, cy: 480, rx: 700, ry: 340, fill: 'url(#gGlow)', opacity: 0.6 }, labScene);
  text(labScene, 84, 98, I.chLabTitle || '', { class: 'sans', 'font-size': 38, 'font-weight': 600, fill: PAPER });
  text(labScene, 84, 136, I.chLabSub || '', { class: 'sans', 'font-size': 23, fill: '#8FA6C4' });
  text(labScene, 1516, 98, I.labConvexTitle || '', { class: 'sans', 'font-size': 24, fill: '#9FB3C8', 'text-anchor': 'end' });

  const labAxis = el('line', { x1: 96, y1: AXIS_Y, x2: 1504, y2: AXIS_Y, stroke: 'rgba(236,228,206,.45)', 'stroke-width': 2.5 }, labScene);
  el('line', { x1: 96, y1: AXIS_Y, x2: 96, y2: AXIS_Y, stroke: 'none' }, labScene);
  /* lens + axis marks */
  const labLens = convexLens(labScene, LENS_X, AXIS_Y, 150, 44);
  [[LENS_X - 2 * F_PX, '2F'], [LENS_X - F_PX, 'F'], [LENS_X, 'O'], [LENS_X + F_PX, 'F'], [LENS_X + 2 * F_PX, '2F']].forEach(([x, l], i) => {
    el('line', { x1: x, y1: AXIS_Y - 9, x2: x, y2: AXIS_Y + 9, stroke: i === 2 ? CHALK : '#9FB3C8', 'stroke-width': 3 }, labScene);
    if (i === 2) el('circle', { cx: x, cy: AXIS_Y, r: 7, fill: CHALK }, labScene);
    text(labScene, x, AXIS_Y + 196, l, { class: 'sans', 'font-size': 24, fill: i === 2 ? CHALK : '#9FB3C8', 'text-anchor': 'middle', 'font-weight': 600 });
  });

  const labRaysG = el('g', null, labScene);
  const labRay1 = el('path', { d: '', fill: 'none', stroke: '#FFD46E', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'marker-end': 'url(#arrowGold)' }, labRaysG);
  const labRay2 = el('path', { d: '', fill: 'none', stroke: CYAN, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'marker-end': 'url(#arrowCyan)' }, labRaysG);
  const labDash1 = el('path', { d: '', fill: 'none', stroke: '#FFD46E', 'stroke-width': 3, 'stroke-dasharray': '7 9', 'stroke-linecap': 'round', opacity: 0.8 }, labRaysG);
  const labDash2 = el('path', { d: '', fill: 'none', stroke: CYAN, 'stroke-width': 3, 'stroke-dasharray': '7 9', 'stroke-linecap': 'round', opacity: 0.8 }, labRaysG);

  const labObjG = el('g', null, labScene);
  el('line', { x1: 0, y1: AXIS_Y, x2: 0, y2: AXIS_Y - HO + 12, stroke: '#F2C14E', 'stroke-width': 7, 'stroke-linecap': 'round' }, labObjG);
  el('polygon', { points: `-13,${AXIS_Y - HO + 18} 13,${AXIS_Y - HO + 18} 0,${AXIS_Y - HO}`, fill: '#F2C14E' }, labObjG);
  const labObjLabel = text(labObjG, 0, AXIS_Y - HO - 18, I.labObj || '', { class: 'hand', 'font-size': 32, fill: CHALK, 'text-anchor': 'middle' });

  const labImgG = el('g', null, labScene);
  const labImgShaft = el('line', { x1: 0, y1: AXIS_Y, x2: 0, y2: AXIS_Y, stroke: CORAL, 'stroke-width': 7, 'stroke-linecap': 'round' }, labImgG);
  const labImgHead = el('polygon', { points: '', fill: CORAL }, labImgG);
  const labImgLabel = text(labImgG, 0, 0, '', { class: 'hand', 'font-size': 31, fill: CORAL, 'text-anchor': 'middle' });

  /* readout panel */
  const labReadoutG = el('g', null, labScene);
  el('rect', { x: 84, y: 822, width: 840, height: 58, rx: 16, fill: 'rgba(255,255,255,.05)', stroke: 'rgba(236,228,206,.14)', 'stroke-width': 1.5 }, labReadoutG);
  const labReadout = text(labReadoutG, 112, 861, '', { class: 'sans', 'font-size': 28, fill: PAPER });
  labReadout.setAttribute('font-family', 'PlexMono, monospace');
  const labLegend = el('g', null, labReadoutG);
  el('line', { x1: 980, y1: 851, x2: 1016, y2: 851, stroke: '#FFD46E', 'stroke-width': 4 }, labLegend);
  text(labLegend, 1026, 860, '1', { class: 'sans', 'font-size': 24, fill: '#A9BBD0' });
  el('line', { x1: 1074, y1: 851, x2: 1110, y2: 851, stroke: CYAN, 'stroke-width': 4 }, labLegend);
  text(labLegend, 1120, 860, '2', { class: 'sans', 'font-size': 24, fill: '#A9BBD0' });
  text(labLegend, 1186, 860, 'f = 20 cm', { class: 'sans', 'font-size': 24, fill: '#8FA6C4' });

  /* concave summary overlay shown while l8 plays */
  const labConcave = el('g', { opacity: 0, visibility: 'hidden' }, labScene);
  el('rect', { width: 1600, height: 900, fill: 'rgba(6,11,22,.86)' }, labConcave);
  el('rect', { x: 290, y: 190, width: 1020, height: 520, rx: 28, fill: 'rgba(13,25,46,.96)', stroke: 'rgba(127,209,232,.35)', 'stroke-width': 2 }, labConcave);
  text(labConcave, 800, 260, I.lensConcave || '', { class: 'hand', 'font-size': 46, fill: CYAN, 'text-anchor': 'middle' });
  (function () {
    const cx = 820, cy = 480, f = 120, axL = 380, axR = 1230;
    el('line', { x1: axL, y1: cy, x2: axR, y2: cy, stroke: 'rgba(236,228,206,.45)', 'stroke-width': 2.5 }, labConcave);
    concaveLens(labConcave, cx, cy, 120, 34);
    el('circle', { cx: cx - f, cy, r: 7, fill: CYAN }, labConcave);
    text(labConcave, cx - f, cy + 40, 'F', { class: 'sans', 'font-size': 24, fill: CYAN, 'text-anchor': 'middle' });
    /* object at u = 240px (375-?) => x = 580 */
    const ox = 580, oh = 72, ay = cy;
    el('line', { x1: ox, y1: ay, x2: ox, y2: ay - oh + 10, stroke: CHALK, 'stroke-width': 6, 'stroke-linecap': 'round' }, labConcave);
    el('polygon', { points: `${ox - 11},${ay - oh + 16} ${ox + 11},${ay - oh + 16} ${ox},${ay - oh}`, fill: CHALK }, labConcave);
    text(labConcave, ox, ay - oh - 14, I.labObj || '', { class: 'hand', 'font-size': 27, fill: CHALK, 'text-anchor': 'middle' });
    /* v = -80 (image x = cx - 80 = 740), m = 1/3, h = 24 */
    const ix = cx - 80, ih = 24, tipY = ay - ih, objTipY = ay - oh;
    /* ray 1: parallel to lens then away from F */
    el('path', { d: `M${ox} ${objTipY}L${cx} ${objTipY}L${1120} ${objTipY - (objTipY - cy) * (1120 - cx) / f}`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 4, 'stroke-linejoin': 'round', 'marker-end': 'url(#arrowGold)' }, labConcave);
    /* ray 2: through O */
    el('path', { d: `M${ox} ${objTipY}L${cx} ${cy}L${1120} ${cy + (cy - objTipY) * (1120 - cx) / (cx - ox)}`, fill: 'none', stroke: CYAN, 'stroke-width': 4, 'marker-end': 'url(#arrowCyan)' }, labConcave);
    /* dashed extensions back to the virtual image */
    el('line', { x1: cx, y1: objTipY, x2: 640, y2: objTipY + (cy - objTipY) * (cx - 640) / f, stroke: '#FFD46E', 'stroke-width': 2.5, 'stroke-dasharray': '6 8' }, labConcave);
    el('line', { x1: cx, y1: cy, x2: 620, y2: cy - (cy - objTipY) * (cx - 620) / (cx - ox), stroke: CYAN, 'stroke-width': 2.5, 'stroke-dasharray': '6 8' }, labConcave);
    /* image: virtual, erect, diminished */
    el('line', { x1: ix, y1: ay, x2: ix, y2: tipY + 9, stroke: CORAL, 'stroke-width': 5, 'stroke-linecap': 'round' }, labConcave);
    el('polygon', { points: `${ix - 9},${tipY + 13} ${ix + 9},${tipY + 13} ${ix},${tipY}`, fill: CORAL }, labConcave);
    text(labConcave, ix, tipY - 18, I.labVirtual || '', { class: 'hand', 'font-size': 26, fill: CORAL, 'text-anchor': 'middle' });
  })();
  const labConcaveNote = text(labConcave, 800, 664, I.labConcaveImg || '', { class: 'sans', 'font-size': 30, fill: PAPER, 'text-anchor': 'middle', 'font-weight': 600 });

  /* ================= SCENE 5: the lens formula ================= */
  const formula = el('g', { id: 'sc-formula', opacity: 0, visibility: 'hidden' }, svg);
  board(formula);
  text(formula, 80, 100, I.chFormulaTitle || '', { class: 'sans', 'font-size': 40, 'font-weight': 600, fill: PAPER });
  text(formula, 80, 136, I.chFormulaSub || '', { class: 'sans', 'font-size': 23, fill: '#8FA6C4' });

  const fCardL = el('g', null, formula);
  el('rect', { x: 64, y: 170, width: 700, height: 676, rx: 26, fill: 'rgba(255,255,255,.035)', stroke: 'rgba(236,228,206,.10)', 'stroke-width': 2 }, fCardL);
  const formulaTitle = text(fCardL, 104, 234, I.formulaTitle || '', { class: 'hand', 'font-size': 46, fill: CHALK });
  const formulaEq = text(fCardL, 414, 334, I.formulaEquation || '', { class: 'sans', 'font-size': 60, fill: PAPER, 'text-anchor': 'middle', 'font-weight': 600, opacity: 0 });
  formulaEq.setAttribute('font-family', 'PlexMono, monospace');
  const formulaDefs = [I.formulaF, I.formulaU, I.formulaV].map((s, i) => {
    const g = el('g', { opacity: 0 }, fCardL);
    el('circle', { cx: 122, cy: 392 + i * 52, r: 6, fill: CHALK }, g);
    text(g, 146, 402 + i * 52, s || '', { class: 'sans', 'font-size': 27, fill: PAPER });
    return g;
  });
  const signTitle = text(fCardL, 104, 596, I.signTitle || '', { class: 'sans', 'font-size': 31, fill: CHALK, 'font-weight': 600, opacity: 0 });
  const signRule = el('line', { x1: 104, y1: 614, x2: 724, y2: 614, stroke: 'rgba(236,228,206,.16)', 'stroke-width': 2, opacity: 0 }, fCardL);
  const signLines = [I.sign1, I.sign2, I.sign3, I.sign4].map((s, i) => {
    const g = el('g', { opacity: 0 }, fCardL);
    const isLast = i === 3;
    if (isLast) {
      const wrapG = wrapText(g, 104, 662, s || '', 46, 34, { class: 'sans', 'font-size': 25, fill: PAPER });
    } else {
      el('circle', { cx: 118, cy: 654 + i * 44, r: 5, fill: CHALK }, g);
      text(g, 138, 664 + i * 44, s || '', { class: 'sans', 'font-size': 26, fill: PAPER });
    }
    return g;
  });
  /* last sign line sits lower to leave room */
  signLines[3].setAttribute('transform', 'translate(0, 124)');

  const fCardR = el('g', null, formula);
  el('rect', { x: 800, y: 170, width: 736, height: 676, rx: 26, fill: 'rgba(255,255,255,.05)', stroke: 'rgba(242,193,78,.25)', 'stroke-width': 2 }, fCardR);
  const workedTitle = text(fCardR, 840, 232, I.workedTitle || '', { class: 'hand', 'font-size': 44, fill: CHALK });
  const workedGiven = el('g', { opacity: 0 }, fCardR);
  el('rect', { x: 840, y: 262, width: 470, height: 58, rx: 14, fill: 'rgba(242,193,78,.12)', stroke: 'rgba(242,193,78,.4)', 'stroke-width': 2 }, workedGiven);
  const wgText = text(workedGiven, 1066, 299, I.workedGiven || '', { class: 'sans', 'font-size': 29, fill: 'rgba(255,255,255,0)', 'text-anchor': 'middle' });
  wgText.setAttribute('fill', '#FFE29A');
  wgText.setAttribute('font-family', 'PlexMono, monospace');

  const steps = [];
  let sy = 364;
  [I.workedStep1, I.workedStep2, I.workedStep3, I.workedStep4].forEach((s, i) => {
    const g = el('g', { opacity: 0 }, fCardR);
    const badge = el('circle', { cx: 862, cy: sy - 9, r: 19, fill: i === 2 ? 'rgba(127,209,232,.18)' : 'rgba(255,255,255,.09)', stroke: i === 2 ? CYAN : 'rgba(236,228,206,.3)', 'stroke-width': 2 }, g);
    text(g, 862, sy - 1, String(i + 1), { class: 'sans', 'font-size': 21, fill: PAPER, 'text-anchor': 'middle', 'font-weight': 600 });
    const wrap = wrapText(g, 898, sy, s || '', 38, 34, { class: 'sans', 'font-size': 26, fill: i === 2 ? CYAN : PAPER });
    wrap.el.setAttribute('font-family', i === 2 ? 'Plex, sans-serif' : 'Plex, sans-serif');
    const h = wrap.lines * 34 + 32;
    g.dataset.h = h;
    steps.push(g);
    sy += h + 8;
  });
  const workedAnswer = el('g', { opacity: 0 }, fCardR);
  const answerBox = el('rect', { x: 840, y: IS_ML ? 722 : 754, width: 656, height: IS_ML ? 102 : 68, rx: 14, fill: 'rgba(59,122,80,.22)', stroke: 'rgba(127,200,150,.55)', 'stroke-width': 2 }, workedAnswer);
  const answerLabel = wrapText(workedAnswer, 860, IS_ML ? 758 : 784, I.workedAnswer || '', IS_ML ? 36 : 56, 34, { class: 'sans', 'font-size': 25, fill: '#D9F2E2' });
  if (answerLabel.lines > 1 && !IS_ML) { workedAnswer.setAttribute('transform', 'translate(0, -14)'); }

  /* ================= SCENE 6: power & magnification ================= */
  const power = el('g', { id: 'sc-power', opacity: 0, visibility: 'hidden' }, svg);
  board(power);
  text(power, 80, 100, I.chPowerTitle || '', { class: 'sans', 'font-size': 40, 'font-weight': 600, fill: PAPER });
  text(power, 80, 136, I.chPowerSub || '', { class: 'sans', 'font-size': 23, fill: '#8FA6C4' });

  const pCardL = el('g', null, power);
  el('rect', { x: 64, y: 170, width: 900, height: 676, rx: 26, fill: 'rgba(255,255,255,.04)', stroke: 'rgba(236,228,206,.10)', 'stroke-width': 2 }, pCardL);
  const powerTitle = text(pCardL, 104, 238, I.powerTitle || '', { class: 'hand', 'font-size': 48, fill: CHALK });
  const powerEq = el('g', { opacity: 0 }, pCardL);
  el('rect', { x: 104, y: 272, width: 500, height: 86, rx: 16, fill: 'rgba(242,193,78,.12)', stroke: 'rgba(242,193,78,.4)', 'stroke-width': 2 }, powerEq);
  const peq = text(powerEq, 142, 332, I.powerEq || '', { class: 'sans', 'font-size': 42, fill: '#FFE29A', 'font-weight': 600 });
  peq.setAttribute('font-family', 'PlexMono, monospace');
  const powerUnit = text(pCardL, 636, 326, I.powerUnit || '', { class: 'sans', 'font-size': 28, fill: PAPER, opacity: 0 });
  const powerConvex = el('g', { opacity: 0 }, pCardL);
  el('circle', { cx: 122, cy: 418, r: 7, fill: '#FFD46E' }, powerConvex);
  text(powerConvex, 144, 428, I.powerConvex || '', { class: 'sans', 'font-size': 27, fill: PAPER });
  const powerConcave = el('g', { opacity: 0 }, pCardL);
  el('circle', { cx: 122, cy: 468, r: 7, fill: CYAN }, powerConcave);
  text(powerConcave, 144, 478, I.powerConcave || '', { class: 'sans', 'font-size': 27, fill: PAPER });
  const ex1 = el('g', { opacity: 0 }, pCardL);
  el('rect', { x: 104, y: 520, width: 820, height: 70, rx: 14, fill: 'rgba(255,255,255,.06)', stroke: 'rgba(242,193,78,.28)', 'stroke-width': 1.5 }, ex1);
  text(ex1, 132, 566, I.powerExample1 || '', { class: 'sans', 'font-size': 29, fill: '#FFE29A' });
  const ex2 = el('g', { opacity: 0 }, pCardL);
  el('rect', { x: 104, y: 606, width: 820, height: 70, rx: 14, fill: 'rgba(255,255,255,.06)', stroke: 'rgba(127,209,232,.28)', 'stroke-width': 1.5 }, ex2);
  text(ex2, 132, 652, I.powerExample2 || '', { class: 'sans', 'font-size': 29, fill: '#BFE9F7' });
  const powerShorter = el('g', { opacity: 0 }, pCardL);
  el('path', { d: 'M112 742L160 742', stroke: CHALK, 'stroke-width': 4, 'stroke-linecap': 'round', 'marker-end': 'url(#arrowGold)' }, powerShorter);
  text(powerShorter, 178, 752, I.powerShorter || '', { class: 'sans', 'font-size': 28, fill: PAPER });

  const pCardR = el('g', null, power);
  el('rect', { x: 1000, y: 170, width: 536, height: 676, rx: 26, fill: 'rgba(255,255,255,.04)', stroke: 'rgba(236,228,206,.10)', 'stroke-width': 2 }, pCardR);
  const magTitle = text(pCardR, 1040, 238, I.magTitle || 'Magnification', { class: 'hand', 'font-size': 44, fill: PAPER });
  const magEq = el('g', { opacity: 0 }, pCardR);
  el('rect', { x: 1040, y: 270, width: 456, height: 86, rx: 16, fill: 'rgba(127,209,232,.10)', stroke: 'rgba(127,209,232,.35)', 'stroke-width': 2 }, magEq);
  const meq = text(magEq, 1268, 328, I.magEq || '', { class: 'sans', 'font-size': 40, fill: '#BFE9F7', 'text-anchor': 'middle', 'font-weight': 600 });
  meq.setAttribute('font-family', 'PlexMono, monospace');
  const magSign = el('g', { opacity: 0 }, pCardR);
  wrapText(magSign, 1040, 414, I.magSign || '', IS_ML ? 30 : 34, 40, { class: 'sans', 'font-size': 27, fill: PAPER });
  const magMini = el('g', { opacity: 0 }, pCardR);
  /* tiny real/virtual arrow sketch */
  el('line', { x1: 1040, y1: 592, x2: 1500, y2: 592, stroke: 'rgba(236,228,206,.35)', 'stroke-width': 2 }, magMini);
  el('line', { x1: 1270, y1: 500, x2: 1270, y2: 684, stroke: 'rgba(191,233,247,.5)', 'stroke-width': 4 }, magMini);
  el('line', { x1: 1150, y1: 592, x2: 1150, y2: 532, stroke: CHALK, 'stroke-width': 5, 'stroke-linecap': 'round' }, magMini);
  el('polygon', { points: '1141,538 1159,538 1150,522', fill: CHALK }, magMini);
  el('line', { x1: 1380, y1: 592, x2: 1380, y2: 646, stroke: CORAL, 'stroke-width': 5, 'stroke-linecap': 'round' }, magMini);
  el('polygon', { points: '1371,640 1389,640 1380,656', fill: CORAL }, magMini);
  text(magMini, 1150, 508, 'h', { class: 'sans', 'font-size': 26, fill: CHALK, 'text-anchor': 'middle' });
  text(magMini, 1380, 686, "h'", { class: 'sans', 'font-size': 26, fill: CORAL, 'text-anchor': 'middle' });
  text(magMini, 1150, 716, I.labObj || '', { class: 'sans', 'font-size': 22, fill: '#A9BBD0', 'text-anchor': 'middle' });
  text(magMini, 1380, 716, I.labReal || '', { class: 'sans', 'font-size': 22, fill: '#A9BBD0', 'text-anchor': 'middle' });

  /* ================= SCENE 7: exam essentials ================= */
  const wrap = el('g', { id: 'sc-wrap', opacity: 0, visibility: 'hidden' }, svg);
  board(wrap);
  el('ellipse', { cx: 800, cy: 450, rx: 720, ry: 420, fill: 'url(#gGlow)', opacity: 0.5 }, wrap);
  const wrapKicker = text(wrap, 90, 96, I.endKicker ? I.wrapTitle || '' : '', { class: 'hand', 'font-size': 56, fill: CHALK });
  const wrapSub = text(wrap, 92, 136, I.chWrapSub || '', { class: 'sans', 'font-size': 24, fill: '#8FA6C4' });
  const wrapTexts = [I.wrap1, I.wrap2, I.wrap3, I.wrap4, I.wrap5, I.wrap6];
  const wrapCards = wrapTexts.map((s, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 84 + col * 736, y = 176 + row * 152;
    const g = el('g', { opacity: 0 }, wrap);
    el('rect', { x, y, width: 696, height: 128, rx: 20, fill: 'rgba(255,255,255,.045)', stroke: i === 2 ? 'rgba(242,193,78,.4)' : 'rgba(236,228,206,.11)', 'stroke-width': 2 }, g);
    el('circle', { cx: x + 42, cy: y + 64, r: 22, fill: i === 2 ? CHALK : 'rgba(255,255,255,.09)' }, g);
    text(g, x + 42, y + 72, String(i + 1), { class: 'sans', 'font-size': 23, fill: i === 2 ? '#12203A' : PAPER, 'text-anchor': 'middle', 'font-weight': 600 });
    if (i === 2) {
      const t = text(g, x + 86, y + 74, s || '', { class: 'sans', 'font-size': 29, fill: '#FFE29A', 'font-weight': 600 });
      t.setAttribute('font-family', 'PlexMono, monospace');
    } else {
      wrapText(g, x + 86, y + 52, s || '', 40, 34, { class: 'sans', 'font-size': 27, fill: PAPER });
    }
    return g;
  });
  const commonBox = el('g', { opacity: 0 }, wrap);
  el('rect', { x: 84, y: 644, width: 1432, height: 150, rx: 22, fill: 'rgba(242,140,107,.10)', stroke: 'rgba(242,140,107,.45)', 'stroke-width': 2 }, commonBox);
  el('circle', { cx: 134, cy: 718, r: 24, fill: 'rgba(242,140,107,.22)', stroke: CORAL, 'stroke-width': 2.5 }, commonBox);
  text(commonBox, 134, 730, '!', { class: 'sans', 'font-size': 34, fill: CORAL, 'text-anchor': 'middle', 'font-weight': 600 });
  wrapText(commonBox, 186, 700, I.wrapCommon || '', 74, 40, { class: 'sans', 'font-size': 29, fill: '#F7D2C6' });

  /* ================= SCENE 8: exam practice backdrop ================= */
  const quiz = el('g', { id: 'sc-quiz', opacity: 0, visibility: 'hidden' }, svg);
  board(quiz);
  el('ellipse', { cx: 800, cy: 470, rx: 700, ry: 380, fill: 'url(#gGlow)', opacity: 0.65 }, quiz);
  /* faint lens outlines and rays */
  (function () {
    const g = el('g', { opacity: 0.18 }, quiz);
    convexLens(g, 260, 700, 150, 46);
    concaveLens(g, 1350, 700, 150, 40);
    for (let i = 0; i < 3; i++) {
      const y = 620 + i * 70;
      el('path', { d: `M60 ${y}L260 ${y}L460 700`, fill: 'none', stroke: '#FFD46E', 'stroke-width': 3 }, g);
    }
    for (let i = 0; i < 3; i++) {
      const y = 620 + i * 70;
      el('path', { d: `M1540 ${y}L1350 ${y}L1160 ${700 + (y - 700) * 1.4}`, fill: 'none', stroke: CYAN, 'stroke-width': 3 }, g);
    }
    text(g, 800, 470, I.chQuizTitle || '', { class: 'hand', 'font-size': 96, fill: 'rgba(236,228,206,.55)', 'text-anchor': 'middle' });
    text(g, 800, 524, I.chQuizSub || '', { class: 'sans', 'font-size': 30, fill: 'rgba(236,228,206,.45)', 'text-anchor': 'middle' });
  })();

  /* ================= teacher annotations (chalk) ================= */
  const ann = el('g', { id: 'ann', 'pointer-events': 'none' }, svg);
  function smooth(pts) {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }
  function stroke(d, color, w) {
    return el('path', { d, pathLength: 1, fill: 'none', stroke: color || CHALK, 'stroke-width': w || 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, opacity: 0 }, ann);
  }
  let annSeed = 1;
  const A = {
    circle(cx, cy, rx, ry, color) {
      const r = rng(annSeed++), pts = [], n = 20, start = r() * Math.PI * 2;
      for (let i = 0; i <= n * 1.12; i++) {
        const a = start + i / n * Math.PI * 2, k = 1 + (r() - .5) * .07 + i / n * .04;
        pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * (ry || rx) * k]);
      }
      return stroke(smooth(pts), color);
    },
    arrow(x1, y1, x2, y2, bend, color) {
      bend = bend == null ? .18 : bend;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
      const cx = mx - dy * bend, cy = my + dx * bend;
      const shaft = stroke(`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, color);
      const ang = Math.atan2(y2 - cy, x2 - cx), L = 20;
      const h1 = [x2 - L * Math.cos(ang - .5), y2 - L * Math.sin(ang - .5)], h2 = [x2 - L * Math.cos(ang + .5), y2 - L * Math.sin(ang + .5)];
      const head = stroke(`M${h1[0]} ${h1[1]}L${x2} ${y2}L${h2[0]} ${h2[1]}`, color);
      return [shaft, head];
    },
    line(x1, y1, x2, y2, color, w) {
      const r = rng(annSeed++), pts = [];
      for (let i = 0; i <= 6; i++) { const f = i / 6; pts.push([x1 + (x2 - x1) * f + (r() - .5) * 3, y1 + (y2 - y1) * f + (r() - .5) * 3]); }
      return stroke(smooth(pts), color, w);
    },
    text(x, y, str, o) {
      o = o || {};
      return text(ann, x, y, str, { class: 'hand', 'font-size': o.size || 34, fill: o.color || PAPER, 'text-anchor': o.anchor || 'start', opacity: 0 });
    },
    cross(cx, cy, s, color) {
      return [stroke(`M${cx - s} ${cy - s}L${cx + s} ${cy + s}`, color || CORAL, 6), stroke(`M${cx + s} ${cy - s}L${cx - s} ${cy + s}`, color || CORAL, 6)];
    }
  };

  /* ================= state + render ================= */
  const S = {
    lab: { u: 240 } // object distance in px (positive = left of lens); f = 160px = 20cm
  };

  function labGeometry(u) {
    const f = F_PX;
    const nearF = Math.abs(u - f) < 10;
    const v = nearF ? Infinity : f * u / (u - f);
    const m = nearF ? Infinity : -v / u;
    return { u, v, m, nearF };
  }

  function fmtSignedCm(px) { return fmtNum(px / PX_PER_CM, true); }

  function renderLab() {
    const u = clamp(S.lab.u, 96, 480);
    const xo = LENS_X - u;
    const objTipY = AXIS_Y - HO;
    labObjG.setAttribute('transform', `translate(${xo.toFixed(1)} 0)`);
    const g = labGeometry(u);
    const real = g.v > 0 && !g.nearF;
    const virtual = g.v < 0 && !g.nearF;
    const info = g.nearF ? null : { x: LENS_X + g.v, y: AXIS_Y - g.m * HO, m: g.m };

    /* ray 1: parallel to axis, then through F' (lens x = LENS_X, y = objTipY) */
    const endX = 1490;
    const slope1 = (AXIS_Y - objTipY) / F_PX; // going down through F'
    const y1r = objTipY + slope1 * (endX - LENS_X);
    labRay1.setAttribute('d', `M${xo.toFixed(1)} ${objTipY}L${LENS_X} ${objTipY}L${endX} ${y1r.toFixed(1)}`);
    /* ray 2: through O */
    const slope2 = (AXIS_Y - objTipY) / u;
    const y2r = AXIS_Y + slope2 * (endX - LENS_X);
    labRay2.setAttribute('d', `M${xo.toFixed(1)} ${objTipY}L${LENS_X} ${AXIS_Y}L${endX} ${y2r.toFixed(1)}`);

    if (virtual) {
      /* dashed extensions go backwards to the virtual image */
      const bx = 140;
      const yd1 = objTipY + slope1 * (bx - LENS_X);
      const yd2 = AXIS_Y + slope2 * (bx - LENS_X);
      labDash1.setAttribute('d', `M${LENS_X} ${objTipY}L${bx} ${yd1.toFixed(1)}`);
      labDash2.setAttribute('d', `M${LENS_X} ${AXIS_Y}L${bx} ${yd2.toFixed(1)}`);
      labDash1.setAttribute('opacity', 0.8); labDash2.setAttribute('opacity', 0.8);
    } else {
      labDash1.setAttribute('d', ''); labDash2.setAttribute('d', '');
      labDash1.setAttribute('opacity', 0); labDash2.setAttribute('opacity', 0);
    }

    if (g.nearF) {
      /* object at F: refracted rays parallel, image at infinity */
      labRay1.setAttribute('d', `M${xo.toFixed(1)} ${objTipY}L${LENS_X} ${objTipY}L${endX} ${objTipY}`);
      labRay2.setAttribute('d', `M${xo.toFixed(1)} ${objTipY}L${LENS_X} ${AXIS_Y}L${endX} ${AXIS_Y}`);
      labImgShaft.setAttribute('opacity', 0); labImgHead.setAttribute('opacity', 0);
      labImgLabel.setAttribute('opacity', 1);
      labImgLabel.textContent = I.labInf || 'Image at infinity';
      labImgLabel.setAttribute('x', 1180); labImgLabel.setAttribute('y', 150);
      labImgLabel.setAttribute('fill', '#A9BBD0');
    } else {
      const col = real ? CORAL : CYAN;
      const ix = info.x, tipY = info.y, baseY = AXIS_Y;
      const dir = tipY < baseY ? -1 : 1;
      const headBase = tipY - dir * 16;
      labImgShaft.setAttribute('opacity', 1); labImgHead.setAttribute('opacity', 1);
      labImgShaft.setAttribute('x1', ix); labImgShaft.setAttribute('x2', ix);
      labImgShaft.setAttribute('y1', baseY); labImgShaft.setAttribute('y2', headBase);
      labImgShaft.setAttribute('stroke', col);
      if (virtual) labImgShaft.setAttribute('stroke-dasharray', '9 7'); else labImgShaft.removeAttribute('stroke-dasharray');
      labImgShaft.setAttribute('stroke-width', virtual ? 5 : 7);
      labImgHead.setAttribute('fill', col);
      labImgHead.setAttribute('points', `${(ix - 11).toFixed(1)},${headBase} ${(ix + 11).toFixed(1)},${headBase} ${ix.toFixed(1)},${tipY}`);
      labImgLabel.setAttribute('opacity', 1);
      labImgLabel.textContent = (real ? I.labReal : I.labVirtual) || '';
      labImgLabel.setAttribute('fill', real ? CORAL : CYAN);
      const halfEst = labImgLabel.textContent.length * (IS_ML ? 7 : 7.3);
      const lx = clamp(ix, 40 + halfEst, 1560 - halfEst);
      const ly = virtual ? clamp(tipY - 22, 190, 420) : clamp(tipY + 44, 560, 770);
      labImgLabel.setAttribute('x', lx); labImgLabel.setAttribute('y', ly);
    }

    /* readout */
    if (g.nearF) {
      labReadout.textContent = `${I.labU || 'u'} = \u2212${fmtNum(u / PX_PER_CM)} cm    ${I.labInf || ''}`;
    } else {
      const uCm = -u / PX_PER_CM;
      const vCm = g.v / PX_PER_CM;
      const up = (x, n) => (x >= 0 ? '+' : '\u2212') + Math.abs(x).toFixed(n == null ? 1 : n).replace(/\.0$/, '');
      const mStr = (g.m >= 0 ? '+' : '\u2212') + (Math.round(Math.abs(g.m) * 100) / 100).toString().replace(/\.0$/, '');
      labReadout.textContent = `${I.labU || 'u'} = \u2212${Math.abs(uCm).toFixed(0)} cm   ${I.labV || 'v'} = ${up(g.v >= 0 ? vCm : -vCm, 1)} cm   ${I.labM || 'm'} = ${mStr}`;
      if (vCm < 0) labReadout.textContent = `${I.labU || 'u'} = \u2212${Math.abs(uCm).toFixed(0)} cm   ${I.labV || 'v'} = \u2212${Math.abs(vCm).toFixed(1).replace(/\.0$/, '')} cm   ${I.labM || 'm'} = ${mStr}`;
      else labReadout.textContent = `${I.labU || 'u'} = \u2212${Math.abs(uCm).toFixed(0)} cm   ${I.labV || 'v'} = +${Math.abs(vCm).toFixed(1).replace(/\.0$/, '')} cm   ${I.labM || 'm'} = ${mStr}`;
    }
  }

  function render() {
    renderLab();
  }

  const LAB_PRESETS = [
    { u: 480, cls: 'far' },      // beyond 2F: u = 60 cm
    { u: 320, cls: 'at2f' },     // at 2F: u = 40 cm
    { u: 240, cls: 'between' },  // between F and 2F: u = 30 cm
    { u: 120, cls: 'inside' }    // inside F: u = 15 cm
  ];

  window.Scenes = {
    S, render, A, el, text, wrapText, convexLens, concaveLens, fmtNum,
    geo: { AXIS_Y, LENS_X, F_PX, HO, PX_PER_CM, LAB_PRESETS },
    refs: {
      intro, introKicker, introTitle, introSub, introRule, introChips, bendDemo, magnifier, pageG,
      shapes, convexGroup, convexFrame, convexName, convexSub, convexTag, convexLensG, convexRays, convexFocus, convexFocusLabel, convexFocusRing, convexShapeTip,
      concaveGroup, concaveFrame, concaveName, concaveSub, concaveTag, concaveLensG, concaveRays, concaveVirt, concaveFocus, concaveFocusRing, concaveFocusLabel,
      diagram, diagTitle, diagLens, diagAxis, axisEnds, axisLabel, rayO, rayOLabel, markO, markOLabel, markF, markFLabel, markFLeft, mark2F, focalBracket, concaveCard,
      labScene, labLens, labRay1, labRay2, labDash1, labDash2, labObjG, labObjLabel, labImgG, labImgShaft, labImgHead, labImgLabel, labReadout, labLegend, labConcave, labConcaveNote,
      formula, formulaTitle, formulaEq, formulaDefs, signTitle, signRule, signLines, workedTitle, workedGiven, steps, workedAnswer,
      power, powerTitle, powerEq, powerUnit, powerConvex, powerConcave, ex1, ex2, powerShorter, magTitle, magEq, magSign, magMini,
      wrap, wrapKicker, wrapSub, wrapCards, commonBox,
      quiz
    }
  };
  render();
})();
