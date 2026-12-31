/**
 * Real Lemo-Opuscar 1080p WebGL2 Cyanotype Compositor + Polyline Drafting Engine.
 * Dual-layer architecture for razor-sharp retina output:
 *   - Layer 1 (WebGL2 1920x1080): procedural Prussian-blue cyanotype shader (fbm, coating streaks,
 *     paper fibres, fold creases, sun-bleached edges, specks), ink mipmap halo, and red rubber stamp grain.
 *   - Layer 2 (Native 2D Canvas 1920x1080): razor-sharp un-blurred typography (NOTE boxes) and
 *     the warm-white Line-Art Cutaway plate (#F6F5F0, 3-tier black ink, 45° hatching, vermilion path).
 */

export const STAGE_W = 1920;
export const STAGE_H = 1080;
export const SHEET_W = 3200;
export const SHEET_H = 1960;
export const TAU = Math.PI * 2;

export const LEMO_FONT = {
  hand: '"ArchitectsDaughter", "Architects Daughter", cursive, sans-serif',
  tech: '"B612", ui-sans-serif, system-ui, sans-serif',
  sans: '"IBMPlexSans", system-ui, sans-serif',
  mono: '"IBMPlexMono", ui-monospace, monospace',
} as const;

export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a || 1), 0, 1);
export const ss = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
export const eo = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const eio = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D ink, fx;
uniform vec2 res, sheet;
uniform vec4 cam;
uniform float seed, fade;

float h21(vec2 p){
  vec3 q = fract(vec3(p.xyx) * .1031 + seed * .0173);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), u.x),
             mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p){
  float s = 0., a = .5;
  for(int i = 0; i < 4; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; }
  return s;
}
vec2 toSheet(vec2 s){
  vec2 d = (s - res * .5) / cam.z;
  float c = cos(-cam.w), si = sin(-cam.w);
  return vec2(c * d.x - si * d.y, si * d.x + c * d.y) + cam.xy;
}
vec3 paper(vec2 p){
  float n1 = fbm(p / 720.);
  float n2 = fbm(vec2(p.x / 1450., p.y / 68.) + 3.);
  float n3 = fbm(p / 180. + 9.);
  vec3 dark = vec3(.086, .188, .405), light = vec3(.160, .338, .635);
  float m = clamp(.12 + .92 * (n1 - .25) + .22 * (n2 - .5) + .14 * (n3 - .5) + .15 * (p.x / sheet.x), 0., 1.);
  vec3 c = mix(dark, light, m);
  vec2 gp = abs(fract(p / 96. + .5) - .5) * 96.;
  float grid = 1. - smoothstep(0., 1.15 / max(cam.z, .25), min(gp.x, gp.y));
  c = mix(c, c * 1.12 + vec3(.03, .05, .08), grid * .20);
  float fib = vn(p * .55) * .5 + vn(p * 1.7) * .5;
  c *= .955 + .075 * fib;
  float fl = smoothstep(.93, 1., vn(vec2(p.x * .02 + p.y * .07, p.y * .9 - p.x * .3) * .35));
  c = mix(c, c * 1.12 + .02, fl * .30);
  float fx0 = p.x - sheet.x * .5 - 5. * (vn(vec2(p.y * .01, 2.)) - .5);
  float fy0 = p.y - sheet.y * .5 - 5. * (vn(vec2(p.x * .01, 5.)) - .5);
  float cx = exp(-fx0 * fx0 / 20.), cy = exp(-fy0 * fy0 / 20.);
  float wear = (cx + cy) * smoothstep(.45, .8, fbm(p / 9.));
  c = mix(c, vec3(.55, .66, .82), clamp(wear * .45, 0., .54));
  float e = min(min(p.x, sheet.x - p.x), min(p.y, sheet.y - p.y));
  float bl = smoothstep(78., 0., e + 60. * (fbm(p / 58.) - .5));
  c = mix(c, vec3(.48, .60, .78), bl * .70);
  float sp = smoothstep(.985, 1., vn(p / 14. + 40.));
  c *= 1. - .16 * sp;
  return c;
}
void main(){
  vec2 s = vec2(uv.x, 1. - uv.y) * res;
  vec2 p = toSheet(s);
  vec2 tuv = vec2(uv.x, uv.y);
  vec4 F = texture(fx, tuv);
  vec4 Fb = textureLod(fx, tuv, 2.5);
  float inside = step(0., p.x) * step(p.x, sheet.x) * step(0., p.y) * step(p.y, sheet.y);
  vec3 deskC = vec3(.052, .066, .086) * (.90 + .20 * fbm(p / 30.));
  vec3 col = deskC;
  vec2 sp2 = p - vec2(12., 18.);
  float shadowIn = step(0., sp2.x) * step(sp2.x, sheet.x) * step(0., sp2.y) * step(sp2.y, sheet.y);
  col *= 1. - .58 * shadowIn * (1. - inside);
  if (inside > .5) {
    vec3 pc = paper(p);
    float L0 = texture(ink, tuv).r;
    float L1 = textureLod(ink, tuv, 1.4).r;
    float L2 = textureLod(ink, tuv, 2.5).r;
    float grainK = .84 + .16 * smoothstep(.2, .8, vn(p * .9 + 3.));
    float L = clamp(L0 * grainK + L1 * .16 + L2 * .08, 0., 1.);
    vec3 lineC = vec3(.906, .942, .976);
    pc = mix(pc, lineC, L * .96);
    col = pc;
  }
  col *= 1. - .58 * clamp(Fb.r * .5 + F.r * .5, 0., 1.);
  float st = F.b;
  if (st > .001) {
    float holes = smoothstep(.10, .42, vn(p * .45 + 11.) * .6 + fbm(p / 6.) * .6);
    vec3 red = vec3(.78, .22, .16);
    col = mix(col, red * (.86 + .18 * fbm(p / 20.)), clamp(st * holes * 1.08, 0., .94));
  }
  vec2 q = uv - .5;
  col *= 1. - .16 * dot(q, q) * 2.2;
  col *= 1. - fade;
  o = vec4(col, 1.);
}`;

export interface CamState {
  x: number;
  y: number;
  z: number;
  r: number;
}

export class LemoDraftingEngine {
  inkC: HTMLCanvasElement;
  fxC: HTMLCanvasElement;
  ov: CanvasRenderingContext2D;
  g: CanvasRenderingContext2D;
  f: CanvasRenderingContext2D;
  cam: CamState = { x: SHEET_W / 2, y: SHEET_H / 2, z: 0.56, r: 0 };
  proj = { k: 0, a: Math.PI / 4 };
  zp = 1;
  nibsList: Array<[number, number, number]> = [];
  LW = { out: 3.4, det: 2.1, thin: 1.35, hair: 0.95 };
  private compositor: ((o: { cam: CamState; seed: number; fade: number }) => void) | null = null;

  constructor(glCanvas: HTMLCanvasElement, overlayCanvas: HTMLCanvasElement) {
    this.inkC = document.createElement("canvas");
    this.inkC.width = STAGE_W;
    this.inkC.height = STAGE_H;
    this.fxC = document.createElement("canvas");
    this.fxC.width = STAGE_W;
    this.fxC.height = STAGE_H;
    this.g = this.inkC.getContext("2d")!;
    this.f = this.fxC.getContext("2d")!;
    this.ov = overlayCanvas.getContext("2d")!;
    this.initWebGL(glCanvas);
  }

  private initWebGL(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
    if (!gl) {
      const c2 = canvas.getContext("2d");
      this.compositor = ({ fade }) => {
        if (!c2) return;
        c2.fillStyle = "#18336B";
        c2.fillRect(0, 0, STAGE_W, STAGE_H);
        c2.globalCompositeOperation = "lighter";
        c2.drawImage(this.inkC, 0, 0);
        c2.globalCompositeOperation = "source-over";
        if (fade > 0) {
          c2.fillStyle = `rgba(13,17,22,${fade})`;
          c2.fillRect(0, 0, STAGE_W, STAGE_H);
        }
      };
      return;
    }
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "Shader error");
      return s;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || "Link error");
    gl.useProgram(pr);

    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const mkTex = (unit: number) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const tInk = mkTex(0);
    const tFx = mkTex(1);
    const U = (n: string) => gl.getUniformLocation(pr, n);
    gl.uniform1i(U("ink"), 0);
    gl.uniform1i(U("fx"), 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    this.compositor = ({ cam, seed, fade }) => {
      gl.viewport(0, 0, STAGE_W, STAGE_H);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tInk);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.inkC);
      gl.generateMipmap(gl.TEXTURE_2D);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tFx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.fxC);
      gl.generateMipmap(gl.TEXTURE_2D);

      gl.uniform2f(U("res"), STAGE_W, STAGE_H);
      gl.uniform2f(U("sheet"), SHEET_W, SHEET_H);
      gl.uniform4f(U("cam"), cam.x, cam.y, cam.z, cam.r || 0);
      gl.uniform1f(U("seed"), seed);
      gl.uniform1f(U("fade"), fade);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }

  setCam(c: CamState) {
    this.cam = { ...c };
    this.zp = Math.pow(Math.max(0.15, this.cam.z), 0.65);
  }

  lw(w: number) {
    return w * this.zp;
  }

  clear() {
    this.nibsList.length = 0;
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.globalCompositeOperation = "source-over";
    this.g.fillStyle = "#000";
    this.g.fillRect(0, 0, STAGE_W, STAGE_H);

    this.f.setTransform(1, 0, 0, 1, 0, 0);
    this.f.globalCompositeOperation = "source-over";
    this.f.fillStyle = "#000";
    this.f.fillRect(0, 0, STAGE_W, STAGE_H);

    this.ov.setTransform(1, 0, 0, 1, 0, 0);
    this.ov.globalCompositeOperation = "source-over";
    this.ov.clearRect(0, 0, STAGE_W, STAGE_H);
  }

  S(x: number, y: number, d = 0): [number, number] {
    if (d) {
      x += d * this.proj.k * Math.cos(this.proj.a);
      y -= d * this.proj.k * Math.sin(this.proj.a);
    }
    const dx = x - this.cam.x;
    const dy = y - this.cam.y;
    const c = Math.cos(this.cam.r);
    const s = Math.sin(this.cam.r);
    return [(c * dx - s * dy) * this.cam.z + STAGE_W / 2, (s * dx + c * dy) * this.cam.z + STAGE_H / 2];
  }

  camMatrix(ctx: CanvasRenderingContext2D, x = 0, y = 0, rot = 0, d = 0) {
    const [sx, sy] = this.S(x, y, d);
    const c = Math.cos(this.cam.r + rot) * this.cam.z;
    const s = Math.sin(this.cam.r + rot) * this.cam.z;
    ctx.setTransform(c, s, -s, c, sx, sy);
  }

  private plen(p: Array<[number, number]>) {
    let L = 0;
    for (let i = 1; i < p.length; i++) L += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]);
    return L;
  }

  private trunc(p: Array<[number, number]>, u: number): [Array<[number, number]>, [number, number] | null] {
    if (u >= 1) return [p, null];
    if (u <= 0) return [[], null];
    const L = this.plen(p) * u;
    let acc = 0;
    const out: Array<[number, number]> = [p[0]!];
    for (let i = 1; i < p.length; i++) {
      const l = Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]);
      if (acc + l >= L) {
        const k = (L - acc) / (l || 1);
        const q: [number, number] = [
          p[i - 1]![0] + (p[i]![0] - p[i - 1]![0]) * k,
          p[i - 1]![1] + (p[i]![1] - p[i - 1]![1]) * k,
        ];
        out.push(q);
        return [out, q];
      }
      acc += l;
      out.push(p[i]!);
    }
    return [out, p[p.length - 1]!];
  }

  private pathScreen(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, d: number, closed?: boolean) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = this.S(pts[i]![0], pts[i]![1], d);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    if (closed) ctx.closePath();
  }

  line(
    pts: Array<[number, number]>,
    o: { w?: number; dash?: "center" | "hidden" | "phantom" | "dot" | number[]; closed?: boolean; u?: number; d?: number; v?: number; nib?: boolean } = {}
  ) {
    if (pts.length < 2) return;
    const u = o.u ?? 1;
    if (u <= 0) return;
    let P = pts;
    let closed = o.closed;
    if (u < 1) {
      const [tp, nib] = this.trunc(closed ? [...pts, pts[0]!] : pts, u);
      P = tp;
      closed = false;
      if (nib && o.nib !== false) this.nibsList.push([nib[0], nib[1], o.d || 0]);
    }
    if (P.length < 2) return;
    const v = Math.round((o.v ?? 1) * 255);
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.strokeStyle = `rgb(${v},${v},${v})`;
    this.g.lineWidth = this.lw(o.w ?? this.LW.det);
    this.g.lineCap = "round";
    this.g.lineJoin = "round";
    const DASH: Record<string, number[]> = {
      center: [34, 7, 6, 7],
      hidden: [12, 8],
      phantom: [30, 6, 5, 6, 5, 6],
      dot: [3, 8],
    };
    if (o.dash) {
      const arr = Array.isArray(o.dash) ? o.dash : DASH[o.dash] || [12, 8];
      this.g.setLineDash(arr.map((x) => x * this.cam.z));
    } else {
      this.g.setLineDash([]);
    }
    this.pathScreen(this.g, P, o.d || 0, closed);
    this.g.stroke();
    this.g.setLineDash([]);
  }

  knock(pts: Array<[number, number]>, d = 0) {
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.fillStyle = "#000";
    this.pathScreen(this.g, pts, d, true);
    this.g.fill();
  }

  fillV(pts: Array<[number, number]>, v: number, d = 0) {
    const c = Math.round(v * 255);
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.fillStyle = `rgb(${c},${c},${c})`;
    this.pathScreen(this.g, pts, d, true);
    this.g.fill();
  }

  solid(
    pts: Array<[number, number]>,
    o: { d0?: number; th?: number; w?: number; u?: number; v?: number } = {}
  ) {
    const d0 = o.d0 || 0;
    const th = o.th || 0;
    const w = o.w ?? this.LW.out;
    const u = o.u ?? 1;
    if (u <= 0) return;
    const offPx = th * this.proj.k * this.cam.z;
    if (offPx > 0.8 && u >= 1) {
      const N = Math.min(34, Math.ceil(offPx / 1.5));
      this.g.setTransform(1, 0, 0, 1, 0, 0);
      this.g.strokeStyle = "#fff";
      this.g.lineWidth = this.lw(w) * 2;
      this.g.lineJoin = "round";
      this.g.setLineDash([]);
      for (let i = N; i >= 0; i--) {
        this.pathScreen(this.g, pts, d0 + (th * i) / N, true);
        this.g.stroke();
      }
      this.g.fillStyle = "#000";
      for (let i = N; i >= 0; i--) {
        this.pathScreen(this.g, pts, d0 + (th * i) / N, true);
        this.g.fill();
      }
    } else {
      this.knock(pts, d0);
    }
    this.line(pts, { w, closed: true, u, d: d0, v: o.v });
  }

  hatch(
    pts: Array<[number, number]>,
    o: { sp?: number; ang?: number; d?: number; u?: number; v?: number; w?: number } = {}
  ) {
    const sp = o.sp ?? 13;
    const ang = o.ang ?? Math.PI / 4;
    const d = o.d || 0;
    const u = o.u ?? 1;
    if (u <= 0) return;
    this.g.save();
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.pathScreen(this.g, pts, d, true);
    this.g.clip();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const R = Math.hypot(x1 - x0, y1 - y0) / 2 + sp;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const n = Math.ceil((2 * R) / sp);
    const v = Math.round((o.v ?? 0.78) * 255);
    this.g.strokeStyle = `rgb(${v},${v},${v})`;
    this.g.lineWidth = this.lw(o.w ?? this.LW.hair);
    this.g.setLineDash([]);
    this.g.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = -R + i * sp;
      if (i / n > u) break;
      const A = this.S(cx - s * t - c * R, cy + c * t - s * R, d);
      const B = this.S(cx - s * t + c * R, cy + c * t + s * R, d);
      this.g.moveTo(A[0], A[1]);
      this.g.lineTo(B[0], B[1]);
    }
    this.g.stroke();
    this.g.restore();
  }

  circ(cx: number, cy: number, r: number, n = 48, a0 = 0, a1 = TAU): Array<[number, number]> {
    const p: Array<[number, number]> = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return p;
  }

  rect(x0: number, y0: number, x1: number, y1: number): Array<[number, number]> {
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  }

  gearPts(cx: number, cy: number, T: number, m: number, rot = 0): Array<[number, number]> {
    const r = (m * T) / 2;
    const ra = r + m;
    const rf = r - 1.25 * m;
    const p: Array<[number, number]> = [];
    for (let i = 0; i < T; i++) {
      const a = rot + (i * TAU) / T;
      const h = TAU / T;
      const profile: Array<[number, number]> = [[rf, -0.3], [ra, -0.15], [ra, 0.15], [rf, 0.3]];
      for (const [rr, fa] of profile) {
        const aa = a + fa * h;
        p.push([cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]);
      }
      for (let k = 1; k <= 2; k++) {
        const aa = a + (0.3 + (0.4 * k) / 3) * h;
        p.push([cx + Math.cos(aa) * rf, cy + Math.sin(aa) * rf]);
      }
    }
    return p;
  }

  text(
    str: string,
    x: number,
    y: number,
    o: { size?: number; u?: number; rot?: number; d?: number; align?: CanvasTextAlign; font?: string; weight?: number; ls?: number; v?: number; nib?: boolean } = {}
  ) {
    const size = o.size ?? 28;
    const u = o.u ?? 1;
    if (u <= 0 || !str) return;
    this.camMatrix(this.g, x, y, o.rot || 0, o.d || 0);
    this.g.font = `${o.weight || 400} ${size}px ${o.font || LEMO_FONT.hand}`;
    this.g.textAlign = o.align || "left";
    this.g.textBaseline = "alphabetic";
    if (o.ls) this.g.letterSpacing = `${o.ls}px`;
    else this.g.letterSpacing = "0px";
    const wdt = this.g.measureText(str).width;
    const v = Math.round((o.v ?? 1) * 255);
    this.g.fillStyle = `rgb(${v},${v},${v})`;
    if (u < 1) {
      const x0 = o.align === "center" ? -wdt / 2 : o.align === "right" ? -wdt : 0;
      this.g.save();
      this.g.beginPath();
      this.g.rect(x0 - 4, -size * 1.4, wdt * u + 4, size * 2.2);
      this.g.clip();
      this.g.fillText(str, 0, 0);
      this.g.restore();
      const nx = x0 + wdt * u;
      const ny = -size * 0.35;
      const c = Math.cos(o.rot || 0);
      const s = Math.sin(o.rot || 0);
      if (o.nib !== false) this.nibsList.push([x + c * nx - s * ny, y + s * nx + c * ny, o.d || 0]);
    } else {
      this.g.fillText(str, 0, 0);
    }
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.letterSpacing = "0px";
  }

  dim(p1: [number, number], p2: [number, number], off: number, label: string, u = 1) {
    if (u <= 0) return;
    const dx = p2[0] - p1[0];
    const dy = p2[1] - p1[1];
    const L = Math.hypot(dx, dy) || 1;
    const tx = dx / L;
    const ty = dy / L;
    const nx = -ty;
    const ny = tx;
    const sg = Math.sign(off) || 1;
    const a: [number, number] = [p1[0] + nx * off, p1[1] + ny * off];
    const b: [number, number] = [p2[0] + nx * off, p2[1] + ny * off];
    this.line([[p1[0] + nx * 8 * sg, p1[1] + ny * 8 * sg], [a[0] + nx * 14 * sg, a[1] + ny * 14 * sg]], {
      w: this.LW.hair,
      u: Math.min(1, u * 2),
      nib: false,
    });
    this.line([[p2[0] + nx * 8 * sg, p2[1] + ny * 8 * sg], [b[0] + nx * 14 * sg, b[1] + ny * 14 * sg]], {
      w: this.LW.hair,
      u: Math.min(1, u * 2),
      nib: false,
    });
    const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const uu = clamp(u * 1.4 - 0.2, 0, 1);
    if (uu > 0) {
      const h = uu / 2;
      this.line([mid, [mid[0] - tx * L * h, mid[1] - ty * L * h]], { w: this.LW.hair, nib: false });
      this.line([mid, [mid[0] + tx * L * h, mid[1] + ty * L * h]], { w: this.LW.hair, nib: false });
      if (uu >= 1) {
        const arr = (p: [number, number], dir: [number, number]) => {
          const nxx = -dir[1], nyy = dir[0];
          this.fillV([p, [p[0] + dir[0] * 16 + nxx * 5, p[1] + dir[1] * 16 + nyy * 5], [p[0] + dir[0] * 16 - nxx * 5, p[1] + dir[1] * 16 - nyy * 5]], 1);
        };
        arr(a, [tx, ty]);
        arr(b, [-tx, -ty]);
      }
    }
    if (label && u > 0.55) {
      let ang = Math.atan2(ty, tx);
      if (ang > Math.PI / 2 + 0.01) ang -= Math.PI;
      if (ang < -Math.PI / 2 - 0.01) ang += Math.PI;
      const up = [Math.sin(ang), -Math.cos(ang)];
      this.text(label, mid[0] + up[0]! * 14, mid[1] + up[1]! * 14, {
        size: 25,
        font: LEMO_FONT.mono,
        align: "center",
        rot: ang,
        u: clamp((u - 0.55) / 0.45, 0, 1),
        nib: false,
      });
    }
  }

  balloon(from: [number, number], to: [number, number], num: number, label: string, u = 1) {
    if (u <= 0) return;
    const r = 21;
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const L = Math.hypot(dx, dy) || 1;
    const end: [number, number] = [to[0] - (dx / L) * r, to[1] - (dy / L) * r];
    this.line([from, end], { w: this.LW.hair, u: Math.min(1, u * 1.6), nib: false });
    const dot = this.S(from[0], from[1]);
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.fillStyle = "#fff";
    this.g.beginPath();
    this.g.arc(dot[0], dot[1], this.lw(3.4), 0, TAU);
    this.g.fill();
    if (u > 0.45) {
      const uu = clamp((u - 0.45) / 0.55, 0, 1);
      this.knock(this.circ(to[0], to[1], r, 28));
      this.line(this.circ(to[0], to[1], r, 36, -Math.PI / 2, -Math.PI / 2 + TAU), { w: this.LW.thin, u: uu, nib: false });
      if (uu > 0.4) {
        this.text(String(num), to[0], to[1] + r * 0.36, { size: r * 1.0, font: LEMO_FONT.tech, weight: 700, align: "center", u: 1, nib: false });
      }
      if (label && uu > 0.55) {
        const side = to[0] >= from[0] ? 1 : -1;
        this.text(label, to[0] + side * (r + 12), to[1] + 8, {
          size: 24,
          font: LEMO_FONT.hand,
          align: side > 0 ? "left" : "right",
          u: clamp((uu - 0.55) / 0.45, 0, 1),
          nib: false,
        });
      }
    }
  }

  renderNibs(alpha = 1) {
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    for (const [x, y, d] of this.nibsList) {
      const [sx, sy] = this.S(x, y, d);
      const gr = this.g.createRadialGradient(sx, sy, 0, sx, sy, 18 * this.zp);
      gr.addColorStop(0, `rgba(255,255,255,${alpha})`);
      gr.addColorStop(0.28, `rgba(255,255,255,${0.5 * alpha})`);
      gr.addColorStop(1, "rgba(255,255,255,0)");
      this.g.fillStyle = gr;
      this.g.fillRect(sx - 22 * this.zp, sy - 22 * this.zp, 44 * this.zp, 44 * this.zp);
    }
    this.nibsList.length = 0;
  }

  stamp(x: number, y: number, line1: string, line2: string, u: number, rot = -0.1) {
    if (u <= 0) return;
    this.f.save();
    this.f.globalCompositeOperation = "lighter";
    this.camMatrix(this.f, x, y, rot);
    this.f.fillStyle = `rgba(0,0,255,${0.95 * u})`;
    this.f.strokeStyle = `rgba(0,0,255,${0.98 * u})`;
    this.f.lineWidth = 6.5;
    this.f.strokeRect(-245, -66, 490, 132);
    this.f.lineWidth = 2.8;
    this.f.strokeRect(-233, -54, 466, 108);
    this.f.font = `700 38px ${LEMO_FONT.tech}`;
    this.f.textAlign = "center";
    this.f.textBaseline = "middle";
    this.f.fillText(line1, 0, -13);
    this.f.font = `500 20px ${LEMO_FONT.mono}`;
    this.f.fillText(line2, 0, 28);
    this.f.setTransform(1, 0, 0, 1, 0, 0);
    this.f.restore();
  }

  composite(seed = 13, fade = 0) {
    this.compositor?.({ cam: this.cam, seed, fade });
  }
}
