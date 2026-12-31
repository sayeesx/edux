// Blueprint 2D Drafting Engine: sheet coordinates -> oblique projection -> camera -> screen
// Supports arc-length draw-on with glowing nibs, painter's-order hidden-line removal,
// zoom-compensated stroke weights (sheetWidth * zoom^0.65), hatching, dimensions, balloons.

export const W = 1920, H = 1080;
export const SHEET = [3600, 2200];
export const inkC = document.createElement('canvas'); inkC.width = W; inkC.height = H;
export const fxC = document.createElement('canvas'); fxC.width = W; fxC.height = H;
export const ovC = document.createElement('canvas'); ovC.width = W; ovC.height = H;
export const g = inkC.getContext('2d'), f = fxC.getContext('2d'), ov = ovC.getContext('2d');
export const TAU = Math.PI * 2;
export const cam = { x: 1800, y: 1100, z: 0.52, r: 0 };
export const proj = { k: 0, a: Math.PI / 4 };
export const LW = { out: 3.4, det: 2.1, thin: 1.35, hair: 0.95 };
export const FONT = {
  hand: 'ArchitectsDaughter, sans-serif',
  tech: 'B612, sans-serif',
  sans: 'IBMPlexSans, sans-serif',
  mono: 'IBMPlexMono, monospace',
};

let zp = 1;
export function setCam(c) {
  Object.assign(cam, c);
  zp = Math.pow(cam.z, 0.65);
}
export const lw = w => w * zp;

export function clear() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.filter = 'none';
  f.fillStyle = '#000'; f.fillRect(0, 0, W, H);
  ov.setTransform(1, 0, 0, 1, 0, 0); ov.globalCompositeOperation = 'source-over'; ov.filter = 'none';
  ov.clearRect(0, 0, W, H);
}

// World (sheet + oblique depth) -> screen px
export function S(x, y, d = 0) {
  if (d) {
    x += d * proj.k * Math.cos(proj.a);
    y -= d * proj.k * Math.sin(proj.a);
  }
  const dx = x - cam.x, dy = y - cam.y, c = Math.cos(cam.r), s = Math.sin(cam.r);
  return [(c * dx - s * dy) * cam.z + W / 2, (s * dx + c * dy) * cam.z + H / 2];
}

export function camMatrix(ctx, x = 0, y = 0, rot = 0, d = 0) {
  const [sx, sy] = S(x, y, d), c = Math.cos(cam.r + rot) * cam.z, s = Math.sin(cam.r + rot) * cam.z;
  ctx.setTransform(c, s, -s, c, sx, sy);
}

export function plen(p) {
  let L = 0;
  for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return L;
}

export function trunc(p, u) {
  if (u >= 1) return [p, null];
  if (u <= 0) return [[], null];
  const L = plen(p) * u; let acc = 0; const out = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (acc + l >= L) {
      const k = (L - acc) / (l || 1);
      const q = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k];
      out.push(q);
      return [out, q];
    }
    acc += l; out.push(p[i]);
  }
  return [out, p[p.length - 1]];
}

const DASH = { center: [34, 7, 6, 7], hidden: [12, 8], phantom: [30, 6, 5, 6, 5, 6], dot: [3, 8] };

function pathScreen(ctx, pts, d, closed) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = S(pts[i][0], pts[i][1], d);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  if (closed) ctx.closePath();
}

export const NIBS = [];

export function line(pts, o = {}) {
  if (!pts || pts.length < 2) return;
  const u = o.u ?? 1; if (u <= 0) return;
  let P = pts, closed = o.closed;
  if (u < 1) {
    const [tp, nib] = trunc(closed ? [...pts, pts[0]] : pts, u);
    P = tp; closed = false;
    if (nib && o.nib !== false) NIBS.push([nib[0], nib[1], o.d || 0]);
  }
  if (P.length < 2) return;
  const v = o.v ?? 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = `rgb(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0})`;
  g.lineWidth = lw(o.w ?? LW.det);
  g.lineCap = o.cap || 'round';
  g.lineJoin = 'round';
  if (o.dash) {
    g.setLineDash((DASH[o.dash] || o.dash).map(x => x * cam.z));
    g.lineDashOffset = (o.dashOff || 0) * cam.z;
  } else g.setLineDash([]);
  pathScreen(g, P, o.d || 0, closed);
  g.stroke();
  g.setLineDash([]);
}

export function knock(pts, d = 0) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000';
  pathScreen(g, pts, d, true);
  g.fill();
}

export function fillV(pts, v, d = 0) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = `rgb(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0})`;
  pathScreen(g, pts, d, true);
  g.fill();
}

export function inPoly(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

function line2(p, da, db, w) {
  const a = S(p[0], p[1], da), b = S(p[0], p[1], db);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = '#fff'; g.lineWidth = lw(w); g.setLineDash([]);
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
}

export function solid(pts, o = {}) {
  const d0 = o.d0 || 0, th = o.th || 0, w = o.w ?? LW.out, u = o.u ?? 1;
  if (u <= 0) return;
  const offPx = th * proj.k * cam.z;
  if (offPx > 0.8 && u >= 1) {
    const N = Math.min(36, Math.ceil(offPx / 1.5));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = '#fff'; g.lineWidth = lw(w) * 2; g.lineJoin = 'round'; g.setLineDash([]);
    for (let i = N; i >= 0; i--) { pathScreen(g, pts, d0 + th * i / N, true); g.stroke(); }
    g.fillStyle = '#000';
    for (let i = N; i >= 0; i--) { pathScreen(g, pts, d0 + th * i / N, true); g.fill(); }
    if (o.conn !== false) {
      const dx = Math.cos(proj.a), dy = -Math.sin(proj.a);
      for (const p of pts) {
        if (!inPoly([p[0] + dx * 2.5, p[1] + dy * 2.5], pts)) line2(p, d0, d0 + th, w * 0.78);
      }
    }
  } else if (o.fill !== false) knock(pts, d0);
  line(pts, { w, closed: true, u, d: d0, v: o.v });
}

export function hatch(pts, o = {}) {
  const sp = o.sp ?? 13, ang = o.ang ?? Math.PI / 4, d = o.d || 0, u = o.u ?? 1;
  if (u <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); pathScreen(g, pts, d, true); g.clip();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + sp;
  const c = Math.cos(ang), s = Math.sin(ang), n = Math.ceil(2 * R / sp);
  const v = (o.v ?? 0.8) * 255 | 0;
  g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = lw(o.w ?? LW.hair); g.setLineDash([]); g.lineCap = 'butt';
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = -R + i * sp; if (i / n > u) break;
    const A = S(cx + (-s) * t - c * R, cy + c * t - s * R, d);
    const B = S(cx + (-s) * t + c * R, cy + c * t + s * R, d);
    g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]);
  }
  g.stroke(); g.restore(); g.lineCap = 'round';
}

export const circ = (cx, cy, r, n = 64, a0 = 0, a1 = TAU) => {
  const p = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return p;
};
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export function gearPts(cx, cy, T, m, rot = 0) {
  const r = m * T / 2, ra = r + m, rf = r - 1.25 * m, p = [];
  for (let i = 0; i < T; i++) {
    const a = rot + i * TAU / T, h = TAU / T;
    for (const [rr, fa] of [[rf, -0.30], [ra, -0.15], [ra, 0.15], [rf, 0.30]]) {
      const aa = a + fa * h; p.push([cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]);
    }
    for (let k = 1; k <= 2; k++) {
      const aa = a + (0.30 + 0.4 * k / 3) * h; p.push([cx + Math.cos(aa) * rf, cy + Math.sin(aa) * rf]);
    }
  }
  return p;
}

export function text(str, x, y, o = {}) {
  const size = o.size ?? 28, u = o.u ?? 1; if (u <= 0 || !str) return 0;
  const ctx = o.ctx || g;
  camMatrix(ctx, x, y, o.rot || 0, o.d || 0);
  ctx.font = `${o.weight || 400} ${size}px ${o.font || FONT.hand}`;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic';
  if (o.ls) ctx.letterSpacing = o.ls + 'px'; else ctx.letterSpacing = '0px';
  const wdt = ctx.measureText(str).width;
  const v = o.v ?? 1; ctx.fillStyle = o.color || `rgb(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0})`;
  if (u < 1) {
    const x0 = o.align === 'center' ? -wdt / 2 : o.align === 'right' ? -wdt : 0;
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, -size * 1.4, wdt * u + 4, size * 2.2); ctx.clip();
    ctx.fillText(str, 0, 0); ctx.restore();
    const nx = x0 + wdt * u, ny = -size * 0.35, c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
    if (o.nib !== false) NIBS.push([x + c * nx - s * ny, y + s * nx + c * ny, o.d || 0]);
  } else ctx.fillText(str, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.letterSpacing = '0px';
  return wdt;
}

export function arrow(p, dir, d = 0, len = 16, wid = 5) {
  const [tx, ty] = dir, nx = -ty, ny = tx;
  fillV([p, [p[0] + tx * len + nx * wid, p[1] + ty * len + ny * wid], [p[0] + tx * len - nx * wid, p[1] + ty * len - ny * wid]], 1, d);
}

export function dim(p1, p2, off, label, o = {}) {
  const u = o.u ?? 1; if (u <= 0) return;
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1, tx = dx / L, ty = dy / L, nx = -ty, ny = tx;
  const d = o.d || 0, gap = 8, ext = 14, sg = Math.sign(off) || 1;
  const a = [p1[0] + nx * off, p1[1] + ny * off], b = [p2[0] + nx * off, p2[1] + ny * off];
  line([[p1[0] + nx * gap * sg, p1[1] + ny * gap * sg], [a[0] + nx * ext * sg, a[1] + ny * ext * sg]], { w: LW.hair, u: Math.min(1, u * 2), d, nib: false });
  line([[p2[0] + nx * gap * sg, p2[1] + ny * gap * sg], [b[0] + nx * ext * sg, b[1] + ny * ext * sg]], { w: LW.hair, u: Math.min(1, u * 2), d, nib: false });
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], uu = Math.max(0, Math.min(1, u * 1.4 - 0.2));
  if (uu > 0) {
    const h = uu / 2;
    line([mid, [mid[0] - tx * L * h, mid[1] - ty * L * h]], { w: LW.hair, d, nib: false });
    line([mid, [mid[0] + tx * L * h, mid[1] + ty * L * h]], { w: LW.hair, d, nib: false });
    if (uu >= 1) { arrow(a, [tx, ty], d); arrow(b, [-tx, -ty], d); }
  }
  if (label && u > 0.55) {
    let ang = Math.atan2(ty, tx);
    if (ang > Math.PI / 2 + 0.01) ang -= Math.PI;
    if (ang < -Math.PI / 2 - 0.01) ang += Math.PI;
    const up = [Math.sin(ang), -Math.cos(ang)];
    text(label, mid[0] + up[0] * 12, mid[1] + up[1] * 12, {
      size: o.size ?? 26, align: 'center', rot: ang, font: o.font || FONT.mono, d, u: Math.min(1, (u - 0.55) / 0.45), nib: false
    });
  }
}

export function balloon(from, to, num, label = '', o = {}) {
  const u = o.u ?? 1; if (u <= 0) return;
  const r = o.r ?? 22, d = o.d || 0;
  const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1;
  const end = [to[0] - dx / L * r, to[1] - dy / L * r];
  line([from, end], { w: LW.hair, u: Math.min(1, u * 1.6), d, nib: false });
  const dot = S(from[0], from[1], d);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.beginPath(); g.arc(dot[0], dot[1], lw(3.4), 0, TAU); g.fill();
  if (u > 0.45) {
    const uu = Math.min(1, (u - 0.45) / 0.55);
    knock(circ(to[0], to[1], r, 32), d);
    line(circ(to[0], to[1], r, 40, -Math.PI / 2, -Math.PI / 2 + TAU), { w: LW.thin, u: uu, d, nib: false });
    if (uu > 0.4) text(String(num), to[0], to[1] + r * 0.36, { size: r * 1.05, align: 'center', font: FONT.tech, weight: 700, d });
    if (label && uu > 0.55) {
      const side = to[0] >= from[0] ? 1 : -1;
      text(label, to[0] + side * (r + 12), to[1] + 9, {
        size: o.labelSize ?? 24, align: side > 0 ? 'left' : 'right', font: FONT.hand, d, u: Math.min(1, (uu - 0.55) / 0.45), nib: false
      });
    }
  }
}

export function nibs(a = 1) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const [x, y, d] of NIBS) {
    const [sx, sy] = S(x, y, d);
    const gr = g.createRadialGradient(sx, sy, 0, sx, sy, 18 * zp);
    gr.addColorStop(0, `rgba(255,255,255,${a})`);
    gr.addColorStop(0.28, `rgba(255,255,255,${0.48 * a})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(sx - 22 * zp, sy - 22 * zp, 44 * zp, 44 * zp);
  }
  NIBS.length = 0;
}

export function fxStamp(fn) {
  f.save();
  f.globalCompositeOperation = 'lighter';
  fn(f);
  f.restore();
}
