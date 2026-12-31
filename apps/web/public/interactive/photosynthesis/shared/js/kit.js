/* EduX lesson kit: drawing helpers, chalk annotations, drag helpers and the lesson builder.
   Load order in a chapter's index.html:
     gsap.min.js -> kit.js -> narration.js -> scenes.js -> lesson.js -> player.js
   See photosynthesis/AUTHORING.md for the full guide. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('svg');
  const C = {
    chalk: '#F2EFE4', yellow: '#F2C14E', green: '#93D08C', blue: '#86BFEA', pink: '#F2A0A6', orange: '#F0A35E',
    board: '#1E3A2F', boardDark: '#162C23', ink: '#1E2430'
  };

  /* ---------- basics ---------- */
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, attrs) {
    const t = el('text', Object.assign({ x, y }, attrs), parent);
    t.textContent = str;
    return t;
  }
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  function lerpColor(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, clamp(t, 0, 1)));
    return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
  }

  const defs = el('defs', null, svg);
  defs.innerHTML = `
    <radialGradient id="kBoard" cx="50%" cy="45%" r="75%">
      <stop offset="0" stop-color="#244537"/><stop offset=".7" stop-color="#1D372C"/><stop offset="1" stop-color="#152A21"/>
    </radialGradient>
    <linearGradient id="kNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08111F"/><stop offset="1" stop-color="#1F3150"/></linearGradient>
    <linearGradient id="kSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CC9E8"/><stop offset="1" stop-color="#E8F1E6"/></linearGradient>
    <linearGradient id="kLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5DA55A"/><stop offset="1" stop-color="#2F6E3A"/></linearGradient>
    <radialGradient id="kSun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".55" stop-color="#FFD46E"/><stop offset="1" stop-color="#F2A229"/></radialGradient>
    <filter id="kChalk" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="3" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.4 1.25" result="m"/>
      <feComposite in="SourceGraphic" in2="m" operator="in"/>
    </filter>`;
  const addDefs = (html) => defs.insertAdjacentHTML('beforeend', html);

  /* scenes are full-stage groups stacked under the chalk layer */
  const sceneRoot = el('g', { id: 'scenes' }, svg);
  const ann = el('g', { id: 'ann', 'pointer-events': 'none' }, svg);
  function scene(id, opts) {
    opts = opts || {};
    const g = el('g', { id, opacity: opts.visible ? 1 : 0, visibility: opts.visible ? 'visible' : 'hidden' }, sceneRoot);
    if (opts.bg === 'board') board(g);
    else if (opts.bg) el('rect', { width: 1600, height: 900, fill: opts.bg }, g);
    return g;
  }
  function board(g) {
    el('rect', { width: 1600, height: 900, fill: 'url(#kBoard)' }, g);
    const r = rng(77), s = el('g', { opacity: .06, fill: '#fff' }, g); // faint old-chalk smudges
    for (let i = 0; i < 14; i++) el('ellipse', { cx: r() * 1600, cy: r() * 760, rx: 80 + r() * 220, ry: 10 + r() * 30, transform: `rotate(${(r() - .5) * 16})` }, s);
    return g;
  }
  function starfield(parent, n, seed, yMax) {
    const r = rng(seed), g = el('g', null, parent);
    for (let i = 0; i < n; i++) { const s = r(); el('circle', { cx: r() * 1600, cy: r() * yMax, r: .6 + s * s * 1.6, fill: '#EDEBE3', 'fill-opacity': .25 + r() * .6 }, g); }
    return g;
  }

  /* ---------- chalk annotations (drawn by the teacher) ---------- */
  function smooth(pts) {
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }
  let annSeed = 1;
  function strokeEl(d, color, w, parent) {
    return el('path', { d, pathLength: 1, fill: 'none', stroke: color || C.yellow, 'stroke-width': w || 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, opacity: 0 }, parent || ann);
  }
  const A = {
    circle(cx, cy, rx, ry, color, w) {
      const r = rng(annSeed++), pts = [], n = 20, start = r() * Math.PI * 2;
      for (let i = 0; i <= n * 1.12; i++) {
        const a = start + i / n * Math.PI * 2, k = 1 + (r() - .5) * .07 + i / n * .04;
        pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * (ry || rx) * k]);
      }
      return strokeEl(smooth(pts), color, w);
    },
    arrow(x1, y1, x2, y2, bend, color, w) {
      bend = bend == null ? .18 : bend;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
      const cx = mx - dy * bend, cy = my + dx * bend;
      const shaft = strokeEl(`M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, color, w);
      const ang = Math.atan2(y2 - cy, x2 - cx), L = 20;
      const head = strokeEl(`M${x2 - L * Math.cos(ang - .5)} ${y2 - L * Math.sin(ang - .5)}L${x2} ${y2}L${x2 - L * Math.cos(ang + .5)} ${y2 - L * Math.sin(ang + .5)}`, color, w);
      return [shaft, head];
    },
    line(x1, y1, x2, y2, color, w) {
      const r = rng(annSeed++), pts = [];
      for (let i = 0; i <= 6; i++) { const f = i / 6; pts.push([x1 + (x2 - x1) * f + (r() - .5) * 3, y1 + (y2 - y1) * f + (r() - .5) * 3]); }
      return strokeEl(smooth(pts), color, w);
    },
    path(d, color, w) { return strokeEl(d, color, w); },
    box(x, y, w, h, color, sw) {
      const r = rng(annSeed++), j = () => (r() - .5) * 5;
      return strokeEl(`M${x + j()} ${y + j()}L${x + w + j()} ${y + j()}L${x + w + j()} ${y + h + j()}L${x + j()} ${y + h + j()}Z`, color, sw);
    },
    bracket(x1, x2, y, color) {
      const m = (x1 + x2) / 2;
      return strokeEl(`M${x1} ${y + 18}Q${x1} ${y} ${x1 + 24} ${y}L${m - 20} ${y}Q${m} ${y} ${m} ${y - 16}Q${m} ${y} ${m + 20} ${y}L${x2 - 24} ${y}Q${x2} ${y} ${x2} ${y + 18}`, color);
    },
    cross(cx, cy, s, color) {
      return [strokeEl(`M${cx - s} ${cy - s}L${cx + s} ${cy + s}`, color || '#F08A74', 6), strokeEl(`M${cx + s} ${cy - s}L${cx - s} ${cy + s}`, color || '#F08A74', 6)];
    },
    tick(cx, cy, s, color) { return strokeEl(`M${cx - s} ${cy}L${cx - s * .3} ${cy + s * .7}L${cx + s} ${cy - s * .8}`, color || C.green, 6); },
    text(x, y, str, o) {
      o = o || {};
      return text(ann, x, y, str, { class: 'hand', 'font-size': o.size || 34, fill: o.color || C.chalk, 'text-anchor': o.anchor || 'start', opacity: 0 });
    },
    lines(x, y, arr, o) {
      o = o || {};
      const lh = o.lh || (o.size || 34) * 1.35;
      return arr.map((s, i) => A.text(x, y + i * lh, s, o));
    },
    eye(cx, cy, color) {
      return [strokeEl(`M${cx - 34} ${cy}Q${cx} ${cy - 30} ${cx + 34} ${cy}Q${cx} ${cy + 30} ${cx - 34} ${cy}`, color || C.chalk), A.circle(cx, cy, 9, 9, color || C.chalk)];
    },
    dashedCircle(cx, cy, r, color) {
      return el('circle', { cx, cy, r, fill: 'none', stroke: color || C.chalk, 'stroke-opacity': .55, 'stroke-width': 3, 'stroke-dasharray': '6 9', opacity: 0 }, ann);
    },
    /* any svg element you build yourself on the chalk layer (fades in with draw()) */
    group() { return el('g', { opacity: 0 }, ann); }
  };

  /* ---------- pointer helpers ---------- */
  function svgPoint(e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  /* drag(target, onMove(pt, phase), onEnd(pt)) -> off(). target gets class "grab is-live". */
  function drag(target, onMove, onEnd) {
    target.classList.add('grab', 'is-live');
    let active = false;
    const down = (e) => { active = true; target.setPointerCapture(e.pointerId); onMove(svgPoint(e), 'start'); e.preventDefault(); };
    const move = (e) => { if (active) onMove(svgPoint(e), 'move'); };
    const up = (e) => { if (!active) return; active = false; onEnd && onEnd(svgPoint(e)); };
    target.addEventListener('pointerdown', down);
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
    return () => {
      target.classList.remove('is-live');
      target.removeEventListener('pointerdown', down);
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
  }
  /* tap(target, fn) -> off(). For "tap the right part of the picture" moments. */
  function tap(target, fn) {
    target.classList.add('tappable', 'is-live');
    const h = (e) => { e.stopPropagation(); fn(svgPoint(e), e); };
    target.addEventListener('click', h);
    return () => { target.classList.remove('is-live'); target.removeEventListener('click', h); };
  }

  /* ================= lesson builder ================= */
  function lesson(meta) {
    const N = window.NARRATION;
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
    const L = { tl, beats: [], gates: [], chapters: [], notes: [], meta };
    let T = 0;
    const keep = {};
    const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

    const chapter = (title, sub) => L.chapters.push({ title, sub, t: T });
    function say(id, fn, pad) {
      const n = N[id];
      if (!n) throw new Error('Missing narration for "' + id + '". Add it to narration.json and run tools/build_voice.py');
      L.beats.push({ id, t0: T, t1: T + n.dur, text: n.text, ch: L.chapters.length - 1 });
      if (fn) fn(T, n.dur);
      T += n.dur + (pad == null ? 0.55 : pad);
    }
    const hold = (sec, fn) => { if (fn) fn(T, sec); T += sec; };
    const gate = (def) => { def.t = T; def.ch = L.chapters.length - 1; L.gates.push(def); T += 0.5; return def; };
    const note = (t) => L.notes.push({ t: T - 0.3, text: t });
    function W(id, word, nth) {
      let c = 0;
      for (const [w, s] of N[id].words) if (w.toLowerCase().replace(/[^a-z0-9']/g, '') === word && ++c === (nth || 1)) return s;
      console.warn('W(): word not found', id, word, nth || 1);
      return 0;
    }
    const flat = (a) => [].concat(a).reduce((o, x) => o.concat(Array.isArray(x) ? flat(x) : [x]), []);
    function draw(list, t, dur, gap) {
      dur = dur || 0.55;
      flat(list).forEach((e, i) => {
        const at = t + i * (gap == null ? dur * 0.7 : gap);
        if (e.tagName === 'path' && e.getAttribute('pathLength') === '1') tl.fromTo(e, { strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: dur, ease: 'power1.inOut' }, at);
        else tl.fromTo(e, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out' }, at);
      });
    }
    const erase = (list, t) => tl.to(flat(list), { opacity: 0, duration: 0.35, ease: 'power1.out' }, t);
    function sceneSwap(from, to, t, d) {
      d = d || 0.9;
      if (from) tl.to(from, { autoAlpha: 0, duration: d }, t);
      if (to) tl.fromTo(to, { autoAlpha: 0 }, { autoAlpha: 1, duration: d, immediateRender: false }, t);
    }
    const show = (els, t, d) => tl.fromTo(flat(els), { opacity: 0 }, { opacity: 1, duration: d || 0.5, ease: 'power1.out' }, t);
    const hide = (els, t, d) => tl.to(flat(els), { opacity: 0, duration: d || 0.4 }, t);
    const fb = (p, id) => { const f = p.querySelector('.fb'); if (f) { f.textContent = N[id].text; f.classList.add('is-on'); } };

    /* multiple choice with a teacher hint for every wrong answer */
    function mcq(ctx, spec, cls, dim) {
      return new Promise((resolve) => {
        const keys = 'ABCDEF';
        const p = ctx.panel(
          (spec.kicker ? `<div class="q-kicker">${spec.kicker}</div>` : '') + (spec.quote || '') +
          `<h2>${spec.prompt}</h2>${spec.extra || ''}
          <div class="opts ${spec.layout || ''}">${spec.options.map((o, i) =>
            `<button class="opt ${o.img ? 'opt-img' : ''}" data-i="${i}">${o.img ? `<span class="img-tile">${o.img}</span>` : `<span class="opt-key">${keys[i]}</span>`}<span>${o.label}</span></button>`).join('')}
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
            if (spec.graded !== false) ctx.record(spec.id, { correct: attempts === 1, attempts, choice: o.label });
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
          await ctx.say(spec.reveal || 'reveal'); if (ctx.closed) return;
          btns[spec.options.findIndex((x) => x.correct)].classList.add('is-right');
          if (spec.graded !== false) ctx.record(spec.id, { correct: false, attempts });
          fb(p, spec.ok);
          await ctx.say(spec.ok);
          resolve(p);
        }));
      });
    }
    /* a gate that asks one multiple-choice question */
    function mcqGate(spec) {
      return gate({
        id: spec.id, label: spec.label || spec.kicker || 'Question',
        async open(ctx) {
          const cls = spec.cls || 'center';
          const p = await mcq(ctx, spec, cls, spec.dim != null ? spec.dim : cls === 'center');
          if (ctx.closed) return;
          if (spec.after) { await spec.after(ctx, p); if (ctx.closed) return; }
          ctx.continueBtn(p, spec.next);
        }
      });
    }
    /* "what do you think?" poll: no right answer, a personal reply for each choice */
    function pollGate(spec) {
      return gate({
        id: spec.id, label: spec.label || 'Your guess',
        open(ctx) {
          const p = ctx.panel(`<div class="q-kicker">${spec.kicker || 'Your first guess'}</div><h2>${spec.prompt}</h2>
            <div class="opts ${spec.layout || 'two'}">${spec.options.map((o, i) => `<button class="opt" data-i="${i}"><span class="opt-key">${'ABCDEF'[i]}</span><span>${o.label}</span></button>`).join('')}</div>
            <div class="fb"></div><div class="gfoot"></div>`, spec.cls || 'center', true);
          let picked = false;
          p.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', async () => {
            if (picked) return;
            picked = true;
            const o = spec.options[+b.dataset.i];
            b.classList.add('is-picked');
            p.querySelectorAll('.opt').forEach((x) => (x.disabled = true));
            ctx.answers[spec.id] = o.key || o.label;
            ctx.record(spec.id, { choice: o.key || o.label });
            fb(p, o.reply);
            await ctx.say(o.reply);
            if (!ctx.closed) ctx.continueBtn(p, spec.next || 'Let\u2019s find out');
          }));
        }
      });
    }
    /* put items in order. spec.items are listed in the CORRECT order; spec.shuffle gives the tray order (indices). */
    function orderGate(spec) {
      return gate({
        id: spec.id, label: spec.label || 'Put in order',
        open(ctx) {
          const n = spec.items.length, shuffled = spec.shuffle || spec.items.map((_, i) => i).reverse();
          const cardCls = 'card' + (spec.dark ? ' dark' : '');
          const cols = `style="grid-template-columns:repeat(${n},1fr)"`;
          const p = ctx.panel(`<div class="q-kicker">${spec.kicker || 'Put them in order'}</div><h2>${spec.prompt}</h2>
            <div class="slots" ${cols}>${spec.items.map((_, i) => `<div class="slot" data-s="${i}"><span class="slot-n">${i + 1}</span></div>`).join('')}</div>
            <div class="slots-labels"><span>${spec.firstLabel || 'first'}</span><span>${spec.lastLabel || 'last'}</span></div>
            <div class="tray" ${cols}>${shuffled.map((i) => `<button class="${cardCls}" data-i="${i}" aria-label="${spec.items[i].label}">${spec.items[i].html}</button>`).join('')}</div>
            <div class="fb"></div><div class="gfoot"></div>`, 'center', true);
          const slots = [...p.querySelectorAll('.slot')], fill = new Array(n).fill(null);
          let attempts = 0, locked = false;
          const trayCard = (i) => p.querySelector(`.tray [data-i="${i}"]`);
          function place(i, k) {
            fill[k] = i;
            const b = document.createElement('button');
            b.className = cardCls; b.innerHTML = spec.items[i].html; b.setAttribute('aria-label', spec.items[i].label + ', tap to take back');
            b.onclick = () => { if (locked) return; fill[k] = null; b.remove(); trayCard(i).classList.remove('is-ghost'); slots.forEach((s) => s.classList.remove('is-wrong')); };
            slots[k].appendChild(b);
            trayCard(i).classList.add('is-ghost');
          }
          async function check() {
            attempts++;
            if (fill.every((v, k) => v === k)) {
              locked = true;
              slots.forEach((s) => s.classList.add('is-right'));
              ctx.record(spec.id, { correct: attempts === 1, attempts });
              fb(p, spec.ok); await ctx.say(spec.ok);
              if (!ctx.closed) ctx.continueBtn(p, spec.next);
              return;
            }
            fill.forEach((v, k) => slots[k].classList.toggle('is-wrong', v !== k));
            fb(p, spec.retry);
            if (attempts < 3) { ctx.say(spec.retry); return; }
            locked = true;
            await ctx.say(spec.reveal || 'reveal'); if (ctx.closed) return;
            slots.forEach((s) => { s.classList.remove('is-wrong'); const c = s.querySelector('button'); if (c) c.remove(); });
            p.querySelectorAll('.tray button').forEach((c) => c.classList.remove('is-ghost'));
            spec.items.forEach((_, k) => place(k, k));
            slots.forEach((s) => s.classList.add('is-right'));
            ctx.record(spec.id, { correct: false, attempts });
            fb(p, spec.ok); await ctx.say(spec.ok);
            if (!ctx.closed) ctx.continueBtn(p, spec.next);
          }
          p.querySelectorAll('.tray button').forEach((c) => c.addEventListener('click', () => {
            if (locked || c.classList.contains('is-ghost')) return;
            const k = fill.indexOf(null);
            if (k < 0) return;
            place(+c.dataset.i, k);
            if (fill.indexOf(null) < 0) check();
          }));
        }
      });
    }
    /* sort things into two (or three) groups, one item at a time.
       spec.bins: [{key,label}], spec.items: [{label, html?, bin, fb (line id said when wrong)}], spec.okEach optional line ids */
    function sortGate(spec) {
      return gate({
        id: spec.id, label: spec.label || 'Sort them',
        open(ctx) {
          const p = ctx.panel(`<div class="q-kicker">${spec.kicker || 'Sort them'}</div><h2>${spec.prompt}</h2>
            <div class="sort-stage"><div class="sort-item"></div><div class="sort-count"></div></div>
            <div class="bins" style="grid-template-columns:repeat(${spec.bins.length},1fr)">${spec.bins.map((b) => `<button class="bin" data-k="${b.key}"><span class="bin-label">${b.label}</span><span class="bin-got"></span></button>`).join('')}</div>
            <div class="fb"></div><div class="gfoot"></div>`, 'center', true);
          const itemEl = p.querySelector('.sort-item'), countEl = p.querySelector('.sort-count');
          let i = 0, firstTry = 0, triedThis = false, busy = false;
          const showItem = () => {
            const it = spec.items[i];
            itemEl.innerHTML = (it.html || '') + `<span>${it.label}</span>`;
            itemEl.classList.remove('is-in'); void itemEl.offsetWidth; itemEl.classList.add('is-in');
            countEl.textContent = `${i + 1} of ${spec.items.length}`;
            triedThis = false;
          };
          showItem();
          p.querySelectorAll('.bin').forEach((b) => b.addEventListener('click', async () => {
            if (busy || i >= spec.items.length) return;
            const it = spec.items[i];
            if (b.dataset.k !== it.bin) {
              triedThis = true;
              b.classList.add('is-wrong'); setTimeout(() => b.classList.remove('is-wrong'), 700);
              if (it.fb) { fb(p, it.fb); ctx.say(it.fb); }
              return;
            }
            if (!triedThis) firstTry++;
            b.querySelector('.bin-got').insertAdjacentHTML('beforeend', `<span class="chip-s">${it.label}</span>`);
            b.classList.add('is-right'); setTimeout(() => b.classList.remove('is-right'), 500);
            i++;
            if (i < spec.items.length) { showItem(); return; }
            busy = true;
            itemEl.innerHTML = ''; countEl.textContent = '';
            ctx.record(spec.id, { correct: firstTry === spec.items.length, attempts: spec.items.length - firstTry + 1, firstTry });
            fb(p, spec.ok); await ctx.say(spec.ok);
            if (!ctx.closed) ctx.continueBtn(p, spec.next);
          }));
        }
      });
    }
    /* the closing card */
    function endGate(opts) {
      opts = opts || {};
      return gate({
        id: 'end', label: 'Done', end: true,
        open(ctx) {
          const s = ctx.summary();
          const p = ctx.panel(`<div class="q-kicker">Lesson complete</div><h2>${opts.title || 'Nicely done'}</h2>
            <div class="end-grid">
              <div class="end-stat">${s.first}<span class="end-of">/${s.total}</span><small>right on the first try</small></div>
              <ol class="end-list">${L.notes.slice(0, opts.maxNotes || 4).map((n) => `<li>${n.text}</li>`).join('')}</ol>
            </div>
            ${opts.mission ? `<div class="mission"><p>${opts.mission}</p></div>` : ''}
            <div class="end-actions"><button class="btn-ghost" data-act="again">Watch again</button>
              ${meta.nextTitle ? `<button class="btn-go" data-act="next">Next: ${meta.nextTitle} ${ARROW}</button>` : ''}</div>`, 'center', true);
          p.querySelector('[data-act="again"]').onclick = () => ctx.restart();
          const nx = p.querySelector('[data-act="next"]');
          if (nx) nx.onclick = () => ctx.next();
          ctx.complete();
        }
      });
    }
    function finish() {
      tl.set({}, {}, T);
      L.duration = T;
      window.LESSON = L;
      return L;
    }
    return { tl, L, keep, chapter, say, hold, gate, note, W, draw, erase, scene: sceneSwap, show, hide, fb, mcq, mcqGate, pollGate, orderGate, sortGate, endGate, finish, ARROW, now: () => T };
  }

  window.Kit = { svg, el, text, rng, clamp, lerp, lerpColor, defs, addDefs, scene, board, starfield, A, ann, smooth, drag, tap, svgPoint, lesson, C };
})();
