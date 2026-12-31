/* 11.10 Factors Affecting Photosynthesis — the lesson timeline (Chapter 11 Finale). */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-10',
    title: '11.10 Factors Affecting Photosynthesis',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 10 of 10',
    intro: 'Why does pouring brighter sunlight onto a leaf often fail to speed up photosynthesis at all? Ms. Asha introduces Blackman’s Law of Limiting Factors, walks through the NCERT light curve, and hands you the controls of a C3 tomato greenhouse.',
    teacher: 'Ms. Asha',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. Six wheels and Blackman's Law ======================= */
  chapter('The six-wheel bottleneck', 'Blackman\u2019s 1905 Law of Limiting Factors');
  hold(0.4);
  say('a1', (t) => {
    const h = A.text(800, 170, 'The Bicycle Workshop Puzzle', { size: 46, color: C.yellow, anchor: 'middle' });
    draw(h, t + W('a1', 'bicycle') - 0.2);
    keep.a1 = [h];
  });
  say('a2', (t) => {
    const c1 = A.box(160, 240, 360, 150, C.blue, 3);
    const t1 = A.text(340, 308, '100 Frames', { size: 40, color: C.blue, anchor: 'middle' });
    const c2 = A.box(620, 240, 360, 150, C.green, 3);
    const t2 = A.text(800, 308, '100 Handlebars', { size: 38, color: C.green, anchor: 'middle' });
    const c3 = A.box(1080, 240, 360, 150, C.pink, 4);
    const t3 = A.text(1260, 308, 'Only 6 Wheels', { size: 40, color: C.pink, anchor: 'middle' });
    draw([c1, t1], t + W('a2', 'frames') - 0.3, 0.4, 0.15);
    draw([c2, t2], t + W('a2', 'handlebars') - 0.3, 0.4, 0.15);
    draw([c3, t3], t + W('a2', 'six') - 0.2, 0.4, 0.15);
    keep.a2 = [c1, t1, c2, t2, c3, t3];
  });
  say('a3', (t) => {
    const res = A.text(800, 485, '6 wheels \u00f7 2 per bike  =  3 finished bicycles!', { size: 44, color: C.yellow, anchor: 'middle' });
    draw(res, t + W('a3', 'three') - 0.2);
    keep.a2.push(res);
  });
  say('a4', (t) => {
    const q = A.text(800, 585, '+ 50 more frames (0 new wheels)  \u2192  how many extra bikes?', { size: 36, color: C.chalk, anchor: 'middle' });
    draw(q, t + W('a4', 'fifty') - 0.1);
    keep.a2.push(q);
  }, 0.2);

  B.pollGate({
    id: 'predict',
    kicker: 'Your first guess',
    prompt: 'You have 100 frames, 100 handlebars, and 6 wheels (3 bikes built). If 50 more frames arrive, how many EXTRA bicycles can you finish?',
    options: [
      { key: 'zero', label: 'Zero extra bicycles — wheels are the bottleneck', reply: 'p_zero' },
      { key: 'more', label: '25 extra bicycles, since frames increased by half', reply: 'p_more' },
      { key: 'half', label: '3 extra bicycles by putting one wheel on each', reply: 'p_half' },
    ],
    next: 'Meet Blackman\u2019s Law',
  });

  say('b1', (t) => {
    erase([keep.a1, keep.a2], t);
    const lTitle = A.text(800, 210, 'Blackman\u2019s Law of Limiting Factors (1905)', { size: 48, color: C.yellow, anchor: 'middle' });
    const u = A.line(310, 232, 1290, 230, C.yellow, 3);
    draw([lTitle, u], t + 0.3, 0.5, 0.25);
    keep.b1 = [lTitle, u];
  });
  say('b2', (t) => {
    const box = A.box(180, 290, 1240, 270, C.green, 3);
    const quote = A.lines(800, 368, [
      '\u201cIf a chemical process is affected by more than one factor,',
      'its rate is determined by the factor nearest to its minimal value:',
      'the factor that directly affects the process if its quantity is changed.\u201d',
    ], { size: 34, lh: 60, anchor: 'middle' });
    draw(box, t + W('b2', 'blackman'));
    draw(quote, t + W('b2', 'several') - 0.2, 0.45, 0.45);
    keep.b1.push(box, quote);
  });
  note('Blackman\u2019s Law of Limiting Factors (1905): When a process depends on multiple factors, its rate is limited by whichever factor is nearest to its minimal value.');

  /* ======================= 2. Internal vs External Factors ======================= */
  chapter('Internal and external factors', 'Genetics inside the leaf vs environment outside');
  say('f1', (t) => {
    erase(keep.b1, t);
    const ih = A.text(410, 190, 'Internal (Plant) Factors', { size: 42, color: C.green, anchor: 'middle' });
    const iu = A.line(180, 212, 640, 210, C.green, 3);
    const il = A.lines(180, 285, [
      '\u2022 Leaf number, size, age & angle',
      '\u2022 Mesophyll cells & chloroplasts',
      '\u2022 Internal CO\u2082 concentration',
      '\u2022 Amount of chlorophyll (genetic)',
    ], { size: 31, lh: 62 });
    draw([ih, iu], t + 0.2, 0.4, 0.2);
    draw(il, t + W('f1', 'number') - 0.2, 0.4, 0.35);
    keep.f = [ih, iu, il];
  });
  say('f2', (t) => {
    const eh = A.text(1190, 190, 'External Factors', { size: 42, color: C.blue, anchor: 'middle' });
    const eu = A.line(970, 212, 1410, 210, C.blue, 3);
    const elist = A.lines(960, 285, [
      '\u2022 Sunlight availability',
      '\u2022 Temperature',
      '\u2022 Atmospheric CO\u2082 concentration',
      '\u2022 Water availability',
    ], { size: 31, lh: 62 });
    draw([eh, eu], t + 0.2, 0.4, 0.2);
    draw(elist, t + W('f2', 'sunlight') - 0.2, 0.4, 0.35);
    keep.f.push(eh, eu, elist);
  }, 0.2);

  B.sortGate({
    id: 'facsort',
    kicker: 'Two families of factors',
    prompt: 'Is each factor an Internal (plant) factor or an External factor?',
    bins: [
      { key: 'int', label: 'Internal (Plant / Genetic)' },
      { key: 'ext', label: 'External (Environmental)' },
    ],
    items: [
      { label: 'Atmospheric CO\u2082 concentration', bin: 'ext', fb: 'so_ext' },
      { label: 'Age, size & orientation of leaves', bin: 'int', fb: 'so_int' },
      { label: 'Amount of chlorophyll in mesophyll', bin: 'int', fb: 'so_int' },
      { label: 'Ambient air temperature', bin: 'ext', fb: 'so_ext' },
      { label: 'Soil water availability', bin: 'ext', fb: 'so_ext' },
    ],
    ok: 'so_ok',
  });

  /* ======================= 3. Light & NCERT Figure 11.10 ======================= */
  chapter('Light and the saturation curve', 'NCERT Figure 11.10 & the 10% surprise');
  say('l1', (t) => {
    erase(keep.f, t);
    scene(R.board, R.light, t + 0.1, 1);
    tl.set([R.segA, R.segBC, R.segD, R.segBreakdown], { opacity: 0 }, t);
  });
  say('l2', (t) => {
    show(R.segA, t + W('l2', 'region') - 0.1, 0.6);
  });
  say('l3', (t) => {
    show(R.segBC, t + W('l3', 'curve') - 0.2, 0.7);
  });
  say('l4', (t) => {
    show(R.segD, t + W('l4', 'saturation') - 0.2, 0.6);
  });
  say('l5', (t) => {
    show(R.segBreakdown, t + W('l5', 'extreme') - 0.2, 0.6);
  });
  note('Light curve (Fig. 11.10): Linear slope A shows light is limiting; plateau C shows another factor is limiting. Light saturation occurs at just 10% of full sunlight.');

  /* ======================= 4. CO2, Temperature, and Water ======================= */
  chapter('Carbon dioxide, temperature, and water', 'Why CO2 is the major limiting factor');
  say('e1', (t) => {
    scene(R.light, R.factors, t + 0.1, 0.95);
    tl.set([R.co2Card, R.c4CurveG, R.c3CurveG, R.ghBadge, R.tempCard, R.waterCard], { opacity: 0 }, t);
    show(R.co2Card, t + 0.4, 0.6);
  });
  say('e2', null);
  say('e3', (t) => {
    show(R.c4CurveG, t + W('e3', 'three') - 0.3, 0.5);
    show(R.c3CurveG, t + W('e3', 'four', 2) - 0.3, 0.6);
  });
  say('e4', (t) => {
    show(R.ghBadge, t + W('e4', 'greenhouse') - 0.1, 0.6);
  });
  say('e5', (t) => {
    show(R.tempCard, t + W('e5', 'temperature') - 0.1, 0.6);
    show(R.waterCard, t + W('e5', 'water', 2) - 0.2, 0.6);
  });
  note('CO\u2082 is the major limiting factor (air has 0.03\u20130.04%). C\u2084 plants saturate near 360 \u00b5L/L, whereas C\u2083 plants saturate beyond 450 \u00b5L/L — so CO\u2082-enriched greenhouses boost C\u2083 tomatoes and bell peppers.');
  note('Temperature affects enzyme-driven carbon reactions (C\u2084 optimum > C\u2083). Water stress acts indirectly by closing stomata (cutting CO\u2082) and wilting leaves.');

  /* ======================= 5. Interactive Greenhouse Simulator ======================= */
  chapter('Greenhouse limiting-factor lab', 'Experience Blackman\u2019s Law firsthand');
  say('g1', (t) => {
    scene(R.factors, R.sim, t + 0.1, 0.9);
    tl.set(S.sim, { light: 6, enriched: 0 }, t);
  }, 0.2);

  B.gate({
    id: 'simlab',
    label: 'Greenhouse Lab',
    open(ctx) {
      S.sim.light = 6;
      S.sim.enriched = 0;
      let hitPlateauNormal = false, unlockedJump = false, done = false;

      const chip = ctx.panel(
        `<span class="chip-step">Greenhouse</span>
         <div class="ctrl">
           <label for="simLight">Sunlight</label>
           <input id="simLight" class="range" type="range" min="0" max="100" value="6" style="width:210px">
           <output id="simLightOut">6%</output>
         </div>
         <button class="pill-btn is-on" data-c="0">Normal CO\u2082 (380)</button>
         <button class="pill-btn" data-c="1">Enrich CO\u2082 (550 \u00b5L/L)</button>
         <span id="simHint" style="font-size:19px;font-weight:400;color:var(--ink-2)">1. Push Sunlight \u2265 40% in Normal CO\u2082</span>`,
        'chip wide'
      );

      const rngEl = chip.querySelector('#simLight');
      const outEl = chip.querySelector('#simLightOut');
      const btns = [...chip.querySelectorAll('.pill-btn')];
      const hintEl = chip.querySelector('#simHint');

      const checkSim = async () => {
        outEl.textContent = Math.round(S.sim.light) + '%';
        if (S.sim.light >= 40 && S.sim.enriched < 0.5) {
          hitPlateauNormal = true;
          if (!done) hintEl.textContent = '2. See the plateau? Now click Enrich CO\u2082 (550 \u00b5L/L)';
        }
        if (hitPlateauNormal && S.sim.light >= 30 && S.sim.enriched >= 0.5) {
          unlockedJump = true;
        }
        if (!done && unlockedJump) {
          done = true;
          hintEl.remove();
          ctx.record('simlab', { correct: true, attempts: 1 });
          await ctx.say('sim_ok');
          if (!ctx.closed) ctx.continueBtn(chip);
        }
      };

      rngEl.addEventListener('input', () => {
        S.sim.light = +rngEl.value;
        checkSim();
      });
      btns.forEach((b) => b.addEventListener('click', () => {
        S.sim.enriched = +b.dataset.c;
        btns.forEach((x) => x.classList.toggle('is-on', x === b));
        checkSim();
      }));
    }
  });

  /* ======================= 6. Check yourself ======================= */
  chapter('Check yourself', 'Three NCERT check questions');
  say('c0', (t) => {
    scene(R.sim, R.board, t, 0.9);
  }, 0.25);

  B.mcqGate({
    id: 'q1',
    kicker: 'Question 1 of 3 · NCERT Ex. 8 & Fig. 11.10',
    next: 'Next question',
    prompt: 'On the photosynthesis vs light-intensity graph (NCERT Fig. 11.10), where is light the limiting factor, and when does light saturation occur?',
    options: [
      { label: 'Along the flat plateau C; saturation at 50% of full sunlight', fb: 'q1_c' },
      { label: 'Along the linear slope A; saturation at just 10% of full sunlight', correct: true },
      { label: 'Along the linear slope A; saturation at 50% of full sunlight', fb: 'q1_50' },
      { label: 'At all light intensities equally up to 100% full sunlight', fb: 'q1_100' },
    ],
    ok: 'q1_ok',
  });

  B.mcqGate({
    id: 'q2',
    kicker: 'Question 2 of 3',
    next: 'Last question',
    prompt: 'Why are greenhouse crops like tomatoes and bell peppers grown in CO\u2082-enriched air for higher yields?',
    options: [
      { label: 'They are C\u2084 crops that need extra CO\u2082 to activate PEPcase', fb: 'q2_c4' },
      { label: 'They are C\u2083 crops whose CO\u2082 saturation lies beyond 450 \u00b5L/L, above normal atmospheric levels', correct: true },
      { label: 'C\u2084 crops respond much more strongly to extra CO\u2082 above 450 \u00b5L/L than C\u2083 crops', fb: 'q2_no' },
      { label: 'Extra CO\u2082 speeds up photorespiration inside their leaves', fb: 'q2_o2' },
    ],
    ok: 'q2_ok',
  });

  B.mcqGate({
    id: 'q3',
    kicker: 'Question 3 of 3',
    next: 'Chapter Finale',
    prompt: 'How does water stress primarily reduce the rate of photosynthesis in land plants?',
    options: [
      { label: 'Directly, because leaves immediately run out of H\u2082O molecules to split at PS II', fb: 'q3_dir' },
      { label: 'Indirectly, by causing stomata to close (cutting off CO\u2082) and making leaves wilt (reducing surface area)', correct: true },
      { label: 'By washing all the chlorophyll out of the thylakoid membranes', fb: 'q3_chl' },
      { label: 'By making the leaf epidermis opaque so sunlight cannot enter', fb: 'q3_light' },
    ],
    ok: 'q3_ok',
  });

  /* ======================= 7. Chapter 11 Finale ======================= */
  chapter('Chapter 11 Finale', 'The whole story of photosynthesis in one view');
  say('w1', (t) => {
    const k = A.text(800, 155, 'Chapter 11 Complete · Photosynthesis in Higher Plants', { size: 46, color: C.yellow, anchor: 'middle' });
    const u = A.line(230, 178, 1370, 176, C.yellow, 3);
    draw([k, u], t + 0.2, 0.5, 0.25);
  });
  say('w2', (t) => {
    const b1 = A.box(130, 245, 400, 230, C.yellow, 3);
    const t1 = A.lines(330, 305, ['Light Reactions', '(Thylakoid)', 'H\u2082O + Light \u2192 O\u2082', 'ATP + NADPH'], { size: 30, lh: 44, anchor: 'middle', color: C.yellow });
    const ar1 = A.arrow(545, 360, 625, 360, 0, C.chalk, 4);

    const b2 = A.box(640, 245, 410, 230, C.green, 3);
    const t2 = A.lines(845, 305, ['Carbon Pathways', '(Stroma / Kranz)', 'Calvin (C\u2083) & C\u2084 Pump', 'CO\u2082 \u2192 Sugar'], { size: 30, lh: 44, anchor: 'middle', color: C.green });
    const ar2 = A.arrow(1065, 360, 1145, 360, 0, C.chalk, 4);

    const b3 = A.box(1160, 245, 320, 230, C.blue, 3);
    const t3 = A.lines(1320, 315, ['Real-World Rate', 'Blackman\u2019s Law', 'Light · CO\u2082 · Temp · H\u2082O'], { size: 29, lh: 48, anchor: 'middle', color: C.blue });

    draw([b1, t1], t + W('w2', 'thylakoid') - 0.3, 0.4, 0.15);
    draw([ar1, b2, t2], t + W('w2', 'calvin') - 0.3, 0.4, 0.15);
    draw([ar2, b3, t3], t + W('w2', 'blackman\'s') - 0.3, 0.4, 0.15);
  });
  say('w3', (t) => {
    const fin = A.text(800, 595, 'Sunlight + 6 CO\u2082 + 12 H\u2082O  \u2192  C\u2086H\u2081\u2082O\u2086 + 6 H\u2082O + 6 O\u2082', { size: 44, color: C.green, anchor: 'middle' });
    const thx = A.text(800, 665, 'Every breath and every meal begins in a leaf.', { size: 34, color: C.chalk, anchor: 'middle' });
    draw(fin, t + 0.4);
    draw(thx, t + W('w3', 'chloroplasts'));
  }, 0.9);

  B.endGate({
    title: 'Congratulations — you mastered Chapter 11: Photosynthesis in Higher Plants',
    mission: 'Step outside and look at two different plants today — maybe grass in full sun and a houseplant in shade — and ask yourself which factor is limiting each one right now.',
  });

  B.finish();
})();
