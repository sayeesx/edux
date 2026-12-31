"use client";

/**
 * EduX SaaS Hyper-Realistic Interactive 3D Mechanical Keyboard Stage.
 * Integrated directly into the warm cream SaaS workspace (#FCFBF8 / #E6E3DC):
 *  - Zero video-style text overlays or subtitle slabs
 *  - Drag anywhere to orbit 3D hardware; click/hold to physically actuate switches
 *  - Deterministically choreographed alongside EduX lesson player clock `t`
 */

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  applyRoomStudioEnvironment,
  buildFullMiniatureKeyboardRig,
  buildHyperSwitch3D,
  buildSculptedKeycap,
  clamp,
  createHyperSurfaceMaps,
  eio,
  eo,
  lerp,
  playMechanicalSwitchSound,
  type FullKeyboardRig,
  type HyperSwitchRig,
  type StudioMaps,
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

type WorldMode = "switch" | "stems" | "matrix" | "cutaway" | "debounce";

function getWorldMode(sceneKey: string): WorldMode {
  if (sceneKey.startsWith("mk-2-")) return "stems";
  if (sceneKey.startsWith("mk-3-")) return "matrix";
  if (sceneKey.startsWith("mk-4-")) return "cutaway";
  if (sceneKey.startsWith("mk-5-")) return "debounce";
  return "switch";
}

export const MechKbdStageScene: React.FC<Props> = ({
  sceneKey,
  headline,
  t,
  speechSec,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [explodeOverride, setExplodeOverride] = useState<boolean | null>(null);
  const [xrayOverride, setXrayOverride] = useState<boolean | null>(null);
  const [manualPress, setManualPress] = useState(false);
  const [orbitOffset, setOrbitOffset] = useState({ yaw: 0, pitch: 0 });
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [liveMetric, setLiveMetric] = useState("0.0 mm");

  const mode = getWorldMode(sceneKey);

  // Reset user overrides cleanly when switching scenes
  useEffect(() => {
    setExplodeOverride(null);
    setXrayOverride(null);
    setOrbitOffset({ yaw: 0, pitch: 0 });
  }, [sceneKey]);

  const rigRef = useRef<{
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    envTex: THREE.Texture;
    maps: StudioMaps;
    switchScene: THREE.Scene;
    fullKeyboard: FullKeyboardRig;
    heroSwitch: HyperSwitchRig;
    aluStand: THREE.Mesh;
    mcuBoard: THREE.Group;
    hidPulses: THREE.Mesh[];
    stemsScene: THREE.Scene;
    stemSwitches: HyperSwitchRig[];
    matrixScene: THREE.Scene;
    matrixSwitches: HyperSwitchRig[];
    rowTraces: THREE.Mesh[];
    colTraces: THREE.Mesh[];
    cutawayScene: THREE.Scene;
    cutawayLayers: Array<{ group: THREE.Group; yBase: number }>;
    spacebarGroup: THREE.Group;
    stabWire: THREE.Group;
    dispose: () => void;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(1280, 720, false);
    renderer.setPixelRatio(Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio : 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;

    const camera = new THREE.PerspectiveCamera(30, 1280 / 720, 0.2, 80);
    const maps = createHyperSurfaceMaps();

    // High-contrast dark charcoal studio cyclorama so glass, porcelain keycaps & gold hardware POP!
    const addStudioBackdrop = (scene: THREE.Scene, withWood = true) => {
      scene.background = new THREE.Color(0x141720);
      scene.fog = new THREE.Fog(0x141720, 14, 28);

      const sun = new THREE.DirectionalLight(0xfffcf5, 2.7);
      sun.position.set(4.5, 8.5, 5.5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.0004;
      scene.add(sun);

      const rim = new THREE.DirectionalLight(0x60a5fa, 1.45);
      rim.position.set(-5, 4, -5);
      scene.add(rim);

      const deskMat = new THREE.Mesh(
        new THREE.BoxGeometry(24, 0.4, 18),
        new THREE.MeshStandardMaterial({
          map: withWood ? maps.woodDesk : maps.feltMat,
          roughness: withWood ? 0.52 : 0.9,
        })
      );
      deskMat.position.y = -0.98;
      deskMat.receiveShadow = true;
      scene.add(deskMat);

      const woolPad = new THREE.Mesh(
        new THREE.BoxGeometry(10.2, 0.08, 6.8),
        new THREE.MeshStandardMaterial({ map: maps.feltMat, roughness: 0.92 })
      );
      woolPad.position.y = -0.76;
      woolPad.receiveShadow = true;
      scene.add(woolPad);
    };

    // =========================================================================
    // 1. SINGLE HERO SWITCH + PCB MCU RIG (Lesson 1 & 5)
    // =========================================================================
    const switchScene = new THREE.Scene();
    const envTex = applyRoomStudioEnvironment(renderer, switchScene);
    addStudioBackdrop(switchScene, false);

    // Full staggered 60% CNC miniature keyboard (starts wide on desk -> pulls 'A' switch out!)
    const fullKeyboard = buildFullMiniatureKeyboardRig(maps);
    fullKeyboard.root.position.set(0, -0.74, 0);
    switchScene.add(fullKeyboard.root);

    // CNC Gunmetal Anodized Aluminum standalone stand (shown in Lesson 5 / close debounce view)
    const aluStand = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.34, 2.6),
      new THREE.MeshStandardMaterial({
        color: 0x3b4252,
        metalness: 0.85,
        roughness: 0.24,
        bumpMap: maps.aluBump,
        bumpScale: 0.006,
      })
    );
    aluStand.position.y = -0.58;
    aluStand.castShadow = true;
    aluStand.receiveShadow = true;
    switchScene.add(aluStand);

    const heroSwitch = buildHyperSwitch3D({
      housingMode: "clear-poly",
      stemColor: 0xe64833,
      keycapColor: 0xffffff,
      legend: "A",
      legendHex: "#111827",
      accentColor: 0x0ea5e9,
      maps,
    });
    heroSwitch.root.position.y = 0.02;
    switchScene.add(heroSwitch.root);

    // MCU + PCB trace bridge for Lesson 5
    const mcuBoard = new THREE.Group();
    const pcbPlane = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.14, 2.7),
      new THREE.MeshStandardMaterial({ map: maps.pcbMap, roughness: 0.38, metalness: 0.15 })
    );
    pcbPlane.position.set(1.2, -0.66, 0);
    pcbPlane.receiveShadow = true;
    const mcuPkg = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.14, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.28, metalness: 0.25 })
    );
    mcuPkg.position.set(2.55, -0.52, 0);
    mcuPkg.castShadow = true;
    mcuBoard.add(pcbPlane, mcuPkg);
    switchScene.add(mcuBoard);

    const hidPulses: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const capsule = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.24, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 2.2 })
      );
      capsule.rotation.z = Math.PI / 2;
      capsule.position.set(1.1 + i * 0.7, -0.46, 0);
      switchScene.add(capsule);
      hidPulses.push(capsule);
    }

    // =========================================================================
    // 2. THREE SWITCH PERSONALITIES BENCH (Lesson 2: Linear / Tactile / Clicky)
    // =========================================================================
    const stemsScene = new THREE.Scene();
    stemsScene.environment = envTex;
    stemsScene.environmentIntensity = 0.85;
    addStudioBackdrop(stemsScene, true);

    const testerTray = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.32, 2.4),
      new THREE.MeshStandardMaterial({
        color: 0x2f3542,
        metalness: 0.78,
        roughness: 0.3,
        bumpMap: maps.aluBump,
        bumpScale: 0.005,
      })
    );
    testerTray.position.y = -0.58;
    testerTray.castShadow = true;
    testerTray.receiveShadow = true;
    stemsScene.add(testerTray);

    const stemSpecs: Array<{ x: number; stem: number; cap: number; legend: string; type: "linear" | "tactile" | "clicky" }> = [
      { x: -1.9, stem: 0xdc2626, cap: 0xf4f2ec, legend: "LIN", type: "linear" },
      { x: 0.0, stem: 0xd97706, cap: 0xfaf0ca, legend: "TAC", type: "tactile" },
      { x: 1.9, stem: 0x0284c7, cap: 0xdbeafe, legend: "CLK", type: "clicky" },
    ];
    const stemSwitches = stemSpecs.map((sp) => {
      const sw = buildHyperSwitch3D({
        housingMode: "clear-poly",
        stemColor: sp.stem,
        keycapColor: sp.cap,
        legend: sp.legend,
        legendHex: "#1E293B",
        stemType: sp.type,
        accentColor: sp.stem,
        maps,
      });
      sw.root.position.set(sp.x, -0.02, 0);
      stemsScene.add(sw.root);
      return sw;
    });

    // =========================================================================
    // 3. MINIATURE 4x6 KEYBOARD MATRIX + DIODES (Lesson 3)
    // =========================================================================
    const matrixScene = new THREE.Scene();
    matrixScene.environment = envTex;
    matrixScene.environmentIntensity = 0.85;
    addStudioBackdrop(matrixScene, true);

    const cncFrame = new THREE.Mesh(
      new THREE.BoxGeometry(9.8, 0.48, 6.7),
      new THREE.MeshStandardMaterial({
        color: 0xd4d1c9,
        metalness: 0.84,
        roughness: 0.25,
        bumpMap: maps.aluBump,
        bumpScale: 0.004,
      })
    );
    cncFrame.position.y = -0.52;
    cncFrame.castShadow = true;
    cncFrame.receiveShadow = true;
    matrixScene.add(cncFrame);

    const fr4Board = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 0.14, 6.1),
      new THREE.MeshStandardMaterial({ map: maps.pcbMap, roughness: 0.35, metalness: 0.2 })
    );
    fr4Board.position.y = -0.24;
    fr4Board.receiveShadow = true;
    matrixScene.add(fr4Board);

    const matrixLegends = [
      ["1", "2", "3", "4", "5", "6"],
      ["Q", "W", "E", "R", "T", "Y"],
      ["A", "S", "D", "F", "G", "H"],
      ["Z", "X", "C", "V", "B", "N"],
    ];
    const matrixSwitches: HyperSwitchRig[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        const isWasd = (r === 1 && c === 1) || (r === 2 && c <= 2);
        const sw = buildHyperSwitch3D({
          housingMode: "smoked",
          stemColor: isWasd ? 0xe64833 : 0x0284c7,
          keycapColor: r === 1 && c === 1 ? 0xe64833 : isWasd ? 0x334155 : 0xf4f2ec,
          legend: matrixLegends[r]?.[c],
          legendHex: r === 1 && c === 1 || isWasd ? "#FFFFFF" : "#1E293B",
          accentColor: 0x0ea5e9,
          maps,
        });
        sw.root.scale.setScalar(0.84);
        sw.root.position.set((c - 2.5) * 1.44, 0.04, (r - 1.5) * 1.44);
        matrixScene.add(sw.root);
        matrixSwitches.push(sw);
      }
    }

    const rowTraces: THREE.Mesh[] = [];
    for (let r = 0; r < 4; r++) {
      const trace = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.04, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0ea5e9, emissiveIntensity: 0.3 })
      );
      trace.position.set(0, -0.15, (r - 1.5) * 1.44 + 0.34);
      matrixScene.add(trace);
      rowTraces.push(trace);
    }

    const colTraces: THREE.Mesh[] = [];
    for (let c = 0; c < 6; c++) {
      const trace = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.04, 5.2),
        new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xd97706, emissiveIntensity: 0.3 })
      );
      trace.position.set((c - 2.5) * 1.44 + 0.34, -0.14, 0);
      matrixScene.add(trace);
      colTraces.push(trace);
    }

    // =========================================================================
    // 4. 7-LAYER ACOUSTIC CUTAWAY + STABILIZER BAR (Lesson 4)
    // =========================================================================
    const cutawayScene = new THREE.Scene();
    cutawayScene.environment = envTex;
    cutawayScene.environmentIntensity = 0.85;
    addStudioBackdrop(cutawayScene, true);

    const layerSpecs = [
      { h: 0.38, yBase: -0.62, mat: new THREE.MeshStandardMaterial({ color: 0xc9c5bc, metalness: 0.85, roughness: 0.25, bumpMap: maps.aluBump, bumpScale: 0.005 }) },
      { h: 0.14, yBase: -0.38, mat: new THREE.MeshStandardMaterial({ map: maps.foamHatch, roughness: 0.92 }) },
      { h: 0.14, yBase: -0.22, mat: new THREE.MeshStandardMaterial({ map: maps.pcbMap, roughness: 0.36, metalness: 0.15 }) },
      { h: 0.08, yBase: -0.08, mat: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 }) },
      { h: 0.14, yBase: 0.06, mat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 }) },
      { h: 0.13, yBase: 0.22, mat: new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, transmission: 0.55, roughness: 0.18, ior: 1.52 }) },
    ];
    const cutawayLayers = layerSpecs.map((ls) => {
      const grp = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, ls.h, 2.7), ls.mat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      grp.add(slab);
      grp.position.set(0, ls.yBase, 0);
      cutawayScene.add(grp);
      return { group: grp, yBase: ls.yBase };
    });

    const spacebarGroup = buildSculptedKeycap({
      legend: "SPACE",
      color: 0xe64833,
      legendHex: "#FFFFFF",
      widthU: 4.5,
      maps,
    });
    spacebarGroup.position.set(0, 0.74, 0);
    cutawayScene.add(spacebarGroup);

    const stabWire = new THREE.Group();
    const wireMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.95, roughness: 0.12 });
    const span = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.9, 14), wireMat);
    span.rotation.z = Math.PI / 2;
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.65, 14), wireMat);
    armL.rotation.x = Math.PI / 2;
    armL.position.set(-2.45, 0, 0.32);
    const armR = armL.clone();
    armR.position.set(2.45, 0, 0.32);
    stabWire.add(span, armL, armR);
    stabWire.position.set(0, 0.44, -0.45);
    cutawayScene.add(stabWire);

    rigRef.current = {
      renderer,
      camera,
      envTex,
      maps,
      switchScene,
      fullKeyboard,
      heroSwitch,
      aluStand,
      mcuBoard,
      hidPulses,
      stemsScene,
      stemSwitches,
      matrixScene,
      matrixSwitches,
      rowTraces,
      colTraces,
      cutawayScene,
      cutawayLayers,
      spacebarGroup,
      stabWire,
      dispose: () => {
        envTex.dispose();
        maps.dispose();
        renderer.dispose();
      },
    };

    return () => {
      rigRef.current?.dispose();
      rigRef.current = null;
    };
  }, []);

  // Sync camera & realistic animations smoothly to player clock `t` + manual user interactions
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;

    const duration = Math.max(4, speechSec);
    const p = clamp(t / duration);
    const isConceptExplode = sceneKey.includes("parts") || sceneKey.includes("layers") || sceneKey.includes("matrix");
    const explode01 =
      explodeOverride !== null
        ? explodeOverride
          ? 1
          : 0
        : isConceptExplode
        ? eio(Math.sin(clamp((t - 0.3) / Math.max(3, duration * 0.72)) * Math.PI))
        : 0;

    if (mode === "switch" || mode === "debounce") {
      const isDeb = mode === "debounce";
      const isHid = sceneKey.includes("hid") || sceneKey.includes("formula");
      const isHookPull = sceneKey === "mk-1-1-hook";
      const useFullKbd = mode === "switch";
      const xray = xrayOverride ?? (sceneKey.includes("actuation") || isDeb);

      rig.fullKeyboard.root.visible = useFullKbd;
      rig.aluStand.visible = !useFullKbd;
      rig.mcuBoard.visible = isDeb && isHid;
      rig.hidPulses.forEach((m) => {
        m.visible = isDeb && isHid;
      });

      const cycle = (t * 0.72) % 1;
      const autoPress = Math.sin(clamp((cycle - 0.15) / 0.55) * Math.PI);
      const hk = rig.fullKeyboard.heroLocalPos;
      const worldHeroX = hk.x;
      const worldHeroZ = hk.z;

      if (useFullKbd) {
        // Phase 1 (0 -> 2.4s): Wide shot of full keyboard typing ripple
        // Phase 2 (2.4 -> 5.8s): Wire puller grips 'A' key and lifts the switch smoothly UP out of the board while camera zooms in!
        // Phase 3 (5.8s -> end): Close macro around extracted hovering switch actuating at 2.0 mm!
        const zoomU = isHookPull ? eio(clamp((t - 2.0) / 3.4)) : 1;
        const pullU = isHookPull ? eio(clamp((t - 2.4) / 2.6)) : 1;
        const pullHeight = lerp(-0.36, 1.85, pullU);

        // Hero switch sits flush inside socket at pullU=0, lifts out to hovering height as pullU -> 1
        rig.heroSwitch.root.position.set(worldHeroX, pullHeight, worldHeroZ);
        rig.heroSwitch.root.scale.setScalar(0.84);

        // Wire puller descends briefly during extract (t ~ 2.1 -> 4.6) then retracts
        const pullerShow = isHookPull && t >= 1.9 && t <= 5.4;
        rig.fullKeyboard.pullerClaw.visible = pullerShow;
        if (pullerShow) {
          const clampIn = t < 2.6 ? eo((t - 1.9) / 0.7) : 1;
          const liftAway = t > 4.4 ? eio((t - 4.4) / 1.0) : 0;
          rig.fullKeyboard.pullerClaw.position.set(
            hk.x,
            pullHeight + 0.96 + (1 - clampIn) * 2.4 + liftAway * 3.2,
            hk.z
          );
        }

        rig.fullKeyboard.setTypingRipple(t, pullU);

        // Smooth camera dolly from Full Keyboard Wide Overview -> Extreme Macro on extracted 'A' switch!
        const widePos = new THREE.Vector3(
          lerp(-2.5, 2.2, p) + orbitOffset.yaw * 5,
          clamp(8.8 + orbitOffset.pitch * 4, 3.0, 14.0),
          14.8
        );
        const wideTarget = new THREE.Vector3(0, -0.35, 0.2);

        const macroOrbit = lerp(-0.48, 0.68, clamp((t - 4.8) / Math.max(4, duration - 4.8))) + orbitOffset.yaw;
        const macroPitch = clamp(0.32 + orbitOffset.pitch, -0.1, 1.1);
        const macroDist = sceneKey.includes("actuation") ? 3.55 : 4.4 + explode01 * 0.95;
        const macroTarget = new THREE.Vector3(worldHeroX, pullHeight + 0.12 + explode01 * 0.4, worldHeroZ);
        const macroPos = new THREE.Vector3(
          macroTarget.x + Math.sin(macroOrbit) * Math.cos(macroPitch) * macroDist,
          macroTarget.y + Math.sin(macroPitch) * macroDist + 0.25,
          macroTarget.z + Math.cos(macroOrbit) * Math.cos(macroPitch) * macroDist
        );

        rig.camera.position.lerpVectors(widePos, macroPos, zoomU);
        const lookPt = new THREE.Vector3().lerpVectors(wideTarget, macroTarget, zoomU);
        rig.camera.lookAt(lookPt);

        // Wait until switch is pulled out before internal press cycling (or manual press anytime!)
        const hookPress = isHookPull && t < 5.6 ? 0 : autoPress;
        const travel01 = manualPress ? 1.0 : explode01 > 0.2 ? 0 : hookPress;

        // Auto-peel keycap & top shell slightly after extract on hook so learner sees the inside mechanism!
        const postExtractReveal = isHookPull ? eo(clamp((t - 5.4) / 1.2)) * 0.42 : 0;

        rig.heroSwitch.setState({
          travel01,
          explode01: Math.max(explode01, postExtractReveal),
          xray,
          actuatedPulse: t,
          showKeycap: !xray,
          chatterAmplitude: 0,
        });

        const mm = (travel01 * 4.0).toFixed(1);
        setLiveMetric(
          isHookPull && t < 2.3
            ? "Full 60% ANSI Mechanical Keyboard"
            : isHookPull && t < 5.5
            ? "Pulling Key 'A' Switch Out of Hot-Swap Socket..."
            : `${mm} mm · ${travel01 >= 0.5 ? "Circuit Closed" : "Circuit Open"}`
        );
      } else {
        // Lesson 5 standalone close-up switch + PCB MCU
        rig.heroSwitch.root.position.set(0, 0.02, 0);
        rig.heroSwitch.root.scale.setScalar(1);
        const travel01 = manualPress ? 1.0 : explode01 > 0.2 ? 0 : autoPress;

        const baseYaw = lerp(-0.55, 0.72, p) + orbitOffset.yaw;
        const basePitch = clamp(0.38 + orbitOffset.pitch, -0.1, 1.15);
        const dist = !isHid ? 4.0 : 5.2 + explode01 * 1.1;

        rig.camera.position.set(
          Math.sin(baseYaw) * Math.cos(basePitch) * dist + (isHid ? 0.9 : 0),
          Math.sin(basePitch) * dist + 0.35,
          Math.cos(baseYaw) * Math.cos(basePitch) * dist
        );
        rig.camera.lookAt(isHid ? 0.9 : 0, explode01 * 0.45, 0);

        rig.heroSwitch.setState({
          travel01,
          explode01,
          xray,
          actuatedPulse: t,
          showKeycap: !xray,
          chatterAmplitude: !isHid ? 0.09 : 0,
        });

        if (isHid) {
          rig.hidPulses.forEach((m, i) => {
            const u = (t * 1.5 + i * 0.25) % 1;
            m.position.x = lerp(0.85, 3.6, u);
          });
        }

        const mm = (travel01 * 4.0).toFixed(1);
        setLiveMetric(
          !isHid
            ? "Bounce: 3 ms -> Debounced 5 ms"
            : `${mm} mm · ${travel01 >= 0.5 ? "Circuit Closed" : "Circuit Open"}`
        );
      }

      rig.renderer.render(rig.switchScene, rig.camera);
    } else if (mode === "stems") {
      const xray = xrayOverride ?? sceneKey.includes("stems");
      const baseYaw = lerp(-0.32, 0.34, p) + orbitOffset.yaw;
      const basePitch = clamp(0.36 + orbitOffset.pitch, -0.05, 1.1);
      const dist = xray ? 5.6 : 6.7;
      rig.camera.position.set(Math.sin(baseYaw) * dist, Math.sin(basePitch) * dist + 0.2, Math.cos(baseYaw) * dist);
      rig.camera.lookAt(0, 0.15, 0);

      const types: Array<"linear" | "tactile" | "clicky"> = ["linear", "tactile", "clicky"];
      rig.stemSwitches.forEach((sw, idx) => {
        const phase = (t * 0.78 + idx * 0.33) % 1;
        const autoP = phase < 0.45 ? Math.sin((phase / 0.45) * Math.PI) : 0;
        sw.setState({
          travel01: manualPress ? 1 : autoP,
          explode01,
          xray,
          showKeycap: !xray,
          stemType: types[idx],
          actuatedPulse: t,
        });
      });

      setLiveMetric(manualPress ? "4.0 mm · Bottomed Out" : "45 / 55 / 60 gf");
      rig.renderer.render(rig.stemsScene, rig.camera);
    } else if (mode === "matrix") {
      const xray = xrayOverride ?? sceneKey.includes("matrix");
      const baseYaw = lerp(-0.24, 0.24, p) + orbitOffset.yaw;
      const basePitch = clamp(0.76 + orbitOffset.pitch, 0.15, 1.25);
      const dist = 9.4;
      rig.camera.position.set(Math.sin(baseYaw) * Math.cos(basePitch) * dist, Math.sin(basePitch) * dist, Math.cos(baseYaw) * Math.cos(basePitch) * dist);
      rig.camera.lookAt(0, -0.1, 0.15);

      const scanRow = Math.floor((t * 1.45) % 4);
      const scanCol = Math.floor((t * 2.9) % 6);
      rig.matrixSwitches.forEach((sw, idx) => {
        const r = Math.floor(idx / 6);
        const c = idx % 6;
        const wave = Math.max(0, Math.sin(t * 5.2 - c * 0.45));
        sw.setState({
          travel01: manualPress ? 0.9 : r === scanRow ? wave * 0.9 : 0,
          explode01: explode01 * 0.5,
          xray,
          showKeycap: !xray,
          showDiode: xray,
          actuatedPulse: t,
        });
      });

      rig.rowTraces.forEach((tr, r) => {
        (tr.material as THREE.MeshStandardMaterial).emissiveIntensity = r === scanRow ? 2.8 : 0.25;
      });
      rig.colTraces.forEach((tr, c) => {
        (tr.material as THREE.MeshStandardMaterial).emissiveIntensity = c === scanCol ? 2.2 : 0.25;
      });

      setLiveMetric(`Row ${scanRow} × Col ${scanCol} · 1N4148 Diode Safe`);
      rig.renderer.render(rig.matrixScene, rig.camera);
    } else {
      // Cutaway + Stabilizers
      const baseYaw = lerp(-0.34, 0.34, p) + orbitOffset.yaw;
      const basePitch = clamp(0.42 + orbitOffset.pitch, 0.05, 1.15);
      const dist = 7.4;
      rig.camera.position.set(Math.sin(baseYaw) * Math.cos(basePitch) * dist, Math.sin(basePitch) * dist + 0.35, Math.cos(baseYaw) * Math.cos(basePitch) * dist);
      rig.camera.lookAt(0, 0.15, 0);

      rig.cutawayLayers.forEach((layer, idx) => {
        layer.group.position.y = layer.yBase + idx * explode01 * 0.32 - explode01 * 0.48;
      });
      const sbDrop = manualPress ? -0.22 : -Math.max(0, Math.sin(t * 2.6)) * 0.14;
      rig.spacebarGroup.position.y = 0.74 + explode01 * 1.45 + sbDrop * (1 - explode01);
      rig.stabWire.position.y = 0.44 + explode01 * 1.12 + sbDrop * (1 - explode01);

      setLiveMetric(explode01 > 0.2 ? "7 Acoustic Layers Separated" : "6.25u Stabilizer Balanced");
      rig.renderer.render(rig.cutawayScene, rig.camera);
    }
  }, [sceneKey, mode, t, speechSec, explodeOverride, xrayOverride, manualPress, orbitOffset]);

  const handlePress = () => {
    setManualPress(true);
    playMechanicalSwitchSound(mode === "stems" ? "clicky" : mode === "cutaway" ? "thock" : "linear");
  };

  return (
    <div
      data-testid={`mech-kbd-stage-${sceneKey}`}
      data-no-stage-pause="true"
      className="relative h-full w-full overflow-hidden bg-[#141720]"
    >
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        onPointerDown={(e) => {
          dragRef.current = { x: e.clientX, y: e.clientY, moved: false };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
          setOrbitOffset((prev) => ({
            yaw: prev.yaw - dx * 0.008,
            pitch: clamp(prev.pitch + dy * 0.007, -0.45, 0.75),
          }));
        }}
        onPointerUp={() => {
          if (dragRef.current && !dragRef.current.moved) {
            handlePress();
            setTimeout(() => setManualPress(false), 180);
          }
          dragRef.current = null;
        }}
        onPointerLeave={() => {
          dragRef.current = null;
        }}
        className="h-full w-full cursor-grab object-cover active:cursor-grabbing"
      />

      {/* Compact Floating 3D Toolbar (zero nested card/container!) */}
      <div className="absolute right-5 top-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onPointerDown={handlePress}
          onPointerUp={() => setManualPress(false)}
          onPointerLeave={() => setManualPress(false)}
          className="rounded-xl bg-[#FF4D1A] px-3.5 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-[#FF6336] active:scale-95"
        >
          Press Switch
        </button>
        <button
          type="button"
          onClick={() => setExplodeOverride((v) => !(v ?? false))}
          className={`rounded-xl px-3.5 py-2 text-xs font-bold shadow-lg transition ${
            explodeOverride ? "bg-[#38BDF8] text-[#090D16]" : "bg-white/95 text-[#111827] hover:bg-white"
          }`}
        >
          Explode Parts
        </button>
        <button
          type="button"
          onClick={() => setXrayOverride((v) => !(v ?? false))}
          className={`rounded-xl px-3.5 py-2 text-xs font-bold shadow-lg transition ${
            xrayOverride ? "bg-emerald-400 text-[#090D16]" : "bg-white/95 text-[#111827] hover:bg-white"
          }`}
        >
          X-Ray Shell
        </button>
      </div>

      {/* Single High-Contrast Live Readout Badge */}
      <div className="pointer-events-none absolute bottom-5 left-5 rounded-xl bg-white/95 px-3.5 py-1.5 font-mono text-xs font-bold text-[#111827] shadow-lg">
        {liveMetric}
      </div>
    </div>
  );
};
