/* 13.4 Inside a Clock & Speedometer — custom SVG scenes & render loop. */
(function () {
  const { el, text, scene, addDefs, clamp, lerp } = Kit;

  addDefs(`
    <linearGradient id="cPaper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F7F3E7"/><stop offset="1" stop-color="#EAE3D0"/>
    </linearGradient>
    <linearGradient id="cBrass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F2CE6E"/><stop offset="0.55" stop-color="#D49B38"/><stop offset="1" stop-color="#9A6B1C"/>
    </linearGradient>
    <linearGradient id="cBezel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1E314C"/><stop offset="1" stop-color="#0E1A2C"/>
    </linearGradient>
    <linearGradient id="cRoadSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8BBCE0"/><stop offset="1" stop-color="#DDEAF2"/>
    </linearGradient>
    <linearGradient id="cCarBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E66345"/><stop offset="1" stop-color="#B83B22"/>
    </linearGradient>
    <clipPath id="clipRoad"><rect x="100" y="200" width="1400" height="140" rx="14"/></clipPath>
  `);

  const S = {
    clock: { pendDeg: -16, wheelDeg: 0, ticks: 0 },
    dash: { speed: 0, targetSpeed: 0, odo: 142.0, roadX: 0, wheelAngle: 0, hiSpeed: 0, hiOdo: 0, bounce: 0 }
  };

  const refs = {};

  /* ==================== 1. Board scene ==================== */
  refs.board = scene('sc-board', { bg: 'board', visible: true });

  /* ==================== 2. Clockwork Escapement Cutaway ==================== */
  const scClock = scene('sc-clock', { bg: 'board', visible: false });
  refs.clock = scClock;

  // Warm-paper Prussian technical cutaway plate on left/center (x=110..990, y=105..725)
  const plate = el('g', null, scClock);
  el('rect', { x: 110, y: 105, width: 880, height: 620, rx: 18, fill: 'url(#cPaper)', stroke: '#C9BFA6', 'stroke-width': 3 }, plate);
  el('rect', { x: 126, y: 121, width: 848, height: 588, rx: 12, fill: 'none', stroke: '#1E3A5F', 'stroke-opacity': 0.25, 'stroke-width': 1.5, 'stroke-dasharray': '6 6' }, plate);
  text(plate, 150, 156, 'MECHANICAL ESCAPEMENT · CUTAWAY VIEW', { class: 'sans', 'font-size': 17, 'font-weight': 600, fill: '#1E3A5F', 'letter-spacing': 1.5 });

  // Subtle blueprint crosshairs at escape wheel center (550, 445)
  el('line', { x1: 350, y1: 445, x2: 750, y2: 445, stroke: '#1E3A5F', 'stroke-opacity': 0.14, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, plate);
  el('line', { x1: 550, y1: 180, x2: 550, y2: 690, stroke: '#1E3A5F', 'stroke-opacity': 0.14, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, plate);

  // Swing arc guide for pendulum bob
  el('path', { d: 'M 405 640 A 395 395 0 0 0 695 640', fill: 'none', stroke: '#1E3A5F', 'stroke-opacity': 0.25, 'stroke-width': 2, 'stroke-dasharray': '6 6' }, plate);

  // 12-tooth brass escape wheel centered at (550, 445)
  const wheelG = el('g', { transform: 'translate(550,445)' }, plate);
  const wheelRot = el('g', null, wheelG);
  refs.escapeWheel = wheelRot;

  // Build 12 raked saw-like escapement teeth
  const nTeeth = 12, rOuter = 132, rInner = 98;
  let toothD = '';
  for (let i = 0; i < nTeeth; i++) {
    const a0 = (i / nTeeth) * Math.PI * 2;
    const aTip = a0 + 0.14;
    const aBack = a0 + 0.26;
    const aNext = ((i + 1) / nTeeth) * Math.PI * 2;
    const x0 = Math.cos(a0) * rInner, y0 = Math.sin(a0) * rInner;
    const x1 = Math.cos(aTip) * rOuter, y1 = Math.sin(aTip) * rOuter;
    const x2 = Math.cos(aBack) * rInner, y2 = Math.sin(aBack) * rInner;
    const x3 = Math.cos(aNext) * rInner, y3 = Math.sin(aNext) * rInner;
    toothD += (i === 0 ? `M${x0.toFixed(1)} ${y0.toFixed(1)}` : '') +
      `L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${rInner} ${rInner} 0 0 1 ${x3.toFixed(1)} ${y3.toFixed(1)}`;
  }
  toothD += 'Z';
  el('path', { d: toothD, fill: 'url(#cBrass)', stroke: '#1E3A5F', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, wheelRot);
  el('circle', { cx: 0, cy: 0, r: 78, fill: '#F4EFE1', stroke: '#1E3A5F', 'stroke-width': 2.5 }, wheelRot);
  // 4 brass spokes
  for (let i = 0; i < 4; i++) {
    const ang = i * 90;
    el('rect', { x: -7, y: -78, width: 14, height: 156, fill: 'url(#cBrass)', stroke: '#1E3A5F', 'stroke-width': 2, transform: `rotate(${ang})` }, wheelRot);
  }
  el('circle', { cx: 0, cy: 0, r: 22, fill: 'url(#cBrass)', stroke: '#1E3A5F', 'stroke-width': 2.5 }, wheelRot);
  el('circle', { cx: 0, cy: 0, r: 7, fill: '#1E3A5F' }, wheelRot);
  // Red index marker on tooth 0 so rotation is unmistakably visible
  el('circle', { cx: 88, cy: 0, r: 5.5, fill: '#D94E34' }, wheelRot);

  // Pendulum + Anchor Pallet assembly pivoted at (550, 250)
  const pendPivot = el('g', { transform: 'translate(550,250)' }, plate);
  const pendRot = el('g', null, pendPivot);
  refs.pendulum = pendRot;

  // Pendulum rod going down behind/over wheel to bob at y = +385 (absolute y = 635)
  el('line', { x1: 0, y1: 0, x2: 0, y2: 375, stroke: '#1E3A5F', 'stroke-width': 6, 'stroke-linecap': 'round' }, pendRot);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 375, stroke: '#D49B38', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, pendRot);
  // Pendulum brass bob
  el('circle', { cx: 0, cy: 385, r: 34, fill: 'url(#cBrass)', stroke: '#1E3A5F', 'stroke-width': 3 }, pendRot);
  el('circle', { cx: -8, cy: 376, r: 8, fill: '#FFF6D8', 'fill-opacity': 0.55 }, pendRot);

  // Anchor pallet arms hugging the top of the escape wheel (relative to pivot 550,250; wheel center is at 0,+195)
  const anchorPath = 'M -10 -12 L 10 -12 L 18 16 Q 76 34 114 90 L 96 108 L 80 96 L 86 84 Q 56 46 0 38 Q -56 46 -86 84 L -80 96 L -96 108 L -114 90 Q -76 34 -18 16 Z';
  el('path', { d: anchorPath, fill: '#27457A', stroke: '#12243E', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, pendRot);
  // Vermilion jewel pallet tips
  el('polygon', { points: '-114,90 -96,108 -80,96 -92,80', fill: '#D94E34', stroke: '#12243E', 'stroke-width': 2 }, pendRot);
  el('polygon', { points: '114,90 96,108 80,96 92,80', fill: '#D94E34', stroke: '#12243E', 'stroke-width': 2 }, pendRot);
  // Pivot pin
  el('circle', { cx: 0, cy: 0, r: 12, fill: '#F7F3E7', stroke: '#12243E', 'stroke-width': 3 }, pendRot);
  el('circle', { cx: 0, cy: 0, r: 4.5, fill: '#D94E34' }, pendRot);

  // Tick counter badge inside cutaway top-right
  el('rect', { x: 752, y: 142, width: 204, height: 74, rx: 12, fill: '#142742', stroke: '#1E3A5F', 'stroke-width': 2 }, plate);
  text(plate, 854, 168, 'TEETH STEPPED', { class: 'sans', 'font-size': 13, 'font-weight': 600, fill: '#9CC4EE', 'text-anchor': 'middle', 'letter-spacing': 1 });
  refs.clockTicks = text(plate, 854, 202, '0 beats', { class: 'sans', 'font-size': 26, 'font-weight': 600, fill: '#F2C14E', 'text-anchor': 'middle' });

  // Clean inline callout labels inside plate
  text(plate, 235, 315, 'Anchor pallet', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#27457A', 'text-anchor': 'middle' });
  el('line', { x1: 310, y1: 310, x2: 430, y2: 332, stroke: '#27457A', 'stroke-width': 2, 'stroke-dasharray': '4 4' }, plate);
  text(plate, 235, 455, '12-tooth', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#9A6B1C', 'text-anchor': 'middle' });
  text(plate, 235, 480, 'escape wheel', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#9A6B1C', 'text-anchor': 'middle' });
  el('line', { x1: 308, y1: 462, x2: 412, y2: 455, stroke: '#9A6B1C', 'stroke-width': 2, 'stroke-dasharray': '4 4' }, plate);
  text(plate, 790, 642, 'Pendulum bob', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'middle' });

  /* ==================== 3. Car Dashboard & Live Road Trip Lab ==================== */
  const scDash = scene('sc-dash', { bg: 'board', visible: false });
  refs.dash = scDash;

  // --- Scenic Road Strip (y = 200..340, safely below top-left chip gate!) ---
  const roadWrap = el('g', { 'clip-path': 'url(#clipRoad)' }, scDash);
  el('rect', { x: 100, y: 200, width: 1400, height: 140, fill: 'url(#cRoadSky)' }, roadWrap);
  // Distant hills (parallax layer)
  const hillsG = el('g', null, roadWrap);
  refs.hills = hillsG;
  for (let i = -1; i < 6; i++) {
    const ox = i * 420;
    el('path', { d: `M${ox} 290 Q${ox + 120} 230 ${ox + 240} 290 Q${ox + 330} 245 ${ox + 420} 290 L${ox + 420} 340 L${ox} 340 Z`, fill: '#88B49A', 'fill-opacity': 0.55 }, hillsG);
  }
  // Trees & kilometre posts layer
  const sceneryG = el('g', null, roadWrap);
  refs.scenery = sceneryG;
  for (let i = 0; i < 12; i++) {
    const tx = i * 200 + 60;
    // Tree
    el('rect', { x: tx - 4, y: 262, width: 8, height: 24, fill: '#6B4C35' }, sceneryG);
    el('circle', { cx: tx, cy: 254, r: 17, fill: '#3B7A50' }, sceneryG);
    el('circle', { cx: tx + 10, cy: 260, r: 12, fill: '#4E9464' }, sceneryG);
    // Milestone post
    const mx = tx + 100;
    el('rect', { x: mx - 9, y: 268, width: 18, height: 18, rx: 4, fill: '#F7F3E7', stroke: '#1E2430', 'stroke-width': 1.5 }, sceneryG);
    el('rect', { x: mx - 9, y: 268, width: 18, height: 6, rx: 2, fill: '#F2C14E' }, sceneryG);
  }
  // Road surface
  el('rect', { x: 100, y: 286, width: 1400, height: 54, fill: '#2B3544' }, roadWrap);
  el('line', { x1: 100, y1: 286, x2: 1500, y2: 286, stroke: '#D7D2C5', 'stroke-width': 2.5 }, roadWrap);
  // Dashed road centre line
  const dashesG = el('g', null, roadWrap);
  refs.dashes = dashesG;
  for (let i = 0; i < 24; i++) {
    el('rect', { x: i * 90, y: 311, width: 46, height: 5, rx: 2, fill: '#F2EFE4', 'fill-opacity': 0.8 }, dashesG);
  }

  // Car sprite on the road
  const carG = el('g', { transform: 'translate(380,264)' }, roadWrap);
  refs.car = carG;
  // Shadow
  el('ellipse', { cx: 64, cy: 48, rx: 66, ry: 8, fill: '#111824', 'fill-opacity': 0.45 }, carG);
  // Body
  el('path', { d: 'M 8 34 L 14 14 Q 20 6 34 6 L 78 6 Q 94 6 106 18 L 122 22 Q 130 24 130 34 L 130 42 L 4 42 L 4 36 Z', fill: 'url(#cCarBody)', stroke: '#1B2230', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, carG);
  // Windows
  el('path', { d: 'M 24 12 L 56 12 L 56 24 L 18 24 Z', fill: '#CFE6F7', stroke: '#1B2230', 'stroke-width': 1.8 }, carG);
  el('path', { d: 'M 62 12 L 82 12 Q 92 12 100 24 L 62 24 Z', fill: '#CFE6F7', stroke: '#1B2230', 'stroke-width': 1.8 }, carG);
  // Headlight
  el('rect', { x: 124, y: 27, width: 6, height: 8, rx: 2, fill: '#FFE27A' }, carG);
  // Wheels
  const makeWheel = (cx) => {
    const wg = el('g', { transform: `translate(${cx},42)` }, carG);
    el('circle', { cx: 0, cy: 0, r: 14, fill: '#1A202B', stroke: '#0E121A', 'stroke-width': 2 }, wg);
    const sp = el('g', null, wg);
    el('circle', { cx: 0, cy: 0, r: 7.5, fill: '#D9DCE2' }, sp);
    el('line', { x1: -7, y1: 0, x2: 7, y2: 0, stroke: '#1A202B', 'stroke-width': 2 }, sp);
    el('line', { x1: 0, y1: -7, x2: 0, y2: 7, stroke: '#1A202B', 'stroke-width': 2 }, sp);
    return sp;
  };
  refs.wheelL = makeWheel(32);
  refs.wheelR = makeWheel(102);

  // Border around road strip
  el('rect', { x: 100, y: 200, width: 1400, height: 140, rx: 14, fill: 'none', stroke: '#3B5982', 'stroke-width': 2.5 }, scDash);

  // --- Top-right Live Readout Pill (x=1010..1500, y=56..165, safely clear of top-left chip!) ---
  const readoutCard = el('g', null, scDash);
  el('rect', { x: 1010, y: 56, width: 490, height: 112, rx: 16, fill: '#102038', stroke: '#35547E', 'stroke-width': 2 }, readoutCard);
  text(readoutCard, 1038, 92, 'SPEED', { class: 'sans', 'font-size': 15, 'font-weight': 600, fill: '#8AB4E8', 'letter-spacing': 1.2 });
  refs.topSpeed = text(readoutCard, 1038, 134, '0 km/h', { class: 'sans', 'font-size': 32, 'font-weight': 600, fill: '#F2C14E' });
  refs.topMs = text(readoutCard, 1038, 156, '0 m/s', { class: 'sans', 'font-size': 16, fill: '#9AB8DA' });
  el('line', { x1: 1255, y1: 72, x2: 1255, y2: 152, stroke: '#35547E', 'stroke-width': 1.5 }, readoutCard);
  text(readoutCard, 1280, 92, 'TRIP ADDED', { class: 'sans', 'font-size': 15, 'font-weight': 600, fill: '#8AB4E8', 'letter-spacing': 1.2 });
  refs.topTrip = text(readoutCard, 1280, 134, '+0.0 km', { class: 'sans', 'font-size': 32, 'font-weight': 600, fill: '#74C69D' });

  // --- Lower Dashboard Console (x=100..1500, y=358..730) ---
  el('rect', { x: 100, y: 358, width: 1400, height: 372, rx: 22, fill: 'url(#cBezel)', stroke: '#35547E', 'stroke-width': 3 }, scDash);

  // LEFT INSTRUMENT: Speedometer Dial (cx=450, cy=548, r=164)
  const spG = el('g', { transform: 'translate(450,548)' }, scDash);
  refs.hiSpeed = el('circle', { cx: 0, cy: 0, r: 174, fill: 'none', stroke: '#F2C14E', 'stroke-width': 5, opacity: 0 }, spG);
  el('circle', { cx: 0, cy: 0, r: 162, fill: 'url(#cPaper)', stroke: '#101C2E', 'stroke-width': 6 }, spG);
  el('circle', { cx: 0, cy: 0, r: 152, fill: 'none', stroke: '#1E3A5F', 'stroke-opacity': 0.22, 'stroke-width': 2 }, spG);

  // Ticks 0..120 km/h mapped to -135 deg .. +135 deg (0 deg = straight up)
  for (let v = 0; v <= 120; v += 5) {
    const deg = -135 + (v / 120) * 270;
    const rad = (deg - 90) * Math.PI / 180;
    const major = v % 20 === 0;
    const med = v % 10 === 0;
    const r1 = 146, r2 = major ? 124 : med ? 132 : 138;
    el('line', {
      x1: (Math.cos(rad) * r1).toFixed(1), y1: (Math.sin(rad) * r1).toFixed(1),
      x2: (Math.cos(rad) * r2).toFixed(1), y2: (Math.sin(rad) * r2).toFixed(1),
      stroke: v >= 90 ? '#C84028' : '#1E3A5F', 'stroke-width': major ? 3.5 : 1.8, 'stroke-linecap': 'round'
    }, spG);
    if (major) {
      const rt = 104;
      text(spG, (Math.cos(rad) * rt).toFixed(1), (Math.sin(rad) * rt + 7).toFixed(1), String(v), {
        class: 'sans', 'font-size': 21, 'font-weight': 600, fill: '#1E2430', 'text-anchor': 'middle'
      });
    }
  }
  text(spG, 0, -44, 'SPEEDOMETER', { class: 'sans', 'font-size': 14, 'font-weight': 600, fill: '#545C6B', 'text-anchor': 'middle', 'letter-spacing': 1.4 });
  text(spG, 0, 56, 'km/h', { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'middle' });
  refs.dialMs = text(spG, 0, 84, '0 m/s', { class: 'sans', 'font-size': 17, 'font-weight': 600, fill: '#545C6B', 'text-anchor': 'middle' });

  // Speedometer needle
  const needleG = el('g', null, spG);
  refs.needle = needleG;
  el('polygon', { points: '-6,24 6,24 2,-128 -2,-128', fill: '#D94E34', stroke: '#8F2916', 'stroke-width': 1.2 }, needleG);
  el('circle', { cx: 0, cy: 0, r: 16, fill: '#1E2430', stroke: '#D49B38', 'stroke-width': 3 }, spG);
  el('circle', { cx: 0, cy: 0, r: 5, fill: '#F2C14E' }, spG);

  // RIGHT INSTRUMENT: Mechanical 5+1 Digit Odometer Drum (x=760..1430, y=396..696)
  const odoG = el('g', null, scDash);
  refs.hiOdo = el('rect', { x: 750, y: 392, width: 690, height: 304, rx: 20, fill: 'none', stroke: '#74C69D', 'stroke-width': 5, opacity: 0 }, odoG);
  el('rect', { x: 760, y: 402, width: 670, height: 284, rx: 16, fill: 'url(#cPaper)', stroke: '#101C2E', 'stroke-width': 4 }, odoG);
  text(odoG, 1095, 444, 'ODOMETER · TOTAL DISTANCE', { class: 'sans', 'font-size': 17, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'middle', 'letter-spacing': 1.5 });

  // Drum housing
  el('rect', { x: 822, y: 470, width: 478, height: 112, rx: 12, fill: '#101824', stroke: '#2B3E59', 'stroke-width': 3 }, odoG);
  refs.odoDigits = [];
  for (let i = 0; i < 6; i++) {
    const dx = 836 + i * 76;
    const isTenth = i === 5;
    el('rect', { x: dx, y: 482, width: 64, height: 88, rx: 6, fill: isTenth ? '#F7F3E7' : '#1E2838', stroke: isTenth ? '#D94E34' : '#3A4A62', 'stroke-width': 2 }, odoG);
    // Horizontal drum sheen line
    el('line', { x1: dx + 4, y1: 526, x2: dx + 60, y2: 526, stroke: isTenth ? '#1E2430' : '#FFFFFF', 'stroke-opacity': 0.08, 'stroke-width': 1.5 }, odoG);
    const dt = text(odoG, dx + 32, 545, '0', {
      class: 'sans', 'font-size': 52, 'font-weight': 600,
      fill: isTenth ? '#C83E26' : '#F2EFE4', 'text-anchor': 'middle'
    });
    refs.odoDigits.push(dt);
  }
  // Decimal point between 5th and 6th drum
  el('circle', { cx: 1210, cy: 562, r: 4.5, fill: '#F2C14E' }, odoG);
  text(odoG, 1345, 542, 'km', { class: 'sans', 'font-size': 36, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'middle' });

  // Status badge under the odometer drum
  refs.odoBadgeBg = el('rect', { x: 860, y: 610, width: 470, height: 48, rx: 24, fill: '#E8E1CF', stroke: '#B8B09C', 'stroke-width': 1.5 }, odoG);
  refs.odoBadgeTxt = text(odoG, 1095, 642, 'PARKED · holding 142.0 km', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'middle' });

  /* ==================== 4. Worked NCERT Odometer Problem Scene ==================== */
  const scCalc = scene('sc-calc', { bg: 'board', visible: false });
  refs.calc = scCalc;

  const makeSnap = (x, title, timeStr, odoStr, accent) => {
    const g = el('g', null, scCalc);
    el('rect', { x, y: 120, width: 580, height: 190, rx: 18, fill: 'url(#cPaper)', stroke: accent, 'stroke-width': 4 }, g);
    text(g, x + 32, 162, title, { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#545C6B', 'letter-spacing': 1.2 });
    text(g, x + 548, 162, timeStr, { class: 'sans', 'font-size': 28, 'font-weight': 600, fill: accent, 'text-anchor': 'end' });
    // Mini odometer box
    el('rect', { x: x + 32, y: 192, width: 420, height: 82, rx: 10, fill: '#121B28' }, g);
    for (let i = 0; i < odoStr.length; i++) {
      el('rect', { x: x + 46 + i * 78, y: 204, width: 66, height: 58, rx: 6, fill: '#212D40' }, g);
      text(g, x + 79 + i * 78, 249, odoStr[i], { class: 'sans', 'font-size': 42, 'font-weight': 600, fill: '#F2EFE4', 'text-anchor': 'middle' });
    }
    text(g, x + 506, 248, 'km', { class: 'sans', 'font-size': 32, 'font-weight': 600, fill: '#1E3A5F', 'text-anchor': 'middle' });
    return g;
  };
  refs.snap1 = makeSnap(140, 'START READING', '8:30 AM', '57321', '#27457A');
  refs.snap2 = makeSnap(880, 'END READING', '8:50 AM', '57336', '#D94E34');
  // Arrow between snapshots
  refs.snapArrow = el('g', { opacity: 0 }, scCalc);
  el('line', { x1: 740, y1: 215, x2: 856, y2: 215, stroke: '#F2C14E', 'stroke-width': 4, 'stroke-linecap': 'round' }, refs.snapArrow);
  el('path', { d: 'M 842 203 L 860 215 L 842 227', fill: 'none', stroke: '#F2C14E', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, refs.snapArrow);
  text(refs.snapArrow, 800, 196, '20 min', { class: 'hand', 'font-size': 28, fill: '#F2C14E', 'text-anchor': 'middle' });

  /* ==================== Render function ==================== */
  function render() {
    // 1. Clockwork escapement
    refs.pendulum.setAttribute('transform', `rotate(${S.clock.pendDeg.toFixed(2)})`);
    refs.escapeWheel.setAttribute('transform', `rotate(${S.clock.wheelDeg.toFixed(2)})`);
    refs.clockTicks.textContent = `${Math.round(S.clock.ticks)} ${Math.round(S.clock.ticks) === 1 ? 'beat' : 'beats'}`;

    // 2. Dashboard & road
    const sp = clamp(S.dash.speed, 0, 120);
    const needleDeg = -135 + (sp / 120) * 270;
    refs.needle.setAttribute('transform', `rotate(${needleDeg.toFixed(2)})`);

    const ms = Math.round((sp / 3.6) * 10) / 10;
    const spInt = Math.round(sp);
    refs.dialMs.textContent = `${ms % 1 === 0 ? ms.toFixed(0) : ms.toFixed(1)} m/s`;
    refs.topSpeed.textContent = `${spInt} km/h`;
    refs.topMs.textContent = `${ms % 1 === 0 ? ms.toFixed(0) : ms.toFixed(1)} m/s`;

    // Odometer formatting (5 whole digits + 1 tenth)
    const odoVal = Math.max(0, S.dash.odo);
    const tenths = Math.floor(odoVal * 10 + 1e-6);
    const str6 = String(tenths).padStart(6, '0').slice(-6);
    for (let i = 0; i < 6; i++) refs.odoDigits[i].textContent = str6[i];

    const trip = Math.max(0, odoVal - 142.0);
    refs.topTrip.textContent = `+${trip.toFixed(1)} km`;

    if (sp > 1) {
      refs.odoBadgeBg.setAttribute('fill', '#DFF2E4');
      refs.odoBadgeBg.setAttribute('stroke', '#3B7A50');
      refs.odoBadgeTxt.setAttribute('fill', '#1D5631');
      refs.odoBadgeTxt.textContent = `ROLLING · counting distance (+${trip.toFixed(1)} km)`;
    } else if (trip > 0.05) {
      refs.odoBadgeBg.setAttribute('fill', '#FCEFD6');
      refs.odoBadgeBg.setAttribute('stroke', '#C98A28');
      refs.odoBadgeTxt.setAttribute('fill', '#7A4F0B');
      refs.odoBadgeTxt.textContent = `FROZEN · keeps ${odoVal.toFixed(1)} km without resetting`;
    } else {
      refs.odoBadgeBg.setAttribute('fill', '#E8E1CF');
      refs.odoBadgeBg.setAttribute('stroke', '#B8B09C');
      refs.odoBadgeTxt.setAttribute('fill', '#1E3A5F');
      refs.odoBadgeTxt.textContent = `PARKED · holding ${odoVal.toFixed(1)} km`;
    }

    // Road parallax & car wheels
    const rx = S.dash.roadX;
    refs.hills.setAttribute('transform', `translate(${-((rx * 0.25) % 420)},0)`);
    refs.scenery.setAttribute('transform', `translate(${-((rx * 0.7) % 200)},0)`);
    refs.dashes.setAttribute('transform', `translate(${-(rx % 90)},0)`);
    const bounceY = sp > 1 ? Math.sin(rx * 0.12) * 1.6 : 0;
    refs.car.setAttribute('transform', `translate(380,${(264 + bounceY).toFixed(2)})`);
    refs.wheelL.setAttribute('transform', `rotate(${S.dash.wheelAngle.toFixed(1)})`);
    refs.wheelR.setAttribute('transform', `rotate(${S.dash.wheelAngle.toFixed(1)})`);

    refs.hiSpeed.setAttribute('opacity', S.dash.hiSpeed);
    refs.hiOdo.setAttribute('opacity', S.dash.hiOdo);
  }

  render();
  window.Scenes = { S, render, refs };
})();
