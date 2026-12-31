/* 11.7 The Calvin Cycle (Using ATP & NADPH) — drawings.
   Scenes:
     sc-board : chalkboard for Melvin Calvin's 14C puzzle, 5C RuBP + 1C CO2 -> 2 x 3C (3-PGA), C3/C4 note, In/Out table
     sc-wheel : NCERT Fig. 11.8 Calvin Cycle Wheel (Carboxylation, Reduction, Regeneration) + Live 6-Turn Glucose Ledger */
(function () {
  const { el, text, scene, addDefs, C } = Kit;

  addDefs(`
    <radialGradient id="stromaBg" cx="46%" cy="46%" r="74%">
      <stop offset="0" stop-color="#1E352B"/><stop offset=".68" stop-color="#13231D"/><stop offset="1" stop-color="#0B1511"/>
    </radialGradient>
    <radialGradient id="hexGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#FFF5B8" stop-opacity=".85"/>
      <stop offset=".55" stop-color="#93D08C" stop-opacity=".35"/>
      <stop offset="1" stop-color="#93D08C" stop-opacity="0"/>
    </radialGradient>`);

  /* ================= 1. Chalkboard ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. Calvin Cycle Wheel + Live 6-Turn Ledger (NCERT Fig. 11.8) ================= */
  const wheelSc = scene('sc-wheel', { bg: 'url(#stromaBg)' });

  // Helper to draw small carbon-atom chains (e.g. 5C = 5 little golden beads)
  function drawCarbons(parent, cx, cy, count, col) {
    const g = el('g', null, parent);
    const sp = 20, x0 = cx - ((count - 1) * sp) / 2;
    if (count > 1) {
      el('line', { x1: x0, y1: cy, x2: x0 + (count - 1) * sp, y2: cy, stroke: '#F2EFE4', 'stroke-width': 2.5 }, g);
    }
    for (let i = 0; i < count; i++) {
      el('circle', { cx: x0 + i * sp, cy, r: 7.5, fill: col || C.yellow, stroke: '#1A2420', 'stroke-width': 1.8 }, g);
    }
    return g;
  }

  // Wheel center (WX=530, WY=445, R=205) — keeps x in 110..980, y in 140..725
  const WX = 530, WY = 455, WR = 195;
  const wheelHit = el('g', { class: 'tappable' }, wheelSc);

  // Subtle stroma hub backdrop
  el('circle', { cx: WX, cy: WY, r: WR + 32, fill: 'rgba(255,255,255,.025)', stroke: 'rgba(147,208,140,.14)', 'stroke-width': 2 }, wheelHit);
  el('circle', { cx: WX, cy: WY, r: 96, fill: 'rgba(14,28,22,.72)', stroke: 'rgba(242,193,78,.22)', 'stroke-width': 2 }, wheelHit);
  text(wheelHit, WX, WY - 8, 'CALVIN', { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: '#DCEBE2', 'text-anchor': 'middle' });
  text(wheelHit, WX, WY + 22, 'CYCLE', { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: '#DCEBE2', 'text-anchor': 'middle' });

  // Three curved stage arcs around (WX, WY) with radius WR = 195:
  // Angles in degrees (0 = right, -90 = top):
  // Top (-90 deg) = CO2 entry + RuBisCO
  // Stage 1 Carboxylation: -72 deg -> +22 deg (top-right arc, green)
  // Node at +36 deg (x=688, y=570) -> actually let's place nodes cleanly:
  //   - RuBP (5C) at 10 o'clock (-145 deg: x=370, y=343)
  //   - CO2 + H2O entry at 12 o'clock (-90 deg: x=530, y=260) with RuBisCO badge
  //   - 2 x 3-PGA (3C) at 3 o'clock (0 deg: x=725, y=455)
  //   - Triose phosphate (3C) at 6:30 (+102 deg: x=490, y=646)
  function arcPath(a1Deg, a2Deg, r) {
    const a1 = (a1Deg * Math.PI) / 180, a2 = (a2Deg * Math.PI) / 180;
    const x1 = WX + Math.cos(a1) * r, y1 = WY + Math.sin(a1) * r;
    const x2 = WX + Math.cos(a2) * r, y2 = WY + Math.sin(a2) * r;
    const large = (a2Deg - a1Deg) > 180 ? 1 : 0;
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
  function arrowTip(aDeg, r, col) {
    const a = (aDeg * Math.PI) / 180;
    const x = WX + Math.cos(a) * r, y = WY + Math.sin(a) * r;
    // tangent direction for clockwise travel is (a + pi/2)
    const t = a + Math.PI / 2;
    const p1x = x - Math.cos(t - 0.52) * 18, p1y = y - Math.sin(t - 0.52) * 18;
    const p2x = x - Math.cos(t + 0.52) * 18, p2y = y - Math.sin(t + 0.52) * 18;
    return el('path', {
      d: `M${p1x.toFixed(1)} ${p1y.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L${p2x.toFixed(1)} ${p2y.toFixed(1)}`,
      fill: 'none', stroke: col, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    });
  }

  // RuBP (5C) node at 10 o'clock (x = 345, y = 325)
  const rubpNode = el('g', null, wheelHit);
  el('rect', { x: 225, y: 278, width: 195, height: 84, rx: 18, fill: '#224437', stroke: C.yellow, 'stroke-width': 3 }, rubpNode);
  text(rubpNode, 322, 312, 'RuBP (5C)', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: '#FFF7DF', 'text-anchor': 'middle' });
  drawCarbons(rubpNode, 322, 340, 5, C.yellow);

  // Stage 1: Carboxylation (top -> right)
  const st1G = el('g', { opacity: 0 }, wheelHit);
  // Arc from RuBP (-125 deg) through top (-90) to 3-PGA (-14 deg)
  el('path', { d: arcPath(-122, -16, WR), fill: 'none', stroke: C.green, 'stroke-width': 6 }, st1G);
  st1G.appendChild(arrowTip(-16, WR, C.green));
  // Incoming CO2 + H2O joining at top (-85 deg)
  el('path', { d: 'M530 172 Q530 225 568 262', fill: 'none', stroke: C.green, 'stroke-width': 4 }, st1G);
  el('rect', { x: 445, y: 120, width: 175, height: 54, rx: 14, fill: '#1C3B2F', stroke: C.green, 'stroke-width': 2.5 }, st1G);
  text(st1G, 532, 154, 'CO\u2082 (1C) + H\u2082O', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#EAFFEA', 'text-anchor': 'middle' });
  // RuBisCO pill
  el('rect', { x: 605, y: 215, width: 150, height: 42, rx: 12, fill: '#355E47', stroke: '#B8F0B0', 'stroke-width': 2 }, st1G);
  text(st1G, 680, 243, 'RuBisCO', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });
  text(st1G, 755, 295, '1. Carboxylation', { class: 'hand', 'font-size': 27, fill: C.green });
  // 2 x 3-PGA (3C) box at 3 o'clock (x = 735, y = 440)
  el('rect', { x: 690, y: 400, width: 220, height: 92, rx: 18, fill: '#1F3A47', stroke: C.blue, 'stroke-width': 3 }, st1G);
  text(st1G, 800, 434, '2 \u00D7 3-PGA (3C)', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: '#EAF6FF', 'text-anchor': 'middle' });
  drawCarbons(st1G, 758, 466, 3, C.blue);
  drawCarbons(st1G, 842, 466, 3, C.blue);

  // Stage 2: Reduction (bottom-right -> bottom)
  const st2G = el('g', { opacity: 0 }, wheelHit);
  el('path', { d: arcPath(16, 98, WR), fill: 'none', stroke: C.pink, 'stroke-width': 6 }, st2G);
  st2G.appendChild(arrowTip(98, WR, C.pink));
  text(st2G, 765, 575, '2. Reduction', { class: 'hand', 'font-size': 27, fill: C.pink });
  // 2 ATP + 2 NADPH input badge
  el('rect', { x: 695, y: 595, width: 255, height: 74, rx: 14, fill: '#3A232D', stroke: C.pink, 'stroke-width': 2.5 }, st2G);
  text(st2G, 822, 625, '2 ATP \u2192 2 ADP', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });
  text(st2G, 822, 653, '2 NADPH \u2192 2 NADP\u207A', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: '#FFDDE2', 'text-anchor': 'middle' });
  // Triose phosphate box at bottom (x = 390..615, y = 632..710)
  el('rect', { x: 382, y: 632, width: 236, height: 76, rx: 18, fill: '#2B442A', stroke: C.green, 'stroke-width': 3 }, st2G);
  text(st2G, 500, 665, 'Triose phosphate', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#F0FFE8', 'text-anchor': 'middle' });
  text(st2G, 500, 692, '(sugar output \u2192 glucose)', { class: 'hand', 'font-size': 19, fill: C.green, 'text-anchor': 'middle' });

  // Stage 3: Regeneration (bottom-left -> top-left)
  const st3G = el('g', { opacity: 0 }, wheelHit);
  el('path', { d: arcPath(122, 208, WR), fill: 'none', stroke: C.orange, 'stroke-width': 6 }, st3G);
  st3G.appendChild(arrowTip(208, WR, C.orange));
  text(st3G, 185, 555, '3. Regeneration', { class: 'hand', 'font-size': 27, fill: C.orange, 'text-anchor': 'middle' });
  el('rect', { x: 105, y: 445, width: 190, height: 62, rx: 14, fill: '#3B2C1B', stroke: C.orange, 'stroke-width': 2.5 }, st3G);
  text(st3G, 200, 483, '1 ATP \u2192 1 ADP', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });

  // Orbiting reaction spark around the wheel (driven by S.wheel.angleDeg)
  const wheelSpark = el('circle', {
    cx: WX, cy: WY - WR, r: 16, fill: '#FFF5B8', stroke: C.yellow, 'stroke-width': 4, opacity: 0
  }, wheelSc);

  /* ---------- Right-Side Chalk Ledger & 6-Carbon Glucose Builder ---------- */
  const ledgerG = el('g', { opacity: 0 }, wheelSc);
  el('rect', {
    x: 1020, y: 155, width: 510, height: 560, rx: 26,
    fill: 'rgba(18,36,28,.92)', stroke: '#6EA689', 'stroke-width': 3
  }, ledgerG);
  text(ledgerG, 1275, 205, 'Calvin Ledger (6 turns = 1 Glucose)', {
    class: 'hand', 'font-size': 29, fill: C.yellow, 'text-anchor': 'middle'
  });
  el('line', { x1: 1055, y1: 222, x2: 1495, y2: 222, stroke: 'rgba(242,239,228,.2)', 'stroke-width': 2 }, ledgerG);

  const turnTxt = text(ledgerG, 1275, 266, 'Turns completed:  0 / 6', {
    class: 'sans', 'font-size': 26, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle'
  });

  // Three live metric pills: CO2, ATP, NADPH
  function metricRow(y, label, col, initVal) {
    el('rect', { x: 1060, y, width: 430, height: 52, rx: 12, fill: 'rgba(255,255,255,.06)' }, ledgerG);
    text(ledgerG, 1084, y + 34, label, { class: 'sans', 'font-size': 22, fill: '#DCE8E1' });
    return text(ledgerG, 1466, y + 34, initVal, {
      class: 'sans', 'font-size': 25, 'font-weight': 600, fill: col, 'text-anchor': 'end'
    });
  }
  const co2Val = metricRow(288, 'CO\u2082 fixed (1C each)', C.green, '0 / 6');
  const atpVal = metricRow(350, 'ATP spent (3 / turn)', C.yellow, '0 / 18');
  const nadphVal = metricRow(412, 'NADPH spent (2 / turn)', C.pink, '0 / 12');

  // 6-Carbon Glucose Hexagon Builder (cx = 1275, cy = 582, r = 72)
  const HX = 1275, HY = 582, HR = 66;
  const hexGlowEl = el('circle', { cx: HX, cy: HY, r: 108, fill: 'url(#hexGlow)', opacity: 0 }, ledgerG);
  const hexPts = [];
  for (let i = 0; i < 6; i++) {
    const a = ((-90 + i * 60) * Math.PI) / 180;
    hexPts.push([HX + Math.cos(a) * HR, HY + Math.sin(a) * HR]);
  }
  // Ring outline
  const hexRing = el('polygon', {
    points: hexPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '),
    fill: 'none', stroke: 'rgba(242,239,228,.25)', 'stroke-width': 4
  }, ledgerG);

  const carbonSockets = hexPts.map(([x, y], i) => {
    const g = el('g', { transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)})` }, ledgerG);
    const c = el('circle', { cx: 0, cy: 0, r: 20, fill: '#1C3028', stroke: '#6E8F80', 'stroke-width': 2.5 }, g);
    const t = text(g, 0, 7, `C${i + 1}`, { class: 'sans', 'font-size': 17, 'font-weight': 600, fill: '#8AA799', 'text-anchor': 'middle' });
    return { c, t };
  });
  const glucStatus = text(ledgerG, HX, 692, 'Bank 6 carbons to complete C\u2086H\u2081\u2082O\u2086', {
    class: 'hand', 'font-size': 23, fill: '#B8D4C5', 'text-anchor': 'middle'
  });

  /* ================= State & Render ================= */
  const S = {
    wheel: {
      turns: 0,       // 0..6
      sparkAlpha: 0,
      angleDeg: -90   // degrees around wheel
    }
  };

  function render() {
    const n = Math.max(0, Math.min(6, Math.round(S.wheel.turns)));
    turnTxt.textContent = `Turns completed:  ${n} / 6`;
    co2Val.textContent = `${n} / 6`;
    atpVal.textContent = `${n * 3} / 18`;
    nadphVal.textContent = `${n * 2} / 12`;

    carbonSockets.forEach((s, idx) => {
      const lit = idx < n;
      s.c.setAttribute('fill', lit ? (n === 6 ? '#3E9B59' : '#D9A938') : '#1C3028');
      s.c.setAttribute('stroke', lit ? '#FFF5C2' : '#6E8F80');
      s.t.setAttribute('fill', lit ? '#FFF' : '#8AA799');
    });

    hexRing.setAttribute('stroke', n === 6 ? C.green : 'rgba(242,239,228,.25)');
    hexRing.setAttribute('stroke-width', n === 6 ? '6' : '4');
    hexGlowEl.setAttribute('opacity', n === 6 ? '1' : '0');
    glucStatus.textContent = n === 6
      ? '1 Glucose (C\u2086H\u2081\u2082O\u2086) complete'
      : `Carbons banked: ${n} of 6`;
    glucStatus.setAttribute('fill', n === 6 ? C.yellow : '#B8D4C5');

    wheelSpark.setAttribute('opacity', S.wheel.sparkAlpha.toFixed(3));
    if (S.wheel.sparkAlpha > 0.01) {
      const rad = (S.wheel.angleDeg * Math.PI) / 180;
      wheelSpark.setAttribute('cx', (WX + Math.cos(rad) * WR).toFixed(1));
      wheelSpark.setAttribute('cy', (WY + Math.sin(rad) * WR).toFixed(1));
    }
  }

  function spinOneTurn(nextTurn) {
    const tl = gsap.timeline();
    tl.set(S.wheel, { angleDeg: -90, sparkAlpha: 1 })
      .to(S.wheel, { angleDeg: 270, duration: 0.65, ease: 'power1.inOut' })
      .set(S.wheel, { turns: nextTurn })
      .to(S.wheel, { sparkAlpha: 0, duration: 0.2 });
    return tl;
  }

  window.Scenes = {
    S, render, spinOneTurn,
    refs: {
      board, wheelSc, wheelHit,
      rubpNode, st1G, st2G, st3G, ledgerG
    }
  };
})();
