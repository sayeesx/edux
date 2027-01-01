/* 13.5 Reading & Plotting Distance-Time Graphs — custom SVG scenes & render loop. */
(function () {
  const { el, text, scene, addDefs, clamp, lerp } = Kit;

  addDefs(`
    <linearGradient id="gPaper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F7F3E7"/><stop offset="1" stop-color="#ECE5D4"/>
    </linearGradient>
    <linearGradient id="gTrackSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9BC7E6"/><stop offset="1" stop-color="#E3EFE8"/>
    </linearGradient>
    <filter id="gGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="4" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  `);

  const S = {
    plot: { lineProg: 0, slopeAlpha: 0 },
    four: { c1: 0, c2: 0, c3: 0, c4: 0, hi: 0 },
    builder: {
      dist: 0,      // current cyclist distance 0..150 m
      time: 0,      // current time 0..12 s
      wheelDeg: 0,  // cyclist wheel rotation
      motionLabel: 'Ready to ride'
    }
  };

  const refs = {};

  /* ==================== 1. Board scene ==================== */
  refs.board = scene('sc-board', { bg: 'board', visible: true });

  /* ==================== 2. Plotting a Distance-Time Graph ==================== */
  const scPlot = scene('sc-plot', { bg: 'board', visible: false });
  refs.plot = scPlot;

  // Warm-paper graph sheet (x=110..960, y=105..725)
  el('rect', { x: 110, y: 105, width: 850, height: 620, rx: 18, fill: 'url(#gPaper)', stroke: '#C9BFA6', 'stroke-width': 3 }, scPlot);
  text(scPlot, 145, 146, 'DISTANCE\u2013TIME GRAPH', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#1E3A5F', 'letter-spacing': 1.4 });

  // Plot coordinates: origin at (215, 645), width 660 (6s -> 110px/s), height 450 (60m -> 7.5px/m)
  const OX = 215, OY = 645, PW = 660, PH = 450;
  const pxX = (t) => OX + (t / 6) * PW;
  const pxY = (d) => OY - (d / 60) * PH;

  // Blueprint grid
  for (let s = 0; s <= 6; s++) {
    const x = pxX(s);
    el('line', { x1: x, y1: OY - PH, x2: x, y2: OY, stroke: '#1E3A5F', 'stroke-opacity': s === 0 ? 0 : 0.14, 'stroke-width': 1.5 }, scPlot);
    text(scPlot, x, OY + 30, String(s), { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'middle' });
  }
  for (let d = 0; d <= 60; d += 10) {
    const y = pxY(d);
    el('line', { x1: OX, y1: y, x2: OX + PW, y2: y, stroke: '#1E3A5F', 'stroke-opacity': d === 0 ? 0 : 0.14, 'stroke-width': 1.5 }, scPlot);
    if (d > 0) text(scPlot, OX - 18, y + 7, String(d), { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'end' });
  }

  // Axes with arrowheads
  el('line', { x1: OX, y1: OY, x2: OX + PW + 32, y2: OY, stroke: '#142742', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, scPlot);
  el('path', { d: `M${OX + PW + 22} ${OY - 8} L${OX + PW + 36} ${OY} L${OX + PW + 22} ${OY + 8}`, fill: 'none', stroke: '#142742', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, scPlot);
  el('line', { x1: OX, y1: OY, x2: OX, y2: OY - PH - 28, stroke: '#142742', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, scPlot);
  el('path', { d: `M${OX - 8} ${OY - PH - 18} L${OX} ${OY - PH - 32} L${OX + 8} ${OY - PH - 18}`, fill: 'none', stroke: '#142742', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, scPlot);

  refs.axisXLabel = text(scPlot, OX + PW / 2, OY + 64, 'Time t (s)', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: '#27457A', 'text-anchor': 'middle', opacity: 0 });
  refs.axisYLabel = text(scPlot, 146, OY - PH / 2, 'Distance d (m)', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: '#27457A', 'text-anchor': 'middle', transform: `rotate(-90 146 ${OY - PH / 2})`, opacity: 0 });

  // Slope triangle between (2,20) and (6,60)
  const slopeG = el('g', { opacity: 0 }, scPlot);
  refs.slopeTri = slopeG;
  const sx1 = pxX(2), sy1 = pxY(20), sx2 = pxX(6), sy2 = pxY(60);
  el('polygon', { points: `${sx1},${sy1} ${sx2},${sy1} ${sx2},${sy2}`, fill: '#F2C14E', 'fill-opacity': 0.28 }, slopeG);
  el('line', { x1: sx1, y1: sy1, x2: sx2, y2: sy1, stroke: '#27457A', 'stroke-width': 3, 'stroke-dasharray': '8 6' }, slopeG);
  el('line', { x1: sx2, y1: sy1, x2: sx2, y2: sy2, stroke: '#2E8B57', 'stroke-width': 3, 'stroke-dasharray': '8 6' }, slopeG);
  text(slopeG, (sx1 + sx2) / 2, sy1 + 32, '\u0394t = 4 s', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#27457A', 'text-anchor': 'middle' });
  text(slopeG, sx2 - 14, (sy1 + sy2) / 2 + 8, '\u0394d = 40 m', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#1E6F43', 'text-anchor': 'end' });

  // Straight plotted line from (0,0) to (6,60)
  refs.plotLine = el('path', {
    d: `M${pxX(0)} ${pxY(0)} L${pxX(6)} ${pxY(60)}`,
    pathLength: 1, fill: 'none', stroke: '#D94E34', 'stroke-width': 5.5, 'stroke-linecap': 'round',
    'stroke-dasharray': '1 1', 'stroke-dashoffset': 1
  }, scPlot);

  // 4 plotted points with guide lines
  const dataPts = [[0, 0], [2, 20], [4, 40], [6, 60]];
  refs.plotPts = dataPts.map(([t, d]) => {
    const g = el('g', { opacity: 0 }, scPlot);
    const x = pxX(t), y = pxY(d);
    if (t > 0) {
      el('line', { x1: x, y1: y, x2: x, y2: OY, stroke: '#D94E34', 'stroke-opacity': 0.35, 'stroke-width': 2, 'stroke-dasharray': '5 5' }, g);
      el('line', { x1: OX, y1: y, x2: x, y2: y, stroke: '#D94E34', 'stroke-opacity': 0.35, 'stroke-width': 2, 'stroke-dasharray': '5 5' }, g);
    }
    el('circle', { cx: x, cy: y, r: 9, fill: '#D94E34', stroke: '#F7F3E7', 'stroke-width': 3 }, g);
    text(g, x - 14, y - 14, `(${t}, ${d})`, { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#1E2430', 'text-anchor': t === 0 ? 'start' : 'end' });
    return g;
  });

  // Right-side Data Table card (x=1010..1490, y=125..405)
  const tbl = el('g', null, scPlot);
  el('rect', { x: 1010, y: 125, width: 480, height: 270, rx: 16, fill: '#13243C', stroke: '#35547E', 'stroke-width': 2.5 }, tbl);
  text(tbl, 1250, 166, 'SCOOTER DATA TABLE', { class: 'sans', 'font-size': 17, 'font-weight': 600, fill: '#8AB4E8', 'text-anchor': 'middle', 'letter-spacing': 1.2 });
  el('line', { x1: 1035, y1: 185, x2: 1465, y2: 185, stroke: '#35547E', 'stroke-width': 2 }, tbl);
  el('line', { x1: 1250, y1: 185, x2: 1250, y2: 375, stroke: '#35547E', 'stroke-width': 2 }, tbl);
  text(tbl, 1142, 222, 'Time t (s)', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#F2C14E', 'text-anchor': 'middle' });
  text(tbl, 1358, 222, 'Distance d (m)', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#74C69D', 'text-anchor': 'middle' });
  dataPts.forEach(([t, d], i) => {
    const ry = 264 + i * 34;
    text(tbl, 1142, ry, String(t), { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: '#F2EFE4', 'text-anchor': 'middle' });
    text(tbl, 1358, ry, String(d), { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: '#F2EFE4', 'text-anchor': 'middle' });
  });

  /* ==================== 3. Four NCERT Graph Signatures Side-by-Side ==================== */
  const scFour = scene('sc-four', { bg: 'board', visible: false });
  refs.four = scFour;

  const cardsSpec = [
    {
      x: 130, y: 112, title: '1. At Rest (0 m/s)', sub: 'Flat horizontal line', color: '#D97706',
      d: 'M 75 110 L 455 110', note: 'd stays 30 m'
    },
    {
      x: 840, y: 112, title: '2. Uniform Slow (5 m/s)', sub: 'Gentle straight line', color: '#2B6CB0',
      d: 'M 75 205 L 455 130', note: 'gentle slope'
    },
    {
      x: 130, y: 432, title: '3. Uniform Fast (20 m/s)', sub: 'Steep straight line', color: '#D94E34',
      d: 'M 75 205 L 330 42', note: 'steeper = faster'
    },
    {
      x: 840, y: 432, title: '4. Non-Uniform Motion', sub: 'Curved line (changing speed)', color: '#2E8B57',
      d: 'M 75 205 Q 290 198 445 46', note: 'slope keeps changing'
    }
  ];

  refs.fourCards = cardsSpec.map((c) => {
    const g = el('g', { transform: `translate(${c.x},${c.y})`, opacity: 0 }, scFour);
    const frame = el('rect', { x: 0, y: 0, width: 630, height: 292, rx: 18, fill: 'url(#gPaper)', stroke: '#C9BFA6', 'stroke-width': 3 }, g);
    // Mini grid
    for (let gx = 135; gx <= 455; gx += 64) el('line', { x1: gx, y1: 42, x2: gx, y2: 205, stroke: '#1E3A5F', 'stroke-opacity': 0.12, 'stroke-width': 1.2 }, g);
    for (let gy = 55; gy <= 175; gy += 40) el('line', { x1: 75, y1: gy, x2: 475, y2: gy, stroke: '#1E3A5F', 'stroke-opacity': 0.12, 'stroke-width': 1.2 }, g);
    // Axes
    el('line', { x1: 75, y1: 205, x2: 490, y2: 205, stroke: '#142742', 'stroke-width': 3 }, g);
    el('line', { x1: 75, y1: 205, x2: 75, y2: 34, stroke: '#142742', 'stroke-width': 3 }, g);
    text(g, 504, 212, 't', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#142742' });
    text(g, 52, 46, 'd', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#142742' });
    // Graph curve
    const path = el('path', {
      d: c.d, pathLength: 1, fill: 'none', stroke: c.color, 'stroke-width': 5.5,
      'stroke-linecap': 'round', 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1
    }, g);
    // Badge & note
    text(g, 480, 96, c.note, { class: 'hand', 'font-size': 24, fill: c.color, 'text-anchor': 'middle' });
    el('rect', { x: 24, y: 226, width: 582, height: 48, rx: 12, fill: '#142742' }, g);
    text(g, 44, 258, c.title, { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#F2EFE4' });
    text(g, 586, 258, c.sub, { class: 'sans', 'font-size': 18, fill: '#F2C14E', 'text-anchor': 'end' });
    return { g, frame, path, color: c.color };
  });

  /* ==================== 4. Live Graph Story Builder Lab ==================== */
  const scBuild = scene('sc-builder', { bg: 'board', visible: false });
  refs.builder = scBuild;

  // Top-right Live Telemetry Card (x=1010..1490, y=54..166 — safely clear of top-left chip!)
  const tel = el('g', null, scBuild);
  el('rect', { x: 1010, y: 54, width: 480, height: 112, rx: 16, fill: '#102038', stroke: '#35547E', 'stroke-width': 2 }, tel);
  text(tel, 1038, 88, 'TIME', { class: 'sans', 'font-size': 14, 'font-weight': 600, fill: '#8AB4E8', 'letter-spacing': 1.1 });
  refs.bTime = text(tel, 1038, 128, '0.0 s', { class: 'sans', 'font-size': 30, 'font-weight': 600, fill: '#F2C14E' });
  text(tel, 1182, 88, 'DISTANCE', { class: 'sans', 'font-size': 14, 'font-weight': 600, fill: '#8AB4E8', 'letter-spacing': 1.1 });
  refs.bDist = text(tel, 1182, 128, '0 m', { class: 'sans', 'font-size': 30, 'font-weight': 600, fill: '#74C69D' });
  refs.bMotion = text(tel, 1038, 154, 'Ready to ride', { class: 'sans', 'font-size': 16, fill: '#C8D8EC' });

  // Upper Cycling Track Strip (x=110..1490, y=198..312 — safely below chip gate!)
  el('rect', { x: 110, y: 198, width: 1380, height: 114, rx: 16, fill: 'url(#gTrackSky)', stroke: '#35547E', 'stroke-width': 2.5 }, scBuild);
  // Road band
  el('rect', { x: 112, y: 266, width: 1376, height: 44, rx: 10, fill: '#2B3544' }, scBuild);
  el('line', { x1: 112, y1: 266, x2: 1488, y2: 266, stroke: '#E8E3D5', 'stroke-width': 2 }, scBuild);

  // Metre markers 0..150 m along track (x=175..1435 -> 1260px)
  const TX0 = 175, TXW = 1260;
  for (let m = 0; m <= 150; m += 30) {
    const mx = TX0 + (m / 150) * TXW;
    el('line', { x1: mx, y1: 266, x2: mx, y2: 278, stroke: '#F2C14E', 'stroke-width': 2.5 }, scBuild);
    text(scBuild, mx, 300, `${m} m`, { class: 'sans', 'font-size': 16, 'font-weight': 600, fill: '#F2EFE4', 'text-anchor': 'middle' });
  }

  // Handcrafted Cyclist Sprite
  const cycG = el('g', { transform: `translate(${TX0},254)` }, scBuild);
  refs.cyclist = cycG;
  const makeBikeWheel = (cx) => {
    const wg = el('g', { transform: `translate(${cx},12)` }, cycG);
    el('circle', { cx: 0, cy: 0, r: 14, fill: 'none', stroke: '#1E2430', 'stroke-width': 3.5 }, wg);
    const sp = el('g', null, wg);
    el('line', { x1: -12, y1: 0, x2: 12, y2: 0, stroke: '#545C6B', 'stroke-width': 1.5 }, sp);
    el('line', { x1: 0, y1: -12, x2: 0, y2: 12, stroke: '#545C6B', 'stroke-width': 1.5 }, sp);
    return sp;
  };
  refs.bikeWL = makeBikeWheel(-20);
  refs.bikeWR = makeBikeWheel(20);
  // Frame
  el('path', { d: 'M -20 12 L -2 -8 L 16 -8 L 20 12 M -2 -8 L 2 10 L -20 12 M 14 -16 L 19 -16 L 16 -8', fill: 'none', stroke: '#D94E34', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, cycG);
  // Rider torso, arms, head & helmet
  el('line', { x1: -6, y1: -10, x2: 4, y2: -28, stroke: '#27457A', 'stroke-width': 5.5, 'stroke-linecap': 'round' }, cycG);
  el('line', { x1: 2, y1: -24, x2: 16, y2: -15, stroke: '#27457A', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, cycG);
  el('circle', { cx: 8, cy: -36, r: 7, fill: '#F0C095', stroke: '#1E2430', 'stroke-width': 1.5 }, cycG);
  el('path', { d: 'M 1 -38 Q 8 -46 16 -38 Z', fill: '#F2C14E', stroke: '#1E2430', 'stroke-width': 1.5 }, cycG);

  // Lower Live Plotter Grid (x=110..1490, y=332..730)
  el('rect', { x: 110, y: 332, width: 1380, height: 398, rx: 18, fill: 'url(#gPaper)', stroke: '#C9BFA6', 'stroke-width': 3 }, scBuild);
  const BX0 = 210, BY0 = 670, BW = 1180, BH = 290;
  const bPxX = (t) => BX0 + (t / 12) * BW;
  const bPxY = (d) => BY0 - (d / 150) * BH;

  // Grid lines: t = 0, 3, 6, 9, 12 s; d = 0, 30, 60, 90, 120, 150 m
  for (let t = 0; t <= 12; t += 3) {
    const x = bPxX(t);
    el('line', { x1: x, y1: BY0 - BH, x2: x, y2: BY0, stroke: '#1E3A5F', 'stroke-opacity': t === 0 ? 0 : 0.16, 'stroke-width': 1.5 }, scBuild);
    text(scBuild, x, BY0 + 28, `${t} s`, { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'middle' });
  }
  for (let d = 0; d <= 150; d += 30) {
    const y = bPxY(d);
    el('line', { x1: BX0, y1: y, x2: BX0 + BW, y2: y, stroke: '#1E3A5F', 'stroke-opacity': d === 0 ? 0 : 0.16, 'stroke-width': 1.5 }, scBuild);
    text(scBuild, BX0 - 16, y + 6, String(d), { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'end' });
  }
  // Axes
  el('line', { x1: BX0, y1: BY0, x2: BX0 + BW + 28, y2: BY0, stroke: '#142742', 'stroke-width': 3.5 }, scBuild);
  el('line', { x1: BX0, y1: BY0, x2: BX0, y2: BY0 - BH - 22, stroke: '#142742', 'stroke-width': 3.5 }, scBuild);
  text(scBuild, BX0 + BW / 2, BY0 + 52, 'Time t (s)', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#27457A', 'text-anchor': 'middle' });
  text(scBuild, 142, BY0 - BH / 2, 'Distance d (m)', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#27457A', 'text-anchor': 'middle', transform: `rotate(-90 142 ${BY0 - BH / 2})` });

  // Dynamic layer for plotted segments & inline labels
  refs.segLayer = el('g', null, scBuild);
  // Glowing plotter nib
  const nibG = el('g', { transform: `translate(${bPxX(0)},${bPxY(0)})` }, scBuild);
  refs.nib = nibG;
  el('circle', { cx: 0, cy: 0, r: 12, fill: '#F2C14E', 'fill-opacity': 0.45, filter: 'url(#gGlow)' }, nibG);
  el('circle', { cx: 0, cy: 0, r: 6.5, fill: '#D94E34', stroke: '#F7F3E7', 'stroke-width': 2.5 }, nibG);

  /* ==================== Helper for Story Builder Lab ==================== */
  function clearStory() {
    refs.segLayer.innerHTML = '';
    S.builder.time = 0;
    S.builder.dist = 0;
    S.builder.wheelDeg = 0;
    S.builder.motionLabel = 'Ready to ride';
    render();
  }

  function addStorySegment(kind, t0, d0, onDone) {
    const dt = 3;
    const t1 = t0 + dt;
    let d1 = d0;
    let color = '#2B6CB0';
    let tag = 'Slow';
    let pathD = '';
    let evalD = (u) => d0;

    if (kind === 'slow') {
      d1 = d0 + 15; color = '#2B6CB0'; tag = 'Slow (5 m/s)';
      evalD = (u) => d0 + 5 * u;
      pathD = `M${bPxX(t0).toFixed(1)} ${bPxY(d0).toFixed(1)} L${bPxX(t1).toFixed(1)} ${bPxY(d1).toFixed(1)}`;
    } else if (kind === 'stop') {
      d1 = d0; color = '#D97706'; tag = 'At Rest (0 m/s)';
      evalD = () => d0;
      pathD = `M${bPxX(t0).toFixed(1)} ${bPxY(d0).toFixed(1)} L${bPxX(t1).toFixed(1)} ${bPxY(d1).toFixed(1)}`;
    } else if (kind === 'fast') {
      d1 = Math.min(150, d0 + 36); color = '#D94E34'; tag = 'Fast (12 m/s)';
      const rate = (d1 - d0) / dt;
      evalD = (u) => d0 + rate * u;
      pathD = `M${bPxX(t0).toFixed(1)} ${bPxY(d0).toFixed(1)} L${bPxX(t1).toFixed(1)} ${bPxY(d1).toFixed(1)}`;
    } else {
      // Smooth upward quadratic curve: speeds up from 2 m/s to 14 m/s (+24 m in 3 s)
      d1 = Math.min(150, d0 + 24); color = '#2E8B57'; tag = 'Curved (Speeding up)';
      const span = d1 - d0;
      evalD = (u) => d0 + span * ((0.25 * (u / dt)) + 0.75 * (u / dt) * (u / dt));
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const u = (i / 18) * dt;
        pts.push(`${i === 0 ? 'M' : 'L'}${bPxX(t0 + u).toFixed(1)} ${bPxY(evalD(u)).toFixed(1)}`);
      }
      pathD = pts.join(' ');
    }

    const segPath = el('path', {
      d: pathD, pathLength: 1, fill: 'none', stroke: color, 'stroke-width': 5.5,
      'stroke-linecap': 'round', 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1
    }, refs.segLayer);

    const midT = t0 + 1.5;
    const midD = evalD(1.5);
    const lblY = Math.max(BY0 - BH + 20, bPxY(midD) - 16);
    const segLbl = text(refs.segLayer, bPxX(midT), lblY, tag, {
      class: 'hand', 'font-size': 22, fill: color, 'text-anchor': 'middle', opacity: 0
    });

    const endDot = el('circle', {
      cx: bPxX(t1), cy: bPxY(d1), r: 5.5, fill: color, stroke: '#F7F3E7', 'stroke-width': 2, opacity: 0
    }, refs.segLayer);

    S.builder.motionLabel = tag;
    const prog = { p: 0 };
    const startWheel = S.builder.wheelDeg;

    const tw = gsap.to(prog, {
      p: 1, duration: 1.05, ease: 'none',
      onUpdate() {
        const u = prog.p * dt;
        const curD = evalD(u);
        S.builder.time = t0 + u;
        S.builder.dist = curD;
        S.builder.wheelDeg = startWheel + (curD - d0) * 18;
        segPath.setAttribute('stroke-dashoffset', (1 - prog.p).toFixed(4));
      },
      onComplete() {
        segLbl.setAttribute('opacity', '1');
        endDot.setAttribute('opacity', '1');
        if (onDone) onDone(t1, d1);
      }
    });
    return tw;
  }

  /* ==================== Render function ==================== */
  function render() {
    // 1. Plot line & slope triangle
    refs.plotLine.setAttribute('stroke-dashoffset', (1 - clamp(S.plot.lineProg, 0, 1)).toFixed(4));
    refs.slopeTri.setAttribute('opacity', clamp(S.plot.slopeAlpha, 0, 1));

    // 2. Four graph signatures
    const cs = [S.four.c1, S.four.c2, S.four.c3, S.four.c4];
    refs.fourCards.forEach((card, i) => {
      card.path.setAttribute('stroke-dashoffset', (1 - clamp(cs[i], 0, 1)).toFixed(4));
      const active = Math.round(S.four.hi) === i + 1;
      card.frame.setAttribute('stroke', active ? card.color : '#C9BFA6');
      card.frame.setAttribute('stroke-width', active ? '5' : '3');
    });

    // 3. Story builder cyclist + plotter nib
    const d = clamp(S.builder.dist, 0, 150);
    const t = clamp(S.builder.time, 0, 12);
    const cx = TX0 + (d / 150) * TXW;
    refs.cyclist.setAttribute('transform', `translate(${cx.toFixed(1)},254)`);
    refs.bikeWL.setAttribute('transform', `rotate(${S.builder.wheelDeg.toFixed(1)})`);
    refs.bikeWR.setAttribute('transform', `rotate(${S.builder.wheelDeg.toFixed(1)})`);
    refs.nib.setAttribute('transform', `translate(${bPxX(t).toFixed(1)},${bPxY(d).toFixed(1)})`);
    refs.bTime.textContent = `${t.toFixed(1)} s`;
    refs.bDist.textContent = `${Math.round(d)} m`;
    refs.bMotion.textContent = S.builder.motionLabel;
  }

  render();
  window.Scenes = { S, render, refs, clearStory, addStorySegment };
})();
