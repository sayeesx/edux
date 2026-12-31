/* 11.2 Early Experiments — lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-2',
    title: '11.2 Early Experiments',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 2 of 10',
    intro: 'How did scientists piece together photosynthesis? Relight Priestley\u2019s bell jar, watch Ingenhousz\u2019s bubbles and Engelmann\u2019s prism, and trace oxygen back to its true source with van Niel.',
    teacher: 'Ms. Asha',
    nextTitle: '11.3 Where Does Photosynthesis Take Place?',
    nextHref: '../ch03/index.html',
    nextLessonId: 'baba22af-3d88-401a-a228-56f164cf4ff0',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, keep } = B;

  /* ======================= 1. Where does the O2 come from? ======================= */
  chapter('The oxygen riddle', 'Which ingredient is split to release O\u2082?');
  hold(0.4);
  say('a1', (t) => {
    const y = 330;
    const co2 = A.text(170, y, 'CO\u2082', { size: 68 }), p1 = A.text(325, y, '+', { size: 58 }), h2o = A.text(395, y, 'H\u2082O', { size: 68 });
    const ar = A.arrow(585, y - 22, 875, y - 22, 0, C.yellow, 5);
    const sun = A.text(730, y - 55, 'sunlight', { size: 32, anchor: 'middle', color: C.yellow });
    const fd = A.text(915, y, 'food', { size: 62, color: C.green }), p2 = A.text(1095, y, '+', { size: 58 }), o2 = A.text(1165, y, 'O\u2082', { size: 68, color: C.blue });
    draw([co2, p1, h2o], t + W('a1', 'carbon'), 0.4, 0.25);
    draw([ar, sun], t + W('a1', 'sunlight') - 0.2, 0.45, 0.2);
    draw(fd, t + W('a1', 'food'));
    draw([p2, o2], t + W('a1', 'oxygen') - 0.2, 0.4, 0.2);
    keep.a1 = [co2, p1, h2o, ar, sun, fd, p2, o2];
  });
  say('a2', (t) => {
    const c1 = A.circle(235, 308, 92, 54, C.pink, 4), l1 = A.text(235, 420, 'has oxygen', { size: 30, anchor: 'middle', color: C.pink });
    const c2 = A.circle(465, 308, 92, 54, C.blue, 4), l2 = A.text(465, 420, 'has oxygen too', { size: 30, anchor: 'middle', color: C.blue });
    draw([c1, l1], t + W('a2', 'carbon'), 0.5, 0.3);
    draw([c2, l2], t + W('a2', 'water'), 0.5, 0.3);
    keep.a2 = [c1, l1, c2, l2];
  });
  say('a3', (t) => {
    const q1 = A.arrow(245, 445, 1185, 365, 0.18, C.yellow, 4);
    const q2 = A.arrow(475, 445, 1205, 365, 0.14, C.yellow, 4);
    const qm = A.text(800, 610, 'Which one is split to release O\u2082?', { size: 50, anchor: 'middle', color: C.yellow });
    draw([q1, q2], t + W('a3', 'releases'), 0.5, 0.3);
    draw(qm, t + W('a3', 'which'));
    keep.a3 = [q1, q2, qm];
  }, 0.2);
  B.pollGate({
    id: 'o2guess', kicker: 'Your opening guess',
    prompt: 'Where does the O\u2082 gas released by a green plant come from?',
    options: [
      { key: 'co2', label: 'From carbon dioxide (CO\u2082)', reply: 'p_co2' },
      { key: 'h2o', label: 'From water (H\u2082O)', reply: 'p_h2o' },
      { key: 'both', label: 'Half from CO\u2082 and half from H\u2082O', reply: 'p_both' },
      { key: 'air', label: 'From air passing through the leaf', reply: 'p_air' }],
  });

  /* ======================= 2. Priestley's bell jar (1770) ======================= */
  chapter('Priestley\u2019s bell jar (1770)', 'A candle, a mouse, and a mint plant');
  say('b1', (t) => {
    erase([keep.a1, keep.a2, keep.a3], t);
    scene(R.board, R.bell, t + 0.1, 0.9);
    tl.set(S.jar1, { flame: 1, mouse: 1, foul: 0 }, t);
    tl.set(S.jar2, { mint: 0, flame: 0, mouse: 0, fresh: 0 }, t);
    const h = A.text(430, 145, 'Joseph Priestley (1770)', { size: 38, anchor: 'middle', color: C.yellow });
    draw(h, t + W('b1', 'priestley') - 0.2);
    keep.b1 = [h];
  });
  say('b2', (t) => {
    tl.to(S.jar1, { flame: 0, mouse: 0, foul: 1, duration: 2.2, ease: 'power2.inOut' }, t + 0.4);
    const d1 = A.text(430, 730, 'flame dies · mouse suffocates ("damaged air")', { size: 30, anchor: 'middle', color: C.pink });
    draw(d1, t + W('b2', 'damage') - 0.4);
    keep.b2 = [d1];
  });
  say('b3', (t) => {
    erase(keep.b1, t);
    const m = A.text(765, 420, 'mint plant', { size: 30, anchor: 'middle', color: C.green });
    const ar = A.arrow(815, 435, 950, 480, -0.15, C.green, 4);
    draw([m, ar], t + W('b3', 'mint'), 0.45, 0.25);
    keep.b3 = [m, ar];
  }, 0.2);
  B.gate({
    id: 'belljar', label: 'Priestley\u2019s bell jar',
    open(ctx) {
      const chip = ctx.panel(
        '<span class="chip-step">1770 lab</span>' +
        '<button class="pill-btn" data-act="mint">1. Place mint plant</button>' +
        '<button class="pill-btn" data-act="light" disabled>2. Relight candle</button>',
        'chip wide'
      );
      const btnMint = chip.querySelector('[data-act="mint"]');
      const btnLight = chip.querySelector('[data-act="light"]');
      let hasMint = false, done = false;

      const placeMint = () => {
        if (hasMint || done) return;
        hasMint = true;
        btnMint.classList.add('is-on');
        btnMint.disabled = true;
        btnLight.disabled = false;
        gsap.to(keep.b3, { opacity: 0, duration: 0.3 });
        gsap.to(S.jar2, { mint: 1, fresh: 0.45, mouse: 0.45, duration: 0.9, ease: 'power2.out' });
        ctx.say('b_mint');
      };

      const relight = async () => {
        if (!hasMint || done) return;
        done = true;
        btnLight.classList.add('is-on');
        btnLight.disabled = true;
        ctx.record('belljar', { correct: true, attempts: 1 });
        gsap.to(S.jar2, { flame: 1, mouse: 1, fresh: 1, duration: 1.0, ease: 'power2.out' });
        await ctx.say('b_lit');
        if (!ctx.closed) ctx.continueBtn(chip);
      };

      btnMint.onclick = placeMint;
      btnLight.onclick = relight;
      const off1 = Kit.tap(R.hitMint, placeMint);
      const off2 = Kit.tap(R.hitCandle, () => { if (!hasMint) placeMint(); else relight(); });
      ctx.onClose(() => { off1(); off2(); });
    }
  });
  say('b4', (t) => {
    erase(keep.b3, t);
    tl.set(S.jar2, { mint: 1, flame: 1, mouse: 1, fresh: 1 }, t);
    const r1 = A.text(1110, 145, 'Mint restores the air', { size: 40, anchor: 'middle', color: C.green });
    const r2 = A.text(1110, 730, 'candle burns · mouse breathes (O\u2082 restored)', { size: 30, anchor: 'middle', color: C.green });
    draw(r1, t + W('b4', 'restore') - 0.3);
    draw(r2, t + W('b4', 'oxygen') - 0.4);
    keep.b4 = [r1, r2, keep.b2];
  });
  note('Priestley (1770): plants restore to the air whatever breathing animals and burning candles remove.');

  /* ======================= 3. Sunlight & green bodies (1779 & 1854) ======================= */
  chapter('Sunlight and green bodies', 'Ingenhousz (1779) and Julius von Sachs (1854)');
  say('i1', (t) => {
    erase(keep.b4, t);
    scene(R.bell, R.aqua, t + 0.1, 0.9);
    tl.set(S.aqua, { sun: 0, bubbles: 0, drift: 0, sachs: 0, starch: 0 }, t);
    const h = A.text(540, 145, 'Jan Ingenhousz (1779)', { size: 40, anchor: 'middle', color: C.yellow });
    draw(h, t + W('i1', 'ingenhousz') - 0.2);
    keep.i1 = [h];
  });
  say('i2', (t) => {
    tl.to(S.aqua, { sun: 1, duration: 1.0, ease: 'power2.out' }, t + 0.4);
    tl.to(S.aqua, { bubbles: 1, duration: 0.8 }, t + W('i2', 'bubbles') - 0.3);
    tl.fromTo(S.aqua, { drift: 0 }, { drift: 1, duration: 5.5, ease: 'none' }, t + W('i2', 'bubbles') - 0.3);
    const l1 = A.text(540, 212, 'bright sunlight + green parts \u2192 O\u2082 bubbles', { size: 30, anchor: 'middle', color: C.blue });
    const l2 = A.text(540, 738, 'aquatic plant (no bubbles in the dark)', { size: 28, anchor: 'middle' });
    draw(l1, t + W('i2', 'bubbles'));
    draw(l2, t + W('i2', 'dark'));
    keep.i2 = [l1, l2];
  });
  say('i3', (t) => {
    tl.to(S.aqua, { sachs: 1, duration: 0.9, ease: 'power2.out' }, t + 0.2);
    tl.to(S.aqua, { starch: 1, duration: 1.4, ease: 'power1.inOut' }, t + W('i3', 'starch') - 0.5);
  });
  say('i4', (t) => {
    const ar = A.arrow(905, 345, 1042, 338, -0.1, C.green, 4);
    const lb = A.text(895, 345, 'chloroplast', { size: 30, anchor: 'end', color: C.green });
    draw([lb, ar], t + W('i4', 'chloroplasts') - 0.6, 0.45, 0.2);
    keep.i4 = [lb, ar, keep.i1, keep.i2];
  });
  note('Ingenhousz (1779) proved only green parts in sunlight release O\u2082; Sachs (1854) showed glucose is made in green bodies and stored as starch.');

  /* ======================= 4. Engelmann & van Niel (1882 & 1931) ======================= */
  chapter('A prism and a bacterium', 'Engelmann (1882) and van Niel (1931)');
  say('e1', (t) => {
    erase(keep.i4, t);
    scene(R.aqua, R.prism, t + 0.1, 0.9);
    tl.set(S.prism, { cluster: 0, curve: 0 }, t);
    const h = A.text(950, 125, 'T. W. Engelmann (1882)', { size: 42, anchor: 'middle', color: C.yellow });
    draw(h, t + W('e1', 'engelmann') - 0.2);
    keep.e1 = [h];
  });
  say('e2', (t) => {
    const p = A.text(255, 252, 'prism', { size: 30, anchor: 'middle' });
    const b = A.text(950, 210, 'suspension of aerobic bacteria', { size: 30, anchor: 'middle', color: C.chalk });
    draw(p, t + W('e2', 'prism'));
    draw(b, t + W('e2', 'bacteria') - 0.4);
    keep.e2 = [p, b];
  });
  say('e3', (t) => {
    erase(keep.e2[1], t + 0.5);
    tl.to(S.prism, { cluster: 1, duration: 2.6, ease: 'power2.inOut' }, t + W('e3', 'gather') - 0.2);
    tl.to(S.prism, { curve: 1, duration: 1.8, ease: 'power1.inOut' }, t + W('e3', 'action') - 0.5);
    const bl = A.text(575, 228, 'dense in blue', { size: 30, anchor: 'middle', color: C.blue });
    const rd = A.text(1335, 238, 'dense in red', { size: 30, anchor: 'middle', color: C.pink });
    const ac = A.text(950, 365, 'first action spectrum', { size: 34, anchor: 'middle', color: C.yellow });
    draw(bl, t + W('e3', 'blue'));
    draw(rd, t + W('e3', 'red'));
    draw(ac, t + W('e3', 'action'));
    keep.e3 = [keep.e1, keep.e2[0], bl, rd, ac];
  });
  note('Engelmann (1882) split light with a prism onto Cladophora with aerobic bacteria, revealing maximum O\u2082 evolution in blue and red light.');

  say('v1', (t) => {
    erase(keep.e3, t);
    scene(R.prism, R.board, t + 0.1, 0.9);
    const h = A.text(120, 145, 'Cornelius van Niel (1931)', { size: 46, color: C.yellow });
    const sub = A.text(120, 200, 'Purple & green sulphur bacteria vs green plants', { size: 32, color: C.green });
    draw(h, t + W('v1', 'niel') - 0.3);
    draw(sub, t + W('v1', 'sulphur') - 0.3);
    keep.v = [h, sub];
  });
  say('v2', (t) => {
    const r1 = A.text(140, 290, 'Sulphur bacteria:', { size: 34, color: C.pink });
    const e1 = A.text(470, 290, '2H\u2082S  +  CO\u2082', { size: 44 });
    draw(r1, t + 0.2);
    draw(e1, t + W('v2', 'sulphide') - 0.2);
    keep.v.push(r1, e1);
  });
  say('v3', (t) => {
    const a1 = A.arrow(775, 276, 915, 276, 0, C.yellow, 4);
    const p1 = A.text(945, 290, '2S  +  (CH\u2082O)  +  H\u2082O   (no O\u2082)', { size: 40, color: C.pink });
    const gen = A.box(130, 335, 1320, 95, C.yellow, 3);
    const geq = A.text(790, 397, 'General equation:   2H\u2082A  +  CO\u2082   \u2192   2A  +  CH\u2082O  +  H\u2082O', { size: 42, anchor: 'middle', color: C.yellow });
    draw([a1, p1], t + W('v3', 'sulphur') - 0.3, 0.45, 0.25);
    draw([gen, geq], t + W('v3', 'pattern'), 0.55, 0.3);
    keep.v.push(a1, p1, gen, geq);
  });
  say('v4', (t) => {
    const r2 = A.text(140, 505, 'Green plants:', { size: 34, color: C.green });
    const e2 = A.text(470, 505, '2H\u2082O  +  CO\u2082   \u2192   O\u2082  +  (CH\u2082O)  +  H\u2082O', { size: 42, color: C.blue });
    const ar = A.arrow(530, 520, 868, 520, 0.25, C.blue, 4);
    const tag = A.text(700, 580, 'O\u2082 comes from H\u2082O, not CO\u2082', { size: 34, anchor: 'middle', color: C.blue });
    draw([r2, e2], t + W('v4', 'green') - 0.2, 0.45, 0.3);
    draw([ar, tag], t + W('v4', 'water') - 0.2, 0.5, 0.25);
    keep.v.push(r2, e2, ar, tag);
  });
  say('v5', (t) => {
    const bal = A.text(800, 685, '6CO\u2082  +  12H\u2082O   \u2192   C\u2086H\u2081\u2082O\u2086  +  6H\u2082O  +  6O\u2082', { size: 48, anchor: 'middle', color: C.yellow });
    const ul = A.line(210, 706, 1390, 704, C.yellow, 3);
    draw([bal, ul], t + W('v5', 'six'), 0.6, 0.4);
    keep.v.push(bal, ul);
  });
  note('Van Niel (1931) proved O\u2082 evolved by green plants comes from H\u2082O (not CO\u2082), giving 6CO\u2082 + 12H\u2082O \u2192 C\u2086H\u2081\u2082O\u2086 + 6H\u2082O + 6O\u2082.');

  say('o0', null, 0.2);
  B.orderGate({
    id: 'timeline',
    kicker: 'Chronological order',
    prompt: 'Order these four photosynthesis milestones from earliest to latest',
    firstLabel: '1770 · earliest',
    lastLabel: '1931 · latest',
    shuffle: [2, 0, 3, 1],
    items: [
      { label: 'Priestley (1770)', html: '<b>Priestley</b><span>Mint plant restores air in a bell jar</span>' },
      { label: 'Ingenhousz (1779)', html: '<b>Ingenhousz</b><span>Only green parts in sunlight release O\u2082</span>' },
      { label: 'Engelmann (1882)', html: '<b>Engelmann</b><span>Prism + bacteria show blue &amp; red peaks</span>' },
      { label: 'van Niel (1931)', html: '<b>van Niel</b><span>Sulphur bacteria prove O\u2082 comes from H\u2082O</span>' },
    ],
    ok: 'o_ok',
    retry: 'o_retry',
  });

  /* ======================= 5. Check yourself ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('c0', (t) => { erase(keep.v, t); }, 0.3);
  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 3', next: 'Next question',
    prompt: 'When purple and green sulphur bacteria perform photosynthesis using H\u2082S instead of H\u2082O, what is released?',
    options: [
      { label: 'Molecular oxygen (O\u2082)', fb: 'q1_o2' },
      { label: 'Sulphur or sulphate, with no O\u2082 evolved', correct: true },
      { label: 'Carbon monoxide gas', fb: 'q1_co' },
      { label: 'Methane gas', fb: 'q1_ch4' }],
    ok: 'q1_ok',
  });
  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 3', next: 'Last question',
    prompt: 'Why did T. W. Engelmann use aerobic bacteria around the prism-lit Cladophora filament?',
    options: [
      { label: 'To supply carbon dioxide to the algal cells', fb: 'q2_co2' },
      { label: 'To detect the sites where O\u2082 was evolving fastest', correct: true },
      { label: 'To absorb green wavelengths that the alga rejected', fb: 'q2_grn' },
      { label: 'To break down starch stored inside chloroplasts', fb: 'q2_st' }],
    ok: 'q2_ok',
  });
  B.mcqGate({
    id: 'q3', kicker: 'Question 3 of 3', next: 'Finish',
    prompt: 'Why are 12 molecules of H\u2082O written as reactants in the balanced equation for photosynthesis?',
    options: [
      { label: 'Half the water evaporates from stomata before reacting', fb: 'q3_ev' },
      { label: 'All 6 molecules of O\u2082 come from water, requiring 12 H\u2082O', correct: true },
      { label: 'One glucose molecule contains twelve oxygen atoms', fb: 'q3_gl' },
      { label: 'Green plants split equal amounts of H\u2082O and H\u2082S', fb: 'q3_h2s' }],
    ok: 'q3_ok',
  });

  /* ======================= 6. Wrap up ======================= */
  chapter('What the pioneers proved', 'And where we go next');
  say('w1', (t) => {
    const h = A.text(120, 170, 'Two centuries of clues', { size: 50, color: C.yellow });
    const u = A.line(120, 192, 595, 190, C.yellow);
    const lines = A.lines(140, 265, [
      '1770 Priestley: plants restore oxygen to air.',
      '1779 Ingenhousz: only green parts in sunlight release O\u2082.',
      '1854 Sachs: glucose made in chloroplasts, stored as starch.',
      '1882 Engelmann: blue and red light drive photosynthesis.',
      '1931 van Niel: O\u2082 comes from H\u2082O, not CO\u2082.',
    ], { size: 34, lh: 56 });
    draw([h, u], t + 0.2, 0.5, 0.3);
    draw(lines[0], t + W('w1', 'restore') - 0.3);
    draw(lines[1], t + W('w1', 'sunlight') - 0.3);
    draw(lines[2], t + W('w1', 'starch') - 0.4);
    draw(lines[3], t + W('w1', 'blue') - 0.2);
    draw(lines[4], t + W('w1', 'water') - 0.4);
  });
  say('w2', (t) => {
    const nx = A.text(140, 610, 'Next: inside the chloroplast \u2014 grana and stroma', { size: 36, color: C.green });
    draw(nx, t + W('w2', 'chloroplast') - 0.3);
  }, 0.8);
  B.endGate({
    title: 'You traced every clue behind the photosynthesis equation',
    mission: 'Quick self-test tonight: write the balanced photosynthesis equation from memory and draw an arrow showing which reactant supplies the 6O\u2082.',
  });

  B.finish();
})();
