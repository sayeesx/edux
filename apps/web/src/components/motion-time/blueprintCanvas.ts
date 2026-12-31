/**
 * Lemo-Opuscar Blueprint & Line-Art Cutaway Real-Time Canvas Engine
 * Implements the authentic visual invariants from both skills inside interactive HTML5 Canvas:
 *  - Blueprint: procedural cyanotype fbm paper (coating streaks, fibres, fold creases, bleached edges),
 *    zone-indexed double border, drafting-order arc-length draw-on with glowing nib, dash conventions
 *    (center / hidden / phantom), 45-degree hatching, live dimension lines, numbered part balloons,
 *    NOTE/n drawing-note box, and red rubber stamp verdict with ink grain.
 *  - Line-Art Cutaway: warm white paper (#F6F5F0), 40 px grid + 200 px registration crosses,
 *    3-tier black ink hierarchy (#141414 / #2D2C2A / #6B6964), material-coded 45-degree cross-section
 *    hatching, world-anchored straight leaders, and a single vermilion accent (#FF4D1A).
 */

export const BP = {
  dark: "#142B5E",
  mid: "#1E4287",
  light: "#2A58A6",
  ink: "#E7F0F9",
  inkSoft: "rgba(231, 240, 249, 0.72)",
  inkFaint: "rgba(231, 240, 249, 0.22)",
  noteBg: "rgba(11, 27, 62, 0.80)",
  stampRed: "#C23B2E",
  accent: "#FF4D1A",
} as const;

export const CUT = {
  paper: "#F6F5F0",
  ink: "#141414",
  occ: "#2D2C2A",
  crease: "#6B6964",
  graphite: "#5A5955",
  accent: "#FF4D1A",
  g0: "#FBFBF9",
  g1: "#EDEDEA",
  g2: "#DCDCD8",
  g3: "#BCBCB8",
  g4: "#4A4A49",
} as const;

// Deterministic hash & value noise (mirrors core/lib.js)
function hash2(x: number, y: number, seed = 13): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function vnoise(x: number, y: number, seed = 13): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed = 13): number {
  let s = 0;
  let a = 0.5;
  let px = x;
  let py = y;
  for (let i = 0; i < 4; i++) {
    s += a * vnoise(px, py, seed + i * 17);
    px = px * 2.02 + 13.1;
    py = py * 2.02 + 7.7;
    a *= 0.5;
  }
  return s;
}

// Cache procedural cyanotype paper per canvas size so 60fps animations stay silky smooth
const paperCache = new Map<string, HTMLCanvasElement>();

export function getCyanotypeSheet(w: number, h: number, seed = 13): HTMLCanvasElement {
  const key = `${Math.round(w)}x${Math.round(h)}_${seed}`;
  const cached = paperCache.get(key);
  if (cached) return cached;

  const cw = Math.max(200, Math.round(w));
  const ch = Math.max(120, Math.round(h));
  const off = document.createElement("canvas");
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  // Render procedural cyanotype at half-res then upscale cleanly for instant first frame
  const sw = Math.max(120, Math.round(cw / 2));
  const sh = Math.max(70, Math.round(ch / 2));
  const tmp = document.createElement("canvas");
  tmp.width = sw;
  tmp.height = sh;
  const tctx = tmp.getContext("2d");
  if (tctx) {
    const img = tctx.createImageData(sw, sh);
    const data = img.data;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const px = x * 2;
        const py = y * 2;
        const n1 = fbm(px / 220, py / 220, seed);
        const n2 = fbm(px / 480, py / 26 + 3, seed + 5); // horizontal coating streaks
        const n3 = vnoise(px * 0.45, py * 0.45, seed + 9); // paper fibre
        let m = 0.14 + 0.85 * (n1 - 0.25) + 0.24 * (n2 - 0.5) + 0.14 * (px / cw);
        m = Math.max(0, Math.min(1, m));

        // Prussian blue ramp: #152D60 -> #2A58A6
        let r = 21 + (42 - 21) * m;
        let g = 45 + (88 - 45) * m;
        let b = 96 + (166 - 96) * m;

        // Fibre grain
        const fib = 0.94 + 0.10 * n3;
        r *= fib;
        g *= fib;
        b *= fib;

        // Cross-fold crease whitening along sheet centerlines
        const fx = Math.abs(px - cw * 0.5);
        const fy = Math.abs(py - ch * 0.5);
        const crease = Math.exp(-(fx * fx) / 14) + Math.exp(-(fy * fy) / 14);
        if (crease > 0.08) {
          const wear = Math.min(0.45, crease * 0.38 * (0.5 + 0.5 * n1));
          r = r + (160 - r) * wear;
          g = g + (186 - g) * wear;
          b = b + (222 - b) * wear;
        }

        // Irregular sun-bleached sheet edges
        const edge = Math.min(px, cw - px, py, ch - py);
        if (edge < 34) {
          const bl = Math.max(0, Math.min(1, (34 - edge) / 34)) * 0.42;
          r = r + (135 - r) * bl;
          g = g + (162 - g) * bl;
          b = b + (205 - b) * bl;
        }

        // Tiny dust specks
        if (hash2(x, y, seed + 31) > 0.9965) {
          r *= 0.80;
          g *= 0.80;
          b *= 0.82;
        }

        const idx = (y * sw + x) * 4;
        data[idx] = Math.max(0, Math.min(255, r));
        data[idx + 1] = Math.max(0, Math.min(255, g));
        data[idx + 2] = Math.max(0, Math.min(255, b));
        data[idx + 3] = 255;
      }
    }
    tctx.putImageData(img, 0, 0);
    ctx.drawImage(tmp, 0, 0, cw, ch);
  }

  // Subtle etched drafting coordinate grid (28 px)
  ctx.strokeStyle = "rgba(231, 240, 249, 0.07)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 28; x < cw; x += 28) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, ch);
  }
  for (let y = 28; y < ch; y += 28) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(cw, y + 0.5);
  }
  ctx.stroke();

  // Outer double technical sheet border + alphanumeric zone indices
  const m1 = 9;
  const m2 = 16;
  ctx.strokeStyle = "rgba(231, 240, 249, 0.82)";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(m1, m1, cw - m1 * 2, ch - m1 * 2);
  ctx.strokeStyle = "rgba(231, 240, 249, 0.40)";
  ctx.lineWidth = 0.9;
  ctx.strokeRect(m2, m2, cw - m2 * 2, ch - m2 * 2);

  // Zone ticks (1..6 top/bottom, A..C left/right)
  ctx.fillStyle = "rgba(231, 240, 249, 0.55)";
  ctx.font = "600 8px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 1; i < 6; i++) {
    const x = m2 + ((cw - m2 * 2) * i) / 6;
    ctx.beginPath();
    ctx.moveTo(x, m1);
    ctx.lineTo(x, m2);
    ctx.moveTo(x, ch - m2);
    ctx.lineTo(x, ch - m1);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const x = m2 + ((cw - m2 * 2) * (i + 0.5)) / 6;
    ctx.fillText(String(i + 1), x, m1 + 3.5);
  }
  ctx.textBaseline = "alphabetic";

  paperCache.set(key, off);
  if (paperCache.size > 16) {
    const first = paperCache.keys().next().value;
    if (first) paperCache.delete(first);
  }
  return off;
}

export function drawBlueprintBg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  figLabel: string,
  rightStatus: string,
  seed = 13
) {
  const sheet = getCyanotypeSheet(w, h, seed);
  ctx.drawImage(sheet, 0, 0, w, h);

  // Crisp drafting sheet header bar
  ctx.fillStyle = "rgba(231, 240, 249, 0.92)";
  ctx.font = "700 11px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "left";
  ctx.fillText(figLabel, 26, 33);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(231, 240, 249, 0.80)";
  ctx.fillText(rightStatus, w - 26, 33);
  ctx.strokeStyle = "rgba(231, 240, 249, 0.30)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(26, 40);
  ctx.lineTo(w - 26, 40);
  ctx.stroke();
}

export function drawCutawayBg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  headerLeft: string,
  headerRight: string
) {
  ctx.fillStyle = CUT.paper;
  ctx.fillRect(0, 0, w, h);
  // 40 px grid at ~4.5% ink (scaled nicely for embedded stage)
  ctx.strokeStyle = "rgba(20, 20, 20, 0.045)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 32; x < w; x += 32) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = 32; y < h; y += 32) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
  // Small registration crosses every 160 px
  ctx.strokeStyle = "rgba(20, 20, 20, 0.16)";
  ctx.beginPath();
  for (let x = 160; x < w; x += 160) {
    for (let y = 160; y < h; y += 160) {
      ctx.moveTo(x - 4, y + 0.5);
      ctx.lineTo(x + 5, y + 0.5);
      ctx.moveTo(x + 0.5, y - 4);
      ctx.lineTo(x + 0.5, y + 5);
    }
  }
  ctx.stroke();

  // Technical mono header rule
  ctx.fillStyle = CUT.graphite;
  ctx.font = "600 10.5px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "left";
  ctx.fillText(headerLeft, 24, 24);
  ctx.textAlign = "right";
  ctx.fillText(headerRight, w - 24, 24);
  ctx.strokeStyle = "rgba(20, 20, 20, 0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(24, 31);
  ctx.lineTo(w - 24, 31);
  ctx.stroke();
}

export function drawGlowingNib(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color = "#FFFFFF"
) {
  const isWhite = color.toUpperCase() === "#FFFFFF";
  const gr = ctx.createRadialGradient(x, y, 0, x, y, 14);
  gr.addColorStop(0, isWhite ? "rgba(255,255,255,1)" : color);
  gr.addColorStop(0.32, isWhite ? "rgba(255,255,255,0.55)" : "rgba(255,77,26,0.55)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(x, y, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawHatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing = 8,
  color = "rgba(231, 240, 249, 0.55)",
  angle = Math.PI / 4,
  lineW = 0.9
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineW;
  const diag = Math.hypot(w, h) + spacing;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  ctx.beginPath();
  for (let d = -diag; d <= diag; d += spacing) {
    ctx.moveTo(cx - s * d - c * diag, cy + c * d - s * diag);
    ctx.lineTo(cx - s * d + c * diag, cy + c * d + s * diag);
  }
  ctx.stroke();
  ctx.restore();
}

// Arc-length draw-on polyline with optional glowing nib
export function drawPolyline(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  u: number,
  opts: {
    color?: string;
    width?: number;
    dash?: number[];
    nib?: boolean;
    nibColor?: string;
  } = {}
) {
  if (pts.length < 2 || u <= 0) return;
  const prog = Math.max(0, Math.min(1, u));
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  }
  const target = total * prog;
  let acc = 0;
  let tip: [number, number] = pts[0]!;

  ctx.save();
  ctx.strokeStyle = opts.color ?? BP.ink;
  ctx.lineWidth = opts.width ?? 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (opts.dash) ctx.setLineDash(opts.dash);
  ctx.beginPath();
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  for (let i = 1; i < pts.length; i++) {
    const segLen = Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
    if (acc + segLen >= target) {
      const k = (target - acc) / (segLen || 1);
      const qx = pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * k;
      const qy = pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * k;
      ctx.lineTo(qx, qy);
      tip = [qx, qy];
      break;
    }
    ctx.lineTo(pts[i]![0], pts[i]![1]);
    acc += segLen;
    tip = pts[i]!;
  }
  ctx.stroke();
  ctx.restore();

  if (opts.nib && prog > 0.01 && prog < 0.995) {
    drawGlowingNib(ctx, tip[0], tip[1], opts.nibColor ?? "#FFFFFF");
  }
}

// Blueprint live dimension line between (x1,y1) and (x2,y2)
export function drawDimensionLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  color = "rgba(231, 240, 249, 0.85)"
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy) || 1;
  const tx = dx / L;
  const ty = dy / L;
  const nx = -ty;
  const ny = tx;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  // Extension ticks
  ctx.moveTo(x1 - nx * 6, y1 - ny * 6);
  ctx.lineTo(x1 + nx * 6, y1 + ny * 6);
  ctx.moveTo(x2 - nx * 6, y2 - ny * 6);
  ctx.lineTo(x2 + nx * 6, y2 + ny * 6);
  ctx.stroke();

  // Filled arrowheads
  const drawArr = (px: number, py: number, s: number) => {
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + tx * s * 8 + nx * 3, py + ty * s * 8 + ny * 3);
    ctx.lineTo(px + tx * s * 8 - nx * 3, py + ty * s * 8 - ny * 3);
    ctx.closePath();
    ctx.fill();
  };
  drawArr(x1, y1, 1);
  drawArr(x2, y2, -1);

  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  ctx.font = "600 10.5px ui-monospace, SFMono-Regular, monospace";
  const tw = ctx.measureText(label).width + 8;
  ctx.fillStyle = "rgba(20, 43, 94, 0.90)";
  ctx.fillRect(mx - tw / 2, my - 8, tw, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, mx, my + 0.5);
  ctx.restore();
}

// Blueprint numbered part balloon (dot anchor + leader line + circle + number + optional label)
export function drawPartBalloon(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  num: number,
  label?: string,
  color: string = BP.ink
) {
  const r = 10;
  const dx = bx - ax;
  const dy = by - ay;
  const L = Math.hypot(dx, dy) || 1;
  const ex = bx - (dx / L) * r;
  const ey = by - (dy / L) * r;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ax, ay, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#163169";
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = "700 10px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(num), bx, by + 0.5);

  if (label) {
    const right = bx >= ax;
    ctx.textAlign = right ? "left" : "right";
    ctx.font = "600 9.5px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "rgba(231, 240, 249, 0.92)";
    ctx.fillText(label, bx + (right ? r + 5 : -(r + 5)), by + 0.5);
  }
  ctx.restore();
}

// Blueprint double-ruled NOTE / n callout box
export function drawNoteBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  noteNo: string,
  text: string
) {
  const h = 36;
  ctx.save();
  ctx.fillStyle = BP.noteBg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(231, 240, 249, 0.85)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 0.7;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.beginPath();
  ctx.moveTo(x + 40, y + 3);
  ctx.lineTo(x + 40, y + h - 3);
  ctx.stroke();

  ctx.fillStyle = "rgba(231, 240, 249, 0.75)";
  ctx.font = "700 7.5px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText("NOTE", x + 21, y + 14);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 11px ui-monospace, monospace";
  ctx.fillText(noteNo, x + 21, y + 28);

  ctx.textAlign = "left";
  ctx.fillStyle = "#EEF5FC";
  ctx.font = "500 11px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 49, y + h / 2 + 0.5);
  ctx.restore();
}

// Signature Blueprint Red Rubber Stamp (used once per verdict!)
export function drawRedStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  line1: string,
  line2: string,
  rot = -0.11,
  alpha = 0.92
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = BP.stampRed;
  ctx.fillStyle = "rgba(194, 59, 46, 0.14)";
  ctx.fillRect(-76, -24, 152, 48);
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-76, -24, 152, 48);
  ctx.lineWidth = 1.1;
  ctx.strokeRect(-71, -19, 142, 38);

  ctx.fillStyle = "#E05A4D";
  ctx.font = "800 12px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(line1, 0, -5);
  ctx.font = "600 8.5px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(line2, 0, 10);
  ctx.restore();
}

// Line-Art Cutaway world-anchored straight leader tag
export function drawCutawayLeader(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  name: string,
  spec: string,
  accent = false,
  align: "left" | "right" = "left"
) {
  const col = accent ? CUT.accent : CUT.ink;
  const shelf = align === "left" ? 72 : -72;
  ctx.save();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(ax, ay, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = accent ? 1.5 : 1.1;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(bx + shelf, by);
  ctx.stroke();

  const tx = align === "left" ? bx + 4 : bx - 4;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = col;
  ctx.font = "700 9.5px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(name, tx, by - 4);
  ctx.fillStyle = CUT.graphite;
  ctx.font = "500 8px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(spec, tx, by + 10);
  ctx.restore();
}
