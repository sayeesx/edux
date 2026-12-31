/* 11.6 Electron Transport & Chemiosmosis — drawings.
   Scenes:
     sc-board : chalkboard for hook & wrap-up
     sc-z     : NCERT Figs. 11.5 & 11.6 Z-Scheme (Redox axis, PS II -> ETS -> PS I -> NADPH, Water splitting, Cyclic overlay)
     sc-chem  : NCERT Fig. 11.7 Chemiosmotic Hypothesis (Thylakoid lumen vs Stroma, 3 H+ sources, CF0-CF1 ATP synthase lab) */
(function () {
  const { el, text, scene, addDefs, lerpColor, C } = Kit;

  addDefs(`
    <radialGradient id="zBg" cx="50%" cy="45%" r="74%">
      <stop offset="0" stop-color="#192D38"/><stop offset=".68" stop-color="#101E26"/><stop offset="1" stop-color="#091218"/>
    </radialGradient>
    <radialGradient id="chemBg" cx="50%" cy="45%" r="75%">
      <stop offset="0" stop-color="#1C342B"/><stop offset=".7" stop-color="#11221C"/><stop offset="1" stop-color="#091410"/>
    </radialGradient>
    <linearGradient id="memWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#629677"/><stop offset=".5" stop-color="#2D523E"/><stop offset="1" stop-color="#629677"/>
    </linearGradient>`);

  /* ================= 1. Chalkboard ================= */
  const board = scene('sc-board', { bg: 'board', visible: true });

  /* ================= 2. Z-Scheme & Cyclic Loop (NCERT Figs. 11.5 & 11.6) ================= */
  const zSc = scene('sc-z', { bg: 'url(#zBg)' });

  // Left Redox Potential vertical axis (x = 130, y = 155..675)
  const zAxis = el('g', null, zSc);
  el('line', { x1: 140, y1: 665, x2: 140, y2: 155, stroke: '#8AB0C4', 'stroke-width': 3.5 }, zAxis);
  el('path', { d: 'M129 172 L140 150 L151 172', fill: 'none', stroke: '#8AB0C4', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, zAxis);
  text(zAxis, 140, 132, 'High energy (uphill)', { class: 'hand', 'font-size': 22, fill: C.yellow, 'text-anchor': 'middle' });
  text(zAxis, 140, 700, 'Low energy', { class: 'hand', 'font-size': 22, fill: '#9AB8C8', 'text-anchor': 'middle' });
  text(zAxis, 88, 415, 'Redox Potential', {
    class: 'sans', 'font-size': 22, 'font-weight': 600, fill: '#B8D0DE',
    'text-anchor': 'middle', transform: 'rotate(-90 88 415)'
  });

  // Non-cyclic group (so we can dim PS II + Water + NADP reductase during cyclic comparison)
  const zNonOnly = el('g', null, zSc);
  const zShared = el('g', null, zSc);

  // Water splitting box (bottom left, feeding PS II)
  const waterBox = el('g', { opacity: 0 }, zNonOnly);
  el('rect', { x: 205, y: 625, width: 325, height: 92, rx: 18, fill: 'rgba(20,52,68,.9)', stroke: C.blue, 'stroke-width': 3 }, waterBox);
  text(waterBox, 367, 662, '2H\u2082O \u2192 4H\u207A + O\u2082\u2191 + 4e\u207B', {
    class: 'sans', 'font-size': 23, 'font-weight': 600, fill: '#E7F6FF', 'text-anchor': 'middle'
  });
  text(waterBox, 367, 694, 'Water splitting (inner lumen side)', {
    class: 'hand', 'font-size': 20, fill: C.blue, 'text-anchor': 'middle'
  });
  el('path', { d: 'M365 625 L365 588', stroke: C.blue, 'stroke-width': 4, 'stroke-dasharray': '5 5' }, waterBox);
  el('path', { d: 'M356 600 L365 585 L374 600', fill: 'none', stroke: C.blue, 'stroke-width': 3.5 }, waterBox);

  // PS II (P680) node at (365, 525)
  const ps2Node = el('g', null, zNonOnly);
  // 680 nm incoming red beam
  el('path', { d: 'M215 445 L302 500', stroke: C.pink, 'stroke-width': 4, 'stroke-linecap': 'round' }, ps2Node);
  el('path', { d: 'M287 503 L305 502 L297 487', fill: 'none', stroke: C.pink, 'stroke-width': 3.5 }, ps2Node);
  text(ps2Node, 225, 432, '680 nm light', { class: 'hand', 'font-size': 22, fill: C.pink, 'text-anchor': 'middle' });
  el('rect', { x: 290, y: 480, width: 150, height: 94, rx: 22, fill: '#2B593F', stroke: C.pink, 'stroke-width': 3.5 }, ps2Node);
  text(ps2Node, 365, 522, 'PS II', { class: 'sans', 'font-size': 28, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });
  text(ps2Node, 365, 554, 'LHC \u00B7 P680', { class: 'hand', 'font-size': 21, fill: '#F9D6D9', 'text-anchor': 'middle' });

  // Uphill 1: PS II -> Acceptor 1 (440, 220)
  const up1 = el('g', { opacity: 0 }, zNonOnly);
  el('line', { x1: 378, y1: 480, x2: 432, y2: 266, stroke: C.yellow, 'stroke-width': 5 }, up1);
  el('path', { d: 'M419 278 L434 260 L440 283', fill: 'none', stroke: C.yellow, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, up1);
  el('rect', { x: 355, y: 184, width: 185, height: 70, rx: 16, fill: '#2A344D', stroke: C.yellow, 'stroke-width': 3 }, up1);
  text(up1, 447, 227, 'e\u207B Acceptor', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: '#FFF7DF', 'text-anchor': 'middle' });

  // Downhill ETS: Acceptor 1 (540, 232) -> PS I (895, 470) + ATP synthesis badge
  const etsG = el('g', { opacity: 0 }, zShared);
  el('line', { x1: 535, y1: 242, x2: 882, y2: 455, stroke: C.orange, 'stroke-width': 5 }, etsG);
  el('path', { d: 'M864 456 L886 457 L875 438', fill: 'none', stroke: C.orange, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, etsG);
  el('rect', { x: 605, y: 312, width: 220, height: 68, rx: 16, fill: '#3A2D22', stroke: C.orange, 'stroke-width': 3 }, etsG);
  text(etsG, 715, 344, 'ETS (Cytochromes)', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: '#FFEAD6', 'text-anchor': 'middle' });
  text(etsG, 715, 368, 'downhill redox flow', { class: 'hand', 'font-size': 18, fill: C.orange, 'text-anchor': 'middle' });
  // Side ATP coupled reaction arc
  el('path', { d: 'M655 385 Q700 445 765 425', fill: 'none', stroke: C.yellow, 'stroke-width': 3.5 }, etsG);
  el('rect', { x: 625, y: 428, width: 175, height: 52, rx: 14, fill: '#433A16', stroke: C.yellow, 'stroke-width': 2.5 }, etsG);
  text(etsG, 712, 461, 'ADP + P\u1D62 \u2192 ATP', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });

  // PS I (P700) node at (965, 485)
  const ps1Node = el('g', { opacity: 0 }, zShared);
  el('path', { d: 'M860 595 L928 538', stroke: C.orange, 'stroke-width': 4, 'stroke-linecap': 'round' }, ps1Node);
  el('path', { d: 'M913 537 L931 536 L925 552', fill: 'none', stroke: C.orange, 'stroke-width': 3.5 }, ps1Node);
  text(ps1Node, 870, 622, '700 nm light', { class: 'hand', 'font-size': 22, fill: C.orange, 'text-anchor': 'middle' });
  el('rect', { x: 890, y: 440, width: 155, height: 94, rx: 22, fill: '#2B593F', stroke: C.orange, 'stroke-width': 3.5 }, ps1Node);
  text(ps1Node, 967, 482, 'PS I', { class: 'sans', 'font-size': 28, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });
  text(ps1Node, 967, 514, 'LHC \u00B7 P700', { class: 'hand', 'font-size': 21, fill: '#FFE5CC', 'text-anchor': 'middle' });

  // Uphill 2: PS I -> Acceptor 2 (1045, 185)
  const up2 = el('g', { opacity: 0 }, zShared);
  el('line', { x1: 982, y1: 440, x2: 1035, y2: 230, stroke: C.yellow, 'stroke-width': 5 }, up2);
  el('path', { d: 'M1022 242 L1037 224 L1043 247', fill: 'none', stroke: C.yellow, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, up2);
  el('rect', { x: 955, y: 148, width: 185, height: 70, rx: 16, fill: '#2A344D', stroke: C.yellow, 'stroke-width': 3 }, up2);
  text(up2, 1047, 191, 'e\u207B Acceptor', { class: 'sans', 'font-size': 24, 'font-weight': 600, fill: '#FFF7DF', 'text-anchor': 'middle' });

  // Downhill 2: Acceptor 2 -> NADP Reductase -> NADPH (Non-cyclic only)
  const nadpG = el('g', { opacity: 0 }, zNonOnly);
  el('line', { x1: 1140, y1: 196, x2: 1295, y2: 315, stroke: C.green, 'stroke-width': 5 }, nadpG);
  el('path', { d: 'M1277 315 L1299 318 L1290 298', fill: 'none', stroke: C.green, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, nadpG);
  text(nadpG, 1265, 235, 'NADP reductase', { class: 'hand', 'font-size': 23, fill: C.green });
  el('rect', { x: 1220, y: 326, width: 295, height: 86, rx: 18, fill: '#1E3F31', stroke: C.green, 'stroke-width': 3.5 }, nadpG);
  text(nadpG, 1367, 364, 'NADP\u207A + H\u207A \u2192 NADPH', {
    class: 'sans', 'font-size': 24, 'font-weight': 600, fill: '#EAFFEA', 'text-anchor': 'middle'
  });
  text(nadpG, 1367, 394, 'reducing power made', {
    class: 'hand', 'font-size': 20, fill: C.green, 'text-anchor': 'middle'
  });

  // Cyclic Return Overlay (NCERT Fig. 11.6): curves from PS I Acceptor (955, 175) back into ETS (715, 312)
  const cycLoop = el('g', { opacity: 0 }, zSc);
  el('path', {
    d: 'M955 178 C815 140 730 205 715 308',
    fill: 'none', stroke: C.yellow, 'stroke-width': 5.5, 'stroke-dasharray': '11 8'
  }, cycLoop);
  el('path', { d: 'M705 292 L715 310 L727 294', fill: 'none', stroke: C.yellow, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, cycLoop);
  el('rect', { x: 540, y: 95, width: 410, height: 58, rx: 14, fill: '#3A3114', stroke: C.yellow, 'stroke-width': 2.5 }, cycLoop);
  text(cycLoop, 745, 132, 'Cyclic loop (Stroma lamellae, >680 nm): ATP only', {
    class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle'
  });

  // Travelling electron bead on Z-scheme
  const zElec = el('g', { opacity: 0 }, zSc);
  el('circle', { cx: 0, cy: 0, r: 16, fill: C.yellow, stroke: '#FFF', 'stroke-width': 2.5 }, zElec);
  text(zElec, 0, 6, 'e\u207B', { class: 'sans', 'font-size': 17, 'font-weight': 600, fill: '#18202B', 'text-anchor': 'middle' });

  const zPts = [
    [365, 525], [447, 219], [715, 345], [967, 485], [1047, 185], [1340, 355]
  ];

  /* ================= 3. Chemiosmotic Hypothesis (NCERT Fig. 11.7) ================= */
  const chem = scene('sc-chem', { bg: 'url(#chemBg)' });

  // Region header: STROMA (outside top & right)
  text(chem, 1345, 120, 'STROMA  (low H\u207A, higher pH)', {
    class: 'sans', 'font-size': 25, 'font-weight': 600, fill: '#BFE0CE', 'text-anchor': 'middle'
  });

  // Thylakoid closed membrane sac (x = 150..1240, y = 265..655)
  const lumenFill = el('rect', {
    x: 185, y: 315, width: 1020, height: 295, rx: 95,
    fill: '#18362D'
  }, chem);
  // Outer and inner walls of thylakoid lipid bilayer
  el('rect', {
    x: 160, y: 270, width: 1070, height: 385, rx: 125,
    fill: 'none', stroke: 'url(#memWall)', 'stroke-width': 44
  }, chem);
  el('rect', {
    x: 160, y: 270, width: 1070, height: 385, rx: 125,
    fill: 'none', stroke: '#8CC4A3', 'stroke-width': 2.5, opacity: .6
  }, chem);
  el('rect', {
    x: 182, y: 292, width: 1026, height: 341, rx: 103,
    fill: 'none', stroke: '#8CC4A3', 'stroke-width': 2.5, opacity: .6
  }, chem);
  text(chem, 350, 646, 'Thylakoid membrane', { class: 'hand', 'font-size': 22, fill: '#CFE8D8' });

  // Lumen label & live pH / H+ meter inside lumen bottom-left
  text(chem, 480, 465, 'THYLAKOID LUMEN', {
    class: 'sans', 'font-size': 28, 'font-weight': 600, fill: 'rgba(255,255,255,.22)', 'text-anchor': 'middle'
  });
  const phBox = el('g', null, chem);
  el('rect', { x: 245, y: 530, width: 290, height: 52, rx: 12, fill: 'rgba(10,20,16,.65)', stroke: 'rgba(242,193,78,.4)', 'stroke-width': 2 }, phBox);
  const phReadout = text(phBox, 390, 564, 'Lumen pH: 7.2  (low H\u207A)', {
    class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle'
  });

  // Top-membrane proteins:
  // 1) PS II + Water splitting on INNER LUMEN face (x = 340, y = 270)
  const mPs2 = el('g', { class: 'tappable' }, chem);
  el('rect', { x: 290, y: 238, width: 105, height: 84, rx: 22, fill: '#2B6E48', stroke: C.pink, 'stroke-width': 3 }, mPs2);
  text(mPs2, 342, 287, 'PS II', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });
  // Water-splitting dome attached to inner lumen face
  const r1G = el('g', { opacity: 0 }, chem);
  el('rect', { x: 245, y: 325, width: 215, height: 64, rx: 14, fill: '#183C4E', stroke: C.blue, 'stroke-width': 2.5 }, r1G);
  text(r1G, 352, 353, '\u2460 H\u2082O \u2192 \u00BDO\u2082 + 2H\u207A', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: '#E5F6FF', 'text-anchor': 'middle' });
  text(r1G, 352, 377, 'splits on lumen side', { class: 'hand', 'font-size': 18, fill: C.blue, 'text-anchor': 'middle' });

  // 2) PQ (H-carrier) + Cytochrome b6f (x = 635, y = 270) moving H+ from Stroma -> Lumen
  const mCyt = el('g', null, chem);
  el('rect', { x: 555, y: 244, width: 72, height: 72, rx: 18, fill: '#6E4C26', stroke: C.orange, 'stroke-width': 2.5 }, mCyt);
  text(mCyt, 591, 286, 'PQ', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });
  el('rect', { x: 640, y: 236, width: 112, height: 88, rx: 22, fill: '#573B26', stroke: C.orange, 'stroke-width': 3 }, mCyt);
  text(mCyt, 696, 278, 'Cyt b\u2086f', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });
  const r2G = el('g', { opacity: 0 }, chem);
  el('path', { d: 'M592 185 L592 365', stroke: C.yellow, 'stroke-width': 4, 'stroke-dasharray': '6 5' }, r2G);
  el('path', { d: 'M582 350 L592 368 L602 350', fill: 'none', stroke: C.yellow, 'stroke-width': 3.5 }, r2G);
  text(r2G, 592, 172, '\u2461 H\u207A pumped from stroma', { class: 'sans', 'font-size': 19, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });
  text(r2G, 592, 395, 'H\u207A released into lumen', { class: 'hand', 'font-size': 20, fill: C.yellow, 'text-anchor': 'middle' });

  // 3) PS I + NADP Reductase on OUTER STROMA face (x = 930, y = 270)
  const mPs1 = el('g', null, chem);
  el('rect', { x: 875, y: 238, width: 105, height: 84, rx: 22, fill: '#2B6E48', stroke: C.green, 'stroke-width': 3 }, mPs1);
  text(mPs1, 927, 287, 'PS I', { class: 'sans', 'font-size': 23, 'font-weight': 600, fill: '#FFF', 'text-anchor': 'middle' });
  el('ellipse', { cx: 1020, cy: 232, rx: 56, ry: 26, fill: '#224F3C', stroke: C.green, 'stroke-width': 2.5 }, mPs1);
  text(mPs1, 1020, 238, 'FNR', { class: 'sans', 'font-size': 18, 'font-weight': 600, fill: '#E4FFE9', 'text-anchor': 'middle' });
  const r3G = el('g', { opacity: 0 }, chem);
  text(r3G, 985, 152, '\u2462 NADP\u207A + H\u207A \u2192 NADPH', { class: 'sans', 'font-size': 20, 'font-weight': 600, fill: C.green, 'text-anchor': 'middle' });
  text(r3G, 985, 178, 'removes H\u207A from stroma', { class: 'hand', 'font-size': 19, fill: C.green, 'text-anchor': 'middle' });
  el('path', { d: 'M985 186 L1005 206', stroke: C.green, 'stroke-width': 3 }, r3G);

  // Electron dashed path across top membrane: PS II -> PQ -> Cyt -> PS I -> FNR
  el('path', { d: 'M395 280 L555 280 M627 280 L640 280 M752 280 L875 280 M975 256 L995 245', stroke: '#FCE79C', 'stroke-width': 2.5, 'stroke-dasharray': '5 5' }, chem);

  // CF0-CF1 ATP Synthase embedded in RIGHT membrane wall (x = 1190..1430, cy = 465)
  const atpSynth = el('g', { class: 'tappable' }, chem);
  // CF0 transmembrane channel spanning right wall (x = 1185..1275)
  el('rect', { x: 1182, y: 425, width: 96, height: 80, rx: 14, fill: '#375A7F', stroke: C.blue, 'stroke-width': 3.5 }, atpSynth);
  el('line', { x1: 1185, y1: 465, x2: 1275, y2: 465, stroke: '#0F2233', 'stroke-width': 18 }, atpSynth);
  text(atpSynth, 1230, 412, 'CF\u2080 channel', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.blue, 'text-anchor': 'middle' });
  // Stalk + CF1 catalytic head protruding into STROMA on right (cx = 1355, cy = 465)
  el('rect', { x: 1278, y: 451, width: 34, height: 28, fill: '#9A7422' }, atpSynth);
  const cf1Head = el('g', null, atpSynth);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    el('circle', {
      cx: Math.cos(a) * 28, cy: Math.sin(a) * 28, r: 22,
      fill: i % 2 === 0 ? '#E8B63E' : '#C99322', stroke: '#FFF4C2', 'stroke-width': 2
    }, cf1Head);
  }
  el('circle', { cx: 0, cy: 0, r: 16, fill: '#FFF4C2' }, cf1Head);
  cf1Head.setAttribute('transform', 'translate(1355, 465) rotate(0)');
  text(atpSynth, 1355, 405, 'CF\u2081 (in stroma)', { class: 'sans', 'font-size': 21, 'font-weight': 600, fill: C.yellow, 'text-anchor': 'middle' });

  // Proton efflux arrow + ATP burst on right side in Stroma
  const effluxG = el('g', { opacity: 0 }, chem);
  el('path', { d: 'M1130 465 L1455 465', stroke: C.yellow, 'stroke-width': 5, 'stroke-dasharray': '8 6' }, effluxG);
  el('path', { d: 'M1440 453 L1460 465 L1440 477', fill: 'none', stroke: C.yellow, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, effluxG);
  text(effluxG, 1495, 472, 'H\u207A', { class: 'sans', 'font-size': 26, 'font-weight': 600, fill: C.yellow });
  el('rect', { x: 1275, y: 545, width: 255, height: 84, rx: 18, fill: '#433812', stroke: C.yellow, 'stroke-width': 3.5 }, effluxG);
  text(effluxG, 1402, 582, 'ADP + P\u1D62 \u2192 ATP', { class: 'sans', 'font-size': 25, 'font-weight': 600, fill: '#FFF5BE', 'text-anchor': 'middle' });
  text(effluxG, 1402, 612, 'conformational change', { class: 'hand', 'font-size': 19, fill: C.yellow, 'text-anchor': 'middle' });

  // Pool of 18 deterministic H+ proton badges inside the lumen (revealed progressively as S.chem.level 0..3 increases)
  const protonCoords = [
    [320, 425], [430, 505], [560, 440], [720, 520],
    [860, 435], [1030, 500], [640, 495], [950, 435],
    [380, 475], [510, 545], [780, 445], [1100, 450],
    [685, 425], [840, 545], [990, 548], [1115, 515],
    [475, 420], [1055, 415]
  ];
  const lumenProtons = protonCoords.map(([x, y]) => {
    const g = el('g', { transform: `translate(${x}, ${y})`, opacity: 0 }, chem);
    el('circle', { cx: 0, cy: 0, r: 17, fill: '#F2C14E', 'fill-opacity': .9, stroke: '#FFF', 'stroke-width': 2 }, g);
    text(g, 0, 6, 'H\u207A', { class: 'sans', 'font-size': 16, 'font-weight': 600, fill: '#1B222C', 'text-anchor': 'middle' });
    return g;
  });

  // Stroma protons (top, fade out as stroma H+ decreases!)
  const stromaCoords = [[480, 212], [750, 205], [855, 215], [1135, 215]];
  const stromaProtons = stromaCoords.map(([x, y]) => {
    const g = el('g', { transform: `translate(${x}, ${y})`, opacity: 0.85 }, chem);
    el('circle', { cx: 0, cy: 0, r: 15, fill: '#86BFEA', 'fill-opacity': .7, stroke: '#FFF', 'stroke-width': 1.5 }, g);
    text(g, 0, 5, 'H\u207A', { class: 'sans', 'font-size': 14, 'font-weight': 600, fill: '#10202E', 'text-anchor': 'middle' });
    return g;
  });

  /* ================= State & Render ================= */
  const S = {
    z: {
      eAlpha: 0,
      ePos: 0,     // 0..5 across zPts
      cyclic: 0    // 0 = non-cyclic full Z, 1 = cyclic mode (dims zNonOnly, shows cycLoop)
    },
    chem: {
      level: 0,    // 0..3 proton accumulation level in lumen
      spin: 0,     // degrees rotation of CF1 catalytic head
      efflux: 0    // 0..1 ATP synthesis active glow
    }
  };

  const phLabels = [
    'Lumen pH: 7.2  (low H\u207A)',
    'Lumen pH: 6.4  (rising H\u207A)',
    'Lumen pH: 5.6  (crowded H\u207A)',
    'Lumen pH: 5.0  (steep gradient)'
  ];

  function render() {
    // Z-scheme non-cyclic vs cyclic dimming + travelling electron
    zNonOnly.setAttribute('opacity', (1 - S.z.cyclic * 0.76).toFixed(3));
    cycLoop.setAttribute('opacity', S.z.cyclic.toFixed(3));
    zElec.setAttribute('opacity', S.z.eAlpha.toFixed(3));
    if (S.z.eAlpha > 0.01) {
      const p = Math.max(0, Math.min(4.999, S.z.ePos));
      const idx = Math.floor(p), f = p - idx;
      const a = zPts[idx], b = zPts[idx + 1];
      const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      zElec.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
    }

    // Chemiosmosis lumen protons, pH tint, stroma protons, and CF1 rotation
    const lv = Math.max(0, Math.min(3, S.chem.level));
    const shownCount = Math.round(4 + (lv / 3) * 14); // 4 -> 18 protons
    lumenProtons.forEach((g, idx) => {
      g.setAttribute('opacity', idx < shownCount ? '1' : '0');
    });
    stromaProtons.forEach((g, idx) => {
      const keepStroma = Math.round(4 - lv);
      g.setAttribute('opacity', idx < keepStroma ? '0.85' : '0.15');
    });
    lumenFill.setAttribute('fill', lerpColor('#18362D', '#4A391A', lv / 3));
    phReadout.textContent = phLabels[Math.round(lv)] || phLabels[0];
    cf1Head.setAttribute('transform', `translate(1355, 465) rotate(${S.chem.spin.toFixed(1)})`);
    effluxG.setAttribute('opacity', S.chem.efflux.toFixed(3));
  }

  window.Scenes = {
    S, render,
    refs: {
      board, zSc, chem,
      waterBox, ps2Node, up1, etsG, ps1Node, up2, nadpG, cycLoop,
      r1G, r2G, r3G, mPs2, atpSynth, effluxG
    }
  };
})();
