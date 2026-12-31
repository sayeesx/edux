/* 11.3 Where Does Photosynthesis Take Place? — drawings.
   Scenes:
     sc-board  : chalkboard (hook, division of labour summary)
     sc-meso   : leaf mesophyll cross-section with live light-driven chloroplast alignment
     sc-chloro : hand-crafted chloroplast cutaway (NCERT Fig. 11.2) + division of labour glow */
(function () {
  const { el, text, rng, clamp, lerp, lerpColor, scene, addDefs, C } = Kit;

  addDefs(`
    <radialGradient id="leafLab" cx="55%" cy="35%" r="75%">
      <stop offset="0" stop-color="#20382D"/><stop offset=".68" stop-color="#13221B"/><stop offset="1" stop-color="#0B1410"/>
    </radialGradient>
    <radialGradient id="chloroBg" cx="50%" cy="48%" r="72%">
      <stop offset="0" stop-color="#1B3328"/><stop offset=".7" stop-color="#112019"/><stop offset="1" stop-color="#09120E"/>
    </radialGradient>
    <radialGradient id="stromaFill" cx="50%" cy="46%" r="58%">
      <stop offset="0" stop-color="#326E4B"/><stop offset=".72" stop-color="#235237"/><stop offset="1" stop-color="#1A3E2A"/>
    </radialGradient>
    <linearGradient id="outerEnv" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#64B86D"/><stop offset="1" stop-color="#2B6B38"/>
    </linearGradient>
    <linearGradient id="thylaDisc" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#3C9148"/><stop offset=".45" stop-color="#7EE084"/><stop offset="1" stop-color="#2F7A3B"/>
    </linearGradient>`);

  /* ================= 1. Chalkboard ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. Mesophyll Cross-Section & Chloroplast Alignment ================= */
  const meso = scene('sc-meso', { bg: 'url(#leafLab)' });

  // Dynamic incident sunbeams from top onto the leaf surface (y = 0..240)
  const rayG = el('g', null, meso);
  const rayLines = [];
  for (let i = 0; i < 9; i++) {
    const x = 355 + i * 112;
    const ln = el('line', { x1: x, y1: 18, x2: x, y2: 222, stroke: '#FFE082', 'stroke-width': 4, 'stroke-dasharray': '12 10', 'stroke-linecap': 'round' }, rayG);
    const hd = el('polygon', { points: `${x - 8},212 ${x + 8},212 ${x},228`, fill: '#FFE082' }, rayG);
    rayLines.push({ ln, hd });
  }
  const sunWash = el('rect', { x: 300, y: 0, width: 1000, height: 245, fill: '#FFD86B', opacity: 0.06 }, meso);

  // Top-right live readout card (x = 1030..1548, y = 48..176 — zero overlap with top-left chip.wide!)
  const badgeG = el('g', null, meso);
  el('rect', { x: 1030, y: 48, width: 518, height: 124, rx: 18, fill: '#12211A', stroke: '#4A7A5E', 'stroke-width': 2.5 }, badgeG);
  const badgeMode = text(badgeG, 1058, 92, 'Dim morning light', { class: 'sans', 'font-size': 26, 'font-weight': 600, fill: C.yellow });
  const badgeSub = text(badgeG, 1058, 128, 'Chloroplasts: parallel to top & bottom walls', { class: 'hand', 'font-size': 24, fill: C.green });
  const badgeWhy = text(badgeG, 1058, 156, 'Goal: catch maximum light', { class: 'sans', 'font-size': 19, fill: '#A9C2B3' });

  // Waxy cuticle + transparent Upper Epidermis (x = 300..1300, y = 235..286)
  el('rect', { x: 300, y: 228, width: 1000, height: 8, rx: 4, fill: '#C7DCA8', opacity: 0.55 }, meso);
  for (let i = 0; i < 7; i++) {
    const ex = 304 + i * 142;
    el('rect', { x: ex, y: 238, width: 138, height: 46, rx: 12, fill: 'rgba(210,235,220,.14)', stroke: '#7AA889', 'stroke-width': 2.5 }, meso);
  }
  text(meso, 278, 267, 'upper epidermis', { class: 'hand', 'font-size': 25, fill: '#A8C8B4', 'text-anchor': 'end' });

  // Three tall Palisade Mesophyll Cells (x = 330..610, 660..940, 990..1270; y = 294..654)
  text(meso, 278, 470, 'mesophyll cells', { class: 'hand', 'font-size': 28, fill: C.green, 'text-anchor': 'end' });
  const cellXs = [330, 660, 990];
  const CW = 280, CY = 294, CH = 360;
  const allChloros = [];

  cellXs.forEach((cx0, ci) => {
    const cg = el('g', null, meso);
    // cellulose cell wall & plasma membrane
    el('rect', { x: cx0, y: CY, width: CW, height: CH, rx: 38, fill: '#193526', stroke: '#78BF84', 'stroke-width': 8 }, cg);
    el('rect', { x: cx0 + 9, y: CY + 9, width: CW - 18, height: CH - 18, rx: 31, fill: '#214532', stroke: '#A4DDA9', 'stroke-width': 2 }, cg);
    // central vacuole
    el('rect', { x: cx0 + 52, y: CY + 54, width: CW - 104, height: CH - 108, rx: 46, fill: '#183428', stroke: 'rgba(170,225,195,.32)', 'stroke-width': 2 }, cg);
    // small peripheral nucleus
    el('ellipse', { cx: cx0 + CW * 0.5, cy: CY + CH * 0.5, rx: 22, ry: 16, fill: '#355E4B', opacity: 0.45 }, cg);

    // 8 chloroplasts per cell:
    // Dim pose (t=0): 4 flat along top wall (y = CY+28), 4 flat along bottom wall (y = CY+CH-28), rot = 0 deg (parallel to incident wall!)
    // Bright pose (t=1): 4 vertical along left side wall (x = cx0+28), 4 vertical along right side wall (x = cx0+CW-28), rot = 90 deg!
    const dimSlots = [
      [cx0 + 58, CY + 29, 0], [cx0 + 112, CY + 27, 0], [cx0 + 168, CY + 27, 0], [cx0 + 222, CY + 29, 0],
      [cx0 + 58, CY + CH - 29, 0], [cx0 + 112, CY + CH - 27, 0], [cx0 + 168, CY + CH - 27, 0], [cx0 + 222, CY + CH - 29, 0],
    ];
    const brightSlots = [
      [cx0 + 29, CY + 72, 90], [cx0 + 28, CY + 138, 90], [cx0 + 28, CY + 216, 90], [cx0 + 29, CY + 284, 90],
      [cx0 + CW - 29, CY + 72, 90], [cx0 + CW - 28, CY + 138, 90], [cx0 + CW - 28, CY + 216, 90], [cx0 + CW - 29, CY + 284, 90],
    ];
    // Swap indices slightly so top-left goes to left-top, top-right goes to right-top smoothly without crossing vacuole!
    const mapBright = [0, 1, 4, 5, 3, 2, 7, 6];
    for (let k = 0; k < 8; k++) {
      const d = dimSlots[k], b = brightSlots[mapBright[k]];
      const node = el('g', null, cg);
      el('ellipse', { cx: 0, cy: 0, rx: 22, ry: 10.5, fill: '#57CA64', stroke: '#1F6B2C', 'stroke-width': 2.2 }, node);
      el('line', { x1: -13, y1: -2, x2: 13, y2: -2, stroke: '#B6F5B8', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, node);
      el('line', { x1: -10, y1: 3, x2: 10, y2: 3, stroke: '#2A8538', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, node);
      allChloros.push({ node, x0: d[0], y0: d[1], r0: d[2], x1: b[0], y1: b[1], r1: b[2], phase: (ci * 0.04 + (k % 4) * 0.02) });
    }
  });

  // Lower epidermis hint with stoma pore at bottom (y = 666..704)
  for (let i = 0; i < 7; i++) {
    if (i === 3) {
      // guard cells + stomatal pore
      el('ellipse', { cx: 774, cy: 684, rx: 26, ry: 14, fill: '#3A7D49', stroke: '#8FD698', 'stroke-width': 2 }, meso);
      el('ellipse', { cx: 826, cy: 684, rx: 26, ry: 14, fill: '#3A7D49', stroke: '#8FD698', 'stroke-width': 2 }, meso);
      continue;
    }
    el('rect', { x: 304 + i * 142, y: 664, width: 138, height: 38, rx: 12, fill: 'rgba(210,235,220,.12)', stroke: '#6B9679', 'stroke-width': 2 }, meso);
  }

  /* ================= 3. Chloroplast Cutaway (NCERT Fig. 11.2) ================= */
  const chloro = scene('sc-chloro', { bg: 'url(#chloroBg)' });
  const CX = 800, CCY = 445;

  // Outer membrane shell
  const chloroBody = el('g', null, chloro);
  el('ellipse', { cx: CX, cy: CCY + 14, rx: 530, ry: 232, fill: '#184225', stroke: '#72C97B', 'stroke-width': 6 }, chloroBody);
  el('ellipse', { cx: CX, cy: CCY, rx: 518, ry: 220, fill: 'url(#outerEnv)', stroke: '#9CE3A2', 'stroke-width': 3 }, chloroBody);
  // Inner membrane + intermembrane rim
  el('ellipse', { cx: CX, cy: CCY + 4, rx: 492, ry: 196, fill: '#153321', stroke: '#B6EEC0', 'stroke-width': 3.5 }, chloroBody);
  // Stroma fluid cavity
  const stromaMat = el('ellipse', { cx: CX, cy: CCY + 6, rx: 478, ry: 184, fill: 'url(#stromaFill)' }, chloroBody);
  const stromaGlowEl = el('ellipse', { cx: CX, cy: CCY + 6, rx: 474, ry: 180, fill: '#7EE8A6', opacity: 0 }, chloroBody);

  // Stroma Lamellae (flat membranous tubules connecting different grana stacks — drawn behind/between grana)
  const memGroup = el('g', null, chloroBody);
  const lamellaePaths = [
    'M475 430 L665 395 L665 409 L475 444 Z',
    'M475 476 L665 466 L665 480 L475 490 Z',
    'M695 415 L915 445 L915 459 L695 429 Z',
    'M695 482 L915 495 L915 509 L695 496 Z',
    'M945 430 L1115 392 L1115 406 L945 444 Z',
    'M945 478 L1115 458 L1115 472 L945 492 Z',
  ];
  lamellaePaths.forEach((d) => {
    el('path', { d, fill: '#54B85F', stroke: '#23662D', 'stroke-width': 2 }, memGroup);
  });

  // Grana stacks (stacks of coin-like thylakoids, one partially cut open to reveal thylakoid lumen!)
  function drawGranum(gx, gyBottom, count, showLumen) {
    const gg = el('g', null, memGroup);
    for (let i = 0; i < count; i++) {
      const dy = gyBottom - i * 22;
      // coin side wall
      el('path', { d: `M${gx - 58} ${dy}L${gx - 58} ${dy + 13}A58 16 0 0 0 ${gx + 58} ${dy + 13}L${gx + 58} ${dy}Z`, fill: '#2D7A38', stroke: '#1B5224', 'stroke-width': 1.8 }, gg);
      // coin top face
      el('ellipse', { cx: gx, cy: dy, rx: 58, ry: 16, fill: 'url(#thylaDisc)', stroke: '#A4F0A8', 'stroke-width': 1.8 }, gg);
      if (showLumen && i === count - 2) {
        // cutaway slice revealing dark-emerald thylakoid lumen inside
        el('ellipse', { cx: gx + 6, cy: dy + 2, rx: 36, ry: 7.5, fill: '#143D22', stroke: '#B9F7BE', 'stroke-width': 1.5 }, gg);
      }
    }
    return gg;
  }
  drawGranum(455, 512, 6, false);
  drawGranum(680, 518, 8, true);
  drawGranum(930, 526, 7, false);
  drawGranum(1125, 492, 6, false);

  const memGlowEl = el('g', { opacity: 0 }, chloroBody);
  [455, 680, 930, 1125].forEach((gx) => {
    el('ellipse', { cx: gx, cy: 445, rx: 76, ry: 95, fill: 'none', stroke: '#FFE066', 'stroke-width': 4, 'stroke-dasharray': '8 8' }, memGlowEl);
  });

  // Stroma inclusions: Starch granules, Lipid droplets, 70S Ribosomes, circular cpDNA
  const incGroup = el('g', null, chloroBody);
  // Starch granules (smooth pale cream ovals)
  el('ellipse', { cx: 565, cy: 556, rx: 46, ry: 23, fill: '#F4EED7', stroke: '#BFB593', 'stroke-width': 2.5, transform: 'rotate(-8 565 556)' }, incGroup);
  el('ellipse', { cx: 1030, cy: 336, rx: 42, ry: 21, fill: '#F4EED7', stroke: '#BFB593', 'stroke-width': 2.5, transform: 'rotate(11 1030 336)' }, incGroup);
  // Lipid droplets (warm amber spheres)
  [[805, 344, 15], [835, 566, 13], [578, 342, 12]].forEach(([lx, ly, lr]) => {
    el('circle', { cx: lx, cy: ly, r: lr, fill: '#E8A83E', stroke: '#9E6816', 'stroke-width': 2 }, incGroup);
    el('circle', { cx: lx - lr * 0.3, cy: ly - lr * 0.3, r: lr * 0.28, fill: '#FFF0C2', opacity: 0.7 }, incGroup);
  });
  // Circular chloroplast DNA loop
  el('path', { d: 'M782 448C770 430 802 414 816 432C830 450 804 472 788 458Z', fill: 'none', stroke: '#F2A0A6', 'stroke-width': 2.4, 'stroke-dasharray': '4 3' }, incGroup);
  // 70S ribosomes (clusters of crisp pale dots in stroma)
  const riboCoords = [
    [525, 378], [542, 386], [533, 398], [768, 386], [786, 394], [818, 382],
    [852, 412], [866, 424], [1018, 548], [1036, 556], [1052, 542], [612, 505], [626, 518]
  ];
  riboCoords.forEach(([rx, ry]) => {
    el('circle', { cx: rx, cy: ry, r: 4.2, fill: '#E9F5EC', stroke: '#234D34', 'stroke-width': 1 }, incGroup);
  });

  // Division-of-labour overlay badges inside chloroplast (shown during d2/d3)
  const lightRxnG = el('g', { opacity: 0 }, chloro);
  el('polygon', { points: '250,120 445,355 485,345 310,105', fill: '#FFE17D', opacity: 0.26 }, lightRxnG);
  el('rect', { x: 615, y: 292, width: 225, height: 52, rx: 14, fill: '#2B240E', stroke: C.yellow, 'stroke-width': 3 }, lightRxnG);
  text(lightRxnG, 727, 327, 'ATP  +  NADPH', { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });

  const carbonRxnG = el('g', { opacity: 0 }, chloro);
  el('rect', { x: 725, y: 536, width: 300, height: 56, rx: 14, fill: '#122E20', stroke: C.green, 'stroke-width': 3 }, carbonRxnG);
  text(carbonRxnG, 875, 573, 'CO\u2082  \u2192  Sugar  \u2192  Starch', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });

  /* ================= State & Render ================= */
  const S = {
    meso: { light: 12 },
    chloro: { memGlow: 0, stromaGlow: 0, lightBadge: 0, carbonBadge: 0 }
  };

  function render() {
    // Mesophyll chloroplast alignment driven by S.meso.light (0..100)
    const L = clamp(S.meso.light, 0, 100);
    const f = clamp((L - 15) / 70, 0, 1); // 0 = parallel (dim), 1 = side-walls perpendicular (harsh)
    const smoothF = f * f * (3 - 2 * f);

    sunWash.setAttribute('opacity', (0.03 + (L / 100) * 0.22).toFixed(3));
    rayLines.forEach(({ ln, hd }) => {
      const op = (0.18 + (L / 100) * 0.78).toFixed(2);
      ln.setAttribute('stroke-opacity', op);
      ln.setAttribute('stroke-width', (2.2 + (L / 100) * 4.2).toFixed(1));
      hd.setAttribute('opacity', op);
    });

    allChloros.forEach((c) => {
      const tf = clamp((smoothF - c.phase) / (1 - 0.14), 0, 1);
      const x = lerp(c.x0, c.x1, tf);
      const y = lerp(c.y0, c.y1, tf);
      const r = lerp(c.r0, c.r1, tf);
      c.node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)})`);
    });

    if (L <= 28) {
      badgeMode.textContent = `Dim morning light (${Math.round(L)}%)`;
      badgeMode.setAttribute('fill', '#9AD0F5');
      badgeSub.textContent = 'Parallel to incident wall';
      badgeWhy.textContent = 'Broadside to rays \u2192 maximum light absorption';
    } else if (L >= 74) {
      badgeMode.textContent = `Blazing noon sun (${Math.round(L)}%)`;
      badgeMode.setAttribute('fill', '#FFB85C');
      badgeSub.textContent = 'Along side walls (perpendicular to surface)';
      badgeWhy.textContent = 'Self-shading \u2192 prevents photo-oxidation';
    } else {
      badgeMode.textContent = `Moderate daylight (${Math.round(L)}%)`;
      badgeMode.setAttribute('fill', C.yellow);
      badgeSub.textContent = 'Shifting between top and side walls';
      badgeWhy.textContent = 'Balancing capture and protection';
    }

    // Chloroplast cutaway highlights
    memGlowEl.setAttribute('opacity', S.chloro.memGlow);
    stromaGlowEl.setAttribute('opacity', S.chloro.stromaGlow * 0.22);
    lightRxnG.setAttribute('opacity', S.chloro.lightBadge);
    carbonRxnG.setAttribute('opacity', S.chloro.carbonBadge);
  }

  window.Scenes = {
    S, render,
    refs: { board, meso, chloro },
  };
})();
