/* 13.1 Fast, Slow & How Speed Works — SVG scenes and live render() */
(function () {
  const { el, text, scene, addDefs, C, clamp } = Kit;

  addDefs(`
    <linearGradient id="roadG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#22324B"/><stop offset="1" stop-color="#172336"/>
    </linearGradient>
    <linearGradient id="brassG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F6D77E"/><stop offset="0.55" stop-color="#D19D38"/><stop offset="1" stop-color="#8B631B"/>
    </linearGradient>
    <linearGradient id="dialFace" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FAF5E6"/><stop offset="1" stop-color="#E7DEC7"/>
    </linearGradient>
  `);

  const S = {
    race: { dist: 300, time: 20, progress: 0, elapsed: 0, running: false, finished: false },
    types: { t: 0 },
    uni: { p: 0 }
  };

  /* ---------- Scene 1: Chalkboard ---------- */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ---------- Scene 2: Live 600 m Race Track Lab ---------- */
  const track = scene('sc-track', { bg: 'board' });
  const TRACK_X0 = 130, TRACK_X1 = 1450, TRACK_W = TRACK_X1 - TRACK_X0; // 1320px = 600 m

  // Brass stopwatch + live v = d / t readout in top-right (x = 975..1555, y = 44..225)
  // Keeps x < 920, y < 175 completely clear for .gpanel.chip.wide!
  const hud = el('g', { id: 'race-hud' }, track);
  el('rect', { x: 975, y: 46, width: 575, height: 176, rx: 18, fill: '#0A1526', stroke: '#466796', 'stroke-width': 2 }, hud);

  // Brass stopwatch dial at (1065, 134)
  const swCx = 1065, swCy = 134;
  el('rect', { x: swCx - 11, y: swCy - 78, width: 22, height: 14, rx: 4, fill: 'url(#brassG)' }, hud);
  el('circle', { cx: swCx, cy: swCy, r: 64, fill: 'url(#brassG)' }, hud);
  el('circle', { cx: swCx, cy: swCy, r: 55, fill: 'url(#dialFace)', stroke: '#7A5919', 'stroke-width': 1.5 }, hud);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    el('line', {
      x1: swCx + Math.cos(a) * 43, y1: swCy + Math.sin(a) * 43,
      x2: swCx + Math.cos(a) * 51, y2: swCy + Math.sin(a) * 51,
      stroke: '#3A4352', 'stroke-width': i % 3 === 0 ? 3 : 1.5, 'stroke-linecap': 'round'
    }, hud);
  }
  const swHand = el('line', { x1: swCx, y1: swCy + 8, x2: swCx, y2: swCy - 42, stroke: '#C8432A', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, hud);
  el('circle', { cx: swCx, cy: swCy, r: 5, fill: '#222A38' }, hud);
  const swTimeTxt = text(hud, swCx, swCy + 30, '0.0 s', { class: 'sans', 'font-size': 15, 'font-weight': 600, fill: '#1E2430', 'text-anchor': 'middle' });

  // Live speed formula readout
  text(hud, 1152, 84, 'LIVE SPEED READOUT', { class: 'sans', 'font-size': 15, 'font-weight': 600, fill: '#8AB4E8', 'letter-spacing': '1.2' });
  const eqTxt = text(hud, 1152, 126, 'v = 300 m \u00f7 20 s', { class: 'hand', 'font-size': 30, fill: C.chalk });
  const msTxt = text(hud, 1152, 174, '15.0 m/s', { class: 'sans', 'font-size': 38, 'font-weight': 600, fill: C.yellow });
  const kmhTxt = text(hud, 1345, 174, '= 54 km/h', { class: 'sans', 'font-size': 26, 'font-weight': 600, fill: C.green });
  const tierTxt = text(hud, 1152, 206, 'Matches: School Bus', { class: 'sans', 'font-size': 18, fill: '#B6C7DE' });

  // Roadway (y = 335..510)
  const roadG = el('g', null, track);
  el('rect', { x: 80, y: 345, width: 1440, height: 156, rx: 16, fill: 'url(#roadG)', stroke: '#3B567E', 'stroke-width': 2 }, roadG);
  el('line', { x1: 100, y1: 423, x2: 1500, y2: 423, stroke: '#F2C14E', 'stroke-opacity': 0.45, 'stroke-width': 4, 'stroke-dasharray': '22 18' }, roadG);

  // Target distance highlight bar + finish flag
  const targetBar = el('rect', { x: TRACK_X0, y: 347, width: TRACK_W / 2, height: 152, fill: '#7EB8F0', 'fill-opacity': 0.12 }, roadG);
  const finishG = el('g', { transform: `translate(${TRACK_X0 + TRACK_W / 2}, 0)` }, roadG);
  el('line', { x1: 0, y1: 315, x2: 0, y2: 505, stroke: C.yellow, 'stroke-width': 4, 'stroke-dasharray': '8 6' }, finishG);
  el('rect', { x: 0, y: 295, width: 42, height: 28, rx: 4, fill: C.yellow }, finishG);
  const finishLbl = text(finishG, 21, 315, '300m', { class: 'sans', 'font-size': 14, 'font-weight': 600, fill: '#0E1C30', 'text-anchor': 'middle' });

  // Distance ruler ticks below road (y = 515..565)
  el('line', { x1: TRACK_X0, y1: 522, x2: TRACK_X1, y2: 522, stroke: '#6A8CB8', 'stroke-width': 2 }, roadG);
  for (let m = 0; m <= 600; m += 60) {
    const x = TRACK_X0 + (m / 600) * TRACK_W;
    const major = m % 120 === 0 || m === 300;
    el('line', { x1: x, y1: 514, x2: x, y2: major ? 536 : 528, stroke: major ? C.chalk : '#6A8CB8', 'stroke-width': major ? 2.5 : 1.5 }, roadG);
    if (major) text(roadG, x, 560, m + ' m', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: '#CBD8EA', 'text-anchor': 'middle' });
  }

  // Moving vehicle container on track (y = 415)
  const vehWrap = el('g', { transform: `translate(${TRACK_X0}, 415)` }, track);

  // 4 Vehicle sprites (only active tier visible)
  const vWalk = el('g', null, vehWrap);
  el('circle', { cx: 0, cy: -42, r: 12, fill: C.yellow }, vWalk);
  el('path', { d: 'M0 -30 L0 -2 M-14 -16 L14 -12 M0 -2 L-12 22 M0 -2 L14 20', stroke: C.chalk, 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none' }, vWalk);

  const vBike = el('g', { visibility: 'hidden' }, vehWrap);
  el('circle', { cx: -24, cy: 10, r: 16, fill: 'none', stroke: C.chalk, 'stroke-width': 4 }, vBike);
  el('circle', { cx: 24, cy: 10, r: 16, fill: 'none', stroke: C.chalk, 'stroke-width': 4 }, vBike);
  el('path', { d: 'M-24 10 L-4 -12 L20 -12 L24 10 M-4 -12 L4 10 L-24 10 M16 -22 L24 -12', stroke: C.green, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, vBike);
  el('circle', { cx: -2, cy: -34, r: 10, fill: C.yellow }, vBike);
  el('path', { d: 'M-2 -24 L-8 -8 L12 -14', stroke: C.chalk, 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, vBike);

  const vBus = el('g', { visibility: 'hidden' }, vehWrap);
  el('rect', { x: -58, y: -38, width: 116, height: 54, rx: 10, fill: '#F2C14E', stroke: '#9E7317', 'stroke-width': 2 }, vBus);
  el('rect', { x: -46, y: -28, width: 22, height: 18, rx: 3, fill: '#1C3659' }, vBus);
  el('rect', { x: -16, y: -28, width: 22, height: 18, rx: 3, fill: '#1C3659' }, vBus);
  el('rect', { x: 14, y: -28, width: 22, height: 18, rx: 3, fill: '#1C3659' }, vBus);
  el('rect', { x: 42, y: -28, width: 12, height: 22, rx: 3, fill: '#86BFEA' }, vBus);
  el('circle', { cx: -32, cy: 18, r: 12, fill: '#141A24', stroke: '#CBD8EA', 'stroke-width': 3 }, vBus);
  el('circle', { cx: 34, cy: 18, r: 12, fill: '#141A24', stroke: '#CBD8EA', 'stroke-width': 3 }, vBus);

  const vTrain = el('g', { visibility: 'hidden' }, vehWrap);
  el('path', { d: 'M-82 -34 L48 -34 Q82 -34 90 12 L-82 12 Z', fill: '#E8EEF5', stroke: '#4A6C9A', 'stroke-width': 2 }, vTrain);
  el('rect', { x: -82, y: -8, width: 166, height: 9, fill: '#FF6B35' }, vTrain);
  el('path', { d: 'M46 -26 L70 -26 Q78 -14 78 -8 L46 -8 Z', fill: '#1B365A' }, vTrain);
  [-64, -36, -8, 20].forEach((wx) => el('rect', { x: wx, y: -25, width: 20, height: 12, rx: 3, fill: '#1B365A' }, vTrain));
  [-56, -24, 14, 48].forEach((cx) => el('circle', { cx, cy: 16, r: 9, fill: '#141A24', stroke: '#9BB5D6', 'stroke-width': 2.5 }, vTrain));

  // Reference speed cards at bottom (y = 605..712 — well above caption bar y = 770)
  const tiers = [
    { id: 'walk', name: 'Walking Kid', ms: '1.5 m/s', kmh: '5.4 km/h', x: 130 },
    { id: 'bike', name: 'Bicycle', ms: '6 m/s', kmh: '21.6 km/h', x: 475 },
    { id: 'bus', name: 'School Bus', ms: '15 m/s', kmh: '54 km/h', x: 820 },
    { id: 'train', name: 'Express Train', ms: '30 m/s', kmh: '108 km/h', x: 1165 }
  ];
  const tierCards = {};
  tiers.forEach((tr) => {
    const g = el('g', null, track);
    const rect = el('rect', { x: tr.x, y: 608, width: 290, height: 96, rx: 14, fill: '#11223A', stroke: '#355178', 'stroke-width': 2 }, g);
    text(g, tr.x + 20, 642, tr.name, { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: C.chalk });
    text(g, tr.x + 20, 680, `${tr.ms}  \u00b7  ${tr.kmh}`, { class: 'sans', 'font-size': 20, fill: C.yellow });
    tierCards[tr.id] = rect;
  });

  /* ---------- Scene 3: Three Everyday Types of Motion ---------- */
  const types = scene('sc-types', { bg: 'board' });
  const cardData = [
    { x: 110, title: 'Straight-line', sub: 'Rectilinear motion', color: C.yellow },
    { x: 580, title: 'Circular', sub: 'Fixed distance from centre', color: C.blue },
    { x: 1050, title: 'Periodic', sub: 'Repeats in equal time', color: C.green }
  ];
  cardData.forEach((cd) => {
    el('rect', { x: cd.x, y: 170, width: 440, height: 500, rx: 20, fill: '#0C1A2E', stroke: cd.color, 'stroke-opacity': 0.55, 'stroke-width': 2.5 }, types);
    text(types, cd.x + 220, 228, cd.title, { class: 'hand', 'font-size': 38, fill: cd.color, 'text-anchor': 'middle' });
    text(types, cd.x + 220, 265, cd.sub, { class: 'sans', 'font-size': 20, fill: '#AEBED4', 'text-anchor': 'middle' });
  });

  // 1. Straight-line falling mango
  el('path', { d: 'M240 320 Q330 295 420 320', stroke: C.green, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, types);
  el('line', { x1: 330, y1: 332, x2: 330, y2: 590, stroke: C.yellow, 'stroke-opacity': 0.45, 'stroke-width': 3, 'stroke-dasharray': '8 8' }, types);
  const mango = el('g', { transform: 'translate(330, 360)' }, types);
  el('ellipse', { cx: 0, cy: 0, rx: 18, ry: 24, fill: '#F2A33C', stroke: '#FFD46E', 'stroke-width': 2 }, mango);
  el('path', { d: 'M0 -24 Q10 -34 18 -26', stroke: C.green, 'stroke-width': 3.5, fill: 'none' }, mango);
  el('line', { x1: 210, y1: 605, x2: 450, y2: 605, stroke: '#5C7B63', 'stroke-width': 4, 'stroke-linecap': 'round' }, types);

  // 2. Circular ceiling fan blade
  const fanCx = 800, fanCy = 460;
  el('circle', { cx: fanCx, cy: fanCy, r: 118, fill: 'none', stroke: C.blue, 'stroke-opacity': 0.4, 'stroke-width': 3, 'stroke-dasharray': '8 8' }, types);
  const fanSpin = el('g', { transform: `translate(${fanCx}, ${fanCy})` }, types);
  [0, 120, 240].forEach((deg) => {
    const b = el('g', { transform: `rotate(${deg})` }, fanSpin);
    el('rect', { x: -12, y: -112, width: 24, height: 96, rx: 12, fill: '#7EB8F0', 'fill-opacity': 0.85 }, b);
  });
  el('circle', { cx: 0, cy: 0, r: 20, fill: '#E8EEF5', stroke: '#27457A', 'stroke-width': 4 }, fanSpin);
  el('circle', { cx: 0, cy: -112, r: 7, fill: C.yellow }, fanSpin);

  // 3. Periodic swing / pendulum
  const swPivX = 1270, swPivY = 330;
  el('line', { x1: 1170, y1: swPivY, x2: 1370, y2: swPivY, stroke: '#8AB4E8', 'stroke-width': 6, 'stroke-linecap': 'round' }, types);
  el('path', { d: 'M1170 535 Q1270 595 1370 535', fill: 'none', stroke: C.green, 'stroke-opacity': 0.45, 'stroke-width': 3, 'stroke-dasharray': '8 8' }, types);
  const miniPend = el('g', { transform: `translate(${swPivX}, ${swPivY})` }, types);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 225, stroke: C.chalk, 'stroke-width': 3.5 }, miniPend);
  el('circle', { cx: 0, cy: 225, r: 22, fill: 'url(#brassG)', stroke: C.chalk, 'stroke-width': 2 }, miniPend);

  /* ---------- Scene 4: Uniform vs Non-uniform Motion ---------- */
  const uni = scene('sc-uni', { bg: 'board' });
  text(uni, 130, 175, 'Uniform motion  (constant speed: 10 m every second)', { class: 'hand', 'font-size': 34, fill: C.green });
  el('rect', { x: 130, y: 200, width: 1340, height: 118, rx: 14, fill: 'url(#roadG)', stroke: '#3B567E', 'stroke-width': 2 }, uni);
  text(uni, 130, 445, 'Non-uniform motion  (speed changes in traffic)', { class: 'hand', 'font-size': 34, fill: C.orange });
  el('rect', { x: 130, y: 470, width: 1340, height: 118, rx: 14, fill: 'url(#roadG)', stroke: '#3B567E', 'stroke-width': 2 }, uni);

  // Equal 1s position dots on top lane, unequal on bottom lane
  for (let i = 0; i <= 5; i++) {
    const ux = 210 + i * 230;
    el('circle', { cx: ux, cy: 342, r: 6, fill: C.green }, uni);
    text(uni, ux, 375, `${i} s (${i * 10} m)`, { class: 'sans', 'font-size': 17, fill: '#B6C7DE', 'text-anchor': 'middle' });
  }
  const nonStops = [0, 6, 18, 22, 34, 50];
  nonStops.forEach((m, i) => {
    const nx = 210 + (m / 50) * 1150;
    el('circle', { cx: nx, cy: 612, r: 6, fill: C.orange }, uni);
    text(uni, nx, 645, `${i} s (${m} m)`, { class: 'sans', 'font-size': 17, fill: '#B6C7DE', 'text-anchor': 'middle' });
  });
  // Speed breaker on bottom lane
  el('path', { d: 'M620 588 Q650 562 680 588 Z', fill: C.yellow, 'fill-opacity': 0.8 }, uni);
  text(uni, 650, 682, 'speed breaker', { class: 'hand', 'font-size': 22, fill: C.yellow, 'text-anchor': 'middle' });

  function makeCar(parent, color) {
    const g = el('g', null, parent);
    el('rect', { x: -46, y: -22, width: 92, height: 32, rx: 8, fill: color }, g);
    el('path', { d: 'M-26 -22 L-14 -40 L18 -40 L30 -22 Z', fill: '#E8EEF5', 'fill-opacity': 0.9 }, g);
    el('circle', { cx: -24, cy: 12, r: 10, fill: '#0E1726', stroke: '#CBD8EA', 'stroke-width': 3 }, g);
    el('circle', { cx: 24, cy: 12, r: 10, fill: '#0E1726', stroke: '#CBD8EA', 'stroke-width': 3 }, g);
    return g;
  }
  const carUni = makeCar(uni, C.green);
  const carNon = makeCar(uni, C.orange);

  function tierForSpeed(v) {
    if (v <= 3) return { id: 'walk', label: 'Walking Kid' };
    if (v <= 10) return { id: 'bike', label: 'Bicycle' };
    if (v <= 20) return { id: 'bus', label: 'School Bus' };
    return { id: 'train', label: 'Express Train' };
  }

  function render() {
    // 1. Race track lab
    const r = S.race;
    const speed = r.dist / r.time;
    const kmh = speed * 3.6;
    const tier = tierForSpeed(speed);
    const targetPx = (r.dist / 600) * TRACK_W;
    targetBar.setAttribute('width', targetPx);
    finishG.setAttribute('transform', `translate(${TRACK_X0 + targetPx}, 0)`);
    finishLbl.textContent = r.dist + 'm';

    const curX = TRACK_X0 + clamp(r.progress, 0, 1) * targetPx;
    vehWrap.setAttribute('transform', `translate(${curX.toFixed(1)}, 415)`);

    vWalk.setAttribute('visibility', tier.id === 'walk' ? 'visible' : 'hidden');
    vBike.setAttribute('visibility', tier.id === 'bike' ? 'visible' : 'hidden');
    vBus.setAttribute('visibility', tier.id === 'bus' ? 'visible' : 'hidden');
    vTrain.setAttribute('visibility', tier.id === 'train' ? 'visible' : 'hidden');

    const ang = (r.elapsed / 30) * 360;
    swHand.setAttribute('transform', `rotate(${ang.toFixed(1)} ${swCx} ${swCy})`);
    swTimeTxt.textContent = r.elapsed.toFixed(1) + ' s';

    eqTxt.textContent = `v = ${r.dist} m \u00f7 ${r.time} s`;
    msTxt.textContent = `${speed.toFixed(1)} m/s`;
    kmhTxt.textContent = `= ${kmh.toFixed(1)} km/h`;
    tierTxt.textContent = `Speed tier: ${tier.label}`;

    Object.keys(tierCards).forEach((k) => {
      const on = k === tier.id;
      tierCards[k].setAttribute('stroke', on ? C.yellow : '#355178');
      tierCards[k].setAttribute('stroke-width', on ? '3.5' : '2');
      tierCards[k].setAttribute('fill', on ? '#193052' : '#11223A');
    });

    // 2. Three motion types
    const mt = S.types.t;
    const fallFrac = (mt * 0.55) % 1;
    mango.setAttribute('transform', `translate(330, ${(355 + fallFrac * fallFrac * 225).toFixed(1)})`);
    fanSpin.setAttribute('transform', `translate(${fanCx}, ${fanCy}) rotate(${(mt * 140) % 360})`);
    const pendAng = Math.sin(mt * 2.4) * 32;
    miniPend.setAttribute('transform', `translate(${swPivX}, ${swPivY}) rotate(${pendAng.toFixed(1)})`);

    // 3. Uniform vs Non-uniform cars
    const p = clamp(S.uni.p, 0, 1);
    const ux = 210 + p * 1150;
    // Piecewise non-uniform profile matching nonStops [0, 6, 18, 22, 34, 50]
    const seg = p * 5;
    const idx = Math.min(4, Math.floor(seg));
    const f = seg - idx;
    const nm = nonStops[idx] + (nonStops[idx + 1] - nonStops[idx]) * f;
    const nx = 210 + (nm / 50) * 1150;
    carUni.setAttribute('transform', `translate(${ux.toFixed(1)}, 262)`);
    carNon.setAttribute('transform', `translate(${nx.toFixed(1)}, 532)`);
  }

  render();
  window.Scenes = { S, render, refs: { board, track, types, uni } };
})();
