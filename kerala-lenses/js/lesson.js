/* Lesson composition: one paused GSAP timeline is the video's clock.
   say(id) places a narrated beat; visuals are keyed to the spoken line.
   gate() stops the clock until the learner has done something.
   All visible UI text comes from window.I18N, all spoken text from the active
   language narration bundle (window.NARRATION_EN / window.NARRATION_ML). */
(function () {
  const LANG = window.LESSON_LANG || 'en';
  const I = window.I18N || {};
  const N = window['NARRATION_' + LANG.toUpperCase()];
  const EN = window.NARRATION_EN || N;
  if (!N) throw new Error('Missing narration bundle for ' + LANG);
  const Sc = window.Scenes, S = Sc.S, A = Sc.A, R = Sc.refs, G = Sc.geo;
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  const L = { tl, beats: [], gates: [], chapters: [], notes: [], lang: LANG };
  let T = 0;

  /* ---------- builder ---------- */
  const chapter = (titleKey, subKey) => L.chapters.push({ title: I[titleKey] || titleKey, sub: I[subKey] || subKey || '', t: T });
  function say(id, fn, pad) {
    const n = N[id];
    if (!n) throw new Error('Missing narration for ' + id);
    L.beats.push({ id, t0: T, t1: T + n.dur, text: n.text, ch: L.chapters.length - 1 });
    if (fn) fn(T, n.dur);
    T += n.dur + (pad == null ? 0.55 : pad);
  }
  const hold = (sec, fn) => { if (fn) fn(T, sec); T += sec; };
  const gate = (def) => { def.t = T; def.ch = L.chapters.length - 1; L.gates.push(def); T += 0.5; };
  const note = (key) => L.notes.push({ t: Math.max(0, T - 0.25), text: I[key] || key });

  /* Position of a spoken word inside the active language line. For English we
     read the word timestamps directly. For Malayalam we take the relative
     position of the same word in the English line and scale it by the
     Malayalam clip's duration, so cues stay aligned in both languages. */
  function W(id, word, nth, fallback) {
    const cur = N[id];
    if (!cur) return 0;
    if (!word) return cur.dur * (fallback == null ? 0.5 : fallback);
    const en = EN[id];
    const target = String(word).toLowerCase().replace(/[^a-z0-9']/g, '');
    let c = 0, pos = -1;
    if (en && en.words) {
      for (const [w, s] of en.words) {
        if (String(w).toLowerCase().replace(/[^a-z0-9']/g, '') === target && ++c === (nth || 1)) { pos = s; break; }
      }
    }
    if (pos < 0 || !en || !en.dur) return cur.dur * (fallback == null ? 0.5 : fallback);
    return cur.dur * (pos / en.dur);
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
  const show = (list, t, dur) => {
    flat(list).forEach((e, i) => tl.to(e, { opacity: 1, duration: dur || 0.4, ease: 'power1.out' }, t + i * 0.06));
  };
  const erase = (list, t) => tl.to(flat(list), { opacity: 0, duration: 0.35, ease: 'power1.out' }, t);
  function scene(from, to, t, d) {
    d = d || 0.9;
    if (from) tl.to(from, { autoAlpha: 0, duration: d }, t);
    if (to) tl.fromTo(to, { autoAlpha: 0 }, { autoAlpha: 1, duration: d, immediateRender: false }, t);
  }
  const fb = (p, id) => {
    const f = p.querySelector('.fb'); if (!f) return;
    f.textContent = (N[id] && N[id].text) || '';
    f.dataset.who = I.teacher || 'Ms. Asha';
    f.classList.add('is-on');
  };
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* multiple choice with misconception-specific feedback. Wrong answers get a
     hint tied to that mistake. After `revealAfter` misses the correct option
     is shown and its explanation is read. */
  function mcq(ctx, spec, cls, dim) {
    return new Promise((resolve) => {
      const keys = 'ABCD';
      const p = ctx.panel(
        (spec.kicker ? `<div class="q-kicker">${spec.kicker}</div>` : '') + (spec.quote || '') +
        `<h2>${spec.prompt}</h2>${spec.extra || ''}
        <div class="opts ${spec.layout || ''}">${spec.options.map((o, i) =>
          `<button class="opt ${o.img ? 'opt-img' : ''}" data-i="${i}"><span class="opt-key">${keys[i]}</span><span>${o.label}</span></button>`).join('')}
        </div><div class="fb"></div><div class="gfoot"></div>`, cls, dim);
      const btns = [...p.querySelectorAll('.opt')];
      let attempts = 0, settled = false;
      const revealAfter = spec.revealAfter || 2;
      btns.forEach((b) => b.addEventListener('click', async () => {
        if (settled) return;
        const o = spec.options[+b.dataset.i];
        if (o.correct) {
          settled = true;
          b.classList.add('is-right');
          btns.forEach((x) => (x.disabled = true));
          ctx.record(spec.id, { correct: attempts === 0, attempts: attempts + 1, choice: o.label });
          fb(p, spec.ok);
          await ctx.say(spec.ok);
          resolve(p);
          return;
        }
        b.classList.add('is-wrong');
        b.disabled = true;
        attempts++;
        fb(p, o.fb);
        if (attempts < revealAfter) { ctx.say(o.fb); return; }
        settled = true;
        btns.forEach((x) => (x.disabled = true));
        await ctx.say(o.fb); if (ctx.closed) { resolve(p); return; }
        const c = spec.options.findIndex((x) => x.correct);
        btns[c].classList.add('is-right');
        ctx.record(spec.id, { correct: false, attempts, choice: o.label });
        fb(p, spec.ok);
        await ctx.say(spec.ok);
        resolve(p);
      }));
    });
  }

  const keep = {};

  /* ======================= 1. A closer look ======================= */
  chapter('chIntroTitle', 'chIntroSub');
  hold(0.5);
  say('h1', (t, d) => {
    tl.fromTo(R.magnifier, { scale: 1 }, { scale: 1.16, svgOrigin: '1216 468', duration: d * 0.42, yoyo: true, repeat: 1, ease: 'power1.inOut' }, t + 0.15);
  });
  say('h2', (t, d) => {
    draw(R.introRule, t + 0.15, 0.8);
    tl.to(R.bendDemo, { opacity: 1, duration: 0.5, ease: 'power1.out' }, t + W('h2', 'refraction', 1, 0.12));
  });
  say('h3', (t) => {
    const at = [W('h3', 'ray', 1, 0.45), W('h3', 'formula', 1, 0.63), W('h3', 'power', 1, 0.88)];
    R.introChips.forEach((g, i) => tl.to(g, { opacity: 1, duration: 0.45, ease: 'power1.out' }, t + at[i]));
  });
  say('h4', (t, d) => {
    tl.to(R.bendDemo, { opacity: 0, duration: 0.45 }, t + d * 0.55);
  }, 0.25);
  gate({
    id: 'predict', label: I.predictKicker,
    open(ctx) {
      const opts = [['convex', I.optConvex], ['concave', I.optConcave], ['mirror', I.optMirror], ['slab', I.optWater]];
      const p = ctx.panel(`<div class="q-kicker">${I.predictKicker}</div><h2>${I.predictPrompt}</h2>
        <div class="opts two">${opts.map(([k, l], i) => `<button class="opt" data-k="${k}"><span class="opt-key">${'ABCD'[i]}</span><span>${l}</span></button>`).join('')}</div>
        <div class="fb"></div><div class="gfoot"></div>`, 'center', true);
      const btns = [...p.querySelectorAll('.opt')];
      let firstKey = null, attempts = 0, settled = false, revealing = false;
      async function succeed() {
        if (settled) return;
        settled = true;
        btns.forEach((x) => (x.disabled = true));
        const cb = btns.find((x) => x.dataset.k === 'convex');
        cb.classList.add('is-right');
        ctx.record('predict', { choice: firstKey || 'convex', correct: firstKey === 'convex' || firstKey == null, attempts: attempts || 1 });
        ctx.answers.predict = firstKey || 'convex';
        fb(p, 'p_ok');
        await ctx.say('p_ok'); if (ctx.closed) return;
        ctx.continueBtn(p, I.continue);
      }
      btns.forEach((b) => b.addEventListener('click', async () => {
        if (settled || b.disabled) return;
        const key = b.dataset.k;
        if (!firstKey) firstKey = key;
        if (key === 'convex') {
          b.classList.add('is-picked');
          await succeed();
          return;
        }
        attempts++;
        b.classList.add('is-wrong');
        b.disabled = true;
        const id = 'p_' + key;
        fb(p, id);
        await ctx.say(id);
        if (ctx.closed || settled) return;
        if (!btns.some((x) => !x.disabled && x.dataset.k !== 'convex')) {
          if (revealing) return;
          revealing = true;
          await succeed();
        }
      }));
    }
  });

  /* ======================= 2. Two shapes of lens ======================= */
  gsap.set(R.concaveGroup, { opacity: 0 });
  gsap.set(R.concaveVirt, { opacity: 0 });
  chapter('chShapesTitle', 'chShapesSub');
  say('reveal', (t) => {
    scene(R.intro, R.shapes, t + 0.1, 0.9);
    tl.to(R.convexGroup, { opacity: 1, duration: 0.5 }, t + 0.15);
    draw(R.convexRays, t + W('reveal', 'parallel', 1, 0.3), 1.0, 0.16);
    const at = t + W('reveal', 'focus', 1, 0.72);
    show(R.convexFocus, at, 0.35);
    tl.to(R.convexFocusRing, { opacity: 1, duration: 0.45 }, at + 0.05);
    tl.to(R.convexFocusLabel, { opacity: 1, duration: 0.45 }, at + 0.15);
  });
  say('c1', (t) => {
    tl.to(R.convexFrame, { opacity: 1, duration: 0.4 }, t + 0.1);
    tl.to(R.convexShapeTip, { opacity: 1, duration: 0.45 }, t + 0.2);
  });
  say('c2', (t) => {
    const c = A.circle(420 + 186, 510, 36, 36, '#F2C14E');
    draw(c, t + W('c2', 'meet', 1, 0.66), 0.75);
    keep.c2 = [c];
    note('note1');
  });
  say('c3', (t) => {
    erase(keep.c2, t);
    tl.to(R.concaveGroup, { opacity: 1, duration: 0.55, ease: 'power1.out' }, t + 0.1);
    tl.to(R.concaveFrame, { opacity: 1, duration: 0.4 }, t + 0.3);
  });
  say('c4', (t) => {
    draw(R.concaveRays, t + W('c4', 'parallel', 1, 0.05), 1.0, 0.16);
    const at = t + W('c4', 'focus', 1, 0.62);
    tl.to(R.concaveVirt, { opacity: 0.85, duration: 0.5 }, at - 0.35);
    show(R.concaveFocus, at, 0.35);
    tl.to(R.concaveFocusRing, { opacity: 1, duration: 0.45 }, at + 0.05);
    tl.to(R.concaveFocusLabel, { opacity: 1, duration: 0.45 }, at + 0.15);
    note('note2');
  });
  say('c5', (t) => {
    const t1 = A.text(416, 792, I.shapeTestConvex || '', { size: 29, anchor: 'middle', color: '#F2C14E' });
    const t2 = A.text(1184, 792, I.shapeTestConcave || '', { size: 29, anchor: 'middle', color: '#7FD1E8' });
    draw(t1, t + W('c5', 'thicker', 1, 0.32), 0.5);
    draw(t2, t + W('c5', 'thinner', 1, 0.66), 0.5);
    keep.shapes = [t1, t2];
  });

  /* ======================= 3. Reading a ray diagram ======================= */
  chapter('chDiagramTitle', 'chDiagramSub');
  say('d1', (t) => {
    erase(keep.shapes, t);
    scene(R.shapes, R.diagram, t + 0.1, 0.9);
  });
  say('d2', (t) => {
    draw(R.diagAxis, t + 0.15, 0.9);
    show(R.axisEnds, t + 0.9, 0.3);
    tl.to(R.axisLabel, { opacity: 1, duration: 0.4 }, t + 1.0);
  });
  say('d3', (t, d) => {
    show(R.markO, t + 0.1, 0.35);
    tl.to(R.markOLabel, { opacity: 1, duration: 0.4 }, t + 0.25);
    const at = t + W('d3', 'ray', 1, 0.62);
    draw(R.rayO, at, 0.95);
    tl.to(R.rayOLabel, { opacity: 1, duration: 0.4 }, at + 0.55);
  });
  say('d4', (t) => {
    show(R.markF, t + 0.1, 0.35);
    tl.to(R.markFLabel, { opacity: 1, duration: 0.4 }, t + 0.25);
    show(R.focalBracket, t + W('d4', 'distance', 1, 0.56), 0.45);
  });
  say('d5', (t) => {
    show(R.markFLeft, t + 0.1, 0.35);
    show(R.mark2F, t + 0.25, 0.4);
  });
  say('d6', (t) => {
    show(R.concaveCard, t + 0.15, 0.55);
  });

  /* ======================= 4. How a convex lens forms images ======================= */
  chapter('chLabTitle', 'chLabSub');
  say('l1', (t) => {
    scene(R.diagram, R.labScene, t + 0.1, 0.9);
    tl.set(S.lab, { u: 480 }, t + 0.1);
  });
  say('l2', (t, d) => {
    const at = t + W('l2', 'parallel', 1, 0.1);
    tl.to(R.labRay2, { opacity: 0.18, duration: 0.3 }, t + 0.1);
    tl.fromTo(R.labRay1, { strokeWidth: 4.5 }, { strokeWidth: 8, duration: 0.38, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at);
    tl.to(R.labRay2, { opacity: 1, duration: 0.3 }, t + d - 0.3);
  });
  say('l3', (t, d) => {
    const at = t + W('l3', 'centre', 1, 0.45);
    tl.to(R.labRay1, { opacity: 0.18, duration: 0.3 }, t + 0.1);
    tl.fromTo(R.labRay2, { strokeWidth: 4.5 }, { strokeWidth: 8, duration: 0.38, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at);
    tl.to(R.labRay1, { opacity: 1, duration: 0.3 }, t + d - 0.3);
  });
  say('l4', (t) => {
    const at = t + W('l4', 'real', 1, 0.08);
    tl.fromTo(R.labImgG, { opacity: 0.35 }, { opacity: 1, duration: 0.45, ease: 'power1.out' }, at);
    tl.fromTo(R.labImgG, { scale: 1 }, { scale: 1.04, svgOrigin: '1220 480', duration: 0.4, yoyo: true, repeat: 1 }, at + 0.2);
  });
  gate({
    id: 'lab', label: I.labChipStep,
    open(ctx) {
      S.lab.u = 480; Sc.render();
      const p = ctx.panel(
        `<span class="chip-step">${I.labChipStep}</span>
         <span class="chip-text">${I.labChipText}</span>
         <span class="orbit-moves">
           <button class="btn-go move-btn" data-adj="40" aria-label="${I.labFarther}">&#9664;</button>
           <button class="btn-go move-btn" data-adj="-40" aria-label="${I.labCloser}">&#9654;</button>
         </span>
         <button class="btn-go chip-btn" data-act="check">${I.labCheck}</button>
         <div class="fb"></div>`, 'chip');
      const chipText = p.querySelector('.chip-text');
      const moveBtns = [...p.querySelectorAll('.move-btn')];
      const checkBtn = p.querySelector('[data-act="check"]');
      let busy = false, settled = false, tries = 0;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      function classify(u) {
        if (Math.abs(u - 320) <= 12) return 'at2f';
        if (u > 332) return 'far';
        if (u > 168) return 'near';
        return 'inside';
      }
      ctx.say('lab_ask');
      function move(e) {
        if (busy || settled) return;
        const adj = +e.currentTarget.dataset.adj;
        S.lab.u = clamp(S.lab.u + adj, 96, 480);
        Sc.render();
        p.querySelector('.fb').classList.remove('is-on');
      }
      async function check() {
        if (busy || settled) return;
        tries++;
        const pos = classify(S.lab.u);
        if (pos === 'at2f') {
          busy = true; settled = true;
          S.lab.u = 320; Sc.render();
          moveBtns.forEach((b) => (b.disabled = true));
          checkBtn.disabled = true;
          chipText.textContent = I.labSolved || '';
          ctx.record('lab', { correct: tries === 1, attempts: tries, position: 'at2F' });
          fb(p, 'lab_ok');
          await ctx.say('lab_ok');
          if (!ctx.closed) ctx.continueBtn(p, I.continue);
        } else {
          const id = pos === 'far' ? 'lab_wrong_far' : pos === 'near' ? 'lab_wrong_near' : 'lab_wrong_inside';
          fb(p, id);
          ctx.say(id);
        }
      }
      moveBtns.forEach((b) => b.addEventListener('click', move));
      checkBtn.addEventListener('click', check);
      ctx.onClose(() => moveBtns.forEach((b) => b.removeEventListener('click', move)));
    }
  });
  say('l5', (t) => {
    tl.to(S.lab, { u: 480, duration: 1.1, ease: 'power1.inOut', onUpdate: Sc.render }, t + 0.2);
  });
  say('l6', (t) => {
    tl.to(S.lab, { u: 320, duration: 0.75, ease: 'power1.inOut', onUpdate: Sc.render }, t + 0.1);
    const at = t + W('l6', 'between', 1, 0.55);
    tl.to(S.lab, { u: 240, duration: 0.85, ease: 'power1.inOut', onUpdate: Sc.render }, at + 0.2);
    note('note4');
  });
  say('l7', (t) => {
    tl.to(S.lab, { u: 120, duration: 0.9, ease: 'power1.inOut', onUpdate: Sc.render }, t + 0.15);
  });
  say('l8', (t) => {
    tl.fromTo(R.labConcave, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, immediateRender: false }, t + 0.15);
  });

  /* ======================= 5. The lens formula ======================= */
  chapter('chFormulaTitle', 'chFormulaSub');
  say('f1', (t) => {
    scene(R.labScene, R.formula, t + 0.1, 0.9);
    const at = t + W('f1', 'lens', 2, 0.55);
    tl.to(R.formulaEq, { opacity: 1, duration: 0.55, ease: 'power1.out' }, at);
  });
  say('f2', (t) => {
    const at = t + W('f2', 'focal', 1, 0.08);
    R.formulaDefs.forEach((g, i) => tl.to(g, { opacity: 1, duration: 0.4, ease: 'power1.out' }, at + i * 0.32));
    note('note3');
  });
  say('f3', (t) => {
    const at = t + W('f3', 'cartesian', 1, 0.2);
    tl.to(R.signTitle, { opacity: 1, duration: 0.4 }, at);
    tl.to(R.signRule, { opacity: 1, duration: 0.4 }, at + 0.15);
    tl.to(R.signLines[0], { opacity: 1, duration: 0.4 }, at + 0.35);
  });
  say('f4', (t) => {
    const a1 = t + W('f4', 'positive', 1, 0.35);
    const a2 = t + W('f4', 'negative', 1, 0.72);
    tl.to(R.signLines[1], { opacity: 1, duration: 0.4 }, a1);
    tl.to(R.signLines[2], { opacity: 1, duration: 0.4 }, a2);
  });
  say('f5', (t) => {
    tl.to(R.signLines[3], { opacity: 1, duration: 0.45 }, t + W('f5', 'negative', 1, 0.25));
  });
  say('f6', (t) => {
    tl.to(R.workedGiven, { opacity: 1, duration: 0.5, ease: 'power1.out' }, t + W('f6', 'focal', 1, 0.35));
  });
  say('f7', (t) => {
    tl.fromTo(R.workedGiven, { scale: 1 }, { scale: 1.045, svgOrigin: '1075 291', duration: 0.42, yoyo: true, repeat: 1 }, t + 0.15);
  });
  say('f8', (t) => {
    tl.to(R.steps[0], { opacity: 1, duration: 0.4 }, t + 0.1);
    tl.to(R.steps[1], { opacity: 1, duration: 0.4 }, t + W('f8', '20', 1, 0.28));
    tl.to(R.steps[2], { opacity: 1, duration: 0.45 }, t + W('f8', '60', 2, 0.68));
  });
  say('f9', (t) => {
    tl.to(R.steps[3], { opacity: 1, duration: 0.45 }, t + W('f9', 'magnification', 1, 0.55));
  });
  say('f10', (t) => {
    tl.to(R.workedAnswer, { opacity: 1, duration: 0.5, ease: 'power1.out' }, t + 0.15);
    tl.fromTo(R.workedAnswer, { scale: 1 }, { scale: 1.025, svgOrigin: '1168 788', duration: 0.4, yoyo: true, repeat: 1 }, t + 0.55);
  });
  gate({
    id: 'numerical', label: I.nKicker,
    async open(ctx) {
      const p = await mcq(ctx, {
        id: 'numerical', kicker: I.nKicker, prompt: I.nPrompt,
        options: [
          { label: I.nOpt1, correct: true },
          { label: I.nOpt2, fb: 'n_wrong_sign' },
          { label: I.nOpt3, fb: 'n_wrong_add' },
          { label: I.nOpt4, fb: 'n_wrong_same' }],
        ok: 'n_ok'
      }, 'center', true);
      if (!ctx.closed) ctx.continueBtn(p, I.continue);
    }
  });

  /* ======================= 6. Power and magnification ======================= */
  chapter('chPowerTitle', 'chPowerSub');
  say('p1', (t) => {
    scene(R.formula, R.power, t + 0.1, 0.9);
    tl.to(R.powerEq, { opacity: 1, duration: 0.45, ease: 'power1.out' }, t + W('p1', 'power', 1, 0.12));
    tl.to(R.powerShorter, { opacity: 1, duration: 0.45, ease: 'power1.out' }, t + W('p1', 'shorter', 1, 0.62));
  });
  say('p2', (t) => {
    tl.to(R.powerUnit, { opacity: 1, duration: 0.45 }, t + W('p2', 'unit', 1, 0.48));
    tl.fromTo(R.powerEq, { scale: 1 }, { scale: 1.025, svgOrigin: '350 315', duration: 0.4, yoyo: true, repeat: 1 }, t + 0.2);
  });
  say('p3', (t) => {
    tl.to(R.powerConvex, { opacity: 1, duration: 0.4 }, t + W('p3', 'convex', 1, 0.15));
    tl.to(R.powerConcave, { opacity: 1, duration: 0.4 }, t + W('p3', 'concave', 1, 0.55));
  });
  say('p4', (t) => {
    tl.to(R.ex1, { opacity: 1, duration: 0.45 }, t + W('p4', 'twenty', 1, 0.15));
  });
  say('p5', (t) => {
    tl.to(R.ex2, { opacity: 1, duration: 0.45 }, t + W('p5', 'twenty', 1, 0.1));
    note('note5');
  });
  say('p6', (t) => {
    tl.to(R.magEq, { opacity: 1, duration: 0.45 }, t + 0.2);
  });
  say('p7', (t) => {
    tl.to(R.magSign, { opacity: 1, duration: 0.45 }, t + W('p7', 'negative', 1, 0.25));
    tl.to(R.magMini, { opacity: 1, duration: 0.45 }, t + W('p7', 'positive', 1, 0.68));
    note('note6');
  });
  gate({
    id: 'power', label: I.powKicker,
    async open(ctx) {
      const p = await mcq(ctx, {
        id: 'power', kicker: I.powKicker, prompt: I.powPrompt,
        options: [
          { label: I.powOpt1, correct: true },
          { label: I.powOpt2, fb: 'pow_sign' },
          { label: I.powOpt3, fb: 'pow_cm' },
          { label: I.powOpt4, fb: 'pow_invert' }],
        ok: 'pow_ok'
      }, 'center', true);
      if (!ctx.closed) ctx.continueBtn(p, I.continue);
    }
  });

  /* ======================= 7. Exam practice ======================= */
  chapter('chQuizTitle', 'chQuizSub');
  say('q0', (t) => {
    scene(R.power, R.quiz, t + 0.1, 0.9);
  }, 0.3);
  gate({
    id: 'q1', label: I.q1Kicker,
    async open(ctx) {
      const p = await mcq(ctx, {
        id: 'q1', kicker: I.q1Kicker, prompt: I.q1Prompt,
        options: [
          { label: I.q1Opt1, correct: true },
          { label: I.q1Opt2, fb: 'q1_at2f' },
          { label: I.q1Opt3, fb: 'q1_between' },
          { label: I.q1Opt4, fb: 'q1_inside' }],
        ok: 'q1_ok'
      }, 'center', true);
      if (!ctx.closed) ctx.continueBtn(p, I.nextQuestion);
    }
  });
  gate({
    id: 'q2', label: I.q2Kicker,
    async open(ctx) {
      const p = await mcq(ctx, {
        id: 'q2', kicker: I.q2Kicker, prompt: I.q2Prompt,
        options: [
          { label: I.q2Opt1, correct: true },
          { label: I.q2Opt2, fb: 'q2_outside' },
          { label: I.q2Opt3, fb: 'q2_at2f' },
          { label: I.q2Opt4, fb: 'q2_infinity' }],
        ok: 'q2_ok'
      }, 'center', true);
      if (!ctx.closed) ctx.continueBtn(p, I.lastQuestion);
    }
  });
  gate({
    id: 'q3', label: I.q3Kicker,
    async open(ctx) {
      const p = await mcq(ctx, {
        id: 'q3', kicker: I.q3Kicker, prompt: I.q3Prompt,
        options: [
          { label: I.q3Opt1, correct: true },
          { label: I.q3Opt2, fb: 'q3_sign' },
          { label: I.q3Opt3, fb: 'q3_reciprocal' },
          { label: I.q3Opt4, fb: 'q3_cm' }],
        ok: 'q3_ok'
      }, 'center', true);
      if (!ctx.closed) ctx.continueBtn(p, I.finish);
    }
  });

  /* ======================= 8. Exam essentials ======================= */
  chapter('chWrapTitle', 'chWrapSub');
  say('w1', (t) => {
    scene(R.quiz, R.wrap, t + 0.1, 0.9);
    tl.to(R.wrapCards[0], { opacity: 1, duration: 0.45 }, t + W('w1', 'convex', 1, 0.2));
    tl.to(R.wrapCards[1], { opacity: 1, duration: 0.45 }, t + W('w1', 'concave', 1, 0.55));
  }, 0.3);
  say('w2', (t) => {
    tl.to(R.wrapCards[2], { opacity: 1, duration: 0.45 }, t + W('w2', 'formula', 1, 0.15));
    tl.to(R.wrapCards[3], { opacity: 1, duration: 0.4 }, t + W('w2', 'signs', 1, 0.42));
  });
  say('w3', (t) => {
    tl.to(R.wrapCards[4], { opacity: 1, duration: 0.45 }, t + W('w3', 'real', 1, 0.08));
    tl.to(R.wrapCards[5], { opacity: 1, duration: 0.45 }, t + W('w3', 'virtual', 1, 0.55));
  });
  say('w4', (t) => {
    tl.to(R.commonBox, { opacity: 1, duration: 0.5, ease: 'power1.out' }, t + 0.15);
  });
  say('w5', (t) => {
    const m = A.text(800, 852, I.missionTitle || '', { size: 34, anchor: 'middle', color: '#F2C14E' });
    draw(m, t + W('w5', 'numerical', 1, 0.18), 0.5);
    keep.mission = [m];
  });
  say('w6', null, 0.6);
  gate({
    id: 'end', label: I.finish, end: true,
    open(ctx) {
      const s = ctx.summary();
      const notes = L.notes.slice(0, 4).map((n) => `<li>${n.text}</li>`).join('');
      const p = ctx.panel(`<div class="q-kicker">${I.endKicker}</div><h2>${I.endTitle}</h2>
        <div class="end-grid">
          <div class="end-stat">${s.first}<span style="color:var(--ink-3)">/${s.total}</span><small>${I.endStatSmall}</small></div>
          <ol class="end-list">${notes}</ol>
        </div>
        <div class="mission">
          <div class="mission-icon">&#931;</div>
          <div class="mission-body">
            <strong>${I.missionTitle}</strong>
            <p>${I.missionBody}</p>
            <div class="solution" hidden><strong>${I.missionSolutionLabel}</strong><p>${I.missionSolution}</p></div>
          </div>
        </div>
        <div class="end-actions">
          <button class="btn-ghost" data-act="again">${I.again}</button>
          <button class="btn-ghost" data-act="sol">${I.showSolution}</button>
          <button class="btn-go" data-act="print">${I.printSheet} ${ARROW}</button>
        </div>`, 'center', true);
      p.querySelector('[data-act="again"]').onclick = () => ctx.restart();
      p.querySelector('[data-act="print"]').onclick = () => window.open('formula-sheet.html?lang=' + encodeURIComponent(window.LESSON_LANG || 'en'), '_blank');
      const solBtn = p.querySelector('[data-act="sol"]');
      solBtn.onclick = () => {
        const sol = p.querySelector('.solution');
        const open = sol.hidden;
        sol.hidden = !open;
        solBtn.textContent = open ? I.hideSolution : I.showSolution;
      };
      ctx.complete();
    }
  });

  tl.set({}, {}, T);
  L.duration = T;
  window.LESSON = L;
})();
