/* 11.4 Pigments in Photosynthesis — drawings.
   Scenes:
     sc-board : chalkboard (hook, chief vs accessory summary)
     sc-chrom : paper chromatography separating 1 leaf extract spot into 4 NCERT pigment bands
     sc-spec  : NCERT Fig. 11.3a, b, c absorption & action spectra (400-700 nm) + live beam explorer */
(function () {
  const { el, text, rng, clamp, lerp, lerpColor, scene, addDefs, C } = Kit;

  addDefs(`
    <radialGradient id="chromBg" cx="50%" cy="42%" r="72%">
      <stop offset="0" stop-color="#22362D"/><stop offset=".68" stop-color="#14211B"/><stop offset="1" stop-color="#0B1310"/>
    </radialGradient>
    <radialGradient id="specBg" cx="48%" cy="45%" r="75%">
      <stop offset="0" stop-color="#1B2536"/><stop offset=".7" stop-color="#101723"/><stop offset="1" stop-color="#090D14"/>
    </radialGradient>
    <linearGradient id="paperGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#EFEAD8"/><stop offset=".5" stop-color="#FAF7EC"/><stop offset="1" stop-color="#E9E3CF"/>
    </linearGradient>
    <linearGradient id="visBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#6B3FA0"/>
      <stop offset="15%" stop-color="#3568D4"/>
      <stop offset="32%" stop-color="#24A8B8"/>
      <stop offset="50%" stop-color="#48B848"/>
      <stop offset="65%" stop-color="#E8CE38"/>
      <stop offset="80%" stop-color="#EB7C2A"/>
      <stop offset="100%" stop-color="#D93232"/>
    </linearGradient>`);

  /* ================= 1. Chalkboard ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. Paper Chromatography Scene ================= */
  const chrom = scene('sc-chrom', { bg: 'url(#chromBg)' });
  el('rect', { x: 0, y: 705, width: 1600, height: 195, fill: '#0F1713' }, chrom);

  // Left: mortar & pestle with crushed spinach leaf extract
  const mortarG = el('g', null, chrom);
  el('path', { d: 'M315 470L365 405', stroke: '#D8D2C2', 'stroke-width': 20, 'stroke-linecap': 'round' }, mortarG);
  el('path', { d: 'M185 465C185 555 215 595 280 595C345 595 375 555 375 465Z', fill: '#CFC9B8', stroke: '#9E9785', 'stroke-width': 3 }, mortarG);
  el('ellipse', { cx: 280, cy: 465, rx: 95, ry: 20, fill: '#2B6E3C', stroke: '#DFD9C8', 'stroke-width': 4 }, mortarG);
  el('rect', { x: 225, y: 593, width: 110, height: 14, rx: 6, fill: '#B5AE9C' }, mortarG);
  text(mortarG, 280, 646, 'crushed green leaf extract', { class: 'hand', 'font-size': 27, fill: C.green, 'text-anchor': 'middle' });

  // Center: tall glass chromatography chamber (x = 560..840, y = 110..695)
  const JX = 560, JY = 115, JW = 280, JH = 580;
  // solvent pool at bottom of jar
  el('path', { d: `M${JX + 8} 635L${JX + JW - 8} 635L${JX + JW - 8} 680A14 14 0 0 1 ${JX + JW - 22} 692L${JX + 22} 692A14 14 0 0 1 ${JX + 8} 680Z`, fill: 'rgba(185,225,235,.26)' }, chrom);
  // cork lid + brass hook
  el('rect', { x: JX - 12, y: JY - 22, width: JW + 24, height: 28, rx: 6, fill: '#A87C4F' }, chrom);
  el('path', { d: 'M700 113L700 138C700 148 688 148 688 139', fill: 'none', stroke: '#D8B86A', 'stroke-width': 4, 'stroke-linecap': 'round' }, chrom);

  // Chromatography paper strip (x = 625..775, y = 138..665)
  const PX = 625, PW = 150, PY0 = 138, PY1 = 662;
  el('rect', { x: PX, y: PY0, width: PW, height: PY1 - PY0, rx: 4, fill: 'url(#paperGrad)', stroke: '#C8C0AA', 'stroke-width': 2 }, chrom);
  // Rising wet solvent front overlay on paper
  const wetRect = el('rect', { x: PX + 2, y: 635, width: PW - 4, height: 25, fill: '#D9D3BE', opacity: 0.55 }, chrom);
  const frontLine = el('line', { x1: PX + 4, y1: 635, x2: PX + PW - 4, y2: 635, stroke: '#8BA4B0', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, chrom);
  // Pencil origin line at y = 605
  const ORIGIN_Y = 605;
  el('line', { x1: PX + 8, y1: ORIGIN_Y, x2: PX + PW - 8, y2: ORIGIN_Y, stroke: '#7A7568', 'stroke-width': 2, 'stroke-dasharray': '4 4' }, chrom);
  text(chrom, JX - 18, ORIGIN_Y + 7, 'origin drop', { class: 'hand', 'font-size': 25, fill: '#B9C4BE', 'text-anchor': 'end' });
  text(chrom, JX - 18, 668, 'solvent', { class: 'hand', 'font-size': 25, fill: '#9AC6D8', 'text-anchor': 'end' });

  // Initial concentrated dark-green spot at origin (fades/splits as S.chrom.run goes 0 -> 1)
  const startSpot = el('ellipse', { cx: 700, cy: ORIGIN_Y, rx: 22, ry: 12, fill: '#1E5E32' }, chrom);

  // Four separating pigment bands (exact NCERT colours & order from bottom to top!)
  // 1. Chlorophyll b (yellow-green, y target = 515)
  // 2. Chlorophyll a (bright or blue-green, y target = 425)
  // 3. Xanthophylls (yellow, y target = 328)
  // 4. Carotenoids (yellow to yellow-orange, y target = 232)
  const bandDefs = [
    { name: 'Carotenoids', shade: 'yellow to yellow-orange', color: '#F29422', yEnd: 232 },
    { name: 'Xanthophylls', shade: 'yellow', color: '#F2D43B', yEnd: 328 },
    { name: 'Chlorophyll a', shade: 'bright or blue-green', color: '#149E7A', yEnd: 425 },
    { name: 'Chlorophyll b', shade: 'yellow-green', color: '#8CC63F', yEnd: 515 },
  ];
  const bands = bandDefs.map((b) => {
    const node = el('path', { d: '', fill: b.color, opacity: 0 }, chrom);
    return Object.assign({ node }, b);
  });

  // Glass jar front reflection & outline
  el('rect', { x: JX, y: JY, width: JW, height: JH - 15, rx: 16, fill: 'rgba(220,242,248,.07)', stroke: 'rgba(225,244,250,.65)', 'stroke-width': 3.5 }, chrom);
  el('line', { x1: JX + 18, y1: JY + 20, x2: JX + 18, y2: JY + JH - 45, stroke: 'rgba(255,255,255,.25)', 'stroke-width': 5, 'stroke-linecap': 'round' }, chrom);

  // Right-side callout cards for the 4 separated bands (fade in via S.chrom.cards)
  const cardG = el('g', { opacity: 0 }, chrom);
  bandDefs.forEach((b) => {
    el('line', { x1: PX + PW - 10, y1: b.yEnd, x2: 905, y2: b.yEnd, stroke: b.color, 'stroke-width': 3, 'stroke-dasharray': '5 5' }, cardG);
    el('rect', { x: 912, y: b.yEnd - 32, width: 575, height: 64, rx: 14, fill: '#15251E', stroke: b.color, 'stroke-width': 2.5 }, cardG);
    el('circle', { cx: 946, cy: b.yEnd, r: 15, fill: b.color }, cardG);
    text(cardG, 978, b.yEnd + 8, b.name, { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: '#F3F0E8' });
    text(cardG, 1465, b.yEnd + 8, b.shade, { class: 'hand', 'font-size': 26, fill: b.color, 'text-anchor': 'end' });
  });

  /* ================= 3. Absorption vs Action Spectrum (Fig. 11.3a, b, c) ================= */
  const spec = scene('sc-spec', { bg: 'url(#specBg)' });

  // Mathematical spectral curves for 400..700 nm (matching NCERT Fig. 11.3a, b, c)
  const gauss = (x, mu, sig, amp) => amp * Math.exp(-0.5 * Math.pow((x - mu) / sig, 2));
  function chlA(nm) {
    return clamp(0.05 + gauss(nm, 430, 18, 0.88) + gauss(nm, 412, 14, 0.22) + gauss(nm, 662, 14, 0.74) + gauss(nm, 618, 20, 0.14), 0.04, 0.98);
  }
  function chlB(nm) {
    return clamp(0.04 + gauss(nm, 456, 19, 0.91) + gauss(nm, 642, 15, 0.46), 0.03, 0.98);
  }
  function carot(nm) {
    const v = gauss(nm, 448, 17, 0.62) + gauss(nm, 482, 15, 0.65) + gauss(nm, 420, 16, 0.28);
    return nm > 535 ? 0.01 : clamp(v, 0.01, 0.95);
  }
  function actionRate(nm) {
    // Broad peak in blue (430-475), shallow valley in green (~0.22 at 550 nm), strong peak in red (660-670)
    return clamp(0.16 + gauss(nm, 438, 24, 0.74) + gauss(nm, 474, 22, 0.34) + gauss(nm, 664, 19, 0.71) + gauss(nm, 620, 26, 0.16), 0.14, 0.98);
  }
  function nmToColor(nm) {
    if (nm < 440) return lerpColor('#7A42C8', '#386CE0', (nm - 400) / 40);
    if (nm < 490) return lerpColor('#386CE0', '#24B2C8', (nm - 440) / 50);
    if (nm < 555) return lerpColor('#24B2C8', '#4CC44A', (nm - 490) / 65);
    if (nm < 590) return lerpColor('#4CC44A', '#EDD238', (nm - 555) / 35);
    if (nm < 635) return lerpColor('#EDD238', '#F07B28', (nm - 590) / 45);
    return lerpColor('#F07B28', '#DE3232', (nm - 635) / 65);
  }
  function nmBandName(nm) {
    if (nm < 430) return 'Violet';
    if (nm < 488) return 'Blue';
    if (nm < 515) return 'Blue-green';
    if (nm < 568) return 'Green';
    if (nm < 595) return 'Yellow';
    if (nm < 630) return 'Orange';
    return 'Red';
  }

  // Plot geometry (kept strictly at y = 225..645 so top-left chip.wide at y=48..178 NEVER overlaps!)
  const GX0 = 155, GX1 = 1055, GY0 = 225, GY1 = 645;
  const GW = GX1 - GX0, GH = GY1 - GY0; // GW = 900 -> 3 px per nm!
  const xOf = (nm) => GX0 + (nm - 400) * 3;
  const yOf = (val) => GY1 - val * (GH - 20);

  // Subtle gridlines & axes
  const gridG = el('g', null, spec);
  for (let nm = 400; nm <= 700; nm += 50) {
    const x = xOf(nm);
    el('line', { x1: x, y1: GY0, x2: x, y2: GY1, stroke: 'rgba(255,255,255,.07)', 'stroke-width': 1.5 }, gridG);
    text(gridG, x, GY1 + 56, String(nm), { class: 'sans', 'font-size': 20, fill: '#9DAAB9', 'text-anchor': 'middle' });
  }
  text(gridG, (GX0 + GX1) / 2, GY1 + 88, 'Wavelength of light in nanometres (nm)', { class: 'sans', 'font-size': 21, fill: '#BAC5D4', 'text-anchor': 'middle' });
  el('rect', { x: GX0, y: GY1 + 8, width: GW, height: 18, rx: 6, fill: 'url(#visBar)' }, gridG);
  el('path', { d: `M${GX0} ${GY0}L${GX0} ${GY1}L${GX1} ${GY1}`, fill: 'none', stroke: '#8D9DB0', 'stroke-width': 3 }, gridG);
  text(gridG, 56, (GY0 + GY1) / 2, 'Absorbance / Rate', { class: 'sans', 'font-size': 22, fill: '#BAC5D4', 'text-anchor': 'middle', transform: `rotate(-90 56 ${(GY0 + GY1) / 2})` });

  function curvePath(fn) {
    let d = '';
    for (let nm = 400; nm <= 700; nm += 3) {
      d += (nm === 400 ? 'M' : 'L') + xOf(nm).toFixed(1) + ' ' + yOf(fn(nm)).toFixed(1);
    }
    return d;
  }

  // Absorption curves (Fig. 11.3a)
  const absG = el('g', null, spec);
  const pathCar = el('path', { d: curvePath(carot), pathLength: 1, fill: 'none', stroke: '#F29A2E', 'stroke-width': 4, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, absG);
  const pathChlB = el('path', { d: curvePath(chlB), pathLength: 1, fill: 'none', stroke: '#97D649', 'stroke-width': 4, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, absG);
  const pathChlA = el('path', { d: curvePath(chlA), pathLength: 1, fill: 'none', stroke: '#1ED1A3', 'stroke-width': 5, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, absG);

  // Action spectrum curve (Fig. 11.3b & 11.3c superposition)
  const pathAct = el('path', { d: curvePath(actionRate), pathLength: 1, fill: 'none', stroke: '#FFF0A8', 'stroke-width': 5.5, 'stroke-linecap': 'round', 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, opacity: 0 }, spec);

  // Top-right Legend Box (x = 1090..1552, y = 48..194 — zero overlap with top-left chip.wide!)
  const legG = el('g', null, spec);
  el('rect', { x: 1090, y: 48, width: 462, height: 146, rx: 16, fill: '#121B28', stroke: '#34465E', 'stroke-width': 2 }, legG);
  const legItems = [
    ['#1ED1A3', 'Chlorophyll a (chief)', 80],
    ['#97D649', 'Chlorophyll b', 112],
    ['#F29A2E', 'Carotenoids', 144],
    ['#FFF0A8', 'Action spectrum (O\u2082 rate)', 176],
  ];
  const legActRow = el('g', { opacity: 0 }, legG);
  legItems.forEach(([col, lbl, ly], idx) => {
    const host = idx === 3 ? legActRow : legG;
    el('line', { x1: 1116, y1: ly - 7, x2: 1160, y2: ly - 7, stroke: col, 'stroke-width': 5, 'stroke-linecap': 'round' }, host);
    text(host, 1176, ly, lbl, { class: 'sans', 'font-size': 21, 'font-weight': idx === 0 || idx === 3 ? 600 : 400, fill: '#E8EEF5' });
  });

  // Live Wavelength Cursor on the Plot + Right-Side Cuvette & Meters (x = 1090..1552, y = 218..700)
  const cursorG = el('g', { opacity: 0 }, spec);
  const cursorLine = el('line', { x1: xOf(440), y1: GY0, x2: xOf(440), y2: GY1 + 26, stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '6 5' }, cursorG);
  const dotChlA = el('circle', { cx: xOf(440), cy: yOf(chlA(440)), r: 8, fill: '#1ED1A3', stroke: '#fff', 'stroke-width': 2.5 }, cursorG);
  const dotAct = el('circle', { cx: xOf(440), cy: yOf(actionRate(440)), r: 9, fill: '#FFF0A8', stroke: '#101723', 'stroke-width': 2.5 }, cursorG);
  const cursorPill = el('rect', { x: xOf(440) - 52, y: GY0 - 38, width: 104, height: 34, rx: 10, fill: '#386CE0', stroke: '#fff', 'stroke-width': 2 }, cursorG);
  const cursorTxt = text(cursorG, xOf(440), GY0 - 14, '440 nm', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: '#fff', 'text-anchor': 'middle' });
  // Wide transparent drag surface over the entire graph so learner can drag directly on the plot!
  const plotDragHit = el('rect', { x: GX0 - 15, y: GY0 - 45, width: GW + 30, height: GH + 80, fill: 'transparent', class: 'grab' }, spec);

  // Right-side Live Monochromatic Chamber Card
  const labCard = el('g', { opacity: 0 }, spec);
  el('rect', { x: 1090, y: 218, width: 462, height: 482, rx: 20, fill: '#121B28', stroke: '#34465E', 'stroke-width': 2.5 }, labCard);
  const beamTitle = text(labCard, 1321, 258, '440 nm · Blue light', { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: '#86BFEA', 'text-anchor': 'middle' });

  // Lamp beam hitting leaf cuvette
  const beamCone = el('polygon', { points: '1125,335 1255,290 1255,425 1125,365', fill: '#386CE0', opacity: 0.42 }, labCard);
  el('rect', { x: 1112, y: 325, width: 22, height: 50, rx: 6, fill: '#4A5B73' }, labCard);
  // Reflected green light bounce arrow (prominent when nm is in green 515..575!)
  const reflectArrow = el('g', { opacity: 0 }, labCard);
  el('path', { d: 'M1255 355L1155 282', stroke: '#5AE058', 'stroke-width': 4, 'stroke-dasharray': '6 4', 'stroke-linecap': 'round' }, reflectArrow);
  text(reflectArrow, 1188, 282, 'reflected', { class: 'hand', 'font-size': 22, fill: '#79F277', 'text-anchor': 'middle' });

  // Cuvette with leaf & rising O2 bubbles
  el('rect', { x: 1255, y: 282, width: 155, height: 152, rx: 12, fill: 'rgba(130,205,235,.18)', stroke: '#9CC8DF', 'stroke-width': 2.5 }, labCard);
  el('path', { d: 'M1330 420C1295 390 1295 330 1332 302C1368 330 1368 390 1330 420Z', fill: '#389E4A', stroke: '#8AE396', 'stroke-width': 2 }, labCard);
  const cuvBubbles = [];
  const cRng = rng(55);
  for (let i = 0; i < 14; i++) {
    const bx = 1278 + cRng() * 108, by = 296 + cRng() * 116, br = 3.5 + cRng() * 4.5;
    cuvBubbles.push(el('circle', { cx: bx, cy: by, r: br, fill: 'rgba(195,242,255,.5)', stroke: '#D2F5FF', 'stroke-width': 1.5 }, labCard));
  }
  text(labCard, 1468, 355, 'O\u2082', { class: 'sans', 'font-size': 28, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });
  const o2Tag = text(labCard, 1468, 384, 'High', { class: 'hand', 'font-size': 24, fill: C.yellow, 'text-anchor': 'middle' });

  // Three horizontal progress bars inside labCard
  function makeMeter(y, label, col) {
    text(labCard, 1120, y, label, { class: 'sans', 'font-size': 20, fill: '#C8D3E0' });
    const valTxt = text(labCard, 1522, y, '0%', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: col, 'text-anchor': 'end' });
    el('rect', { x: 1120, y: y + 10, width: 402, height: 16, rx: 8, fill: '#1D2A3D' }, labCard);
    const bar = el('rect', { x: 1120, y: y + 10, width: 10, height: 16, rx: 8, fill: col }, labCard);
    return { bar, valTxt };
  }
  const mChlA = makeMeter(478, 'Chlorophyll a absorption', '#1ED1A3');
  const mAcc = makeMeter(554, 'Accessory (Chl b + carotenoids)', '#F29A2E');
  const mRate = makeMeter(630, 'Photosynthesis rate (O\u2082)', '#FFF0A8');

  /* ================= State & Render ================= */
  const S = {
    chrom: { run: 0, cards: 0 },
    spec: { absDraw: 0, actDraw: 0, lab: 0, nm: 440 }
  };

  function render() {
    // 1. Paper chromatography
    const r = clamp(S.chrom.run, 0, 1);
    const frontY = lerp(635, 182, r);
    wetRect.setAttribute('y', frontY.toFixed(1));
    wetRect.setAttribute('height', (660 - frontY).toFixed(1));
    frontLine.setAttribute('y1', frontY.toFixed(1));
    frontLine.setAttribute('y2', frontY.toFixed(1));
    startSpot.setAttribute('opacity', clamp(1 - r * 1.45, 0.12, 1).toFixed(2));

    bands.forEach((b) => {
      const cy = lerp(ORIGIN_Y, b.yEnd, r);
      const op = clamp((r - 0.12) / 0.35, 0, 0.92);
      const hw = lerp(22, 56, r), hh = lerp(8, 13, r);
      b.node.setAttribute('opacity', op.toFixed(2));
      b.node.setAttribute('d',
        `M${700 - hw} ${cy.toFixed(1)}Q700 ${(cy - hh * 1.3).toFixed(1)} ${700 + hw} ${cy.toFixed(1)}` +
        `Q700 ${(cy + hh * 1.1).toFixed(1)} ${700 - hw} ${cy.toFixed(1)}Z`
      );
    });
    cardG.setAttribute('opacity', clamp(S.chrom.cards, 0, 1));

    // 2. Absorption & Action Spectra
    const ad = clamp(S.spec.absDraw, 0, 1);
    [pathChlA, pathChlB, pathCar].forEach((p) => {
      p.setAttribute('opacity', ad > 0.01 ? 1 : 0);
      p.setAttribute('stroke-dashoffset', (1 - ad).toFixed(3));
    });
    const acd = clamp(S.spec.actDraw, 0, 1);
    pathAct.setAttribute('opacity', acd > 0.01 ? 1 : 0);
    pathAct.setAttribute('stroke-dashoffset', (1 - acd).toFixed(3));
    legActRow.setAttribute('opacity', acd > 0.05 ? 1 : 0.25);

    // 3. Live Wavelength Explorer
    const labOp = clamp(S.spec.lab, 0, 1);
    cursorG.setAttribute('opacity', labOp);
    labCard.setAttribute('opacity', labOp);

    const nm = Math.round(clamp(S.spec.nm, 400, 700));
    const cx = xOf(nm);
    const col = nmToColor(nm);
    const vA = chlA(nm);
    const vAcc = Math.max(chlB(nm), carot(nm));
    const vR = actionRate(nm);

    cursorLine.setAttribute('x1', cx);
    cursorLine.setAttribute('x2', cx);
    cursorLine.setAttribute('stroke', col);
    dotChlA.setAttribute('cx', cx);
    dotChlA.setAttribute('cy', yOf(vA).toFixed(1));
    dotAct.setAttribute('cx', cx);
    dotAct.setAttribute('cy', yOf(vR).toFixed(1));
    cursorPill.setAttribute('x', cx - 52);
    cursorPill.setAttribute('fill', col);
    cursorTxt.setAttribute('x', cx);
    cursorTxt.textContent = `${nm} nm`;

    beamTitle.textContent = `${nm} nm · ${nmBandName(nm)} light`;
    beamTitle.setAttribute('fill', col);
    beamCone.setAttribute('fill', col);

    const isGreenTrough = nm >= 515 && nm <= 578;
    reflectArrow.setAttribute('opacity', isGreenTrough ? 0.95 : 0);

    const shownBubbles = Math.round(vR * cuvBubbles.length);
    cuvBubbles.forEach((b, idx) => b.setAttribute('opacity', idx < shownBubbles ? 0.9 : 0.06));
    o2Tag.textContent = vR > 0.7 ? 'Brisk' : vR < 0.32 ? 'Very low' : 'Moderate';

    mChlA.bar.setAttribute('width', Math.max(8, vA * 402).toFixed(1));
    mChlA.valTxt.textContent = Math.round(vA * 100) + '%';
    mAcc.bar.setAttribute('width', Math.max(8, vAcc * 402).toFixed(1));
    mAcc.valTxt.textContent = Math.round(vAcc * 100) + '%';
    mRate.bar.setAttribute('width', Math.max(8, vR * 402).toFixed(1));
    mRate.valTxt.textContent = Math.round(vR * 100) + '%';
  }

  window.Scenes = {
    S, render,
    refs: { board, chrom, spec, plotDragHit },
    geo: { GX0, GX1 },
  };
})();
