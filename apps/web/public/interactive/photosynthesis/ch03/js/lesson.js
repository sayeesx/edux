/* 11.3 Where Does Photosynthesis Take Place? — lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-3',
    title: '11.3 Where Does Photosynthesis Take Place?',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 3 of 10',
    intro: 'Step inside a mesophyll cell to steer chloroplasts through morning and noon light, then open a chloroplast cutaway to see how grana and stroma divide the work.',
    teacher: 'Ms. Asha',
    nextTitle: '11.4 Pigments in Photosynthesis',
    nextHref: '../ch04/index.html',
    nextLessonId: '45ca6674-32b9-4c58-88b1-c9ebf41da949',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, keep } = B;

  /* ======================= 1. Hook: Moving chloroplasts ======================= */
  chapter('Inside a green leaf', 'Why chloroplasts refuse to sit still');
  hold(0.4);
  say('a1', (t) => {
    const h = A.text(140, 210, 'Where photosynthesis happens', { size: 48, color: C.yellow });
    const l1 = A.text(160, 295, '\u2022 green leaves', { size: 38, color: C.green });
    const l2 = A.text(160, 355, '\u2022 young green stems & green sepals', { size: 38, color: C.green });
    draw(h, t + 0.2);
    draw(l1, t + W('a1', 'leaves') - 0.2);
    draw(l2, t + W('a1', 'stem') - 0.4);
    keep.a1 = [h, l1, l2];
  });
  say('a2', (t) => {
    const box = A.box(850, 215, 600, 250, C.green, 4);
    const m1 = A.text(1150, 285, 'Mesophyll cell', { size: 42, anchor: 'middle', color: C.green });
    const m2 = A.text(1150, 355, '20 to 40 chloroplasts', { size: 38, anchor: 'middle', color: C.chalk });
    const dots = [960, 1035, 1110, 1185, 1260, 1335].map((x) => A.circle(x, 415, 22, 11, C.green, 3));
    draw([box, m1], t + W('a2', 'mesophyll') - 0.2, 0.5, 0.25);
    draw([m2, dots], t + W('a2', 'twenty') - 0.2, 0.35, 0.1);
    keep.a2 = [box, m1, m2, dots];
  });
  say('a3', (t) => {
    const q = A.text(800, 595, 'Why do chloroplasts move around during the day?', { size: 48, anchor: 'middle', color: C.yellow });
    draw(q, t + W('a3', 'why'));
    keep.a3 = [q];
  }, 0.2);
  B.pollGate({
    id: 'moveguess', kicker: 'Your first guess',
    prompt: 'Why aren\u2019t chloroplasts glued still inside a mesophyll cell?',
    options: [
      { key: 'light', label: 'They turn to catch dim light, and duck sideways in harsh sun', reply: 'p_light' },
      { key: 'stir', label: 'They swim to stir CO\u2082 and water through the cell', reply: 'p_stir' },
      { key: 'rand', label: 'They drift randomly with no fixed pattern', reply: 'p_rand' },
      { key: 'div', label: 'They move only when the leaf cell divides', reply: 'p_div' }],
  });

  /* ======================= 2. Mesophyll & Chloroplast Alignment Lab ======================= */
  chapter('Steering with the sun', 'Chloroplast alignment in mesophyll cells');
  say('m1', (t) => {
    erase([keep.a1, keep.a2, keep.a3], t);
    scene(R.board, R.meso, t + 0.1, 0.9);
    tl.set(S.meso, { light: 14 }, t);
  });
  say('m2', (t) => {
    tl.to(S.meso, { light: 10, duration: 1.0 }, t);
    const p1 = A.text(800, 736, 'Dim light: flat & parallel to top/bottom walls \u2192 maximum capture', { size: 30, anchor: 'middle', color: C.blue });
    draw(p1, t + W('m2', 'parallel') - 0.2);
    keep.m2 = [p1];
  });
  say('m3', (t) => {
    erase(keep.m2, t);
    tl.to(S.meso, { light: 48, duration: 1.2, ease: 'power2.inOut' }, t + 0.4);
  }, 0.2);
  B.gate({
    id: 'alignlab', label: 'Chloroplast alignment lab',
    open(ctx) {
      const chip = ctx.panel(
        '<span class="chip-step">Light lab</span>' +
        '<div class="ctrl"><label for="sunSlider">Sunlight</label>' +
        '<input id="sunSlider" class="range" type="range" min="0" max="100" value="48">' +
        '<output id="sunVal">48%</output></div>' +
        '<span id="alignCheck" style="font-size:20px;font-weight:400;color:var(--ink-2)">Explore dim (&lt;20%) and blazing (&gt;80%)</span>',
        'chip wide'
      );
      const slider = chip.querySelector('#sunSlider');
      const out = chip.querySelector('#sunVal');
      const status = chip.querySelector('#alignCheck');
      let seenDim = false, seenBright = false, done = false;

      const update = async () => {
        const v = +slider.value;
        S.meso.light = v;
        out.textContent = v + '%';
        if (v <= 22) seenDim = true;
        if (v >= 78) seenBright = true;

        if (!done) {
          if (seenDim && !seenBright) status.textContent = 'Dim seen \u2713 \u2014 now try blazing noon (>80%)';
          else if (!seenDim && seenBright) status.textContent = 'Noon seen \u2713 \u2014 now try dim morning (<20%)';
          else if (seenDim && seenBright) {
            done = true;
            status.textContent = 'Both alignments explored \u2713';
            status.style.color = 'var(--good)';
            status.style.fontWeight = '600';
            ctx.record('alignlab', { correct: true, attempts: 1 });
            await ctx.say('m_done');
            if (!ctx.closed) ctx.continueBtn(chip);
          }
        }
      };
      slider.addEventListener('input', update);
    }
  });
  say('m4', (t) => {
    tl.to(S.meso, { light: 92, duration: 1.0, ease: 'power2.out' }, t);
    const p2 = A.text(800, 736, 'Intense light: aligned along side walls \u2192 avoids photo-oxidation', { size: 30, anchor: 'middle', color: C.yellow });
    draw(p2, t + W('m4', 'lateral') - 0.3);
    keep.m4 = [p2];
  });
  note('Chloroplasts align parallel to incident walls in dim light for maximum capture, and along lateral side walls in intense light to prevent photo-oxidation.');

  /* ======================= 3. Chloroplast Cutaway (Fig. 11.2) ======================= */
  chapter('Inside a chloroplast', 'Membranes, grana, lamellae, and stroma');
  say('c1', (t) => {
    erase(keep.m4, t);
    scene(R.meso, R.chloro, t + 0.1, 0.9);
    tl.set(S.chloro, { memGlow: 0, stromaGlow: 0, lightBadge: 0, carbonBadge: 0 }, t);
    const h = A.text(800, 118, 'Sectional view of a chloroplast (Fig. 11.2)', { size: 42, anchor: 'middle', color: C.yellow });
    const om = A.text(225, 225, 'outer membrane', { size: 28 }), oa = A.arrow(355, 235, 445, 286, -0.1);
    const im = A.text(195, 290, 'inner membrane (less permeable)', { size: 26 }), ia = A.arrow(410, 302, 468, 326, -0.08);
    draw(h, t + 0.2);
    draw([om, oa], t + W('c1', 'outer') - 0.1, 0.4, 0.2);
    draw([im, ia], t + W('c1', 'inner') - 0.2, 0.4, 0.2);
    keep.c = [h, om, oa, im, ia];
  });
  say('c2', (t) => {
    const st = A.text(1355, 245, 'stroma (fluid matrix)', { size: 30, anchor: 'middle', color: C.green });
    const sa = A.arrow(1290, 260, 1170, 345, 0.12, C.green);
    draw([st, sa], t + W('c2', 'stroma') - 0.2, 0.45, 0.2);
    keep.c.push(st, sa);
  });
  say('c3', (t) => {
    const gr = A.text(390, 695, 'granum (thylakoid stack)', { size: 30, anchor: 'middle', color: C.green });
    const ga = A.arrow(415, 662, 452, 535, -0.1, C.green);
    const sl = A.text(805, 700, 'stroma lamellae', { size: 30, anchor: 'middle', color: C.yellow });
    const sla = A.arrow(805, 666, 805, 498, 0, C.yellow);
    draw([gr, ga], t + W('c3', 'grana') - 0.4, 0.45, 0.2);
    draw([sl, sla], t + W('c3', 'lamellae') - 0.3, 0.45, 0.2);
    keep.c.push(gr, ga, sl, sla);
  });
  say('c4', (t) => {
    const sg = A.text(565, 642, 'starch granule', { size: 26, anchor: 'middle' }), sga = A.arrow(565, 614, 565, 582, 0);
    const ld = A.text(805, 212, 'lipid droplet', { size: 26, anchor: 'middle', color: C.orange }), lda = A.arrow(805, 224, 805, 324, 0, C.orange);
    const rb = A.text(1245, 685, '70S ribosomes', { size: 28, anchor: 'middle' }), rba = A.arrow(1170, 660, 1058, 562, 0.1);
    draw([sg, sga], t + W('c4', 'starch') - 0.2, 0.4, 0.15);
    draw([ld, lda], t + W('c4', 'lipid') - 0.2, 0.4, 0.15);
    draw([rb, rba], t + W('c4', 'ribosomes') - 0.4, 0.4, 0.15);
    keep.c.push(sg, sga, ld, lda, rb, rba);
  });
  note('A chloroplast has double membranes enclosing grana (thylakoid stacks), connecting stroma lamellae, and the fluid stroma with starch grains, lipid droplets, and 70S ribosomes.');

  /* ======================= 4. Division of Labour ======================= */
  chapter('Division of labour', 'Light reactions vs carbon ("dark") reactions');
  say('d1', (t) => {
    erase(keep.c, t);
    const h = A.text(800, 122, 'Division of labour inside the chloroplast', { size: 44, anchor: 'middle', color: C.yellow });
    draw(h, t + W('d1', 'division') - 0.2);
    keep.d = [h];
  });
  say('d2', (t) => {
    tl.to(S.chloro, { memGlow: 1, lightBadge: 1, duration: 0.9, ease: 'power2.out' }, t + 0.3);
    const l1 = A.text(260, 195, '1. Membrane system: Light reactions', { size: 32, color: C.yellow });
    const l2 = A.text(285, 238, 'traps light \u2192 makes ATP + NADPH', { size: 28, color: C.chalk });
    draw(l1, t + W('d2', 'membrane'));
    draw(l2, t + W('d2', 'synthesis') - 0.2);
    keep.d.push(l1, l2);
  });
  say('d3', (t) => {
    tl.to(S.chloro, { memGlow: 0.35, stromaGlow: 1, carbonBadge: 1, duration: 0.9, ease: 'power2.out' }, t + 0.3);
    const ar = A.arrow(770, 348, 845, 532, 0.16, C.yellow, 4);
    const s1 = A.text(980, 195, '2. Stroma: Carbon reactions', { size: 32, color: C.green });
    const s2 = A.text(1005, 238, 'enzymes + CO\u2082 \u2192 sugar \u2192 starch', { size: 28, color: C.chalk });
    draw(s1, t + W('d3', 'stroma') - 0.1);
    draw([ar, s2], t + W('d3', 'sugar') - 0.3, 0.45, 0.25);
    keep.d.push(ar, s1, s2);
  });
  say('d4', (t) => {
    erase(keep.d, t);
    scene(R.chloro, R.board, t + 0.1, 0.9);
    const h = A.text(800, 195, 'Why "dark reaction" is a tricky name', { size: 48, anchor: 'middle', color: C.yellow });
    const bad = A.text(310, 330, '"Happens in the dark"', { size: 42, color: C.pink });
    const cr = A.cross(245, 316, 22, C.pink);
    draw(h, t + 0.2);
    draw([bad, cr], t + W('d4', 'darkness') - 0.3, 0.45, 0.2);
    keep.d4 = [h, bad, cr];
  });
  say('d5', (t) => {
    const tk = A.tick(245, 446, 22, C.green);
    const gd = A.text(310, 460, 'Not directly light-driven, YET depends on', { size: 40, color: C.green });
    const gd2 = A.text(310, 520, 'ATP and NADPH from the light reactions', { size: 42, color: C.yellow });
    const box = A.box(195, 585, 1210, 95, C.chalk, 3);
    const fl = A.text(800, 646, 'Light  \u2192  Grana (ATP + NADPH)  \u2192  Stroma (CO\u2082 \u2192 Sugar)', { size: 38, anchor: 'middle', color: C.chalk });
    draw([tk, gd], t + W('d5', 'directly') - 0.3, 0.45, 0.2);
    draw(gd2, t + W('d5', 'products'));
    draw([box, fl], t + W('d5', 'switch') - 0.2, 0.5, 0.25);
    keep.d5 = [tk, gd, gd2, box, fl, keep.d4];
  });
  note('Division of labour: the membrane system traps light to make ATP and NADPH (light reactions); stroma enzymes use ATP and NADPH to reduce CO\u2082 into sugar.');
  note('"Dark reactions" do NOT occur in darkness \u2014 they depend on ATP and NADPH supplied by the light reactions.');

  say('s0', null, 0.2);
  B.sortGate({
    id: 'chlorosort',
    kicker: 'Division of labour',
    prompt: 'Where inside the chloroplast does each structure or job belong?',
    bins: [
      { key: 'mem', label: 'Membrane system (Grana & Lamellae)' },
      { key: 'str', label: 'Stroma (Fluid matrix)' },
    ],
    items: [
      { label: 'Trapping light energy', bin: 'mem', fb: 's_mem' },
      { label: 'Enzymatic synthesis of sugar from CO\u2082', bin: 'str', fb: 's_str' },
      { label: 'Stacks of thylakoid discs', bin: 'mem', fb: 's_mem' },
      { label: 'Synthesis of ATP and NADPH', bin: 'mem', fb: 's_atp' },
      { label: 'Starch granules and 70S ribosomes', bin: 'str', fb: 's_rib' },
      { label: 'Membranous tubules linking different grana', bin: 'mem', fb: 's_mem' },
    ],
    ok: 's_ok',
  });

  /* ======================= 5. Check yourself ======================= */
  chapter('Check yourself', 'Two NCERT questions');
  say('q0', (t) => { erase(keep.d5, t); }, 0.3);
  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 2', next: 'Next question',
    prompt: 'Why should "dark reactions" NOT be construed to mean that they occur in darkness?',
    options: [
      { label: 'Because stroma enzymes directly absorb green wavelengths', fb: 'q1_grn' },
      { label: 'Because they depend on ATP and NADPH from the light reactions', correct: true },
      { label: 'Because the stroma dissolves as soon as night falls', fb: 'q1_dis' },
      { label: 'Because stomata close permanently in darkness', fb: 'q1_sto' }],
    ok: 'q1_ok',
  });
  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 2', next: 'Finish',
    prompt: 'Under intense midday sunlight, how do chloroplasts align inside mesophyll cells?',
    options: [
      { label: 'Flat along the top wall, parallel to the leaf surface', fb: 'q2_par' },
      { label: 'Along the lateral side walls, parallel to the incoming beam', correct: true },
      { label: 'Inside the transparent upper epidermal cells', fb: 'q2_epi' },
      { label: 'Clustered inside the central vacuole', fb: 'q2_vac' }],
    ok: 'q2_ok',
  });

  /* ======================= 6. Wrap up ======================= */
  chapter('The solar factory', 'And what comes next');
  say('w1', (t) => {
    const h = A.text(120, 175, 'Inside the chloroplast', { size: 50, color: C.yellow });
    const u = A.line(120, 198, 610, 196, C.yellow);
    const lines = A.lines(140, 275, [
      'Mesophyll chloroplasts align with light intensity.',
      'Grana + stroma lamellae trap light \u2192 ATP + NADPH.',
      'Stroma enzymes use ATP + NADPH to fix CO\u2082 into sugar.',
    ], { size: 36, lh: 64 });
    draw([h, u], t + 0.2, 0.5, 0.3);
    draw(lines[0], t + W('w1', 'mesophyll') - 0.1);
    draw(lines[1], t + W('w1', 'grana') - 0.2);
    draw(lines[2], t + W('w1', 'stroma') - 0.2);
  });
  say('w2', (t) => {
    const nx = A.text(140, 535, 'Next: four pigments hiding inside one green leaf', { size: 36, color: C.green });
    draw(nx, t + W('w2', 'four') - 0.3);
  }, 0.8);
  B.endGate({
    title: 'You know how a chloroplast divides the work of photosynthesis',
    mission: 'Sketch a quick oval chloroplast from memory and label 5 parts: outer membrane, inner membrane, granum, stroma lamellae, and stroma.',
  });

  B.finish();
})();
