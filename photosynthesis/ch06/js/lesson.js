/* 11.6 Electron Transport & Chemiosmosis — lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-6',
    title: '11.6 Electron Transport & Chemiosmosis',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 6 of 10',
    intro: 'Follow an electron up and down the Z-scheme, split water to refill PS II, compare cyclic and non-cyclic pathways, and pump protons across the thylakoid membrane to spin out ATP.',
    teacher: 'Ms. Asha',
    nextTitle: '11.7 The Calvin Cycle (Using ATP & NADPH)',
    nextHref: '../ch07/index.html',
    nextLessonId: '183a140b-c383-4c62-9991-0ad5e2119fa4',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. The missing-electron mystery ======================= */
  chapter('The missing-electron mystery', 'How does PS II refill itself?');
  hold(0.4);
  say('a1', (t) => {
    const p680 = A.circle(460, 460, 88, 88, C.pink, 5);
    const lbl = A.text(460, 472, 'P680 (PS II)', { size: 36, color: C.chalk, anchor: 'middle' });
    const up = A.arrow(515, 385, 675, 220, -0.08, C.yellow, 5);
    const elbl = A.text(705, 215, 'e\u207B flies to acceptor', { size: 34, color: C.yellow });
    draw([p680, lbl], t + W('a1', 'eighty') - 0.2, 0.45, 0.2);
    draw([up, elbl], t + W('a1', 'shot'), 0.45, 0.2);
    keep.a = [p680, lbl, up, elbl];
  });
  say('a2', (t) => {
    const hole = A.dashedCircle(460, 520, 26, C.yellow);
    const htxt = A.text(620, 532, '\u2190 empty electron hole (+)', { size: 36, color: C.pink });
    draw([hole, htxt], t + W('a2', 'empty'), 0.45, 0.2);
    keep.a.push(hole, htxt);
  });
  say('a3', (t) => {
    const q = A.text(800, 675, 'Fires thousands of times a second \u2014 what refills PS II?', {
      size: 42, color: C.yellow, anchor: 'middle'
    });
    draw(q, t + W('a3', 'refills'));
    keep.a.push(q);
  });
  say('a4', null, 0.2);

  B.pollGate({
    id: 'refill_poll',
    prompt: 'Once P680 shoots an electron away, how does the leaf refill PS II with fresh electrons?',
    options: [
      { key: 'water', label: 'It splits water molecules right next to PS II and takes their electrons', reply: 'p_water' },
      { key: 'ps1', label: 'PS I sends the same electron straight back to PS II', reply: 'p_ps1' },
      { key: 'soil', label: 'Roots send a stream of free electrons up from wet soil', reply: 'p_soil' },
      { key: 'co2', label: 'It pulls spare electrons out of carbon dioxide gas', reply: 'p_co2' }
    ]
  });

  /* ======================= 2. The Z-Scheme & Water Splitting ======================= */
  chapter('The Z-scheme and splitting water', 'Uphill, downhill, uphill, downhill');
  say('z1', (t) => {
    erase(keep.a, t);
    scene(R.board, R.zSc, t + 0.1, 0.9);
    tl.set(S.z, { cyclic: 0, eAlpha: 1, ePos: 0 }, t);
    show(R.up1, t + W('z1', 'uphill') - 0.15, 0.55);
    tl.to(S.z, { ePos: 1, duration: 1.1, ease: 'power2.out' }, t + W('z1', 'uphill'));
  });
  say('z2', (t) => {
    show(R.etsG, t + W('z2', 'downhill') - 0.15, 0.55);
    tl.to(S.z, { ePos: 2.85, duration: 1.8, ease: 'power1.inOut' }, t + W('z2', 'downhill'));
  });
  say('z3', (t) => {
    show(R.ps1Node, t + 0.15, 0.5);
    tl.to(S.z, { ePos: 3, duration: 0.4 }, t + 0.2);
    show(R.up2, t + W('z3', 'uphill') - 0.15, 0.55);
    tl.to(S.z, { ePos: 4, duration: 1.1, ease: 'power2.out' }, t + W('z3', 'uphill'));
  });
  say('z4', (t) => {
    show(R.nadpG, t + W('z4', 'downhill') - 0.1, 0.55);
    tl.to(S.z, { ePos: 5, duration: 1.3, ease: 'power1.inOut' }, t + W('z4', 'downhill'));
  });
  say('z5', (t) => {
    const zTitle = A.text(720, 130, 'The Z-Scheme (Non-cyclic photophosphorylation)', {
      size: 40, color: C.yellow, anchor: 'middle'
    });
    draw(zTitle, t + W('z5', 'letter') - 0.2);
    keep.z = [zTitle];
  });
  say('z6', (t) => {
    show(R.waterBox, t + W('z6', 'water') - 0.2, 0.6);
    const wNote = A.text(760, 680, '\u2190 continuous e\u207B supply + O\u2082 we breathe', { size: 32, color: C.blue });
    draw(wNote, t + W('z6', 'oxygen') - 0.2);
    keep.z.push(wNote);
  });
  note('In the Z-scheme (non-cyclic photophosphorylation), electrons flow from H\u2082O \u2192 PS II \u2192 ETS \u2192 PS I \u2192 NADP\u207A, producing ATP, NADPH, and O\u2082.');

  /* ======================= 3. Non-cyclic vs Cyclic ======================= */
  chapter('Non-cyclic vs cyclic flow', 'Grana lamellae vs stroma lamellae');
  say('cy1', (t) => {
    const def = A.text(1310, 560, 'Grana lamellae:', { size: 32, color: C.green, anchor: 'middle' });
    const def2 = A.text(1310, 602, 'PS II + PS I \u2192 ATP + NADPH', { size: 28, color: C.chalk, anchor: 'middle' });
    draw([def, def2], t + W('cy1', 'non') - 0.2, 0.4, 0.2);
    keep.z.push(def, def2);
  });
  say('cy2', (t) => {
    erase(keep.z, t);
    tl.to(S.z, { cyclic: 1, eAlpha: 0, duration: 0.9 }, t + W('cy2', 'lack') - 0.2);
    const miss = A.lines(1290, 520, [
      'Stroma lamellae lack:',
      '\u2717 PS II',
      '\u2717 NADP reductase'
    ], { size: 30, lh: 44, color: C.pink, anchor: 'middle' });
    draw(miss, t + W('cy2', 'lack'), 0.35, 0.22);
    keep.cy = [miss];
  });
  say('cy3', (t) => {
    const wv = A.text(1290, 675, 'Also runs when light > 680 nm', { size: 28, color: C.yellow, anchor: 'middle' });
    draw(wv, t + W('cy3', 'beyond') - 0.1);
    keep.cy.push(wv);
  });
  say('cy4', (t) => {
    const only = A.box(610, 418, 205, 72, C.yellow, 4);
    draw(only, t + W('cy4', 'makes'));
    keep.cy.push(only);
  });
  note('Cyclic photophosphorylation occurs in stroma lamellae (which lack PS II and NADP reductase) and at wavelengths > 680 nm, producing only ATP.');
  say('cy5', null, 0.25);

  B.sortGate({
    id: 'cyc_sort',
    kicker: 'Compare the two pathways',
    prompt: 'Does this belong to Non-cyclic or Cyclic photophosphorylation?',
    bins: [
      { key: 'non', label: 'Non-cyclic (Z-scheme)' },
      { key: 'cyc', label: 'Cyclic photophosphorylation' }
    ],
    items: [
      { label: 'Both PS II and PS I work in series', bin: 'non', fb: 's_non_ps' },
      { label: 'Occurs in stroma lamellae (lacks PS II & NADP reductase)', bin: 'cyc', fb: 's_cyc_str' },
      { label: 'Synthesises both ATP and NADPH', bin: 'non', fb: 's_non_both' },
      { label: 'Synthesises ATP only (no NADPH)', bin: 'cyc', fb: 's_cyc_atp' },
      { label: 'Operates when only light beyond 680 nm is available', bin: 'cyc', fb: 's_cyc_680' },
      { label: 'Splits water and releases O\u2082', bin: 'non', fb: 's_non_ps' }
    ],
    ok: 's_ok'
  });

  /* ======================= 4. Chemiosmotic Hypothesis ======================= */
  chapter('Chemiosmosis: how protons build ATP', 'Three causes of the gradient + CF\u2080\u2013CF\u2081');
  say('ch1', (t) => {
    erase(keep.cy, t);
    scene(R.zSc, R.chem, t + 0.1, 0.95);
    tl.set(S.chem, { level: 0, spin: 0, efflux: 0 }, t);
  });
  say('ch2', (t) => {
    const h = A.text(380, 125, 'Chemiosmotic Hypothesis: 3 reasons H\u207A fills the lumen', {
      size: 34, color: C.yellow
    });
    draw(h, t + W('ch2', 'lumen') - 0.2);
    keep.ch = [h];
  });
  say('ch3', (t) => {
    show(R.r1G, t + W('ch3', 'splits') - 0.1, 0.5);
    tl.to(S.chem, { level: 1, duration: 0.9 }, t + W('ch3', 'lumen') - 0.3);
  });
  say('ch4', (t) => {
    show(R.r2G, t + W('ch4', 'carrier') - 0.1, 0.5);
    tl.to(S.chem, { level: 2, duration: 0.9 }, t + W('ch4', 'lumen') - 0.3);
  });
  say('ch5', (t) => {
    show(R.r3G, t + W('ch5', 'reductase') - 0.1, 0.5);
    tl.to(S.chem, { level: 3, duration: 0.9 }, t + W('ch5', 'stroma', 2) - 0.2);
  });
  say('ch6', (t) => {
    const box = A.box(238, 524, 304, 64, C.yellow, 4);
    draw(box, t + W('ch6', 'drop') - 0.1);
    keep.ch.push(box);
  });
  say('ch7', (t) => {
    tl.to(S.chem, { efflux: 1, spin: 180, duration: 1.4, ease: 'power1.inOut' }, t + W('ch7', 'channel'));
  });
  note('Chemiosmosis requires a membrane, a proton pump, a proton gradient (high H\u207A and low pH in the thylakoid lumen), and CF\u2080\u2013CF\u2081 ATP synthase.');
  say('ch8', (t) => {
    erase(keep.ch, t);
    tl.to(S.chem, { level: 0, efflux: 0, spin: 0, duration: 0.5 }, t + 0.1);
  }, 0.2);

  B.gate({
    id: 'chem_lab',
    label: 'Build the proton gradient & make ATP',
    open(ctx) {
      S.chem.level = 0;
      S.chem.efflux = 0;
      S.chem.spin = 0;
      const chip = ctx.panel(
        `<span class="chip-step">Chemiosmosis lab</span>
         <button class="pill-btn is-on" id="btnPump">Shine light: Pump H\u207A (0/3)</button>
         <button class="pill-btn" id="btnOpen" disabled style="opacity:.45">Open CF\u2080\u2013CF\u2081</button>`,
        'chip wide'
      );
      const btnPump = chip.querySelector('#btnPump');
      const btnOpen = chip.querySelector('#btnOpen');
      let pumps = 0, opened = false, busy = false;

      const doPump = () => {
        if (busy || pumps >= 3 || opened || ctx.closed) return;
        pumps++;
        gsap.to(S.chem, { level: pumps, duration: 0.55, ease: 'power1.out' });
        btnPump.textContent = `Shine light: Pump H\u207A (${pumps}/3)`;
        if (pumps === 1) ctx.say('g_pump1');
        else if (pumps === 2) ctx.say('g_pump2');
        else {
          btnPump.classList.remove('is-on');
          btnPump.disabled = true;
          btnOpen.disabled = false;
          btnOpen.style.opacity = '1';
          btnOpen.classList.add('is-on');
          ctx.say('g_ready');
        }
      };

      const doOpen = async () => {
        if (busy || pumps < 3 || opened || ctx.closed) return;
        opened = true;
        busy = true;
        btnOpen.disabled = true;
        btnOpen.textContent = 'ATP synthesised';
        gsap.to(S.chem, { efflux: 1, spin: 360, level: 0.6, duration: 1.5, ease: 'power2.out' });
        ctx.record('chem_lab', { correct: true, attempts: 1 });
        await ctx.say('g_atp');
        if (!ctx.closed) ctx.continueBtn(chip);
      };

      btnPump.addEventListener('click', doPump);
      btnOpen.addEventListener('click', doOpen);
      const off1 = Kit.tap(R.mPs2, doPump);
      const off2 = Kit.tap(R.atpSynth, doOpen);
      ctx.onClose(() => { off1(); off2(); });
    }
  });

  /* ======================= 5. Check yourself ======================= */
  chapter('Check yourself', 'Three NCERT questions');
  say('c0', (t) => {
    hide([R.r1G, R.r2G, R.r3G], t);
    scene(R.chem, R.board, t + 0.1, 0.8);
  }, 0.25);

  B.mcqGate({
    id: 'q1',
    kicker: 'Question 1 of 3',
    next: 'Next question',
    prompt: 'Why do stroma lamellae membranes carry out only cyclic photophosphorylation?',
    options: [
      { label: 'They contain both PS II and PS I in equal numbers', fb: 'q1_both' },
      { label: 'They lack both PS II and the NADP reductase enzyme', correct: true },
      { label: 'They lack CF\u2080\u2013CF\u2081 ATP synthase complexes', fb: 'q1_other' },
      { label: 'No sunlight ever reaches the stroma lamellae', fb: 'q1_other' }
    ],
    ok: 'q1_ok'
  });

  B.mcqGate({
    id: 'q2',
    kicker: 'Question 2 of 3',
    next: 'Last question',
    prompt: 'When a chloroplast is illuminated, where does proton (H\u207A) concentration become highest and pH lowest?',
    options: [
      { label: 'Out in the chloroplast stroma', fb: 'q2_str' },
      { label: 'In the space between outer and inner chloroplast membranes', fb: 'q2_out' },
      { label: 'Inside the thylakoid lumen', correct: true },
      { label: 'Outside in the cell cytoplasm', fb: 'q2_out' }
    ],
    ok: 'q2_ok'
  });

  B.mcqGate({
    id: 'q3',
    kicker: 'Question 3 of 3',
    next: 'Finish',
    prompt: 'What are the functions of the CF\u2080 and CF\u2081 parts of chloroplast ATP synthase?',
    options: [
      { label: 'CF\u2080 protrudes into the stroma to make ATP; CF\u2081 forms the membrane channel', fb: 'q3_swap' },
      { label: 'CF\u2080 splits water in the lumen; CF\u2081 pumps protons into the lumen', fb: 'q3_other' },
      { label: 'CF\u2080 forms a transmembrane H\u207A channel; CF\u2081 protrudes into the stroma to synthesise ATP', correct: true },
      { label: 'CF\u2080 absorbs 700 nm light; CF\u2081 reduces NADP\u207A to NADPH', fb: 'q3_other' }
    ],
    ok: 'q3_ok'
  });

  /* ======================= 6. Wrap up ======================= */
  chapter('What we learned', 'Taking ATP and NADPH to the stroma');
  say('w1', (t) => {
    const h = A.text(130, 175, '11.6 Summary: Electron Transport & Chemiosmosis', { size: 46, color: C.yellow });
    const u = A.line(130, 198, 1080, 196, C.yellow, 3);
    const lines = A.lines(150, 275, [
      '\u2022 Water splitting (2H\u2082O \u2192 4H\u207A + O\u2082 + 4e\u207B) refills PS II.',
      '\u2022 Z-scheme (non-cyclic): PS II \u2192 ETS \u2192 PS I \u2192 NADPH + ATP.',
      '\u2022 Cyclic flow (stroma lamellae, >680 nm): PS I loop \u2192 ATP only.'
    ], { size: 35, lh: 62 });
    draw([h, u], t + 0.2, 0.45, 0.25);
    draw(lines[0], t + W('w1', 'water') - 0.1);
    draw(lines[1], t + W('w1', 'scheme') - 0.2);
    draw(lines[2], t + W('w1', 'cyclic') - 0.1);
  });
  say('w2', (t) => {
    const l4 = A.text(150, 475, '\u2022 Lumen H\u207A gradient (low pH) flows out via CF\u2080\u2013CF\u2081 \u2192 ATP.', { size: 35, color: C.blue });
    const nx = A.text(150, 560, 'Next: how the Calvin cycle spends ATP & NADPH to build sugar', { size: 37, color: C.green });
    draw(l4, t + W('w2', 'lumen') - 0.2);
    draw(nx, t + W('w2', 'calvin') - 0.3);
  }, 0.6);
  note('Proton diffusion out of the lumen through CF\u2080 causes a conformational change in stroma-facing CF\u2081, synthesising ATP.');

  B.endGate({
    title: 'You mastered the Z-scheme and chemiosmosis',
    mission: 'Cover your notes and list the 3 reasons H\u207A piles up inside the thylakoid lumen during illumination.'
  });

  B.finish();
})();
