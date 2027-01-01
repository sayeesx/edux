/* Lesson composition: one paused GSAP timeline is the video's clock.
   say(id)  places a narrated beat; visuals are keyed to the exact spoken word via W(id, word).
   gate()   stops the clock until the learner has done something. */
(function () {
  const N = window.NARRATION, Sc = window.Scenes, S = Sc.S, A = Sc.A, R = Sc.refs, G = Sc.geo;
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  const L = { tl, beats: [], gates: [], chapters: [], notes: [] };
  let T = 0;

  /* ---------- builder ---------- */
  const chapter = (title, sub) => L.chapters.push({ title, sub, t: T });
  function say(id, fn, pad) {
    const n = N[id];
    if (!n) throw new Error('Missing narration for ' + id + ' (run tools/build_voice.py)');
    L.beats.push({ id, t0: T, t1: T + n.dur, text: n.text, ch: L.chapters.length - 1 });
    if (fn) fn(T, n.dur);
    T += n.dur + (pad == null ? 0.55 : pad);
  }
  const hold = (sec, fn) => { if (fn) fn(T, sec); T += sec; };
  const gate = (def) => { def.t = T; def.ch = L.chapters.length - 1; L.gates.push(def); T += 0.5; };
  const note = (text) => L.notes.push({ t: T - 0.3, text });
  /* start time of the nth occurrence of a spoken word inside a line */
  function W(id, word, nth) {
    let c = 0;
    for (const [w, s] of N[id].words) {
      if (w.toLowerCase().replace(/[^a-z0-9']/g, '') === word && ++c === (nth || 1)) return s;
    }
    console.warn('word not found', id, word);
    return 0;
  }

  /* ---------- drawing helpers ---------- */
  const flat = (a) => [].concat(a).reduce((o, x) => o.concat(Array.isArray(x) ? flat(x) : [x]), []);
  function draw(list, t, dur, gap) {
    dur = dur || 0.55;
    flat(list).forEach((e, i) => {
      const at = t + i * (gap == null ? dur * 0.7 : gap);
      if (e.tagName === 'text' || e.tagName === 'circle') tl.fromTo(e, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out' }, at);
      else tl.fromTo(e, { strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: dur, ease: 'power1.inOut' }, at);
    });
  }
  const erase = (list, t) => tl.to(flat(list), { opacity: 0, duration: 0.35, ease: 'power1.out' }, t);
  function scene(from, to, t, d) {
    d = d || 0.9;
    if (from) tl.to(from, { autoAlpha: 0, duration: d }, t);
    if (to) tl.fromTo(to, { autoAlpha: 0 }, { autoAlpha: 1, duration: d, immediateRender: false }, t);
  }
  const fb = (p, id) => { const f = p.querySelector('.fb'); if (f) { f.textContent = N[id].text; f.classList.add('is-on'); } };
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* multiple choice with misconception-specific feedback.
     Wrong answers get a teacher's hint, not the answer. After `revealAfter` misses she shows it. */
  function mcq(ctx, spec, cls, dim) {
    return new Promise((resolve) => {
      const keys = 'ABCD';
      const p = ctx.panel(
        (spec.kicker ? `<div class="q-kicker">${spec.kicker}</div>` : '') + (spec.quote || '') +
        `<h2>${spec.prompt}</h2>${spec.extra || ''}
        <div class="opts ${spec.layout || ''}">${spec.options.map((o, i) =>
          `<button class="opt ${o.img ? 'opt-img' : ''}" data-i="${i}">${o.img ? `<span class="moon-tile">${o.img}</span>` : `<span class="opt-key">${keys[i]}</span>`}<span>${o.label}</span></button>`).join('')}
        </div><div class="fb"></div><div class="gfoot"></div>`, cls, dim);
      const btns = [...p.querySelectorAll('.opt')];
      let attempts = 0, settled = false;
      btns.forEach((b) => b.addEventListener('click', async () => {
        if (settled) return;
        const o = spec.options[+b.dataset.i];
        attempts++;
        if (o.correct) {
          settled = true;
          b.classList.add('is-right');
          btns.forEach((x) => (x.disabled = true));
          ctx.record(spec.id, { correct: attempts === 1, attempts, choice: o.label });
          fb(p, spec.ok);
          await ctx.say(spec.ok);
          resolve(p);
          return;
        }
        b.classList.add('is-wrong');
        b.disabled = true;
        fb(p, o.fb);
        if (attempts < (spec.revealAfter || 2)) { ctx.say(o.fb); return; }
        settled = true;
        btns.forEach((x) => (x.disabled = true));
        await ctx.say(o.fb); if (ctx.closed) return;
        await ctx.say('reveal'); if (ctx.closed) return;
        btns[spec.options.findIndex((x) => x.correct)].classList.add('is-right');
        ctx.record(spec.id, { correct: false, attempts });
        fb(p, spec.ok);
        await ctx.say(spec.ok);
        resolve(p);
      }));
    });
  }

  const keep = {};

  /* ======================= 1. A puzzle in the sky ======================= */
  chapter('A puzzle in the sky', 'What do you think?');
  hold(0.5);
  say('h1', (t, d) => { tl.fromTo(S.sky, { p: 0.5 }, { p: 1.1, duration: d + 0.4, ease: 'power1.inOut' }, t + 0.2); });
  say('h2', (t, d) => {
    tl.fromTo(R.dayLabels[0], { opacity: 0 }, { opacity: 1, duration: 0.4 }, t + 0.1);
    const tx = A.text(1240, 150, 'a thin sliver', { size: 32 }), ar = A.arrow(1270, 168, 1172, 238, -0.2);
    draw([tx, ar], t + W('h2', 'sliver') - 0.3);
    erase([tx, ar], t + d + 0.3);
  });
  say('h3', (t) => {
    tl.to(R.dayLabels[0], { opacity: 0, duration: 0.3 }, t);
    tl.fromTo(R.dayLabels[1], { opacity: 0 }, { opacity: 1, duration: 0.4 }, t + 0.2);
    tl.to(S.sky, { p: 1.25, duration: 1.2 }, t + 0.1);
  });
  say('h4', (t) => {
    tl.to(R.dayLabels[1], { opacity: 0, duration: 0.3 }, t);
    tl.fromTo(R.dayLabels[2], { opacity: 0 }, { opacity: 1, duration: 0.4 }, t + 0.2);
    tl.to(S.sky, { p: 1.5, duration: 1.6 }, t + 0.1);
  });
  say('h5', (t) => {
    tl.to(R.dayLabels[2], { opacity: 0, duration: 0.3 }, t);
    const q1 = A.text(140, 290, 'Is the Moon really', { size: 58 }), q2 = A.text(140, 362, 'changing shape?', { size: 58 });
    const ul = A.line(140, 390, 560, 386);
    draw([q1, q2], t + W('h5', 'is'), 0.5, 0.6);
    draw(ul, t + W('h5', 'shape'), 0.5);
    keep.q = [q1, q2, ul];
  });
  say('h6', null, 0.2);
  gate({
    id: 'predict', label: 'Your first guess',
    open(ctx) {
      const opts = [['grow', 'The Moon really grows and shrinks'], ['cloud', 'Clouds cover part of it'],
        ['shadow', 'The Earth\u2019s shadow covers part of it'], ['light', 'It\u2019s about how sunlight falls on it']];
      const p = ctx.panel(`<div class="q-kicker">Your first guess</div><h2>Why does the Moon seem to change shape?</h2>
        <div class="opts two">${opts.map(([k, l], i) => `<button class="opt" data-k="${k}"><span class="opt-key">${'ABCD'[i]}</span><span>${l}</span></button>`).join('')}</div>
        <div class="fb"></div><div class="gfoot"></div>`, 'center', true);
      let picked = false;
      p.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', async () => {
        if (picked) return;
        picked = true;
        b.classList.add('is-picked');
        p.querySelectorAll('.opt').forEach((x) => (x.disabled = true));
        ctx.answers.predict = b.dataset.k;
        ctx.record('predict', { choice: b.dataset.k });
        fb(p, 'p_' + b.dataset.k);
        await ctx.say('p_' + b.dataset.k);
        if (!ctx.closed) ctx.continueBtn(p, 'Let\u2019s test it');
      }));
    }
  });

  /* ======================= 2. The ball and the torch ======================= */
  chapter('The ball and the torch', 'The Moon makes no light');
  say('t1', (t, d) => {
    erase(keep.q, t);
    scene(R.sky, R.room, t + 0.2, 1);
    tl.fromTo(S.torch, { phi: 180, on: 0 }, { phi: 180, on: 0, duration: 0.01 }, t);
    const lb = A.text(790, 250, 'ball'), ab = A.arrow(800, 262, 716, 328, -0.2);
    const lt = A.text(150, 318, 'torch'), at = A.arrow(214, 330, 258, 382, 0.2);
    draw([lb, ab], t + W('t1', 'ball'));
    draw([lt, at], t + W('t1', 'torch'));
    keep.labels = [lb, ab, lt, at];
  });
  say('t2', (t, d) => { tl.to(S.torch, { on: 1, duration: 0.18, ease: 'none' }, t + d - 0.1); });
  say('t3', (t, d) => {
    const l1 = A.text(300, 200, 'lit side', { color: '#F2C14E' }), a1 = A.arrow(390, 216, 520, 330, 0.15);
    const l2 = A.text(840, 580, 'dark side'), a2 = A.arrow(850, 556, 722, 474, 0.15);
    draw([l1, a1], t + W('t3', 'lights'));
    draw([l2, a2], t + W('t3', 'dark'));
    keep.sides = [l1, a1, l2, a2];
  });
  say('t4', (t, d) => {
    erase(keep.sides, t);
    const eye = A.eye(330, 650), ar = A.arrow(520, 480, 380, 624, 0.12), tx = A.text(390, 704, 'back to our eyes', { size: 30 });
    draw(eye, t + W('t4', 'bounces') - 0.3, 0.45);
    draw(ar, t + W('t4', 'back'), 0.6);
    draw(tx, t + W('t4', 'eyes'));
    keep.eye = [eye, ar, tx];
  });
  say('t5', (t, d) => {
    erase(keep.eye, t);
    const m = A.text(862, 250, '= Moon', { color: '#F2C14E' }), s = A.text(246, 318, '= Sun', { color: '#F2C14E' });
    draw(m, t + W('t5', 'moon'));
    draw(s, t + W('t5', 'sun'));
    keep.labels.push(m, s);
  });
  note('The Moon makes no light of its own. It reflects light from the Sun.');
  say('t6', (t, d) => {
    tl.to(R.torchTrack, { opacity: 1, duration: 0.5 }, t + W('t6', 'tap'));
    const h = A.text(120, 570, 'tap to swing', { color: '#F2C14E' }), ha = A.arrow(170, 545, 236, 456, -0.2, '#F2C14E');
    draw([h, ha], t + W('t6', 'tap'));
    keep.hint = [h, ha];
  }, 0.2);
  gate({
    id: 'torch', label: 'Swing the torch',
    open(ctx) {
      const p = ctx.panel('<span class="chip-step">Try it</span><span class="chip-text">Tap to swing the torch around the ball</span><button class="btn-go chip-btn" data-act="swing">Swing the torch</button>', 'chip');
      const btn = p.querySelector('[data-act="swing"]');
      let started = false, asked = false, tween = null;
      async function ask() {
        if (asked || ctx.closed) return;
        asked = true;
        if (p.parentNode) p.remove();
        await ctx.say('t7'); if (ctx.closed) return;
        const q = await mcq(ctx, {
          id: 'torch', kicker: 'What did you notice?', prompt: 'Wherever the torch goes, how much of the ball is lit?',
          options: [{ label: 'Always half of it', correct: true }, { label: 'Sometimes all of it', fb: 'q_torch_all' }, { label: 'Sometimes none of it', fb: 'q_torch_none' }],
          ok: 'q_torch_ok'
        }, 'right');
        if (!ctx.closed) ctx.continueBtn(q);
      }
      function swing() {
        if (started || ctx.closed) return;
        started = true;
        btn.disabled = true;
        btn.textContent = 'Swinging\u2026';
        gsap.to(keep.labels.concat(keep.hint), { opacity: 0, duration: 0.3 });
        S.torch.phi = 180;
        tween = gsap.to(S.torch, { phi: 540, duration: 3.2, ease: 'power1.inOut', onComplete: () => { if (!ctx.closed) ask(); } });
      }
      btn.addEventListener('click', swing);
      const timer = setTimeout(swing, 14000);
      ctx.onClose(() => { clearTimeout(timer); if (tween) tween.kill(); });
    }
  });
  note('Half of the Moon is always lit by the Sun.');

  /* ======================= 3. Where are you looking from? ======================= */
  chapter('Where are you looking from?', 'The Moon\u2019s trip around Earth');
  say('o1', (t, d) => {
    erase(keep.labels.concat(keep.hint), t);
    tl.to(R.torchTrack, { opacity: 0, duration: 0.3 }, t);
    tl.to(S.torch, { phi: 180, duration: 1.2 }, t);
    const q = A.text(1000, 200, 'So why not a full', { size: 46 }), q2 = A.text(1000, 258, 'Moon every night?', { size: 46 });
    draw([q, q2], t + W('o1', 'why'), 0.5, 0.6);
    keep.q3 = [q, q2];
  });
  say('o2', (t, d) => {
    const u = A.text(1000, 350, 'It depends on where', { size: 36, color: '#F2C14E' }), u2 = A.text(1000, 396, 'you look from.', { size: 36, color: '#F2C14E' });
    draw([u, u2], t + W('o2', 'depends'), 0.4, 0.5);
    keep.q3.push(u, u2);
  });
  say('o3', (t, d) => {
    erase(keep.q3, t);
    scene(R.room, R.space, t + 0.1, 1.1);
    tl.fromTo(S.orbit, { theta: 180, moon: 0, person: 0, sight: 0, vis: 0, inset: 0, shadow: 0 },
      { theta: 180, moon: 0, person: 0, sight: 0, vis: 0, inset: 0, shadow: 0, duration: 0.01 }, t);
    const sl = A.text(180, 200, 'the Sun', { size: 40, color: '#F2C14E' }), sa = A.arrow(200, 214, 130, 290, 0.2, '#F2C14E');
    const el = A.text(990, 320, 'Earth', { size: 38 }), ea = A.arrow(996, 334, 952, 380, -0.2);
    const yl = A.text(700, 360, 'you', { size: 38, color: '#F2C14E' }), ya = A.arrow(740, 372, 818, 416, 0.2, '#F2C14E');
    draw([sl, sa], t + W('o3', 'sun'));
    draw([el, ea], t + W('o3', 'earth'));
    tl.to(S.orbit, { person: 1, duration: 0.4 }, t + W('o3', 'little'));
    draw([yl, ya], t + W('o3', 'you'));
    keep.o3 = [sl, sa, el, ea, yl, ya];
  });
  say('o4', (t, d) => {
    erase(keep.o3, t);
    tl.to(R.orbitPath, { opacity: 1, duration: 0.6 }, t);
    tl.to(S.orbit, { moon: 1, duration: 0.4 }, t + 0.2);
    tl.to(S.orbit, { theta: -180, duration: 4.4, ease: 'power1.inOut' }, t + W('o4', 'travels') - 0.2);
    const m = A.text(1190, 150, 'one trip \u2248 one month', { size: 32 });
    draw(m, t + W('o4', 'one'));
    keep.o4 = [m];
  });
  say('o5', (t, d) => {
    erase(keep.o4, t);
    tl.to(S.orbit, { theta: -540, duration: d + 0.4, ease: 'none' }, t);
    const tx = A.text(230, 120, 'lit half faces the Sun. Always.', { size: 36, color: '#F2C14E' });
    draw(tx, t + W('o5', 'lit'));
    keep.o5 = [tx];
  });
  say('o6', (t, d) => {
    erase(keep.o5, t);
    tl.set(S.orbit, { theta: 180 }, t);
    tl.to(S.orbit, { inset: 1, duration: 0.6 }, t + 0.1);
    tl.to(S.orbit, { sight: 1, duration: 0.5 }, t + W('o6', 'us'));
    const c = A.circle(G.EX - G.OR, G.EY, 54), dk = A.text(560, 520, 'we see its dark side', { size: 30 });
    const nl = A.text(570, 345, 'new Moon', { size: 36, color: '#F2C14E' }), ci = A.circle(1405, 226, 104);
    draw(c, t + W('o6', 'between'));
    draw(dk, t + W('o6', 'dark'));
    draw([nl, ci], t + W('o6', 'new'), 0.6, 0.4);
    keep.o6 = [c, dk, nl, ci];
  });
  say('o7', (t, d) => {
    erase(keep.o6, t);
    tl.to(S.orbit, { theta: 0, duration: 2.4 }, t + 0.2);
    const c = A.circle(G.EX + G.OR, G.EY, 54), fl = A.text(1110, 530, 'full Moon', { size: 36, color: '#F2C14E' });
    draw([c, fl], t + W('o7', 'full'), 0.6, 0.3);
    keep.o7 = [c, fl];
  });
  say('o8', (t, d) => {
    erase(keep.o7, t);
    tl.to(S.orbit, { theta: -90, duration: 1.8 }, t + 0.1);
    tl.to(S.orbit, { vis: 1, duration: 0.5 }, t + W('o8', 'see'));
    const tx = A.text(960, 116, 'the half facing us', { size: 32, color: '#F2C14E' });
    draw(tx, t + W('o8', 'see') + 0.2);
    tl.to(S.orbit, { theta: -140, duration: 1.4 }, t + W('o8', 'crescent') - 0.6);
    keep.o8 = [tx];
  });
  note('What we see depends on where the Moon is on its trip around Earth.');
  say('o9', (t, d) => {
    erase(keep.o8, t);
    tl.to(S.orbit, { theta: 180, duration: 1.2, ease: 'power1.inOut' }, t + 0.15);
    const h = A.text(470, 190, 'use the buttons', { size: 34, color: '#F2C14E' }), ha = A.arrow(560, 180, 398, 128, -0.2, '#F2C14E');
    draw([h, ha], t + W('o9', 'buttons'));
    keep.o9 = [h, ha];
  }, 0.25);
  gate({
    id: 'orbit', label: 'Move the Moon',
    open(ctx) {
      const chip = ctx.panel('<span class="chip-step">1 of 2</span><span class="chip-text">Find the full Moon</span><span class="orbit-moves"><button class="btn-go move-btn" data-d="-30" aria-label="Move the Moon backward">&#9664;</button><button class="btn-go move-btn" data-d="30" aria-label="Move the Moon forward">&#9654;</button></span>', 'chip');
      const chipText = chip.querySelector('.chip-text'), chipStep = chip.querySelector('.chip-step');
      const moves = chip.querySelector('.orbit-moves');
      const btns = [...chip.querySelectorAll('.move-btn')];
      let task = 'full', busy = false, tries = 0, lastLine = null, lastAt = 0;
      S.orbit.theta = 180;
      const nudge = (id) => { const now = performance.now(); if (id === lastLine && now - lastAt < 9000) return; lastLine = id; lastAt = now; ctx.say(id); };
      ctx.say('f_full_ask');
      async function check() {
        if (busy || task === 'done') return;
        tries++;
        const p = Sc.orbitPhase(S.orbit.theta);
        if (task === 'full') {
          const dev = Math.abs(p - 0.5);
          if (dev < 0.055) {
            busy = true;
            gsap.to(S.orbit, { theta: 0, duration: 0.3 });
            ctx.record('orbit-full', { correct: tries === 1, attempts: tries });
            await ctx.say('f_full_ok'); if (ctx.closed) return;
            task = 'half'; tries = 0; busy = false;
            chipStep.textContent = '2 of 2'; chipText.textContent = 'Find a half Moon';
            ctx.say('f_half_ask');
          } else if (dev > 0.36) nudge('f_full_new');
          else if (dev < 0.2) nudge('f_full_near');
        } else if (task === 'half') {
          const q = Math.abs(p - 0.25) < 0.04 ? 90 : Math.abs(p - 0.75) < 0.04 ? -90 : null;
          if (q != null) {
            busy = true; task = 'done';
            gsap.to(S.orbit, { theta: q, duration: 0.3 });
            ctx.record('orbit-half', { correct: tries === 1, attempts: tries });
            chipText.textContent = 'Both found';
            moves.style.display = 'none';
            await ctx.say('f_half_ok'); if (ctx.closed) return;
            ctx.continueBtn(chip);
          } else nudge('f_half_try');
        }
      }
      function move(e) {
        if (busy || task === 'done') return;
        gsap.to(keep.o9, { opacity: 0, duration: 0.3 });
        S.orbit.theta += +e.currentTarget.dataset.d;
        check();
      }
      btns.forEach((b) => b.addEventListener('click', move));
      ctx.onClose(() => btns.forEach((b) => b.removeEventListener('click', move)));
    }
  });

  /* ======================= 4. Testing the shadow idea ======================= */
  chapter('Testing the shadow idea', 'Thinking like a scientist');
  say('s1', (t, d) => {
    erase(keep.o9, t);
    tl.to(S.orbit, { theta: 90, vis: 0, inset: 1, sight: 1, moon: 1, person: 1, duration: 1.4 }, t);
    const tx = A.text(230, 112, 'Test: does Earth\u2019s shadow make the phases?', { size: 36 });
    draw(tx, t + W('s1', 'test'));
    keep.s1 = [tx];
  });
  say('s2', (t, d) => {
    tl.to(S.orbit, { shadow: 1, duration: 0.8 }, t + W('s2', 'shadow'));
    const lb = A.text(1210, 590, 'Earth\u2019s shadow', { size: 34 }), ar = A.arrow(1290, 560, 1330, 478, 0.1);
    draw([lb, ar], t + W('s2', 'away'));
    keep.s2 = [lb, ar];
  });
  say('s3', (t, d) => {
    const c = A.circle(G.EX, G.EY + G.OR, 52), lb = A.text(972, 712, 'half Moon', { size: 34, color: '#F2C14E' });
    draw(c, t + W('s3', 'over'));
    draw(lb, t + W('s3', 'side'));
    keep.s3 = [c, lb];
  });
  say('s4', (t, d) => {
    const q = A.arrow(960, 650, 1120, 492, -0.15), qm = A.text(1060, 610, '?', { size: 56, color: '#F2C14E' });
    const x = A.cross(1052, 562, 22), tx = A.text(640, 600, 'shadow points the other way', { size: 30 });
    draw([q, qm], t + W('s4', 'near'));
    draw(x, t + W('s4', 'no'), 0.25, 0.15);
    draw(tx, t + W('s4', 'other'));
    keep.s4 = [q, qm, x, tx];
  });
  note('Earth\u2019s shadow does not make the Moon\u2019s phases.');
  say('s5', (t, d) => {
    erase(keep.s1.concat(keep.s2, keep.s3, keep.s4), t);
    const tl1 = A.text(230, 112, 'The Moon\u2019s path is tilted a little', { size: 34 });
    draw(tl1, t + W('s5', 'tilted'));
    tl.to(S.orbit, { theta: 0, duration: 2.2 }, t + W('s5', 'only') - 0.4);
    const ec = A.text(1090, 560, 'lunar eclipse', { size: 36, color: '#F2C14E' });
    draw(ec, t + W('s5', 'lunar'));
    tl.to(S.orbit, { theta: 90, duration: 1.8 }, t + W('s5', 'story') - 0.6);
    erase([tl1, ec], t + d + 0.2);
  });
  say('s6', (t, d) => { tl.to(S.orbit, { inset: 0, duration: 0.5 }, t); }, 0.2);
  gate({
    id: 'riya', label: 'Riya\u2019s idea',
    async open(ctx) {
      const p = await mcq(ctx, {
        id: 'riya', kicker: 'What would you tell Riya?',
        quote: '<div class="quote"><b>Riya says</b>\u201cA half Moon happens because the Earth\u2019s shadow covers half of it.\u201d</div>',
        prompt: 'Is Riya right?',
        options: [
          { label: 'Yes, Riya is right', fb: 'r_yes' },
          { label: 'No. At half Moon, the Moon is off to the side, far from the shadow', correct: true },
          { label: 'No. The Moon doesn\u2019t have a shadow at all', fb: 'r_noshadow' }],
        ok: 'r_ok'
      }, 'left');
      if (ctx.closed) return;
      const pred = ctx.answers.predict;
      const extra = pred === 'shadow' ? 'r_changed' : pred === 'light' ? 'r_confirmed' : 'r_other';
      fb(p, extra);
      await ctx.say(extra);
      if (!ctx.closed) ctx.continueBtn(p);
    }
  });

  /* ======================= 5. Names for the shapes ======================= */
  chapter('Names for the shapes', 'Waxing, waning and a trick');
  const SM = R.stripMoons, X = G.stripX;
  const pop = (i, at) => tl.fromTo(SM[i], { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.out' }, at);
  say('n1', (t, d) => {
    tl.to(S.orbit, { shadow: 0, sight: 0, duration: 0.6 }, t);
    scene(R.space, R.strip, t, 1);
    pop(0, t + W('n1', 'new'));
    pop(1, t + W('n1', 'crescent'));
    pop(2, t + W('n1', 'quarter') - 0.2);
  });
  say('n2', (t, d) => { pop(3, t + W('n2', 'bulges')); pop(4, t + W('n2', 'full')); });
  say('n3', (t, d) => {
    const b1 = A.bracket(X(1) - 64, X(3) + 64, 268), l1 = A.text((X(1) + X(3)) / 2, 236, 'waxing = growing', { size: 32, anchor: 'middle', color: '#F2C14E' });
    draw([b1, l1], t + W('n3', 'waxing'), 0.6, 0.3);
    pop(5, t + W('n3', 'shrinks') - 0.6); pop(6, t + W('n3', 'shrinks') - 0.3); pop(7, t + W('n3', 'shrinks'));
    const b2 = A.bracket(X(5) - 64, X(7) + 64, 268), l2 = A.text((X(5) + X(7)) / 2, 236, 'waning = shrinking', { size: 32, anchor: 'middle', color: '#F2C14E' });
    draw([b2, l2], t + W('n3', 'waning'), 0.6, 0.3);
    keep.n3 = [b1, l1, b2, l2];
  });
  note('Waxing means growing. Waning means shrinking.');
  say('n4', (t, d) => {
    const D = A.text(X(2), 680, 'D', { size: 130, anchor: 'middle', color: '#F2C14E' });
    const O = A.text(X(4), 680, 'O', { size: 130, anchor: 'middle', color: '#F2C14E' });
    const C = A.text(X(6), 680, 'C', { size: 130, anchor: 'middle', color: '#F2C14E' });
    const a1 = A.arrow(X(2) + 60, 640, X(4) - 60, 640, -0.12), a2 = A.arrow(X(4) + 60, 640, X(6) - 60, 640, -0.12);
    draw(D, t + W('n4', 'd'));
    draw(C, t + W('n4', 'c'));
    draw(O, t + W('n4', 'o'));
    draw(a1, t + W('n4', 'then', 1)); draw(a2, t + W('n4', 'then', 2));
    keep.n4 = [D, O, C, a1, a2];
  });
  note('Growing Moon looks like D, full is O, shrinking looks like C.');
  say('n5', (t, d) => { erase(keep.n3.concat(keep.n4, SM), t + d * 0.4); }, 0.3);
  gate({
    id: 'order', label: 'Order the Moons',
    open(ctx) {
      const P = [0, 0.125, 0.25, 0.375, 0.5], names = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon'];
      const shuffled = [2, 4, 0, 3, 1];
      const p = ctx.panel(`<div class="q-kicker">Put them in order</div><h2>Tap the Moons from new Moon to full Moon</h2>
        <div class="slots">${P.map((_, i) => `<div class="slot" data-s="${i}"><span class="slot-n">${i + 1}</span></div>`).join('')}</div>
        <div class="slots-labels"><span>new Moon</span><span>full Moon</span></div>
        <div class="tray">${shuffled.map((i) => `<button class="card" data-i="${i}" aria-label="${names[i]}">${Sc.moonSVG(P[i], names[i])}</button>`).join('')}</div>
        <div class="fb"></div><div class="gfoot"></div>`, 'center', true);
      const slots = [...p.querySelectorAll('.slot')], fill = [null, null, null, null, null];
      let attempts = 0, locked = false;
      const trayCard = (i) => p.querySelector(`.tray .card[data-i="${i}"]`);
      function place(i, k) {
        fill[k] = i;
        const b = document.createElement('button');
        b.className = 'card'; b.innerHTML = Sc.moonSVG(P[i], names[i]); b.setAttribute('aria-label', names[i] + ', tap to take back');
        b.onclick = () => { if (locked) return; fill[k] = null; b.remove(); trayCard(i).classList.remove('is-ghost'); slots.forEach((s) => s.classList.remove('is-wrong')); };
        slots[k].appendChild(b);
        trayCard(i).classList.add('is-ghost');
      }
      async function check() {
        attempts++;
        const ok = fill.every((v, k) => v === k);
        if (ok) {
          locked = true;
          slots.forEach((s) => s.classList.add('is-right'));
          ctx.record('order', { correct: attempts === 1, attempts });
          fb(p, 'or_ok'); await ctx.say('or_ok');
          if (!ctx.closed) ctx.continueBtn(p);
          return;
        }
        fill.forEach((v, k) => slots[k].classList.toggle('is-wrong', v !== k));
        fb(p, 'or_try');
        if (attempts < 3) { ctx.say('or_try'); return; }
        locked = true;
        await ctx.say('reveal'); if (ctx.closed) return;
        slots.forEach((s, k) => { s.classList.remove('is-wrong'); const c = s.querySelector('.card'); if (c) c.remove(); });
        p.querySelectorAll('.tray .card').forEach((c) => c.classList.remove('is-ghost'));
        P.forEach((_, k) => place(k, k));
        slots.forEach((s) => s.classList.add('is-right'));
        ctx.record('order', { correct: false, attempts });
        fb(p, 'or_ok'); await ctx.say('or_ok');
        if (!ctx.closed) ctx.continueBtn(p);
      }
      p.querySelectorAll('.tray .card').forEach((c) => c.addEventListener('click', () => {
        if (locked || c.classList.contains('is-ghost')) return;
        const k = fill.indexOf(null);
        if (k < 0) return;
        place(+c.dataset.i, k);
        if (fill.indexOf(null) < 0) check();
      }));
    }
  });

  /* ======================= 6. Show what you know ======================= */
  chapter('Show what you know', 'Three quick questions');
  say('c0', (t, d) => { scene(R.strip, R.sky, t, 1); tl.set(S.sky, { p: 0.5 }, t); }, 0.3);
  gate({
    id: 'q1', label: 'Question 1',
    async open(ctx) {
      const p = await mcq(ctx, {
        id: 'q1', kicker: 'Question 1 of 3', layout: 'four-img',
        prompt: 'Tonight there\u2019s a full Moon. What will it look like about one week later?',
        options: [
          { label: 'Full again', img: Sc.moonSVG(0.5), fb: 'k1_wrong' },
          { label: 'Thin, lit on the right', img: Sc.moonSVG(0.12), fb: 'k1_wrong' },
          { label: 'Half, lit on the left', img: Sc.moonSVG(0.75), correct: true },
          { label: 'Can\u2019t see it', img: Sc.moonSVG(0), fb: 'k1_wrong' }],
        ok: 'k1_ok'
      }, 'center', true);
      if (!ctx.closed) ctx.continueBtn(p, 'Next question');
    }
  });
  gate({
    id: 'q2', label: 'Question 2',
    async open(ctx) {
      const p = await mcq(ctx, {
        id: 'q2', kicker: 'Question 2 of 3', prompt: 'Why can we see the Moon at night?',
        options: [
          { label: 'It glows, like a light bulb', fb: 'k2_wrong' },
          { label: 'It reflects light from the Sun', correct: true },
          { label: 'It is made of hot, burning gas', fb: 'k2_wrong' }],
        ok: 'k2_ok'
      }, 'center', true);
      if (!ctx.closed) ctx.continueBtn(p, 'Last question');
    }
  });
  gate({
    id: 'q3', label: 'Question 3',
    async open(ctx) {
      const diagram = `<svg class="qdiag" viewBox="0 10 1000 160" role="img" aria-label="The Moon is between the Sun and the Earth">
        <rect width="1000" height="180" rx="14" fill="#0A1120"/>
        <circle cx="-60" cy="90" r="150" fill="url(#gSun)"/>
        <circle cx="800" cy="90" r="44" fill="url(#gEarth)"/>
        <path d="M800 46A44 44 0 0 1 800 134Z" fill="#040812" fill-opacity=".62"/>
        <circle cx="520" cy="90" r="22" fill="#1D2432" stroke="rgba(236,228,206,.25)"/>
        <path d="M520 68A22 22 0 0 0 520 112Z" fill="url(#gMoon)"/>
        <text x="130" y="160" fill="#A9B2C1" font-size="22" font-family="Plex">Sun</text>
        <text x="520" y="150" fill="#A9B2C1" font-size="22" font-family="Plex" text-anchor="middle">Moon</text>
        <text x="800" y="164" fill="#A9B2C1" font-size="22" font-family="Plex" text-anchor="middle">Earth</text></svg>`;
      const p = await mcq(ctx, {
        id: 'q3', kicker: 'Question 3 of 3', prompt: 'The Moon is between the Earth and the Sun. What do we see from Earth?',
        extra: diagram,
        options: [
          { label: 'A full Moon', fb: 'k3_wrong' },
          { label: 'A half Moon', fb: 'k3_wrong' },
          { label: 'Almost nothing: a new Moon', correct: true }],
        ok: 'k3_ok'
      }, 'center', true);
      if (!ctx.closed) ctx.continueBtn(p, 'Finish');
    }
  });

  /* ======================= 7. Your mission ======================= */
  chapter('Your mission', 'Putting it together');
  say('w1', (t, d) => {
    const h = A.text(120, 170, 'Putting it together', { size: 50, color: '#F2C14E' }), u = A.line(120, 192, 520, 190, '#F2C14E');
    draw([h, u], t + 0.2, 0.5, 0.5);
  });
  say('w2', (t, d) => {
    tl.to(S.sky, { p: 2.5, duration: d + 1, ease: 'none' }, t);
    const a = A.text(120, 270, '1. The Moon never changes shape.', { size: 36 });
    const b = A.text(120, 330, '2. The Sun always lights half of it.', { size: 36 });
    const c = A.text(120, 390, '3. We see more or less of that half.', { size: 36 });
    draw(a, t + W('w2', 'never')); draw(b, t + W('w2', 'sun')); draw(c, t + W('w2', 'travels'));
  });
  say('w3', (t, d) => {
    const m = A.text(120, 490, 'Mission: draw the Moon on 3 nights', { size: 36, color: '#F2C14E' });
    const c1 = A.dashedCircle(170, 580, 42), c2 = A.dashedCircle(290, 580, 42), c3 = A.dashedCircle(410, 580, 42);
    const dc = A.text(490, 594, 'D or C?', { size: 40 });
    draw(m, t + W('w3', 'mission'));
    draw([c1, c2, c3], t + W('w3', 'three'), 0.3, 0.25);
    draw(dc, t + W('w3', 'd'));
  });
  say('w4', null, 0.8);
  gate({
    id: 'end', label: 'Done', end: true,
    open(ctx) {
      const s = ctx.summary();
      const p = ctx.panel(`<div class="q-kicker">Lesson complete</div><h2>You worked out why the Moon changes shape</h2>
        <div class="end-grid">
          <div class="end-stat">${s.first}<span style="color:var(--ink-3)">/${s.total}</span><small>right on the first try</small></div>
          <ol class="end-list">${L.notes.slice(0, 4).map((n) => `<li>${n.text}</li>`).join('')}</ol>
        </div>
        <div class="mission"><div class="mission-moons"><span></span><span></span><span></span></div>
          <p>Your mission: draw the Moon on three different nights this week. Is it a D or a C?</p></div>
        <div class="end-actions"><button class="btn-ghost" data-act="again">Watch again</button>
          <button class="btn-go" data-act="print">Print my Moon diary ${ARROW}</button></div>`, 'center', true);
      p.querySelector('[data-act="again"]').onclick = () => ctx.restart();
      p.querySelector('[data-act="print"]').onclick = () => window.open('diary.html', '_blank');
      ctx.complete();
    }
  });

  tl.set({}, {}, T);
  L.duration = T;
  window.LESSON = L;
})();
