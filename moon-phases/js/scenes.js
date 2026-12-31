/* Scenes: every drawing on the lesson stage (1600 x 900 SVG).
   All scene state lives in Scenes.S; render() turns S into SVG every frame,
   so the GSAP timeline (and the learner's drags) only ever change numbers. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('svg');
  const CHALK = '#F2C14E', CHALK2 = '#ECE4CE', INK_DARK = '#1C2331';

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
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rad = (d) => d * Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap1 = (p) => ((p % 1) + 1) % 1;

  /* ---------- defs ---------- */
  const defs = el('defs', null, svg);
  defs.innerHTML = `
    <radialGradient id="gMoon" cx="42%" cy="40%" r="68%">
      <stop offset="0" stop-color="#FFFAEE"/><stop offset=".62" stop-color="#E7DFCB"/><stop offset="1" stop-color="#C4B99F"/>
    </radialGradient>
    <linearGradient id="gNight" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#08111F"/><stop offset=".75" stop-color="#16243B"/><stop offset="1" stop-color="#1F3150"/>
    </linearGradient>
    <linearGradient id="gSpace" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#060A13"/><stop offset="1" stop-color="#0B1220"/>
    </linearGradient>
    <linearGradient id="gRoom" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0C1017"/><stop offset="1" stop-color="#141A24"/>
    </linearGradient>
    <radialGradient id="gSun" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#FFF6D8"/><stop offset=".55" stop-color="#FFD46E"/><stop offset="1" stop-color="#F2A229"/>
    </radialGradient>
    <radialGradient id="gSunHalo" cx="50%" cy="50%" r="50%">
      <stop offset=".62" stop-color="#FFC857" stop-opacity=".22"/><stop offset="1" stop-color="#FFC857" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gBeam" gradientUnits="userSpaceOnUse" x1="-330" y1="0" x2="0" y2="0">
      <stop offset="0" stop-color="#FFE6A3" stop-opacity=".5"/><stop offset="1" stop-color="#FFE6A3" stop-opacity=".08"/>
    </linearGradient>
    <radialGradient id="gBallLit" gradientUnits="userSpaceOnUse" cx="-70" cy="0" r="150">
      <stop offset="0" stop-color="#FFF5DA"/><stop offset=".65" stop-color="#EAD9B2"/><stop offset="1" stop-color="#A8957A"/>
    </radialGradient>
    <radialGradient id="gEarth" cx="35%" cy="35%" r="75%">
      <stop offset="0" stop-color="#5D9FD6"/><stop offset="1" stop-color="#1E5687"/>
    </radialGradient>`;

  /* ---------- moon phase geometry ----------
     p = 0 new, .25 first quarter (lit on the right, northern sky), .5 full, .75 last quarter */
  function litPath(cx, cy, r, p) {
    p = wrap1(p);
    const rx = r * Math.abs(Math.cos(2 * Math.PI * p));
    const top = `${cx} ${cy - r}`, bot = `${cx} ${cy + r}`;
    if (p < 0.5) return `M${top}A${r} ${r} 0 0 1 ${bot}A${rx} ${r} 0 0 ${p < 0.25 ? 0 : 1} ${top}Z`;
    return `M${top}A${r} ${r} 0 0 0 ${bot}A${rx} ${r} 0 0 ${p < 0.75 ? 0 : 1} ${top}Z`;
  }
  const PHASE_NAMES = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  const phaseName = (p) => PHASE_NAMES[Math.round(wrap1(p) * 8) % 8];

  let uid = 0;
  function makeMoon(parent, r) {
    const id = 'mclip' + (uid++);
    const g = el('g', null, parent);
    el('circle', { r, fill: '#1D2432', stroke: 'rgba(236,228,206,.10)', 'stroke-width': 1.5 }, g);
    const cp = el('clipPath', { id }, defs);
    const cpp = el('path', null, cp);
    const lit = el('g', { 'clip-path': `url(#${id})` }, g);
    el('circle', { r, fill: 'url(#gMoon)' }, lit);
    [[-.32, -.22, .30, .22], [.18, -.38, .18, .13], [.22, .12, .27, .2], [-.2, .34, .16, .12], [.04, .5, .1, .07], [-.52, .1, .1, .14]]
      .forEach(([x, y, a, b]) => el('ellipse', { cx: x * r, cy: y * r, rx: a * r, ry: b * r, fill: '#968B74', 'fill-opacity': .3 }, lit));
    const ecl = el('circle', { r, fill: '#7E3A1F', 'fill-opacity': 0 }, g);
    let last = -1;
    return {
      g, ecl,
      set(p) { if (p === last) return; last = p; cpp.setAttribute('d', litPath(0, 0, r, p)); },
      at(x, y) { g.setAttribute('transform', `translate(${x} ${y})`); }
    };
  }
  /* small standalone moon for HTML (quiz cards) */
  function moonSVG(p, label) {
    const r = 46;
    return `<svg viewBox="-50 -50 100 100" role="img" aria-label="${label || phaseName(p)}">
      <circle r="${r}" fill="#1D2432" stroke="rgba(236,228,206,.14)" stroke-width="1.5"/>
      <path d="${litPath(0, 0, r, p)}" fill="url(#gMoon)"/></svg>`;
  }

  function starfield(parent, n, seed, yMax, xMin) {
    const r = rng(seed), g = el('g', null, parent);
    for (let i = 0; i < n; i++) {
      const s = r();
      el('circle', { cx: (xMin || 0) + r() * (1600 - (xMin || 0)), cy: r() * yMax, r: .6 + s * s * 1.6, fill: '#EDEBE3', 'fill-opacity': .25 + r() * .6 }, g);
    }
    return g;
  }

  /* ================= SCENE 1: night sky over a town ================= */
  const sky = el('g', { id: 'sc-sky' }, svg);
  el('rect', { width: 1600, height: 900, fill: 'url(#gNight)' }, sky);
  starfield(sky, 170, 7, 640);
  const skyMoon = makeMoon(sky, 104);
  skyMoon.at(1060, 280);
  const dayLabels = ['One night', 'A week later', 'Another week later'].map((s) =>
    text(sky, 1060, 448, s, { class: 'hand', 'font-size': 38, fill: CHALK2, 'text-anchor': 'middle', opacity: 0 }));

  (function town() {
    const g = el('g', { fill: '#060B14' }, sky);
    const r = rng(21);
    let x = -20;
    const blocks = [];
    while (x < 1620) {
      const w = 90 + r() * 130, h = 120 + r() * 150;
      blocks.push([x, w, h]);
      x += w - 2;
    }
    blocks.forEach(([bx, w, h], i) => {
      const top = 900 - h;
      el('rect', { x: bx, y: top, width: w, height: h }, g);
      el('rect', { x: bx - 4, y: top - 8, width: w + 8, height: 10 }, g); // parapet
      if (i % 3 === 1) { // water tank on legs
        const tx = bx + w * 0.3;
        el('rect', { x: tx, y: top - 52, width: 44, height: 30, rx: 4 }, g);
        el('rect', { x: tx + 4, y: top - 24, width: 4, height: 18 }, g);
        el('rect', { x: tx + 36, y: top - 24, width: 4, height: 18 }, g);
      }
      const wr = rng(100 + i);
      for (let k = 0; k < 6; k++) {
        if (wr() > 0.34) continue;
        el('rect', { x: bx + 14 + wr() * (w - 40), y: top + 24 + wr() * (h - 60), width: 14, height: 18, fill: '#E8B851', 'fill-opacity': .55 }, g);
      }
    });
    // coconut palms
    [[300, 470], [1420, 500]].forEach(([px, py]) => {
      el('path', { d: `M${px} 900 Q${px - 30} ${(900 + py) / 2} ${px + 24} ${py}`, stroke: '#060B14', 'stroke-width': 13, fill: 'none', 'stroke-linecap': 'round' }, g);
      const fx = px + 24, fy = py;
      [[-150, 40], [-100, -30], [-30, -60], [50, -50], [120, -10], [150, 50], [-60, 70]].forEach(([dx, dy]) => {
        el('path', { d: `M${fx} ${fy} Q${fx + dx * 0.5} ${fy + dy - 40} ${fx + dx} ${fy + dy + 30}`, stroke: '#060B14', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, g);
      });
    });
  })();

  /* ================= SCENE 2: ball and torch in a dark room ================= */
  const BX = 620, BY = 410, BR = 112, TR = 330;
  const room = el('g', { id: 'sc-torch', opacity: 0, visibility: 'hidden' }, svg);
  el('rect', { width: 1600, height: 900, fill: 'url(#gRoom)' }, room);
  el('rect', { y: 760, width: 1600, height: 140, fill: '#151B25' }, room);
  el('line', { x1: 0, y1: 760, x2: 1600, y2: 760, stroke: 'rgba(255,255,255,.05)', 'stroke-width': 2 }, room);
  el('line', { x1: BX, y1: 0, x2: BX, y2: BY - BR, stroke: '#4F5663', 'stroke-width': 2 }, room);
  const torchTrack = el('circle', { cx: BX, cy: BY, r: TR, fill: 'none', stroke: CHALK2, 'stroke-opacity': .35, 'stroke-width': 2, 'stroke-dasharray': '4 12', opacity: 0 }, room);
  const beamG = el('g', null, room);
  const beam = el('polygon', { points: `${-TR + 6},-34 ${-TR + 6},34 0,${BR} 0,${-BR}`, fill: 'url(#gBeam)', opacity: 0 }, beamG);
  el('circle', { cx: BX, cy: BY, r: BR, fill: '#2A2F39' }, room);
  const litG = el('g', null, room);
  const ballLit = el('path', { d: `M0 ${-BR}A${BR} ${BR} 0 0 0 0 ${BR}Z`, fill: 'url(#gBallLit)', opacity: 0 }, litG);
  const torchG = el('g', null, room);
  el('rect', { x: -156, y: -25, width: 118, height: 50, rx: 9, fill: '#7B8492' }, torchG);
  for (let i = 0; i < 5; i++) el('rect', { x: -146 + i * 14, y: -25, width: 5, height: 50, fill: '#6A7381' }, torchG);
  el('rect', { x: -84, y: -32, width: 22, height: 8, rx: 3, fill: '#C9533A' }, torchG);
  el('path', { d: 'M-40 -30L0 -44L0 44L-40 30Z', fill: '#A5ADB9' }, torchG);
  el('ellipse', { cx: 0, rx: 6, ry: 42, fill: '#3A404B' }, torchG);
  const lensOn = el('ellipse', { cx: 0, rx: 6, ry: 42, fill: '#FFF1C4', opacity: 0 }, torchG);
  const torchHit = el('circle', { cx: -70, r: 90, fill: 'transparent', class: 'grab' }, torchG);

  /* ================= SCENE 3: top view of Sun, Earth, Moon ================= */
  const EX = 900, EY = 430, ER = 66, OR = 260, MR = 30;
  const space = el('g', { id: 'sc-orbit', opacity: 0, visibility: 'hidden' }, svg);
  el('rect', { width: 1600, height: 900, fill: 'url(#gSpace)' }, space);
  starfield(space, 150, 33, 900, 200);
  el('circle', { cx: -130, cy: EY, r: 400, fill: 'url(#gSunHalo)' }, space);
  el('circle', { cx: -130, cy: EY, r: 270, fill: 'url(#gSun)' }, space);
  const rays = el('g', { stroke: '#FFD98A', 'stroke-opacity': .1, 'stroke-width': 2 }, space);
  for (let y = 110; y <= 790; y += 85) el('line', { x1: 200, y1: y, x2: 1590, y2: y }, rays);
  const shadow = el('g', { opacity: 0 }, space);
  el('polygon', { points: `${EX},${EY - ER} 1600,${EY - 40} 1600,${EY + 40} ${EX},${EY + ER}`, fill: '#000', 'fill-opacity': .6 }, shadow);
  el('path', { d: `M${EX} ${EY - ER}L1600 ${EY - 40}M${EX} ${EY + ER}L1600 ${EY + 40}`, stroke: CHALK2, 'stroke-opacity': .4, 'stroke-width': 2, 'stroke-dasharray': '6 8' }, shadow);
  const orbitPath = el('circle', { cx: EX, cy: EY, r: OR, fill: 'none', stroke: CHALK2, 'stroke-opacity': .32, 'stroke-width': 2, 'stroke-dasharray': '6 10', opacity: 0 }, space);
  const earth = el('g', { transform: `translate(${EX} ${EY})` }, space);
  el('circle', { r: ER, fill: 'url(#gEarth)' }, earth);
  el('path', { d: 'M-30 -40 q20 -14 34 -4 q8 12 -6 22 q-16 6 -10 20 q-10 10 -22 -2 q-10 -18 4 -36z', fill: '#4F935B', 'fill-opacity': .9 }, earth);
  el('path', { d: 'M18 8 q20 -6 30 8 q4 18 -12 30 q-14 4 -20 -10 q-6 -14 2 -28z', fill: '#4F935B', 'fill-opacity': .9 }, earth);
  el('path', { d: `M0 ${-ER}A${ER} ${ER} 0 0 1 0 ${ER}Z`, fill: '#040812', 'fill-opacity': .62 }, earth);
  const sight = el('line', { 'pointer-events': 'none', stroke: CHALK, 'stroke-width': 2, 'stroke-dasharray': '3 7', 'stroke-linecap': 'round', opacity: 0 }, space);
  const person = el('g', { opacity: 0 }, space);
  el('line', { x1: 0, y1: 0, x2: 0, y2: -14, stroke: CHALK, 'stroke-width': 3, 'stroke-linecap': 'round' }, person);
  el('line', { x1: -6, y1: -10, x2: 6, y2: -10, stroke: CHALK, 'stroke-width': 3, 'stroke-linecap': 'round' }, person);
  el('circle', { cy: -20, r: 5.5, fill: CHALK }, person);
  const moonTop = el('g', { opacity: 0 }, space);
  el('circle', { r: MR, fill: '#1D2432', stroke: 'rgba(236,228,206,.2)', 'stroke-width': 1.5 }, moonTop);
  el('path', { d: `M0 ${-MR}A${MR} ${MR} 0 0 0 0 ${MR}Z`, fill: 'url(#gMoon)' }, moonTop);
  const moonEcl = el('circle', { r: MR, fill: '#7E3A1F', 'fill-opacity': 0 }, moonTop);
  const visArc = el('path', { 'pointer-events': 'none', fill: 'none', stroke: CHALK, 'stroke-width': 3, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round', opacity: 0 }, space);
  const moonHit = el('circle', { r: 64, fill: 'transparent', class: 'grab' }, moonTop);
  const inset = el('g', { opacity: 0, 'pointer-events': 'none' }, space);
  el('rect', { x: 1250, y: 56, width: 310, height: 336, rx: 20, fill: '#0A1120', 'fill-opacity': .94, stroke: 'rgba(236,228,206,.16)', 'stroke-width': 1.5 }, inset);
  text(inset, 1405, 100, 'From Earth you see', { class: 'sans', 'font-size': 22, fill: '#A9B2C1', 'text-anchor': 'middle' });
  const insetMoon = makeMoon(inset, 88);
  insetMoon.at(1405, 226);
  const insetName = text(inset, 1405, 364, '', { class: 'hand', 'font-size': 30, fill: CHALK, 'text-anchor': 'middle' });

  /* ================= SCENE 4: the phase strip ================= */
  const strip = el('g', { id: 'sc-phases', opacity: 0, visibility: 'hidden' }, svg);
  el('rect', { width: 1600, height: 900, fill: 'url(#gNight)' }, strip);
  starfield(strip, 90, 55, 900);
  const PH = [0, .125, .25, .375, .5, .625, .75, .875];
  const PH_LABEL = [['New', 'Moon'], ['Waxing', 'crescent'], ['First', 'quarter'], ['Waxing', 'gibbous'], ['Full', 'Moon'], ['Waning', 'gibbous'], ['Last', 'quarter'], ['Waning', 'crescent']];
  const stripX = (i) => 142 + i * 188;
  const stripMoons = PH.map((p, i) => {
    const g = el('g', { opacity: 0 }, strip);
    const m = makeMoon(g, 60);
    m.at(stripX(i), 370);
    m.set(p);
    const t = el('text', { class: 'hand', 'font-size': 25, fill: CHALK2, 'text-anchor': 'middle' }, g);
    PH_LABEL[i].forEach((s, k) => { const ts = el('tspan', { x: stripX(i), y: 470 + k * 30 }, t); ts.textContent = s; });
    return g;
  });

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
    bracket(x1, x2, y, color) { // a curly-ish bracket opening downward
      const m = (x1 + x2) / 2;
      return stroke(`M${x1} ${y + 18}Q${x1} ${y} ${x1 + 24} ${y}L${m - 20} ${y}Q${m} ${y} ${m} ${y - 16}Q${m} ${y} ${m + 20} ${y}L${x2 - 24} ${y}Q${x2} ${y} ${x2} ${y + 18}`, color);
    },
    cross(cx, cy, s, color) {
      return [stroke(`M${cx - s} ${cy - s}L${cx + s} ${cy + s}`, color || '#E9806A', 6), stroke(`M${cx + s} ${cy - s}L${cx - s} ${cy + s}`, color || '#E9806A', 6)];
    },
    text(x, y, str, o) {
      o = o || {};
      return text(ann, x, y, str, { class: 'hand', 'font-size': o.size || 34, fill: o.color || CHALK2, 'text-anchor': o.anchor || 'start', opacity: 0 });
    },
    eye(cx, cy) {
      return [stroke(`M${cx - 34} ${cy}Q${cx} ${cy - 30} ${cx + 34} ${cy}Q${cx} ${cy + 30} ${cx - 34} ${cy}`, CHALK2), A.circle(cx, cy, 9, 9, CHALK2)];
    },
    dashedCircle(cx, cy, r) {
      return el('circle', { cx, cy, r, fill: 'none', stroke: CHALK2, 'stroke-opacity': .5, 'stroke-width': 3, 'stroke-dasharray': '6 9', opacity: 0 }, ann);
    }
  };

  /* ================= state + render ================= */
  const S = {
    sky: { p: .5 },
    torch: { phi: 180, on: 0 },
    orbit: { theta: 180, moon: 0, person: 0, sight: 0, vis: 0, inset: 0, shadow: 0 },
  };
  const orbitPhase = (theta) => wrap1((180 - theta) / 360);
  const moonXY = (theta) => [EX + OR * Math.cos(rad(theta)), EY + OR * Math.sin(rad(theta))];

  function render() {
    skyMoon.set(S.sky.p);

    const T = S.torch, ph = rad(T.phi);
    torchG.setAttribute('transform', `translate(${(BX + TR * Math.cos(ph)).toFixed(1)} ${(BY + TR * Math.sin(ph)).toFixed(1)}) rotate(${(T.phi + 180).toFixed(2)})`);
    const fr = `translate(${BX} ${BY}) rotate(${(T.phi - 180).toFixed(2)})`;
    beamG.setAttribute('transform', fr); litG.setAttribute('transform', fr);
    beam.setAttribute('opacity', T.on); ballLit.setAttribute('opacity', T.on); lensOn.setAttribute('opacity', T.on);

    const O = S.orbit, th = O.theta, [mx, my] = moonXY(th);
    moonTop.setAttribute('transform', `translate(${mx.toFixed(1)} ${my.toFixed(1)})`);
    moonTop.setAttribute('opacity', O.moon);
    const c = Math.cos(rad(th)), s = Math.sin(rad(th));
    person.setAttribute('transform', `translate(${(EX + ER * c).toFixed(1)} ${(EY + ER * s).toFixed(1)}) rotate(${(th + 90).toFixed(2)})`);
    person.setAttribute('opacity', O.person);
    sight.setAttribute('x1', EX + (ER + 30) * c); sight.setAttribute('y1', EY + (ER + 30) * s);
    sight.setAttribute('x2', mx - (MR + 10) * c); sight.setAttribute('y2', my - (MR + 10) * s);
    sight.setAttribute('opacity', O.sight * .8);
    // the half of the Moon that faces Earth
    const a0 = rad(th + 90), a1 = rad(th + 270), vr = MR + 9;
    visArc.setAttribute('d', `M${mx + vr * Math.cos(a0)} ${my + vr * Math.sin(a0)}A${vr} ${vr} 0 0 1 ${mx + vr * Math.cos(a1)} ${my + vr * Math.sin(a1)}`);
    visArc.setAttribute('opacity', O.vis);
    const p = orbitPhase(th);
    insetMoon.set(p);
    insetName.textContent = phaseName(p);
    inset.setAttribute('opacity', O.inset);
    shadow.setAttribute('opacity', O.shadow);
    const inShadow = mx > EX ? clamp(1 - Math.abs(my - EY) / 44, 0, 1) * O.shadow : 0;
    moonEcl.setAttribute('fill-opacity', inShadow * .75);
    insetMoon.ecl.setAttribute('fill-opacity', inShadow * .7);
  }

  /* ================= pointer helpers for interactive moments ================= */
  function svgPoint(e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function drag(target, onMove, onEnd) {
    target.classList.add('is-live');
    let active = false;
    const down = (e) => { active = true; target.setPointerCapture(e.pointerId); onMove(svgPoint(e), 'start'); e.preventDefault(); };
    const move = (e) => { if (active) onMove(svgPoint(e), 'move'); };
    const up = (e) => { if (!active) return; active = false; onEnd && onEnd(svgPoint(e)); };
    target.addEventListener('pointerdown', down);
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
    return () => {
      target.classList.remove('is-live');
      target.removeEventListener('pointerdown', down);
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
  }

  window.Scenes = {
    S, render, A, el, moonSVG, litPath, phaseName, orbitPhase, moonXY, drag,
    geo: { BX, BY, BR, TR, EX, EY, ER, OR, MR, stripX },
    refs: { sky, room, space, strip, dayLabels, torchTrack, torchHit, moonHit, orbitPath, stripMoons, rays },
  };
  render();
})();
