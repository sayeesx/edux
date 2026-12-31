/* 11.5 What Is Light Reaction? — drawings.
   Scenes:
     sc-board : chalkboard for hook, 4 jobs of photochemical phase, wrap-up
     sc-lhc   : NCERT Fig. 11.4 Light Harvesting Complex (antenna pigments -> Chl a -> Primary Acceptor)
     sc-ps    : PS II (P680, works 1st, discovered 2nd) vs PS I (P700, works 2nd, discovered 1st) */
(function () {
  const { el, text, scene, addDefs, C } = Kit;

  addDefs(`
    <radialGradient id="thylBg" cx="50%" cy="46%" r="72%">
      <stop offset="0" stop-color="#1D352D"/><stop offset=".65" stop-color="#12231E"/><stop offset="1" stop-color="#0B1613"/>
    </radialGradient>
    <radialGradient id="rcGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#FFF4B8" stop-opacity=".95"/>
      <stop offset=".45" stop-color="#7EE081" stop-opacity=".55"/>
      <stop offset="1" stop-color="#7EE081" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="accGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#FFF3C4" stop-opacity=".9"/>
      <stop offset=".55" stop-color="#F2C14E" stop-opacity=".35"/>
      <stop offset="1" stop-color="#F2C14E" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="protShell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#295243" stop-opacity=".88"/>
      <stop offset="1" stop-color="#1A362C" stop-opacity=".94"/>
    </linearGradient>
    <linearGradient id="bilayer" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#355B4B" stop-opacity=".38"/>
      <stop offset=".5" stop-color="#1A2E26" stop-opacity=".28"/>
      <stop offset="1" stop-color="#355B4B" stop-opacity=".38"/>
    </linearGradient>`);

  /* ================= 1. Chalkboard ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. LHC (NCERT Fig. 11.4) ================= */
  const lhc = scene('sc-lhc', { bg: 'url(#thylBg)' });

  // Subtle thylakoid membrane band across middle-lower stage so complex feels anchored in membrane
  const memBand = el('g', { opacity: .85 }, lhc);
  el('rect', { x: 80, y: 370, width: 1440, height: 310, rx: 24, fill: 'url(#bilayer)', stroke: 'rgba(147,208,140,.18)', 'stroke-width': 2 }, memBand);
  text(memBand, 1490, 662, 'thylakoid membrane', { class: 'hand', 'font-size': 24, fill: '#88B3A0', 'text-anchor': 'end' });

  // Protein matrix housing the photosystem (dish/funnel silhouette)
  const proteinShell = el('path', {
    d: 'M430 410 C420 340 580 325 800 325 C1020 325 1180 340 1170 410 C1155 585 1015 705 800 705 C585 705 445 585 430 410 Z',
    fill: 'url(#protShell)', stroke: '#6FA98F', 'stroke-width': 3
  }, lhc);
  text(lhc, 800, 738, 'Protein matrix + Antenna pigment molecules (LHC)', {
    class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#B7D7C8', 'text-anchor': 'middle'
  });

  // Primary Electron Acceptor box above Reaction Centre (NCERT Fig 11.4 layout)
  const acceptorG = el('g', null, lhc);
  const accHalo = el('circle', { cx: 800, cy: 205, r: 88, fill: 'url(#accGlow)', opacity: 0 }, acceptorG);
  el('rect', {
    x: 645, y: 162, width: 310, height: 86, rx: 20,
    fill: '#232F46', stroke: C.pink, 'stroke-width': 3.5
  }, acceptorG);
  text(acceptorG, 800, 200, 'Primary acceptor', {
    class: 'sans', 'font-size': 26, 'font-weight': 600, fill: '#F7E7E9', 'text-anchor': 'middle'
  });
  text(acceptorG, 800, 230, 'catches excited e\u207B', {
    class: 'hand', 'font-size': 21, fill: C.pink, 'text-anchor': 'middle'
  });

  // Vertical electron launch track from Reaction Centre (800,400) -> Primary Acceptor (800,248)
  el('line', {
    x1: 800, y1: 350, x2: 800, y2: 256,
    stroke: C.yellow, 'stroke-width': 3.5, 'stroke-dasharray': '7 7', opacity: .65
  }, lhc);
  el('path', { d: 'M789 270 L800 250 L811 270', fill: 'none', stroke: C.yellow, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, lhc);

  // Antenna pigments arranged in 3 funnel chains leading to Reaction Centre at (800, 405)
  // Chain 0 (left - Carotenoid outer -> Xanthophyll -> Chl b -> RC)
  // Chain 1 (bottom - Xanthophyll outer -> Chl b -> Chl b -> RC)
  // Chain 2 (right - Chl b outer -> Carotenoid -> Xanthophyll -> RC)
  // Plus decorative sibling antenna molecules filling out the LHC cluster
  const RC = { x: 800, y: 405 };
  const chains = [
    [ { x: 500, y: 455, r: 30, fill: '#F0A35E', label: 'Carotenoid' },
      { x: 595, y: 470, r: 26, fill: '#F2C14E', label: 'Xanthophyll' },
      { x: 695, y: 440, r: 26, fill: '#A8D878', label: 'Chl b' },
      RC ],
    [ { x: 800, y: 620, r: 30, fill: '#F2C14E', label: 'Xanthophyll' },
      { x: 755, y: 545, r: 26, fill: '#A8D878', label: 'Chl b' },
      { x: 830, y: 485, r: 25, fill: '#F0A35E', label: 'Carotenoid' },
      RC ],
    [ { x: 1100, y: 455, r: 30, fill: '#A8D878', label: 'Chl b' },
      { x: 1005, y: 475, r: 26, fill: '#F0A35E', label: 'Carotenoid' },
      { x: 905, y: 440, r: 26, fill: '#F2C14E', label: 'Xanthophyll' },
      RC ]
  ];
  const extras = [
    [535, 550, 23, '#A8D878'], [635, 575, 24, '#F0A35E'], [685, 520, 22, '#F2C14E'],
    [915, 525, 22, '#A8D878'], [965, 575, 24, '#F2C14E'], [1065, 550, 23, '#F0A35E'],
    [560, 385, 22, '#F2C14E'], [660, 375, 22, '#A8D878'], [940, 375, 22, '#A8D878'], [1040, 385, 22, '#F2C14E'],
    [715, 605, 21, '#A8D878'], [885, 605, 21, '#F0A35E']
  ];

  // Subtle resonance web lines inside LHC
  const webG = el('g', { stroke: 'rgba(242,239,228,.18)', 'stroke-width': 2 }, lhc);
  chains.forEach((ch) => {
    for (let i = 0; i < ch.length - 1; i++) {
      el('line', { x1: ch[i].x, y1: ch[i].y, x2: ch[i + 1].x, y2: ch[i + 1].y }, webG);
    }
  });

  const extraG = el('g', null, lhc);
  extras.forEach(([x, y, r, col]) => {
    el('circle', { cx: x, cy: y, r, fill: col, 'fill-opacity': .72, stroke: '#162C23', 'stroke-width': 2.5 }, extraG);
  });

  // Chain pigment circles + outer interactive tap targets
  const chainNodes = [[], [], []];
  const tapTargets = [];
  const tapHalos = [];
  chains.forEach((ch, ci) => {
    for (let i = 0; i < 3; i++) {
      const n = ch[i];
      const g = el('g', null, lhc);
      if (i === 0) {
        const halo = el('circle', {
          cx: n.x, cy: n.y, r: n.r + 13,
          fill: 'none', stroke: C.yellow, 'stroke-width': 3, 'stroke-dasharray': '6 6', opacity: 0
        }, g);
        tapHalos.push(halo);
      }
      const c = el('circle', {
        cx: n.x, cy: n.y, r: n.r,
        fill: n.fill, stroke: '#F2EFE4', 'stroke-width': i === 0 ? 3 : 2
      }, g);
      if (i === 0) {
        const lblY = ci === 1 ? n.y + 52 : n.y - 44;
        text(g, n.x, lblY, n.label, {
          class: 'hand', 'font-size': 23, fill: n.fill, 'text-anchor': 'middle'
        });
        const hit = el('circle', { cx: n.x, cy: n.y, r: n.r + 22, fill: 'transparent', class: 'tappable' }, lhc);
        tapTargets.push(hit);
      }
      chainNodes[ci].push(c);
    }
  });

  // Central Reaction Centre: single special Chlorophyll a molecule
  const rcG = el('g', null, lhc);
  const rcGlowEl = el('circle', { cx: RC.x, cy: RC.y, r: 84, fill: 'url(#rcGlow)', opacity: .35 }, rcG);
  el('circle', { cx: RC.x, cy: RC.y, r: 48, fill: '#2B8A4B', stroke: '#FFF2B2', 'stroke-width': 4.5 }, rcG);
  text(rcG, RC.x, RC.y - 4, 'Chl a', { class: 'sans', 'font-size': 26, 'font-weight': 600, fill: '#FFFDF5', 'text-anchor': 'middle' });
  text(rcG, RC.x, RC.y + 20, 'centre', { class: 'hand', 'font-size': 19, fill: '#DDF7D8', 'text-anchor': 'middle' });

  // Incoming photon wave rays (decorative/animated)
  const photonWave = el('g', { opacity: 0 }, lhc);
  el('path', {
    d: 'M330 230 Q355 215 370 245 T410 275 T450 305 L482 415',
    fill: 'none', stroke: C.yellow, 'stroke-width': 4, 'stroke-linecap': 'round'
  }, photonWave);
  el('path', { d: 'M468 407 L484 419 L487 399', fill: 'none', stroke: C.yellow, 'stroke-width': 4, 'stroke-linecap': 'round' }, photonWave);
  text(photonWave, 335, 205, 'Photon (light)', { class: 'hand', 'font-size': 26, fill: C.yellow, 'text-anchor': 'middle' });

  // Animated energy-hop spark + excited electron bead
  const spark = el('circle', { cx: 500, cy: 455, r: 15, fill: '#FFF5B8', stroke: C.yellow, 'stroke-width': 4, opacity: 0 }, lhc);
  const elec = el('g', { opacity: 0 }, lhc);
  el('circle', { cx: 0, cy: 0, r: 17, fill: C.yellow, stroke: '#FFF', 'stroke-width': 2.5 }, elec);
  text(elec, 0, 6, 'e\u207B', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#1A222E', 'text-anchor': 'middle' });

  // Legend pills on far right
  const legendG = el('g', { opacity: .92 }, lhc);
  [
    ['#2B8A4B', 'Chlorophyll a (Reaction centre)'],
    ['#A8D878', 'Chlorophyll b'],
    ['#F2C14E', 'Xanthophylls'],
    ['#F0A35E', 'Carotenoids']
  ].forEach(([col, str], idx) => {
    const y = 215 + idx * 38;
    el('circle', { cx: 1210, cy: y - 7, r: 10, fill: col, stroke: '#F2EFE4', 'stroke-width': 1.5 }, legendG);
    text(legendG, 1232, y, str, { class: 'sans', 'font-size': 20, fill: '#DCE7E1' });
  });

  /* ================= 3. Two Photosystems: PS II vs PS I ================= */
  const ps = scene('sc-ps', { bg: 'url(#thylBg)' });

  function buildPSCard(parent, cx, cy, opts) {
    const g = el('g', { opacity: 0 }, parent);
    el('rect', {
      x: cx - 280, y: cy - 235, width: 560, height: 430, rx: 28,
      fill: 'rgba(24,48,39,.9)', stroke: opts.color, 'stroke-width': 3.5
    }, g);
    // Discovery vs Working badges
    el('rect', { x: cx - 245, y: cy - 205, width: 230, height: 44, rx: 12, fill: 'rgba(255,255,255,.08)' }, g);
    text(g, cx - 130, cy - 176, opts.workBadge, { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });
    el('rect', { x: cx + 15, y: cy - 205, width: 230, height: 44, rx: 12, fill: 'rgba(255,255,255,.08)' }, g);
    text(g, cx + 130, cy - 176, opts.discBadge, { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });

    // Title
    text(g, cx, cy - 115, opts.title, { class: 'sans', 'font-size': 42, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });

    // Mini antenna ring around reaction centre
    const ringCols = ['#A8D878', '#F2C14E', '#F0A35E', '#A8D878', '#F2C14E', '#F0A35E', '#A8D878', '#F2C14E'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      el('circle', {
        cx: cx + Math.cos(a) * 95, cy: cy + 25 + Math.sin(a) * 72, r: 18,
        fill: ringCols[i], 'fill-opacity': .82, stroke: '#162C23', 'stroke-width': 2
      }, g);
    }
    el('circle', { cx, cy: cy + 25, r: 52, fill: opts.rcFill, stroke: '#FFF4B8', 'stroke-width': 4 }, g);
    text(g, cx, cy + 22, opts.peakName, { class: 'sans', 'font-size': 30, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });
    text(g, cx, cy + 46, 'Chl a', { class: 'hand', 'font-size': 20, fill: '#E8F7E4', 'text-anchor': 'middle' });

    // Wavelength caption
    text(g, cx, cy + 152, opts.waveLabel, { class: 'hand', 'font-size': 30, fill: opts.color, 'text-anchor': 'middle' });
    return g;
  }

  const ps2Card = buildPSCard(ps, 465, 415, {
    title: 'Photosystem II (PS II)',
    workBadge: 'Works 1st in flow',
    discBadge: 'Discovered 2nd',
    peakName: 'P680',
    rcFill: '#C84B4B',
    color: C.pink,
    waveLabel: 'Peak absorption: 680 nm (red light)'
  });

  const ps1Card = buildPSCard(ps, 1135, 415, {
    title: 'Photosystem I (PS I)',
    workBadge: 'Works 2nd in flow',
    discBadge: 'Discovered 1st',
    peakName: 'P700',
    rcFill: '#9B3548',
    color: C.orange,
    waveLabel: 'Peak absorption: 700 nm (far-red light)'
  });

  // Wavelength scale bar at bottom (y = 695..735, safely above caption box y=770)
  const specBar = el('g', { opacity: 0 }, ps);
  el('line', { x1: 280, y1: 700, x2: 1320, y2: 700, stroke: '#8AA89B', 'stroke-width': 3 }, specBar);
  [[360, '660 nm', '#DCE7E1'], [650, '680 nm (P680)', C.pink], [970, '700 nm (P700)', C.orange], [1250, '720 nm', '#DCE7E1']].forEach(([x, lbl, col]) => {
    el('line', { x1: x, y1: 688, x2: x, y2: 712, stroke: col, 'stroke-width': 3.5 }, specBar);
    text(specBar, x, 738, lbl, { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: col, 'text-anchor': 'middle' });
  });

  /* ================= State & Render ================= */
  const S = {
    lhc: {
      rcCharge: 0.35,
      accCharge: 0,
      halos: 0,
      sparkAlpha: 0,
      sparkChain: 0,
      sparkProg: 0, // 0..3 across the 3 hops in chains[sparkChain]
      elecAlpha: 0,
      elecProg: 0   // 0 (at RC 405) -> 1 (at Primary Acceptor 205)
    }
  };

  function render() {
    rcGlowEl.setAttribute('opacity', (0.3 + S.lhc.rcCharge * 0.7).toFixed(3));
    accHalo.setAttribute('opacity', S.lhc.accCharge.toFixed(3));
    tapHalos.forEach((h) => h.setAttribute('opacity', S.lhc.halos.toFixed(3)));

    // Spark interpolation along chosen antenna chain
    spark.setAttribute('opacity', S.lhc.sparkAlpha.toFixed(3));
    if (S.lhc.sparkAlpha > 0.01) {
      const ch = chains[S.lhc.sparkChain] || chains[0];
      const p = Math.max(0, Math.min(2.999, S.lhc.sparkProg));
      const idx = Math.floor(p), f = p - idx;
      const a = ch[idx], b = ch[idx + 1];
      spark.setAttribute('cx', (a.x + (b.x - a.x) * f).toFixed(1));
      spark.setAttribute('cy', (a.y + (b.y - a.y) * f).toFixed(1));
    }

    // Electron launch from RC (800,365) to Primary Acceptor (800,205)
    elec.setAttribute('opacity', S.lhc.elecAlpha.toFixed(3));
    if (S.lhc.elecAlpha > 0.01) {
      const ey = 365 + (205 - 365) * S.lhc.elecProg;
      elec.setAttribute('transform', `translate(800, ${ey.toFixed(1)})`);
    }
  }

  // Helper to run one photon-hop -> electron-launch animation on chain ci (0, 1, or 2)
  function fireChain(ci) {
    S.lhc.sparkChain = ci;
    const tl = gsap.timeline();
    tl.set(S.lhc, { sparkProg: 0, sparkAlpha: 1, elecProg: 0, elecAlpha: 0, accCharge: 0 })
      .to(S.lhc, { sparkProg: 3, duration: 0.75, ease: 'power1.inOut' })
      .to(S.lhc, { sparkAlpha: 0, rcCharge: 1, duration: 0.18 })
      .set(S.lhc, { elecAlpha: 1, elecProg: 0 })
      .to(S.lhc, { elecProg: 1, duration: 0.48, ease: 'power2.out' })
      .to(S.lhc, { accCharge: 1, duration: 0.2 }, '-=0.15')
      .to(S.lhc, { rcCharge: 0.45, elecAlpha: 0.85, duration: 0.35 });
    return tl;
  }

  window.Scenes = {
    S, render, fireChain,
    refs: {
      board, lhc, ps, photonWave, tapTargets, tapHalos,
      ps2Card, ps1Card, specBar, legendG
    }
  };
})();
