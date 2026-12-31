/* 11.10 Factors Affecting Photosynthesis — drawings.
   Scenes: board (bicycle hook, Blackman's Law, Chapter 11 finale),
   light (NCERT Fig. 11.10 Rate vs Light Intensity curve with A, B, C, D & 10% saturation),
   factors (CO2 C3 vs C4 saturation & greenhouse tomatoes/peppers, Temperature, Water stress),
   sim (Interactive Limiting-Factor Tomato Greenhouse Simulator). */
(function () {
  const { el, text, scene, addDefs, clamp, lerp, C } = Kit;

  addDefs(`
    <radialGradient id="facBg" cx="50%" cy="42%" r="74%">
      <stop offset="0" stop-color="#1E362E"/><stop offset=".68" stop-color="#13231E"/><stop offset="1" stop-color="#0A1411"/>
    </radialGradient>
    <linearGradient id="glassRoof" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#BBE4F7" stop-opacity=".22"/><stop offset="1" stop-color="#BBE4F7" stop-opacity=".05"/>
    </linearGradient>`);

  /* ================= 1. Board ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. Light Curve (NCERT Fig. 11.10) ================= */
  const light = scene('sc-light', { bg: 'url(#facBg)' });

  // Plot frame: Origin (260, 650), X-axis to 1410 (0%..100% full sunlight), Y-axis to 170
  const OX = 260, OY = 650, GX1 = 1410, GY1 = 170, GW = GX1 - OX, GH = OY - GY1;
  const plotG = el('g', null, light);
  el('rect', { x: 130, y: 115, width: 1340, height: 625, rx: 28, fill: 'rgba(13,25,21,.85)', stroke: '#355A4A', 'stroke-width': 3 }, plotG);
  text(plotG, 800, 166, 'NCERT Fig. 11.10 · Rate of Photosynthesis vs Light Intensity', { class: 'hand', 'font-size': 36, fill: C.yellow, 'text-anchor': 'middle' });

  // Subtle gridlines
  for (let k = 1; k <= 4; k++) {
    const gy = OY - (GH * 0.82 * k) / 4;
    el('line', { x1: OX, y1: gy, x2: GX1, y2: gy, stroke: 'rgba(255,255,255,.07)', 'stroke-width': 1.5 }, plotG);
  }
  // X ticks: 0%, 10% (Point D!), 50%, 100%
  [0, 10, 50, 100].forEach((pct) => {
    const tx = OX + (pct / 100) * GW;
    el('line', { x1: tx, y1: OY, x2: tx, y2: OY + 12, stroke: C.chalk, 'stroke-width': 2.5 }, plotG);
    text(plotG, tx, OY + 40, pct + '%', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: pct === 10 ? C.yellow : '#A9C3B6', 'text-anchor': 'middle' });
  });
  // Axes
  el('path', { d: `M${OX} ${GY1 + 30}L${OX} ${OY}L${GX1} ${OY}`, stroke: C.chalk, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, plotG);
  text(plotG, (OX + GX1) / 2, OY + 74, 'Light intensity (% of full sunlight)', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
  text(plotG, 185, (OY + GY1 + 40) / 2, 'Rate of photosynthesis', {
    class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle',
    transform: `rotate(-90 185 ${(OY + GY1 + 40) / 2})`
  });

  // Curve function matching NCERT Fig. 11.10:
  // Linear Region A from 0%..7%, smooth shoulder Region B from 7%..11%, flat plateau Region C from 11%..95% (D drops from ~10%!)
  // Wait: in NCERT Fig 11.10, saturation point D is at 10% of full sunlight! To make A and B clearly legible visually while marking D = 10% accurately,
  // let's use a non-linear axis or place 10% clearly at x = OX + 310 (`x = 570`), 50% at `x = 990`, 100% at `x = 1380`!
  // Let's fix the X-ticks to match that exact visual scale so Region A (x=260..460) and Region B (x=460..590) are super spacious and D lands cleanly at 10%!
  plotG.innerHTML = ''; // rebuild cleanly with spacious NCERT scale
  el('rect', { x: 130, y: 115, width: 1340, height: 625, rx: 28, fill: 'rgba(13,25,21,.85)', stroke: '#355A4A', 'stroke-width': 3 }, plotG);
  text(plotG, 800, 166, 'NCERT Fig. 11.10 · Rate of Photosynthesis vs Light Intensity', { class: 'hand', 'font-size': 36, fill: C.yellow, 'text-anchor': 'middle' });
  for (let k = 1; k <= 4; k++) {
    const gy = OY - k * 95;
    el('line', { x1: OX, y1: gy, x2: GX1, y2: gy, stroke: 'rgba(255,255,255,.07)', 'stroke-width': 1.5 }, plotG);
  }
  el('path', { d: `M${OX} 215L${OX} ${OY}L${GX1} ${OY}`, stroke: C.chalk, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, plotG);
  text(plotG, (OX + GX1) / 2, OY + 72, 'Light intensity (% of full sunlight)', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
  text(plotG, 185, 435, 'Rate of photosynthesis', {
    class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle',
    transform: 'rotate(-90 185 435)'
  });
  [[OX, '0%'], [610, '10% (full sun)'], [1010, '50%'], [1380, '100%']].forEach(([tx, lbl]) => {
    el('line', { x1: tx, y1: OY, x2: tx, y2: OY + 12, stroke: C.chalk, 'stroke-width': 2.5 }, plotG);
    text(plotG, tx, OY + 38, lbl, { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: tx === 610 ? C.yellow : '#A9C3B6', 'text-anchor': 'middle' });
  });

  // Segment A: linear slope (260,650) -> (470, 345)
  const segA = el('g', { opacity: 0 }, light);
  el('path', { d: 'M260 650L470 345', stroke: C.green, 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, segA);
  el('circle', { cx: 365, cy: 498, r: 22, fill: '#173528', stroke: C.green, 'stroke-width': 3 }, segA);
  text(segA, 365, 506, 'A', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });
  text(segA, 415, 540, 'Linear: Light is limiting', { class: 'hand', 'font-size': 26, fill: C.green });

  // Segment B & C: curved shoulder B (470,345 -> 610,275) + flat plateau C (610,275 -> 1340,275)
  const segBC = el('g', { opacity: 0 }, light);
  el('path', { d: 'M470 345Q535 275 610 275L1340 275', stroke: C.blue, 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, segBC);
  el('circle', { cx: 530, cy: 295, r: 21, fill: '#162C3B', stroke: C.blue, 'stroke-width': 3 }, segBC);
  text(segBC, 530, 303, 'B', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });
  el('circle', { cx: 970, cy: 275, r: 22, fill: '#162C3B', stroke: C.blue, 'stroke-width': 3 }, segBC);
  text(segBC, 970, 283, 'C', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });
  text(segBC, 970, 234, 'Plateau: Another factor (CO\u2082 / Temp) is now limiting', { class: 'hand', 'font-size': 26, fill: C.blue, 'text-anchor': 'middle' });

  // Point D drop-line at x = 610 (10% full sunlight!) + photo-oxidation dip at extreme glare
  const segD = el('g', { opacity: 0 }, light);
  el('line', { x1: 610, y1: 275, x2: 610, y2: 650, stroke: C.yellow, 'stroke-width': 3.5, 'stroke-dasharray': '9 7' }, segD);
  el('circle', { cx: 610, cy: 650, r: 20, fill: C.yellow }, segD);
  text(segD, 610, 658, 'D', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#17231D', 'text-anchor': 'middle' });
  el('rect', { x: 635, y: 425, width: 390, height: 84, rx: 16, fill: 'rgba(242,193,78,.14)', stroke: C.yellow, 'stroke-width': 2.5 }, segD);
  text(segD, 830, 460, 'Light saturation = 10% full sun!', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });
  text(segD, 830, 492, 'Rarely limiting except in deep shade', { class: 'hand', 'font-size': 22, fill: C.chalk, 'text-anchor': 'middle' });

  const segBreakdown = el('g', { opacity: 0 }, light);
  el('path', { d: 'M1340 275Q1380 285 1405 345', stroke: C.pink, 'stroke-width': 5, 'stroke-dasharray': '7 5', fill: 'none' }, segBreakdown);
  text(segBreakdown, 1365, 385, 'Excess glare:', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.pink, 'text-anchor': 'end' });
  text(segBreakdown, 1365, 410, 'chlorophyll breakdown', { class: 'hand', 'font-size': 21, fill: C.pink, 'text-anchor': 'end' });

  /* ================= 3. CO2, Temperature & Water Factors Board ================= */
  const factors = scene('sc-factors', { bg: 'url(#facBg)' });

  // Left Card: CO2 Concentration (`x = 85..825, y = 135..730`)
  const co2Card = el('g', { opacity: 0 }, factors);
  el('rect', { x: 85, y: 135, width: 740, height: 595, rx: 26, fill: 'rgba(14,27,22,.9)', stroke: C.green, 'stroke-width': 3 }, co2Card);
  text(co2Card, 125, 188, '1. CO\u2082 Concentration (Major Limiting Factor)', { class: 'hand', 'font-size': 33, fill: C.yellow });
  text(co2Card, 125, 226, 'Atmosphere: 0.03 \u2013 0.04%  (300 \u2013 400 \u00b5L L\u207b\u00b9)', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: '#B6CEBF' });

  // Mini CO2 graph inside co2Card (`x = 165..765, y = 265..525`)
  el('path', { d: 'M165 265L165 525L775 525', stroke: C.chalk, 'stroke-width': 3, fill: 'none' }, co2Card);
  text(co2Card, 470, 578, 'CO\u2082 concentration (\u00b5L L\u207b\u00b9)', { class: 'sans', 'font-size': 19, fill: '#A9C3B6', 'text-anchor': 'middle' });
  // Ambient air band (300-400)
  el('rect', { x: 385, y: 270, width: 75, height: 255, fill: 'rgba(242,193,78,.11)' }, co2Card);
  text(co2Card, 422, 290, 'Air now', { class: 'sans', 'font-size': 15, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });
  // Ticks: 360 (C4 sat) at x=435, 450+ (C3 sat) at x=560
  el('line', { x1: 435, y1: 525, x2: 435, y2: 535, stroke: C.green, 'stroke-width': 2.5 }, co2Card);
  text(co2Card, 435, 554, '360', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });
  el('line', { x1: 585, y1: 525, x2: 585, y2: 535, stroke: C.blue, 'stroke-width': 2.5 }, co2Card);
  text(co2Card, 585, 554, '>450', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });

  // C4 curve (saturates early at ~360 uL/L)
  const c4CurveG = el('g', { opacity: 0 }, co2Card);
  el('path', { d: 'M175 525Q275 340 435 340L750 340', stroke: C.green, 'stroke-width': 5, fill: 'none' }, c4CurveG);
  el('circle', { cx: 435, cy: 340, r: 7, fill: C.green }, c4CurveG);
  text(c4CurveG, 690, 326, 'C\u2084 saturates ~360 \u00b5L/L', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.green, 'text-anchor': 'end' });

  // C3 curve (saturates beyond 450 uL/L — climbs higher in CO2-enriched greenhouse!)
  const c3CurveG = el('g', { opacity: 0 }, co2Card);
  el('path', { d: 'M210 525Q390 420 585 292L750 290', stroke: C.blue, 'stroke-width': 5, fill: 'none' }, c3CurveG);
  el('circle', { cx: 585, cy: 292, r: 7, fill: C.blue }, c3CurveG);
  text(c3CurveG, 745, 276, 'C\u2083 saturates >450 \u00b5L/L', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.blue, 'text-anchor': 'end' });

  // Greenhouse crops badge
  const ghBadge = el('g', { opacity: 0 }, co2Card);
  el('rect', { x: 125, y: 602, width: 660, height: 96, rx: 18, fill: 'rgba(134,191,234,.14)', stroke: C.blue, 'stroke-width': 2.5 }, ghBadge);
  el('circle', { cx: 175, cy: 650, r: 22, fill: '#D94B3D' }, ghBadge); // tomato icon
  el('path', { d: 'M168 627Q175 620 182 627', stroke: C.green, 'stroke-width': 3, fill: 'none' }, ghBadge);
  text(ghBadge, 215, 643, 'CO\u2082-enriched Greenhouses (C\u2083 crops):', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.chalk });
  text(ghBadge, 215, 675, 'Tomatoes & Bell Peppers yield much higher harvests!', { class: 'hand', 'font-size': 23, fill: C.blue });

  // Right Top Card: Temperature (`x = 865..1515, y = 135..418`)
  const tempCard = el('g', { opacity: 0 }, factors);
  el('rect', { x: 865, y: 135, width: 650, height: 283, rx: 26, fill: 'rgba(14,27,22,.9)', stroke: C.orange, 'stroke-width': 3 }, tempCard);
  text(tempCard, 905, 185, '2. Temperature (Enzyme-controlled)', { class: 'hand', 'font-size': 32, fill: C.orange });
  text(tempCard, 905, 222, 'Dark reactions are far more temperature-sensitive', { class: 'sans', 'font-size': 20, fill: '#B6CEBF' });
  // Two bell curves: C3 (20-25°C) vs C4 (30-40°C)
  el('line', { x1: 920, y1: 368, x2: 1465, y2: 368, stroke: C.chalk, 'stroke-width': 2.5 }, tempCard);
  el('path', { d: 'M940 368Q1060 235 1180 368', stroke: C.blue, 'stroke-width': 4.5, fill: 'none' }, tempCard);
  text(tempCard, 1060, 265, 'C\u2083 (20\u201325\u00b0C)', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });
  el('path', { d: 'M1090 368Q1260 210 1425 368', stroke: C.green, 'stroke-width': 4.5, fill: 'none' }, tempCard);
  text(tempCard, 1265, 245, 'C\u2084 higher optimum (30\u201340\u00b0C)', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });
  text(tempCard, 1192, 398, 'Leaf Temperature \u2192', { class: 'sans', 'font-size': 18, fill: '#A9C3B6', 'text-anchor': 'middle' });

  // Right Bottom Card: Water (`x = 865..1515, y = 445..730`)
  const waterCard = el('g', { opacity: 0 }, factors);
  el('rect', { x: 865, y: 445, width: 650, height: 285, rx: 26, fill: 'rgba(14,27,22,.9)', stroke: C.blue, 'stroke-width': 3 }, waterCard);
  text(waterCard, 905, 496, '3. Water (Acts Indirectly via the Plant)', { class: 'hand', 'font-size': 32, fill: C.blue });
  text(waterCard, 905, 548, '\u2022 Water stress closes stomata \u2192 cuts off CO\u2082 supply', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.chalk });
  text(waterCard, 905, 594, '\u2022 Leaves wilt \u2192 shrinks surface area & metabolic rate', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.chalk });
  text(waterCard, 905, 652, '(Even though <1% of absorbed water is split directly,', { class: 'hand', 'font-size': 23, fill: '#B6CEBF' });
  text(waterCard, 905, 686, 'drought swiftly throttles photosynthesis!)', { class: 'hand', 'font-size': 23, fill: C.yellow });

  /* ================= 4. Interactive Greenhouse Limiting-Factor Simulator ================= */
  // Keep y < 180 completely clear so 'chip wide' at top-left never overlaps!
  const sim = scene('sc-sim', { bg: 'url(#facBg)' });

  // Left: Tomato Greenhouse Visual (`x = 85..655, y = 190..735`)
  const ghCard = el('g', null, sim);
  el('rect', { x: 85, y: 190, width: 570, height: 545, rx: 26, fill: 'rgba(14,27,22,.9)', stroke: '#3A6351', 'stroke-width': 3 }, ghCard);
  // Glass greenhouse gable silhouette
  el('path', { d: 'M135 675L135 370L370 250L605 370L605 675Z', fill: 'url(#glassRoof)', stroke: 'rgba(200,235,248,.45)', 'stroke-width': 3 }, ghCard);
  el('line', { x1: 370, y1: 250, x2: 370, y2: 675, stroke: 'rgba(200,235,248,.18)', 'stroke-width': 2 }, ghCard);

  // Overhead sun / grow-lamp glow
  const simSunGlow = el('circle', { cx: 370, cy: 320, r: 78, fill: C.yellow, opacity: 0.15 }, ghCard);
  const simSunCore = el('circle', { cx: 370, cy: 320, r: 30, fill: 'url(#kSun)' }, ghCard);

  // CO2 enrichment pipe & bubbles
  const co2Pipe = el('g', { opacity: 0.25 }, ghCard);
  el('path', { d: 'M155 620L245 620', stroke: C.blue, 'stroke-width': 7, 'stroke-linecap': 'round' }, co2Pipe);
  for (let i = 0; i < 6; i++) {
    el('circle', { cx: 255 + (i % 3) * 32, cy: 590 - i * 32, r: 8, fill: 'none', stroke: C.blue, 'stroke-width': 2.5 }, co2Pipe);
  }
  const ghAirTag = text(ghCard, 370, 228, 'Tomato Greenhouse (C\u2083) · Normal Air (380 \u00b5L/L)', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });

  // Tomato plant in pot
  el('path', { d: 'M315 675L328 595L412 595L425 675Z', fill: '#9E5538' }, ghCard);
  el('path', { d: 'M370 595L370 430', stroke: '#4A8C47', 'stroke-width': 10, 'stroke-linecap': 'round' }, ghCard);
  [[370, 535, -75, -24], [370, 515, 75, -20], [370, 470, -68, -22], [370, 455, 68, -18]].forEach(([bx, by, dx, dy]) => {
    el('path', { d: `M${bx} ${by}Q${bx + dx * 0.5} ${by + dy * 1.6} ${bx + dx} ${by + dy}`, stroke: '#5AA854', 'stroke-width': 16, 'stroke-linecap': 'round', fill: 'none' }, ghCard);
  });
  const tomatoes = [
    el('circle', { cx: 332, cy: 528, r: 13, fill: '#D94B3D' }, ghCard),
    el('circle', { cx: 408, cy: 506, r: 13, fill: '#D94B3D' }, ghCard),
    el('circle', { cx: 342, cy: 465, r: 12, fill: '#D94B3D' }, ghCard),
    el('circle', { cx: 402, cy: 452, r: 12, fill: '#D94B3D' }, ghCard),
  ];
  const simYieldTxt = text(ghCard, 370, 712, 'Photosynthesis Rate: 28 units', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });

  // Right: Live Blackman's Law Graph (`x = 695..1515, y = 190..735`)
  const simGraph = el('g', null, sim);
  el('rect', { x: 695, y: 190, width: 820, height: 545, rx: 26, fill: 'rgba(14,27,22,.92)', stroke: '#3A6351', 'stroke-width': 3 }, simGraph);
  text(simGraph, 1105, 238, 'Blackman\u2019s Law Live Curve (C\u2083 Tomato)', { class: 'hand', 'font-size': 33, fill: C.yellow, 'text-anchor': 'middle' });

  const SX0 = 805, SY0 = 605, SW = 640, SH = 310;
  el('path', { d: `M${SX0} ${SY0 - SH}L${SX0} ${SY0}L${SX0 + SW} ${SY0}`, stroke: C.chalk, 'stroke-width': 3.5, fill: 'none' }, simGraph);
  [0, 10, 50, 100].forEach((p) => {
    const tx = SX0 + (p / 100) * SW;
    el('line', { x1: tx, y1: SY0, x2: tx, y2: SY0 + 9, stroke: C.chalk, 'stroke-width': 2 }, simGraph);
    text(simGraph, tx, SY0 + 32, p + '%', { class: 'sans', 'font-size': 18, fill: p === 10 ? C.yellow : '#A9C3B6', 'text-anchor': 'middle' });
  });
  text(simGraph, SX0 + SW / 2, SY0 + 62, 'Light Intensity (% of full sunlight)', { class: 'sans', 'font-size': 20, fill: C.chalk, 'text-anchor': 'middle' });
  text(simGraph, 742, SY0 - SH / 2, 'Photosynthesis Rate', { class: 'sans', 'font-size': 20, fill: C.chalk, 'text-anchor': 'middle', transform: `rotate(-90 742 ${SY0 - SH / 2})` });

  // Rate formula: rate(lightPct, enriched) -> 0..100
  function calcRate(lightPct, enriched) {
    const cap = enriched ? 92 : 52;
    // Smooth Blackman transition: linear slope 5.2 * L up to saturation around 10% (for 52) or ~18% (for 92)
    const raw = lightPct * 5.4;
    if (raw <= cap * 0.82) return raw;
    const over = (raw - cap * 0.82) / (cap * 0.35);
    return cap * 0.82 + cap * 0.18 * (1 - Math.exp(-over * 1.8));
  }
  function curvePath(enriched) {
    let d = '';
    for (let p = 0; p <= 100; p += 2) {
      const r = calcRate(p, enriched);
      const x = SX0 + (p / 100) * SW, y = SY0 - (r / 100) * SH;
      d += (p === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    return d;
  }

  const pathNormal = el('path', { d: curvePath(false), stroke: C.blue, 'stroke-width': 5, fill: 'none' }, simGraph);
  text(simGraph, SX0 + SW - 10, SY0 - 0.52 * SH - 12, 'Normal CO\u2082 (380 \u00b5L/L)', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: C.blue, 'text-anchor': 'end' });

  const pathEnriched = el('path', { d: curvePath(true), stroke: C.green, 'stroke-width': 5, 'stroke-dasharray': '8 6', opacity: 0.32, fill: 'none' }, simGraph);
  const lblEnriched = text(simGraph, SX0 + SW - 10, SY0 - 0.92 * SH - 12, 'Enriched CO\u2082 (550 \u00b5L/L)', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: C.green, 'text-anchor': 'end', opacity: 0.4 });

  // Live cursor dot + vertical drop
  const simDrop = el('line', { x1: SX0, y1: SY0, x2: SX0, y2: SY0, stroke: C.yellow, 'stroke-width': 2.5, 'stroke-dasharray': '5 5' }, simGraph);
  const simDot = el('circle', { cx: SX0, cy: SY0, r: 12, fill: C.yellow, stroke: '#fff', 'stroke-width': 3 }, simGraph);

  // Limiting factor diagnosis banner at bottom of simGraph
  const limBox = el('rect', { x: 745, y: 676, width: 720, height: 44, rx: 12, fill: 'rgba(43,110,67,.28)', stroke: C.green, 'stroke-width': 2 }, simGraph);
  const limTxt = text(simGraph, 1105, 705, 'Limiting factor: LIGHT (Region A \u2014 slope is rising)', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });

  /* ================= State & Render ================= */
  const S = {
    sim: { light: 6, enriched: 0 }
  };

  function render() {
    const Lpct = clamp(S.sim.light, 0, 100);
    const enr = S.sim.enriched >= 0.5;
    const rate = calcRate(Lpct, enr);

    // Greenhouse visuals
    simSunGlow.setAttribute('opacity', (0.06 + (Lpct / 100) * 0.55).toFixed(2));
    simSunGlow.setAttribute('r', (42 + (Lpct / 100) * 65).toFixed(1));
    simSunCore.setAttribute('r', (20 + (Lpct / 100) * 18).toFixed(1));
    co2Pipe.setAttribute('opacity', enr ? '1' : '0.2');
    ghAirTag.textContent = enr
      ? 'Tomato Greenhouse (C\u2083) · Enriched CO\u2082 (550 \u00b5L/L)'
      : 'Tomato Greenhouse (C\u2083) · Normal Air (380 \u00b5L/L)';
    ghAirTag.setAttribute('fill', enr ? C.green : C.chalk);
    tomatoes.forEach((tm) => tm.setAttribute('r', (9 + (rate / 100) * 8).toFixed(1)));
    simYieldTxt.textContent = `Photosynthesis Rate: ${Math.round(rate)} / 100`;

    // Graph curves & live dot
    pathEnriched.setAttribute('opacity', enr ? '1' : '0.28');
    pathEnriched.setAttribute('stroke-dasharray', enr ? 'none' : '8 6');
    lblEnriched.setAttribute('opacity', enr ? '1' : '0.4');
    pathNormal.setAttribute('opacity', enr ? '0.45' : '1');

    const cx = SX0 + (Lpct / 100) * SW;
    const cy = SY0 - (rate / 100) * SH;
    simDot.setAttribute('cx', cx.toFixed(1));
    simDot.setAttribute('cy', cy.toFixed(1));
    simDrop.setAttribute('x1', cx.toFixed(1));
    simDrop.setAttribute('x2', cx.toFixed(1));
    simDrop.setAttribute('y1', cy.toFixed(1));
    simDrop.setAttribute('y2', SY0);

    const cap = enr ? 92 : 52;
    if (rate < cap * 0.9) {
      limBox.setAttribute('stroke', C.yellow);
      limBox.setAttribute('fill', 'rgba(242,193,78,.16)');
      limTxt.textContent = 'Limiting Factor: LIGHT (Region A \u2014 raising light raises rate)';
    } else if (!enr) {
      limBox.setAttribute('stroke', C.blue);
      limBox.setAttribute('fill', 'rgba(134,191,234,.18)');
      limTxt.textContent = 'Plateau (Region C): CO\u2082 is now limiting! Extra light cannot raise rate.';
    } else {
      limBox.setAttribute('stroke', C.green);
      limBox.setAttribute('fill', 'rgba(147,208,140,.22)');
      limTxt.textContent = 'CO\u2082 bottleneck lifted! Rate jumped to the higher plateau (92/100).';
    }
  }

  window.Scenes = {
    S, render,
    refs: {
      board, light, factors, sim,
      segA, segBC, segD, segBreakdown,
      co2Card, c4CurveG, c3CurveG, ghBadge, tempCard, waterCard
    }
  };
})();
