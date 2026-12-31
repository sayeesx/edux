/* 11.1 What Do We Know? — the lesson timeline. */
(function () {
  const Sc = window.Scenes, S = Sc.S, R = Sc.refs, A = Kit.A, C = Kit.C;
  const B = Kit.lesson({
    id: 'photo-11-1',
    title: '11.1 What Do We Know?',
    crumb: 'Biology · Class 11 · Photosynthesis in Higher Plants',
    kicker: 'Photosynthesis · Lesson 1 of 10',
    intro: 'Where does a plant get its food? Ms. Asha traces your lunch back to a leaf, then you run two classic experiments to prove what a plant needs.',
    teacher: 'Ms. Asha',
    nextTitle: '11.2 Early Experiments',
    nextHref: '../ch02/index.html',
    nextLessonId: '93395911-8cc2-4e64-882e-870784a56cb5',
  });
  const { tl, say, hold, chapter, note, W, draw, erase, scene, show, hide, keep } = B;

  /* ======================= 1. Where your lunch began ======================= */
  chapter('Where your lunch began', 'Every food chain starts in a leaf');
  hold(0.4);
  say('a1', (t) => {
    const title = A.text(110, 230, 'My lunch', { size: 44, color: C.yellow });
    const plate = A.circle(260, 430, 160, 70), rim = A.circle(260, 430, 125, 52, C.chalk, 2);
    const rice = A.text(170, 425, 'rice', { size: 30 }), dal = A.text(270, 410, 'dal', { size: 30 }), curd = A.text(250, 470, 'curd', { size: 30 });
    draw(title, t + 0.1);
    draw([plate, rim], t + 0.5, 0.6, 0.2);
    draw(rice, t + W('a1', 'rice')); draw(dal, t + W('a1', 'dal')); draw(curd, t + W('a1', 'curd'));
    keep.a = [title, plate, rim, rice, dal, curd];
  });
  say('a2', (t) => {
    const r1 = A.arrow(420, 395, 640, 250, -0.1);
    const paddy = [A.path('M720 300Q712 250 690 196', C.green), A.path('M726 300Q730 240 760 200', C.green), A.path('M722 300Q722 230 724 170', C.green),
      A.path('M724 172Q750 160 768 186', C.yellow), A.path('M760 200Q780 196 792 218', C.yellow)];
    const pl = A.text(790, 260, 'paddy plant', { size: 30 });
    const r2 = A.arrow(420, 430, 640, 430, 0);
    const pulse = [A.path('M720 500Q716 450 724 380', C.green), A.path('M722 450Q750 440 770 420', C.green), A.path('M721 420Q694 410 680 392', C.green),
      A.circle(778, 432, 22, 9, C.yellow), A.circle(674, 402, 20, 8, C.yellow)];
    const ql = A.text(810, 450, 'pulse plant', { size: 30 });
    draw(r1, t + W('a2', 'rice')); draw(paddy, t + W('a2', 'paddy') - 0.2, 0.35, 0.15); draw(pl, t + W('a2', 'paddy') + 0.4);
    draw(r2, t + W('a2', 'dal')); draw(pulse, t + W('a2', 'pulse') - 0.2, 0.35, 0.15); draw(ql, t + W('a2', 'pulse') + 0.4);
    keep.a2 = [r1, paddy, pl, r2, pulse, ql];
  });
  say('a3', (t) => {
    const r3 = A.arrow(410, 470, 640, 630, 0.1);
    const milk = A.text(660, 645, 'milk', { size: 32 }), m1 = A.arrow(745, 634, 830, 634, 0);
    const cow = A.text(845, 645, 'cow', { size: 32 }), m2 = A.arrow(925, 634, 1010, 634, 0);
    const grass = [A.path('M1040 660Q1036 630 1028 600', C.green), A.path('M1052 660Q1056 624 1068 596', C.green), A.path('M1064 660Q1074 636 1092 618', C.green)];
    const gl = A.text(1100, 650, 'grass', { size: 32 });
    draw(r3, t + W('a3', 'curd')); draw(milk, t + W('a3', 'milk')); draw([m1, cow], t + W('a3', 'cow') - 0.3, 0.4, 0.3);
    draw([m2, grass, gl], t + W('a3', 'grass') - 0.3, 0.35, 0.12);
    keep.a3 = [r3, milk, m1, cow, m2, grass, gl];
  });
  say('a4', (t) => {
    const leaf = A.path('M1260 430C1300 330 1420 320 1500 400C1440 500 1320 520 1260 430Z', C.green, 5), rib = A.path('M1260 430Q1380 410 1500 400', C.green, 3);
    const g1 = A.arrow(940, 230, 1250, 380, -0.08, C.green), g2 = A.arrow(960, 440, 1240, 432, 0, C.green), g3 = A.arrow(1180, 620, 1280, 500, 0.1, C.green);
    const gl = A.text(1290, 580, 'a green plant', { size: 38, color: C.green });
    draw([g1, g2, g3], t + 0.3, 0.45, 0.25);
    draw([leaf, rib], t + W('a4', 'green') - 0.2, 0.6, 0.3);
    draw(gl, t + W('a4', 'plant'));
    keep.a4 = [leaf, rib, g1, g2, g3, gl];
  });
  say('a5', (t) => {
    erase([keep.a, keep.a2, keep.a3, keep.a4], t);
    const q = A.text(800, 400, 'Where does the plant', { size: 66, anchor: 'middle', color: C.yellow });
    const q2 = A.text(800, 480, 'get its food?', { size: 66, anchor: 'middle', color: C.yellow });
    draw([q, q2], t + W('a5', 'where'), 0.5, 0.7);
    keep.q = [q, q2];
  });
  say('a6', null, 0.2);
  B.pollGate({
    id: 'predict', prompt: 'Where does a plant get its food?',
    options: [
      { key: 'soil', label: 'It soaks it up from the soil', reply: 'p_soil' },
      { key: 'water', label: 'It drinks it in with water', reply: 'p_water' },
      { key: 'light', label: 'It makes its own food, using light', reply: 'p_light' },
      { key: 'none', label: 'Plants don\u2019t need food', reply: 'p_none' }],
  });

  /* ======================= 2. Self-feeders ======================= */
  chapter('Self-feeders and the rest of us', 'Autotrophs and heterotrophs');
  say('b1', (t) => {
    erase(keep.q, t);
    const h = A.text(140, 230, 'autotroph', { size: 64, color: C.green });
    const s1 = A.text(150, 310, 'auto = self', { size: 36 }), s2 = A.text(150, 365, 'troph = food', { size: 36 });
    const s3 = A.text(150, 440, '\u2192 self-feeders', { size: 40, color: C.green });
    draw(h, t + W('b1', 'autotrophs')); draw(s1, t + W('b1', 'auto')); draw(s2, t + W('b1', 'troph')); draw(s3, t + W('b1', 'self', 2));
    keep.b = [h, s1, s2, s3];
  });
  say('b2', (t) => {
    const h = A.text(880, 230, 'heterotroph', { size: 64, color: C.pink });
    const s1 = A.text(890, 310, 'hetero = other', { size: 36 }), s2 = A.text(890, 385, '\u2192 we eat others', { size: 40, color: C.pink });
    const ex = A.text(890, 450, 'you, me, the cow', { size: 32 });
    draw(h, t + W('b2', 'heterotrophs')); draw(s1, t + W('b2', 'hetero')); draw(s2, t + W('b2', 'eat')); draw(ex, t + W('b2', 'you') - 0.2);
    keep.b.push(h, s1, s2, ex);
  });
  say('b3', (t) => {
    const o = A.text(150, 560, '+ oxygen for everyone', { size: 40, color: C.blue });
    const bub = [A.circle(560, 520, 10, 10, C.blue, 3), A.circle(590, 490, 14, 14, C.blue, 3), A.circle(574, 452, 8, 8, C.blue, 3)];
    draw(o, t + W('b3', 'oxygen')); draw(bub, t + W('b3', 'oxygen') + 0.4, 0.3, 0.2);
    keep.b.push(o, bub);
  });
  note('Plants are autotrophs: they make their own food. Animals, fungi and we are heterotrophs.');
  say('b4', null, 0.2);
  B.sortGate({
    id: 'sort', kicker: 'Sort them', prompt: 'Does it make its own food?',
    bins: [{ key: 'auto', label: 'Autotroph' }, { key: 'het', label: 'Heterotroph' }],
    items: [
      { label: 'Mango tree', bin: 'auto', fb: 's_auto' },
      { label: 'Goat', bin: 'het', fb: 's_het' },
      { label: 'Mushroom', bin: 'het', fb: 's_mush' },
      { label: 'Grass', bin: 'auto', fb: 's_auto' },
      { label: 'You', bin: 'het', fb: 's_het' },
      { label: 'Green algae', bin: 'auto', fb: 's_algae' }],
    ok: 's_ok',
  });

  /* ======================= 3. The variegated leaf ======================= */
  chapter('Experiment 1: the variegated leaf', 'Is chlorophyll needed?');
  say('v1', (t) => {
    erase(keep.b, t);
    const tx = A.text(800, 440, 'Let\u2019s test it.', { size: 72, anchor: 'middle', color: C.yellow });
    draw(tx, t + W('v1', 'test'));
    erase(tx, t + 3.2);
  }, 0.2);
  say('v2', (t) => {
    scene(R.board, R.lab, t, 1);
    tl.fromTo(S.leaf, { boiled: 0, iodine: 0 }, { boiled: 0, iodine: 0, duration: 0.01 }, t);
    const wl = A.text(430, 170, 'white: no chlorophyll', { size: 32 }), wa = A.arrow(560, 186, 612, 268, 0.1);
    const gl = A.text(1000, 660, 'green: chlorophyll', { size: 32, color: C.green }), ga = A.arrow(1040, 630, 940, 430, 0.12, C.green);
    draw([gl, ga], t + W('v2', 'green'));
    draw([wl, wa], t + W('v2', 'white'));
    keep.v2 = [wl, wa, gl, ga];
  });
  say('v3', (t) => {
    erase(keep.v2, t);
    const s1 = A.text(100, 110, '1. sunlight, a few hours', { size: 30 });
    const s2 = A.text(100, 156, '2. boil in alcohol \u2192 green washes out', { size: 30 });
    draw(s1, t + W('v3', 'sunlight')); draw(s2, t + W('v3', 'boil'));
    tl.to(S.leaf, { boiled: 1, duration: 2.2, ease: 'power1.inOut' }, t + W('v3', 'boil') + 0.3);
    keep.steps = [s1, s2];
  });
  say('v4', (t) => {
    const s3 = A.text(100, 202, '3. add iodine', { size: 30 });
    const s4 = A.text(100, 260, 'iodine + starch \u2192 blue-black', { size: 34, color: C.yellow });
    draw(s3, t + W('v4', 'iodine')); show(R.dropper, t + W('v4', 'iodine'));
    draw(s4, t + W('v4', 'starch'));
    keep.steps.push(s3, s4);
  });
  say('v5', null, 0.2);
  B.pollGate({
    id: 'leafguess', kicker: 'Predict', prompt: 'Where will the leaf turn blue-black?', next: 'Add the iodine',
    options: [
      { key: 'green', label: 'Only where it was green', reply: 'v_see' },
      { key: 'white', label: 'Only where it was white', reply: 'v_see' },
      { key: 'all', label: 'All over the leaf', reply: 'v_see' },
      { key: 'none', label: 'Nowhere', reply: 'v_see' }],
  });
  say('v6', (t) => {
    tl.fromTo(R.drop, { opacity: 1, attr: { cy: 300 } }, { opacity: 0, attr: { cy: 380 }, duration: 0.5, ease: 'power2.in' }, t + 0.1);
    tl.to(S.leaf, { iodine: 1, duration: 1.6, ease: 'power1.inOut' }, t + 0.5);
    hide(R.dropper, t + 1.2);
    const bl = A.text(980, 650, 'blue-black = starch', { size: 32, color: C.blue }), ba = A.arrow(1020, 622, 930, 430, 0.12, C.blue);
    const yl = A.text(420, 640, 'yellow-brown = no starch', { size: 32, color: C.yellow }), ya = A.arrow(520, 610, 600, 515, -0.1, C.yellow);
    draw([bl, ba], t + W('v6', 'blue'));
    draw([yl, ya], t + W('v6', 'yellow'));
    keep.v6 = [bl, ba, yl, ya];
  });
  say('v7', (t) => {
    erase(keep.steps, t);
    const c = A.text(100, 150, 'Chlorophyll is needed.', { size: 52, color: C.yellow }), u = A.line(100, 172, 600, 170, C.yellow);
    draw([c, u], t + W('v7', 'chlorophyll', 2) - 0.2, 0.5, 0.5);
    keep.v7 = [c, u];
  });
  note('Chlorophyll is needed: only the green parts of a variegated leaf make starch.');

  /* ======================= 4. The half-leaf test ======================= */
  chapter('Experiment 2: the half-leaf test', 'Is carbon dioxide needed?');
  say('k1', (t) => {
    erase([keep.v6, keep.v7], t);
    scene(R.lab, R.tube, t + 0.2, 1);
    tl.fromTo(S.tube, { result: 0 }, { result: 0, duration: 0.01 }, t);
    tl.fromTo(S.strip, { lift: 0 }, { lift: 0, duration: 0.01 }, t);
  });
  say('k2', (t) => {
    const l1 = A.text(380, 640, 'still on the plant', { size: 30 }), a1 = A.arrow(430, 612, 400, 470, 0.15);
    const l2 = A.text(900, 240, 'test tube', { size: 30 }), a2 = A.arrow(960, 250, 980, 280, 0);
    const l3 = A.text(1220, 230, 'cotton soaked in KOH', { size: 30 }), a3 = A.arrow(1330, 246, 1330, 350, 0.1);
    draw([l1, a1], t + W('k2', 'attached')); draw([l2, a2], t + W('k2', 'tube')); draw([l3, a3], t + W('k2', 'potassium'));
    keep.k2 = [l1, a1, l2, a2, l3, a3];
  });
  say('k3', (t) => {
    erase(keep.k2, t);
    const ab = A.text(1210, 640, 'absorbs CO\u2082', { size: 34, color: C.yellow }), aa = A.arrow(1290, 612, 1320, 520, 0.1, C.yellow);
    const no = A.text(900, 640, 'no CO\u2082 here', { size: 34, color: C.pink });
    const yes = A.text(450, 260, 'plenty of CO\u2082 here', { size: 34, color: C.green });
    draw([ab, aa], t + W('k3', 'soaks')); draw(no, t + W('k3', 'inside')); draw(yes, t + W('k3', 'outside'));
    keep.k3 = [ab, aa, no, yes];
  });
  say('k4', (t) => {
    const l1 = A.text(980, 96, 'same light', { size: 30 }), t1 = A.tick(1150, 86, 14);
    const l2 = A.text(980, 142, 'same chlorophyll', { size: 30 }), t2 = A.tick(1235, 132, 14);
    const l3 = A.text(980, 190, 'only CO\u2082 is different', { size: 32, color: C.yellow });
    draw([l1, t1], t + W('k4', 'light'), 0.4, 0.3); draw([l2, t2], t + W('k4', 'chlorophyll'), 0.4, 0.3); draw(l3, t + W('k4', 'one'));
    keep.k4 = [l1, t1, l2, t2, l3];
  });
  say('k5', null, 0.2);
  B.gate({
    id: 'halfleaf', label: 'Tap the starch',
    open(ctx) {
      const chip = ctx.panel('<span class="chip-step">Your turn</span><span>Tap the half that will turn blue-black</span>', 'chip');
      let tries = 0, busy = false;
      const pick = async (outside) => {
        if (busy) return;
        tries++;
        if (!outside) { ctx.say('k_wrong'); return; }
        busy = true;
        ctx.record('halfleaf', { correct: tries === 1, attempts: tries });
        gsap.to(S.tube, { result: 1, duration: 1.2 });
        await ctx.say('k_ok');
        if (!ctx.closed) ctx.continueBtn(chip);
      };
      const off1 = Kit.tap(R.hitOut, () => pick(true)), off2 = Kit.tap(R.hitIn, () => pick(false));
      ctx.onClose(() => { off1(); off2(); });
    }
  });
  say('k6', (t) => {
    erase([keep.k3, keep.k4], t);
    tl.to(S.tube, { result: 1, duration: 0.8 }, t);
    const s1 = A.text(460, 640, 'starch', { size: 34, color: C.blue }), a1 = A.arrow(500, 612, 560, 480, 0.1, C.blue);
    const s2 = A.text(930, 640, 'no starch', { size: 34, color: C.yellow }), a2 = A.arrow(990, 612, 990, 500, 0, C.yellow);
    const c = A.text(800, 140, 'Carbon dioxide is needed.', { size: 50, color: C.yellow, anchor: 'middle' });
    draw([s1, a1], t + 0.3); draw([s2, a2], t + 0.9);
    draw(c, t + W('k6', 'carbon'));
    keep.k6 = [s1, a1, s2, a2, c];
  });
  note('Carbon dioxide is needed: half a leaf sealed in with KOH makes no starch.');
  say('k7', (t) => {
    erase(keep.k6.slice(0, 4), t);
    show(R.strip, t + 0.2);
    tl.to(S.strip, { lift: 1, duration: 1 }, t + W('k7', 'covered'));
    const l = A.text(1060, 590, 'black paper \u2192 no starch under it', { size: 28 });
    draw(l, t + W('k7', 'black'));
    const c2 = A.text(800, 200, 'Light is needed too.', { size: 44, color: C.yellow, anchor: 'middle' });
    draw(c2, t + W('k7', 'light', 2));
    keep.k7 = [l, c2, keep.k6[4]];
  });
  note('Light is needed: the part of a leaf covered with black paper makes no starch.');

  /* ======================= 5. Putting it together ======================= */
  chapter('Putting it together', 'The equation');
  say('e1', (t) => {
    erase(keep.k7, t);
    hide(R.strip, t);
    scene(R.tube, R.board, t + 0.1, 1);
    const h = A.text(120, 170, 'What we proved', { size: 46, color: C.yellow });
    const l1 = A.text(140, 250, 'a green leaf (chlorophyll)', { size: 36 }), l2 = A.text(140, 310, 'light', { size: 36 });
    const l3 = A.text(140, 370, 'carbon dioxide + water', { size: 36 }), l4 = A.text(140, 450, '\u2192 food + oxygen', { size: 40, color: C.green });
    draw(h, t + 0.3); draw(l1, t + W('e1', 'green')); draw(l2, t + W('e1', 'light')); draw(l3, t + W('e1', 'carbon')); draw(l4, t + W('e1', 'food'));
    keep.e1 = [h, l1, l2, l3, l4];
  });
  say('e2', (t) => {
    erase(keep.e1.slice(1), t);
    const y = 470;
    const co2 = A.text(150, y, 'CO\u2082', { size: 72 }), p1 = A.text(300, y, '+', { size: 64 }), h2o = A.text(370, y, 'H\u2082O', { size: 72 });
    const ar = A.arrow(590, y - 22, 930, y - 22, 0, C.yellow, 5);
    const lt = A.text(760, y - 60, 'light', { size: 34, anchor: 'middle', color: C.yellow }), ch = A.text(760, y + 30, 'chlorophyll', { size: 34, anchor: 'middle', color: C.green });
    const ch2o = A.text(960, y, '(CH\u2082O)', { size: 72 }), p2 = A.text(1220, y, '+', { size: 64 }), o2 = A.text(1290, y, 'O\u2082', { size: 72, color: C.blue });
    draw(co2, t + W('e2', 'carbon')); draw([p1, h2o], t + W('e2', 'water') - 0.3, 0.4, 0.3);
    draw([ar, lt], t + W('e2', 'light') - 0.3, 0.5, 0.3); draw(ch, t + W('e2', 'chlorophyll'));
    draw(ch2o, t + W('e2', 'carbohydrate')); draw([p2, o2], t + W('e2', 'oxygen') - 0.3, 0.4, 0.3);
    keep.eq = [co2, p1, h2o, ar, lt, ch, ch2o, p2, o2];
  });
  say('e3', (t) => {
    const u = A.line(140, 530, 1420, 528, C.yellow, 3);
    draw(u, t + 0.4, 0.8);
    keep.eq.push(u, keep.e1[0]);
  });
  note('CO\u2082 + H\u2082O \u2192 (CH\u2082O) + O\u2082, in the presence of light and chlorophyll.');

  /* ======================= 6. Check yourself ======================= */
  chapter('Check yourself', 'Three quick questions');
  say('c0', (t) => { erase(keep.eq, t); }, 0.3);
  B.mcqGate({
    id: 'q1', kicker: 'Question 1 of 3', next: 'Next question',
    prompt: 'In the half-leaf experiment, why does the part inside the tube make no starch?',
    options: [
      { label: 'KOH destroys the chlorophyll in that half', fb: 'q1_chl' },
      { label: 'KOH absorbs the carbon dioxide inside the tube', correct: true },
      { label: 'The glass tube blocks the light', fb: 'q1_glass' },
      { label: 'Starch dissolves away inside a closed tube', fb: 'q1_dis' }],
    ok: 'q1_ok',
  });
  B.mcqGate({
    id: 'q2', kicker: 'Question 2 of 3', next: 'Last question',
    prompt: 'A variegated leaf kept in sunlight is tested with iodine. Where does it turn blue-black?',
    options: [
      { label: 'Only in the white parts', fb: 'q2_wrong' },
      { label: 'Equally all over the leaf', fb: 'q2_wrong' },
      { label: 'Only in the green parts', correct: true },
      { label: 'Only in the leaf stalk', fb: 'q2_wrong' }],
    ok: 'q2_ok',
  });
  B.mcqGate({
    id: 'q3', kicker: 'Question 3 of 3', next: 'Finish',
    prompt: 'Which of these is an autotroph?',
    options: [
      { label: 'A mushroom', fb: 'q3_wrong' },
      { label: 'A cow', fb: 'q3_wrong' },
      { label: 'Green algae', correct: true },
      { label: 'A human', fb: 'q3_wrong' }],
    ok: 'q3_ok',
  });

  /* ======================= 7. Wrap up ======================= */
  chapter('What we know', 'And what comes next');
  say('w1', (t) => {
    const h = A.text(120, 180, 'What we know', { size: 50, color: C.yellow }), u = A.line(120, 202, 440, 200, C.yellow);
    const l = A.lines(140, 280, ['Plants are autotrophs.', 'They need light, chlorophyll and CO\u2082.', 'They give us oxygen.'], { size: 38, lh: 60 });
    draw([h, u], t + 0.2, 0.5, 0.4);
    draw(l[0], t + W('w1', 'autotrophs') - 0.3); draw(l[1], t + W('w1', 'light')); draw(l[2], t + W('w1', 'oxygen') - 0.3);
  });
  say('w2', (t) => {
    const n = A.text(140, 520, 'Next: a candle, a mouse and a mint plant', { size: 36, color: C.green });
    draw(n, t + W('w2', 'candle'));
  }, 0.8);
  B.endGate({ title: 'You can explain what a plant needs to make food', mission: 'Try it at home with an adult: cover part of a potted plant\u2019s leaf with black paper for two sunny days, then compare.' });

  B.finish();
})();
