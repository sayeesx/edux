/* 13.3 Galileo's Simple Pendulum — SVG scenes and live render() */
(function () {
  const { el, text, scene, addDefs, C, clamp } = Kit;

  addDefs(`
    <linearGradient id="woodBob" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E7C292"/><stop offset="1" stop-color="#A6743F"/>
    </linearGradient>
    <linearGradient id="brassBob" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FAE08C"/><stop offset="0.55" stop-color="#D49E35"/><stop offset="1" stop-color="#7E5614"/>
    </linearGradient>
    <linearGradient id="standWood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8C6239"/><stop offset="1" stop-color="#5C3D1E"/>
    </linearGradient>
  `);

  const S = {
    intro: { t: 0 },
    anat: { phase: 0 }, // 0 -> 1 = one complete O -> A -> O -> B -> O cycle
    lab: { mass: 'light', len: 'med', phase: 0, elapsed: 0, swings: 0, running: false }
  };

  /* ---------- Scene 1: Chalkboard ---------- */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ---------- Scene 2: Side-by-Side Hook (Wood vs Brass) ---------- */
  const hook = scene('sc-hook', { bg: 'board' });
  text(hook, 800, 118, 'Same string length  \u00b7  Different bob mass', { class: 'hand', 'font-size': 44, fill: C.yellow, 'text-anchor': 'middle' });
  // Wooden overhead beam
  el('rect', { x: 320, y: 175, width: 960, height: 24, rx: 8, fill: 'url(#standWood)', stroke: '#C69963', 'stroke-width': 2 }, hook);

  // Left pendulum: Light 50 g wood
  const hLeft = el('g', { transform: 'translate(540, 199)' }, hook);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 330, stroke: C.chalk, 'stroke-width': 3.5 }, hLeft);
  el('circle', { cx: 0, cy: 330, r: 24, fill: 'url(#woodBob)', stroke: '#F7E3C6', 'stroke-width': 2 }, hLeft);
  text(hook, 540, 625, 'Light wooden bob', { class: 'hand', 'font-size': 32, fill: C.blue, 'text-anchor': 'middle' });
  text(hook, 540, 665, '50 g  \u00b7  Length L = 1.0 m', { class: 'sans', 'font-size': 22, fill: '#B6C7DE', 'text-anchor': 'middle' });

  // Right pendulum: Heavy 200 g brass
  const hRight = el('g', { transform: 'translate(1060, 199)' }, hook);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 330, stroke: C.chalk, 'stroke-width': 3.5 }, hRight);
  el('circle', { cx: 0, cy: 330, r: 34, fill: 'url(#brassBob)', stroke: '#FFF0B8', 'stroke-width': 2.5 }, hRight);
  text(hook, 1060, 625, 'Heavy brass bob', { class: 'hand', 'font-size': 32, fill: C.yellow, 'text-anchor': 'middle' });
  text(hook, 1060, 665, '200 g  \u00b7  Length L = 1.0 m', { class: 'sans', 'font-size': 22, fill: '#B6C7DE', 'text-anchor': 'middle' });

  /* ---------- Scene 3: Anatomy & One Oscillation (O -> A -> O -> B -> O) ---------- */
  const anatomy = scene('sc-anatomy', { bg: 'board' });
  const aPivX = 800, aPivY = 175, aLen = 355;

  // Rigid support beam
  el('rect', { x: 640, y: 152, width: 320, height: 24, rx: 8, fill: 'url(#standWood)', stroke: '#C69963', 'stroke-width': 2 }, anatomy);
  text(anatomy, 800, 130, 'Rigid support', { class: 'hand', 'font-size': 28, fill: '#CBD8EA', 'text-anchor': 'middle' });

  // Mean position dashed plumb line
  el('line', { x1: aPivX, y1: aPivY, x2: aPivX, y2: aPivY + aLen + 65, stroke: '#7EB8F0', 'stroke-opacity': 0.5, 'stroke-width': 2.5, 'stroke-dasharray': '8 8' }, anatomy);

  // Swing arc guide & extreme ghost positions A and B
  const aRad = (28 * Math.PI) / 180;
  const ax = aPivX - Math.sin(aRad) * aLen, ay = aPivY + Math.cos(aRad) * aLen;
  const bx = aPivX + Math.sin(aRad) * aLen, by = aPivY + Math.cos(aRad) * aLen;
  el('path', { d: `M${ax.toFixed(1)} ${ay.toFixed(1)} A${aLen} ${aLen} 0 0 0 ${bx.toFixed(1)} ${by.toFixed(1)}`, fill: 'none', stroke: C.yellow, 'stroke-opacity': 0.4, 'stroke-width': 3, 'stroke-dasharray': '8 8' }, anatomy);

  // Ghost bobs at A and B
  el('circle', { cx: ax, cy: ay, r: 24, fill: 'none', stroke: C.pink, 'stroke-opacity': 0.65, 'stroke-width': 2.5, 'stroke-dasharray': '6 6' }, anatomy);
  el('circle', { cx: bx, cy: by, r: 24, fill: 'none', stroke: C.green, 'stroke-opacity': 0.65, 'stroke-width': 2.5, 'stroke-dasharray': '6 6' }, anatomy);

  // Position badges A, O, B
  text(anatomy, ax - 42, ay + 10, 'A', { class: 'hand', 'font-size': 42, fill: C.pink, 'text-anchor': 'end' });
  text(anatomy, ax - 42, ay + 42, 'extreme', { class: 'sans', 'font-size': 18, fill: '#F2A0A6', 'text-anchor': 'end' });
  text(anatomy, aPivX, aPivY + aLen + 96, 'O  (mean position)', { class: 'hand', 'font-size': 32, fill: C.blue, 'text-anchor': 'middle' });
  text(anatomy, bx + 42, by + 10, 'B', { class: 'hand', 'font-size': 42, fill: C.green, 'text-anchor': 'start' });
  text(anatomy, bx + 42, by + 42, 'extreme', { class: 'sans', 'font-size': 18, fill: '#74C69D', 'text-anchor': 'start' });

  // Animated anatomy pendulum
  const anatPend = el('g', { transform: `translate(${aPivX}, ${aPivY})` }, anatomy);
  el('line', { x1: 0, y1: 0, x2: 0, y2: aLen, stroke: C.chalk, 'stroke-width': 4 }, anatPend);
  el('circle', { cx: 0, cy: aLen, r: 26, fill: 'url(#brassBob)', stroke: '#FFF0B8', 'stroke-width': 2 }, anatPend);

  // Step-by-step oscillation tracker bar at bottom-left / bottom-right (y = 675)
  const oscBadge = text(anatomy, 800, 695, 'One oscillation:  O \u2192 A \u2192 O \u2192 B \u2192 O', { class: 'hand', 'font-size': 36, fill: C.yellow, 'text-anchor': 'middle', opacity: 0 });

  /* ---------- Scene 4: Live Interactive Pendulum Lab ---------- */
  const lab = scene('sc-lab', { bg: 'board' });
  // Stand sits at x = 230..770, y = 210..710 (keeps top-left x < 920, y < 175 completely clear for .gpanel.chip.wide!)
  const lPivX = 500, lPivY = 232;
  el('rect', { x: 255, y: 690, width: 490, height: 22, rx: 8, fill: 'url(#standWood)' }, lab);
  el('rect', { x: 295, y: 218, width: 22, height: 476, rx: 6, fill: 'url(#standWood)' }, lab);
  el('rect', { x: 295, y: 218, width: 265, height: 20, rx: 6, fill: 'url(#standWood)' }, lab);
  el('circle', { cx: lPivX, cy: lPivY, r: 8, fill: '#E8EEF5' }, lab);

  // Plumb line
  el('line', { x1: lPivX, y1: lPivY, x2: lPivX, y2: 678, stroke: '#7EB8F0', 'stroke-opacity': 0.35, 'stroke-width': 2, 'stroke-dasharray': '7 7' }, lab);

  // Dynamic pendulum group
  const labPend = el('g', { transform: `translate(${lPivX}, ${lPivY})` }, lab);
  const labString = el('line', { x1: 0, y1: 0, x2: 0, y2: 270, stroke: C.chalk, 'stroke-width': 4 }, labPend);
  const labBob = el('circle', { cx: 0, cy: 270, r: 22, fill: 'url(#woodBob)', stroke: '#FFF0C8', 'stroke-width': 2.5 }, labPend);
  const labMassTag = text(labPend, 0, 276, '50g', { class: 'sans', 'font-size': 15, 'font-weight': 600, fill: '#1E2430', 'text-anchor': 'middle' });

  // Length ruler label beside stand
  const labLenLbl = text(lab, 342, 465, 'L = 1.0 m', { class: 'hand', 'font-size': 28, fill: C.blue });

  // Right-side Instrument Readout & Lab Log (x = 935..1545, y = 178..705)
  const inst = el('g', null, lab);
  el('rect', { x: 935, y: 185, width: 610, height: 210, rx: 18, fill: '#0A1526', stroke: '#466796', 'stroke-width': 2 }, inst);
  text(inst, 965, 224, 'LIVE PENDULUM STOPWATCH', { class: 'sans', 'font-size': 15, 'font-weight': 600, fill: '#8AB4E8', 'letter-spacing': '1.2' });

  const swingTxt = text(inst, 965, 286, 'Swings: 0 / 5', { class: 'sans', 'font-size': 32, 'font-weight': 600, fill: C.chalk });
  const clockTxt = text(inst, 1265, 286, 't = 0.0 s', { class: 'sans', 'font-size': 34, 'font-weight': 600, fill: C.yellow });
  const periodTxt = text(inst, 965, 355, 'Time period T = t \u00f7 5 = -- s', { class: 'hand', 'font-size': 34, fill: C.green });

  // Lab Log table (y = 420..705)
  el('rect', { x: 935, y: 418, width: 610, height: 288, rx: 18, fill: '#0A1526', stroke: '#355178', 'stroke-width': 2 }, inst);
  text(inst, 965, 456, 'EXPERIMENT LOG', { class: 'sans', 'font-size': 15, 'font-weight': 600, fill: '#8AB4E8', 'letter-spacing': '1.2' });
  text(inst, 965, 492, 'Bob Mass', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#9AB2CF' });
  text(inst, 1125, 492, 'Length L', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#9AB2CF' });
  text(inst, 1275, 492, '5 swings (t)', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#9AB2CF' });
  text(inst, 1435, 492, 'T = t \u00f7 5', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: C.yellow });
  el('line', { x1: 960, y1: 504, x2: 1520, y2: 504, stroke: '#2C4466', 'stroke-width': 1.5 }, inst);

  const logRowsG = el('g', null, inst);
  const logEntries = [];
  function addLogRow(massLbl, lenLbl, t5, Tval) {
    // Keep up to 4 most recent unique setups
    const key = massLbl + '|' + lenLbl;
    if (logEntries.some((e) => e.key === key)) return;
    logEntries.push({ key, massLbl, lenLbl, t5, Tval });
    if (logEntries.length > 4) logEntries.shift();
    logRowsG.innerHTML = '';
    logEntries.forEach((e, idx) => {
      const y = 542 + idx * 42;
      text(logRowsG, 965, y, e.massLbl, { class: 'sans', 'font-size': 21, fill: C.chalk });
      text(logRowsG, 1125, y, e.lenLbl, { class: 'sans', 'font-size': 21, fill: C.blue });
      text(logRowsG, 1275, y, e.t5.toFixed(1) + ' s', { class: 'sans', 'font-size': 21, fill: C.chalk });
      text(logRowsG, 1435, y, e.Tval.toFixed(1) + ' s', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.green });
    });
  }

  const LEN_CFG = {
    short: { px: 165, label: '0.5 m', T: 1.4 },
    med: { px: 265, label: '1.0 m', T: 2.0 },
    long: { px: 365, label: '2.0 m', T: 2.8 }
  };

  function render() {
    // 1. Intro hook gentle sway
    const it = S.intro.t;
    const hAng = Math.sin(it * 2.2) * 20;
    hLeft.setAttribute('transform', `translate(540, 199) rotate(${hAng.toFixed(2)})`);
    hRight.setAttribute('transform', `translate(1060, 199) rotate(${hAng.toFixed(2)})`);

    // 2. Anatomy single oscillation: O(0) -> A(+28 left, i.e. positive rotate in SVG? Wait: +rotate moves bottom LEFT!)
    // In SVG, +angle rotates clockwise: (0, L) -> (-L sin a, L cos a) = LEFT (A)!
    const ap = S.anat.phase;
    const aDeg = Math.sin(ap * Math.PI * 2) * 28;
    anatPend.setAttribute('transform', `translate(${aPivX}, ${aPivY}) rotate(${aDeg.toFixed(2)})`);

    // 3. Interactive Lab pendulum
    const lb = S.lab;
    const cfg = LEN_CFG[lb.len] || LEN_CFG.med;
    const isHeavy = lb.mass === 'heavy';
    const r = isHeavy ? 30 : 21;
    labString.setAttribute('y2', cfg.px);
    labBob.setAttribute('cy', cfg.px);
    labBob.setAttribute('r', r);
    labBob.setAttribute('fill', isHeavy ? 'url(#brassBob)' : 'url(#woodBob)');
    labMassTag.setAttribute('y', cfg.px + 6);
    labMassTag.textContent = isHeavy ? '200g' : '50g';
    labLenLbl.textContent = 'L = ' + cfg.label;

    const lDeg = Math.sin(lb.phase * Math.PI * 2) * 26;
    labPend.setAttribute('transform', `translate(${lPivX}, ${lPivY}) rotate(${lDeg.toFixed(2)})`);

    const swDone = Math.min(5, Math.floor(lb.phase + 0.001));
    swingTxt.textContent = `Swings: ${swDone} / 5`;
    clockTxt.textContent = `t = ${lb.elapsed.toFixed(1)} s`;
    if (lb.elapsed > 0 && swDone >= 5) {
      periodTxt.textContent = `T = ${lb.elapsed.toFixed(1)} s \u00f7 5 = ${cfg.T.toFixed(1)} s`;
    } else if (lb.running) {
      periodTxt.textContent = 'Timing 5 complete swings...';
    } else {
      periodTxt.textContent = 'Press "Time 5 swings" to measure T';
    }
  }

  render();
  window.Scenes = { S, render, addLogRow, LEN_CFG, refs: { board, hook, anatomy, lab, oscBadge } };
})();
