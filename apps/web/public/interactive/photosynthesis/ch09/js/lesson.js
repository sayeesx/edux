/* 11.9 Photorespiration & C3 vs C4 Plants — the lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-9',
    title: '11.9 Photorespiration & C3 vs C4 Plants',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 9 of 10',
    intro: 'Why does RuBisCO — the most abundant enzyme on Earth — sometimes grab oxygen instead of carbon dioxide, wasting ATP and carbon? Ms. Asha unpacks photorespiration and pits C3 wheat against C4 maize.',
    teacher: 'Ms. Asha',
    nextTitle: '11.10 Factors Affecting Photosynthesis',
    nextHref: '../ch10/index.html',
    nextLessonId: '35323a91-3e27-4ec8-8b39-6f6292d62919',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. An enzyme with a split personality ======================= */
  chapter('RuBisCO\u2019s double name', 'The most abundant enzyme on Earth');
  hold(0.4);
  say('a1', (t) => {
    const badge = A.text(800, 195, '#1 most abundant enzyme on Earth', { size: 36, color: C.yellow, anchor: 'middle' });
    const big = A.text(800, 310, 'RuBisCO', { size: 84, color: C.chalk, anchor: 'middle' });
    draw(badge, t + 0.2);
    draw(big, t + W('a1', 'rubisco') - 0.2);
    keep.a1 = [badge, big];
  });
  say('a2', (t) => {
    const sub = A.text(800, 385, 'fixes CO\u2082 \u2192 sugar in every plant & green alga', { size: 32, color: C.green, anchor: 'middle' });
    draw(sub, t + W('a2', 'sugar') - 0.5);
    keep.a1.push(sub);
  });
  say('a3', (t) => {
    const full = A.text(800, 485, 'RuBP  carboxylase - oxygenase', { size: 50, color: C.yellow, anchor: 'middle' });
    const uCarb = A.line(585, 505, 860, 505, C.green, 4);
    const lCarb = A.text(720, 558, 'binds CO\u2082', { size: 32, color: C.green, anchor: 'middle' });
    const uOxy = A.line(900, 505, 1145, 505, C.pink, 4);
    const lOxy = A.text(1022, 558, 'binds O\u2082 !', { size: 32, color: C.pink, anchor: 'middle' });
    draw(full, t + W('a3', 'carboxylase') - 0.3);
    draw([uCarb, lCarb], t + W('a3', 'carboxylase', 2) - 0.1, 0.4, 0.2);
    draw([uOxy, lOxy], t + W('a3', 'oxygenase', 2) - 0.1, 0.4, 0.2);
    keep.a3 = [full, uCarb, lCarb, uOxy, lOxy];
  });
  say('a4', (t) => {
    const q = A.text(800, 655, 'Why would a sugar-making enzyme bind oxygen too?', { size: 36, color: C.chalk, anchor: 'middle' });
    draw(q, t + W('a4', 'why'));
    keep.a3.push(q);
  });
  say('a5', null, 0.2);

  B.pollGate({
    id: 'predict',
    kicker: 'Your first guess',
    prompt: 'Why does RuBisCO — a sugar-making enzyme — also have an appetite for oxygen (O\u2082)?',
    options: [
      { key: 'relic', label: 'It evolved when ancient Earth had almost no O\u2082 in the air', reply: 'p_relic' },
      { key: 'resp', label: 'It helps the chloroplast make extra ATP like mitochondria do', reply: 'p_resp' },
      { key: 'cool', label: 'Binding O\u2082 cools the leaf down and builds extra starch', reply: 'p_cool' },
      { key: 'mist', label: 'O\u2082 and CO\u2082 compete for the exact same active-site pocket', reply: 'p_mist' },
    ],
    next: 'Zoom into RuBisCO',
  });

  /* ======================= 2. Competition & Photorespiration ======================= */
  chapter('Photorespiration', 'When oxygen hijacks RuBisCO in C3 plants');
  say('r1', (t) => {
    erase([keep.a1, keep.a3], t);
    scene(R.board, R.active, t + 0.1, 1);
    tl.set(S.enz, { o2Win: 0 }, t);
    tl.set([R.carbFork, R.oxyFork, R.wasteBox], { opacity: 0 }, t);
  });
  say('r2', (t) => {
    const comp = A.text(475, 130, 'Competitive binding: CO\u2082 vs O\u2082 at one active site', { size: 36, color: C.yellow, anchor: 'middle' });
    const aff = A.text(475, 174, '(Higher affinity for CO\u2082 when CO\u2082 \u2248 O\u2082)', { size: 27, color: C.green, anchor: 'middle' });
    draw(comp, t + W('r2', 'compete'));
    draw(aff, t + W('r2', 'affinity') - 0.3);
    keep.r2 = [comp, aff];
  });
  say('r3', (t) => {
    const rel = A.text(475, 695, 'Relative [CO\u2082] : [O\u2082] decides the winner', { size: 31, color: C.yellow, anchor: 'middle' });
    draw(rel, t + W('r3', 'relative'));
    keep.r2.push(rel);
  });
  say('r4', (t) => {
    show(R.carbFork, t + W('r4', 'binds'), 0.6);
  });
  say('r5', (t) => {
    tl.to(S.enz, { o2Win: 1, duration: 2.0, ease: 'power2.inOut' }, t + W('r5', 'closes'));
  });
  say('r6', (t) => {
    show(R.oxyFork, t + W('r6', 'wins'), 0.6);
  });
  say('r7', (t) => {
    show(R.wasteBox, t + W('r7', 'balance'), 0.6);
  });
  note('RuBisCO\u2019s active site binds both CO\u2082 and O\u2082 competitively; relative concentration of O\u2082 vs CO\u2082 determines which binds.');
  note('In photorespiration (C\u2083 plants), O\u2082 + RuBP (5C) forms 1 PGA (3C) + 1 Phosphoglycolate (2C). It makes NO sugar, NO ATP, and NO NADPH — instead it spends ATP and loses CO\u2082.');

  /* ======================= 3. How C4 escapes + Heat Stress Lab ======================= */
  chapter('Why C4 escapes photorespiration', 'Test Wheat (C3) vs Maize (C4) under heat stress');
  say('s1', (t) => {
    erase(keep.r2, t);
    scene(R.active, R.stress, t + 0.15, 1);
    tl.set(S.lab, { isC4: 0, heat: 0.78 }, t);
  });
  say('s2', (t) => {
    tl.to(S.lab, { isC4: 1, duration: 0.4 }, t + W('s2', 'pepcase') - 0.2);
  });
  say('s3', (t) => {
    tl.to(S.lab, { heat: 0.25, duration: 0.9 }, t + 0.4);
    tl.to(S.lab, { heat: 0.85, duration: 1.4 }, t + W('s3', 'flood'));
  }, 0.2);

  B.gate({
    id: 'stresslab',
    label: 'C3 vs C4 Heat Lab',
    open(ctx) {
      S.lab.isC4 = 0;
      S.lab.heat = 0.2;
      let sawHotC3 = false, sawHotC4 = false, done = false;

      const chip = ctx.panel(
        `<span class="chip-step">Heat Lab</span>
         <button class="pill-btn is-on" data-p="0">Wheat (C\u2083)</button>
         <button class="pill-btn" data-p="1">Maize (C\u2084)</button>
         <div class="ctrl">
           <label for="heatRng">Leaf Heat</label>
           <input id="heatRng" class="range" type="range" min="0" max="100" value="20" style="width:220px">
           <output id="heatOut">26\u00b0C</output>
         </div>
         <span id="labGoal" style="font-size:19px;font-weight:400;color:var(--ink-2)">Push above 38\u00b0C on both Wheat &amp; Maize</span>`,
        'chip wide'
      );

      const btns = [...chip.querySelectorAll('.pill-btn')];
      const rngEl = chip.querySelector('#heatRng');
      const outEl = chip.querySelector('#heatOut');
      const goalEl = chip.querySelector('#labGoal');

      const updateLab = async () => {
        const temp = Math.round(22 + S.lab.heat * 20);
        outEl.textContent = temp + '\u00b0C';
        if (S.lab.heat >= 0.8) {
          if (S.lab.isC4 < 0.5) sawHotC3 = true;
          else sawHotC4 = true;
        }
        if (!done) {
          if (sawHotC3 && !sawHotC4) goalEl.textContent = 'Now switch to Maize (C\u2084) at high heat';
          else if (!sawHotC3 && sawHotC4) goalEl.textContent = 'Now switch to Wheat (C\u2083) at high heat';
        }
        if (!done && sawHotC3 && sawHotC4) {
          done = true;
          goalEl.remove();
          ctx.record('stresslab', { correct: true, attempts: 1 });
          await ctx.say('lab_ok');
          if (!ctx.closed) ctx.continueBtn(chip);
        }
      };

      btns.forEach((b) => b.addEventListener('click', () => {
        S.lab.isC4 = +b.dataset.p;
        btns.forEach((x) => x.classList.toggle('is-on', x === b));
        updateLab();
      }));
      rngEl.addEventListener('input', () => {
        S.lab.heat = +rngEl.value / 100;
        updateLab();
      });
    }
  });
  note('C\u2084 plants lack photorespiration because C\u2084 acid decarboxylation concentrates CO\u2082 inside bundle sheath cells, ensuring RuBisCO works purely as a carboxylase.');

  /* ======================= 4. NCERT Table 11.1 Side-by-Side ======================= */
  chapter('C3 versus C4 plants', 'NCERT Table 11.1 comparison');
  say('t1', (t) => {
    scene(R.stress, R.board, t, 0.9);
    const title = A.text(800, 130, 'C\u2083 vs C\u2084 Plants (NCERT Table 11.1)', { size: 44, color: C.yellow, anchor: 'middle' });
    const h1 = A.text(210, 210, 'Feature', { size: 32, color: C.yellow });
    const h2 = A.text(780, 210, 'C\u2083 (Wheat, Rice)', { size: 32, color: C.blue, anchor: 'middle' });
    const h3 = A.text(1270, 210, 'C\u2084 (Maize, Sugarcane)', { size: 32, color: C.green, anchor: 'middle' });
    const line = A.line(140, 232, 1480, 232, C.chalk, 3);
    draw([title, h1, h2, h3, line], t + 0.3, 0.4, 0.15);
    keep.tbl = [title, h1, h2, h3, line];
  });
  say('t2', (t) => {
    const r1 = [
      A.text(160, 295, 'Calvin cycle cell', { size: 30 }),
      A.text(780, 295, 'Mesophyll', { size: 32, color: C.blue, anchor: 'middle' }),
      A.text(1270, 295, 'Bundle sheath', { size: 32, color: C.green, anchor: 'middle' }),
    ];
    draw(r1, t + W('t2', 'calvin'), 0.4, 0.35);
    keep.tbl.push(r1);
  });
  say('t3', (t) => {
    const r2 = [
      A.text(160, 380, 'Primary CO\u2082 acceptor', { size: 30 }),
      A.text(780, 380, 'RuBP (5C)', { size: 32, color: C.blue, anchor: 'middle' }),
      A.text(1270, 380, 'PEP (3C)', { size: 32, color: C.green, anchor: 'middle' }),
    ];
    const r3 = [
      A.text(160, 465, 'First stable product', { size: 30 }),
      A.text(780, 465, '3-PGA (3C)', { size: 32, color: C.blue, anchor: 'middle' }),
      A.text(1270, 465, 'OAA (4C)', { size: 32, color: C.green, anchor: 'middle' }),
    ];
    draw(r2, t + W('t3', 'first'), 0.35, 0.25);
    draw(r3, t + W('t3', 'makes'), 0.35, 0.25);
    keep.tbl.push(r2, r3);
  });
  say('t4', (t) => {
    const r4 = [
      A.text(160, 550, 'Kranz anatomy', { size: 30 }),
      A.text(780, 550, 'No', { size: 32, color: C.pink, anchor: 'middle' }),
      A.text(1270, 550, 'Yes', { size: 32, color: C.green, anchor: 'middle' }),
    ];
    const r5 = [
      A.text(160, 635, 'Photorespiration (hot/bright)', { size: 29 }),
      A.text(780, 635, 'High', { size: 32, color: C.pink, anchor: 'middle' }),
      A.text(1270, 635, 'Negligible', { size: 32, color: C.green, anchor: 'middle' }),
    ];
    draw(r4, t + W('t4', 'kranz') - 0.1, 0.35, 0.2);
    draw(r5, t + W('t4', 'photorespiration') - 0.2, 0.35, 0.2);
    keep.tbl.push(r4, r5);
  }, 0.2);
  note('C\u2083 vs C\u2084 summary: Primary acceptor is RuBP (5C) in C\u2083 vs PEP (3C) in C\u2084; first product is 3-PGA (3C) vs OAA (4C); Calvin cycle runs in mesophyll (C\u2083) vs bundle sheath (C\u2084).');

  B.sortGate({
    id: 'c3c4sort',
    kicker: 'NCERT Table 11.1',
    prompt: 'Sort each characteristic into C\u2083 Plants or C\u2084 Plants',
    bins: [
      { key: 'c3', label: 'C\u2083 Plants (Wheat, Rice)' },
      { key: 'c4', label: 'C\u2084 Plants (Maize, Sugarcane)' },
    ],
    items: [
      { label: 'Primary CO\u2082 acceptor is 5-carbon RuBP', bin: 'c3', fb: 'so_c3' },
      { label: 'Primary CO\u2082 acceptor is 3-carbon PEP', bin: 'c4', fb: 'so_c4' },
      { label: 'First stable product is OAA (4C)', bin: 'c4', fb: 'so_c4' },
      { label: 'Calvin cycle occurs in mesophyll cells', bin: 'c3', fb: 'so_c3' },
      { label: 'Shows Kranz anatomy & negligible photorespiration', bin: 'c4', fb: 'so_c4' },
      { label: 'High photorespiration at high light and temperature', bin: 'c3', fb: 'so_c3' },
    ],
    ok: 'so_ok',
  });

  /* ======================= 5. Check yourself ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('c0', (t) => { erase(keep.tbl, t); }, 0.25);

  B.mcqGate({
    id: 'q1',
    kicker: 'Question 1 of 3',
    next: 'Next question',
    prompt: 'During photorespiration in a C\u2083 plant, RuBisCO binds O\u2082 and splits one molecule of RuBP (5C) into:',
    options: [
      { label: 'Two molecules of 3-PGA (3C each)', fb: 'q1_two' },
      { label: 'One molecule of PGA (3C) and one molecule of Phosphoglycolate (2C)', correct: true },
      { label: 'One molecule of OAA (4C) and one molecule of CO\u2082', fb: 'q1_oaa' },
      { label: 'One molecule of glucose and two molecules of ATP', fb: 'q1_glu' },
    ],
    ok: 'q1_ok',
  });

  B.mcqGate({
    id: 'q2',
    kicker: 'Question 2 of 3 · NCERT Ex. 4',
    next: 'Last question',
    prompt: 'RuBisCO acts as both a carboxylase and an oxygenase. Why does photorespiration NOT take place in C\u2084 plants?',
    options: [
      { label: 'C\u2084 plants do not contain any RuBisCO enzyme', fb: 'q2_no' },
      { label: 'RuBisCO in C\u2084 plants sits in the outer mesophyll away from veins', fb: 'q2_meso' },
      { label: 'C\u2084 acids break down in bundle sheath cells to keep intracellular CO\u2082 high around RuBisCO', correct: true },
      { label: 'C\u2084 plants do not split water or evolve oxygen during light reactions', fb: 'q2_o2' },
    ],
    ok: 'q2_ok',
  });

  B.mcqGate({
    id: 'q3',
    kicker: 'Question 3 of 3 · Table 11.1',
    next: 'Finish',
    prompt: 'Which pair correctly names the primary CO\u2082 acceptor in C\u2083 plants and C\u2084 plants respectively?',
    options: [
      { label: 'PEP (3C) in C\u2083 plants; RuBP (5C) in C\u2084 plants', fb: 'q3_swap' },
      { label: '3-PGA (3C) in C\u2083 plants; OAA (4C) in C\u2084 plants', fb: 'q3_pga' },
      { label: 'RuBP (5C) in C\u2083 plants; PEP (3C) in C\u2084 plants', correct: true },
      { label: 'RuBP (5C) is the primary atmospheric CO\u2082 acceptor in both', fb: 'q3_same' },
    ],
    ok: 'q3_ok',
  });

  /* ======================= 6. Wrap up ======================= */
  chapter('The big takeaway', 'And the finale ahead');
  say('w1', (t) => {
    const h = A.text(130, 185, 'Photorespiration & C\u2083 vs C\u2084', { size: 50, color: C.yellow });
    const u = A.line(130, 208, 720, 206, C.yellow);
    const lines = A.lines(150, 290, [
      'CO\u2082 and O\u2082 compete for the same RuBisCO active site.',
      'Photorespiration: RuBP + O\u2082 \u2192 PGA (3C) + Phosphoglycolate (2C); wastes ATP & CO\u2082.',
      'C\u2084 bundle-sheath CO\u2082 pump suppresses photorespiration, boosting hot-climate yield.',
    ], { size: 35, lh: 68 });
    draw([h, u], t + 0.15, 0.45, 0.25);
    draw(lines[0], t + W('w1', 'double') - 0.1);
    draw(lines[1], t + W('w1', 'lose') - 0.2);
    draw(lines[2], t + W('w1', 'shield') - 0.4);
  });
  say('w2', (t) => {
    const nx = A.text(150, 560, 'Up next (Finale): 11.10 Factors Affecting Photosynthesis', { size: 36, color: C.green });
    draw(nx, t + W('w2', 'final'));
  }, 0.8);

  B.endGate({
    title: 'You can explain photorespiration and compare C\u2083 vs C\u2084 plants',
    mission: 'Quick memory check tonight: sketch the 5 rows of NCERT Table 11.1 from memory — cell type, primary acceptor, first product, Kranz, and photorespiration.',
  });

  B.finish();
})();
