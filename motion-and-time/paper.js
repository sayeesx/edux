// WebGL2 Cyanotype Blueprint Compositor for "Motion & Time"
// Procedural Prussian blue sheet in sheet coordinates (always crisp at any zoom)
// + ink buffer (R = white line exposure), fx buffer (R = shadow, G = wetness, B = red rubber stamp)
// + ov buffer (premultiplied RGBA: Blueprint note subtitles & Line-Art Cutaway inspection plate)

const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D ink, fx, ov;
uniform vec2 res, sheet;
uniform vec4 cam;   // cx, cy, zoom, rot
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
  for(int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; }
  return s;
}
vec2 toSheet(vec2 s){
  vec2 d = (s - res * .5) / cam.z;
  float c = cos(-cam.w), si = sin(-cam.w);
  return vec2(c * d.x - si * d.y, si * d.x + c * d.y) + cam.xy;
}
vec3 paper(vec2 p){
  float n1 = fbm(p / 760.);
  float n2 = fbm(vec2(p.x / 1500., p.y / 70.) + 3.);
  float n3 = fbm(p / 190. + 9.);
  vec3 dark = vec3(.086, .188, .405), light = vec3(.160, .338, .635); // Prussian cyanotype
  float m = clamp(.12 + .92 * (n1 - .25) + .22 * (n2 - .5) + .14 * (n3 - .5) + .16 * (p.x / sheet.x), 0., 1.);
  vec3 c = mix(dark, light, m);
  // Subtle blueprint coordinate grid etched into paper
  vec2 gp = abs(fract(p / 100. + .5) - .5) * 100.;
  float grid = 1. - smoothstep(0., 1.1 / max(cam.z, .25), min(gp.x, gp.y));
  c = mix(c, c * 1.12 + vec3(.03, .05, .08), grid * .22);
  // Paper fibres
  float fib = vn(p * .55) * .5 + vn(p * 1.7) * .5;
  c *= .955 + .075 * fib;
  float fl = smoothstep(.93, 1., vn(vec2(p.x * .02 + p.y * .07, p.y * .9 - p.x * .3) * .35));
  c = mix(c, c * 1.12 + .02, fl * .32);
  // Cross fold creases
  float fx0 = p.x - sheet.x * .5 - 5. * (vn(vec2(p.y * .01, 2.)) - .5);
  float fy0 = p.y - sheet.y * .5 - 5. * (vn(vec2(p.x * .01, 5.)) - .5);
  float cx = exp(-fx0 * fx0 / 20.), cy = exp(-fy0 * fy0 / 20.);
  float sx = smoothstep(-14., 0., fx0) - smoothstep(0., 14., fx0);
  c *= 1. + .055 * sign(fx0) * (1. - abs(sx)) * exp(-fx0 * fx0 / 260.) + .045 * sign(fy0) * exp(-fy0 * fy0 / 260.);
  float wear = (cx + cy) * smoothstep(.45, .8, fbm(p / 9.));
  c = mix(c, vec3(.55, .66, .82), clamp(wear * .48, 0., .55));
  // Sun-bleached sheet edges
  float e = min(min(p.x, sheet.x - p.x), min(p.y, sheet.y - p.y));
  float bl = smoothstep(82., 0., e + 65. * (fbm(p / 60.) - .5));
  c = mix(c, vec3(.48, .60, .78), bl * .72);
  float cor = smoothstep(240., 0., length(min(p, sheet - p)) + 80. * (fbm(p / 40.) - .5));
  c = mix(c, vec3(.56, .66, .82), cor * .45);
  // Small specks
  float sp = smoothstep(.985, 1., vn(p / 14. + 40.));
  c *= 1. - .16 * sp;
  return c;
}

void main(){
  vec2 s = vec2(uv.x, 1. - uv.y) * res;
  vec2 p = toSheet(s);
  vec2 tuv = vec2(uv.x, uv.y);
  vec4 F = texture(fx, tuv);
  vec4 Fb = textureLod(fx, tuv, 3.);
  float inside = step(0., p.x) * step(p.x, sheet.x) * step(0., p.y) * step(p.y, sheet.y);
  // Dark drafting table cloth
  vec3 deskC = vec3(.052, .066, .086) * (.90 + .20 * fbm(p / 30.));
  vec3 col = deskC;
  // Sheet drop shadow on drafting desk
  vec2 sp2 = p - vec2(12., 18.);
  float shadowIn = step(0., sp2.x) * step(sp2.x, sheet.x) * step(0., sp2.y) * step(sp2.y, sheet.y);
  col *= 1. - .58 * shadowIn * (1. - inside);
  if (inside > .5) {
    vec3 pc = paper(p);
    float L0 = texture(ink, tuv).r;
    float L1 = textureLod(ink, tuv, 1.5).r;
    float L2 = textureLod(ink, tuv, 2.7).r;
    float grainK = .82 + .18 * smoothstep(.2, .8, vn(p * .9 + 3.));
    float L = clamp(L0 * grainK + L1 * .17 + L2 * .09, 0., 1.);
    vec3 lineC = vec3(.906, .942, .976);
    pc = mix(pc, lineC, L * .96);
    col = pc;
  }
  // Cast shadows (from lifted cutaway plate or nib)
  col *= 1. - .58 * clamp(Fb.r * .5 + F.r * .5, 0., 1.);
  // Rubber stamp ink (red #C23B2E with stamp grain)
  float st = F.b;
  if (st > .001) {
    float holes = smoothstep(.10, .42, vn(p * .45 + 11.) * .6 + fbm(p / 6.) * .6);
    vec3 red = vec3(.78, .22, .16);
    col = mix(col, red * (.86 + .18 * fbm(p / 20.)), clamp(st * holes * 1.08, 0., .94));
  }
  // Subtle lens vignette
  vec2 q = uv - .5;
  col *= 1. - .18 * dot(q, q) * 2.2;
  // Overlay canvas (premultiplied alpha: subtitles + Line-Art Cutaway plate)
  vec4 O = texture(ov, tuv);
  col = col * (1. - O.a) + O.rgb;
  col *= 1. - fade;
  o = vec4(col, 1.);
}`;

export function makePaper(canvas, W, H) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('WebGL2 unavailable');
  const sh = (t, s) => {
    const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
    return x;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = (unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const tInk = tex(0), tFx = tex(1), tOv = tex(2);
  const U = n => gl.getUniformLocation(pr, n);
  gl.uniform1i(U('ink'), 0); gl.uniform1i(U('fx'), 1); gl.uniform1i(U('ov'), 2);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  return (inkC, fxC, ovC, o) => {
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tInk);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, inkC); gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tFx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fxC); gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tOv);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ovC);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform2f(U('res'), W, H);
    gl.uniform2f(U('sheet'), o.sheet[0], o.sheet[1]);
    gl.uniform4f(U('cam'), o.cam.x, o.cam.y, o.cam.z, o.cam.r || 0);
    gl.uniform1f(U('seed'), o.seed ?? 13);
    gl.uniform1f(U('fade'), o.fade ?? 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
