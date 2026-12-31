"use client";

/**
 * Real-Time Lemo-Opuscar "3D & Miniature" Stage for EduX (1920x1080 Three.js WebGL + native 2D HUD overlay).
 * Renders all Mechanical Keyboard story, concept, application, and recap scenes deterministically from `(sceneKey, t, speechSec)`.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  MK_FONT,
  MK_STAGE_H,
  MK_STAGE_W,
  addInkEdges,
  backOut,
  buildGlassStripEnvironment,
  buildSwitch3D,
  clamp,
  drawHudSubtitle,
  eio,
  eo,
  lerp,
  makeHalftoneFloorTexture,
  makeHatchTexture,
  makeWoodTexture,
  roundRectPath,
  seg,
  stepFps,
  type SwitchRig,
} from "./threeMiniatureEngine";

interface Props {
  sceneKey: string;
  headline: string;
  eyebrow: string;
  sub: string;
  narration: string;
  t: number;
  speechSec: number;
}

type WorldTheme = "glass" | "brick" | "tilt" | "memphis";

function getThemeForScene(sceneKey: string): WorldTheme {
  if (sceneKey.startsWith("mk-2-")) return "brick";
  if (sceneKey.startsWith("mk-3-")) return "tilt";
  if (sceneKey.startsWith("mk-4-")) return "memphis";
  return "glass";
}

function splitCaptionSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const MechKbdStageScene: React.FC<Props> = ({
  sceneKey,
  headline,
  eyebrow,
  sub,
  narration,
  t,
  speechSec,
}) => {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ovCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const blurBufferRef = useRef<HTMLCanvasElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

  const sentences = useMemo(() => splitCaptionSentences(narration), [narration]);

  useEffect(() => {
    let alive = true;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (alive) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }
    return () => {
      alive = false;
    };
  }, []);

  // Dedicated Three.js WebGL context + miniature rigs initialized once per stage scene mount
  const rigRef = useRef<{
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    glassScene: THREE.Scene;
    glassSwitch: SwitchRig;
    mcuChip: THREE.Group;
    hidPackets: THREE.Mesh[];
    brickScene: THREE.Scene;
    brickSwitches: SwitchRig[];
    tiltScene: THREE.Scene;
    tiltSwitches: SwitchRig[];
    tiltTracesH: THREE.Mesh[];
    tiltTracesV: THREE.Mesh[];
    memphisScene: THREE.Scene;
    memphisLayers: Array<{ group: THREE.Group; name: string; color: string; yBase: number }>;
    memphisSpacebar: THREE.Group;
    memphisWire: THREE.Group;
    dispose: () => void;
  } | null>(null);

  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    if (!glCanvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(MK_STAGE_W, MK_STAGE_H, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;

    const camera = new THREE.PerspectiveCamera(32, MK_STAGE_W / MK_STAGE_H, 0.2, 80);

    // =========================================================================
    // WORLD 1 & 5: GLASS PRODUCT RENDER STUDIO
    // =========================================================================
    const glassScene = new THREE.Scene();
    glassScene.background = new THREE.Color(0x04070f);
    const glassEnv = buildGlassStripEnvironment(renderer, 0x38bdf8);
    glassScene.environment = glassEnv;

    const glassKeyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    glassKeyLight.position.set(4, 7, 5);
    glassScene.add(glassKeyLight);
    const glassRimLight = new THREE.SpotLight(0x38bdf8, 8, 25, 0.65, 0.7);
    glassRimLight.position.set(-5, 3, -5);
    glassScene.add(glassRimLight);

    const glassFloor = new THREE.Mesh(
      new THREE.CircleGeometry(9, 64),
      new THREE.MeshStandardMaterial({ color: 0x050914, roughness: 0.14, metalness: 0.75 })
    );
    glassFloor.rotation.x = -Math.PI / 2;
    glassFloor.position.y = -0.72;
    glassScene.add(glassFloor);

    const glassSwitch = buildSwitch3D({
      mode: "glass",
      stemColor: 0xff4d1a,
      keycapColor: 0x1e293b,
      accentColor: 0x38bdf8,
      withCausticFloor: true,
    });
    glassScene.add(glassSwitch.root);

    // MCU chip & HID cable path for Lesson 5 scenes
    const mcuChip = new THREE.Group();
    mcuChip.position.set(2.35, -0.52, -0.2);
    const pcbStrip = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.16, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.4 })
    );
    pcbStrip.position.set(-1.3, -0.1, 0);
    const mcuBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.18, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25, metalness: 0.6 })
    );
    const mcuTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.04, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.8 })
    );
    mcuTrim.position.y = 0.1;
    mcuChip.add(pcbStrip, mcuBody, mcuTrim);
    glassScene.add(mcuChip);

    const hidPackets: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.08, 0.28, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 2.5 })
      );
      p.rotation.z = Math.PI / 2;
      p.position.set(1.2 + i * 0.9, -0.45, 0);
      glassScene.add(p);
      hidPackets.push(p);
    }

    // =========================================================================
    // WORLD 2: BRICK TOY BENCH (Warm Oak Desk + Studded Baseplate + 3 ABS Switches)
    // =========================================================================
    const brickScene = new THREE.Scene();
    brickScene.background = new THREE.Color(0xeef2f7);

    const brickHemi = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.85);
    brickScene.add(brickHemi);
    const brickSun = new THREE.DirectionalLight(0xfffbeb, 1.85);
    brickSun.position.set(5, 8, 5);
    brickSun.castShadow = true;
    brickSun.shadow.mapSize.set(1024, 1024);
    brickScene.add(brickSun);

    const oakTex = makeWoodTexture();
    const oakDesk = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.4, 10),
      new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.65 })
    );
    oakDesk.position.y = -0.95;
    oakDesk.receiveShadow = true;
    brickScene.add(oakDesk);

    // Matte slate studded baseplate (STYLE.md §2: matte baseplate prevents softbox wash)
    const baseplate = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.18, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 })
    );
    baseplate.position.set(0, -0.68, 0);
    baseplate.receiveShadow = true;
    brickScene.add(baseplate);

    const studGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16);
    const studMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.62 });
    for (let gx = -3.1; gx <= 3.15; gx += 0.62) {
      for (let gz = -1.35; gz <= 1.38; gz += 0.68) {
        if (Math.abs(gz) < 0.75 && (Math.abs(gx) < 0.8 || Math.abs(gx - 2.1) < 0.8 || Math.abs(gx + 2.1) < 0.8)) {
          continue;
        }
        const stud = new THREE.Mesh(studGeo, studMat);
        stud.position.set(gx, -0.56, gz);
        stud.castShadow = true;
        stud.receiveShadow = true;
        brickScene.add(stud);
      }
    }

    const brickSpecs: Array<{ x: number; stemColor: number; keycapColor: number; type: "linear" | "tactile" | "clicky" }> = [
      { x: -2.15, stemColor: 0xc91a09, keycapColor: 0xf8fafc, type: "linear" },
      { x: 0.0, stemColor: 0xd97706, keycapColor: 0xf2cd37, type: "tactile" },
      { x: 2.15, stemColor: 0x0055bf, keycapColor: 0x237841, type: "clicky" },
    ];
    const brickSwitches = brickSpecs.map((spec) => {
      const sw = buildSwitch3D({
        mode: "brick",
        stemColor: spec.stemColor,
        keycapColor: spec.keycapColor,
        stemType: spec.type,
        accentColor: spec.stemColor,
      });
      sw.root.position.set(spec.x, -0.1, 0);
      brickScene.add(sw.root);
      return sw;
    });

    // =========================================================================
    // WORLD 3: TILT-SHIFT MINIATURE CITY MATRIX (48 deg Oblique Tabletop Grid)
    // =========================================================================
    const tiltScene = new THREE.Scene();
    tiltScene.background = new THREE.Color(0xdbeafe);

    const tiltHemi = new THREE.HemisphereLight(0xffffff, 0x64748b, 0.9);
    const tiltSun = new THREE.DirectionalLight(0xfffbeb, 2.3);
    tiltSun.position.set(6, 10, 4);
    tiltSun.castShadow = true;
    tiltSun.shadow.mapSize.set(1024, 1024);
    tiltScene.add(tiltHemi, tiltSun);

    const tiltFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 18),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 })
    );
    tiltFloor.rotation.x = -Math.PI / 2;
    tiltFloor.position.y = -0.78;
    tiltFloor.receiveShadow = true;
    tiltScene.add(tiltFloor);

    const kbdCase = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.42, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    kbdCase.position.set(0, -0.55, 0);
    kbdCase.castShadow = true;
    kbdCase.receiveShadow = true;
    tiltScene.add(kbdCase);

    const tiltSwitches: SwitchRig[] = [];
    const tiltPalette = [0xf8fafc, 0xf8fafc, 0xff6b6b, 0xfbbf24, 0x38bdf8, 0xf8fafc];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        const sw = buildSwitch3D({
          mode: "brick",
          stemColor: r === 0 ? 0xff4d1a : 0x0284c7,
          keycapColor: c === 0 && r === 0 ? 0xff4d1a : tiltPalette[(r + c) % tiltPalette.length],
          accentColor: 0x0ea5e9,
        });
        sw.root.scale.setScalar(0.84);
        sw.root.position.set((c - 2.5) * 1.58, -0.02, (r - 1.5) * 1.58);
        tiltScene.add(sw.root);
        tiltSwitches.push(sw);
      }
    }

    const tiltTracesH: THREE.Mesh[] = [];
    for (let r = 0; r < 4; r++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(9.2, 0.05, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0284c7, emissiveIntensity: 0.3 })
      );
      m.position.set(0, -0.32, (r - 1.5) * 1.58 + 0.36);
      tiltScene.add(m);
      tiltTracesH.push(m);
    }

    const tiltTracesV: THREE.Mesh[] = [];
    for (let c = 0; c < 6; c++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.05, 5.8),
        new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xd97706, emissiveIntensity: 0.25 })
      );
      m.position.set((c - 2.5) * 1.58 + 0.38, -0.3, 0);
      tiltScene.add(m);
      tiltTracesV.push(m);
    }

    // =========================================================================
    // WORLD 4: MEMPHIS DIORAMA CUTAWAY (#FFFCF6 Warm Ground + #25214A Ink Edges)
    // =========================================================================
    const memphisScene = new THREE.Scene();
    memphisScene.background = new THREE.Color(0xfffcf6);

    const memHemi = new THREE.HemisphereLight(0xfffcf6, 0x9f8cc2, 1.15);
    const memSun = new THREE.DirectionalLight(0xffffff, 1.35);
    memSun.position.set(5, 9, 4);
    memSun.castShadow = true;
    memSun.shadow.mapSize.set(1024, 1024);
    memphisScene.add(memHemi, memSun);

    const halftoneTex = makeHalftoneFloorTexture("#EAE1EE", "#9F8CC2");
    const memFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: halftoneTex, roughness: 0.95 })
    );
    memFloor.rotation.x = -Math.PI / 2;
    memFloor.position.y = -1.2;
    memFloor.receiveShadow = true;
    memphisScene.add(memFloor);

    const layerDefs = [
      { name: "CNC Case", color: "#B9A0FF", hex: 0xb9a0ff, h: 0.42, w: 6.8, d: 3.4, yBase: -0.95 },
      { name: "Case Foam", color: "#5EDFB0", hex: 0x5edfb0, h: 0.16, w: 6.4, d: 3.0, yBase: -0.62 },
      { name: "Hot-Swap PCB", color: "#2FCB7A", hex: 0x2fcb7a, h: 0.18, w: 6.4, d: 3.0, yBase: -0.42 },
      { name: "IXPE Switch Pad", color: "#FFD234", hex: 0xffd234, h: 0.1, w: 6.3, d: 2.9, yBase: -0.24 },
      { name: "Plate Foam", color: "#FF9C6B", hex: 0xff9c6b, h: 0.18, w: 6.3, d: 2.9, yBase: -0.06 },
      { name: "Switch Plate", color: "#5CC8FF", hex: 0x5cc8ff, h: 0.16, w: 6.4, d: 3.0, yBase: 0.14 },
    ];

    const memphisLayers = layerDefs.map((ld) => {
      const grp = new THREE.Group();
      const hatch = makeHatchTexture(ld.color);
      const mats = [
        new THREE.MeshToonMaterial({ color: ld.hex }),
        new THREE.MeshToonMaterial({ color: ld.hex }),
        new THREE.MeshToonMaterial({ color: ld.hex }),
        new THREE.MeshToonMaterial({ color: ld.hex }),
        new THREE.MeshBasicMaterial({ map: hatch }), // front cutaway face hatched!
        new THREE.MeshToonMaterial({ color: ld.hex }),
      ];
      const slab = new THREE.Mesh(new THREE.BoxGeometry(ld.w, ld.h, ld.d), mats);
      slab.castShadow = true;
      addInkEdges(slab, 0x25214a);
      grp.add(slab);
      grp.position.set(0, ld.yBase, 0);
      memphisScene.add(grp);
      return { group: grp, name: ld.name, color: ld.color, yBase: ld.yBase };
    });

    // Sculpted 6.25u Memphis Spacebar + chrome Stabilizer Wire
    const memphisSpacebar = new THREE.Group();
    const spacebarMesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 0.48, 1.05),
      new THREE.MeshToonMaterial({ color: 0xff5a5f })
    );
    addInkEdges(spacebarMesh, 0x25214a);
    memphisSpacebar.add(spacebarMesh);
    memphisSpacebar.position.set(0, 0.65, 0);
    memphisScene.add(memphisSpacebar);

    const memphisWire = new THREE.Group();
    const barMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.2 });
    const wireLong = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.4, 12), barMat);
    wireLong.rotation.z = Math.PI / 2;
    const wireL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.65, 12), barMat);
    wireL.rotation.x = Math.PI / 2;
    wireL.position.set(-2.2, 0, 0.32);
    const wireR = wireL.clone();
    wireR.position.set(2.2, 0, 0.32);
    memphisWire.add(wireLong, wireL, wireR);
    memphisWire.position.set(0, 0.3, -0.45);
    memphisScene.add(memphisWire);

    rigRef.current = {
      renderer,
      camera,
      glassScene,
      glassSwitch,
      mcuChip,
      hidPackets,
      brickScene,
      brickSwitches,
      tiltScene,
      tiltSwitches,
      tiltTracesH,
      tiltTracesV,
      memphisScene,
      memphisLayers,
      memphisSpacebar,
      memphisWire,
      dispose: () => {
        glassEnv.dispose();
        oakTex.dispose();
        halftoneTex.dispose();
        renderer.dispose();
      },
    };

    return () => {
      rigRef.current?.dispose();
      rigRef.current = null;
    };
  }, []);

  // Deterministic frame update synced to player clock `t`
  useEffect(() => {
    const rig = rigRef.current;
    const glCanvas = glCanvasRef.current;
    const ovCanvas = ovCanvasRef.current;
    if (!rig || !glCanvas || !ovCanvas || !fontsReady) return;
    const ov = ovCanvas.getContext("2d");
    if (!ov) return;

    const theme = getThemeForScene(sceneKey);
    const duration = Math.max(4, speechSec);
    const p = clamp(t / duration);

    ov.clearRect(0, 0, MK_STAGE_W, MK_STAGE_H);
    let badge = "";
    let rightReadout: string[] = [];

    if (theme === "glass") {
      const isParts = sceneKey === "mk-1-1-parts" || sceneKey.includes("recap");
      const isAct = sceneKey === "mk-1-1-actuation";
      const isBounce = sceneKey === "mk-5-1-hook";
      const isHid = sceneKey === "mk-5-1-hid" || sceneKey === "mk-5-1-formula";

      rig.mcuChip.visible = isHid;
      rig.hidPackets.forEach((pk) => {
        pk.visible = isHid;
      });

      const cycle = (t * 0.68) % 1;
      const press = Math.sin(clamp((cycle - 0.15) / 0.55) * Math.PI);
      const explode = isParts ? eio(Math.sin(clamp((t - 0.4) / Math.max(3, duration * 0.65)) * Math.PI)) : 0;

      // Camera choreography per Glass Product grammar
      if (isBounce) {
        const camAng = lerp(0.55, 0.85, p);
        rig.camera.position.set(Math.cos(camAng) * 3.1, 0.45, Math.sin(camAng) * 3.1);
        rig.camera.lookAt(0.42, -0.05, 0);
        rig.glassSwitch.setState({
          travel01: clamp(0.48 + Math.sin(t * 24) * 0.08),
          explode01: 0,
          xray: true,
          actuatedPulse: t,
          showKeycap: false,
        });
        badge = "MACRO · CH3 CONTACT BOUNCE";
        rightReadout = [
          "RAW LEAF VOLTAGE (2-5 ms chatter)",
          "0 -> 1 -> 0 -> 1 -> 0 -> 1",
          "FIRMWARE DEBOUNCE: WAITING 5.0 ms",
        ];
      } else if (isHid) {
        rig.camera.position.set(lerp(1.2, 2.2, p), 2.15, lerp(5.4, 4.9, p));
        rig.camera.lookAt(0.95, -0.22, 0);
        rig.glassSwitch.setState({
          travel01: press,
          explode01: 0,
          xray: false,
          actuatedPulse: t,
        });
        rig.hidPackets.forEach((pk, idx) => {
          const flow = ((t * 1.6 + idx * 0.25) % 1);
          pk.position.x = lerp(0.6, 3.6, flow);
          pk.scale.setScalar(press > 0.35 ? 1.15 : 0.72);
        });
        badge = "POLLING: 1000 Hz (1.0 ms)";
        rightReadout = [
          "USB HID REPORT · 8 BYTES",
          "[ MOD: 0x00 | KEY: 0x04 'A' ]",
          press >= 0.5 ? "STATE: PRESSED -> SENT" : "STATE: IDLE SCANNING",
        ];
      } else {
        const orbit = lerp(-0.55, 0.75, p) + Math.sin(t * 0.4) * 0.12;
        const dist = isAct ? 3.8 : lerp(5.4, 4.5, eo(clamp(t / 2.5)));
        rig.camera.position.set(Math.sin(orbit) * dist, isParts ? 2.1 : 1.55, Math.cos(orbit) * dist);
        rig.camera.lookAt(0, isParts ? 0.35 : 0.18, 0);
        rig.glassSwitch.setState({
          travel01: isParts ? 0 : press,
          explode01: explode,
          xray: isAct,
          actuatedPulse: t,
        });
        const mm = (press * 4.0).toFixed(2);
        badge = `TRAVEL ${mm} mm · ACTUATION 2.00 mm`;
        rightReadout = isParts
          ? ["1. KEYCAP SHELL", "2. TOP HOUSING", "3. CROSS STEM", "4. COIL SPRING", "5. GOLD CONTACT LEAF", "6. LED LIGHT PIPE"]
          : [`STROKE: ${mm} / 4.00 mm`, press >= 0.5 ? "CONTACT: CLOSED (CIRCUIT ON)" : "CONTACT: OPEN"];
      }

      rig.renderer.render(rig.glassScene, rig.camera);
    } else if (theme === "brick") {
      // 12 fps stepped character/brick animation + silky 60 fps camera (STYLE.md §5)
      const stepped = stepFps(t, 12);
      const camX = lerp(-0.7, 0.7, Math.sin(p * Math.PI * 0.85));
      const isStemMacro = sceneKey.includes("stems") || sceneKey.includes("compare");
      rig.camera.position.set(camX, isStemMacro ? 1.8 : 2.65, isStemMacro ? 5.6 : 6.9);
      rig.camera.lookAt(0, 0.15, 0);

      rig.brickSwitches.forEach((sw, idx) => {
        const flyIn = backOut(seg(stepped, idx * 0.28, idx * 0.28 + 0.55));
        sw.root.position.y = lerp(3.4, -0.1, flyIn);
        const phase = ((stepped * 0.75 + idx * 0.33) % 1);
        const press = phase < 0.45 ? Math.sin((phase / 0.45) * Math.PI) : 0;
        sw.setState({
          travel01: press,
          explode01: 0,
          xray: isStemMacro,
          showKeycap: !isStemMacro,
          stemType: idx === 0 ? "linear" : idx === 1 ? "tactile" : "clicky",
          actuatedPulse: stepped,
        });
      });

      rig.renderer.render(rig.brickScene, rig.camera);
      badge = "12 FPS STOP-MOTION · ABS CLEARCOAT";
      rightReadout = [
        "RED LINEAR: SMOOTH 45 gf",
        "AMBER TACTILE: BUMP AT 2.0 mm",
        "BLUE CLICKY: SNAP JACKET 60 gf",
      ];
    } else if (theme === "tilt") {
      // High oblique 48 deg miniature keyboard city + crisp screen-space Tilt-Shift Bokeh band
      const stepped = stepFps(t, 8);
      const orbit = lerp(-0.28, 0.24, p);
      rig.camera.position.set(Math.sin(orbit) * 3.8, 7.8, 7.6);
      rig.camera.lookAt(0, -0.2, 0.2);

      const isMatrix = sceneKey.includes("matrix") || sceneKey.includes("nkro");
      const activeRow = Math.floor((t * 1.4) % 4);

      rig.tiltSwitches.forEach((sw, idx) => {
        const r = Math.floor(idx / 6);
        const c = idx % 6;
        const ripple = Math.max(0, Math.sin(stepped * 6.0 - c * 0.55 - r * 0.8));
        sw.setState({
          travel01: r === activeRow ? ripple * 0.9 : 0,
          explode01: isMatrix ? 0.55 : 0,
          showKeycap: !isMatrix,
          showDiode: isMatrix,
          actuatedPulse: t,
        });
      });

      rig.tiltTracesH.forEach((mesh, r) => {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = r === activeRow ? 2.6 : 0.25;
      });
      rig.tiltTracesV.forEach((mesh, c) => {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = c === Math.floor((t * 2.5) % 6) ? 2.2 : 0.25;
      });

      rig.renderer.render(rig.tiltScene, rig.camera);

      // Authentic Tilt-Shift Post-Process Blur Band onto overlay behind HUD!
      if (!blurBufferRef.current && typeof document !== "undefined") {
        const buf = document.createElement("canvas");
        buf.width = MK_STAGE_W / 2;
        buf.height = MK_STAGE_H / 2;
        blurBufferRef.current = buf;
      }
      const bCanvas = blurBufferRef.current;
      if (bCanvas) {
        const bg = bCanvas.getContext("2d")!;
        bg.filter = "blur(7px) saturate(1.22)";
        bg.drawImage(glCanvas, 0, 0, bCanvas.width, bCanvas.height);

        const sharpY = MK_STAGE_H * (0.44 + Math.sin(t * 0.6) * 0.08);
        const halfBand = 155;

        // Paint blurred upper & lower bokeh bands over top/bottom of gl output
        ov.save();
        const topGrad = ov.createLinearGradient(0, 0, 0, sharpY);
        topGrad.addColorStop(0, "rgba(255,255,255,0.92)");
        topGrad.addColorStop(clamp((sharpY - halfBand) / sharpY), "rgba(255,255,255,0.75)");
        topGrad.addColorStop(1, "rgba(255,255,255,0)");
        ov.globalAlpha = 0.85;
        ov.beginPath();
        ov.rect(0, 0, MK_STAGE_W, Math.max(0, sharpY - halfBand * 0.5));
        ov.clip();
        ov.drawImage(bCanvas, 0, 0, MK_STAGE_W, MK_STAGE_H);
        ov.restore();

        ov.save();
        ov.globalAlpha = 0.85;
        ov.beginPath();
        ov.rect(0, sharpY + halfBand * 0.7, MK_STAGE_W, MK_STAGE_H);
        ov.clip();
        ov.drawImage(bCanvas, 0, 0, MK_STAGE_W, MK_STAGE_H);
        ov.restore();
      }
      badge = "x24 TIME-LAPSE · MATRIX SCAN (6+18 = 24 PINS)";
      rightReadout = [
        `ACTIVE SCAN ROW: R${activeRow}`,
        isMatrix ? "1N4148 DIODES: BLOCK BACKFLOW" : "108 KEYS -> ONLY 24 MCU WIRES",
        "ROLLOVER: NKRO SAFE",
      ];
    } else {
      // WORLD 4: MEMPHIS DIORAMA CUTAWAY
      const camAng = lerp(-0.35, 0.35, p);
      rig.camera.position.set(Math.sin(camAng) * 7.8, 3.8, 7.8);
      rig.camera.lookAt(0, 0.15, 0);

      const spread = eio(Math.sin(clamp((t - 0.3) / Math.max(3, duration * 0.7)) * Math.PI));
      rig.memphisLayers.forEach((layer, idx) => {
        layer.group.position.y = layer.yBase + idx * spread * 0.34 - spread * 0.55;
      });
      const press = Math.sin(t * 2.8) * 0.5 + 0.5;
      const spaceDrop = press > 0.65 ? -0.18 : 0;
      rig.memphisSpacebar.position.y = 0.65 + spread * 1.45 + spaceDrop * (1 - spread);
      rig.memphisWire.position.y = 0.3 + spread * 1.15 + spaceDrop * (1 - spread);

      rig.renderer.render(rig.memphisScene, rig.camera);

      // Memphis Organic Warm-Paper Outer Frame (#FFFCF6)
      ov.save();
      ov.strokeStyle = "#FFFCF6";
      ov.lineWidth = 44;
      roundRectPath(ov, 18, 18, MK_STAGE_W - 36, MK_STAGE_H - 36, 46);
      ov.stroke();
      ov.strokeStyle = "#25214A";
      ov.lineWidth = 3;
      roundRectPath(ov, 42, 42, MK_STAGE_W - 84, MK_STAGE_H - 84, 34);
      ov.stroke();
      ov.restore();

      badge = "7-LAYER CUTAWAY · SECTION HATCHING";
      rightReadout = [
        "1. CNC ALUMINUM CASE",
        "2. PORON CASE & PLATE FOAM",
        "3. HOT-SWAP PCB + IXPE PAD",
        "4. TORSION WIRE STABILIZER",
      ];
    }

    // Crisp HUD Headline + Eyebrow Card (top-left, clear of center 3D hero)
    ov.save();
    const cardAlpha = eo(clamp(t / 0.45));
    ov.globalAlpha = cardAlpha;
    const isLight = theme === "memphis";
    ov.fillStyle = isLight ? "rgba(255, 252, 246, 0.92)" : theme === "brick" ? "rgba(27, 42, 52, 0.88)" : "rgba(9, 14, 28, 0.8)";
    roundRectPath(ov, 54, 46, 760, 148, 18);
    ov.fill();
    ov.strokeStyle = isLight ? "#25214A" : "rgba(255, 255, 255, 0.2)";
    ov.lineWidth = isLight ? 2.5 : 1.5;
    ov.stroke();

    ov.font = `700 15px ${MK_FONT.mono}`;
    ov.fillStyle = isLight ? "#2F5BFF" : theme === "brick" ? "#F2CD37" : "#38BDF8";
    ov.textAlign = "left";
    ov.textBaseline = "top";
    ov.fillText(eyebrow.toUpperCase(), 78, 66);

    ov.font = `700 32px ${theme === "brick" || theme === "memphis" ? MK_FONT.toy : MK_FONT.sans}`;
    ov.fillStyle = isLight ? "#25214A" : "#F8FAFC";
    ov.fillText(headline, 78, 92, 710);

    ov.font = `400 18px ${MK_FONT.sans}`;
    ov.fillStyle = isLight ? "#475569" : "#CBD5E1";
    ov.fillText(sub, 78, 138, 710);
    ov.restore();

    // Right-hand telemetry/callout stack
    if (rightReadout.length > 0) {
      ov.save();
      ov.font = `600 16px ${MK_FONT.mono}`;
      const rw = 420;
      const rh = rightReadout.length * 30 + 30;
      const rx = MK_STAGE_W - rw - 54;
      const ry = 76;
      ov.fillStyle = isLight ? "rgba(255, 252, 246, 0.92)" : "rgba(10, 16, 30, 0.78)";
      roundRectPath(ov, rx, ry, rw, rh, 14);
      ov.fill();
      ov.strokeStyle = isLight ? "#25214A" : "rgba(56, 189, 248, 0.35)";
      ov.lineWidth = 1.6;
      ov.stroke();
      rightReadout.forEach((line, i) => {
        ov.fillStyle = isLight ? "#25214A" : i === 0 ? "#38BDF8" : "#E2E8F0";
        ov.fillText(line, rx + 20, ry + 26 + i * 30, rw - 36);
      });
      ov.restore();
    }

    // Active subtitle sentence synced to `t`
    const sIdx = sentences.length > 0 ? Math.min(sentences.length - 1, Math.floor((t / duration) * sentences.length)) : -1;
    const capText = (sIdx >= 0 ? sentences[sIdx] : narration) ?? narration;
    drawHudSubtitle(ov, capText, theme, eo(clamp(t / 0.35)), badge);
  }, [sceneKey, headline, eyebrow, sub, narration, sentences, t, speechSec, fontsReady]);

  return (
    <div
      data-testid={`mech-kbd-stage-${sceneKey}`}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#04070F]"
    >
      <div className="relative aspect-video max-h-full w-full max-w-full overflow-hidden shadow-2xl">
        <canvas
          ref={glCanvasRef}
          width={MK_STAGE_W}
          height={MK_STAGE_H}
          className="h-full w-full block object-contain"
        />
        <canvas
          ref={ovCanvasRef}
          width={MK_STAGE_W}
          height={MK_STAGE_H}
          className="pointer-events-none absolute inset-0 h-full w-full block object-contain"
        />
      </div>
    </div>
  );
};
