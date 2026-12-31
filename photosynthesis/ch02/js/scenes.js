/* 11.2 Early Experiments — drawings.
   Scenes:
     sc-board : chalkboard (hook, van Niel equations, summary)
     sc-bell  : Priestley's 1770 bell jars (candle + mouse vs candle + mouse + mint plant)
     sc-aqua  : Ingenhousz (1779) aquatic Hydrilla in dark vs sunlight + Sachs (1854) chloroplast starch
     sc-prism : Engelmann (1882) prism spectrum on Cladophora + aerobic bacteria clustering */
(function () {
  const { el, text, rng, clamp, lerp, lerpColor, scene, addDefs, C } = Kit;

  addDefs(`
    <radialGradient id="labDark" cx="52%" cy="40%" r="72%">
      <stop offset="0" stop-color="#25362F"/><stop offset=".65" stop-color="#16221D"/><stop offset="1" stop-color="#0D1512"/>
    </radialGradient>
    <radialGradient id="prismDark" cx="48%" cy="45%" r="75%">
      <stop offset="0" stop-color="#1C2434"/><stop offset=".68" stop-color="#101622"/><stop offset="1" stop-color="#080C13"/>
    </radialGradient>
    <linearGradient id="bellGlass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#E2F4FA" stop-opacity=".28"/>
      <stop offset=".18" stop-color="#E2F4FA" stop-opacity=".08"/>
      <stop offset=".82" stop-color="#E2F4FA" stop-opacity=".05"/>
      <stop offset="1" stop-color="#E2F4FA" stop-opacity=".24"/>
    </linearGradient>
    <radialGradient id="flameGlow" cx="50%" cy="55%" r="50%">
      <stop offset="0" stop-color="#FFFBE0" stop-opacity=".9"/>
      <stop offset=".45" stop-color="#FFB940" stop-opacity=".45"/>
      <stop offset="1" stop-color="#FF8800" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6FC4E8" stop-opacity=".30"/>
      <stop offset="1" stop-color="#2A6D8C" stop-opacity=".46"/>
    </linearGradient>
    <linearGradient id="specBand" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#6B3FA0"/>
      <stop offset="18%" stop-color="#3568D4"/>
      <stop offset="35%" stop-color="#2FA8B8"/>
      <stop offset="52%" stop-color="#4BB548"/>
      <stop offset="68%" stop-color="#E6C93C"/>
      <stop offset="82%" stop-color="#E87D2F"/>
      <stop offset="100%" stop-color="#D63636"/>
    </linearGradient>`);

  /* ================= 1. Chalkboard ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. Priestley's Bell Jars (Fig. 11.1) ================= */
  const bell = scene('sc-bell', { bg: 'url(#labDark)' });
  // wooden laboratory bench (kept tidy above y=755 caption zone)
  el('rect', { x: 0, y: 695, width: 1600, height: 205, fill: '#18120E' }, bell);
  el('rect', { x: 0, y: 685, width: 1600, height: 14, fill: '#4A3525' }, bell);

  function buildJar(parent, cx, baseY, w, h) {
    const g = el('g', null, parent);
    const rx = w / 2, topY = baseY - h, domeR = rx;
    const straightTop = topY + domeR;
    // base sealing plate
    el('ellipse', { cx, cy: baseY + 4, rx: rx + 26, ry: 16, fill: '#2B3538', stroke: '#5C6F75', 'stroke-width': 2 }, g);
    // interior air tint (foul vs fresh)
    const jarPath = `M${cx - rx} ${baseY}L${cx - rx} ${straightTop}A${domeR} ${domeR} 0 0 1 ${cx + rx} ${straightTop}L${cx + rx} ${baseY}Z`;
    const foulTint = el('path', { d: jarPath, fill: '#6D7075', opacity: 0 }, g);
    const freshTint = el('path', { d: jarPath, fill: '#7FE0A8', opacity: 0 }, g);

    // contents group (behind front glass reflection)
    const inside = el('g', null, g);

    // candle on left-center of jar
    const candleX = cx - rx * 0.44;
    el('ellipse', { cx: candleX, cy: baseY - 2, rx: 32, ry: 8, fill: '#8E734A' }, inside);
    el('rect', { x: candleX - 18, y: baseY - 145, width: 36, height: 143, rx: 5, fill: '#EFE8D5' }, inside);
    el('path', { d: `M${candleX - 18} ${baseY - 140}Q${candleX - 6} ${baseY - 122} ${candleX - 10} ${baseY - 100}`, stroke: '#FAF6EB', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, inside);
    el('line', { x1: candleX, y1: baseY - 145, x2: candleX, y2: baseY - 160, stroke: '#231F1D', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, inside);

    const flameG = el('g', null, inside);
    el('circle', { cx: candleX, cy: baseY - 178, r: 58, fill: 'url(#flameGlow)' }, flameG);
    el('path', { d: `M${candleX} ${baseY - 212}C${candleX + 20} ${baseY - 188} ${candleX + 18} ${baseY - 158} ${candleX} ${baseY - 156}C${candleX - 18} ${baseY - 158} ${candleX - 20} ${baseY - 188} ${candleX} ${baseY - 212}Z`, fill: '#FFA928' }, flameG);
    el('path', { d: `M${candleX} ${baseY - 196}C${candleX + 10} ${baseY - 180} ${candleX + 9} ${baseY - 160} ${candleX} ${baseY - 158}C${candleX - 9} ${baseY - 160} ${candleX - 10} ${baseY - 180} ${candleX} ${baseY - 196}Z`, fill: '#FFF7C2' }, flameG);

    const smokeG = el('g', { opacity: 0 }, inside);
    el('path', { d: `M${candleX} ${baseY - 162}C${candleX - 14} ${baseY - 195} ${candleX + 18} ${baseY - 225} ${candleX - 6} ${baseY - 260}`, stroke: '#B8BEC4', 'stroke-width': 3.5, 'stroke-dasharray': '5 7', fill: 'none', 'stroke-linecap': 'round' }, smokeG);

    // mouse on right-center of jar (alert vs fainted groups)
    const mouseX = cx + rx * 0.34;
    const mouseAlert = el('g', null, inside);
    // tail, body, head, ear, eye, whiskers
    el('path', { d: `M${mouseX + 46} ${baseY - 10}Q${mouseX + 86} ${baseY - 22} ${mouseX + 92} ${baseY - 4}`, stroke: '#C8A39B', 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }, mouseAlert);
    el('ellipse', { cx: mouseX + 8, cy: baseY - 26, rx: 42, ry: 26, fill: '#9A8F88' }, mouseAlert);
    el('ellipse', { cx: mouseX - 30, cy: baseY - 34, rx: 22, ry: 17, fill: '#A79C94' }, mouseAlert);
    el('circle', { cx: mouseX - 20, cy: baseY - 52, r: 12, fill: '#8B807A' }, mouseAlert);
    el('circle', { cx: mouseX - 20, cy: baseY - 52, r: 7, fill: '#CFA59E' }, mouseAlert);
    el('circle', { cx: mouseX - 38, cy: baseY - 37, r: 3.6, fill: '#161414' }, mouseAlert);
    el('circle', { cx: mouseX - 39, cy: baseY - 38, r: 1.2, fill: '#fff' }, mouseAlert);
    el('circle', { cx: mouseX - 51, cy: baseY - 31, r: 3.5, fill: '#D99B96' }, mouseAlert);
    el('path', { d: `M${mouseX - 48} ${baseY - 29}L${mouseX - 66} ${baseY - 34}M${mouseX - 48} ${baseY - 27}L${mouseX - 65} ${baseY - 25}`, stroke: '#DDD6CE', 'stroke-width': 1.5 }, mouseAlert);

    const mouseFaint = el('g', { opacity: 0 }, inside);
    el('path', { d: `M${mouseX + 50} ${baseY - 5}Q${mouseX + 88} ${baseY - 2} ${mouseX + 96} ${baseY - 6}`, stroke: '#B3948E', 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }, mouseFaint);
    el('ellipse', { cx: mouseX + 10, cy: baseY - 15, rx: 46, ry: 16, fill: '#877E78' }, mouseFaint);
    el('ellipse', { cx: mouseX - 32, cy: baseY - 13, rx: 21, ry: 13, fill: '#948A83' }, mouseFaint);
    el('circle', { cx: mouseX - 20, cy: baseY - 24, r: 10, fill: '#7D736D' }, mouseFaint);
    el('path', { d: `M${mouseX - 43} ${baseY - 15}L${mouseX - 35} ${baseY - 11}M${mouseX - 35} ${baseY - 15}L${mouseX - 43} ${baseY - 11}`, stroke: '#221E1D', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, mouseFaint);

    // glass bell jar dome + knob + specular highlight
    el('circle', { cx, cy: topY - 14, r: 22, fill: 'url(#bellGlass)', stroke: 'rgba(225,244,250,.65)', 'stroke-width': 3 }, g);
    el('path', { d: jarPath, fill: 'url(#bellGlass)', stroke: 'rgba(225,244,250,.72)', 'stroke-width': 3.5 }, g);
    el('path', { d: `M${cx - rx + 22} ${baseY - 26}L${cx - rx + 22} ${straightTop + 10}A${domeR - 22} ${domeR - 22} 0 0 1 ${cx - 35} ${topY + 30}`, fill: 'none', stroke: 'rgba(255,255,255,.32)', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    el('rect', { x: cx - rx - 8, y: baseY - 8, width: w + 16, height: 10, rx: 5, fill: 'rgba(215,240,248,.45)' }, g);

    return { g, inside, candleX, baseY, flameG, smokeG, mouseAlert, mouseFaint, foulTint, freshTint };
  }

  function drawMintPot(parent, x, baseY, scale) {
    const g = el('g', { transform: `translate(${x} ${baseY}) scale(${scale || 1})` }, parent);
    // terracotta pot
    el('path', { d: 'M-38 0L-46 -68L46 -68L38 0Z', fill: '#A8583B' }, g);
    el('rect', { x: -52, y: -80, width: 104, height: 16, rx: 4, fill: '#C26A48' }, g);
    // mint stems & serrated-feel lush leaves
    el('path', { d: 'M0 -80C-4 -135 -10 -180 -6 -225M0 -120C22 -145 38 -165 52 -185M-4 -148C-24 -170 -40 -184 -54 -198', stroke: '#4A8C4B', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, g);
    const leaves = [
      [-6, -230, 0, 1], [-34, -196, -38, 0.92], [34, -184, 36, 0.92],
      [-42, -146, -32, 0.95], [38, -138, 30, 0.95], [-26, -104, -22, 0.85], [28, -102, 24, 0.85]
    ];
    leaves.forEach(([lx, ly, rot, s]) => {
      const lg = el('g', { transform: `translate(${lx} ${ly}) rotate(${rot}) scale(${s})` }, g);
      el('path', { d: 'M0 24C-24 14 -26 -14 0 -30C26 -14 24 14 0 24Z', fill: '#57AE5B', stroke: '#2E6A34', 'stroke-width': 2 }, lg);
      el('line', { x1: 0, y1: 20, x2: 0, y2: -24, stroke: '#A5E39E', 'stroke-width': 1.8 }, lg);
    });
    return g;
  }

  // Left jar: Setup A/B (candle + mouse only)
  const jar1 = buildJar(bell, 430, 680, 390, 445);
  // Right jar: Setup C/D (interactive jar where mint plant restores the air)
  const jar2 = buildJar(bell, 1110, 680, 470, 470);
  // Mint plant inside jar2 (initially hidden/waiting outside on bench)
  const mintInside = drawMintPot(jar2.inside, 1110, 678, 0.95);
  const mintWaiting = drawMintPot(bell, 765, 684, 0.88);
  // Transparent tap hitboxes for interactive bell-jar gate
  const hitMint = el('rect', { x: 695, y: 440, width: 145, height: 250, fill: 'transparent', class: 'tappable' }, bell);
  const hitCandle = el('rect', { x: jar2.candleX - 50, y: 440, width: 100, height: 245, fill: 'transparent', class: 'tappable' }, bell);

  /* ================= 3. Ingenhousz (1779) & Sachs (1854) ================= */
  const aqua = scene('sc-aqua', { bg: 'url(#labDark)' });
  el('rect', { x: 0, y: 700, width: 1600, height: 200, fill: '#101815' }, aqua);

  // Sunlight beam group on left side
  const aquaSunG = el('g', { opacity: 0 }, aqua);
  el('circle', { cx: 130, cy: 115, r: 68, fill: 'url(#kSun)' }, aquaSunG);
  el('polygon', { points: '175,155 770,280 770,690 310,690 135,195', fill: '#FFE28A', opacity: 0.14 }, aquaSunG);
  for (let i = 0; i < 5; i++) {
    el('line', { x1: 195 + i * 12, y1: 150 + i * 24, x2: 470 + i * 52, y2: 330 + i * 54, stroke: '#FFE28A', 'stroke-width': 3, 'stroke-opacity': 0.42, 'stroke-linecap': 'round' }, aquaSunG);
  }
  // Dark crescent moon badge when sun is off
  const aquaDarkG = el('g', null, aqua);
  el('path', { d: 'M155 95A46 46 0 1 0 195 162A36 36 0 1 1 155 95Z', fill: '#A8B8D0', opacity: 0.7 }, aquaDarkG);
  text(aquaDarkG, 155, 206, 'in the dark', { class: 'hand', 'font-size': 28, fill: '#A8B8D0', 'text-anchor': 'middle' });

  // Beaker with water + inverted funnel + Hydrilla shoots
  const BKX = 330, BKY = 250, BKW = 420, BKH = 450;
  el('rect', { x: BKX + 8, y: BKY + 55, width: BKW - 16, height: BKH - 63, rx: 14, fill: 'url(#waterFill)' }, aqua);
  // pale non-green roots/basal stem at bottom (no bubbles here!)
  el('path', { d: 'M535 690C520 675 495 680 475 692M542 690C560 676 588 682 606 693M540 690L540 620', stroke: '#B8A582', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, aqua);
  // green Hydrilla leafy whorls
  const hydrilla = el('g', null, aqua);
  const stems = [[540, 625, 480, 415], [540, 625, 545, 380], [540, 625, 610, 430]];
  stems.forEach(([x1, y1, x2, y2]) => {
    el('path', { d: `M${x1} ${y1}Q${(x1 + x2) / 2 - 10} ${(y1 + y2) / 2} ${x2} ${y2}`, stroke: '#3F8E4D', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, hydrilla);
    for (let k = 1; k <= 6; k++) {
      const f = k / 6.5, wx = lerp(x1, x2, f), wy = lerp(y1, y2, f);
      el('ellipse', { cx: wx - 22, cy: wy - 4, rx: 22, ry: 6.5, fill: '#5EC269', transform: `rotate(-22 ${wx - 22} ${wy - 4})` }, hydrilla);
      el('ellipse', { cx: wx + 22, cy: wy - 4, rx: 22, ry: 6.5, fill: '#5EC269', transform: `rotate(22 ${wx + 22} ${wy - 4})` }, hydrilla);
    }
  });
  // Oxygen bubbles strictly around the green shoots
  const bubbleG = el('g', { opacity: 0 }, aqua);
  const bRng = rng(31);
  const bubbleSpecs = [];
  for (let i = 0; i < 22; i++) {
    const bx = 450 + bRng() * 190, by0 = 370 + bRng() * 210, br = 4.5 + bRng() * 6.5, travel = 55 + bRng() * 75;
    const c = el('circle', { cx: bx, cy: by0, r: br, fill: 'rgba(180,238,255,.35)', stroke: '#BEEFFF', 'stroke-width': 2 }, bubbleG);
    bubbleSpecs.push({ c, by0, travel });
  }
  // Beaker outline & rim
  el('path', { d: `M${BKX - 10} ${BKY}L${BKX} ${BKY + 14}L${BKX} ${BKY + BKH - 18}A18 18 0 0 0 ${BKX + 18} ${BKY + BKH}L${BKX + BKW - 18} ${BKY + BKH}A18 18 0 0 0 ${BKX + BKW} ${BKY + BKH - 18}L${BKX + BKW} ${BKY + 14}L${BKX + BKW + 10} ${BKY}`, fill: 'none', stroke: 'rgba(225,244,250,.72)', 'stroke-width': 4, 'stroke-linecap': 'round' }, aqua);

  // Right card: Julius von Sachs (1854) magnified plant cell with chloroplasts & starch grains
  const sachsG = el('g', { opacity: 0 }, aqua);
  el('rect', { x: 930, y: 185, width: 560, height: 485, rx: 26, fill: '#15251E', stroke: '#4C7A60', 'stroke-width': 3 }, sachsG);
  text(sachsG, 1210, 232, 'Julius von Sachs (1854)', { class: 'hand', 'font-size': 34, fill: C.yellow, 'text-anchor': 'middle' });
  // Hexagonal plant cell wall
  el('polygon', { points: '1040,285 1380,285 1435,435 1380,585 1040,585 985,435', fill: '#1E362B', stroke: '#7BB889', 'stroke-width': 8, 'stroke-linejoin': 'round' }, sachsG);
  el('polygon', { points: '1052,299 1368,299 1419,435 1368,571 1052,571 1001,435', fill: '#254235', stroke: '#9FD4A7', 'stroke-width': 2 }, sachsG);
  // Central vacuole
  el('ellipse', { cx: 1215, cy: 438, rx: 120, ry: 78, fill: '#1B3129', stroke: 'rgba(170,220,195,.35)', 'stroke-width': 2 }, sachsG);
  // Special green bodies (chloroplasts) containing bright white-gold starch grains!
  const sachsChloros = [[1075, 336, -18], [1220, 322, 4], [1352, 344, 22], [1378, 462, 74], [1325, 542, -16], [1165, 548, 8], [1048, 512, 55], [1036, 405, -72]];
  const starchGrains = [];
  sachsChloros.forEach(([cx, cy, rot]) => {
    const cg = el('g', { transform: `translate(${cx} ${cy}) rotate(${rot})` }, sachsG);
    el('ellipse', { cx: 0, cy: 0, rx: 28, ry: 15, fill: '#48B358', stroke: '#236930', 'stroke-width': 2 }, cg);
    const sg1 = el('ellipse', { cx: -7, cy: -1, rx: 8, ry: 5, fill: '#FFF6CC', opacity: 0 }, cg);
    const sg2 = el('ellipse', { cx: 9, cy: 2, rx: 6.5, ry: 4, fill: '#FFF6CC', opacity: 0 }, cg);
    starchGrains.push(sg1, sg2);
  });
  text(sachsG, 1210, 636, 'green bodies (chloroplasts)  \u2192  glucose stored as starch', { class: 'hand', 'font-size': 26, fill: C.chalk, 'text-anchor': 'middle' });

  /* ================= 4. Engelmann's Prism & Cladophora (1882) ================= */
  const prism = scene('sc-prism', { bg: 'url(#prismDark)' });
  // Incoming white light slit beam on left
  el('rect', { x: 40, y: 360, width: 16, height: 110, rx: 4, fill: '#3A4659' }, prism);
  el('polygon', { points: '0,406 56,410 218,392 218,408 56,422 0,426', fill: '#FFFDF4', opacity: 0.85 }, prism);
  // Glass triangular prism
  el('polygon', { points: '250,285 165,470 345,470', fill: 'rgba(200,235,252,.22)', stroke: '#BFE6FA', 'stroke-width': 4, 'stroke-linejoin': 'round' }, prism);
  // Dispersed rainbow fan from prism to slide area (x = 450..1450)
  el('polygon', { points: '302,380 450,245 1450,245 1450,565 450,565 322,438', fill: 'url(#specBand)', opacity: 0.24 }, prism);
  // Spectrum colour bar under the alga
  const SX = 450, SW = 1000;
  el('rect', { x: SX, y: 575, width: SW, height: 22, rx: 8, fill: 'url(#specBand)', opacity: 0.9 }, prism);
  const specLabels = [
    [490, 'Violet / Blue', '#9BB8FF'],
    [760, 'Green', '#84E082'],
    [1060, 'Yellow / Orange', '#F5D061'],
    [1360, 'Red', '#FF8F8F'],
  ];
  specLabels.forEach(([x, lbl, col]) => {
    text(prism, x, 632, lbl, { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: col, 'text-anchor': 'middle' });
  });
  text(prism, SX, 668, '400 nm', { class: 'sans', 'font-size': 19, fill: '#93A0B4', 'text-anchor': 'middle' });
  text(prism, SX + SW * 0.5, 668, '550 nm', { class: 'sans', 'font-size': 19, fill: '#93A0B4', 'text-anchor': 'middle' });
  text(prism, SX + SW, 668, '700 nm', { class: 'sans', 'font-size': 19, fill: '#93A0B4', 'text-anchor': 'middle' });

  // Cladophora filament (cylindrical cells end-to-end across x=450..1450, y=468..516)
  const cladoG = el('g', null, prism);
  el('rect', { x: SX - 12, y: 466, width: SW + 24, height: 52, rx: 24, fill: '#225934', stroke: '#7ED98B', 'stroke-width': 3 }, cladoG);
  for (let i = 0; i < 10; i++) {
    const cx = SX + i * 100;
    if (i > 0) el('line', { x1: cx, y1: 468, x2: cx, y2: 516, stroke: '#8DE098', 'stroke-width': 2.5 }, cladoG);
    el('path', { d: `M${cx + 12} 482Q${cx + 35} 472 ${cx + 55} 492T${cx + 88} 496`, stroke: '#4CC463', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, cladoG);
  }
  text(prism, 950, 548, 'Cladophora (green algal filament)', { class: 'hand', 'font-size': 26, fill: '#B9EFC0', 'text-anchor': 'middle' });

  // Motile aerobic bacteria dots: interpolate from uniform suspension -> dense clusters in Blue & Red!
  const bacG = el('g', null, prism);
  const pRng = rng(108);
  const bacteria = [];
  for (let i = 0; i < 116; i++) {
    const x0 = SX + 15 + pRng() * (SW - 30);
    const y0 = 285 + pRng() * 170;
    // Target distribution: 47% in Blue (x=485..655), 45% in Red (x=1240..1420), 8% sparse in middle
    let x1, y1;
    const pick = pRng();
    if (pick < 0.47) {
      x1 = 485 + (pRng() + pRng()) * 0.5 * 175;
      y1 = 415 + pRng() * 48;
    } else if (pick < 0.92) {
      x1 = 1235 + (pRng() + pRng()) * 0.5 * 185;
      y1 = 415 + pRng() * 48;
    } else {
      x1 = 680 + pRng() * 530;
      y1 = 432 + pRng() * 30;
    }
    const dot = el('ellipse', { cx: x0, cy: y0, rx: 5.5, ry: 3.2, fill: '#F7E7B4', stroke: '#C8A850', 'stroke-width': 1 }, bacG);
    bacteria.push({ dot, x0, y0, x1, y1 });
  }

  // First action spectrum curve plotted above Cladophora
  const actionCurve = el('path', {
    d: 'M450 430 C495 420 525 260 575 260 C635 260 680 418 790 425 C920 432 1080 428 1175 412 C1245 396 1285 272 1335 272 C1385 272 1420 390 1450 426',
    pathLength: 1, fill: 'none', stroke: C.yellow, 'stroke-width': 5, 'stroke-linecap': 'round',
    'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, opacity: 0
  }, prism);

  /* ================= State & Render ================= */
  const S = {
    jar1: { flame: 1, mouse: 1, foul: 0 },
    jar2: { mint: 0, flame: 0, mouse: 0.15, fresh: 0 },
    aqua: { sun: 0, bubbles: 0, drift: 0, sachs: 0, starch: 0 },
    prism: { cluster: 0, curve: 0 }
  };

  function applyJar(j, st) {
    j.flameG.setAttribute('opacity', clamp(st.flame, 0, 1));
    j.smokeG.setAttribute('opacity', clamp(1 - st.flame, 0, 1) * 0.85);
    j.mouseAlert.setAttribute('opacity', clamp(st.mouse, 0, 1));
    j.mouseFaint.setAttribute('opacity', clamp(1 - st.mouse, 0, 1));
  }

  function render() {
    applyJar(jar1, S.jar1);
    jar1.foulTint.setAttribute('opacity', S.jar1.foul * 0.28);

    applyJar(jar2, S.jar2);
    jar2.foulTint.setAttribute('opacity', (1 - S.jar2.fresh) * 0.22);
    jar2.freshTint.setAttribute('opacity', S.jar2.fresh * 0.16);
    mintInside.setAttribute('opacity', S.jar2.mint);
    mintWaiting.setAttribute('opacity', 1 - S.jar2.mint);

    // Ingenhousz & Sachs
    aquaSunG.setAttribute('opacity', S.aqua.sun);
    aquaDarkG.setAttribute('opacity', 1 - S.aqua.sun);
    bubbleG.setAttribute('opacity', S.aqua.bubbles);
    bubbleSpecs.forEach((b) => {
      b.c.setAttribute('cy', (b.by0 - b.travel * S.aqua.drift).toFixed(1));
    });
    sachsG.setAttribute('opacity', S.aqua.sachs);
    starchGrains.forEach((sg) => sg.setAttribute('opacity', S.aqua.starch));

    // Engelmann prism
    const cl = clamp(S.prism.cluster, 0, 1);
    bacteria.forEach((b) => {
      b.dot.setAttribute('cx', lerp(b.x0, b.x1, cl).toFixed(1));
      b.dot.setAttribute('cy', lerp(b.y0, b.y1, cl).toFixed(1));
    });
    actionCurve.setAttribute('opacity', S.prism.curve > 0.01 ? 1 : 0);
    actionCurve.setAttribute('stroke-dashoffset', (1 - clamp(S.prism.curve, 0, 1)).toFixed(3));
  }

  window.Scenes = {
    S, render,
    refs: { board, bell, aqua, prism, hitMint, hitCandle, actionCurve },
  };
})();
