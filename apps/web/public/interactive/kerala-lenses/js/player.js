/* Player: runs the lesson timeline like a video.
   One clock (st.time) drives the GSAP timeline, the narration audio and the captions.
   Gates pause the clock; seeking is allowed anywhere the learner has already reached.
   Bilingual: UI strings come from window.I18N, narration from the active language bundle. */
(function () {
  const LANG = window.LESSON_LANG || 'en';
  const I = window.I18N || {};
  const L = window.LESSON, Sc = window.Scenes;
  const N = window['NARRATION_' + LANG.toUpperCase()];
  const $ = (s) => document.querySelector(s);
  const player = $('#player'), wrap = $('#stageWrap'), stage = $('#stage'), gateEl = $('#gate');
  const cap = $('#caption'), capText = $('#captionText'), bigplay = $('#bigplay'), startEl = $('#start');
  const KEY = 'edux.lesson.kerala-lenses.v1';
  const st = { time: 0, playing: false, rate: 1, reached: 0, cc: true, gate: null, ctx: null, done: new Set(), answers: {}, results: {}, complete: false, started: false };
  const GRADED = ['lab', 'numerical', 'power', 'q1', 'q2', 'q3'];

  /* ---------- localize the static shell ---------- */
  document.documentElement.lang = I.htmlLang || LANG;
  document.title = (I.title || 'Lenses') + ' · EduX';
  $('#crumbSub').textContent = I.brandSub || '';
  $('#lessonTitle').textContent = I.title || '';
  $('#capWho').textContent = I.teacher || '';
  $('#startKicker').textContent = I.startKicker || '';
  $('#startHeading').textContent = I.startHeading || '';
  $('#startBody').textContent = I.startBody || '';
  $('#startHint').textContent = I.startHint || '';
  $('#btnRestart').textContent = I.restartBtn || 'Start over';
  $('#btnStart').textContent = I.startBtn || 'Start';
  $('#tabChapters').textContent = I.chapters || 'Chapters';
  $('#tabTranscript').textContent = I.transcript || 'Transcript';
  $('#tabNotesText').textContent = I.notesTab || 'Notes';
  $('#notesEmpty').textContent = I.notesEmpty || '';
  $('#bigplay').setAttribute('aria-label', I.play || 'Play');
  $('#btnPlay').setAttribute('aria-label', I.play || 'Play');
  $('#btnBack').setAttribute('aria-label', I.back10 || 'Back 10 seconds');
  $('#bar').setAttribute('aria-label', I.slider || 'Lesson position');
  $('#btnRate').setAttribute('aria-label', I.speed || 'Playback speed');
  $('#btnCC').setAttribute('aria-label', I.captions || 'Captions');
  $('#btnFull').setAttribute('aria-label', I.fullscreen || 'Full screen');
  document.querySelectorAll('.lang-btn').forEach((a) => {
    a.classList.toggle('is-on', a.dataset.lang === LANG);
    a.setAttribute('aria-current', a.dataset.lang === LANG ? 'true' : 'false');
    const p = new URLSearchParams(location.search);
    p.set('lang', a.dataset.lang);
    a.href = location.pathname + '?' + p.toString();
  });
  $('#langToggle').setAttribute('aria-label', I.langSwitchLabel || 'Lesson language');

  const fmt = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const post = (type, data) => { if (window.parent !== window) window.parent.postMessage(Object.assign({ source: 'edux-lesson', lesson: 'kerala-lenses', type }, data), '*'); };

  /* ---------- stage scaling ---------- */
  function fit() {
    const k = Math.min(wrap.clientWidth / 1600, wrap.clientHeight / 900);
    stage.style.transform = `translate(${(wrap.clientWidth - 1600 * k) / 2}px, ${(wrap.clientHeight - 900 * k) / 2}px) scale(${k})`;
  }
  new ResizeObserver(fit).observe(wrap);
  fit();

  /* ---------- voice: one channel for narration and feedback ---------- */
  const cache = {};
  const audio = (id) => cache[id] || (cache[id] = Object.assign(new Audio(N[id].src), { preload: 'auto' }));
  const voice = {
    id: null, a: null, kind: null, done: null, lastId: null, endedAt: 0,
    play(id, offset, kind) {
      this.stop();
      const a = audio(id);
      this.id = id; this.a = a; this.kind = kind;
      a.playbackRate = st.rate;
      try { a.currentTime = offset || 0; } catch (e) { /* not loaded yet */ }
      const pr = new Promise((r) => (this.done = r));
      a.onended = () => {
        if (this.a !== a) return;
        this.lastId = this.id; this.endedAt = performance.now();
        this.a = null; this.id = null;
        const r = this.done; this.done = null; r && r();
      };
      a.play().catch(() => {});
      return pr;
    },
    pause() { if (this.a) this.a.pause(); },
    stop() {
      if (this.a) { this.a.pause(); this.a.onended = null; }
      this.a = null; this.id = null; this.lastId = null;
      const r = this.done; this.done = null; r && r();
    }
  };
  function preload(fromT) {
    L.beats.filter((b) => b.t0 >= fromT && b.t0 < fromT + 40).forEach((b) => audio(b.id));
  }

  /* ---------- captions with word-by-word highlight ---------- */
  const chunkCache = {};
  function chunks(id) {
    if (chunkCache[id]) return chunkCache[id];
    const ws = N[id].words, out = [];
    let cur = [];
    ws.forEach((w, i) => {
      cur.push(i);
      const end = /[.?!]["\u201d]?$/.test(w[0]), soft = /[,;:]$/.test(w[0]);
      if ((end && cur.length >= 4) || (soft && cur.length >= 9) || cur.length >= 15) { out.push(cur); cur = []; }
    });
    if (cur.length) { if (out.length && cur.length < 3) out[out.length - 1].push(...cur); else out.push(cur); }
    return (chunkCache[id] = out);
  }
  let capKey = '', capSpans = [];
  function renderCaption() {
    let id = null, t = 0;
    if (voice.id) { id = voice.id; t = voice.a ? voice.a.currentTime : 0; }
    else if (voice.lastId && performance.now() - voice.endedAt < 600) { id = voice.lastId; t = 1e9; }
    // when a question panel already shows the teacher's words, don't repeat them as a caption
    if (!id || (st.gate && gateEl.querySelector('.fb.is-on'))) { cap.classList.remove('is-on'); return; }
    const ws = N[id].words, cs = chunks(id);
    let wi = 0;
    for (let i = 0; i < ws.length; i++) if (ws[i][1] <= t + 0.05) wi = i;
    const ci = Math.max(0, cs.findIndex((c) => c.includes(wi)));
    const key = id + ':' + ci;
    if (key !== capKey) {
      capKey = key;
      capText.innerHTML = cs[ci].map((i) => `<span class="w">${ws[i][0]}</span>`).join(' ');
      capSpans = cs[ci].map((i, k) => [capText.children[k], ws[i][1]]);
    }
    capSpans.forEach(([s, t0]) => s.classList.toggle('is-said', t0 <= t + 0.05));
    cap.classList.add('is-on');
  }

  /* ---------- clock ---------- */
  let curBeat = null;
  const beatAt = (t) => L.beats.find((b) => t >= b.t0 && t < b.t1) || null;
  function setTime(t) {
    st.time = t;
    L.tl.time(t, true);
    if (t > st.reached) { st.reached = t; }
  }
  function syncVoice() {
    if (!st.playing || st.gate) return;
    const b = beatAt(st.time);
    if (b !== curBeat) {
      curBeat = b;
      if (b) { voice.play(b.id, st.time - b.t0, 'beat'); preload(b.t1); }
    }
  }
  function nextGate(a, b) {
    for (const g of L.gates) if (!st.done.has(g.id) && g.t >= a - 1e-4 && g.t <= b) return g;
    return null;
  }
  let last = performance.now(), lastSave = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (st.playing && !st.gate) {
      let next = st.time + dt * st.rate;
      const b = beatAt(st.time);
      // the narration is the master clock while it speaks; the picture waits for a slow-loading voice
      if (b && b === curBeat && voice.kind === 'beat' && voice.a && !voice.a.paused) {
        const at = b.t0 + voice.a.currentTime;
        if (Math.abs(at - next) > 0.2) next = at;
      }
      const g = nextGate(st.time, next);
      if (g) { setTime(g.t); openGate(g); }
      else {
        setTime(Math.min(next, L.duration));
        if (st.time >= L.duration) pause();
      }
    }
    syncVoice();
    Sc.render();
    renderCaption();
    ui(now);
    if (now - lastSave > 4000 && st.started) { lastSave = now; save(); }
    requestAnimationFrame(frame);
  }

  function play() {
    if (st.gate || st.complete) return;
    if (st.time >= L.duration - 0.05) return;
    st.playing = true;
    curBeat = null;
  }
  function pause() {
    st.playing = false;
    if (voice.kind === 'beat') voice.pause();
    curBeat = null;
  }
  const toggle = () => (st.playing ? pause() : play());
  function seek(t) {
    t = clamp(t, 0, st.reached);
    if (st.gate) closeGate(false);
    voice.stop();
    curBeat = null;
    setTime(t);
  }

  /* ---------- gates ---------- */
  function openGate(g) {
    st.gate = g;
    curBeat = null;
    const cleanups = [];
    const ctx = st.ctx = {
      closed: false,
      answers: st.answers,
      panel(html, cls, dim) {
        const p = document.createElement('div');
        p.className = 'gpanel ' + cls;
        p.innerHTML = html;
        gateEl.appendChild(p);
        if (dim) gateEl.classList.add('is-dim');
        requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('is-in')));
        return p;
      },
      say(id) { return ctx.closed ? Promise.resolve() : voice.play(id, 0, 'gate'); },
      continueBtn(p, label) {
        const host = p.querySelector('.gfoot') || p;
        const b = document.createElement('button');
        b.className = 'btn-go';
        b.innerHTML = (label || I.continue || 'Continue') + ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
        b.onclick = () => ctx.finish();
        host.appendChild(b);
        b.focus({ preventScroll: true });
      },
      finish() {
        if (ctx.closed) return;
        st.done.add(g.id);
        post('gate', { gate: g.id });
        closeGate(true);
      },
      record(key, data) { st.results[key] = data; save(); post('answer', Object.assign({ key }, data)); },
      onClose(fn) { cleanups.push(fn); },
      summary() {
        const keys = GRADED.filter((k) => st.results[k]);
        return { first: keys.filter((k) => st.results[k].correct).length, total: GRADED.length };
      },
      complete() {
        st.complete = true; st.done.add(g.id); save();
        post('complete', { results: st.results, prediction: st.answers.predict });
      },
      restart() { localStorage.removeItem(KEY); location.reload(); },
      _cleanup() { cleanups.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); }
    };
    try { g.open(ctx); } catch (e) { console.error(e); }
  }
  function closeGate(resume) {
    const ctx = st.ctx, g = st.gate;
    if (!ctx) return;
    ctx.closed = true;
    ctx._cleanup();
    voice.stop();
    const panels = [...gateEl.children];
    panels.forEach((p) => p.classList.remove('is-in'));
    gateEl.classList.remove('is-dim');
    setTimeout(() => panels.forEach((p) => p.remove()), 360);
    st.gate = null; st.ctx = null;
    save();
    if (resume) { setTime(g.t + 0.001); st.playing = true; }
  }

  /* ---------- persistence ---------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ reached: st.reached, time: st.time, done: [...st.done], answers: st.answers, results: st.results, complete: st.complete }));
    } catch (e) { /* private mode */ }
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }

  /* ---------- progress bar ---------- */
  const track = $('#barTrack'), tip = $('#barTip'), bar = $('#bar');
  const chs = L.chapters.map((c, i) => Object.assign({}, c, { end: i + 1 < L.chapters.length ? L.chapters[i + 1].t : L.duration }));
  chs.forEach((c) => {
    c.dur = c.end - c.t;
    const w = document.createElement('div');
    w.className = 'seg-wrap';
    w.style.cssText = `position:relative;flex:${c.dur} 1 0;height:100%`;
    w.innerHTML = '<div class="seg" style="width:100%"><div class="seg-reached"></div><div class="seg-played"></div></div>';
    L.gates.filter((g) => g.t >= c.t && g.t < c.end && !g.end).forEach((g) => {
      const m = document.createElement('span');
      m.className = 'gate-mark'; m.dataset.g = g.id;
      m.style.left = ((g.t - c.t) / c.dur * 100) + '%';
      w.appendChild(m);
    });
    track.appendChild(w);
    c.el = w; c.reachedEl = w.querySelector('.seg-reached'); c.playedEl = w.querySelector('.seg-played');
  });
  function timeFromX(clientX) {
    for (const c of chs) {
      const r = c.el.getBoundingClientRect();
      if (clientX <= r.right + 1.5) return c.t + clamp((clientX - r.left) / r.width, 0, 1) * c.dur;
    }
    return L.duration;
  }
  let scrub = null;
  bar.addEventListener('pointerdown', (e) => {
    if (!st.started) return;
    scrub = { was: st.playing };
    bar.setPointerCapture(e.pointerId);
    pause(); seek(timeFromX(e.clientX));
  });
  bar.addEventListener('pointermove', (e) => {
    const t = timeFromX(e.clientX), c = chs.find((c) => t < c.end) || chs[chs.length - 1];
    const r = bar.getBoundingClientRect();
    tip.style.left = (e.clientX - r.left) + 'px';
    tip.textContent = t > st.reached + 0.5 ? `${c.title} · ${I.notReached || ''}` : `${fmt(t)} · ${c.title}`;
    tip.classList.add('is-on');
    if (scrub) seek(t);
  });
  bar.addEventListener('pointerleave', () => tip.classList.remove('is-on'));
  const endScrub = () => { if (scrub) { if (scrub.was) play(); scrub = null; } };
  bar.addEventListener('pointerup', endScrub);
  bar.addEventListener('pointercancel', endScrub);
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { seek(st.time - 5); e.preventDefault(); }
    if (e.key === 'ArrowRight') { seek(st.time + 5); e.preventDefault(); }
  });

  /* ---------- rail: chapters, transcript, notes ---------- */
  const pc = $('#panel-chapters'), pt = $('#panel-transcript'), notesEl = $('#notes');
  pc.innerHTML = chs.map((c, i) => `<button class="chap" data-i="${i}"><span class="chap-n">${i + 1}</span><span><span class="chap-title">${c.title}</span><span class="chap-sub">${c.sub || ''}</span></span><span class="chap-time">${fmt(c.t)}</span></button>`).join('');
  const chapEls = [...pc.querySelectorAll('.chap')];
  chapEls.forEach((b, i) => b.addEventListener('click', () => { if (chs[i].t <= st.reached) { seek(chs[i].t); play(); } }));
  document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('is-on', x === tab));
    ['chapters', 'transcript', 'notes'].forEach((n) => ($('#panel-' + n).hidden = n !== tab.dataset.tab));
  }));
  let trCount = -1, noteCount = -1, lastUi = 0, curTr = null;
  function renderTranscript() {
    const visible = L.beats.filter((b) => b.t0 <= st.reached + 0.01);
    if (visible.length === trCount) return;
    trCount = visible.length;
    let html = '', ch = -1;
    visible.forEach((b) => {
      if (b.ch !== ch) { ch = b.ch; html += `<div class="tr-ch">${chs[ch].title}</div>`; }
      html += `<button class="tr-line" data-t="${b.t0}"><time>${fmt(b.t0)}</time>${b.text}</button>`;
    });
    if (visible.length < L.beats.length) html += `<p class="tr-more">${I.moreAppears || ''}</p>`;
    pt.innerHTML = html;
    pt.querySelectorAll('.tr-line').forEach((x) => x.addEventListener('click', () => { seek(+x.dataset.t); play(); }));
    curTr = null;
  }
  function renderNotes() {
    const got = L.notes.filter((n) => n.t <= st.reached);
    if (got.length === noteCount) return;
    const fresh = noteCount >= 0;
    notesEl.innerHTML = got.map((n, i) => `<li class="${fresh && i >= noteCount ? 'is-new' : ''}">${n.text}</li>`).join('');
    noteCount = got.length;
    $('#noteCount').textContent = got.length;
    $('#notesEmpty').hidden = got.length > 0;
  }
  function ui(now) {
    player.classList.toggle('is-playing', st.playing && !st.gate);
    bigplay.hidden = !st.started || st.playing || !!st.gate || st.complete || !!scrub;
    $('#time').textContent = `${fmt(st.time)} / ${fmt(L.duration)}`;
    chs.forEach((c) => {
      c.reachedEl.style.width = clamp((st.reached - c.t) / c.dur, 0, 1) * 100 + '%';
      c.playedEl.style.width = clamp((st.time - c.t) / c.dur, 0, 1) * 100 + '%';
    });
    if (now - lastUi < 200) return;
    lastUi = now;
    document.querySelectorAll('.gate-mark').forEach((m) => m.classList.toggle('is-done', st.done.has(m.dataset.g)));
    chapEls.forEach((b, i) => {
      const c = chs[i];
      b.disabled = c.t > st.reached;
      b.classList.toggle('is-open', c.t <= st.reached);
      b.classList.toggle('is-current', st.time >= c.t && st.time < c.end);
      b.classList.toggle('is-done', st.reached >= c.end - 0.01 && !(st.time >= c.t && st.time < c.end));
    });
    renderTranscript();
    renderNotes();
    const b = beatAt(st.time) || [...L.beats].reverse().find((x) => x.t0 <= st.time);
    const el = b && pt.querySelector(`.tr-line[data-t="${b.t0}"]`);
    if (el !== curTr) {
      if (curTr) curTr.classList.remove('is-current');
      if (el) { el.classList.add('is-current'); if (!pt.hidden) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      curTr = el;
    }
  }

  /* ---------- controls ---------- */
  $('#btnPlay').addEventListener('click', toggle);
  bigplay.addEventListener('click', play);
  $('#btnBack').addEventListener('click', () => seek(st.time - 10));
  const rates = [1, 1.15, 0.85];
  $('#btnRate').addEventListener('click', (e) => {
    st.rate = rates[(rates.indexOf(st.rate) + 1) % rates.length];
    e.currentTarget.textContent = st.rate + '\u00d7';
    if (voice.a) voice.a.playbackRate = st.rate;
  });
  $('#btnCC').addEventListener('click', (e) => {
    st.cc = !st.cc;
    e.currentTarget.classList.toggle('is-on', st.cc);
    e.currentTarget.setAttribute('aria-pressed', st.cc);
    cap.classList.toggle('is-hidden', !st.cc);
  });
  $('#btnFull').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen(); else player.requestFullscreen && player.requestFullscreen();
  });
  stage.addEventListener('click', (e) => {
    if (!st.started || st.gate || e.target.closest('.start, .bigplay, .gpanel')) return;
    toggle();
  });
  document.addEventListener('keydown', (e) => {
    if (!st.started || e.target.closest('button, input, textarea')) return;
    if (e.key === ' ' || e.key === 'k') { toggle(); e.preventDefault(); }
    else if (e.key === 'c') $('#btnCC').click();
    else if (e.key === 'ArrowLeft') seek(st.time - 5);
    else if (e.key === 'ArrowRight') seek(st.time + 5);
  });

  /* ---------- start / resume ---------- */
  const mins = Math.round(L.duration / 60);
  $('#meta').textContent = `${I.about || 'About'} ${mins + 2} ${I.minWord || 'min'}`;
  $('#startFacts').innerHTML = `<li>${mins + 2} ${I.minWord || 'min'}</li><li>${L.chapters.length} ${I.parts || 'parts'}</li><li>${GRADED.length} ${I.thingsToTry || 'things to try'}</li>`;
  const saved = load();
  if (saved && saved.reached > 3 && !saved.complete) {
    $('#btnStart').textContent = `${I.resumeAt || 'Resume at'} ${fmt(saved.time)}`;
    $('#btnRestart').hidden = false;
  }
  $('#btnRestart').addEventListener('click', () => { localStorage.removeItem(KEY); location.reload(); });
  $('#btnStart').addEventListener('click', () => {
    st.started = true;
    startEl.hidden = true;
    if (saved && saved.reached > 3 && !saved.complete) {
      st.reached = saved.reached;
      (saved.done || []).forEach((d) => st.done.add(d));
      Object.assign(st.answers, saved.answers || {});
      Object.assign(st.results, saved.results || {});
      setTime(clamp(saved.time, 0, saved.reached));
    }
    preload(st.time);
    post('start', { resumed: st.time > 0 });
    play();
  });

  // debug hook for automated checks: ?unlock makes the whole lesson reachable
  const q = new URLSearchParams(location.search);
  if (q.has('unlock')) st.reached = L.duration;
  window.__lesson = { st, seek, play, pause, L, voice, I, N };

  document.fonts.ready.then(() => { setTime(0); requestAnimationFrame(frame); });
})();
