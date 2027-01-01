/* 13.2 Clocks Through History — SVG scenes and live render() */
(function () {
  const { el, text, scene, addDefs, C, clamp, lerp, lerpColor, starfield } = Kit;

  addDefs(`
    <linearGradient id="sandstone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E5C59A"/><stop offset="1" stop-color="#B98D5A"/>
    </linearGradient>
    <linearGradient id="sandstoneDark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#B68755"/><stop offset="1" stop-color="#7B552E"/>
    </linearGradient>
    <linearGradient id="sandGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F6D587"/><stop offset="1" stop-color="#D9A34A"/>
    </linearGradient>
    <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7AC4F4"/><stop offset="1" stop-color="#2E74B5"/>
    </linearGradient>
    <linearGradient id="bronzeGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F0C975"/><stop offset="0.55" stop-color="#B88332"/><stop offset="1" stop-color="#6B4817"/>
    </linearGradient>
  `);

  const S = {
    nature: { t: 0 },
    sun: { slot: 2, angle: 0, cloudy: 0 }, // slot: 0=8AM, 1=10AM, 2=12Noon, 3=2PM, 4=4PM, 5=CloudyNight
    ancient: { p: 0 },
    galileo: { t: 0 }
  };

  /* ---------- Scene 1: Chalkboard ---------- */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ---------- Scene 2: Nature's Repeating Cycles ---------- */
  const nature = scene('sc-nature', { bg: 'board' });
  starfield(nature, 65, 21, 700);
  const nCards = [
    { x: 110, title: '1 Day', sub: 'Sunrise to sunrise', color: C.yellow },
    { x: 580, title: '1 Month', sub: 'New Moon to new Moon', color: C.blue },
    { x: 1050, title: '1 Year', sub: 'Earth around the Sun', color: C.green }
  ];
  nCards.forEach((cd) => {
    el('rect', { x: cd.x, y: 170, width: 440, height: 500, rx: 20, fill: '#0C1A2E', stroke: cd.color, 'stroke-opacity': 0.55, 'stroke-width': 2.5 }, nature);
    text(nature, cd.x + 220, 228, cd.title, { class: 'hand', 'font-size': 42, fill: cd.color, 'text-anchor': 'middle' });
    text(nature, cd.x + 220, 266, cd.sub, { class: 'sans', 'font-size': 20, fill: '#B5C6DC', 'text-anchor': 'middle' });
  });

  // 1 Day: Sun arc over horizon
  el('path', { d: 'M170 535 A160 140 0 0 1 490 535', fill: 'none', stroke: C.yellow, 'stroke-opacity': 0.45, 'stroke-width': 3, 'stroke-dasharray': '7 7' }, nature);
  el('line', { x1: 150, y1: 535, x2: 510, y2: 535, stroke: '#5D8768', 'stroke-width': 5, 'stroke-linecap': 'round' }, nature);
  const daySun = el('circle', { cx: 330, cy: 395, r: 24, fill: 'url(#kSun)' }, nature);

  // 1 Month: Moon orbiting Earth
  el('circle', { cx: 800, cy: 465, r: 102, fill: 'none', stroke: C.blue, 'stroke-opacity': 0.4, 'stroke-width': 2.5, 'stroke-dasharray': '6 6' }, nature);
  el('circle', { cx: 800, cy: 465, r: 30, fill: '#3E84C9', stroke: '#93C5F2', 'stroke-width': 2 }, nature);
  const monthMoon = el('circle', { cx: 902, cy: 465, r: 14, fill: '#EDE8D5' }, nature);

  // 1 Year: Earth orbiting Sun
  el('ellipse', { cx: 1270, cy: 465, rx: 132, ry: 88, fill: 'none', stroke: C.green, 'stroke-opacity': 0.45, 'stroke-width': 2.5, 'stroke-dasharray': '6 6' }, nature);
  el('circle', { cx: 1270, cy: 465, r: 34, fill: 'url(#kSun)' }, nature);
  const yearEarth = el('circle', { cx: 1402, cy: 465, r: 15, fill: '#4AA678', stroke: '#A5E3C2', 'stroke-width': 2 }, nature);

  /* ---------- Scene 3: Interactive Sundial Lab (Jantar Mantar style) ---------- */
  const sundial = scene('sc-sundial', { bg: '#152A47' });
  const sdSky = el('rect', { x: 0, y: 0, width: 1600, height: 900, fill: '#4A8BC2' }, sundial);
  const sdStars = starfield(sundial, 90, 42, 460);
  sdStars.setAttribute('opacity', '0');

  // Sun arc dashed guide (kept below y = 175 on the left, peaking nicely on the right/center)
  el('path', { d: 'M210 470 Q800 105 1390 470', fill: 'none', stroke: '#FFF4D2', 'stroke-opacity': 0.3, 'stroke-width': 2.5, 'stroke-dasharray': '8 10' }, sundial);

  // Sun orb + glow
  const sdSunG = el('g', { transform: 'translate(800, 210)' }, sundial);
  el('circle', { cx: 0, cy: 0, r: 58, fill: '#FFD46E', 'fill-opacity': 0.25 }, sdSunG);
  el('circle', { cx: 0, cy: 0, r: 36, fill: 'url(#kSun)' }, sdSunG);

  // Night / monsoon clouds (visible when cloudy = 1)
  const sdClouds = el('g', { opacity: 0 }, sundial);
  [
    'M180 280 Q240 215 340 240 Q420 190 520 245 Q590 235 610 290 Q590 335 510 330 L210 330 Q155 320 180 280 Z',
    'M940 230 Q1020 165 1130 195 Q1230 155 1330 215 Q1415 215 1425 275 Q1400 320 1320 315 L970 315 Q915 295 940 230 Z',
    'M560 330 Q650 270 770 295 Q870 260 960 315 Q1020 325 1010 375 L590 375 Q535 365 560 330 Z'
  ].forEach((d) => el('path', { d, fill: '#2B3A52', stroke: '#4A5F7D', 'stroke-width': 2 }, sdClouds));

  // Distant sandstone courtyard horizon
  el('rect', { x: 0, y: 470, width: 1600, height: 430, fill: '#1D293B' }, sundial);
  el('rect', { x: 0, y: 470, width: 1600, height: 14, fill: '#C29768', 'fill-opacity': 0.55 }, sundial);

  // Carved stone sundial base (centered at x = 800, y = 595 — well above captions y = 770)
  el('ellipse', { cx: 800, cy: 615, rx: 430, ry: 112, fill: '#111824', 'fill-opacity': 0.45 }, sundial);
  el('ellipse', { cx: 800, cy: 598, rx: 410, ry: 104, fill: 'url(#sandstoneDark)', stroke: '#6E4C27', 'stroke-width': 3 }, sundial);
  el('ellipse', { cx: 800, cy: 584, rx: 385, ry: 92, fill: 'url(#sandstone)', stroke: '#F0D5AD', 'stroke-width': 2 }, sundial);

  // Engraved Roman hour marks along the top arc of the sundial
  const marks = [
    { lbl: 'VIII', deg: -62, x: 478, y: 552 },
    { lbl: 'X', deg: -32, x: 618, y: 518 },
    { lbl: 'XII', deg: 0, x: 800, y: 506 },
    { lbl: 'II', deg: 32, x: 982, y: 518 },
    { lbl: 'IV', deg: 62, x: 1122, y: 552 }
  ];
  marks.forEach((m) => {
    el('circle', { cx: m.x, cy: m.y + 12, r: 5, fill: '#6B4722' }, sundial);
    text(sundial, m.x, m.y, m.lbl, { class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#573616', 'text-anchor': 'middle' });
  });

  // Live shadow polygon cast by the gnomon
  const sdShadow = el('polygon', { points: '785,595 815,595 800,515', fill: '#1A1F2B', 'fill-opacity': 0.58 }, sundial);

  // Triangular carved sandstone gnomon standing upright at centre (800, 595)
  el('polygon', { points: '790,600 810,600 800,458', fill: 'url(#sandstoneDark)', stroke: '#5C3B19', 'stroke-width': 2 }, sundial);
  el('polygon', { points: '800,600 812,600 800,458', fill: '#E8CA9F', 'fill-opacity': 0.8 }, sundial);

  // Readout card in top-right (x = 1130..1550, y = 48..178) — clear of top-left chip!
  const sdCard = el('g', null, sundial);
  el('rect', { x: 1135, y: 48, width: 415, height: 126, rx: 16, fill: 'rgba(10, 21, 38, 0.86)', stroke: '#6E95C7', 'stroke-width': 2 }, sdCard);
  const sdTimeLbl = text(sdCard, 1162, 96, '12:00 Noon', { class: 'sans', 'font-size': 32, 'font-weight': 600, fill: C.yellow });
  const sdNoteLbl = text(sdCard, 1162, 136, 'Sun overhead \u2192 short shadow at XII', { class: 'sans', 'font-size': 20, fill: '#D5E1F0' });

  /* ---------- Scene 4: Sandglass & Water Clock ---------- */
  const ancient = scene('sc-ancient', { bg: 'board' });
  text(ancient, 450, 145, 'Sandglass (Hourglass)', { class: 'hand', 'font-size': 42, fill: C.yellow, 'text-anchor': 'middle' });
  text(ancient, 1150, 145, 'Water Clock (Clepsydra)', { class: 'hand', 'font-size': 42, fill: C.blue, 'text-anchor': 'middle' });

  // Sandglass frame (x = 450, y = 210..670)
  el('rect', { x: 315, y: 205, width: 270, height: 22, rx: 8, fill: '#B68755' }, ancient);
  el('rect', { x: 315, y: 650, width: 270, height: 22, rx: 8, fill: '#B68755' }, ancient);
  el('line', { x1: 342, y1: 227, x2: 342, y2: 650, stroke: '#9B6E3E', 'stroke-width': 8 }, ancient);
  el('line', { x1: 558, y1: 227, x2: 558, y2: 650, stroke: '#9B6E3E', 'stroke-width': 8 }, ancient);

  // Glass outline
  el('path', { d: 'M368 227 L532 227 Q532 365 458 438 Q532 510 532 650 L368 650 Q368 510 442 438 Q368 365 368 227 Z', fill: 'rgba(180, 215, 248, 0.10)', stroke: '#9CC4E8', 'stroke-width': 3 }, ancient);
  const sandTop = el('polygon', { points: '382,285 518,285 450,432', fill: 'url(#sandGrad)' }, ancient);
  const sandStream = el('line', { x1: 450, y1: 432, x2: 450, y2: 646, stroke: '#F2C96B', 'stroke-width': 4 }, ancient);
  const sandBot = el('polygon', { points: '374,648 526,648 450,590', fill: 'url(#sandGrad)' }, ancient);

  // Water clock (x = 1150, y = 210..670)
  // Upper terracotta jar
  el('path', { d: 'M1050 220 L1250 220 L1225 390 L1075 390 Z', fill: '#9E5A3C', stroke: '#D49272', 'stroke-width': 2.5 }, ancient);
  const waterTop = el('polygon', { points: '1058,255 1242,255 1222,386 1078,386', fill: 'url(#waterGrad)' }, ancient);
  // Spout + falling drop
  el('rect', { x: 1143, y: 390, width: 14, height: 18, fill: '#9E5A3C' }, ancient);
  const waterDrop = el('circle', { cx: 1150, cy: 445, r: 7, fill: '#7AC4F4' }, ancient);

  // Lower graduated glass vessel
  el('rect', { x: 1055, y: 475, width: 190, height: 195, rx: 10, fill: 'rgba(180, 215, 248, 0.08)', stroke: '#9CC4E8', 'stroke-width': 3 }, ancient);
  const waterBot = el('rect', { x: 1058, y: 650, width: 184, height: 17, fill: 'url(#waterGrad)' }, ancient);
  // Hour markings on lower vessel
  for (let i = 1; i <= 4; i++) {
    const my = 665 - i * 40;
    el('line', { x1: 1215, y1: my, x2: 1242, y2: my, stroke: C.chalk, 'stroke-width': 2.5 }, ancient);
    text(ancient, 1258, my + 6, `${i} hr`, { class: 'sans', 'font-size': 18, fill: '#CBD8EA' });
  }

  /* ---------- Scene 5: Galileo in Pisa Cathedral (1581) ---------- */
  const galileo = scene('sc-galileo', { bg: 'board' });
  // Cathedral arch backdrop
  el('path', { d: 'M140 720 L140 280 Q490 50 840 280 L840 720', fill: '#0A1526', stroke: '#3D5C85', 'stroke-width': 3 }, galileo);
  text(galileo, 490, 125, 'Pisa Cathedral, 1581', { class: 'hand', 'font-size': 38, fill: C.yellow, 'text-anchor': 'middle' });

  // Swinging bronze chandelier pivoted at (490, 175)
  const chanG = el('g', { transform: 'translate(490, 175)' }, galileo);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 345, stroke: '#D4A857', 'stroke-width': 4 }, chanG);
  el('ellipse', { cx: 0, cy: 355, rx: 78, ry: 20, fill: 'url(#bronzeGrad)', stroke: '#F6D77E', 'stroke-width': 2 }, chanG);
  [-56, -24, 24, 56].forEach((cx) => {
    el('rect', { x: cx - 5, y: 318, width: 10, height: 32, rx: 2, fill: '#F7F1DC' }, chanG);
    el('ellipse', { cx, cy: 310, rx: 5, ry: 10, fill: '#FFD46E' }, chanG);
  });

  // Right side: Wrist pulse & modern clock evolution cards (x = 920..1490)
  const pulseBox = el('g', null, galileo);
  el('rect', { x: 920, y: 175, width: 560, height: 185, rx: 18, fill: '#0C1A2E', stroke: C.pink, 'stroke-width': 2.5 }, pulseBox);
  text(pulseBox, 955, 224, 'Galileo\u2019s Wrist Pulse', { class: 'hand', 'font-size': 32, fill: C.pink });
  const pulseDot = el('circle', { cx: 1415, cy: 215, r: 16, fill: C.pink }, pulseBox);
  el('path', { d: 'M955 295 L1040 295 L1065 250 L1095 330 L1120 295 L1235 295 L1260 250 L1290 330 L1315 295 L1445 295', fill: 'none', stroke: C.pink, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, pulseBox);
  text(pulseBox, 955, 344, 'Every swing = exact same number of beats', { class: 'sans', 'font-size': 20, fill: '#CBD8EA' });

  const modernBox = el('g', { opacity: 0 }, galileo);
  el('rect', { x: 920, y: 400, width: 560, height: 275, rx: 18, fill: '#0C1A2E', stroke: C.blue, 'stroke-width': 2.5 }, modernBox);
  text(modernBox, 955, 452, 'From Pendulums to Atoms', { class: 'hand', 'font-size': 32, fill: C.blue });
  text(modernBox, 955, 505, '\u2022 Pendulum Clock: steady 1-second swing', { class: 'sans', 'font-size': 22, fill: C.chalk });
  text(modernBox, 955, 550, '\u2022 Quartz Watch: 32,768 beats / second', { class: 'sans', 'font-size': 22, fill: C.chalk });
  text(modernBox, 955, 595, '\u2022 Atomic Clock: microseconds & nanoseconds', { class: 'sans', 'font-size': 22, fill: C.chalk });
  text(modernBox, 955, 646, 'Basic SI unit of time = second (s)', { class: 'hand', 'font-size': 28, fill: C.yellow });

  const SLOTS = [
    { label: '8:00 AM', note: 'Morning Sun in east \u2192 long shadow at VIII', sunX: 300, sunY: 365, tipX: 478, tipY: 562, sky: '#6FA9D8' },
    { label: '10:00 AM', note: 'Sun climbing \u2192 shadow points to X', sunX: 540, sunY: 235, tipX: 618, tipY: 528, sky: '#4E94CF' },
    { label: '12:00 Noon', note: 'Sun overhead \u2192 shortest shadow at XII', sunX: 800, sunY: 185, tipX: 800, tipY: 516, sky: '#3E86C8' },
    { label: '2:00 PM', note: 'Afternoon Sun \u2192 shadow points to II', sunX: 1060, sunY: 235, tipX: 982, tipY: 528, sky: '#4E90C4' },
    { label: '4:00 PM', note: 'Late afternoon \u2192 long shadow at IV', sunX: 1300, sunY: 365, tipX: 1122, tipY: 562, sky: '#C27E58' },
    { label: 'Cloudy Night', note: 'No Sun \u2192 shadow completely vanishes', sunX: 800, sunY: 185, tipX: 800, tipY: 516, sky: '#101B2E' }
  ];

  function render() {
    // 1. Nature cycles
    const nt = S.nature.t;
    const sunA = Math.PI - ((nt * 0.45) % 1) * Math.PI;
    daySun.setAttribute('cx', (330 + Math.cos(sunA) * 160).toFixed(1));
    daySun.setAttribute('cy', (535 - Math.sin(sunA) * 140).toFixed(1));
    const moonA = nt * 1.1;
    monthMoon.setAttribute('cx', (800 + Math.cos(moonA) * 102).toFixed(1));
    monthMoon.setAttribute('cy', (465 + Math.sin(moonA) * 102).toFixed(1));
    const earthA = nt * 0.7;
    yearEarth.setAttribute('cx', (1270 + Math.cos(earthA) * 132).toFixed(1));
    yearEarth.setAttribute('cy', (465 + Math.sin(earthA) * 88).toFixed(1));

    // 2. Sundial lab
    const slotIdx = clamp(Math.round(S.sun.slot), 0, 5);
    const info = SLOTS[slotIdx];
    const isDark = S.sun.cloudy > 0.5;
    sdSky.setAttribute('fill', isDark ? '#101B2E' : info.sky);
    sdStars.setAttribute('opacity', S.sun.cloudy.toFixed(2));
    sdClouds.setAttribute('opacity', S.sun.cloudy.toFixed(2));
    sdSunG.setAttribute('opacity', (1 - S.sun.cloudy).toFixed(2));
    sdSunG.setAttribute('transform', `translate(${info.sunX}, ${info.sunY})`);
    sdShadow.setAttribute('opacity', (1 - S.sun.cloudy).toFixed(2));
    sdShadow.setAttribute('points', `790,598 810,598 ${info.tipX},${info.tipY}`);
    sdTimeLbl.textContent = info.label;
    sdNoteLbl.textContent = info.note;

    // 3. Sandglass & Water Clock
    const p = clamp(S.ancient.p, 0, 1);
    const topY = lerp(265, 425, p);
    const topHalf = lerp(74, 4, p);
    sandTop.setAttribute('points', `${(450 - topHalf).toFixed(1)},${topY.toFixed(1)} ${(450 + topHalf).toFixed(1)},${topY.toFixed(1)} 450,432`);
    sandStream.setAttribute('opacity', p < 0.96 ? '1' : '0');
    const botH = lerp(12, 132, p);
    sandBot.setAttribute('points', `374,648 526,648 450,${(648 - botH).toFixed(1)}`);

    const wTopY = lerp(242, 378, p);
    const wTopL = lerp(1055, 1076, p), wTopR = lerp(1245, 1224, p);
    waterTop.setAttribute('points', `${wTopL.toFixed(1)},${wTopY.toFixed(1)} ${wTopR.toFixed(1)},${wTopY.toFixed(1)} 1222,386 1078,386`);
    const dropFrac = (p * 12) % 1;
    waterDrop.setAttribute('cy', (412 + dropFrac * 180).toFixed(1));
    waterDrop.setAttribute('opacity', p < 0.96 ? '1' : '0');
    const wBotH = lerp(12, 172, p);
    waterBot.setAttribute('y', (668 - wBotH).toFixed(1));
    waterBot.setAttribute('height', wBotH.toFixed(1));

    // 4. Galileo chandelier + pulse
    const gt = S.galileo.t;
    const amp = lerp(24, 12, clamp(gt / 18, 0, 1));
    const ang = Math.sin(gt * 2.1) * amp;
    chanG.setAttribute('transform', `translate(490, 175) rotate(${ang.toFixed(2)})`);
    const beat = 1 + 0.35 * Math.pow(Math.max(0, Math.sin(gt * 4.2)), 4);
    pulseDot.setAttribute('r', (13 * beat).toFixed(1));
  }

  render();
  window.Scenes = { S, render, refs: { board, nature, sundial, ancient, galileo, modernBox } };
})();
