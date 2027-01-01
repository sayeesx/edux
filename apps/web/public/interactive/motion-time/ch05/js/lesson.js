/* 13.5 Reading & Plotting Distance-Time Graphs — lesson timeline & interactive labs. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'motion-13-5',
    title: '13.5 Reading & Plotting Distance\u2013Time Graphs',
    crumb: 'Physics \u00b7 Class 7 \u00b7 Motion and Time',
    kicker: 'Motion & Time \u00b7 Lesson 5 of 5',
    intro: 'Turn any journey into a picture you can read in a heartbeat. Plot your first distance-time line, compare all four classic shapes, and direct a cyclist on a live graph plotter.',
    teacher: 'Ms. Asha'
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. The flat line mystery ======================= */
  chapter('The flat line mystery', 'What does horizontal mean?');
  hold(0.4);
  say('a1', (t) => {
    const axY = A.line(340, 620, 340, 175, C.chalk, 5);
    const axX = A.line(340, 620, 1260, 620, C.chalk, 5);
    const ld = A.text(285, 210, 'Distance', { size: 34, anchor: 'end', color: C.green });
    const lt = A.text(1240, 675, 'Time', { size: 34, anchor: 'end', color: C.yellow });
    const seg1 = A.line(340, 620, 640, 380, C.blue, 6);
    draw([axY, axX, ld, lt], t + W('a1', 'graph') - 0.2, 0.4, 0.15);
    draw(seg1, t + W('a1', 'ride') - 0.1, 0.6);
    keep.a = [axY, axX, ld, lt, seg1];
  });
  say('a2', (t) => {
    const flat = A.line(640, 380, 1060, 380, C.yellow, 7);
    const br = A.bracket(645, 1055, 345, C.yellow);
    const lbl = A.text(850, 315, 'flat & horizontal (5 min)', { size: 36, color: C.yellow, anchor: 'middle' });
    draw(flat, t + W('a2', 'flat'), 0.65);
    draw([br, lbl], t + W('a2', 'horizontal'), 0.4, 0.2);
    keep.a.push(flat, br, lbl);
  });
  say('a3', (t) => {
    const q = A.text(850, 460, 'What is the cyclist doing here?', { size: 42, color: C.chalk, anchor: 'middle' });
    draw(q, t + W('a3', 'doing') - 0.2);
    keep.a.push(q);
  }, 0.25);

  B.pollGate({
    id: 'flatline',
    kicker: 'Your first guess',
    prompt: 'On a distance\u2013time graph, what does a flat horizontal line mean the cyclist is doing?',
    options: [
      { key: 'steady', label: 'Pedalling at a steady, unchanging speed', reply: 'p_steady' },
      { key: 'rest', label: 'Stopped completely at rest', reply: 'p_rest' },
      { key: 'down', label: 'Coasting smoothly downhill', reply: 'p_down' },
      { key: 'back', label: 'Turning around and riding back home', reply: 'p_back' }
    ]
  });

  /* ======================= 2. Setting up and plotting a graph ======================= */
  chapter('Plotting a distance\u2013time graph', 'Points, straight lines, and slope');
  say('b1', (t) => {
    erase(keep.a, t);
    scene(R.board, R.plot, t + 0.15, 0.9);
    tl.set(S.plot, { lineProg: 0, slopeAlpha: 0 }, t);
    hide([R.axisXLabel, R.axisYLabel, ...R.plotPts], t);
  });
  say('b2', (t) => {
    show(R.axisXLabel, t + W('b2', 'horizontal'), 0.45);
    show(R.axisYLabel, t + W('b2', 'vertical'), 0.45);
  });
  say('b3', (t) => {
    show(R.plotPts[0], t + W('b3', 'zero'), 0.35);
    show(R.plotPts[1], t + W('b3', 'two'), 0.35);
    show(R.plotPts[2], t + W('b3', 'four'), 0.35);
    show(R.plotPts[3], t + W('b3', 'six'), 0.35);
  });
  say('b4', (t) => {
    tl.to(S.plot, { lineProg: 1, duration: 1.4, ease: 'power1.inOut' }, t + W('b4', 'join'));
    const u1 = A.text(1020, 470, 'Straight slanted line', { size: 36, color: C.yellow });
    const u2 = A.text(1020, 522, '\u2192 Uniform motion (10 m/s)', { size: 34, color: C.green });
    draw(u1, t + W('b4', 'straight'));
    draw(u2, t + W('b4', 'uniform') - 0.1);
    keep.b = [u1, u2];
  });
  say('b5', (t) => {
    tl.to(S.plot, { slopeAlpha: 1, duration: 0.7 }, t + W('b5', 'triangle'));
    const f1 = A.text(1020, 610, 'Slope = \u0394d / \u0394t', { size: 38, color: C.chalk });
    const f2 = A.text(1020, 668, '      = 40 m / 4 s = 10 m/s', { size: 38, color: C.yellow });
    draw(f1, t + W('b5', 'forty') - 0.2);
    draw(f2, t + W('b5', 'steepness') - 0.3);
    keep.b.push(f1, f2);
  });
  note('On a distance\u2013time graph, time goes on the x-axis, distance on the y-axis, and the slope (\u0394d / \u0394t) equals the speed.');

  /* ======================= 3. Four NCERT graph signatures ======================= */
  chapter('Four classic graph shapes', 'Read any journey at a glance');
  say('f1', (t) => {
    erase(keep.b, t);
    scene(R.plot, R.four, t + 0.15, 0.9);
    tl.set(S.four, { c1: 0, c2: 0, c3: 0, c4: 0, hi: 0 }, t);
    hide(R.fourCards.map((c) => c.g), t);
  });
  say('f2', (t) => {
    show(R.fourCards[0].g, t + 0.15, 0.45);
    tl.set(S.four, { hi: 1 }, t + 0.15);
    tl.to(S.four, { c1: 1, duration: 1.2, ease: 'power1.inOut' }, t + W('f2', 'flat'));
  });
  say('f3', (t) => {
    show(R.fourCards[1].g, t + 0.15, 0.45);
    tl.set(S.four, { hi: 2 }, t + 0.15);
    tl.to(S.four, { c2: 1, duration: 1.2, ease: 'power1.inOut' }, t + W('f3', 'gentle'));
  });
  say('f4', (t) => {
    show(R.fourCards[2].g, t + 0.15, 0.45);
    tl.set(S.four, { hi: 3 }, t + 0.15);
    tl.to(S.four, { c3: 1, duration: 1.1, ease: 'power1.inOut' }, t + W('f4', 'steep'));
  });
  say('f5', (t) => {
    show(R.fourCards[3].g, t + 0.15, 0.45);
    tl.set(S.four, { hi: 4 }, t + 0.15);
    tl.to(S.four, { c4: 1, duration: 1.3, ease: 'power1.inOut' }, t + W('f5', 'curved'));
    tl.set(S.four, { hi: 0 }, t + 5.2);
  });
  note('Flat horizontal line = at rest; gentle straight line = slow uniform speed; steep straight line = fast uniform speed; curved line = non-uniform speed.');

  /* ======================= 4. Live Graph Story Builder Lab ======================= */
  chapter('Build your own graph story', 'Direct the cyclist live');
  say('l1', (t) => {
    scene(R.four, R.builder, t + 0.15, 0.9);
    tl.call(() => Sc.clearStory(), null, t + 0.2);
  });
  say('l2', null, 0.25);

  B.gate({
    id: 'graphlab',
    label: 'Build a graph story',
    open(ctx) {
      Sc.clearStory();
      const chip = ctx.panel(
        `<span class="chip-step">Graph builder</span>
         <button class="pill-btn" data-act="slow">Pedal Slow</button>
         <button class="pill-btn" data-act="stop">Stop for Water</button>
         <button class="pill-btn" data-act="fast">Sprint Fast</button>
         <button class="pill-btn" data-act="curve">Curve (Speed Up)</button>
         <button class="pill-btn" data-act="reset">Reset</button>
         <span class="chip-step" id="gbProg">0/3 segments · include a Stop</span>`,
        'chip wide', false
      );

      let segs = 0;
      let hasStop = false;
      let curT = 0;
      let curD = 0;
      let busy = false;
      let unlocked = false;
      let activeTween = null;
      const saidKind = new Set();

      const progEl = chip.querySelector('#gbProg');
      const actBtns = [...chip.querySelectorAll('[data-act]')].filter((b) => b.dataset.act !== 'reset');
      const resetBtn = chip.querySelector('[data-act="reset"]');

      const updateStatus = () => {
        if (unlocked) {
          progEl.textContent = segs >= 4 ? 'Full 12 s journey ready!' : `${segs} segments plotted!`;
        } else {
          const stopHint = hasStop ? 'Stop included' : 'include a Stop';
          progEl.textContent = `${segs}/3 segments \u00b7 ${stopHint}`;
        }
        actBtns.forEach((b) => { b.disabled = busy || segs >= 4; });
      };

      const sayMap = { slow: 'lab_slow', stop: 'lab_stop', fast: 'lab_fast', curve: 'lab_curve' };

      actBtns.forEach((b) => b.addEventListener('click', () => {
        if (busy || segs >= 4) return;
        const kind = b.dataset.act;
        busy = true;
        actBtns.forEach((x) => { x.disabled = true; x.classList.toggle('is-on', x === b); });

        activeTween = Sc.addStorySegment(kind, curT, curD, async (nextT, nextD) => {
          busy = false;
          curT = nextT;
          curD = nextD;
          segs++;
          if (kind === 'stop') hasStop = true;
          updateStatus();

          if (segs >= 3 && hasStop && !unlocked) {
            unlocked = true;
            updateStatus();
            ctx.record('graphlab', { correct: true, attempts: 1 });
            await ctx.say('lab_done');
            if (!ctx.closed) ctx.continueBtn(chip, 'Continue');
          } else if (!saidKind.has(kind)) {
            saidKind.add(kind);
            ctx.say(sayMap[kind]);
          }
        });
      }));

      resetBtn.addEventListener('click', () => {
        if (activeTween) { activeTween.kill(); activeTween = null; }
        busy = false;
        segs = 0;
        hasStop = false;
        curT = 0;
        curD = 0;
        actBtns.forEach((x) => x.classList.remove('is-on'));
        Sc.clearStory();
        updateStatus();
      });

      ctx.onClose(() => {
        if (activeTween) activeTween.kill();
      });
    }
  });

  /* ======================= 5. Match the Graph Shape & NCERT Check ======================= */
  chapter('Match the graph shape', 'Sort and final check');
  say('s0', (t) => {
    scene(R.builder, R.board, t + 0.1, 0.8);
  }, 0.2);

  B.sortGate({
    id: 'shapesort',
    kicker: 'Match the graph shape',
    prompt: 'Which kind of motion does this distance\u2013time graph feature show?',
    bins: [
      { key: 'rest', label: 'At Rest' },
      { key: 'uni', label: 'Uniform Speed' },
      { key: 'non', label: 'Non-Uniform Speed' }
    ],
    items: [
      { label: 'Flat horizontal line', bin: 'rest', fb: 's_err_rest' },
      { label: 'Steep straight line', bin: 'uni', fb: 's_err_uni' },
      { label: 'Curved line getting steeper', bin: 'non', fb: 's_err_non' },
      { label: 'Gentle straight line', bin: 'uni', fb: 's_err_uni' },
      { label: 'Distance stays at 40 m for 5 min', bin: 'rest', fb: 's_err_rest' },
      { label: 'S-shaped wavy line', bin: 'non', fb: 's_err_non' }
    ],
    ok: 's_ok'
  });

  say('c0', null, 0.2);

  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 3', next: 'Next question',
    prompt: 'On a distance\u2013time graph, a bus\u2019s motion is a straight line parallel to the time axis. What is the bus doing?',
    options: [
      { label: 'Moving at a very high constant speed', fb: 'q1_fast' },
      { label: 'Parked and at rest', correct: true },
      { label: 'Speeding up steadily', fb: 'q1_acc' },
      { label: 'Moving in a circle', fb: 'q1_cir' }
    ],
    ok: 'q1_ok'
  });

  const twoCarsSvg = `<svg class="qdiag" viewBox="0 0 600 220" style="max-height:190px;background:#F7F3E7;border:2px solid #D8D1C0">
    <line x1="70" y1="185" x2="540" y2="185" stroke="#142742" stroke-width="3"/>
    <line x1="70" y1="185" x2="70" y2="25" stroke="#142742" stroke-width="3"/>
    <text x="548" y="191" font-family="Plex,sans-serif" font-size="18" font-weight="600" fill="#142742">Time</text>
    <text x="58" y="34" font-family="Plex,sans-serif" font-size="18" font-weight="600" fill="#142742" text-anchor="end">Dist</text>
    <line x1="70" y1="185" x2="310" y2="38" stroke="#D94E34" stroke-width="5" stroke-linecap="round"/>
    <text x="322" y="48" font-family="Plex,sans-serif" font-size="22" font-weight="600" fill="#D94E34">Car A</text>
    <line x1="70" y1="185" x2="495" y2="110" stroke="#2B6CB0" stroke-width="5" stroke-linecap="round"/>
    <text x="505" y="116" font-family="Plex,sans-serif" font-size="22" font-weight="600" fill="#2B6CB0">Car B</text>
  </svg>`;

  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 3', next: 'Last question',
    prompt: 'Look at the distance\u2013time graph for Car A and Car B. Which car is moving faster?',
    extra: twoCarsSvg,
    options: [
      { label: 'Car A, because its line is steeper', correct: true },
      { label: 'Car B, because its line is closer to the time axis', fb: 'q2_b' },
      { label: 'Both move at the same speed because both lines are straight', fb: 'q2_same' },
      { label: 'We cannot tell from a distance\u2013time graph', fb: 'q2_cant' }
    ],
    ok: 'q2_ok'
  });

  B.mcqGate({
    id: 'q3', kicker: 'Question 3 of 3', next: 'Finish Chapter 13',
    prompt: 'What does a curved line on a distance\u2013time graph tell you about an object\u2019s motion?',
    options: [
      { label: 'The object is standing still', fb: 'q3_still' },
      { label: 'The object is moving at a constant uniform speed', fb: 'q3_uni' },
      { label: 'The object\u2019s speed is changing (non-uniform motion)', correct: true },
      { label: 'The object is moving along a curved road', fb: 'q3_road' }
    ],
    ok: 'q3_ok'
  });

  /* ======================= 6. Chapter 13 Finale ======================= */
  chapter('Chapter 13 Finale', 'Motion and Time complete');
  say('w1', (t) => {
    const h = A.text(800, 210, 'Chapter 13 Complete', { size: 60, color: C.yellow, anchor: 'middle' });
    const u = A.line(480, 238, 1120, 236, C.yellow, 4);
    draw([h, u], t + 0.15, 0.5, 0.25);
    keep.w = [h, u];
  });
  say('w2', (t) => {
    const ls = A.lines(240, 325, [
      '1. Slow & fast motion \u2014 comparing distance in equal time',
      '2. Speed = Distance / Time (m/s and km/h)',
      '3. Pendulums & clocks \u2014 periodic beats measure time',
      '4. Speedometer (instant speed) & Odometer (total distance)',
      '5. Distance\u2013Time graphs \u2014 slope tells the whole story'
    ], { size: 32, lh: 62 });
    draw(ls[0], t + W('w2', 'slow') - 0.1);
    draw(ls[1], t + W('w2', 'speed') - 0.1);
    draw(ls[2], t + W('w2', 'pendulums') - 0.1);
    draw(ls[3], t + W('w2', 'dashboards') - 0.1);
    draw(ls[4], t + W('w2', 'graphs') - 0.1);
  }, 0.8);

  B.endGate({
    title: 'Chapter 13 Complete: Motion and Time Mastered',
    mission: 'Sketch a quick distance\u2013time graph of your walk or ride to school tomorrow, marking every flat pause at a traffic light or gate, and compare which stretch was steepest.'
  });

  B.finish();
})();
