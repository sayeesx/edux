/* 13.3 Galileo's Simple Pendulum & Time Period (T = t ÷ n) — lesson timeline */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'motion-13-3',
    title: "13.3 Galileo's Simple Pendulum & Time Period (T = t \u00f7 n)",
    crumb: 'Physics \u00b7 Class 7 \u00b7 Motion and Time',
    kicker: 'Motion & Time \u00b7 Lesson 3 of 5',
    intro: 'Does a heavy brass bob swing faster than a light wooden one? Ms. Asha unpacks oscillations, then hands you a live pendulum lab to test Galileo\u2019s law.',
    teacher: 'Ms. Asha',
    nextTitle: '13.4 Inside a Clock & Speedometer',
    nextHref: '../ch04/index.html',
    nextLessonId: '13411094-750d-45c9-aa7d-2d12c9dd4a21',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, keep } = B;

  /* ======================= 1. Light Bob vs Heavy Bob ======================= */
  chapter('Light bob vs heavy bob', 'A classic physics surprise');
  hold(0.35);
  say('a1', (t) => {
    scene(R.board, R.hook, t + 0.05, 0.7);
    tl.fromTo(S.intro, { t: 0 }, { t: 0, duration: 0.01 }, t);
  });
  say('a2', (t) => {
    const a1 = A.circle(540, 529, 36, 36, C.blue, 3);
    const a2 = A.circle(1060, 529, 46, 46, C.yellow, 3);
    draw(a1, t + W('a2', 'light'));
    draw(a2, t + W('a2', 'heavy'));
    keep.a2 = [a1, a2];
  });
  say('a3', (t) => {
    erase(keep.a2, t);
    tl.to(S.intro, { t: 3.2, duration: 4.5, ease: 'power1.inOut' }, t + W('a3', 'let'));
  }, 0.25);

  B.pollGate({
    id: 'predict', kicker: 'Your first guess',
    prompt: 'Both strings have the exact same length. Which pendulum swings faster?',
    options: [
      { key: 'heavy', label: 'The heavy 200 g brass bob', reply: 'p_heavy' },
      { key: 'light', label: 'The light 50 g wooden bob', reply: 'p_light' },
      { key: 'same', label: 'Both take the exact same time', reply: 'p_same' }
    ]
  });

  /* ======================= 2. Anatomy & One Oscillation ======================= */
  chapter('Parts of a pendulum', 'What counts as one oscillation');
  say('b1', (t) => {
    scene(R.hook, R.anatomy, t + 0.1, 0.9);
    tl.set(S.anat, { phase: 0 }, t + 0.1);
    const ll = A.text(725, 355, 'length L', { size: 30, color: C.yellow, anchor: 'end' });
    const bl = A.text(850, 540, 'metallic bob', { size: 30, color: C.yellow });
    draw(ll, t + W('b1', 'length'));
    draw(bl, t + W('b1', 'bob'));
    keep.b1 = [ll, bl];
  });
  say('b2', (t) => {
    const o = A.circle(800, 530, 38, 38, C.blue, 3);
    draw(o, t + W('b2', 'mean'));
    keep.b1.push(o);
  });
  say('b3', (t, dur) => {
    erase(keep.b1, t);
    tl.to(S.anat, { phase: 1, duration: dur, ease: 'none' }, t + W('b3', 'release'));
  });
  say('b4', (t, dur) => {
    show(R.oscBadge, t + W('b4', 'complete'));
    tl.fromTo(S.anat, { phase: 0 }, { phase: 1, duration: dur * 0.72, ease: 'none' }, t + W('b4', 'o') - 0.1);
  });
  say('b5', (t) => {
    const tp = A.text(800, 240, 'Time Period (T) = time for 1 oscillation', { size: 36, anchor: 'middle', color: C.green });
    draw(tp, t + W('b5', 'time', 2));
    keep.b5 = [tp];
  });
  note('One complete oscillation of a pendulum is O \u2192 A \u2192 O \u2192 B \u2192 O (or A \u2192 B \u2192 A). Its time is the Time Period (T).');

  /* ======================= 3. Live Pendulum Lab ======================= */
  chapter('Live pendulum lab', 'Test mass and string length');
  say('c1', (t) => {
    erase(keep.b5, t);
    scene(R.anatomy, R.lab, t + 0.1, 0.9);
    tl.set(S.lab, { mass: 'light', len: 'med', phase: 0, elapsed: 0, running: false }, t + 0.1);
  });
  say('c2', null, 0.2);

  B.gate({
    id: 'pendlab', label: 'Pendulum lab',
    open(ctx) {
      const chip = ctx.panel(
        `<span class="chip-step">Lab</span>
         <span style="font-size:20px;color:#545C6B">Mass:</span>
         <button class="pill-btn is-on" data-m="light">Light 50 g</button>
         <button class="pill-btn" data-m="heavy">Heavy 200 g</button>
         <span style="font-size:20px;color:#545C6B;margin-left:6px">Length:</span>
         <button class="pill-btn" data-l="short">Short 0.5 m</button>
         <button class="pill-btn is-on" data-l="med">Med 1.0 m</button>
         <button class="pill-btn" data-l="long">Long 2.0 m</button>
         <button class="btn-go" data-act="run" style="height:52px;font-size:21px;padding:0 20px">Time 5 swings</button>
         <span class="chip-step" data-status>Test both masses &amp; 2 lengths</span>`,
        'chip wide', false
      );
      let anim = null, unlocked = false, toldMass = false;
      const massesTested = new Set(), lengthsTested = new Set();
      const statusEl = chip.querySelector('[data-status]');

      const resetPend = () => {
        if (anim) { anim.kill(); anim = null; }
        S.lab.phase = 0; S.lab.elapsed = 0; S.lab.running = false;
        Sc.render();
      };
      resetPend();

      chip.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
        S.lab.mass = b.dataset.m;
        chip.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('is-on', x === b));
        resetPend();
      }));
      chip.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => {
        S.lab.len = b.dataset.l;
        chip.querySelectorAll('[data-l]').forEach((x) => x.classList.toggle('is-on', x === b));
        resetPend();
      }));

      chip.querySelector('[data-act="run"]').addEventListener('click', () => {
        if (anim) anim.kill();
        const cfg = Sc.LEN_CFG[S.lab.len] || Sc.LEN_CFG.med;
        const t5 = cfg.T * 5; // 7.0s, 10.0s, or 14.0s simulated stopwatch time
        // Visual animation takes ~2.4s..4.2s so learner sees 5 clear swings without waiting 14 seconds!
        const visualDur = cfg.T * 1.45;
        S.lab.phase = 0; S.lab.elapsed = 0; S.lab.running = true;

        anim = gsap.to(S.lab, {
          phase: 5,
          elapsed: t5,
          duration: visualDur,
          ease: 'none',
          onComplete: async () => {
            S.lab.running = false;
            const mLbl = S.lab.mass === 'heavy' ? 'Heavy 200 g' : 'Light 50 g';
            Sc.addLogRow(mLbl, cfg.label, t5, cfg.T);
            massesTested.add(S.lab.mass);
            lengthsTested.add(S.lab.len);

            const mOk = massesTested.size >= 2;
            const lOk = lengthsTested.size >= 2;
            statusEl.textContent = (mOk && lOk)
              ? 'Galileo\u2019s law verified'
              : `Masses: ${massesTested.size}/2 \u00b7 Lengths: ${lengthsTested.size}/2`;

            if (mOk && !lOk && !toldMass && !ctx.closed) {
              toldMass = true;
              await ctx.say('c_mass');
            }
            if (mOk && lOk && !unlocked && !ctx.closed) {
              unlocked = true;
              ctx.record('pendlab', { correct: true, attempts: 1 });
              await ctx.say('c_lab_done');
              if (!ctx.closed) ctx.continueBtn(chip);
            }
          }
        });
      });

      ctx.onClose(() => { if (anim) anim.kill(); });
    }
  });
  note('For a given string length, a pendulum\u2019s time period T is constant and does NOT depend on the bob\u2019s mass.');

  /* ======================= 4. Worked NCERT Calculation ======================= */
  chapter('Calculating time period', 'T = t \u00f7 n and timing 20 swings');
  say('d1', (t) => {
    scene(R.lab, R.board, t + 0.1, 0.9);
    const h = A.text(140, 165, 'Worked Example', { size: 46, color: C.yellow });
    const g1 = A.text(160, 245, 'Number of oscillations (n) = 20', { size: 36 });
    const g2 = A.text(160, 305, 'Total time taken (t) = 40 s', { size: 36 });
    draw(h, t + 0.2);
    draw(g1, t + W('d1', 'twenty'));
    draw(g2, t + W('d1', 'forty'));
    keep.d = [h, g1, g2];
  });
  say('d2', (t) => {
    const box = A.box(870, 195, 560, 130, C.yellow, 4);
    const eq = A.text(1150, 282, 'T = t \u00f7 n', { size: 64, anchor: 'middle', color: C.yellow });
    draw([box, eq], t + W('d2', 't', 2) - 0.1, 0.5, 0.25);
    keep.d.push(box, eq);
  });
  say('d3', (t) => {
    const calc = A.text(160, 415, 'T = 40 s \u00f7 20 = 2.0 s', { size: 52, color: C.green });
    const u = A.line(160, 438, 695, 436, C.green);
    draw([calc, u], t + W('d3', 'forty'), 0.5, 0.3);
    keep.d.push(calc, u);
  });
  say('d4', (t) => {
    const q = A.text(160, 545, 'Why time 20 swings instead of 1?', { size: 38, color: C.blue });
    draw(q, t + W('d4', 'twenty'));
    keep.d.push(q);
  });
  say('d5', (t) => {
    const e1 = A.text(180, 610, '1 swing error:  0.2 s', { size: 32, color: C.pink });
    const e2 = A.text(680, 610, '20 swings error:  0.2 s \u00f7 20 = 0.01 s', { size: 32, color: C.green });
    draw(e1, t + W('d5', 'single'));
    draw(e2, t + W('d5', 'twenty'));
    keep.d.push(e1, e2);
  });
  note('Time Period T = total time (t) \u00f7 number of oscillations (n). Timing 20 swings reduces reaction-time error.');

  /* ======================= 5. Check Yourself ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('e0', (t) => {
    erase(keep.d, t);
  }, 0.25);

  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 3', next: 'Next question',
    prompt: 'A simple pendulum completes 20 oscillations in 32 s. What is its time period?',
    options: [
      { label: '0.625 s', fb: 'q1_flip' },
      { label: '1.6 s', correct: true },
      { label: '12 s', fb: 'q1_sub' },
      { label: '640 s', fb: 'q1_mult' }
    ],
    ok: 'q1_ok'
  });

  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 3', next: 'Last question',
    prompt: 'Starting from the mean position O, which path completes one full oscillation?',
    options: [
      { label: 'O \u2192 A', fb: 'q2_quarter' },
      { label: 'O \u2192 A \u2192 O', fb: 'q2_half' },
      { label: 'O \u2192 A \u2192 O \u2192 B', fb: 'q2_three' },
      { label: 'O \u2192 A \u2192 O \u2192 B \u2192 O', correct: true }
    ],
    ok: 'q2_ok'
  });

  B.mcqGate({
    id: 'q3', kicker: 'Question 3 of 3', next: 'Finish',
    prompt: 'You double the mass of a pendulum bob while keeping the string length the same. What happens to its time period T?',
    options: [
      { label: 'It becomes half as long (swings twice as fast)', fb: 'q3_fast' },
      { label: 'It doubles (swings half as fast)', fb: 'q3_slow' },
      { label: 'It stays the exact same', correct: true },
      { label: 'It drops to zero', fb: 'q3_zero' }
    ],
    ok: 'q3_ok'
  });

  /* ======================= 6. Wrap Up ======================= */
  chapter('What we learned', 'Galileo\u2019s pendulum law');
  say('w1', (t) => {
    const h = A.text(140, 175, 'Key ideas from Lesson 3', { size: 48, color: C.yellow });
    const u = A.line(140, 198, 620, 196, C.yellow);
    const l = A.lines(160, 275, [
      'One oscillation: O \u2192 A \u2192 O \u2192 B \u2192 O',
      'Time period: T = t \u00f7 n',
      'T depends on string length L, NOT on bob mass',
      'Time 20 swings to shrink stopwatch error'
    ], { size: 36, lh: 62 });
    draw([h, u], t + 0.2, 0.5, 0.35);
    draw(l[0], t + W('w1', 'oscillation'));
    draw(l[1], t + W('w1', 'period'));
    draw(l[2], t + W('w1', 'length'));
    draw(l[3], t + W('w1', 'mass'));
  });
  say('w2', (t) => {
    const nx = A.text(160, 585, 'Next: Inside a clock, speedometer and odometer', { size: 36, color: C.green });
    draw(nx, t + W('w2', 'speedometers'));
  }, 0.7);

  B.endGate({
    title: 'You have mastered Galileo\u2019s simple pendulum',
    mission: 'Tie a small metal key to a 1-metre thread at home and time 20 gentle swings with a phone stopwatch. Does T come out close to 2.0 seconds?'
  });

  B.finish();
})();
