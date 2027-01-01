/* 13.1 Fast, Slow & How Speed Works (v = d ÷ t) — lesson timeline */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'motion-13-1',
    title: '13.1 Fast, Slow & How Speed Works (v = d \u00f7 t)',
    crumb: 'Physics \u00b7 Class 7 \u00b7 Motion and Time',
    kicker: 'Motion & Time \u00b7 Lesson 1 of 5',
    intro: 'Who is really faster on the morning road to school? Ms. Asha unpacks speed, tests vehicles on a live 600 metre track, and sorts everyday motion.',
    teacher: 'Ms. Asha',
    nextTitle: '13.2 Clocks Through History',
    nextHref: '../ch02/index.html',
    nextLessonId: '96c611c8-a39d-4f6f-a55b-2297dddf803a',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, keep } = B;

  /* ======================= 1. The Morning Race ======================= */
  chapter('The morning race', 'Distance and time together');
  hold(0.35);
  say('a1', (t) => {
    const h = A.text(800, 145, 'Morning race to the school gate', { size: 54, anchor: 'middle', color: C.yellow });
    const u = A.line(370, 165, 1230, 163, C.yellow);
    draw([h, u], t + 0.2, 0.5, 0.4);
    keep.a1 = [h, u];
  });
  say('a2', (t) => {
    const b1 = A.box(150, 230, 560, 260, C.blue, 3);
    const n1 = A.text(195, 295, 'Aarav (running)', { size: 38, color: C.blue });
    const d1 = A.text(195, 365, 'Distance = 100 m', { size: 34 });
    const t1 = A.text(195, 425, 'Time = 20 s', { size: 34, color: C.yellow });

    const b2 = A.box(890, 230, 560, 260, C.green, 3);
    const n2 = A.text(935, 295, 'Meera (cycling)', { size: 38, color: C.green });
    const d2 = A.text(935, 365, 'Distance = 300 m', { size: 34 });
    const t2 = A.text(935, 425, 'Time = 50 s', { size: 34, color: C.yellow });

    draw([b1, n1, d1, t1], t + W('a2', 'aarav'), 0.45, 0.22);
    draw([b2, n2, d2, t2], t + W('a2', 'meera'), 0.45, 0.22);
    keep.a2 = [b1, n1, d1, t1, b2, n2, d2, t2];
  });
  say('a3', (t) => {
    const q = A.text(800, 615, 'Who is moving faster?', { size: 52, anchor: 'middle', color: C.yellow });
    draw(q, t + W('a3', 'faster') - 0.5);
    keep.a3 = [q];
  }, 0.25);

  B.pollGate({
    id: 'predict', kicker: 'Your first guess',
    prompt: 'Aarav runs 100 m in 20 s. Meera cycles 300 m in 50 s. Who is faster?',
    options: [
      { key: 'aarav', label: 'Aarav, because 20 s is shorter than 50 s', reply: 'p_aarav' },
      { key: 'meera', label: 'Meera, because she covers more metres each second', reply: 'p_meera' },
      { key: 'same', label: 'Hard to tell without doing the maths', reply: 'p_same' },
      { key: 'cant', label: 'You cannot compare a runner and a cyclist', reply: 'p_cant' }
    ]
  });

  /* ======================= 2. How Speed Works ======================= */
  chapter('How speed works', 'v = d \u00f7 t and units');
  say('b1', (t) => {
    erase([keep.a1, keep.a3], t);
    const h = A.text(800, 140, 'Fair test: how far in 1 single second?', { size: 48, anchor: 'middle', color: C.yellow });
    draw(h, t + W('b1', 'fair'));
    keep.b1 = [h];
  });
  say('b2', (t) => {
    const s1 = A.text(195, 560, '100 m \u00f7 20 s = 5 m/s', { size: 38, color: C.blue });
    draw(s1, t + W('b2', 'divide'));
    keep.b2 = [s1];
  });
  say('b3', (t) => {
    const s2 = A.text(935, 560, '300 m \u00f7 50 s = 6 m/s', { size: 38, color: C.green });
    const tk = A.tick(1375, 548, 18, C.green);
    draw(s2, t + W('b3', 'divide'));
    draw(tk, t + W('b3', 'meera', 2));
    keep.b3 = [s2, tk];
  });
  say('b4', (t) => {
    erase([keep.a2, keep.b1, keep.b2, keep.b3], t);
    const f1 = A.text(800, 220, 'Speed = Total Distance \u00f7 Total Time', { size: 48, anchor: 'middle', color: C.chalk });
    const box = A.box(550, 285, 500, 130, C.yellow, 4);
    const f2 = A.text(800, 372, 'v = d \u00f7 t', { size: 68, anchor: 'middle', color: C.yellow });
    draw(f1, t + W('b4', 'speed'));
    draw([box, f2], t + W('b4', 'v') - 0.1, 0.5, 0.25);
    keep.b4 = [f1, box, f2];
  });
  say('b5', (t) => {
    const u1 = A.text(240, 515, 'SI unit: m/s  (metres per second)', { size: 34, color: C.blue });
    const u2 = A.text(240, 575, 'Road unit: km/h  (kilometres per hour)', { size: 34, color: C.green });
    draw(u1, t + W('b5', 'metres'));
    draw(u2, t + W('b5', 'kilometres'));
    keep.b5 = [u1, u2];
  });
  say('b6', (t) => {
    const c1 = A.text(800, 665, 'm/s  \u00d7 3.6  \u2192  km/h      |      20 m/s = 72 km/h', { size: 36, anchor: 'middle', color: C.yellow });
    draw(c1, t + W('b6', 'multiply'));
    keep.b6 = [c1];
  });
  note('Speed = Total Distance \u00f7 Total Time (v = d \u00f7 t). SI unit is m/s; multiply by 3.6 to get km/h.');

  /* ======================= 3. Live Race Track Lab ======================= */
  chapter('Live race track lab', 'Test distance and time');
  say('c1', (t) => {
    erase([keep.b4, keep.b5, keep.b6], t);
    scene(R.board, R.track, t + 0.1, 0.9);
    tl.set(S.race, { dist: 300, time: 20, progress: 0, elapsed: 0 }, t + 0.1);
  });
  say('c2', null, 0.2);

  B.gate({
    id: 'racelab', label: 'Race track lab',
    open(ctx) {
      const chip = ctx.panel(
        `<span class="chip-step">Lab</span>
         <span style="font-size:21px;color:#545C6B">Distance:</span>
         <button class="pill-btn" data-d="120">120 m</button>
         <button class="pill-btn is-on" data-d="300">300 m</button>
         <button class="pill-btn" data-d="600">600 m</button>
         <span style="font-size:21px;color:#545C6B;margin-left:8px">Time:</span>
         <button class="pill-btn" data-t="10">10 s</button>
         <button class="pill-btn is-on" data-t="20">20 s</button>
         <button class="pill-btn" data-t="30">30 s</button>
         <button class="btn-go" data-act="run" style="height:52px;font-size:22px;padding:0 22px">Run race</button>
         <span class="chip-step" data-status>0 of 2 runs</span>`,
        'chip wide', false
      );
      let curD = 300, curT = 20, anim = null, unlocked = false;
      const seen = new Set();
      const statusEl = chip.querySelector('[data-status]');

      const syncSetup = () => {
        if (anim) { anim.kill(); anim = null; }
        S.race.dist = curD; S.race.time = curT;
        S.race.progress = 0; S.race.elapsed = 0;
        Sc.render();
      };
      syncSetup();

      chip.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
        curD = +b.dataset.d;
        chip.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('is-on', x === b));
        syncSetup();
      }));
      chip.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
        curT = +b.dataset.t;
        chip.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('is-on', x === b));
        syncSetup();
      }));

      chip.querySelector('[data-act="run"]').addEventListener('click', () => {
        if (anim) anim.kill();
        S.race.dist = curD; S.race.time = curT;
        S.race.progress = 0; S.race.elapsed = 0;
        // Scale visual duration nicely (1.4s..2.8s) so 10s feels quick and 30s feels longer
        const visualDur = 0.9 + (curT / 30) * 1.9;
        anim = gsap.to(S.race, {
          progress: 1,
          elapsed: curT,
          duration: visualDur,
          ease: 'none',
          onComplete: async () => {
            seen.add(`${curD}-${curT}`);
            statusEl.textContent = seen.size >= 2 ? '2+ setups tested' : `${seen.size} of 2 runs`;
            if (seen.size >= 2 && !unlocked) {
              unlocked = true;
              ctx.record('racelab', { correct: true, attempts: 1 });
              await ctx.say('c_lab_done');
              if (!ctx.closed) ctx.continueBtn(chip);
            }
          }
        });
      });

      ctx.onClose(() => { if (anim) anim.kill(); });
    }
  });

  /* ======================= 4. Three Types of Motion ======================= */
  chapter('Three types of motion', 'Straight-line, circular, periodic');
  say('d1', (t, dur) => {
    scene(R.track, R.types, t + 0.1, 0.9);
    const h = A.text(800, 120, 'Three Everyday Types of Motion', { size: 48, anchor: 'middle', color: C.yellow });
    draw(h, t + 0.5);
    tl.fromTo(S.types, { t: 0 }, { t: 18, duration: 24, ease: 'none' }, t);
    keep.d1 = [h];
  });
  say('d2', (t) => {
    const l = A.text(330, 648, 'falling mango', { size: 28, anchor: 'middle', color: C.yellow });
    draw(l, t + W('d2', 'mango'));
    keep.d1.push(l);
  });
  say('d3', (t) => {
    const l = A.text(800, 648, 'ceiling fan blade', { size: 28, anchor: 'middle', color: C.blue });
    draw(l, t + W('d3', 'fan'));
    keep.d1.push(l);
  });
  say('d4', (t) => {
    const l = A.text(1270, 648, 'swinging pendulum', { size: 28, anchor: 'middle', color: C.green });
    draw(l, t + W('d4', 'swing'));
    keep.d1.push(l);
  });
  note('Everyday motions include straight-line (rectilinear), circular, and periodic (repeating) motion.');
  say('d5', null, 0.2);

  B.sortGate({
    id: 'sort_motion', kicker: 'Sort them',
    prompt: 'Which type of motion is each everyday example?',
    bins: [
      { key: 'rect', label: 'Straight-line' },
      { key: 'circ', label: 'Circular' },
      { key: 'per', label: 'Periodic' }
    ],
    items: [
      { label: 'Marching soldier', bin: 'rect', fb: 's_rect' },
      { label: 'Ceiling fan blade', bin: 'circ', fb: 's_circ' },
      { label: 'Playground swing', bin: 'per', fb: 's_per' },
      { label: 'Falling mango', bin: 'rect', fb: 's_rect' },
      { label: 'Bicycle wheel rim', bin: 'circ', fb: 's_circ' },
      { label: 'Swinging pendulum', bin: 'per', fb: 's_per' }
    ],
    ok: 's_ok'
  });

  /* ======================= 5. Uniform vs Non-uniform ======================= */
  chapter('Uniform vs non-uniform', 'Constant speed vs changing speed');
  say('e1', (t) => {
    erase(keep.d1, t);
    scene(R.types, R.uni, t + 0.1, 0.9);
    tl.set(S.uni, { p: 0 }, t + 0.1);
  });
  say('e2', (t, dur) => {
    tl.to(S.uni, { p: 1, duration: dur + 4.5, ease: 'none' }, t + 0.3);
  });
  say('e3', (t) => {
    const avg = A.text(1180, 712, 'Average speed = Total d \u00f7 Total t', { size: 32, anchor: 'middle', color: C.yellow });
    draw(avg, t + W('e3', 'average'));
    keep.e3 = [avg];
  });
  note('Uniform motion means constant speed along a straight line; non-uniform motion has changing speed.');

  /* ======================= 6. Check Yourself ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('f0', (t) => {
    erase(keep.e3, t);
    scene(R.uni, R.board, t + 0.1, 0.8);
  }, 0.25);

  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 3', next: 'Next question',
    prompt: 'A school bus travels 300 m in 20 s. What is its speed?',
    options: [
      { label: '15 m/s', correct: true },
      { label: '6000 m/s', fb: 'q1_mult' },
      { label: '0.07 m/s', fb: 'q1_flip' },
      { label: '280 m/s', fb: 'q1_sub' }
    ],
    ok: 'q1_ok'
  });

  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 3', next: 'Last question',
    prompt: 'A train moves at 72 km/h. What is its speed in m/s?',
    options: [
      { label: '259.2 m/s', fb: 'q2_mult' },
      { label: '20 m/s', correct: true },
      { label: '36 m/s', fb: 'q2_wrong' },
      { label: '10 m/s', fb: 'q2_wrong' }
    ],
    ok: 'q2_ok'
  });

  B.mcqGate({
    id: 'q3', kicker: 'Question 3 of 3', next: 'Finish',
    prompt: 'When is an object said to be in uniform motion?',
    options: [
      { label: 'When its speed keeps increasing on a highway', fb: 'q3_change' },
      { label: 'When it stands completely still at rest', fb: 'q3_rest' },
      { label: 'When it moves along a straight line at a constant speed', correct: true },
      { label: 'Whenever it moves in any circle', fb: 'q3_circle' }
    ],
    ok: 'q3_ok'
  });

  /* ======================= 7. Wrap Up ======================= */
  chapter('What we learned', 'Speed and motion');
  say('w1', (t) => {
    const h = A.text(140, 175, 'Key ideas from Lesson 1', { size: 48, color: C.yellow });
    const u = A.line(140, 198, 620, 196, C.yellow);
    const l = A.lines(160, 275, [
      'Speed: v = d \u00f7 t  (SI unit: m/s)',
      'Convert: m/s \u00d7 3.6 = km/h',
      'Three types: straight-line, circular, periodic',
      'Uniform = constant speed in a straight line'
    ], { size: 36, lh: 62 });
    draw([h, u], t + 0.2, 0.5, 0.35);
    draw(l[0], t + W('w1', 'speed'));
    draw(l[1], t + W('w1', 'kilometres') - 0.3);
    draw(l[2], t + W('w1', 'circular') - 0.3);
    draw(l[3], t + W('w1', 'periodic') + 0.2);
  });
  say('w2', (t) => {
    const nx = A.text(160, 585, 'Next: Sundials, sandglasses and Galileo\u2019s chandelier', { size: 36, color: C.green });
    draw(nx, t + W('w2', 'next'));
  }, 0.7);

  B.endGate({
    title: 'You can measure and compare speed',
    mission: 'Next time you walk to the corner shop, count your steps for 10 seconds and estimate your walking speed in metres per second.'
  });

  B.finish();
})();
