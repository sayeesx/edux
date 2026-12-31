/* 11.5 What Is Light Reaction? — lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-5',
    title: '11.5 What Is Light Reaction?',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 5 of 10',
    intro: 'Why does a leaf pack hundreds of pigment molecules together when only one fires an electron? Step inside a photosystem, tap antenna pigments to funnel photons into the reaction centre, and meet PS I and PS II.',
    teacher: 'Ms. Asha',
    nextTitle: '11.6 Electron Transport & Chemiosmosis',
    nextHref: '../ch06/index.html',
    nextLessonId: '3b298705-bdb9-47e1-8966-f992cf5ef1e6',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. The 300-to-1 puzzle ======================= */
  chapter('The 300-to-1 puzzle', 'Why pack hundreds of pigments together?');
  hold(0.4);
  say('a1', (t) => {
    const sun = A.circle(230, 210, 68, 68, C.yellow, 5);
    const r1 = A.arrow(315, 235, 530, 340, 0.05, C.yellow);
    const r2 = A.arrow(295, 275, 485, 425, 0.05, C.yellow);
    const lbl = A.text(370, 220, 'photons', { size: 34, color: C.yellow });
    draw(sun, t + 0.15);
    draw([r1, r2, lbl], t + W('a1', 'photons') - 0.1, 0.45, 0.18);
    keep.a = [sun, r1, r2, lbl];
  });
  say('a2', (t) => {
    const dish = A.circle(830, 445, 240, 145, C.green, 4);
    const dots = [
      A.circle(690, 415, 18, 18, C.green, 3), A.circle(750, 505, 18, 18, C.yellow, 3),
      A.circle(920, 395, 18, 18, C.orange, 3), A.circle(965, 485, 18, 18, C.green, 3),
      A.circle(835, 535, 18, 18, C.yellow, 3), A.circle(745, 365, 18, 18, C.orange, 3)
    ];
    const cl = A.text(830, 265, 'Photosystem (~250\u2013300 pigments)', { size: 38, color: C.green, anchor: 'middle' });
    draw(dish, t + W('a2', 'clusters') - 0.1);
    draw(dots, t + W('a2', 'clusters') + 0.2, 0.28, 0.1);
    draw(cl, t + W('a2', 'photosystems') - 0.2);
    keep.a.push(dish, dots, cl);
  });
  say('a3', (t) => {
    const rc = A.circle(830, 445, 36, 36, C.yellow, 5);
    const up = A.arrow(830, 402, 830, 305, 0, C.pink, 5);
    const elbl = A.text(900, 345, '1 Chl a fires e\u207B', { size: 34, color: C.pink });
    draw(rc, t + W('a3', 'one') - 0.1);
    draw([up, elbl], t + W('a3', 'fires') - 0.1, 0.45, 0.2);
    keep.a.push(rc, up, elbl);
  });
  say('a4', (t) => {
    const q = A.text(800, 675, 'Why surround 1 worker with 300 helpers?', { size: 46, color: C.yellow, anchor: 'middle' });
    draw(q, t + 0.25);
    keep.a.push(q);
  }, 0.2);
  B.pollGate({
    id: 'dish_poll',
    prompt: 'Why pack hundreds of pigment molecules together if only ONE Chlorophyll a fires an electron?',
    options: [
      { key: 'funnel', label: 'They act like a wide funnel, catching more colours and passing energy inward', reply: 'p_funnel' },
      { key: 'backup', label: 'They sit in reserve as spare parts in case Chlorophyll a wears out', reply: 'p_backup' },
      { key: 'shade', label: 'They block sunlight so the leaf stays in the shade', reply: 'p_shade' },
      { key: 'heat', label: 'They warm up the chloroplast so reactions run faster', reply: 'p_heat' }
    ]
  });

  /* ======================= 2. Four jobs of the light reaction ======================= */
  chapter('Four jobs of the photochemical phase', 'What the light reaction accomplishes');
  say('b1', (t) => {
    erase(keep.a, t);
    const h = A.text(130, 175, 'Light Reaction (Photochemical Phase)', { size: 52, color: C.yellow });
    const u = A.line(130, 198, 980, 196, C.yellow, 3);
    draw([h, u], t + W('b1', 'photochemical') - 0.2, 0.5, 0.3);
    keep.b = [h, u];
  });
  say('b2', (t) => {
    const j1 = A.text(160, 295, '1. Light absorption', { size: 42, color: C.yellow });
    const j2 = A.text(160, 385, '2. Water splitting  (H\u2082O \u2192 H\u207A + e\u207B + O\u2082)', { size: 42, color: C.blue });
    draw(j1, t + W('b2', 'absorbing') - 0.1);
    draw(j2, t + W('b2', 'splitting') - 0.1);
    keep.b.push(j1, j2);
  });
  say('b3', (t) => {
    const j3 = A.text(160, 475, '3. Oxygen release  (O\u2082 \u2191)', { size: 42, color: C.green });
    const j4 = A.text(160, 565, '4. High-energy intermediates:  ATP  +  NADPH', { size: 42, color: C.pink });
    draw(j3, t + W('b3', 'oxygen') - 0.1);
    draw(j4, t + W('b3', 'carriers') - 0.1);
    keep.b.push(j3, j4);
  });
  say('b4', (t) => {
    const box = A.box(135, 625, 920, 76, C.green, 3);
    const where = A.text(595, 675, 'Location: protein\u2013pigment complexes in the thylakoid membrane', { size: 32, color: C.chalk, anchor: 'middle' });
    draw([box, where], t + 0.35, 0.5, 0.25);
    keep.b.push(box, where);
  });
  note('Light reaction (photochemical phase) includes light absorption, water splitting, oxygen release, and formation of ATP and NADPH.');

  /* ======================= 3. Inside a photosystem: LHC ======================= */
  chapter('Inside a photosystem: the antenna dish', 'Light Harvesting Complex (LHC) & reaction centre');
  say('c1', (t) => {
    erase(keep.b, t);
    scene(R.board, R.lhc, t + 0.1, 0.95);
    tl.set(S.lhc, { rcCharge: 0.35, accCharge: 0, halos: 0, sparkAlpha: 0, elecAlpha: 0 }, t);
    const l1 = A.text(130, 145, 'Photosystem = Reaction Centre + LHC', { size: 40, color: C.yellow });
    const aRc = A.arrow(360, 345, 740, 395, -0.08, C.green, 4);
    const tRc = A.text(130, 345, '1 Reaction Centre', { size: 32, color: C.green });
    draw(l1, t + 0.4);
    draw([tRc, aRc], t + W('c1', 'reaction'), 0.4, 0.2);
    keep.c1 = [l1, tRc, aRc];
  });
  say('c2', (t) => {
    const tAnt = A.text(130, 520, 'Antennae (LHC):', { size: 34, color: C.orange });
    const tSub = A.lines(130, 566, ['Chl b, xanthophylls,', 'carotenoids + proteins'], { size: 28, lh: 38, color: C.chalk });
    draw(tAnt, t + W('c2', 'xanthophylls') - 0.3);
    draw(tSub, t + W('c2', 'xanthophylls'), 0.35, 0.2);
    keep.c1.push(tAnt, tSub);
  });
  say('c3', (t) => {
    show(R.photonWave, t + 0.2, 0.5);
    const eff = A.text(1210, 420, 'Wider wavelengths', { size: 32, color: C.yellow });
    const eff2 = A.text(1210, 462, '\u2192 higher efficiency', { size: 32, color: C.green });
    draw(eff, t + W('c3', 'wavelengths'));
    draw(eff2, t + W('c3', 'efficient') - 0.15);
    keep.c1.push(eff, eff2);
  });
  say('c4', (t) => {
    const hopT = t + W('c4', 'hops');
    tl.set(S.lhc, { sparkChain: 0, sparkProg: 0, sparkAlpha: 1, elecAlpha: 0, elecProg: 0 }, hopT);
    tl.to(S.lhc, { sparkProg: 3, duration: 1.0, ease: 'power1.inOut' }, hopT);
    tl.to(S.lhc, { sparkAlpha: 0, rcCharge: 1, duration: 0.2 }, hopT + 1.0);
    const accT = t + W('c4', 'acceptor') - 0.45;
    tl.set(S.lhc, { elecAlpha: 1, elecProg: 0 }, accT);
    tl.to(S.lhc, { elecProg: 1, accCharge: 1, duration: 0.55, ease: 'power2.out' }, accT);
  });
  note('The Light Harvesting Complex (LHC) holds hundreds of accessory pigments bound to proteins that funnel light energy to a single Chlorophyll a reaction centre.');
  say('c5', (t) => {
    erase(keep.c1, t);
    hide(R.photonWave, t);
    tl.to(S.lhc, { halos: 0.9, elecAlpha: 0, accCharge: 0, rcCharge: 0.35, duration: 0.4 }, t + 0.2);
  }, 0.2);

  B.gate({
    id: 'lhc_tap',
    label: 'Funnel photons in the LHC',
    open(ctx) {
      const chip = ctx.panel(
        '<span class="chip-step">Antenna lab</span><span id="lhcMsg">Tap all 3 glowing outer pigments (0 / 3)</span>',
        'chip'
      );
      const msg = chip.querySelector('#lhcMsg');
      const doneSet = new Set();
      let busy = false;
      S.lhc.halos = 0.95;

      const offs = R.tapTargets.map((hit, idx) => Kit.tap(hit, async () => {
        if (busy || ctx.closed) return;
        busy = true;
        doneSet.add(idx);
        R.tapHalos[idx].setAttribute('stroke', C.green);
        msg.textContent = `Funnelling photon energy\u2026 (${doneSet.size} / 3)`;
        await Sc.fireChain(idx);
        if (ctx.closed) return;
        if (doneSet.size === 1) {
          ctx.say('g_tap1');
          msg.textContent = 'Tap the other 2 outer pigments (1 / 3)';
          busy = false;
        } else if (doneSet.size === 2) {
          ctx.say('g_tap2');
          msg.textContent = 'Tap the last outer pigment (2 / 3)';
          busy = false;
        } else {
          S.lhc.halos = 0;
          msg.textContent = 'All 3 pigment colours funnelled to Chl a';
          ctx.record('lhc_tap', { correct: true, attempts: 1 });
          await ctx.say('g_done');
          if (!ctx.closed) ctx.continueBtn(chip);
        }
      }));

      ctx.onClose(() => {
        offs.forEach((off) => off());
        S.lhc.halos = 0;
        R.tapHalos.forEach((h) => h.setAttribute('stroke', C.yellow));
      });
    }
  });

  /* ======================= 4. PS I and PS II: named backwards ======================= */
  chapter('PS I and PS II: named by discovery', 'P700 and P680');
  say('d1', (t) => {
    scene(R.lhc, R.ps, t, 0.9);
    const h = A.text(800, 115, 'Two Photosystems in the Thylakoid', { size: 46, color: C.yellow, anchor: 'middle' });
    draw(h, t + 0.35);
    show([R.ps2Card, R.ps1Card], t + W('d1', 'two'), 0.65);
    keep.d = [h];
  });
  say('d2', (t) => {
    const noteTop = A.text(800, 162, 'Named in order of DISCOVERY \u2014 not order of action', { size: 30, color: C.pink, anchor: 'middle' });
    draw(noteTop, t + W('d2', 'discovered') - 0.15);
    keep.d.push(noteTop);
  });
  say('d3', (t) => {
    const flow = A.arrow(755, 415, 845, 415, 0, C.green, 6);
    const flowLbl = A.text(800, 385, 'e\u207B flow', { size: 28, color: C.green, anchor: 'middle' });
    draw([flow, flowLbl], t + W('d3', 'first'), 0.45, 0.2);
    keep.d.push(flow, flowLbl);
  });
  say('d4', (t) => {
    show(R.specBar, t + 0.2, 0.5);
    const c1 = A.circle(1135, 440, 64, 64, C.orange, 4);
    draw(c1, t + W('d4', 'hundred') - 0.25);
    keep.d.push(c1);
  });
  say('d5', (t) => {
    const c2 = A.circle(465, 440, 64, 64, C.pink, 4);
    draw(c2, t + W('d5', 'eighty') - 0.25);
    keep.d.push(c2);
  });
  note('PS I and PS II are named in the sequence of discovery: PS II (P680, 680 nm) works first in electron flow, while PS I (P700, 700 nm) works second.');
  say('d6', null, 0.25);

  B.orderGate({
    id: 'lhc_order',
    kicker: 'Put them in order',
    prompt: 'Order what happens from the moment sunlight hits a photosystem:',
    firstLabel: '1st event',
    lastLabel: '4th event',
    items: [
      { label: 'Antenna catches photon', html: '<b>Antenna pigment</b><span>absorbs a photon of light</span>' },
      { label: 'Energy hops across LHC', html: '<b>Resonance transfer</b><span>energy hops molecule to molecule</span>' },
      { label: 'Chl a reaction centre excites', html: '<b>Chl a (P680 / P700)</b><span>reaction centre becomes excited</span>' },
      { label: 'Primary acceptor catches e-', html: '<b>Primary acceptor</b><span>captures the excited electron</span>' }
    ],
    shuffle: [2, 0, 3, 1],
    ok: 'ord_ok',
    retry: 'ord_retry'
  });

  /* ======================= 5. Check yourself ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('c0', (t) => {
    erase(keep.d, t);
    hide([R.ps2Card, R.ps1Card, R.specBar], t);
    scene(R.ps, R.board, t + 0.1, 0.8);
  }, 0.25);

  B.mcqGate({
    id: 'q1',
    kicker: 'Question 1 of 3',
    next: 'Next question',
    prompt: 'Why are the two photosystems named PS I and PS II?',
    options: [
      { label: 'PS I acts before PS II during the light reaction', fb: 'q1_seq' },
      { label: 'They are named in the sequence of their discovery', correct: true },
      { label: 'PS I absorbs shorter wavelengths of light than PS II', fb: 'q1_wave' },
      { label: 'PS I has one pigment molecule while PS II has two', fb: 'q1_count' }
    ],
    ok: 'q1_ok'
  });

  B.mcqGate({
    id: 'q2',
    kicker: 'Question 2 of 3',
    next: 'Last question',
    prompt: 'What forms the reaction centre of Photosystem II (PS II)?',
    options: [
      { label: 'A single Chlorophyll a molecule with peak absorption at 700 nm (P700)', fb: 'q2_p700' },
      { label: 'A single Chlorophyll a molecule with peak absorption at 680 nm (P680)', correct: true },
      { label: 'A cluster of Chlorophyll b molecules absorbing at 680 nm', fb: 'q2_chlb' },
      { label: 'Carotenoid and xanthophyll proteins in the stroma', fb: 'q2_caro' }
    ],
    ok: 'q2_ok'
  });

  B.mcqGate({
    id: 'q3',
    kicker: 'Question 3 of 3',
    next: 'Finish',
    prompt: 'How do antenna pigments in the Light Harvesting Complex (LHC) help photosynthesis?',
    options: [
      { label: 'They split water molecules directly on the outer stroma surface', fb: 'q3_split' },
      { label: 'Each antenna pigment fires its own electron into the stroma', fb: 'q3_fire' },
      { label: 'They absorb wider wavelengths of light and funnel energy to Chlorophyll a', correct: true },
      { label: 'They fix carbon dioxide directly into glucose', fb: 'q3_sugar' }
    ],
    ok: 'q3_ok'
  });

  /* ======================= 6. Wrap up ======================= */
  chapter('What we learned', 'And where the electron goes next');
  say('w1', (t) => {
    const h = A.text(130, 175, '11.5 Summary: The Light Reaction', { size: 48, color: C.yellow });
    const u = A.line(130, 198, 830, 196, C.yellow, 3);
    const lines = A.lines(150, 275, [
      '\u2022 Absorbs light, splits H\u2082O, releases O\u2082, makes ATP + NADPH.',
      '\u2022 LHC = hundreds of accessory pigments bound to proteins.',
      '\u2022 Single Chl a reaction centre: P680 (PS II) & P700 (PS I).'
    ], { size: 36, lh: 64 });
    draw([h, u], t + 0.2, 0.45, 0.25);
    draw(lines[0], t + W('w1', 'absorbs'));
    draw(lines[1], t + W('w1', 'splits') + 0.4);
    draw(lines[2], t + W('w1', 'oxygen') + 0.6);
  });
  say('w2', (t) => {
    const nx = A.text(150, 535, 'Next: the Z-scheme, water splitting, and chemiosmosis', { size: 38, color: C.green });
    draw(nx, t + W('w2', 'scheme') - 0.3);
  }, 0.6);
  note('P680 (PS II) absorbs best at 680 nm; P700 (PS I) absorbs best at 700 nm.');

  B.endGate({
    title: 'You know how a photosystem harvests light',
    mission: 'Sketch NCERT Fig. 11.4 from memory in 30 seconds: draw 8 antenna circles funneling arrows to 1 central Chl a, shooting e\u207B up to a Primary Acceptor.'
  });

  B.finish();
})();
