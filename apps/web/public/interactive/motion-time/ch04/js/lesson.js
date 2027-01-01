/* 13.4 Inside a Clock & Speedometer — lesson timeline & interactive labs. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'motion-13-4',
    title: '13.4 Inside a Clock & Speedometer',
    crumb: 'Physics \u00b7 Class 7 \u00b7 Motion and Time',
    kicker: 'Motion & Time \u00b7 Lesson 4 of 5',
    intro: 'Peek inside a ticking pendulum clock, then take the wheel of a live car dashboard to see why a speedometer drops to zero while an odometer never forgets.',
    teacher: 'Ms. Asha',
    nextTitle: '13.5 Distance\u2013Time Graphs',
    nextHref: '../ch05/index.html',
    nextLessonId: 'e4a32702-9f7b-4f35-a9e4-31db2f8f3b37'
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. At the red traffic light ======================= */
  chapter('At the red traffic light', 'A dashboard mystery');
  hold(0.4);
  say('a1', (t) => {
    const post = A.line(290, 180, 290, 620, C.chalk, 5);
    const box = A.box(242, 180, 96, 220, C.chalk, 4);
    const red = A.circle(290, 232, 24, 24, '#F07167', 5);
    const amb = A.circle(290, 292, 20, 20, C.chalk, 2);
    const grn = A.circle(290, 348, 20, 20, C.chalk, 2);
    const lbl = A.text(370, 244, 'red light \u2192 car stops', { size: 40, color: '#F07167' });
    draw([post, box], t + 0.2, 0.45, 0.2);
    draw([red, amb, grn], t + W('a1', 'red') - 0.1, 0.35, 0.12);
    draw(lbl, t + W('a1', 'stop') - 0.2);
    keep.a = [post, box, red, amb, grn, lbl];
  });
  say('a2', (t) => {
    const dial = A.circle(960, 420, 150, 150, C.chalk, 4);
    const needle = A.line(960, 420, 860, 495, C.orange, 6);
    const z = A.text(818, 530, '0', { size: 42, color: C.yellow });
    const nl = A.text(1145, 385, 'needle drops to 0', { size: 36, color: C.yellow });
    draw(dial, t + W('a2', 'dashboard'));
    draw([needle, z, nl], t + W('a2', 'needle'), 0.4, 0.2);
    keep.a.push(dial, needle, z, nl);
  });
  say('a3', (t) => {
    const bx = A.box(855, 590, 210, 62, C.blue, 4);
    const nums = A.text(960, 634, '0 0 1 4 2 km', { size: 32, color: C.blue, anchor: 'middle' });
    const q = A.text(1100, 634, 'what happens here?', { size: 36, color: C.green });
    draw([bx, nums], t + W('a3', 'kilometre') - 0.1, 0.4, 0.2);
    draw(q, t + W('a3', 'guess') - 0.3);
    keep.a.push(bx, nums, q);
  }, 0.25);

  B.pollGate({
    id: 'redlight',
    kicker: 'Your first guess',
    prompt: 'When a car stops at a red light, what happens to the kilometre numbers under the needle?',
    options: [
      { key: 'zero', label: 'They drop back to zero, just like the needle', reply: 'p_zero' },
      { key: 'stay', label: 'They stay right where they are', reply: 'p_stay' },
      { key: 'back', label: 'They start counting backwards', reply: 'p_back' },
      { key: 'gone', label: 'They disappear until the car moves again', reply: 'p_gone' }
    ]
  });

  /* ======================= 2. Inside a mechanical clock ======================= */
  chapter('Inside a mechanical clock', 'Turning swings into ticks');
  say('c1', (t) => {
    erase(keep.a, t);
    scene(R.board, R.clock, t + 0.15, 0.9);
    tl.set(S.clock, { pendDeg: -16, wheelDeg: 0, ticks: 0 }, t);
    const h = A.text(1040, 175, 'Inside a Clock', { size: 48, color: C.yellow });
    const u = A.line(1040, 195, 1370, 195, C.yellow, 3);
    draw([h, u], t + W('c1', 'clock') - 0.1, 0.45, 0.2);
    keep.c = [h, u];
  });
  say('c2', (t, dur) => {
    const l1 = A.lines(1040, 270, ['Pendulum swings', 'in equal beats.'], { size: 34, lh: 46 });
    draw(l1, t + W('c2', 'pendulum'), 0.4, 0.3);
    keep.c.push(l1);
    // Gentle back-and-forth swing
    tl.to(S.clock, { pendDeg: 16, duration: 1.0, ease: 'sine.inOut' }, t + 0.4);
    tl.to(S.clock, { pendDeg: -16, duration: 1.0, ease: 'sine.inOut' }, t + 1.4);
    tl.to(S.clock, { pendDeg: 16, duration: 1.0, ease: 'sine.inOut' }, t + 2.4);
    tl.to(S.clock, { pendDeg: -16, duration: 1.0, ease: 'sine.inOut' }, t + 3.4);
  });
  say('c3', (t) => {
    const l2 = A.lines(1040, 395, ['Anchor pallet +', '12-tooth brass wheel'], { size: 34, lh: 46, color: C.orange });
    const ar = A.arrow(1030, 415, 925, 345, -0.12, C.orange, 3.5);
    draw(l2, t + W('c3', 'anchor'), 0.4, 0.3);
    draw(ar, t + W('c3', 'wheel'));
    keep.c.push(l2, ar);
  });
  say('c4', (t) => {
    const l3 = A.lines(1040, 520, ['1 swing \u2192 1 tooth', 'clicks forward!'], { size: 34, lh: 46, color: C.green });
    draw(l3, t + W('c4', 'tooth'), 0.4, 0.25);
    keep.c.push(l3);
    // Step the escape wheel cleanly by 30 deg (1/12 turn) on each half-swing
    const base = t + 0.3;
    for (let i = 0; i < 4; i++) {
      const targetPend = i % 2 === 0 ? 16 : -16;
      const stepT = base + i * 1.05;
      tl.to(S.clock, { pendDeg: targetPend, duration: 0.95, ease: 'sine.inOut' }, stepT);
      tl.to(S.clock, { wheelDeg: (i + 1) * 30, ticks: i + 1, duration: 0.28, ease: 'back.out(1.4)' }, stepT + 0.55);
    }
  });
  say('c5', (t) => {
    const l4 = A.text(1040, 650, 'Periodic motion \u2192 time', { size: 34, color: C.yellow });
    draw(l4, t + W('c5', 'periodic'));
    keep.c.push(l4);
    tl.to(S.clock, { pendDeg: 16, duration: 0.95, ease: 'sine.inOut' }, t + 0.3);
    tl.to(S.clock, { wheelDeg: 150, ticks: 5, duration: 0.28, ease: 'back.out(1.4)' }, t + 0.85);
    tl.to(S.clock, { pendDeg: -16, duration: 0.95, ease: 'sine.inOut' }, t + 1.3);
    tl.to(S.clock, { wheelDeg: 180, ticks: 6, duration: 0.28, ease: 'back.out(1.4)' }, t + 1.85);
  });
  note('A pendulum clock uses an anchor pallet and escape wheel to turn each steady swing into one exact tick of time.');

  /* ======================= 3. Speedometer & Odometer ======================= */
  chapter('Speedometer and odometer', 'Two dials, two different jobs');
  say('d1', (t) => {
    erase(keep.c, t);
    scene(R.clock, R.dash, t + 0.15, 0.9);
    tl.set(S.dash, { speed: 0, odo: 142.0, roadX: 0, wheelAngle: 0, hiSpeed: 0, hiOdo: 0 }, t);
    const title = A.text(110, 128, 'Inside the Car Dashboard', { size: 48, color: C.yellow });
    draw(title, t + W('d1', 'dashboard') - 0.1);
    keep.dTitle = title;
  });
  say('d2', (t) => {
    tl.to(S.dash, { hiSpeed: 1, duration: 0.4 }, t + W('d2', 'speedometer'));
    tl.to(S.dash, { speed: 72, roadX: 480, wheelAngle: 960, odo: 142.8, duration: 2.6, ease: 'power1.inOut' }, t + W('d2', 'needle'));
    const l1 = A.text(110, 174, 'Speedometer \u2192 instant speed (km/h)', { size: 30, color: C.yellow });
    draw(l1, t + W('d2', 'speed', 1));
    keep.d1 = l1;
  });
  say('d3', (t) => {
    tl.to(S.dash, { hiSpeed: 0, hiOdo: 1, duration: 0.4 }, t + W('d3', 'odometer'));
    tl.to(S.dash, { roadX: 980, wheelAngle: 1960, odo: 143.7, duration: 2.6, ease: 'none' }, t + 0.2);
    erase(keep.d1, t);
    const l2 = A.text(110, 174, 'Odometer \u2192 total distance (km)', { size: 30, color: C.green });
    draw(l2, t + W('d3', 'distance'));
    keep.d2 = l2;
  });
  say('d4', (t) => {
    tl.to(S.dash, { hiOdo: 0, hiSpeed: 1, duration: 0.35 }, t + 0.2);
    tl.to(S.dash, { speed: 0, roadX: 1120, wheelAngle: 2240, odo: 144.0, duration: 1.5, ease: 'power2.out' }, t + W('d4', 'stops'));
  });
  say('d5', (t) => {
    tl.to(S.dash, { hiSpeed: 0, hiOdo: 1, duration: 0.35 }, t + W('d5', 'odometer'));
    tl.to(S.dash, { hiOdo: 0, duration: 0.4 }, t + 4.2);
  });
  note('A speedometer reads instantaneous speed in km/h; an odometer counts total cumulative distance in km and never resets when you stop.');

  /* ======================= 4. Live Car Dashboard Lab ======================= */
  chapter('Drive the dashboard lab', 'Test Highway, City, and Stop');
  say('l1', (t) => {
    // Clear top-left chalk before chip opens!
    erase([keep.dTitle, keep.d1, keep.d2], t);
    tl.set(S.dash, { speed: 0, odo: 142.0, roadX: 0, wheelAngle: 0, hiSpeed: 0, hiOdo: 0 }, t + 0.2);
  }, 0.25);

  B.gate({
    id: 'dashlab',
    label: 'Drive the car',
    open(ctx) {
      const chip = ctx.panel(
        `<span class="chip-step">Dashboard lab</span>
         <button class="pill-btn" data-mode="high">Highway (72 km/h)</button>
         <button class="pill-btn" data-mode="city">City (36 km/h)</button>
         <button class="pill-btn is-on" data-mode="stop">Stop (0 km/h)</button>
         <span class="chip-step" id="dashProg">Try all 3 speeds (0/3)</span>`,
        'chip wide', false
      );

      let targetSpeed = 0;
      const tried = new Set();
      let unlocked = false;
      let speedTween = null;
      const btns = [...chip.querySelectorAll('.pill-btn')];
      const progEl = chip.querySelector('#dashProg');

      const modes = {
        high: { speed: 72, say: 'lab_fast' },
        city: { speed: 36, say: 'lab_city' },
        stop: { speed: 0, say: 'lab_stop' }
      };

      const tick = () => {
        const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
        if (S.dash.speed > 0.2) {
          // Smooth visual motion proportional to speed
          S.dash.roadX += S.dash.speed * 4.8 * dt;
          S.dash.wheelAngle += S.dash.speed * 11.0 * dt;
          // Odometer climbs continuously while moving (scaled for crisp classroom visibility)
          S.dash.odo += (S.dash.speed / 120) * 0.45 * dt;
        }
      };
      gsap.ticker.add(tick);

      btns.forEach((b) => b.addEventListener('click', async () => {
        const key = b.dataset.mode;
        const m = modes[key];
        btns.forEach((x) => x.classList.toggle('is-on', x === b));
        targetSpeed = m.speed;
        if (speedTween) speedTween.kill();
        speedTween = gsap.to(S.dash, { speed: targetSpeed, duration: 0.75, ease: 'power2.out' });

        const firstTime = !tried.has(key);
        tried.add(key);
        progEl.textContent = unlocked ? 'All 3 tested!' : `Try all 3 speeds (${tried.size}/3)`;

        if (tried.size === 3 && !unlocked) {
          unlocked = true;
          progEl.textContent = 'All 3 tested!';
          ctx.record('dashlab', { correct: true, attempts: 1 });
          await ctx.say('lab_done');
          if (!ctx.closed) ctx.continueBtn(chip, 'Continue');
        } else if (firstTime) {
          ctx.say(m.say);
        }
      }));

      ctx.onClose(() => {
        gsap.ticker.remove(tick);
        if (speedTween) speedTween.kill();
      });
    }
  });

  /* ======================= 5. Worked NCERT Odometer Problem ======================= */
  chapter('Reading an odometer trip', 'Worked NCERT example');
  say('m1', (t) => {
    scene(R.dash, R.calc, t + 0.1, 0.9);
    show(R.snap1, t + 0.3);
    hide([R.snap2, R.snapArrow], t);
  });
  say('m2', (t) => {
    show([R.snapArrow, R.snap2], t + W('m2', 'twenty') - 0.1, 0.5);
  });
  say('m3', (t) => {
    const s1 = A.text(140, 410, '1. Distance = 57,336 \u2212 57,321 = 15 km', { size: 40, color: C.yellow });
    draw(s1, t + W('m3', 'subtract'));
    keep.m = [s1];
  });
  say('m4', (t) => {
    const s2 = A.text(140, 495, '2. Speed = 15 km \u00f7 20 min = 0.75 km/min', { size: 40, color: C.blue });
    draw(s2, t + W('m4', 'divide'));
    keep.m.push(s2);
  });
  say('m5', (t) => {
    const s3 = A.text(140, 585, '3. 20 min = 1/3 hour', { size: 38, color: C.chalk });
    const s4 = A.text(140, 665, '    Speed = 15 \u00f7 (1/3) = 45 km/h', { size: 46, color: C.green });
    const bx = A.box(578, 616, 236, 66, C.green, 4);
    draw(s3, t + W('m5', 'third'));
    draw([s4, bx], t + W('m5', 'fortyfive') - 0.1, 0.45, 0.3);
    keep.m.push(s3, s4, bx);
  });
  note('Distance covered = final odometer reading \u2212 starting reading. Speed = distance \u00f7 time taken.');

  /* ======================= 6. Dashboard Detective & Check ======================= */
  chapter('Dashboard detective', 'Sort and check your understanding');
  say('s0', (t) => {
    erase(keep.m, t);
    scene(R.calc, R.board, t + 0.1, 0.8);
  }, 0.2);

  B.sortGate({
    id: 'dashsort',
    kicker: 'Dashboard detective',
    prompt: 'Which instrument does this belong to?',
    bins: [
      { key: 'speed', label: 'Speedometer' },
      { key: 'odo', label: 'Odometer' }
    ],
    items: [
      { label: 'Reads in km/h', bin: 'speed', fb: 's_err_speed' },
      { label: 'Reads in km', bin: 'odo', fb: 's_err_odo' },
      { label: 'Drops to zero at a red light', bin: 'speed', fb: 's_err_speed' },
      { label: 'Never resets when you park', bin: 'odo', fb: 's_err_odo' },
      { label: 'Tells if you are over the speed limit', bin: 'speed', fb: 's_err_limit' },
      { label: 'Counts total distance since the car was new', bin: 'odo', fb: 's_err_total' }
    ],
    ok: 's_ok'
  });

  say('c0', null, 0.2);

  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 3', next: 'Next question',
    prompt: 'Which instrument in a vehicle directly measures the distance moved by it?',
    options: [
      { label: 'Speedometer', fb: 'q1_sp' },
      { label: 'Odometer', correct: true },
      { label: 'Pendulum', fb: 'q1_pen' },
      { label: 'Stopwatch', fb: 'q1_sw' }
    ],
    ok: 'q1_ok'
  });

  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 3', next: 'Last question',
    prompt: 'A car\u2019s odometer reads 24,100 km at 9:00 AM and 24,130 km at 9:30 AM. What is its average speed?',
    options: [
      { label: '30 km/h', fb: 'q2_30' },
      { label: '60 km/h', correct: true },
      { label: '15 km/h', fb: 'q2_15' },
      { label: '90 km/h', fb: 'q2_90' }
    ],
    ok: 'q2_ok'
  });

  B.mcqGate({
    id: 'q3', kicker: 'Question 3 of 3', next: 'Finish',
    prompt: 'A moving scooter stops for one minute at a railway crossing. What happens on its dashboard?',
    options: [
      { label: 'Both speedometer and odometer drop to zero', fb: 'q3_both' },
      { label: 'Speedometer stays steady, odometer drops to zero', fb: 'q3_swap' },
      { label: 'Speedometer drops to zero, odometer keeps its reading', correct: true },
      { label: 'Both keep climbing while the engine idles', fb: 'q3_idle' }
    ],
    ok: 'q3_ok'
  });

  /* ======================= 7. Wrap up ======================= */
  chapter('Wrap up', 'Ready for graphs');
  say('w1', (t) => {
    const h = A.text(130, 190, 'What we uncovered', { size: 50, color: C.yellow });
    const u = A.line(130, 212, 540, 210, C.yellow, 3);
    const ls = A.lines(150, 295, [
      'Clock escapement \u2192 turns steady swings into ticks',
      'Speedometer \u2192 instant speed (km/h)',
      'Odometer \u2192 total cumulative distance (km)'
    ], { size: 36, lh: 64 });
    draw([h, u], t + 0.1, 0.4, 0.25);
    draw(ls[0], t + W('w1', 'escapement') - 0.1);
    draw(ls[1], t + W('w1', 'speedometer') - 0.1);
    draw(ls[2], t + W('w1', 'odometer') - 0.1);
    keep.w = [h, u, ls];
  });
  say('w2', (t) => {
    const nx = A.text(150, 560, 'Next: 13.5 Distance\u2013Time Graphs', { size: 42, color: C.green });
    draw(nx, t + W('w2', 'graphs') - 0.3);
  }, 0.7);

  B.endGate({
    title: 'You can read a clockwork escapement and a full dashboard',
    mission: 'Next time you ride in a car, auto, or bus, note the odometer reading at the start and end of a 10-minute stretch and calculate your average speed.'
  });

  B.finish();
})();
