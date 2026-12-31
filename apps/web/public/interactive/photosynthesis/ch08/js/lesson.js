/* 11.8 The C4 Pathway & Kranz Anatomy — the lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-8',
    title: '11.8 The C4 Pathway & Kranz Anatomy',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 8 of 10',
    intro: 'Why do maize, sugarcane, and sorghum thrive in scorching tropical sun where wheat struggles? Ms. Asha looks inside Kranz anatomy and traces the two-cell Hatch and Slack carbon shuttle.',
    teacher: 'Ms. Asha',
    nextTitle: '11.9 Photorespiration & C3 vs C4 Plants',
    nextHref: '../ch09/index.html',
    nextLessonId: '8272ff69-1357-4133-8a4f-9107856b0ffe',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. Scorching sun, cool survivors ======================= */
  chapter('Scorching sun, cool survivors', 'Why maize thrives where wheat stalls');
  hold(0.4);
  say('a1', (t) => {
    const sun = A.circle(800, 185, 58, 58, C.yellow, 5);
    const rays = [
      A.line(800, 96, 800, 62, C.yellow, 4),
      A.line(710, 185, 670, 185, C.yellow, 4),
      A.line(890, 185, 930, 185, C.yellow, 4),
      A.line(732, 238, 690, 275, C.yellow, 4),
      A.line(868, 238, 910, 275, C.yellow, 4),
    ];
    const hot = A.text(800, 290, 'Dry tropical sun · 40\u00b0C', { size: 34, color: C.orange, anchor: 'middle' });
    draw(sun, t + 0.2);
    draw(rays, t + W('a1', 'blazing') - 0.2, 0.3, 0.12);
    draw(hot, t + W('a1', 'oven') - 0.3);
    keep.a1 = [sun, rays, hot];
  });
  say('a2', (t) => {
    const boxL = A.box(130, 350, 560, 320, C.pink, 3);
    const wTitle = A.text(410, 415, 'Wheat / Rice', { size: 44, color: C.pink, anchor: 'middle' });
    const w1 = A.text(410, 490, 'stomata partly close to save water', { size: 30, anchor: 'middle' });
    const w2 = A.text(410, 560, '\u2192 sugar output stalls', { size: 36, color: C.pink, anchor: 'middle' });
    draw([boxL, wTitle], t + W('a2', 'wheat') - 0.1, 0.45, 0.2);
    draw(w1, t + W('a2', 'stomata') - 0.2);
    draw(w2, t + W('a2', 'stalls') - 0.3);
    keep.a2 = [boxL, wTitle, w1, w2];
  });
  say('a3', (t) => {
    const boxR = A.box(910, 350, 560, 320, C.green, 3);
    const mTitle = A.text(1190, 415, 'Maize · Sugarcane · Sorghum', { size: 38, color: C.green, anchor: 'middle' });
    const m1 = A.text(1190, 490, 'same blazing heat, dry air', { size: 30, anchor: 'middle' });
    const m2 = A.text(1190, 560, '\u2192 thriving & building sugar', { size: 36, color: C.green, anchor: 'middle' });
    draw([boxR, mTitle], t + W('a3', 'maize') - 0.1, 0.45, 0.2);
    draw(m1, t + W('a3', 'scorching') - 0.2);
    draw(m2, t + W('a3', 'growing') + 0.4);
    keep.a3 = [boxR, mTitle, m1, m2];
  });
  say('a4', (t) => {
    const c3Tag = A.text(410, 632, 'C\u2083 plants (first product: 3-PGA, 3C)', { size: 28, color: C.yellow, anchor: 'middle' });
    draw(c3Tag, t + W('a4', 'three'));
    keep.a2.push(c3Tag);
  });
  say('a5', (t) => {
    const c4Q = A.text(1190, 632, 'What is their secret?', { size: 32, color: C.yellow, anchor: 'middle' });
    draw(c4Q, t + W('a5', 'thrive'));
    keep.a3.push(c4Q);
  }, 0.2);

  B.pollGate({
    id: 'predict',
    kicker: 'Your first guess',
    prompt: 'Why do maize, sugarcane, and sorghum thrive in scorching, dry tropical sun where wheat struggles?',
    options: [
      { key: 'water', label: 'They keep their stomata wide open all day without losing water', reply: 'p_water' },
      { key: 'enz', label: 'They completely replaced RuBisCO with a brand-new sugar cycle', reply: 'p_enz' },
      { key: 'pump', label: 'They pump and concentrate CO\u2082 into inner cells around RuBisCO', reply: 'p_pump' },
      { key: 'shade', label: 'Their leaves reflect most sunlight so they stay cool', reply: 'p_shade' },
    ],
    next: 'Look inside the leaf',
  });

  /* ======================= 2. Kranz anatomy under the microscope ======================= */
  chapter('Kranz anatomy', 'A gas-tight wreath around every vein');
  say('k1', (t) => {
    erase([keep.a1, keep.a2, keep.a3], t);
    scene(R.board, R.kranz, t + 0.15, 1);
    tl.set(S.kranz, { glow: 0 }, t);
  });
  say('k2', (t) => {
    tl.to(S.kranz, { glow: 0.75, duration: 1.1, ease: 'power2.out' }, t + W('k2', 'ring') - 0.2);
    const arr = A.arrow(860, 320, 1042, 392, -0.1, C.yellow, 4);
    const lbl = A.text(850, 305, 'ring around vein', { size: 30, color: C.yellow, anchor: 'end' });
    draw([lbl, arr], t + W('k2', 'wreath') - 0.4);
    keep.k2 = [lbl, arr];
  });
  say('k3', (t) => {
    const kr = A.text(800, 224, 'Kranz = \u201cwreath\u201d', { size: 44, color: C.yellow, anchor: 'middle' });
    draw(kr, t + W('k3', 'kranz'));
    keep.k3 = [kr];
  });
  say('k4', (t) => {
    erase(keep.k2, t);
    const bTitle = A.text(800, 560, 'Bundle sheath cells:', { size: 32, color: C.green, anchor: 'middle' });
    const f1 = A.text(800, 608, '1. Packed with large chloroplasts', { size: 27, anchor: 'middle' });
    const f2 = A.text(800, 650, '2. Thick walls, impervious to gas', { size: 27, color: C.yellow, anchor: 'middle' });
    const f3 = A.text(800, 692, '3. No intercellular air spaces', { size: 27, anchor: 'middle' });
    draw(bTitle, t + W('k4', 'bundle'));
    draw(f1, t + W('k4', 'chloroplasts') - 0.3);
    draw(f2, t + W('k4', 'thick') - 0.2);
    draw(f3, t + W('k4', 'spaces') - 0.4);
    keep.k4 = [bTitle, f1, f2, f3];
  });
  say('k5', (t) => {
    const mArr = A.arrow(1430, 230, 1315, 330, 0.12, C.green, 3.5);
    const mLbl = A.text(1440, 215, 'outer mesophyll ring', { size: 28, color: C.green, anchor: 'end' });
    draw([mLbl, mArr], t + W('k5', 'mesophyll'));
    keep.k5 = [mLbl, mArr];
  });
  note('Kranz (\u201cwreath\u201d) anatomy in C\u2084 leaves: vascular bundles are ringed by large, thick-walled, gas-tight bundle sheath cells packed with chloroplasts and lacking intercellular spaces.');

  /* ======================= 3. The Hatch & Slack two-cell shuttle ======================= */
  chapter('The Hatch and Slack pathway', 'Two cells, two enzymes, one carbon pump');
  say('h1', (t) => {
    erase([keep.k3, keep.k4, keep.k5], t);
    scene(R.kranz, R.hatch, t + 0.1, 1);
    tl.set([R.st1G, R.st2G, R.st3G, R.st4G, R.tapPrompts], { opacity: 0 }, t);
    tl.set(S.shuttle, { x: 880, y: 315, show: 0, hasFourth: 0, stepDone: 0 }, t);
    const hTitle = A.text(460, 118, 'Hatch & Slack Pathway (C\u2084 Pathway)', { size: 40, color: C.yellow });
    draw(hTitle, t + W('h1', 'hatch'));
    keep.hTitle = [hTitle];
  });
  say('h2', (t) => {
    const pNote = A.text(370, 322, 'PEPcase sits here', { size: 30, color: C.yellow, anchor: 'middle' });
    const rCross = A.text(370, 366, '(zero RuBisCO)', { size: 27, color: C.pink, anchor: 'middle' });
    draw(pNote, t + W('h2', 'pepcase') - 0.3);
    draw(rCross, t + W('h2', 'no') - 0.1);
    keep.h2 = [pNote, rCross];
  });
  say('h3', (t) => {
    erase(keep.h2, t);
    show(R.st1G, t + 0.2, 0.6);
    tl.set(S.shuttle, { x: 880, y: 262, show: 1, hasFourth: 0 }, t + W('h3', 'acceptor') - 0.2);
    tl.set(S.shuttle, { hasFourth: 1 }, t + W('h3', 'four') - 0.1);
    tl.to(S.shuttle, { x: 610, y: 262, duration: 1.2, ease: 'power2.inOut' }, t + W('h3', 'four'));
  });
  say('h4', (t) => {
    const tag4 = A.text(365, 345, 'First stable product = OAA (4C)', { size: 28, color: C.yellow, anchor: 'middle' });
    draw(tag4, t + W('h4', 'first'));
    keep.h4 = [tag4];
  });
  say('h5', (t) => {
    show(R.st2G, t + 0.2, 0.5);
    tl.to(S.shuttle, { x: 620, y: 530, duration: 1.5, ease: 'power2.inOut' }, t + W('h5', 'plasmodesmata') - 0.2);
  });
  say('h6', (t) => {
    show(R.st3G, t + 0.2, 0.6);
    tl.to(S.shuttle, { x: 740, y: 650, duration: 0.9 }, t + W('h6', 'releasing'));
    tl.set(S.shuttle, { hasFourth: 0 }, t + W('h6', 'rubisco'));
    tl.to(S.shuttle, { x: 1040, y: 530, duration: 1.0 }, t + W('h6', 'calvin'));
  });
  say('h7', (t) => {
    erase(keep.h4, t);
    show(R.st4G, t + 0.2, 0.6);
    tl.to(S.shuttle, { x: 1040, y: 262, duration: 1.1 }, t + W('h7', 'back'));
    tl.to(S.shuttle, { x: 880, y: 262, duration: 1.0 }, t + W('h7', 'regenerate'));
    const cost = A.text(1275, 665, 'Cost per glucose: 30 ATP', { size: 28, color: C.pink, anchor: 'middle' });
    const costSub = A.text(1275, 702, '(18 Calvin + 12 PEP pump)', { size: 23, color: C.chalk, anchor: 'middle' });
    draw([cost, costSub], t + W('h7', 'thirty') - 0.3, 0.4, 0.25);
    keep.hCost = [cost, costSub];
  });
  note('In mesophyll cells, PEPcase fixes CO\u2082 (as HCO\u2083\u207b) onto 3-carbon PEP to form 4-carbon OAA. Mesophyll cells lack RuBisCO.');
  note('In bundle sheath cells, C\u2084 acids are decarboxylated to concentrate CO\u2082 around RuBisCO for the Calvin cycle, while the 3-carbon acid returns to regenerate PEP using 2 extra ATP per CO\u2082 (30 ATP per glucose).');

  /* ======================= 4. Hands-on Shuttle & Two-Cell Sort ======================= */
  chapter('Drive the carbon shuttle', 'Guide a carbon atom and sort the two cells');
  say('g1', (t) => {
    // Clear top-left so the 'chip' panel at (48, 48) has zero overlap!
    erase([keep.hTitle, keep.hCost], t);
    show(R.tapPrompts, t + 0.3, 0.5);
    tl.set(S.shuttle, { x: 880, y: 262, show: 1, hasFourth: 0, stepDone: 0 }, t + 0.2);
  }, 0.2);

  B.gate({
    id: 'shuttle',
    label: 'Run the C4 shuttle',
    open(ctx) {
      S.shuttle.stepDone = 0;
      S.shuttle.x = 880;
      S.shuttle.y = 262;
      S.shuttle.hasFourth = 0;
      S.shuttle.show = 1;

      const prompts = [
        '1/4 · Tap Fixation on PEP in the Mesophyll',
        '2/4 · Tap Transport through Plasmodesmata',
        '3/4 · Tap Decarboxylation & Calvin Cycle in Bundle Sheath',
        '4/4 · Tap PEP Regeneration (2 ATP) in Mesophyll',
      ];
      const chip = ctx.panel(
        `<span class="chip-step">C\u2084 Shuttle</span><span id="shStepTxt">${prompts[0]}</span>`,
        'chip wide'
      );
      const stepEl = chip.querySelector('#shStepTxt');
      let step = 0, wrongTries = 0, busy = false;
      const wrongLines = ['sh_w1', 'sh_w2', 'sh_w3', 'sh_w4'];

      const tapStation = async (idx) => {
        if (busy || step >= 4) return;
        if (idx !== step) {
          wrongTries++;
          ctx.say(wrongLines[step]);
          return;
        }
        busy = true;
        step++;
        S.shuttle.stepDone = step;
        if (step === 1) {
          S.shuttle.hasFourth = 1;
          gsap.to(S.shuttle, { x: 610, y: 262, duration: 0.75, ease: 'power2.out' });
        } else if (step === 2) {
          gsap.to(S.shuttle, { x: 620, y: 525, duration: 0.8, ease: 'power2.inOut' });
        } else if (step === 3) {
          gsap.to(S.shuttle, {
            x: 835, y: 630, duration: 0.65, ease: 'power2.out',
            onComplete: () => {
              S.shuttle.hasFourth = 0;
              gsap.to(S.shuttle, { x: 1040, y: 525, duration: 0.5 });
            }
          });
        } else if (step === 4) {
          gsap.to(S.shuttle, { x: 880, y: 262, duration: 0.9, ease: 'power2.inOut' });
        }

        if (step < 4) {
          stepEl.textContent = prompts[step];
          setTimeout(() => { busy = false; }, 450);
          return;
        }

        stepEl.textContent = '1 CO\u2082 delivered to RuBisCO & PEP regenerated';
        ctx.record('shuttle', { correct: wrongTries === 0, attempts: wrongTries + 1 });
        await ctx.say('sh_ok');
        if (!ctx.closed) ctx.continueBtn(chip);
      };

      const offs = [
        Kit.tap(R.hit1.hit, () => tapStation(0)),
        Kit.tap(R.hit2.hit, () => tapStation(1)),
        Kit.tap(R.hit3.hit, () => tapStation(2)),
        Kit.tap(R.hit4.hit, () => tapStation(3)),
      ];
      ctx.onClose(() => offs.forEach((fn) => fn()));
    }
  });

  say('g2', (t) => {
    hide([R.tapPrompts, R.packet], t, 0.35);
    tl.set(S.shuttle, { show: 0 }, t + 0.35);
  }, 0.2);

  B.sortGate({
    id: 'cellsort',
    kicker: 'Two-room factory',
    prompt: 'Where does each enzyme or event belong in a C\u2084 leaf?',
    bins: [
      { key: 'meso', label: 'Mesophyll Cell' },
      { key: 'bs', label: 'Bundle Sheath Cell' },
    ],
    items: [
      { label: 'PEPcase enzyme', bin: 'meso', fb: 'so_meso' },
      { label: 'RuBisCO & the Calvin cycle', bin: 'bs', fb: 'so_rub' },
      { label: 'Initial fixation into OAA (4C)', bin: 'meso', fb: 'so_meso' },
      { label: 'Decarboxylation of C\u2084 acid to release CO\u2082', bin: 'bs', fb: 'so_bs' },
      { label: 'Thick walls impervious to gas exchange', bin: 'bs', fb: 'so_wall' },
      { label: 'Regeneration of PEP using ATP', bin: 'meso', fb: 'so_meso' },
    ],
    ok: 'so_ok',
  });
  note('Division of labour in C\u2084 leaves: Mesophyll cells hold PEPcase (no RuBisCO); Bundle sheath cells hold RuBisCO (no PEPcase).');

  /* ======================= 5. Check yourself ======================= */
  chapter('Check yourself', 'Two NCERT check questions');
  say('c0', (t) => {
    scene(R.hatch, R.board, t, 0.9);
  }, 0.25);

  B.mcqGate({
    id: 'q1',
    kicker: 'Question 1 of 2',
    next: 'Next question',
    prompt: 'In a C\u2084 plant such as maize or sugarcane, how are PEPcase and RuBisCO distributed?',
    options: [
      { label: 'Both PEPcase and RuBisCO are present together in mesophyll cells', fb: 'q1_both' },
      { label: 'PEPcase is in mesophyll cells, while RuBisCO is in bundle sheath cells', correct: true },
      { label: 'RuBisCO is in mesophyll cells, while PEPcase is in bundle sheath cells', fb: 'q1_swap' },
      { label: 'C\u2084 plants use only PEPcase and have no RuBisCO anywhere', fb: 'q1_no' },
    ],
    ok: 'q1_ok',
  });

  B.mcqGate({
    id: 'q2',
    kicker: 'Question 2 of 2 · NCERT Ex. 2',
    next: 'Finish',
    prompt: 'By looking at an internal leaf cross-section under a microscope, how can you identify a C\u2084 plant?',
    options: [
      { label: 'It is the only leaf type that has stomata on its lower epidermis', fb: 'q2_stom' },
      { label: 'It has xylem and phloem inside its vascular bundles', fb: 'q2_vein' },
      { label: 'Its vascular bundles are ringed by a wreath of large, thick-walled, chloroplast-rich bundle sheath cells with no air spaces', correct: true },
      { label: 'Its bundle sheath cells are thin-walled and contain no chloroplasts', fb: 'q2_thin' },
    ],
    ok: 'q2_ok',
  });

  /* ======================= 6. Wrap up ======================= */
  chapter('Structure meets function', 'Why the carbon pump matters');
  say('w1', (t) => {
    const h = A.text(130, 185, 'The C\u2084 Blueprint', { size: 52, color: C.yellow });
    const u = A.line(130, 208, 520, 206, C.yellow);
    const lines = A.lines(150, 290, [
      'Kranz anatomy: gas-tight bundle sheath wreath around veins.',
      'Mesophyll (PEPcase): PEP (3C) + HCO\u2083\u207b \u2192 OAA (4C).',
      'Bundle sheath (RuBisCO): C\u2084 acid releases concentrated CO\u2082 \u2192 Calvin cycle.',
      'Costs 30 ATP per glucose, yet thrives in hot, dry sun.',
    ], { size: 35, lh: 64 });
    draw([h, u], t + 0.15, 0.45, 0.25);
    draw(lines[0], t + W('w1', 'kranz') - 0.1);
    draw(lines[1], t + W('w1', 'hatch') - 0.2);
    draw([lines[2], lines[3]], t + W('w1', 'pumps'), 0.45, 0.35);
  });
  say('w2', (t) => {
    const nx = A.text(150, 595, 'Next: Photorespiration \u2014 why RuBisCO needs that CO\u2082 shield', { size: 36, color: C.green });
    draw(nx, t + W('w2', 'photorespiration') - 0.6);
  }, 0.8);

  B.endGate({
    title: 'You can trace Kranz anatomy and the C\u2084 pathway',
    mission: 'Spot three C\u2084 champions in your kitchen or market today: maize (corn), jaggery or sugarcane, and jowar (sorghum).',
  });

  B.finish();
})();
