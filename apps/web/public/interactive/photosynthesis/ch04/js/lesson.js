/* 11.4 Pigments in Photosynthesis — lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-4',
    title: '11.4 Pigments in Photosynthesis',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 4 of 10',
    intro: 'Separate leaf green into four pigments on a chromatogram, compare NCERT\u2019s absorption and action spectra, and sweep a live light beam across 400 to 700 nm.',
    teacher: 'Ms. Asha',
    nextTitle: '11.5 What Is Light Reaction?',
    nextHref: '../ch05/index.html',
    nextLessonId: '1fbfe09c-ffd0-458e-ad5a-36696342b77d',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, keep } = B;

  /* ======================= 1. Hook: Why are leaves green? ======================= */
  chapter('Why are leaves green?', 'Loved light or rejected light?');
  hold(0.4);
  say('a1', (t) => {
    const h = A.text(140, 200, 'Shades of a leaf', { size: 48, color: C.yellow });
    const l1 = A.path('M180 420C220 330 330 320 405 390C345 475 235 485 180 420Z', '#A8E063', 5);
    const l2 = A.path('M540 420C580 330 690 320 765 390C705 475 595 485 540 420Z', '#2F9E5B', 5);
    const l3 = A.path('M900 420C940 330 1050 320 1125 390C1065 475 955 485 900 420Z', '#F2B83B', 5);
    const t1 = A.text(292, 520, 'pale lime', { size: 30, anchor: 'middle', color: '#A8E063' });
    const t2 = A.text(652, 520, 'deep emerald', { size: 30, anchor: 'middle', color: C.green });
    const t3 = A.text(1012, 520, 'autumn gold', { size: 30, anchor: 'middle', color: C.yellow });
    draw(h, t + 0.2);
    draw([l1, t1], t + W('a1', 'lime') - 0.2, 0.45, 0.2);
    draw([l2, t2], t + W('a1', 'emerald') - 0.2, 0.45, 0.2);
    draw([l3, t3], t + W('a1', 'golden') - 0.2, 0.45, 0.2);
    keep.a1 = [h, l1, l2, l3, t1, t2, t3];
  });
  say('a2', (t) => {
    const sun = A.text(1310, 310, 'white sunlight', { size: 34, anchor: 'middle', color: C.yellow });
    const ar = A.arrow(1260, 330, 790, 385, -0.1, C.yellow, 4);
    draw([sun, ar], t + W('a2', 'sunlight') - 0.2, 0.45, 0.25);
    keep.a2 = [sun, ar];
  });
  say('a3', (t) => {
    const q = A.text(800, 650, 'Is green the colour leaves use most \u2014 or reject?', { size: 46, anchor: 'middle', color: C.yellow });
    draw(q, t + W('a3', 'green') - 0.1);
    keep.a3 = [q];
  }, 0.2);
  B.pollGate({
    id: 'greenguess', kicker: 'Your first guess',
    prompt: 'Why does a leaf look bright green in sunlight?',
    options: [
      { key: 'love', label: 'Because chlorophyll absorbs green light best of all', reply: 'p_love' },
      { key: 'rej', label: 'Because it absorbs other colours and reflects green light', reply: 'p_rej' },
      { key: 'one', label: 'Because leaves contain only one green pigment', reply: 'p_one' },
      { key: 'wat', label: 'Because water inside leaf cells tints light green', reply: 'p_wat' }],
  });

  /* ======================= 2. Paper Chromatography ======================= */
  chapter('Paper chromatography', 'Four pigments hiding in one green spot');
  say('c1', (t) => {
    erase([keep.a1, keep.a2, keep.a3], t);
    scene(R.board, R.chrom, t + 0.1, 0.9);
    tl.set(S.chrom, { run: 0, cards: 0 }, t);
    const h = A.text(700, 72, 'Paper chromatography of leaf pigments', { size: 42, anchor: 'middle', color: C.yellow });
    draw(h, t + W('c1', 'chromatography') - 0.5);
    keep.c1 = [h];
  });
  say('c2', (t) => {
    const ar = A.arrow(375, 515, 668, 598, 0.14, C.green, 4);
    draw(ar, t + W('c2', 'drop') - 0.3);
    tl.to(S.chrom, { run: 0.35, duration: 2.2, ease: 'power1.inOut' }, t + W('c2', 'climbs') - 0.2);
    keep.c2 = [ar];
  });
  say('c3', (t) => {
    erase(keep.c2, t);
    tl.to(S.chrom, { run: 1, duration: 2.4, ease: 'power2.out' }, t + 0.2);
  });
  say('c4', (t) => {
    tl.to(S.chrom, { cards: 1, duration: 0.9, ease: 'power2.out' }, t + 0.2);
  });
  note('Paper chromatography separates leaf green into four pigments: Chlorophyll a (bright/blue-green), Chlorophyll b (yellow-green), Xanthophylls (yellow), and Carotenoids (yellow to yellow-orange).');

  /* ======================= 3. Absorption vs Action Spectrum ======================= */
  chapter('Spectra of light', 'Absorption spectrum vs action spectrum (Fig. 11.3)');
  say('s1', (t) => {
    erase(keep.c1, t);
    scene(R.chrom, R.spec, t + 0.1, 0.9);
    tl.set(S.spec, { absDraw: 0, actDraw: 0, lab: 0, nm: 440 }, t);
    const h = A.text(605, 110, 'Fig. 11.3: Absorption & Action Spectra', { size: 40, anchor: 'middle', color: C.yellow });
    draw(h, t + 0.3);
    keep.s1 = [h];
  });
  say('s2', (t) => {
    tl.to(S.spec, { absDraw: 1, duration: 2.2, ease: 'power1.inOut' }, t + 0.2);
    const bp = A.text(300, 175, 'blue peaks', { size: 28, anchor: 'middle', color: C.blue });
    const gt = A.text(605, 575, 'green trough (~550 nm)', { size: 28, anchor: 'middle', color: C.green });
    const rp = A.text(940, 290, 'red peak', { size: 28, anchor: 'middle', color: C.pink });
    draw(bp, t + W('s2', 'blue') - 0.1);
    draw(rp, t + W('s2', 'red') - 0.1);
    draw(gt, t + W('s2', 'green') - 0.1);
    keep.s2 = [bp, gt, rp];
  });
  note('Leaves look green because chlorophylls absorb blue and red wavelengths strongly while reflecting and transmitting most green light (~550 nm).');
  say('s3', (t) => {
    erase(keep.s2, t);
    tl.to(S.spec, { actDraw: 1, duration: 2.0, ease: 'power1.inOut' }, t + 0.3);
  });
  say('s4', (t) => {
    erase(keep.s1, t);
    tl.to(S.spec, { lab: 1, nm: 485, duration: 0.9, ease: 'power2.out' }, t + 0.4);
  }, 0.2);
  B.gate({
    id: 'speclab', label: 'Wavelength explorer',
    open(ctx) {
      const chip = ctx.panel(
        '<span class="chip-step">400\u2013700 nm</span>' +
        '<div class="ctrl"><label for="nmRange">Wavelength</label>' +
        '<input id="nmRange" class="range" type="range" min="400" max="700" value="485">' +
        '<output id="nmOut">485 nm</output></div>' +
        '<span id="specGoal" style="font-size:20px;font-weight:400;color:var(--ink-2)">Find a high peak (blue/red) &amp; the green trough (~550 nm)</span>',
        'chip wide'
      );
      const slider = chip.querySelector('#nmRange');
      const out = chip.querySelector('#nmOut');
      const goal = chip.querySelector('#specGoal');
      let gotPeak = false, gotTrough = false, done = false;

      const setNm = async (val) => {
        const nm = Math.round(Kit.clamp(val, 400, 700));
        S.spec.nm = nm;
        slider.value = nm;
        out.textContent = nm + ' nm';

        if ((nm >= 425 && nm <= 462) || (nm >= 652 && nm <= 676)) gotPeak = true;
        if (nm >= 525 && nm <= 568) gotTrough = true;

        if (!done) {
          if (gotPeak && !gotTrough) goal.textContent = 'Peak found \u2713 \u2014 now sweep to the green trough (~550 nm)';
          else if (!gotPeak && gotTrough) goal.textContent = 'Green trough found \u2713 \u2014 now find a blue or red peak';
          else if (gotPeak && gotTrough) {
            done = true;
            goal.textContent = 'Peak and green trough explored \u2713';
            goal.style.color = 'var(--good)';
            goal.style.fontWeight = '600';
            ctx.record('speclab', { correct: true, attempts: 1 });
            await ctx.say('sp_done');
            if (!ctx.closed) ctx.continueBtn(chip);
          }
        }
      };

      slider.addEventListener('input', () => setNm(+slider.value));
      const offDrag = Kit.drag(R.plotDragHit, (pt) => {
        const nm = 400 + (pt.x - Sc.geo.GX0) / 3;
        setNm(nm);
      });
      ctx.onClose(offDrag);
    }
  });
  note('Chlorophyll a absorbs maximally in the blue and red regions of the visible spectrum, closely matching the peaks of the photosynthetic action spectrum.');

  /* ======================= 4. Chief vs Accessory Pigments ======================= */
  chapter('Chief and accessory pigments', 'Wider light capture and photo-protection');
  say('p1', (t) => {
    scene(R.spec, R.board, t + 0.1, 0.9);
    const h = A.text(140, 175, 'Chief pigment', { size: 46, color: C.yellow });
    const box = A.box(130, 205, 560, 155, '#1ED1A3', 4);
    const c1 = A.text(410, 272, 'Chlorophyll a', { size: 48, anchor: 'middle', color: '#5DF2CC' });
    const c2 = A.text(410, 328, 'bright / blue-green · core reaction driver', { size: 28, anchor: 'middle' });
    draw([h, box], t + 0.3, 0.5, 0.2);
    draw([c1, c2], t + W('p1', 'chief') - 0.5, 0.45, 0.25);
    keep.p = [h, box, c1, c2];
  });
  say('p2', (t) => {
    const h2 = A.text(830, 175, 'Accessory pigments', { size: 46, color: C.orange });
    const list = A.lines(850, 245, [
      '\u2022 Chlorophyll b  (yellow-green)',
      '\u2022 Xanthophylls  (yellow)',
      '\u2022 Carotenoids  (yellow to yellow-orange)',
    ], { size: 32, lh: 52 });
    draw(h2, t + W('p2', 'accessory') - 0.3);
    draw(list, t + 0.4, 0.4, 0.25);
    keep.p.push(h2, list);
  });
  say('p3', (t) => {
    const j1 = A.text(150, 480, 'Role 1: Absorb wider wavelengths & transfer energy \u2192 Chlorophyll a', { size: 36, color: C.green });
    const ar = A.arrow(835, 295, 702, 285, 0.12, C.yellow, 4);
    draw([ar, j1], t + W('p3', 'wider') - 0.2, 0.45, 0.25);
    keep.p.push(j1, ar);
  });
  say('p4', (t) => {
    const j2 = A.text(150, 560, 'Role 2: Shield Chlorophyll a from photo-oxidation', { size: 36, color: C.yellow });
    const au = A.text(150, 645, '(Autumn leaves turn yellow-orange when green chlorophyll breaks down first)', { size: 30, color: C.orange });
    draw(j2, t + W('p4', 'protect') - 0.1);
    draw(au, t + W('p4', 'autumn') - 0.2);
    keep.p.push(j2, au);
  });
  note('Chlorophyll a is the chief pigment; accessory pigments (chlorophyll b, xanthophylls, carotenoids) widen usable wavelengths and protect chlorophyll a from photo-oxidation.');

  say('g0', null, 0.2);
  B.sortGate({
    id: 'pigmentsort',
    kicker: 'Pigment teamwork',
    prompt: 'Does each card describe the chief pigment or accessory pigments?',
    bins: [
      { key: 'chief', label: 'Chief pigment (Chlorophyll a)' },
      { key: 'acc', label: 'Accessory pigments' },
    ],
    items: [
      { label: 'Bright or blue-green band on the chromatogram', bin: 'chief', fb: 'g_chf' },
      { label: 'Xanthophylls and carotenoids', bin: 'acc', fb: 'g_acc' },
      { label: 'Protects the reaction core from photo-oxidation', bin: 'acc', fb: 'g_acc' },
      { label: 'Chlorophyll b (yellow-green)', bin: 'acc', fb: 'g_acc' },
      { label: 'Primary pigment whose peaks match maximum photosynthesis', bin: 'chief', fb: 'g_chf' },
    ],
    ok: 'g_ok',
  });

  /* ======================= 5. Check yourself (3 NCERT MCQs) ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('q0', (t) => { erase(keep.p, t); }, 0.3);
  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 3 · NCERT Exercise 5', next: 'Next question',
    prompt: 'If a plant had a high concentration of chlorophyll b and other pigments, but lacked chlorophyll a, would it carry out photosynthesis?',
    options: [
      { label: 'Yes, chlorophyll b can completely replace chlorophyll a', fb: 'q1_rep' },
      { label: 'No, chlorophyll a is the chief pigment required to drive photosynthesis', correct: true },
      { label: 'Yes, using green wavelengths around 550 nm', fb: 'q1_grn' },
      { label: 'Yes, carotenoids would directly fix CO\u2082 into sugar', fb: 'q1_co2' }],
    ok: 'q1_ok',
  });
  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 3', next: 'Last question',
    prompt: 'In paper chromatography of leaf pigments, which colours correspond to chlorophyll a and chlorophyll b respectively?',
    options: [
      { label: 'Yellow-orange, and yellow-green', fb: 'q2_yo' },
      { label: 'Bright or blue-green, and yellow-green', correct: true },
      { label: 'Pure yellow, and bright blue-green', fb: 'q2_py' },
      { label: 'Deep red, and violet-blue', fb: 'q2_rv' }],
    ok: 'q2_ok',
  });
  B.mcqGate({
    id: 'q3', kicker: 'Question 3 of 3', next: 'Finish',
    prompt: 'Why do most plant leaves appear green to our eyes in white sunlight?',
    options: [
      { label: 'Pigments absorb green light around 550 nm more than any other colour', fb: 'q3_ab' },
      { label: 'Pigments absorb blue and red strongly while reflecting and transmitting green light', correct: true },
      { label: 'Starch granules inside the stroma glow bright green', fb: 'q3_st' },
      { label: 'Upper epidermal cells dye incoming light green', fb: 'q3_ep' }],
    ok: 'q3_ok',
  });

  /* ======================= 6. Wrap up ======================= */
  chapter('Why leaves wear green', 'And what comes next');
  say('w1', (t) => {
    const h = A.text(120, 175, 'Four pigments, one team', { size: 50, color: C.yellow });
    const u = A.line(120, 198, 635, 196, C.yellow);
    const lines = A.lines(140, 275, [
      '4 leaf pigments: Chl a, Chl b, xanthophylls, carotenoids.',
      'Blue & red light drive peak O\u2082 release; green is mostly reflected.',
      'Accessory pigments widen absorption & prevent photo-oxidation.',
    ], { size: 35, lh: 64 });
    draw([h, u], t + 0.2, 0.5, 0.3);
    draw(lines[0], t + W('w1', 'four') - 0.1);
    draw(lines[1], t + W('w1', 'blue') - 0.2);
    draw(lines[2], t + W('w1', 'shielding') - 0.4);
  });
  say('w2', (t) => {
    const nx = A.text(140, 535, 'Next: Photosystem I, Photosystem II, and the light reaction', { size: 36, color: C.green });
    draw(nx, t + W('w2', 'photosystem') - 0.2);
  }, 0.8);
  B.endGate({
    title: 'You can read a chromatogram and explain absorption vs action spectra',
    mission: 'Look at two different plants outside today \u2014 a young pale-green leaf and an older dark-green or yellowing leaf \u2014 and name which pigments dominate each shade.',
  });

  B.finish();
})();
