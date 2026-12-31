/* 11.8 The C4 Pathway & Kranz Anatomy — drawings.
   Scenes: board (chalk talk), kranz (C3 vs C4 leaf cross-section under microscope),
   hatch (NCERT Fig. 11.9 two-cell Mesophyll <-> Bundle Sheath Hatch & Slack diagram). */
(function () {
  const { el, text, rng, scene, addDefs, C } = Kit;

  addDefs(`
    <radialGradient id="microBg" cx="50%" cy="45%" r="72%">
      <stop offset="0" stop-color="#1D332B"/><stop offset=".68" stop-color="#13231D"/><stop offset="1" stop-color="#0B1511"/>
    </radialGradient>
    <radialGradient id="lensField" cx="50%" cy="48%" r="52%">
      <stop offset="0" stop-color="#F6F4E8"/><stop offset=".85" stop-color="#EAE5D1"/><stop offset="1" stop-color="#CFC8AE"/>
    </radialGradient>
    <linearGradient id="mesoFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#284E3A"/><stop offset="1" stop-color="#1F3E2E"/>
    </linearGradient>
    <linearGradient id="bsFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#234838"/><stop offset="1" stop-color="#173327"/>
    </linearGradient>`);

  /* ================= 1. Board (chalk talk) ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. Kranz anatomy microscope comparison ================= */
  const kranz = scene('sc-kranz', { bg: 'url(#microBg)' });

  function drawEpidermis(parent, x0, y, w, isBottom) {
    const n = 11, cw = w / n;
    for (let i = 0; i < n; i++) {
      if (isBottom && i === 5) {
        // stoma pore + guard cells
        el('ellipse', { cx: x0 + i * cw + cw * 0.25, cy: y + 11, rx: 10, ry: 8, fill: '#9CCB89', stroke: '#4A6B44', 'stroke-width': 2 }, parent);
        el('ellipse', { cx: x0 + i * cw + cw * 0.75, cy: y + 11, rx: 10, ry: 8, fill: '#9CCB89', stroke: '#4A6B44', 'stroke-width': 2 }, parent);
        continue;
      }
      el('rect', { x: x0 + i * cw + 1, y, width: cw - 2, height: 22, rx: 6, fill: '#D9DFB8', stroke: '#7A8762', 'stroke-width': 1.8 }, parent);
    }
  }

  function buildScope(cx, cy, titleStr, subStr) {
    const g = el('g', null, kranz);
    el('circle', { cx, cy, r: 268, fill: '#0D1714', stroke: '#355447', 'stroke-width': 8 }, g);
    const clipId = 'scopeClip' + Math.round(cx);
    el('clipPath', { id: clipId }, Kit.defs).appendChild(el('circle', { cx, cy, r: 256 }));
    const field = el('g', { 'clip-path': `url(#${clipId})` }, g);
    el('circle', { cx, cy, r: 256, fill: 'url(#lensField)' }, field);
    text(kranz, cx, 118, titleStr, { class: 'hand', 'font-size': 40, fill: C.chalk, 'text-anchor': 'middle' });
    text(kranz, cx, 154, subStr, { class: 'sans', 'font-size': 21, fill: '#9EB5A9', 'text-anchor': 'middle' });
    return { g, field };
  }

  // Left: C3 leaf cross-section (Wheat)
  const sc3 = buildScope(430, 446, 'C\u2083 Leaf (Wheat)', 'Ordinary mesophyll · No Kranz wreath');
  drawEpidermis(sc3.field, 174, 248, 512, false);
  drawEpidermis(sc3.field, 174, 622, 512, true);
  // Palisade mesophyll row
  for (let i = 0; i < 9; i++) {
    const x = 200 + i * 52;
    el('rect', { x, y: 278, width: 42, height: 96, rx: 16, fill: '#B6DF9E', stroke: '#4A7C44', 'stroke-width': 2.2 }, sc3.field);
    for (let k = 0; k < 4; k++) el('circle', { cx: x + 12 + (k % 2) * 18, cy: 298 + Math.floor(k / 2) * 44, r: 5.5, fill: '#2D6F32' }, sc3.field);
  }
  // Spongy mesophyll with wide air spaces
  const c3Spongy = [[225, 430], [295, 410], [250, 505], [320, 555], [545, 415], [610, 455], [560, 535], [625, 565], [430, 575]];
  c3Spongy.forEach(([sx, sy]) => {
    el('ellipse', { cx: sx, cy: sy, rx: 30, ry: 23, fill: '#C3E6AC', stroke: '#4A7C44', 'stroke-width': 2 }, sc3.field);
    el('circle', { cx: sx - 11, cy: sy - 5, r: 5, fill: '#2D6F32' }, sc3.field);
    el('circle', { cx: sx + 10, cy: sy + 6, r: 5, fill: '#2D6F32' }, sc3.field);
  });
  // Small vascular bundle with thin, chloroplast-poor sheath
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    el('circle', { cx: 430 + Math.cos(a) * 58, cy: 468 + Math.sin(a) * 58, r: 16, fill: '#E8E4CE', stroke: '#97947A', 'stroke-width': 1.6 }, sc3.field);
  }
  el('circle', { cx: 430, cy: 468, r: 40, fill: '#DFC7A7', stroke: '#8E5E3B', 'stroke-width': 2.5 }, sc3.field);
  for (let i = 0; i < 5; i++) el('circle', { cx: 414 + i * 8, cy: 456 + (i % 2) * 14, r: 5.5, fill: '#B85D43' }, sc3.field);

  // Right: C4 leaf cross-section (Maize — Kranz anatomy)
  const sc4 = buildScope(1150, 446, 'C\u2084 Leaf (Maize)', 'Kranz (\u201cwreath\u201d) anatomy around vein');
  drawEpidermis(sc4.field, 894, 248, 512, false);
  drawEpidermis(sc4.field, 894, 622, 512, true);

  // Outer ring of radiating mesophyll cells + neighbour cells
  const c4MesoOuter = el('g', null, sc4.field);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const mx = 1150 + Math.cos(a) * 158, my = 446 + Math.sin(a) * 138;
    el('ellipse', {
      cx: mx, cy: my, rx: 33, ry: 22,
      transform: `rotate(${(a * 180 / Math.PI).toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})`,
      fill: '#C4E7AE', stroke: '#4E8246', 'stroke-width': 2
    }, c4MesoOuter);
    el('circle', { cx: mx - 8, cy: my - 4, r: 4.8, fill: '#357B3A' }, c4MesoOuter);
    el('circle', { cx: mx + 9, cy: my + 5, r: 4.8, fill: '#357B3A' }, c4MesoOuter);
  }
  // Extra corner mesophyll cells
  [[945, 315], [935, 446], [950, 575], [1355, 315], [1365, 446], [1350, 575]].forEach(([mx, my]) => {
    el('ellipse', { cx: mx, cy: my, rx: 28, ry: 22, fill: '#C4E7AE', stroke: '#4E8246', 'stroke-width': 2 }, c4MesoOuter);
    el('circle', { cx: mx - 7, cy: my, r: 4.5, fill: '#357B3A' }, c4MesoOuter);
    el('circle', { cx: mx + 8, cy: my + 3, r: 4.5, fill: '#357B3A' }, c4MesoOuter);
  });

  // Kranz wreath: tight ring of 10 large, thick-walled bundle sheath cells with NO air gaps!
  const wreathGlow = el('circle', { cx: 1150, cy: 446, r: 108, fill: 'none', stroke: C.yellow, 'stroke-width': 16, opacity: 0 }, sc4.field);
  const wreathG = el('g', null, sc4.field);
  const wreathWalls = [], wreathChloros = [];
  const N_BS = 10, R_IN = 50, R_OUT = 108;
  for (let i = 0; i < N_BS; i++) {
    const a0 = (i / N_BS) * Math.PI * 2, a1 = ((i + 1) / N_BS) * Math.PI * 2, am = (a0 + a1) / 2;
    const x1 = 1150 + Math.cos(a0) * R_IN, y1 = 446 + Math.sin(a0) * R_IN;
    const x2 = 1150 + Math.cos(a0) * R_OUT, y2 = 446 + Math.sin(a0) * R_OUT;
    const x3 = 1150 + Math.cos(a1) * R_OUT, y3 = 446 + Math.sin(a1) * R_OUT;
    const x4 = 1150 + Math.cos(a1) * R_IN, y4 = 446 + Math.sin(a1) * R_IN;
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${R_OUT} ${R_OUT} 0 0 1 ${x3.toFixed(1)} ${y3.toFixed(1)}L${x4.toFixed(1)} ${y4.toFixed(1)}A${R_IN} ${R_IN} 0 0 0 ${x1.toFixed(1)} ${y1.toFixed(1)}Z`;
    const cell = el('path', { d, fill: '#8FD186', stroke: '#214D28', 'stroke-width': 4.5, 'stroke-linejoin': 'round' }, wreathG);
    wreathWalls.push(cell);
    // Dense cluster of large chloroplasts inside each bundle sheath cell
    const cg = el('g', null, wreathG);
    [-0.17, 0, 0.17].forEach((da) => {
      [68, 88].forEach((rr) => {
        el('circle', { cx: 1150 + Math.cos(am + da) * rr, cy: 446 + Math.sin(am + da) * rr, r: 6.8, fill: '#145523' }, cg);
      });
    });
    wreathChloros.push(cg);
  }
  // Vascular bundle center (xylem + phloem)
  el('circle', { cx: 1150, cy: 446, r: 49, fill: '#E4C9A4', stroke: '#7B4F30', 'stroke-width': 3 }, sc4.field);
  [[1136, 434, 8], [1164, 434, 8], [1150, 448, 9], [1138, 462, 6], [1162, 462, 6]].forEach(([vx, vy, vr]) => {
    el('circle', { cx: vx, cy: vy, r: vr, fill: '#B8533C', stroke: '#6E2B1C', 'stroke-width': 1.8 }, sc4.field);
  });

  /* ================= 3. Hatch & Slack Two-Cell Diagram (NCERT Fig. 11.9) ================= */
  const hatch = scene('sc-hatch', { bg: 'url(#microBg)' });

  // Atmospheric CO2 entry at top-right/center-left, keeping x < 900, y < 165 clear for 'chip' panel!
  const airG = el('g', null, hatch);
  text(airG, 1180, 96, 'Atmospheric CO\u2082', { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });
  el('path', { d: 'M1180 110L1180 164', stroke: C.blue, 'stroke-width': 3.5, 'stroke-dasharray': '6 5' }, airG);
  el('path', { d: 'M1171 154L1180 168L1189 154', fill: 'none', stroke: C.blue, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, airG);

  // MESOPHYLL CELL (Top: y = 175..430, x = 180..1420)
  const mesoCell = el('g', null, hatch);
  el('rect', { x: 180, y: 175, width: 1240, height: 255, rx: 34, fill: 'url(#mesoFill)', stroke: '#7CC67E', 'stroke-width': 5 }, mesoCell);
  el('rect', { x: 190, y: 185, width: 1220, height: 235, rx: 26, fill: 'none', stroke: '#BCE6B5', 'stroke-width': 1.8, 'stroke-opacity': 0.5 }, mesoCell);
  text(mesoCell, 224, 224, 'MESOPHYLL CELL', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: '#BCE6B5' });
  // Enzyme status badge
  el('rect', { x: 224, y: 238, width: 295, height: 36, rx: 10, fill: 'rgba(12,26,20,.65)', stroke: 'rgba(188,230,181,.35)' }, mesoCell);
  text(mesoCell, 371, 263, 'Has PEPcase · No RuBisCO', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });

  // PLASMODESMATA CHANNELS (y = 430..480)
  const plasmoG = el('g', null, hatch);
  // Left channel (C4 acid going down at x = 620)
  el('rect', { x: 586, y: 424, width: 68, height: 62, fill: '#224736' }, plasmoG);
  el('line', { x1: 586, y1: 428, x2: 586, y2: 482, stroke: '#9FD99B', 'stroke-width': 4 }, plasmoG);
  el('line', { x1: 654, y1: 428, x2: 654, y2: 482, stroke: '#9FD99B', 'stroke-width': 4 }, plasmoG);
  // Right channel (C3 acid going up at x = 1040)
  el('rect', { x: 1006, y: 424, width: 68, height: 62, fill: '#224736' }, plasmoG);
  el('line', { x1: 1006, y1: 428, x2: 1006, y2: 482, stroke: '#9FD99B', 'stroke-width': 4 }, plasmoG);
  el('line', { x1: 1074, y1: 428, x2: 1074, y2: 482, stroke: '#9FD99B', 'stroke-width': 4 }, plasmoG);
  text(plasmoG, 830, 462, 'Plasmodesmata', { class: 'hand', 'font-size': 27, fill: '#B6CEBF', 'text-anchor': 'middle' });

  // BUNDLE SHEATH CELL (Bottom: y = 480..742, x = 180..1420) — EXTRA THICK GAS-TIGHT WALL!
  const bsCell = el('g', null, hatch);
  el('rect', { x: 180, y: 480, width: 1240, height: 262, rx: 36, fill: 'url(#bsFill)', stroke: '#D4A857', 'stroke-width': 13 }, bsCell);
  el('rect', { x: 194, y: 494, width: 1212, height: 234, rx: 25, fill: 'none', stroke: '#7CC67E', 'stroke-width': 3 }, bsCell);
  text(bsCell, 224, 536, 'BUNDLE SHEATH CELL', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: '#F2D694' });
  text(bsCell, 224, 562, 'Thick gas-tight wall', { class: 'hand', 'font-size': 22, fill: '#D4A857' });
  el('rect', { x: 224, y: 576, width: 310, height: 36, rx: 10, fill: 'rgba(12,26,20,.65)', stroke: 'rgba(242,214,148,.4)' }, bsCell);
  text(bsCell, 379, 601, 'Has RuBisCO · No PEPcase', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });

  // ---- 4 Pathway Stations inside the Two-Cell Factory ----
  function pillBox(parent, cx, cy, w, h, title, sub, borderCol) {
    const g = el('g', null, parent);
    const r = el('rect', { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 18, fill: 'rgba(11,22,17,.78)', stroke: borderCol, 'stroke-width': 3 }, g);
    text(g, cx, cy - (sub ? 6 : -8), title, { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
    if (sub) text(g, cx, cy + 22, sub, { class: 'hand', 'font-size': 21, fill: borderCol, 'text-anchor': 'middle' });
    return { g, r };
  }

  // Station 1: Fixation in Mesophyll (PEP 3C + HCO3- --PEPcase--> OAA 4C)
  const st1G = el('g', { opacity: 0 }, hatch);
  // Bicarbonate entry from top
  text(st1G, 770, 224, 'HCO\u2083\u207b (1C)', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });
  pillBox(st1G, 880, 315, 175, 76, 'PEP (3C)', 'primary acceptor', C.blue);
  // Arrow from PEP + HCO3- leftward to OAA (4C)
  el('path', { d: 'M790 315L708 315', stroke: C.yellow, 'stroke-width': 4, fill: 'none' }, st1G);
  el('path', { d: 'M770 236Q762 295 724 315', stroke: C.blue, 'stroke-width': 3, fill: 'none' }, st1G);
  el('path', { d: 'M720 306L705 315L720 324', stroke: C.yellow, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, st1G);
  text(st1G, 750, 352, 'PEPcase', { class: 'hand', 'font-size': 25, fill: C.yellow, 'text-anchor': 'middle' });
  const boxOAA = pillBox(st1G, 610, 315, 185, 82, 'OAA (4C)', 'malic / aspartic acid', C.yellow);

  // Station 2: Transport of C4 acid across plasmodesmata into Bundle Sheath
  const st2G = el('g', { opacity: 0 }, hatch);
  el('path', { d: 'M620 358L620 532', stroke: C.yellow, 'stroke-width': 5, fill: 'none' }, st2G);
  el('path', { d: 'M609 518L620 536L631 518', stroke: C.yellow, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, st2G);
  el('rect', { x: 428, y: 382, width: 146, height: 40, rx: 10, fill: 'rgba(11,22,17,.85)', stroke: C.yellow, 'stroke-width': 2 }, st2G);
  text(st2G, 501, 409, 'Transport (4C)', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });

  // Station 3: Decarboxylation & Calvin cycle in Bundle Sheath
  const st3G = el('g', { opacity: 0 }, hatch);
  const boxBS4 = pillBox(st3G, 620, 582, 180, 78, 'C\u2084 acid (4C)', 'decarboxylation', C.orange);
  // Splits downward-right to CO2 -> Calvin Cycle, and rightward to C3 acid (3C)
  el('path', { d: 'M620 622Q620 688 710 688', stroke: C.green, 'stroke-width': 4.5, fill: 'none' }, st3G);
  el('path', { d: 'M696 679L713 688L696 697', stroke: C.green, 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }, st3G);
  text(st3G, 650, 668, 'CO\u2082', { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });
  // Calvin cycle loop + RuBisCO
  const calvinBox = pillBox(st3G, 835, 678, 230, 82, 'Calvin Cycle', 'RuBisCO \u2192 Sugar', C.green);
  // C3 acid formed
  el('path', { d: 'M712 582L940 582', stroke: C.blue, 'stroke-width': 4, fill: 'none' }, st3G);
  el('path', { d: 'M926 573L943 582L926 591', stroke: C.blue, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, st3G);
  const boxC3 = pillBox(st3G, 1040, 582, 185, 78, 'C\u2083 acid (3C)', 'pyruvic acid', C.blue);

  // Station 4: Return to Mesophyll & Regeneration of PEP (spending 2 ATP)
  const st4G = el('g', { opacity: 0 }, hatch);
  el('path', { d: 'M1040 540L1040 356', stroke: C.blue, 'stroke-width': 4.5, fill: 'none' }, st4G);
  el('path', { d: 'M1029 370L1040 352L1051 370', stroke: C.blue, 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }, st4G);
  const boxRegen = pillBox(st4G, 1145, 315, 210, 82, 'Regeneration', '2 ATP \u2192 AMP', C.pink);
  el('path', { d: 'M1038 315L972 315', stroke: C.blue, 'stroke-width': 4, fill: 'none' }, st4G);
  el('path', { d: 'M985 306L969 315L985 324', stroke: C.blue, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, st4G);

  // Interactive tap rings + hit targets for the 4 stations during the shuttle gate
  const tapPrompts = el('g', { opacity: 0 }, hatch);
  function makeStationHit(cx, cy, w, h, numStr) {
    const g = el('g', null, tapPrompts);
    const ring = el('rect', {
      x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 22,
      fill: 'rgba(242,193,78,.08)', stroke: C.yellow, 'stroke-width': 3, 'stroke-dasharray': '8 7'
    }, g);
    const badge = el('circle', { cx: cx + w / 2 - 8, cy: cy - h / 2 + 8, r: 18, fill: C.yellow }, g);
    const bTxt = text(g, cx + w / 2 - 8, cy - h / 2 + 15, numStr, { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#17231D', 'text-anchor': 'middle' });
    const hit = el('rect', { x: cx - w / 2 - 10, y: cy - h / 2 - 10, width: w + 20, height: h + 20, rx: 24, fill: 'transparent', class: 'tappable' }, hatch);
    return { g, ring, badge, bTxt, hit };
  }
  const hit1 = makeStationHit(745, 315, 455, 118, '?');
  const hit2 = makeStationHit(545, 448, 250, 96, '?');
  const hit3 = makeStationHit(730, 635, 420, 185, '?');
  const hit4 = makeStationHit(1135, 370, 260, 180, '?');

  // Animated Carbon Atom Packet (shows 3 blue backbone carbons + 1 bright yellow shuttled carbon!)
  const packet = el('g', { opacity: 0 }, hatch);
  const cDots = [
    el('circle', { cx: -24, cy: 0, r: 10, fill: C.blue, stroke: '#fff', 'stroke-width': 2 }, packet),
    el('circle', { cx: -8, cy: 0, r: 10, fill: C.blue, stroke: '#fff', 'stroke-width': 2 }, packet),
    el('circle', { cx: 8, cy: 0, r: 10, fill: C.blue, stroke: '#fff', 'stroke-width': 2 }, packet),
    el('circle', { cx: 24, cy: 0, r: 11, fill: C.yellow, stroke: '#fff', 'stroke-width': 2.5 }, packet),
  ];

  /* ================= State & Render ================= */
  const S = {
    kranz: { glow: 0, chloros: 1 },
    shuttle: { x: 880, y: 315, show: 0, hasFourth: 0, stepDone: 0 }
  };

  function render() {
    wreathGlow.setAttribute('opacity', S.kranz.glow);
    packet.setAttribute('opacity', S.shuttle.show);
    packet.setAttribute('transform', `translate(${S.shuttle.x.toFixed(1)}, ${S.shuttle.y.toFixed(1)})`);
    cDots[3].setAttribute('opacity', S.shuttle.hasFourth);

    const hits = [hit1, hit2, hit3, hit4];
    hits.forEach((h, idx) => {
      const done = S.shuttle.stepDone > idx;
      h.ring.setAttribute('stroke', done ? C.green : C.yellow);
      h.ring.setAttribute('fill', done ? 'rgba(147,208,140,.16)' : 'rgba(242,193,78,.07)');
      h.badge.setAttribute('fill', done ? C.green : C.yellow);
      h.bTxt.textContent = done ? '\u2713' : '?';
    });
  }

  window.Scenes = {
    S, render,
    refs: {
      board, kranz, hatch,
      wreathGlow, wreathWalls, wreathChloros,
      st1G, st2G, st3G, st4G,
      boxOAA, boxBS4, calvinBox, boxC3, boxRegen,
      tapPrompts, hit1, hit2, hit3, hit4, packet
    }
  };
})();
