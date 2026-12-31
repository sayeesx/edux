/* 11.7 The Calvin Cycle (Using ATP & NADPH) — lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-7',
    title: '11.7 The Calvin Cycle (Using ATP & NADPH)',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 7 of 10',
    intro: 'Solve Melvin Calvin\u2019s radioactive carbon puzzle, trace Carboxylation, Reduction, and Regeneration around the stroma wheel, and crank six turns of the cycle to build one molecule of glucose.',
    teacher: 'Ms. Asha',
    nextTitle: '11.8 The C4 Pathway & Kranz Anatomy',
    nextHref: '../ch08/index.html',
    nextLessonId: 'f6527c3b-7da8-4806-b370-fb6a51564ae3',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. Melvin Calvin's carbon puzzle ======================= */
  chapter('Melvin Calvin\u2019s carbon puzzle', 'Radioactive \u00B9\u2074C and a surprise acceptor');
  hold(0.4);
  say('a1', (t) => {
    const p1 = A.text(220, 220, 'ATP', { size: 52, color: C.yellow });
    const p2 = A.text(380, 220, '+  NADPH', { size: 52, color: C.pink });
    const ar = A.arrow(660, 205, 880, 205, 0, C.green, 5);
    const st = A.text(915, 220, 'into the Stroma', { size: 44, color: C.green });
    draw([p1, p2], t + 0.2, 0.45, 0.25);
    draw([ar, st], t + W('a1', 'stroma') - 0.35, 0.45, 0.2);
    keep.a = [p1, p2, ar, st];
  });
  say('a2', (t) => {
    const bio = A.text(220, 310, 'Biosynthetic phase:  CO\u2082 + H\u2082O  \u2192  (CH\u2082O)\u2099', { size: 38, color: C.chalk });
    draw(bio, t + W('a2', 'biosynthetic'));
    keep.a.push(bio);
  });
  say('a3', (t) => {
    const flask = A.circle(310, 505, 85, 85, C.green, 4);
    const c14 = A.text(310, 518, '\u00B9\u2074CO\u2082 + algae', { size: 30, color: C.yellow, anchor: 'middle' });
    const name = A.text(310, 632, 'Melvin Calvin', { size: 30, color: C.chalk, anchor: 'middle' });
    draw([flask, name], t + W('a3', 'calvin') - 0.1, 0.45, 0.2);
    draw(c14, t + W('a3', 'radioactive'));
    keep.a.push(flask, c14, name);
  });
  say('a4', (t) => {
    const ar = A.arrow(420, 505, 585, 505, 0, C.blue, 4);
    const box = A.box(605, 445, 450, 115, C.blue, 4);
    const pga = A.text(830, 496, '1st product:  3-PGA (3 carbons)', { size: 34, color: C.blue, anchor: 'middle' });
    const sub = A.text(830, 538, '3-phosphoglyceric acid', { size: 26, color: C.chalk, anchor: 'middle' });
    draw([ar, box], t + W('a4', 'first') - 0.1, 0.45, 0.2);
    draw([pga, sub], t + W('a4', 'three'), 0.4, 0.25);
    keep.a.push(ar, box, pga, sub);
  });
  say('a5', (t) => {
    const eq = A.text(800, 680, '[ ? carbons ]  +  CO\u2082 (1C)   \u2192   3-PGA (3C)', {
      size: 44, color: C.yellow, anchor: 'middle'
    });
    draw(eq, t + W('a5', 'brings') - 0.2);
    keep.a.push(eq);
  }, 0.2);

  B.pollGate({
    id: 'acceptor_poll',
    prompt: 'If CO\u2082 has 1 carbon and the first product (3-PGA) has 3 carbons, how many carbons did scientists guess the acceptor molecule had?',
    options: [
      { key: 'two', label: '2 carbons  (2 + 1 = 3)', reply: 'p_two' },
      { key: 'five', label: '5 carbons  (5 + 1 splits into two \u00D7 3)', reply: 'p_five' },
      { key: 'three', label: '3 carbons  (matching 3-PGA)', reply: 'p_three' },
      { key: 'six', label: '6 carbons  (a full glucose molecule)', reply: 'p_six' }
    ]
  });

  /* ======================= 2. The 5-carbon surprise & C3 vs C4 ======================= */
  chapter('The 5-carbon surprise: RuBP', 'Why 5 + 1 makes two molecules of 3-PGA');
  say('b1', (t) => {
    erase(keep.a, t);
    const wrong = A.text(200, 200, 'Expected:  2-carbon acceptor', { size: 38, color: C.chalk });
    const xMark = A.cross(730, 188, 18, C.pink);
    const real = A.text(200, 305, 'Actual primary acceptor:  RuBP (5-carbon ketose sugar)', { size: 46, color: C.yellow });
    const full = A.text(200, 360, 'ribulose bisphosphate', { size: 32, color: C.green });
    draw([wrong, xMark], t + W('b1', 'two') - 0.1, 0.4, 0.2);
    draw([real, full], t + W('b1', 'five') - 0.15, 0.45, 0.25);
    keep.b = [wrong, xMark, real, full];
  });
  say('b2', (t) => {
    const box = A.box(195, 405, 1110, 96, C.green, 4);
    const mth = A.text(750, 466, 'RuBP (5C)  +  CO\u2082 (1C)   \u2192   [6C]   \u2192   2 \u00D7 3-PGA (3C)', {
      size: 42, color: C.green, anchor: 'middle'
    });
    draw([box, mth], t + W('b2', 'five') - 0.1, 0.5, 0.2);
    keep.b.push(box, mth);
  });
  say('b3', (t) => {
    const c3 = A.text(200, 580, '\u2022 C\u2083 plants \u2192 1st stable product: 3-PGA (3C)', { size: 34, color: C.blue });
    const c4 = A.text(200, 635, '\u2022 C\u2084 plants \u2192 1st stable product: OAA (4C, oxaloacetic acid)', { size: 34, color: C.orange });
    draw(c3, t + W('b3', 'names') - 0.6);
    draw(c4, t + W('b3', 'four') - 0.1);
    keep.b.push(c3, c4);
  });
  say('b4', (t) => {
    const all = A.text(200, 705, 'Note: The Calvin pathway operates in ALL photosynthetic plants (C\u2083 and C\u2084).', {
      size: 32, color: C.yellow
    });
    draw(all, t + W('b4', 'every') - 0.2);
    keep.b.push(all);
  });
  note('The primary CO\u2082 acceptor of the Calvin cycle is the 5-carbon ketose sugar RuBP; fixing CO\u2082 gives two molecules of 3-carbon 3-PGA.');

  /* ======================= 3. Three stages around the wheel ======================= */
  chapter('Three stages of the Calvin cycle', 'Carboxylation, Reduction, Regeneration');
  say('w_in', (t) => {
    erase(keep.b, t);
    scene(R.board, R.wheelSc, t + 0.1, 0.9);
    tl.set(S.wheel, { turns: 0, sparkAlpha: 0, angleDeg: -90 }, t);
  });
  say('st1', (t) => {
    show(R.st1G, t + W('st1', 'carboxylation') - 0.15, 0.6);
  });
  say('st2', (t) => {
    show(R.st2G, t + W('st2', 'reduction') - 0.15, 0.6);
  });
  say('st3', (t) => {
    show(R.st3G, t + W('st3', 'regeneration') - 0.15, 0.6);
  });
  note('Calvin cycle stages per CO\u2082: 1. Carboxylation (RuBisCO makes 2 \u00D7 3-PGA), 2. Reduction (uses 2 ATP + 2 NADPH), 3. Regeneration of RuBP (uses 1 ATP).');
  say('st4', null, 0.25);

  B.orderGate({
    id: 'calvin_order',
    kicker: 'Trace one turn of the wheel',
    prompt: 'Put the events of the Calvin cycle in order from start to finish:',
    firstLabel: 'Start of turn',
    lastLabel: 'End of turn',
    items: [
      { label: 'RuBP awaits CO2', html: '<b>RuBP (5C) ready</b><span>5-carbon acceptor waits in stroma</span>' },
      { label: 'Carboxylation by RuBisCO', html: '<b>1. Carboxylation</b><span>RuBisCO forms 2 \u00D7 3-PGA (3C)</span>' },
      { label: 'Reduction to triose sugar', html: '<b>2. Reduction</b><span>2 ATP + 2 NADPH make triose sugar</span>' },
      { label: 'Regeneration of RuBP', html: '<b>3. Regeneration</b><span>1 ATP rebuilds RuBP (5C)</span>' }
    ],
    shuffle: [2, 3, 0, 1],
    ok: 'ord_ok',
    retry: 'ord_retry'
  });

  /* ======================= 4. Counting the bill: 6-Turn Glucose Lab ======================= */
  chapter('Counting the bill for one glucose', '6 turns, 18 ATP, and 12 NADPH');
  say('g1', (t) => {
    show(R.ledgerG, t + 0.2, 0.6);
    const per = A.text(130, 155, 'Per 1 CO\u2082:  3 ATP  +  2 NADPH', { size: 34, color: C.yellow });
    draw(per, t + W('g1', 'three') - 0.2);
    keep.g = [per];
  });
  say('g2', (t) => {
    const six = A.text(130, 200, 'For 1 Glucose (6C):  6 turns needed', { size: 32, color: C.green });
    draw(six, t + W('g2', 'six', 2) - 0.2);
    keep.g.push(six);
  });
  say('g3', (t) => {
    erase(keep.g, t);
  }, 0.2);

  B.gate({
    id: 'calvin_turns',
    label: 'Crank 6 turns to build 1 Glucose',
    open(ctx) {
      S.wheel.turns = 0;
      S.wheel.sparkAlpha = 0;
      const chip = ctx.panel(
        `<span class="chip-step">Glucose ledger</span>
         <button class="pill-btn is-on" id="btnTurn">Turn cycle: Fix +1 CO\u2082 (0 / 6)</button>`,
        'chip wide'
      );
      const btn = chip.querySelector('#btnTurn');
      let cur = 0, busy = false;

      const doTurn = async () => {
        if (busy || cur >= 6 || ctx.closed) return;
        busy = true;
        cur++;
        btn.textContent = `Turning wheel\u2026 (${cur} / 6)`;
        await Sc.spinOneTurn(cur);
        if (ctx.closed) return;
        if (cur < 6) {
          btn.textContent = `Turn cycle: Fix +1 CO\u2082 (${cur} / 6)`;
          if (cur === 1) ctx.say('t_turn1');
          else if (cur === 3) ctx.say('t_turn3');
          busy = false;
        } else {
          btn.textContent = '6 / 6 turns \u00B7 1 Glucose built';
          btn.classList.remove('is-on');
          btn.disabled = true;
          ctx.record('calvin_turns', { correct: true, attempts: 1 });
          await ctx.say('t_done');
          if (!ctx.closed) ctx.continueBtn(chip);
        }
      };

      btn.addEventListener('click', doTurn);
      const offTap = Kit.tap(R.wheelHit, doTurn);
      ctx.onClose(() => { offTap(); });
    }
  });

  note('To make 1 molecule of glucose (6 turns of the Calvin cycle) requires 6 CO\u2082, 18 ATP, and 12 NADPH.');

  /* ======================= 5. Check yourself ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('c0', (t) => {
    hide([R.st1G, R.st2G, R.st3G, R.ledgerG], t);
    scene(R.wheelSc, R.board, t + 0.1, 0.8);
  }, 0.25);

  B.mcqGate({
    id: 'q1',
    kicker: 'Question 1 of 3',
    next: 'Next question',
    prompt: 'Which molecule acts as the primary CO\u2082 acceptor in the Calvin cycle?',
    options: [
      { label: 'A 2-carbon organic acid in the stroma', fb: 'q1_2c' },
      { label: '3-phosphoglyceric acid (3-PGA, 3-carbon)', fb: 'q1_pga' },
      { label: 'Ribulose bisphosphate (RuBP, 5-carbon ketose sugar)', correct: true },
      { label: 'Phosphoenolpyruvate (PEP, 3-carbon)', fb: 'q1_pep' }
    ],
    ok: 'q1_ok'
  });

  B.mcqGate({
    id: 'q2',
    kicker: 'Question 2 of 3',
    next: 'Last question',
    prompt: 'For every SINGLE molecule of CO\u2082 entering the Calvin cycle, how many ATP and NADPH are required?',
    options: [
      { label: '2 ATP and 2 NADPH', fb: 'q2_22' },
      { label: '3 ATP and 2 NADPH', correct: true },
      { label: '18 ATP and 12 NADPH', fb: 'q2_18' },
      { label: '2 ATP and 3 NADPH', fb: 'q2_swap' }
    ],
    ok: 'q2_ok'
  });

  B.mcqGate({
    id: 'q3',
    kicker: 'Question 3 of 3',
    next: 'Finish',
    prompt: 'To synthesise ONE molecule of glucose via the Calvin pathway, what is the total input needed?',
    options: [
      { label: '1 turn, 3 ATP, and 2 NADPH', fb: 'q3_1turn' },
      { label: '6 turns, 12 ATP, and 12 NADPH', fb: 'q3_12atp' },
      { label: '3 turns, 9 ATP, and 6 NADPH', fb: 'q3_3turn' },
      { label: '6 turns, 18 ATP, and 12 NADPH', correct: true }
    ],
    ok: 'q3_ok'
  });

  /* ======================= 6. Wrap up (NCERT In vs Out table) ======================= */
  chapter('The Calvin balance sheet', 'In vs Out for one glucose');
  say('w1', (t) => {
    const h = A.text(800, 160, '11.7 Calvin Cycle Balance Sheet (for 1 Glucose)', {
      size: 46, color: C.yellow, anchor: 'middle'
    });
    const box = A.box(260, 210, 1080, 290, C.chalk, 3);
    const mid = A.line(800, 210, 800, 500, C.chalk, 3);
    const top = A.line(260, 280, 1340, 280, C.chalk, 3);
    const hIn = A.text(530, 258, 'IN', { size: 36, color: C.yellow, anchor: 'middle' });
    const hOut = A.text(1070, 258, 'OUT', { size: 36, color: C.green, anchor: 'middle' });
    const ins = A.lines(530, 338, ['Six  CO\u2082', '18  ATP', '12  NADPH'], { size: 36, lh: 56, anchor: 'middle' });
    const outs = A.lines(1070, 338, ['One  Glucose', '18  ADP', '12  NADP\u207A'], { size: 36, lh: 56, color: C.green, anchor: 'middle' });
    draw([h, box, mid, top, hIn, hOut], t + 0.15, 0.35, 0.12);
    draw(ins, t + W('w1', 'six'), 0.35, 0.35);
    draw(outs, t + W('w1', 'one') - 0.1, 0.35, 0.35);
  });
  say('w2', (t) => {
    const nx = A.text(800, 585, 'Next: when RuBisCO grabs O\u2082 \u2014 the C\u2084 pathway & Kranz anatomy', {
      size: 38, color: C.green, anchor: 'middle'
    });
    draw(nx, t + W('w2', 'rubisco') - 0.2);
  }, 0.6);
  note('Calvin cycle balance sheet: 6 CO\u2082 + 18 ATP + 12 NADPH in \u2192 1 Glucose + 18 ADP + 12 NADP\u207A out.');

  B.endGate({
    title: 'You can balance the entire Calvin cycle',
    mission: 'Test yourself without looking: write the IN and OUT columns for 1 glucose molecule, and explain why ATP is 18 while NADPH is 12.'
  });

  B.finish();
})();
