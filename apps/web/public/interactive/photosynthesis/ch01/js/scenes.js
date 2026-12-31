/* 11.1 What Do We Know? — drawings.
   Scenes: board (chalk talk), lab (variegated leaf starch test), tube (half-leaf KOH test). */
(function () {
  const { el, text, rng, scene, addDefs, lerpColor, C } = Kit;

  addDefs(`
    <radialGradient id="labLight" cx="50%" cy="42%" r="70%">
      <stop offset="0" stop-color="#24362E"/><stop offset=".65" stop-color="#17241F"/><stop offset="1" stop-color="#0F1814"/>
    </radialGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#DDEFF5" stop-opacity=".30"/><stop offset=".5" stop-color="#DDEFF5" stop-opacity=".08"/><stop offset="1" stop-color="#DDEFF5" stop-opacity=".22"/>
    </linearGradient>`);

  /* ---------- a leaf shape we reuse ---------- */
  function leafPath(x0, y0, len, w) { // base at (x0,y0), pointing right
    const x1 = x0 + len;
    return `M${x0} ${y0}C${x0 + len * .18} ${y0 - w} ${x0 + len * .72} ${y0 - w * .95} ${x1} ${y0}C${x0 + len * .72} ${y0 + w * .95} ${x0 + len * .18} ${y0 + w} ${x0} ${y0}Z`;
  }
  function veins(g, x0, y0, len, w, color) {
    el('path', { d: `M${x0} ${y0}Q${x0 + len * .5} ${y0 - 6} ${x0 + len} ${y0}`, stroke: color, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, g);
    for (let i = 1; i <= 6; i++) {
      const x = x0 + len * (i / 7.4), h = w * (1 - Math.pow(i / 7 - .3, 2)) * .78;
      el('path', { d: `M${x} ${y0 - 2}Q${x + 50} ${y0 - h * .5} ${x + 92} ${y0 - h}`, stroke: color, 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' }, g);
      el('path', { d: `M${x} ${y0 + 2}Q${x + 50} ${y0 + h * .5} ${x + 92} ${y0 + h}`, stroke: color, 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' }, g);
    }
  }
  function blob(cx, cy, r, seed) {
    const R = rng(seed), pts = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const k = r * (.65 + R() * .6); pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k * .8]); }
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      d += `Q${p[0]} ${p[1]} ${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2}`;
    }
    return d + 'Z';
  }

  /* ================= board (chalk talk) ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= lab: variegated leaf ================= */
  const lab = scene('sc-lab', { bg: 'url(#labLight)' });
  el('rect', { y: 720, width: 1600, height: 180, fill: '#0E1512' }, lab);
  const LX = 470, LY = 400, LL = 640, LW = 230;
  const lp = leafPath(LX, LY, LL, LW);
  el('clipPath', { id: 'leafClip' }, Kit.defs).appendChild(el('path', { d: lp }));
  const leafG = el('g', null, lab);
  el('path', { d: `M${LX - 110} ${LY + 40}Q${LX - 50} ${LY + 18} ${LX + 4} ${LY}`, stroke: '#4E7F45', 'stroke-width': 12, fill: 'none', 'stroke-linecap': 'round' }, leafG);
  const inner = el('g', { 'clip-path': 'url(#leafClip)' }, leafG);
  const patches = [[620, 300, 70, 3], [790, 270, 60, 5], [960, 320, 55, 8], [600, 500, 75, 11], [820, 535, 62, 13], [1010, 470, 45, 17], [700, 410, 30, 19]]
    .map(([x, y, r, s]) => blob(x, y, r, s)).join(' ');
  // three layers: fresh, boiled (decolourised), iodine-stained
  const fresh = el('g', null, inner);
  el('path', { d: lp, fill: 'url(#kLeaf)' }, fresh);
  el('path', { d: patches, fill: '#EFE6C2' }, fresh);
  veins(fresh, LX, LY, LL, LW, 'rgba(230,240,200,.55)');
  const boiled = el('g', { opacity: 0 }, inner);
  el('path', { d: lp, fill: '#E3E0BC' }, boiled);
  el('path', { d: patches, fill: '#F3EEDB' }, boiled);
  veins(boiled, LX, LY, LL, LW, 'rgba(160,150,110,.45)');
  const stained = el('g', { opacity: 0 }, inner);
  el('path', { d: lp, fill: '#1D2140' }, stained);
  el('path', { d: patches, fill: '#C99A3E' }, stained);
  veins(stained, LX, LY, LL, LW, 'rgba(120,130,190,.35)');
  el('path', { d: lp, fill: 'none', stroke: 'rgba(0,0,0,.25)', 'stroke-width': 2 }, leafG);
  // dropper
  const dropper = el('g', { opacity: 0 }, lab);
  el('rect', { x: 1150, y: 90, width: 34, height: 70, rx: 12, fill: '#B7464A' }, dropper);
  el('path', { d: 'M1155 160L1179 160L1172 290L1162 290Z', fill: 'rgba(220,235,240,.55)', stroke: 'rgba(255,255,255,.5)', 'stroke-width': 1.5 }, dropper);
  el('path', { d: 'M1159 230L1175 230L1172 290L1162 290Z', fill: '#8A5A1C' }, dropper);
  const drop = el('ellipse', { cx: 1167, cy: 300, rx: 7, ry: 10, fill: '#8A5A1C', opacity: 0 }, lab);
  // labels on the lab bench
  const benchNote = text(lab, 800, 790, '', { class: 'hand', 'font-size': 32, fill: C.chalk, 'text-anchor': 'middle' });

  /* ================= tube: half-leaf KOH test ================= */
  const tube = scene('sc-tube', { bg: 'url(#labLight)' });
  el('rect', { y: 720, width: 1600, height: 180, fill: '#0E1512' }, tube);
  // sun
  el('circle', { cx: 150, cy: 120, r: 70, fill: 'url(#kSun)' }, tube);
  const sunRays = el('g', { stroke: '#FFD98A', 'stroke-opacity': .35, 'stroke-width': 3 }, tube);
  for (let i = 0; i < 6; i++) el('line', { x1: 240, y1: 140 + i * 40, x2: 560, y2: 210 + i * 60 }, sunRays);
  // plant in a pot
  el('path', { d: 'M180 720L200 600L340 600L360 720Z', fill: '#A0573A' }, tube);
  el('rect', { x: 170, y: 580, width: 200, height: 28, rx: 6, fill: '#B9673F' }, tube);
  el('path', { d: 'M270 590C268 520 280 470 330 440', stroke: '#4E7F45', 'stroke-width': 12, fill: 'none', 'stroke-linecap': 'round' }, tube);
  el('path', { d: leafPath(150, 470, 120, 40), fill: '#3F7A45', transform: 'rotate(-30 150 470)' }, tube);
  const TX = 400, TY = 430, TL = 760, TW = 210, CUT = 760; // leaf base x, y, length, width; tube mouth x
  const tp = leafPath(TX, TY, TL, TW);
  el('path', { d: `M330 440Q370 432 ${TX + 4} ${TY}`, stroke: '#4E7F45', 'stroke-width': 12, fill: 'none', 'stroke-linecap': 'round' }, tube);
  el('clipPath', { id: 'outClip' }, Kit.defs).appendChild(el('rect', { x: 0, y: 0, width: CUT, height: 900 }));
  el('clipPath', { id: 'inClip' }, Kit.defs).appendChild(el('rect', { x: CUT, y: 0, width: 900, height: 900 }));
  function half(clip) {
    const g = el('g', { 'clip-path': `url(#${clip})` }, tube);
    const green = el('path', { d: tp, fill: 'url(#kLeaf)' }, g);
    const res = el('path', { d: tp, fill: clip === 'outClip' ? '#1D2140' : '#C99A3E', opacity: 0 }, g);
    veins(g, TX, TY, TL, TW, 'rgba(230,240,200,.45)');
    return { g, green, res };
  }
  const outHalf = half('outClip'), inHalf = half('inClip');
  // test tube (horizontal), cork at the mouth, KOH cotton at the far end
  const tubeG = el('g', null, tube);
  el('path', { d: `M${CUT} 270L1300 270A160 160 0 0 1 1300 590L${CUT} 590Z`, fill: 'url(#glass)', stroke: 'rgba(230,245,250,.6)', 'stroke-width': 3 }, tubeG);
  el('rect', { x: CUT - 26, y: 262, width: 34, height: 336, rx: 8, fill: '#B98B5B' }, tubeG);
  el('path', { d: blob(1330, 430, 80, 41), fill: '#F4F1E6' }, tubeG);
  el('path', { d: blob(1330, 430, 80, 41), fill: '#C9D8E8', opacity: .35 }, tubeG);
  const kohLabel = text(tubeG, 1330, 440, 'KOH', { class: 'sans', 'font-size': 30, 'font-weight': 600, fill: '#2A3442', 'text-anchor': 'middle' });
  // tap targets
  const hitOut = el('path', { d: tp, fill: 'transparent', 'clip-path': 'url(#outClip)', class: 'tappable' }, tube);
  const hitIn = el('path', { d: tp, fill: 'transparent', 'clip-path': 'url(#inClip)', class: 'tappable' }, tube);
  // black-paper strip leaf (small, bottom right)
  const strip = el('g', { opacity: 0 }, tube);
  el('rect', { x: 1040, y: 610, width: 520, height: 150, rx: 16, fill: '#0B120F', stroke: 'rgba(255,255,255,.08)' }, strip);
  const sp = leafPath(1080, 690, 360, 60);
  el('clipPath', { id: 'stripClip' }, Kit.defs).appendChild(el('path', { d: sp }));
  const stripLeaf = el('g', { 'clip-path': 'url(#stripClip)' }, strip);
  el('path', { d: sp, fill: '#1D2140' }, stripLeaf);
  el('rect', { x: 1220, y: 600, width: 70, height: 180, fill: '#C99A3E' }, stripLeaf);
  el('rect', { x: 1216, y: 618, width: 78, height: 144, fill: '#111', opacity: .9 }, strip);
  const paperOff = el('rect', { x: 1216, y: 618, width: 78, height: 144, fill: '#111' }, strip);

  /* ================= state ================= */
  const S = { leaf: { boiled: 0, iodine: 0 }, tube: { result: 0 }, strip: { lift: 0 } };
  function render() {
    boiled.setAttribute('opacity', S.leaf.boiled);
    stained.setAttribute('opacity', S.leaf.iodine);
    outHalf.res.setAttribute('opacity', S.tube.result);
    inHalf.res.setAttribute('opacity', S.tube.result);
    paperOff.setAttribute('opacity', 1 - S.strip.lift);
  }

  window.Scenes = {
    S, render,
    refs: { board, lab, tube, dropper, drop, benchNote, hitOut, hitIn, strip, tubeG, kohLabel },
    geo: { LX, LY, LL, LW, TX, TY, TL, CUT },
    leafPath, blob,
  };
})();
