/**
 * Lemo-Opuscar "3D & Miniature" Real-Time Three.js Engine for EduX
 * Implements:
 *  - Glass Product Render studio (strip-light PMREM, transmissive polycarbonate switch, coil helix, gold leaf, floor caustics)
 *  - Brick Toy bench (warm oak desk surface, matte studded baseplate, glossy ABS primaries, 12fps stepped arcs)
 *  - Tilt-Shift Miniature cityscape (48 deg high vantage, sunny blue shadows, WebGL shader blur-band post-pass)
 *  - Memphis Diorama cutaway (warm #FFFCF6 ground, deep indigo #25214A ink edges, purple halftone shadow floor, hatched cut faces)
 */
import * as THREE from "three";

export const MK_STAGE_W = 1920;
export const MK_STAGE_H = 1080;

export const MK_FONT = {
  sans: '"IBMPlexSans", system-ui, sans-serif',
  toy: '"Fredoka", "IBMPlexSans", sans-serif',
  display: '"Lilita One", "Fredoka", sans-serif',
  mono: '"IBMPlexMono", ui-monospace, monospace',
  hand: '"ArchitectsDaughter", "Fredoka", cursive',
};

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const eo = (u: number) => 1 - Math.pow(1 - clamp(u), 3);
export const eio = (u: number) => {
  const x = clamp(u);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const backOut = (u: number, s = 1.7) => {
  const x = clamp(u) - 1;
  return 1 + x * x * ((s + 1) * x + s);
};
export const seg = (t: number, a: number, b: number, ease = eo) =>
  ease((t - a) / Math.max(0.001, b - a));
export const stepFps = (t: number, fps = 12) => Math.floor(t * fps) / fps;

/** Helical 3D curve for a realistic compression coil spring. */
class HelixCurve extends THREE.Curve<THREE.Vector3> {
  private radius: number;
  private height: number;
  private turns: number;

  constructor(radius = 0.23, height = 1.0, turns = 7.5) {
    super();
    this.radius = radius;
    this.height = height;
    this.turns = turns;
  }

  override getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const angle = t * Math.PI * 2 * this.turns;
    const x = Math.cos(angle) * this.radius;
    const z = Math.sin(angle) * this.radius;
    const y = (t - 0.5) * this.height;
    return optionalTarget.set(x, y, z);
  }
}

export interface SwitchRig {
  root: THREE.Group;
  keycap: THREE.Group;
  topHousing: THREE.Group;
  stem: THREE.Group;
  clickJacket: THREE.Mesh;
  spring: THREE.Mesh;
  leafFixed: THREE.Mesh;
  leafMove: THREE.Group;
  bottomHousing: THREE.Group;
  ledLightBar: THREE.Mesh;
  diode: THREE.Group;
  causticRing: THREE.Mesh | null;
  setState: (opts: {
    travel01: number;
    explode01: number;
    xray?: boolean;
    actuatedPulse?: number;
    showKeycap?: boolean;
    stemType?: "linear" | "tactile" | "clicky";
    showDiode?: boolean;
  }) => void;
}

/** Generate crisp procedural section-hatching texture for Memphis cutaway faces. */
export function makeHatchTexture(bgHex: string, lineHex = "#25214A"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = lineHex;
  g.lineWidth = 3;
  g.globalAlpha = 0.35;
  for (let i = -64; i < 128; i += 12) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 64, 64);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  return tex;
}

/** Generate subtle Memphis dot/terrazzo/wood CanvasTexture. */
export function makeWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#D8B88C";
  g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    const shade = Math.sin(y * 0.08) * 10 + Math.sin(y * 0.27) * 5;
    g.fillStyle = `rgba(120, 76, 36, ${clamp(0.05 + shade * 0.002, 0.02, 0.14)})`;
    g.fillRect(0, y, 512, 2);
  }
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = "rgba(95, 58, 22, 0.07)";
    g.fillRect(x, 0, 2, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function makeHalftoneFloorTexture(baseHex = "#EAE1EE", dotHex = "#9F8CC2"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = dotHex;
  g.globalAlpha = 0.28;
  for (let y = 8; y < 64; y += 16) {
    for (let x = 8; x < 64; x += 16) {
      g.beginPath();
      g.arc(x + ((y / 16) % 2 ? 4 : 0), y, 2.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}

/** Add deep indigo ink edges onto Memphis Diorama boxes/meshes. */
export function addInkEdges(mesh: THREE.Mesh, hex = 0x25214a, threshold = 22) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9 })
  );
  mesh.add(line);
  return line;
}

/** Build Strip-Light Studio PMREM environment (`glass-product` STYLE.md §2). */
export function buildGlassStripEnvironment(
  renderer: THREE.WebGLRenderer,
  accentHex = 0x38bdf8
): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x03050a);

  const mkStrip = (w: number, h: number, color: number, intensity: number, pos: [number, number, number], lookAtZero = true) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos);
    if (lookAtZero) m.lookAt(0, 0, 0);
    envScene.add(m);
  };

  // Tall side rim strips for sharp glass silhouettes + far horizon rim + overhead softbox + accent card
  mkStrip(3.2, 16, 0xffffff, 4.5, [-9, 2.5, -5]);
  mkStrip(3.2, 16, 0xdbeafe, 4.2, [9, 2.5, -5]);
  mkStrip(18, 2.6, 0xf8fafc, 2.4, [0, 3, -12]);
  mkStrip(12, 8, 0xffffff, 2.0, [0, 11, 2]);
  mkStrip(5.5, 9, accentHex, 2.6, [6.5, -1.5, 6.5]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.01);
  pmrem.dispose();
  return rt.texture;
}

/**
 * Procedural MX-style Mechanical Switch 3D assembly.
 * Real scale ~1.45 units wide × 1.55 units tall so camera framing and exploded parts look macro-sharp.
 */
export function buildSwitch3D(opts: {
  stemColor?: number;
  stemType?: "linear" | "tactile" | "clicky";
  mode?: "glass" | "brick" | "memphis";
  keycapColor?: number;
  accentColor?: number;
  withCausticFloor?: boolean;
}): SwitchRig {
  const mode = opts.mode ?? "glass";
  const stemColor = opts.stemColor ?? 0xff4d1a;
  const keycapColor = opts.keycapColor ?? (mode === "brick" ? 0xf2f2ee : 0x1c2536);
  const accentColor = opts.accentColor ?? 0x38bdf8;
  const root = new THREE.Group();

  // Materials tuned strictly per Lemo-Opuscar 3D & Miniature style rules
  const topHousingMat =
    mode === "glass"
      ? new THREE.MeshPhysicalMaterial({
          color: 0xeaf6ff,
          transmission: 0.9,
          opacity: 1,
          transparent: true,
          roughness: 0.06,
          ior: 1.5,
          thickness: 0.75,
          reflectivity: 0.9,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshPhysicalMaterial({
          color: mode === "memphis" ? 0x5cc8ff : 0xf2f2ee,
          roughness: 0.28,
          clearcoat: mode === "brick" ? 0.85 : 0,
          clearcoatRoughness: 0.07,
          transparent: mode !== "memphis",
          opacity: mode === "brick" ? 0.52 : 1,
        });

  const bottomHousingMat =
    mode === "glass"
      ? new THREE.MeshPhysicalMaterial({
          color: 0x1e293b,
          transmission: 0.42,
          transparent: true,
          roughness: 0.36,
          ior: 1.48,
          thickness: 0.65,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          color: mode === "memphis" ? 0x25214a : 0x1b2a34,
          roughness: 0.48,
          metalness: 0.05,
        });

  const stemMat = new THREE.MeshPhysicalMaterial({
    color: stemColor,
    roughness: mode === "brick" ? 0.17 : 0.26,
    clearcoat: mode === "memphis" ? 0 : 0.85,
    clearcoatRoughness: 0.08,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b942,
    metalness: 0.88,
    roughness: 0.2,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    metalness: 0.85,
    roughness: 0.24,
  });

  const capMat = new THREE.MeshPhysicalMaterial({
    color: keycapColor,
    roughness: mode === "glass" ? 0.24 : 0.18,
    clearcoat: mode === "memphis" ? 0 : 0.82,
    clearcoatRoughness: 0.07,
    transmission: mode === "glass" ? 0.55 : 0,
    transparent: mode === "glass",
    opacity: 1,
    thickness: 0.45,
  });

  // 1. Keycap Group (sculpted trapezoidal shell + center stem collar)
  const keycap = new THREE.Group();
  const capBodyGeo = new THREE.CylinderGeometry(0.66, 0.92, 0.72, 4, 1);
  capBodyGeo.rotateY(Math.PI / 4);
  const capBody = new THREE.Mesh(capBodyGeo, capMat);
  capBody.castShadow = true;
  capBody.receiveShadow = true;
  if (mode === "memphis") addInkEdges(capBody);
  keycap.add(capBody);

  // Inner cross stem mount ring on keycap underside
  const capDish = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.06, 0.74),
    new THREE.MeshStandardMaterial({
      color: mode === "glass" ? 0x0f172a : keycapColor,
      roughness: 0.35,
    })
  );
  capDish.position.y = 0.34;
  keycap.add(capDish);

  // 2. Top Housing (sloped collar with central square chimney)
  const topHousing = new THREE.Group();
  const topSkirtGeo = new THREE.CylinderGeometry(0.68, 0.9, 0.56, 4);
  topSkirtGeo.rotateY(Math.PI / 4);
  const topSkirt = new THREE.Mesh(topSkirtGeo, topHousingMat);
  topSkirt.castShadow = true;
  if (mode === "memphis") addInkEdges(topSkirt);
  topHousing.add(topSkirt);

  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.72), topHousingMat);
  chimneyRim.position.y = 0.29;
  topHousing.add(chimneyRim);

  // 3. Cross-Stem Slider
  const stem = new THREE.Group();
  const stemCore = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.56), stemMat);
  stemCore.castShadow = true;
  if (mode === "memphis") addInkEdges(stemCore);
  stem.add(stemCore);

  // Plus-shaped (+) MX mount post
  const crossX = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.11), stemMat);
  crossX.position.y = 0.39;
  const crossZ = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.38), stemMat);
  crossZ.position.y = 0.39;
  stem.add(crossX, crossZ);

  // Bottom guide pole
  const guidePole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.52, 16), stemMat);
  guidePole.position.y = -0.45;
  stem.add(guidePole);

  // Stem contact legs (facing +x/+z contact leaf)
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.08), stemMat);
  legL.position.set(0.24, -0.35, -0.13);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.08), stemMat);
  legR.position.set(0.24, -0.35, 0.13);
  stem.add(legL, legR);

  // Secondary Click-Jacket collar (for clicky switches)
  const clickJacket = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.16, 0.62),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, clearcoat: 0.8 })
  );
  clickJacket.position.y = -0.12;
  clickJacket.visible = (opts.stemType ?? "linear") === "clicky";
  stem.add(clickJacket);

  // 4. Helical Coil Spring
  const springGeo = new THREE.TubeGeometry(new HelixCurve(0.2, 0.92, 7.5), 96, 0.024, 8, false);
  const spring = new THREE.Mesh(springGeo, goldMat);
  spring.castShadow = true;

  // 5. Contact Leaf Pair (Fixed blade + hinged Spring blade + gold crosspoints)
  const leafFixed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.34), copperMat);
  leafFixed.position.set(0.45, -0.12, 0);
  const dotFixed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), goldMat);
  dotFixed.position.set(-0.03, 0.12, 0);
  leafFixed.add(dotFixed);

  const leafMove = new THREE.Group();
  leafMove.position.set(0.32, -0.46, 0);
  const bladeMove = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, 0.28), goldMat);
  bladeMove.position.y = 0.34;
  const dotMove = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), goldMat);
  dotMove.position.set(0.03, 0.56, 0);
  leafMove.add(bladeMove, dotMove);

  // 6. Bottom Housing + 2 Metal PCB Pins + SMD RGB LED bar
  const bottomHousing = new THREE.Group();
  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.58, 1.38), bottomHousingMat);
  baseBox.castShadow = true;
  baseBox.receiveShadow = true;
  if (mode === "memphis") addInkEdges(baseBox);
  bottomHousing.add(baseBox);

  const centerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 18), bottomHousingMat);
  centerCollar.position.y = -0.34;
  const pin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 10), goldMat);
  pin1.position.set(0.38, -0.45, -0.22);
  const pin2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 10), goldMat);
  pin2.position.set(0.45, -0.45, 0.22);
  bottomHousing.add(centerCollar, pin1, pin2);

  const ledMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  const ledLightBar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.72), ledMat);
  ledLightBar.position.set(-0.36, 0.25, 0);
  bottomHousing.add(ledLightBar);

  // 7. Miniature 1N4148 Diode beside bottom pin
  const diode = new THREE.Group();
  diode.position.set(0.86, -0.24, 0.15);
  const diodeGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.34, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xf97316, transmission: 0.55, roughness: 0.1 })
  );
  diodeGlass.rotation.z = Math.PI / 2;
  const diodeBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.08, 14),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  diodeBand.rotation.z = Math.PI / 2;
  diodeBand.position.x = 0.11;
  diode.add(diodeGlass, diodeBand);

  // Optional caustic floor ring (glass-product STYLE.md §2, §8)
  let causticRing: THREE.Mesh | null = null;
  if (opts.withCausticFloor) {
    causticRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.35, 48),
      new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    causticRing.rotation.x = -Math.PI / 2;
    causticRing.position.y = -0.68;
    root.add(causticRing);
  }

  root.add(bottomHousing, leafFixed, leafMove, spring, stem, topHousing, keycap, diode);

  const setState: SwitchRig["setState"] = ({
    travel01,
    explode01,
    xray = false,
    actuatedPulse = 0,
    showKeycap = true,
    stemType = opts.stemType ?? "linear",
    showDiode = false,
  }) => {
    const tr = clamp(travel01, 0, 1);
    const ex = clamp(explode01, 0, 1);
    const stroke = tr * 0.42; // 4.0 mm scaled cleanly

    keycap.visible = showKeycap;
    keycap.position.y = 1.18 - stroke + ex * 1.95;
    keycap.rotation.y = ex * 0.18;

    topHousing.position.y = 0.45 + ex * 1.05;
    topHousing.visible = !xray || ex > 0.05;
    if (mode === "glass") {
      topHousingMat.opacity = xray ? 0.16 : 1;
    }

    stem.position.y = 0.36 - stroke + ex * 0.48;
    clickJacket.visible = stemType === "clicky";
    if (stemType === "clicky") {
      // Snap jacket downward sharply past 0.5 travel (actuation click)
      const jacketSnap = tr > 0.52 ? -0.14 : 0;
      clickJacket.position.y = -0.12 + jacketSnap;
    }

    // Spring compresses between bottom floor (-0.24) and stem bottom
    const springScaleY = Math.max(0.46, 1 - tr * 0.44);
    spring.scale.set(1, springScaleY, 1);
    spring.position.y = -0.12 - (1 - springScaleY) * 0.32 - ex * 0.12;

    // Contact leaf opens when stem is resting up, snaps closed onto fixed blade >= 0.50 (2.0 mm)!
    const leafOpenAngle = tr < 0.5 ? (1 - tr / 0.5) * 0.14 + 0.04 : 0.0;
    leafMove.rotation.z = leafOpenAngle;
    leafMove.position.set(0.32 + ex * 0.25, -0.46 - ex * 0.2, 0);
    leafFixed.position.set(0.45 + ex * 0.32, -0.12 - ex * 0.2, 0);

    bottomHousing.position.y = -0.16 - ex * 0.72;
    diode.visible = showDiode;

    // Glowing LED comet-pulse on actuation
    const glow = tr >= 0.5 ? 2.4 + Math.sin(actuatedPulse * 8) * 0.6 : 0.35;
    ledMat.emissiveIntensity = glow;

    if (causticRing) {
      const m = causticRing.material as THREE.MeshBasicMaterial;
      m.opacity = tr >= 0.5 ? clamp(0.48 * (1 - ex) * (0.7 + 0.3 * Math.sin(actuatedPulse * 5))) : 0.06;
      const sc = 0.85 + (tr >= 0.5 ? 0.35 : 0);
      causticRing.scale.set(sc, sc, 1);
    }
  };

  setState({ travel01: 0, explode01: 0 });
  return {
    root,
    keycap,
    topHousing,
    stem,
    clickJacket,
    spring,
    leafFixed,
    leafMove,
    bottomHousing,
    ledLightBar,
    diode,
    causticRing,
    setState,
  };
}

/** Draw HUD subtitles cleanly on the crisp native 2D canvas overlay. */
export function drawHudSubtitle(
  ov: CanvasRenderingContext2D,
  text: string,
  style: "glass" | "brick" | "tilt" | "memphis",
  alpha = 1,
  badgeText?: string
) {
  if (!text || alpha <= 0.02) return;
  ov.save();
  ov.globalAlpha = clamp(alpha);

  const font =
    style === "brick" || style === "memphis"
      ? `500 30px ${MK_FONT.toy}`
      : `400 30px ${MK_FONT.sans}`;
  ov.font = font;

  // Word-wrap up to 2 crisp lines
  const maxTextW = 1220;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const nxt = cur ? `${cur} ${w}` : w;
    if (ov.measureText(nxt).width > maxTextW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = nxt;
  }
  if (cur) lines.push(cur);
  const shown = lines.slice(0, 2);

  const widest = Math.max(...shown.map((l) => ov.measureText(l).width), 280);
  const pillW = Math.min(1380, widest + (style === "brick" ? 116 : 84));
  const pillH = shown.length * 40 + 30;
  const x = (MK_STAGE_W - pillW) / 2;
  const y = MK_STAGE_H - pillH - 36;

  if (style === "glass") {
    // Frosted glass bar with thin cool rim + cyan top accent hair-line
    ov.fillStyle = "rgba(10, 16, 30, 0.78)";
    roundRectPath(ov, x, y, pillW, pillH, 18);
    ov.fill();
    ov.strokeStyle = "rgba(226, 238, 255, 0.25)";
    ov.lineWidth = 1.5;
    ov.stroke();
    ov.fillStyle = "#38BDF8";
    ov.fillRect(x + 24, y, pillW - 48, 2.5);
    ov.fillStyle = "#F8FAFC";
  } else if (style === "brick") {
    // Toy rounded dark-slate pill with red brick stud icon beside it
    ov.fillStyle = "rgba(27, 42, 52, 0.92)";
    roundRectPath(ov, x, y, pillW, pillH, 24);
    ov.fill();
    ov.strokeStyle = "rgba(242, 205, 55, 0.55)";
    ov.lineWidth = 2;
    ov.stroke();
    // Little brick icon
    ov.fillStyle = "#C91A09";
    roundRectPath(ov, x + 22, y + pillH / 2 - 12, 30, 24, 5);
    ov.fill();
    ov.fillStyle = "#EF4444";
    ov.fillRect(x + 27, y + pillH / 2 - 17, 8, 5);
    ov.fillRect(x + 39, y + pillH / 2 - 17, 8, 5);
    ov.fillStyle = "#F8FAFC";
  } else if (style === "tilt") {
    // Highway signage panel sitting in the lower blur strip
    ov.fillStyle = "rgba(15, 23, 42, 0.88)";
    roundRectPath(ov, x, y, pillW, pillH, 12);
    ov.fill();
    ov.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ov.lineWidth = 2;
    ov.stroke();
    ov.fillStyle = "#FDE047";
    ov.fillRect(x + 12, y + 10, 8, pillH - 20);
    ov.fillStyle = "#FFFFFF";
  } else {
    // Memphis warm white bottom strip with deep indigo ink border
    ov.fillStyle = "#FFFCF6";
    roundRectPath(ov, x, y, pillW, pillH, 16);
    ov.fill();
    ov.strokeStyle = "#25214A";
    ov.lineWidth = 2.6;
    ov.stroke();
    // Three signature Memphis marks (dot, triangle, zigzag)
    ov.fillStyle = "#FFD234";
    ov.beginPath();
    ov.arc(x + 28, y + pillH / 2, 7, 0, Math.PI * 2);
    ov.fill();
    ov.fillStyle = "#FF7EB3";
    ov.beginPath();
    ov.moveTo(x + 48, y + pillH / 2 - 7);
    ov.lineTo(x + 41, y + pillH / 2 + 7);
    ov.lineTo(x + 55, y + pillH / 2 + 7);
    ov.closePath();
    ov.fill();
    ov.fillStyle = "#25214A";
  }

  ov.textAlign = "center";
  ov.textBaseline = "middle";
  const textCenterX = MK_STAGE_W / 2 + (style === "brick" || style === "memphis" ? 18 : 0);
  shown.forEach((line, idx) => {
    const ly = y + pillH / 2 + (idx - (shown.length - 1) / 2) * 38;
    ov.fillText(line, textCenterX, ly);
  });

  if (badgeText) {
    ov.font = `600 18px ${MK_FONT.mono}`;
    ov.fillStyle = style === "memphis" ? "#2F5BFF" : "#38BDF8";
    ov.textAlign = "right";
    ov.fillText(badgeText, MK_STAGE_W - 46, 46);
  }
  ov.restore();
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Synthesize crisp zero-dependency WebAudio switch acoustics on direct user click. */
let sharedAudioCtx: AudioContext | null = null;
export function playMechanicalSwitchSound(kind: "linear" | "tactile" | "clicky" | "thock" | "clack") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtor();
    if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume();
    const ctx = sharedAudioCtx;
    const now = ctx.currentTime;

    // 1. Short bottom-out thump (filtered sine sweep)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === "clack" ? "triangle" : "sine";
    const startFreq = kind === "thock" ? 210 : kind === "clack" ? 420 : kind === "clicky" ? 360 : 270;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);

    // 2. Crisp plastic click transient for Clicky & Tactile stems
    if (kind === "clicky" || kind === "tactile" || kind === "clack") {
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = "square";
      clickOsc.frequency.setValueAtTime(kind === "clicky" ? 2850 : 1450, now);
      clickOsc.frequency.exponentialRampToValueAtTime(620, now + 0.018);
      clickGain.gain.setValueAtTime(kind === "clicky" ? 0.14 : 0.06, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
      clickOsc.connect(clickGain).connect(ctx.destination);
      clickOsc.start(now);
      clickOsc.stop(now + 0.025);
    }
  } catch {
    // Ignore blocked audio contexts cleanly
  }
}
