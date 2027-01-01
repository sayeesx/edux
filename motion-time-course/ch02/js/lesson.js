/* 13.2 Clocks Through History: Sundials to Pendulums — lesson timeline */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'motion-13-2',
    title: '13.2 Clocks Through History: Sundials to Pendulums',
    crumb: 'Physics \u00b7 Class 7 \u00b7 Motion and Time',
    kicker: 'Motion & Time \u00b7 Lesson 2 of 5',
    intro: 'How did people keep appointments before watches existed? Ms. Asha explores sunlit sundials, flowing sand and water clocks, and Galileo\u2019s swinging chandelier.',
    teacher: 'Ms. Asha',
    nextTitle: "13.3 Galileo's Simple Pendulum",
    nextHref: '../ch03/index.html',
    nextLessonId: '4358ef9c-8140-4562-a848-3fa0717cf3a5',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, keep } = B;

  /* ======================= 1. A World Without Clocks ======================= */
  chapter('A world without clocks', 'How would you meet a friend?');
  hold(0.35);
  say('a1', (t) => {
    const h = A.text(800, 210, 'No phones. No watches. No clocks.', { size: 54, anchor: 'middle', color: C.yellow });
    const clk = A.circle(800, 420, 115, 115, C.chalk, 4);
    const cr = A.cross(800, 420, 88, C.pink);
    draw(h, t + 0.2);
    draw([clk, cr], t + W('a1', 'clock') - 0.1, 0.5, 0.25);
    keep.a = [h, clk, cr];
  });
  say('a2', (t) => {
    const q = A.text(800, 620, 'How could you and a friend meet at the exact same time?', { size: 38, anchor: 'middle', color: C.blue });
    draw(q, t + W('a2', 'agree') - 0.3);
    keep.a.push(q);
  }, 0.25);

  B.pollGate({
    id: 'predict', kicker: 'Your first guess',
    prompt: 'With no clocks anywhere, how could you agree to meet your friend tomorrow?',
    options: [
      { key: 'sun', label: 'Meet when the Sun reaches the top of the sky', reply: 'p_sun' },
      { key: 'shadow', label: 'Mark where the banyan tree\u2019s shadow touches', reply: 'p_shadow' },
      { key: 'count', label: 'Count seconds out loud all morning', reply: 'p_count' },
      { key: 'bell', label: 'Wait for the town bell to ring', reply: 'p_bell' }
    ]
  });

  /* ======================= 2. Nature's Clocks ======================= */
  chapter('Nature\u2019s repeating cycles', 'Day, month and year');
  say('b1', (t) => {
    erase(keep.a, t);
    scene(R.board, R.nature, t + 0.1, 0.9);
    const h = A.text(800, 120, 'Nature\u2019s Repeating Events', { size: 48, anchor: 'middle', color: C.yellow });
    draw(h, t + 0.4);
    tl.fromTo(S.nature, { t: 0 }, { t: 16, duration: 22, ease: 'none' }, t);
    keep.b = [h];
  });
  say('b2', (t) => {
    const d = A.text(330, 646, '1 day = sunrise to sunrise', { size: 24, anchor: 'middle', color: C.yellow });
    const m = A.text(800, 646, '1 month = new Moon to new Moon', { size: 23, anchor: 'middle', color: C.blue });
    draw(d, t + W('b2', 'day'));
    draw(m, t + W('b2', 'month'));
    keep.b.push(d, m);
  });
  say('b3', (t) => {
    const y = A.text(1270, 646, '1 year = 1 orbit of the Sun', { size: 24, anchor: 'middle', color: C.green });
    draw(y, t + W('b3', 'year'));
    keep.b.push(y);
  });
  note('Nature\u2019s periodic events defined our first units: 1 day (sunrise to sunrise), 1 month (Moon cycle), 1 year (Earth\u2019s orbit).');

  /* ======================= 3. Live Sundial Lab ======================= */
  chapter('The stone sundial', 'Shadows tell the hour');
  say('c1', (t) => {
    erase(keep.b, t);
    scene(R.nature, R.sundial, t + 0.1, 0.9);
    tl.set(S.sun, { slot: 2, cloudy: 0 }, t + 0.1);
  });
  say('c2', (t) => {
    const g = A.text(565, 442, 'gnomon (pointer)', { size: 28, color: C.yellow });
    const ar = A.arrow(725, 452, 790, 495, -0.1, C.yellow, 3);
    draw([g, ar], t + W('c2', 'gnomon'));
    keep.c2 = [g, ar];
  });
  say('c3', (t) => {
    erase(keep.c2, t);
  }, 0.2);

  B.gate({
    id: 'sundiallab', label: 'Sundial lab',
    open(ctx) {
      const chip = ctx.panel(
        `<span class="chip-step">Sundial</span>
         <button class="pill-btn" data-s="0">8 AM</button>
         <button class="pill-btn" data-s="1">10 AM</button>
         <button class="pill-btn is-on" data-s="2">12 Noon</button>
         <button class="pill-btn" data-s="3">2 PM</button>
         <button class="pill-btn" data-s="4">4 PM</button>
         <button class="pill-btn" data-s="5">Cloudy Night</button>
         <span class="chip-step" data-status>Try 3 times + Cloudy Night</span>`,
        'chip wide', false
      );
      const tried = new Set();
      let unlocked = false, toldCloud = false;
      const statusEl = chip.querySelector('[data-status]');

      chip.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', async () => {
        const s = +b.dataset.s;
        chip.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('is-on', x === b));
        S.sun.slot = s;
        gsap.to(S.sun, { cloudy: s === 5 ? 1 : 0, duration: 0.55, ease: 'power2.out' });
        tried.add(s);

        const hasCloud = tried.has(5);
        statusEl.textContent = (tried.size >= 3 && hasCloud)
          ? 'Ready to continue'
          : `${tried.size} tested${hasCloud ? '' : ' (try Cloudy Night)'}`;

        if (s === 5 && !toldCloud) {
          toldCloud = true;
          await ctx.say('c_cloud');
        }
        if (tried.size >= 3 && hasCloud && !unlocked && !ctx.closed) {
          unlocked = true;
          ctx.record('sundiallab', { correct: true, attempts: 1 });
          await ctx.say('c_lab_done');
          if (!ctx.closed) ctx.continueBtn(chip);
        }
      }));

      ctx.onClose(() => gsap.killTweensOf(S.sun));
    }
  });
  note('Sundials use sunlight and a gnomon shadow to tell time, but fail at night or under clouds.');

  /* ======================= 4. Sandglass & Water Clock ======================= */
  chapter('Sandglasses and water clocks', 'Indoor timekeeping');
  say('d1', (t) => {
    scene(R.sundial, R.ancient, t + 0.1, 0.9);
    tl.set(S.ancient, { p: 0 }, t + 0.1);
  });
  say('d2', (t, dur) => {
    tl.to(S.ancient, { p: 0.55, duration: dur + 0.4, ease: 'none' }, t + 0.2);
  });
  say('d3', (t, dur) => {
    tl.to(S.ancient, { p: 1, duration: dur + 0.3, ease: 'none' }, t);
  });

  /* ======================= 5. Galileo & Modern Clocks ======================= */
  chapter('Galileo\u2019s chandelier', 'Pendulums, quartz and atoms');
  say('e1', (t) => {
    scene(R.ancient, R.galileo, t + 0.1, 0.9);
    tl.fromTo(S.galileo, { t: 0 }, { t: 26, duration: 30, ease: 'none' }, t);
  });
  say('e2', null);
  say('e3', (t) => {
    show(R.modernBox, t + W('e3', 'pendulum'));
  });
  say('e4', null);
  say('e5', (t) => {
    const u = A.line(955, 658, 1390, 656, C.yellow, 4);
    draw(u, t + W('e5', 'second'));
    keep.e5 = [u];
  });
  note('Galileo\u2019s discovery of steady pendulum swings led to mechanical clocks; modern watches use quartz crystals. The SI unit of time is the second (s).');

  /* ======================= 6. Order the Clocks ======================= */
  chapter('Timeline of clocks', 'Oldest to newest');
  say('f1', (t) => {
    erase(keep.e5, t);
    scene(R.galileo, R.board, t + 0.1, 0.8);
  }, 0.25);

  const icoSundial = '<svg viewBox="0 0 80 80"><ellipse cx="40" cy="56" rx="30" ry="12" fill="#D4A670"/><polygon points="36,56 44,56 40,22" fill="#7D5428"/><circle cx="62" cy="18" r="9" fill="#F2C14E"/></svg>';
  const icoSand = '<svg viewBox="0 0 80 80"><rect x="20" y="10" width="40" height="6" rx="2" fill="#9E6E3B"/><rect x="20" y="64" width="40" height="6" rx="2" fill="#9E6E3B"/><path d="M26 16 L54 16 L42 40 L54 64 L26 64 L38 40 Z" fill="#F2C14E" fill-opacity="0.55" stroke="#27457A" stroke-width="2.5"/></svg>';
  const icoPend = '<svg viewBox="0 0 80 80"><rect x="24" y="10" width="32" height="24" rx="4" fill="#27457A"/><circle cx="40" cy="22" r="8" fill="#FAF5E6"/><line x1="40" y1="34" x2="48" y2="62" stroke="#545C6B" stroke-width="3"/><circle cx="48" cy="64" r="7" fill="#D19D38"/></svg>';
  const icoQuartz = '<svg viewBox="0 0 80 80"><rect x="30" y="8" width="20" height="64" rx="4" fill="#3B485E"/><rect x="20" y="20" width="40" height="40" rx="10" fill="#142742" stroke="#7EB8F0" stroke-width="3"/><text x="40" y="45" text-anchor="middle" fill="#F2C14E" font-size="13" font-family="monospace">10:08</text></svg>';

  B.orderGate({
    id: 'order_clocks', kicker: 'Put them in order',
    prompt: 'Order these four timekeepers from oldest to newest',
    firstLabel: 'Oldest', lastLabel: 'Newest',
    items: [
      { label: 'Sundial', html: icoSundial + '<span>Sundial</span>' },
      { label: 'Sandglass', html: icoSand + '<span>Sandglass</span>' },
      { label: 'Pendulum Clock', html: icoPend + '<span>Pendulum Clock</span>' },
      { label: 'Quartz Watch', html: icoQuartz + '<span>Quartz Watch</span>' }
    ],
    shuffle: [2, 0, 3, 1],
    ok: 'o_ok', retry: 'o_retry'
  });

  /* ======================= 7. Check Yourself ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('g0', null, 0.25);

  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 3', next: 'Next question',
    prompt: 'What is the basic (SI) unit of time?',
    options: [
      { label: 'Minute', fb: 'q1_min' },
      { label: 'Hour', fb: 'q1_hr' },
      { label: 'Second', correct: true },
      { label: 'Day', fb: 'q1_day' }
    ],
    ok: 'q1_ok'
  });

  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 3', next: 'Last question',
    prompt: 'Which repeating natural event defines one day?',
    options: [
      { label: 'One new Moon to the next new Moon', fb: 'q2_moon' },
      { label: 'One sunrise to the next sunrise', correct: true },
      { label: 'Earth completing one orbit around the Sun', fb: 'q2_earth' },
      { label: 'One swing of a pendulum', fb: 'q2_pend' }
    ],
    ok: 'q2_ok'
  });

  B.mcqGate({
    id: 'q3', kicker: 'Question 3 of 3', next: 'Finish',
    prompt: 'Why does a sundial stop working at night or on cloudy days?',
    options: [
      { label: 'Stone sundials are too heavy to move indoors', fb: 'q3_heavy' },
      { label: 'Wind blows the shadow away', fb: 'q3_wind' },
      { label: 'It needs direct sunlight to cast a shadow', correct: true },
      { label: 'The sand inside freezes at night', fb: 'q3_wrong' }
    ],
    ok: 'q3_ok'
  });

  /* ======================= 8. Wrap Up ======================= */
  chapter('What we learned', 'Timekeeping through the ages');
  say('w1', (t) => {
    const h = A.text(140, 175, 'Key ideas from Lesson 2', { size: 48, color: C.yellow });
    const u = A.line(140, 198, 620, 196, C.yellow);
    const l = A.lines(160, 275, [
      'Clocks rely on repeating (periodic) events',
      'Day, month and year come from Sun & Moon cycles',
      'Sundial \u2192 Sandglass / Water Clock \u2192 Pendulum \u2192 Quartz',
      'Basic SI unit of time = second (s)'
    ], { size: 35, lh: 62 });
    draw([h, u], t + 0.2, 0.5, 0.35);
    draw(l[0], t + W('w1', 'repeating'));
    draw(l[1], t + W('w1', 'sunrises'));
    draw(l[2], t + W('w1', 'pendulums'));
    draw(l[3], t + W('w1', 'crystals'));
  });
  say('w2', (t) => {
    const nx = A.text(160, 585, 'Next: Galileo\u2019s simple pendulum & time period (T = t \u00f7 n)', { size: 35, color: C.green });
    draw(nx, t + W('w2', 'pendulum'));
  }, 0.7);

  B.endGate({
    title: 'You know how humans learned to measure time',
    mission: 'Step outside at 10 AM and again at 2 PM tomorrow. Notice how the shadow of a pole or tree changes direction and length.'
  });

  B.finish();
})();
