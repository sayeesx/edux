/* 11.9 Photorespiration & C3 vs C4 Plants — drawings.
   Scenes: board (chalk talk & NCERT Table 11.1), active (RuBisCO competitive active site & photorespiration),
   stress (interactive C3 Wheat vs C4 Maize heat / stomata O2:CO2 stress lab). */
(function () {
  const { el, text, rng, scene, addDefs, lerp, lerpColor, clamp, C } = Kit;

  addDefs(`
    <radialGradient id="enzBg" cx="48%" cy="44%" r="72%">
      <stop offset="0" stop-color="#1E352D"/><stop offset=".68" stop-color="#13221D"/><stop offset="1" stop-color="#0B1411"/>
    </radialGradient>
    <radialGradient id="rubGrad" cx="42%" cy="38%" r="62%">
      <stop offset="0" stop-color="#4B7B9E"/><stop offset="1" stop-color="#284A63"/>
    </radialGradient>`);

  /* ================= 1. Board (chalk talk & NCERT Table 11.1) ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. RuBisCO Competitive Active Site ================= */
  const active = scene('sc-active', { bg: 'url(#enzBg)' });

  // Left gas cloud (CO2 green dots vs O2 pink dots floating near RuBisCO mouth)
  const gasCloud = el('g', null, active);
  const co2Dots = [], o2Dots = [];
  const R1 = rng(109);
  for (let i = 0; i < 10; i++) {
    const gx = 105 + R1() * 175, gy = 210 + i * 48;
    const g = el('g', null, gasCloud);
    el('circle', { cx: gx, cy: gy, r: 16, fill: '#2B6E43', stroke: C.green, 'stroke-width': 2.5 }, g);
    text(g, gx, gy + 6, 'CO\u2082', { class: 'sans', 'font-size': 13, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
    co2Dots.push(g);
  }
  for (let i = 0; i < 10; i++) {
    const gx = 115 + R1() * 175, gy = 228 + i * 46;
    const g = el('g', { opacity: 0.25 }, gasCloud);
    el('circle', { cx: gx, cy: gy, r: 16, fill: '#7B303A', stroke: C.pink, 'stroke-width': 2.5 }, g);
    text(g, gx, gy + 6, 'O\u2082', { class: 'sans', 'font-size': 14, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
    o2Dots.push(g);
  }

  // RuBisCO enzyme body with carved active-site notch on left (cx = 475, cy = 445)
  const enzG = el('g', null, active);
  el('path', {
    d: 'M345 350C350 260 450 230 535 255C615 278 645 360 638 445C632 535 595 620 505 635C420 648 348 595 345 515L425 492C448 484 456 466 456 445C456 424 448 406 425 398Z',
    fill: 'url(#rubGrad)', stroke: '#8FC4E8', 'stroke-width': 4
  }, enzG);
  text(enzG, 520, 350, 'RuBisCO', { class: 'sans', 'font-size': 32, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
  text(enzG, 520, 382, 'active site', { class: 'hand', 'font-size': 24, fill: '#BBDDF4', 'text-anchor': 'middle' });

  // RuBP (5C) sitting inside the active pocket
  const rubpG = el('g', null, enzG);
  el('rect', { x: 452, y: 424, width: 150, height: 58, rx: 14, fill: 'rgba(11,22,30,.72)', stroke: C.blue, 'stroke-width': 2.2 }, rubpG);
  text(rubpG, 527, 449, 'RuBP (5C)', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });
  for (let k = 0; k < 5; k++) el('circle', { cx: 487 + k * 20, cy: 468, r: 6.5, fill: C.blue }, rubpG);

  // Active pocket gas slot badge (switches between CO2 and O2)
  const slotG = el('g', null, enzG);
  const slotCircle = el('circle', { cx: 392, cy: 445, r: 29, fill: '#2B6E43', stroke: C.green, 'stroke-width': 3.5 }, slotG);
  const slotText = text(slotG, 392, 453, 'CO\u2082', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });

  // TOP FORK: Carboxylation (+ CO2 -> 2 x 3-PGA -> Sugar)
  const carbFork = el('g', { opacity: 0 }, active);
  el('path', { d: 'M642 395Q720 300 820 270', stroke: C.green, 'stroke-width': 5, fill: 'none' }, carbFork);
  el('path', { d: 'M804 264L824 269L810 283', stroke: C.green, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, carbFork);
  el('rect', { x: 835, y: 185, width: 650, height: 170, rx: 24, fill: 'rgba(25,58,39,.82)', stroke: C.green, 'stroke-width': 3.5 }, carbFork);
  text(carbFork, 870, 232, 'CARBOXYLATION (+ CO\u2082 wins)', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.green });
  text(carbFork, 870, 276, 'RuBP (5C) + CO\u2082  \u2192  2 \u00d7 3-PGA (3C)', { class: 'sans', 'font-size': 26, 'font-weight': 600, fill: C.chalk });
  // 2 sets of 3 carbon dots
  for (let m = 0; m < 2; m++) {
    for (let k = 0; k < 3; k++) {
      el('circle', { cx: 882 + m * 105 + k * 22, cy: 316, r: 8, fill: k === 2 && m === 1 ? C.green : C.blue }, carbFork);
    }
  }
  text(carbFork, 1135, 323, '\u2192 Calvin cycle \u2192 Sugar!', { class: 'hand', 'font-size': 28, fill: C.green });

  // BOTTOM FORK: Oxygenation / Photorespiration (+ O2 -> 1 PGA 3C + 1 Phosphoglycolate 2C -> Waste!)
  const oxyFork = el('g', { opacity: 0 }, active);
  el('path', { d: 'M642 495Q720 565 820 585', stroke: C.pink, 'stroke-width': 5, fill: 'none' }, oxyFork);
  el('path', { d: 'M805 573L824 586L803 593', stroke: C.pink, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, oxyFork);
  el('rect', { x: 835, y: 425, width: 650, height: 295, rx: 24, fill: 'rgba(62,24,30,.84)', stroke: C.pink, 'stroke-width': 3.5 }, oxyFork);
  text(oxyFork, 870, 472, 'PHOTORESPIRATION (+ O\u2082 wins in hot C\u2083 leaf)', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: C.pink });
  text(oxyFork, 870, 516, 'RuBP (5C) + O\u2082  \u2192  1 PGA (3C) + 1 Phosphoglycolate (2C)', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: C.chalk });
  // 3C + 2C beads
  for (let k = 0; k < 3; k++) el('circle', { cx: 885 + k * 22, cy: 552, r: 8, fill: C.blue }, oxyFork);
  text(oxyFork, 965, 558, '(3C)', { class: 'sans', 'font-size': 18, fill: '#BBDDF4' });
  for (let k = 0; k < 2; k++) el('circle', { cx: 1055 + k * 22, cy: 552, r: 8, fill: C.pink }, oxyFork);
  text(oxyFork, 1112, 558, 'Phosphoglycolate (2C)', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.pink });

  // Waste toll box inside oxyFork
  const wasteBox = el('g', { opacity: 0 }, oxyFork);
  el('rect', { x: 868, y: 582, width: 584, height: 114, rx: 14, fill: 'rgba(15,8,10,.62)', stroke: 'rgba(242,160,166,.4)' }, wasteBox);
  text(wasteBox, 892, 622, '\u2717  Zero sugar, zero ATP, zero NADPH synthesised', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.pink });
  text(wasteBox, 892, 668, '\u2717  Spends ATP  +  loses already-fixed CO\u2082!', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.yellow });

  /* ================= 3. Interactive C3 vs C4 Heat / Stomata Stress Lab ================= */
  // Keep y < 175 clear on top-left so 'chip wide' never overlaps a single label!
  const stress = scene('sc-stress', { bg: 'url(#enzBg)' });

  // Left Card: Leaf Architecture & Stoma (`x = 90..820, y = 185..735`)
  const leafCard = el('g', null, stress);
  el('rect', { x: 90, y: 185, width: 730, height: 550, rx: 28, fill: 'rgba(16,33,26,.88)', stroke: '#3A6351', 'stroke-width': 3 }, leafCard);
  const plantTitle = text(leafCard, 130, 236, 'Wheat Leaf (C\u2083 Plant)', { class: 'hand', 'font-size': 36, fill: C.yellow });
  const plantSub = text(leafCard, 130, 268, 'RuBisCO exposed directly in mesophyll air spaces', { class: 'sans', 'font-size': 20, fill: '#A9C3B6' });

  // Stomatal pore graphic at top of leaf diagram (cx = 455, cy = 320)
  text(leafCard, 280, 326, 'Stomatal pore:', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'end' });
  const guardL = el('ellipse', { cx: 425, cy: 320, rx: 28, ry: 16, fill: '#79BD73', stroke: '#2F6631', 'stroke-width': 3 }, leafCard);
  const guardR = el('ellipse', { cx: 485, cy: 320, rx: 28, ry: 16, fill: '#79BD73', stroke: '#2F6631', 'stroke-width': 3 }, leafCard);
  const poreRect = el('ellipse', { cx: 455, cy: 320, rx: 16, ry: 9, fill: '#0A1310' }, leafCard);
  const stomaTxt = text(leafCard, 540, 327, 'Wide open', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.green });

  // C3 single-compartment view vs C4 two-compartment pump view inside leafCard (`y = 360..705`)
  const c3View = el('g', null, leafCard);
  el('rect', { x: 135, y: 368, width: 640, height: 330, rx: 24, fill: '#1E3F30', stroke: '#7CC67E', 'stroke-width': 4 }, c3View);
  text(c3View, 165, 410, 'MESOPHYLL CELL (No CO\u2082 pump)', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#BCE6B5' });
  const c3RubBox = el('rect', { x: 255, y: 465, width: 400, height: 110, rx: 22, fill: '#264960', stroke: '#8FC4E8', 'stroke-width': 3 }, c3View);
  text(c3View, 455, 512, 'RuBisCO + Calvin Cycle', { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
  const c3GasNote = text(c3View, 455, 550, 'Plenty of CO\u2082 enters', { class: 'hand', 'font-size': 24, fill: C.green, 'text-anchor': 'middle' });
  const c3OutNote = text(c3View, 455, 645, 'Output: 3-PGA \u2192 Sugar', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });

  const c4View = el('g', { opacity: 0 }, leafCard);
  // Top mesophyll with PEPcase
  el('rect', { x: 135, y: 364, width: 640, height: 142, rx: 20, fill: '#214534', stroke: '#7CC67E', 'stroke-width': 3.5 }, c4View);
  text(c4View, 162, 400, 'MESOPHYLL: PEPcase (ignores O\u2082!)', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.yellow });
  text(c4View, 455, 456, 'PEP (3C) + HCO\u2083\u207b  \u2192  OAA / Malate (4C)', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
  // Pump arrow across gas-tight wall
  el('path', { d: 'M455 480L455 548', stroke: C.yellow, 'stroke-width': 6 }, c4View);
  el('path', { d: 'M442 534L455 552L468 534', stroke: C.yellow, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, c4View);
  // Bottom gas-tight bundle sheath
  el('rect', { x: 135, y: 534, width: 640, height: 168, rx: 22, fill: '#183629', stroke: '#D4A857', 'stroke-width': 10 }, c4View);
  text(c4View, 165, 574, 'GAS-TIGHT BUNDLE SHEATH: CO\u2082 concentrator', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#F2D694' });
  text(c4View, 455, 626, 'High [CO\u2082] floods RuBisCO \u2192 100% Carboxylation', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });
  text(c4View, 455, 668, 'O\u2082 outcompeted \u2192 Negligible photorespiration', { class: 'hand', 'font-size': 23, fill: C.green, 'text-anchor': 'middle' });

  // Right Card: Live Readout Meters (`x = 870..1510, y = 185..735`)
  const meterCard = el('g', null, stress);
  el('rect', { x: 870, y: 185, width: 640, height: 550, rx: 28, fill: 'rgba(14,26,22,.92)', stroke: '#3A6351', 'stroke-width': 3 }, meterCard);
  text(meterCard, 915, 236, 'Conditions around RuBisCO', { class: 'hand', 'font-size': 31, fill: C.chalk });
  const tempReadout = text(meterCard, 915, 268, '24\u00b0C', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.yellow });

  // Bar 1: Local CO2 at RuBisCO
  text(meterCard, 915, 304, 'CO\u2082 at RuBisCO active site', { class: 'sans', 'font-size': 21, fill: '#B6CEBF' });
  el('rect', { x: 915, y: 318, width: 550, height: 26, rx: 13, fill: '#1A2D25' }, meterCard);
  const barCO2 = el('rect', { x: 915, y: 318, width: 440, height: 26, rx: 13, fill: C.green }, meterCard);

  // Bar 2: Local O2 competing at RuBisCO
  text(meterCard, 915, 386, 'Competing O\u2082 pressure', { class: 'sans', 'font-size': 21, fill: '#B6CEBF' });
  el('rect', { x: 915, y: 400, width: 550, height: 26, rx: 13, fill: '#1A2D25' }, meterCard);
  const barO2 = el('rect', { x: 915, y: 400, width: 120, height: 26, rx: 13, fill: C.pink }, meterCard);

  // Split meter: Carboxylation vs Photorespiration
  text(meterCard, 915, 482, 'RuBisCO Reaction Split', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: C.chalk });
  el('rect', { x: 915, y: 502, width: 550, height: 44, rx: 14, fill: '#5E242C' }, meterCard);
  const barCarb = el('rect', { x: 915, y: 502, width: 510, height: 44, rx: 14, fill: '#35854B' }, meterCard);
  const lblCarbPct = text(meterCard, 922, 578, 'Carboxylation (Sugar): 94%', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.green });
  const lblPhotoPct = text(meterCard, 1465, 578, 'Photorespiration: 6%', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.pink, 'text-anchor': 'end' });

  // Summary verdict box
  const verdictBox = el('rect', { x: 915, y: 612, width: 550, height: 92, rx: 18, fill: 'rgba(43,110,67,.25)', stroke: C.green, 'stroke-width': 2.5 }, meterCard);
  const verdictLine1 = text(meterCard, 1190, 650, 'High net sugar productivity', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: C.chalk, 'text-anchor': 'middle' });
  const verdictLine2 = text(meterCard, 1190, 684, 'CO\u2082 easily outcompetes O\u2082', { class: 'hand', 'font-size': 23, fill: C.green, 'text-anchor': 'middle' });

  /* ================= State & Render ================= */
  const S = {
    enz: { o2Win: 0 }, // 0 = CO2 wins, 1 = O2 wins
    lab: { isC4: 0, heat: 0.15 } // heat 0..1 (20°C to 42°C)
  };

  function render() {
    // 1. Active site scene
    const ow = clamp(S.enz.o2Win, 0, 1);
    slotCircle.setAttribute('fill', lerpColor('#2B6E43', '#842D39', ow));
    slotCircle.setAttribute('stroke', lerpColor('#93D08C', '#F2A0A6', ow));
    slotText.textContent = ow > 0.5 ? 'O\u2082' : 'CO\u2082';
    co2Dots.forEach((d, idx) => d.setAttribute('opacity', clamp(1 - ow * 0.72 + (idx % 2) * 0.1, 0.18, 1)));
    o2Dots.forEach((d) => d.setAttribute('opacity', clamp(0.22 + ow * 0.78, 0.2, 1)));

    // 2. Interactive C3 vs C4 heat stress lab
    const h = clamp(S.lab.heat, 0, 1);
    const isC4 = S.lab.isC4 >= 0.5;
    const tempC = Math.round(lerp(22, 42, h));
    tempReadout.textContent = `${tempC}\u00b0C · ${h > 0.65 ? 'Hot & Dry' : h > 0.35 ? 'Warm' : 'Mild'}`;
    tempReadout.setAttribute('fill', h > 0.65 ? C.orange : C.yellow);

    // Stomata narrow in BOTH C3 and C4 as heat rises!
    const openFrac = clamp(1 - h * 0.78, 0.18, 1);
    poreRect.setAttribute('rx', (4 + openFrac * 14).toFixed(1));
    poreRect.setAttribute('ry', (2.5 + openFrac * 8).toFixed(1));
    guardL.setAttribute('cx', (455 - 14 - openFrac * 16).toFixed(1));
    guardR.setAttribute('cx', (455 + 14 + openFrac * 16).toFixed(1));
    stomaTxt.textContent = h > 0.65 ? 'Partly closed (saving H\u2082O)' : h > 0.35 ? 'Narrowing' : 'Wide open';
    stomaTxt.setAttribute('fill', h > 0.65 ? C.orange : C.green);

    c3View.setAttribute('opacity', isC4 ? 0 : 1);
    c4View.setAttribute('opacity', isC4 ? 1 : 0);
    plantTitle.textContent = isC4 ? 'Maize Leaf (C\u2084 Plant)' : 'Wheat Leaf (C\u2083 Plant)';
    plantTitle.setAttribute('fill', isC4 ? C.green : C.yellow);
    plantSub.textContent = isC4
      ? 'PEPcase pumps C\u2084 acids into gas-tight bundle sheath around RuBisCO'
      : 'RuBisCO exposed directly in mesophyll — vulnerable when stomata close';

    // Gas levels & photorespiration split
    const co2Frac = isC4 ? clamp(0.92 - h * 0.06, 0.82, 0.95) : clamp(0.84 - h * 0.66, 0.16, 0.86);
    const o2Frac = isC4 ? clamp(0.22 + h * 0.15, 0.2, 0.4) : clamp(0.22 + h * 0.70, 0.2, 0.94);
    const photoPct = isC4 ? Math.round(lerp(0, 2, h)) : Math.round(lerp(6, 46, Math.pow(h, 1.25)));
    const carbPct = 100 - photoPct;

    barCO2.setAttribute('width', (550 * co2Frac).toFixed(1));
    barO2.setAttribute('width', (550 * o2Frac).toFixed(1));
    barCarb.setAttribute('width', (550 * (carbPct / 100)).toFixed(1));
    lblCarbPct.textContent = `Carboxylation (Sugar): ${carbPct}%`;
    lblPhotoPct.textContent = `Photorespiration: ${photoPct}%`;

    if (!isC4 && h > 0.55) {
      c3RubBox.setAttribute('stroke', C.pink);
      c3GasNote.textContent = 'CO\u2082 depleted · O\u2082 builds up & binds RuBisCO!';
      c3GasNote.setAttribute('fill', C.pink);
      c3OutNote.textContent = 'Wasteful detour: PGA (3C) + Phosphoglycolate (2C)';
      c3OutNote.setAttribute('fill', C.pink);
      verdictBox.setAttribute('fill', 'rgba(132,45,57,.32)');
      verdictBox.setAttribute('stroke', C.pink);
      verdictLine1.textContent = 'Heavy photorespiration loss!';
      verdictLine2.textContent = 'Spends ATP & loses CO\u2082 instead of making sugar';
      verdictLine2.setAttribute('fill', C.pink);
    } else if (isC4) {
      verdictBox.setAttribute('fill', 'rgba(43,110,67,.28)');
      verdictBox.setAttribute('stroke', C.green);
      verdictLine1.textContent = 'Zero photorespiration trap — high yield';
      verdictLine2.textContent = 'Bundle-sheath CO\u2082 pump shields RuBisCO even in heat';
      verdictLine2.setAttribute('fill', C.green);
    } else {
      c3RubBox.setAttribute('stroke', '#8FC4E8');
      c3GasNote.textContent = 'Stomata open · Plenty of CO\u2082 enters';
      c3GasNote.setAttribute('fill', C.green);
      c3OutNote.textContent = 'Output: 2 \u00d7 3-PGA \u2192 Sugar';
      c3OutNote.setAttribute('fill', C.green);
      verdictBox.setAttribute('fill', 'rgba(43,110,67,.25)');
      verdictBox.setAttribute('stroke', C.green);
      verdictLine1.textContent = 'Steady C\u2083 carboxylation in mild weather';
      verdictLine2.textContent = 'Open stomata keep CO\u2082 higher than O\u2082 affinity';
      verdictLine2.setAttribute('fill', C.green);
    }
  }

  window.Scenes = {
    S, render,
    refs: {
      board, active, stress,
      carbFork, oxyFork, wasteBox
    }
  };
})();
