"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  applyRoomStudioEnvironment,
  buildHyperSwitch3D,
  buildSculptedKeycap,
  clamp,
  createHyperSurfaceMaps,
  lerp,
  playMechanicalSwitchSound,
  type HyperSwitchRig,
  type StudioMaps,
} from "./threeMiniatureEngine";

export type MechKbdDiagramId =
  | "mech-kbd-switch-lab"
  | "mech-kbd-stems-lab"
  | "mech-kbd-matrix-lab"
  | "mech-kbd-cutaway-lab"
  | "mech-kbd-debounce-lab";

export function isMechKbdLabDiagram(id: string): id is MechKbdDiagramId {
  return (
    id === "mech-kbd-switch-lab" ||
    id === "mech-kbd-stems-lab" ||
    id === "mech-kbd-matrix-lab" ||
    id === "mech-kbd-cutaway-lab" ||
    id === "mech-kbd-debounce-lab"
  );
}

/* ============================================================================
 * LAB 1: HYPER-REALISTIC SWITCH EXPLORER 3D
 * ============================================================================ */
function SwitchExplorerLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [targetTravel, setTargetTravel] = useState(0);
  const [explodePct, setExplodePct] = useState(0);
  const [xray, setXray] = useState(false);
  const [yaw, setYaw] = useState(0.55);
  const [pitch, setPitch] = useState(0.38);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  // Live damped spring animation state
  const animRef = useRef({ travel: 0, vel: 0, yaw: 0.55, pitch: 0.38, explode: 0 });
  const prevAct = useRef(false);

  const actuated = targetTravel >= 2.0;
  const forceGf = Math.round(35 + (targetTravel / 4.0) * 28);

  useEffect(() => {
    if (actuated && !prevAct.current) {
      playMechanicalSwitchSound("linear");
    }
    prevAct.current = actuated;
  }, [actuated]);

  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    sw: HyperSwitchRig;
    envTex: THREE.Texture;
    maps: StudioMaps;
  } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    renderer.setSize(960, 560, false);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141720);
    const envTex = applyRoomStudioEnvironment(renderer, scene);
    const maps = createHyperSurfaceMaps();

    const sun = new THREE.DirectionalLight(0xfffcf5, 2.7);
    sun.position.set(4.5, 8.5, 5.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.2, 12),
      new THREE.MeshStandardMaterial({ map: maps.feltMat, roughness: 0.92 })
    );
    floor.position.y = -0.78;
    floor.receiveShadow = true;
    scene.add(floor);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.3, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x3b4252, metalness: 0.85, roughness: 0.24, bumpMap: maps.aluBump, bumpScale: 0.006 })
    );
    base.position.y = -0.56;
    base.castShadow = true;
    base.receiveShadow = true;
    scene.add(base);

    const sw = buildHyperSwitch3D({
      housingMode: "clear-poly",
      stemColor: 0xe64833,
      keycapColor: 0xf4f2ec,
      legend: "A",
      legendHex: "#1E293B",
      accentColor: 0x0ea5e9,
      maps,
    });
    sw.root.position.y = 0.02;
    scene.add(sw.root);

    const camera = new THREE.PerspectiveCamera(30, 960 / 560, 0.2, 60);
    threeRef.current = { renderer, scene, camera, sw, envTex, maps };
    return () => {
      envTex.dispose();
      maps.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  // Continuous 60fps damped spring physics animation loop
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const ctx = threeRef.current;
      if (ctx) {
        const a = animRef.current;
        const stiffness = 0.22;
        const damping = 0.72;
        a.vel = (a.vel + (targetTravel - a.travel) * stiffness) * damping;
        a.travel += a.vel;
        a.yaw = lerp(a.yaw, yaw, 0.22);
        a.pitch = lerp(a.pitch, pitch, 0.22);
        a.explode = lerp(a.explode, explodePct / 100, 0.16);

        const dist = 5.0 + a.explode * 1.4;
        ctx.camera.position.set(
          Math.sin(a.yaw) * Math.cos(a.pitch) * dist,
          Math.sin(a.pitch) * dist + 0.38,
          Math.cos(a.yaw) * Math.cos(a.pitch) * dist
        );
        ctx.camera.lookAt(0, a.explode * 0.45, 0);
        ctx.sw.setState({
          travel01: a.travel / 4.0,
          explode01: a.explode,
          xray,
          showKeycap: !xray,
        });
        ctx.renderer.render(ctx.scene, ctx.camera);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetTravel, explodePct, xray, yaw, pitch]);

  return (
    <div className="grid h-full gap-4 lg:grid-cols-12">
      <div className="relative overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#F4F3EF] lg:col-span-8">
        <canvas
          ref={canvasRef}
          width={960}
          height={560}
          onPointerDown={(e) => {
            dragRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            const dx = e.clientX - dragRef.current.x;
            const dy = e.clientY - dragRef.current.y;
            dragRef.current = { x: e.clientX, y: e.clientY };
            setYaw((v) => v - dx * 0.01);
            setPitch((v) => clamp(v + dy * 0.008, -0.1, 1.15));
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onPointerLeave={() => {
            dragRef.current = null;
          }}
          className="h-full w-full cursor-grab object-cover active:cursor-grabbing"
        />
        <div className="pointer-events-none absolute bottom-3 left-3 flex gap-2">
          <span className="rounded-lg border border-[#E6E3DC] bg-white/90 px-3 py-1 font-mono text-xs font-semibold text-[#1B1A18] backdrop-blur-sm">
            {actuated ? "CIRCUIT CLOSED (2.0 mm)" : "CIRCUIT OPEN"}
          </span>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-white p-5 lg:col-span-4">
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#1B1A18]">3D Switch Inspector</h3>
            <p className="mt-1 text-xs text-[#6B6860]">
              Drag to orbit or press the sculpted keycap to test coil spring compression &amp; contact leaf closure.
            </p>
          </div>

          <button
            type="button"
            onPointerDown={() => setTargetTravel(4.0)}
            onPointerUp={() => setTargetTravel(0.0)}
            onPointerLeave={() => setTargetTravel(0.0)}
            className="w-full rounded-xl bg-[#1B1A18] px-4 py-3 text-sm font-semibold text-white shadow transition active:scale-[0.98] hover:bg-[#33312E]"
          >
            Hold Key Down (4.0 mm)
          </button>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-[#1B1A18]">
              <span>Travel Depth</span>
              <span className="font-mono text-[#395AFA]">{targetTravel.toFixed(1)} mm · {forceGf} gf</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={0.1}
              value={targetTravel}
              onChange={(e) => setTargetTravel(Number(e.target.value))}
              className="w-full accent-[#395AFA]"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-[#1B1A18]">
              <span>Exploded Cutaway</span>
              <span className="font-mono text-[#6B6860]">{explodePct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={explodePct}
              onChange={(e) => setExplodePct(Number(e.target.value))}
              className="w-full accent-[#D97706]"
            />
          </label>

          <button
            type="button"
            onClick={() => setXray((v) => !v)}
            className={`w-full rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              xray ? "border-[#035D44] bg-[#ECFDF5] text-[#035D44]" : "border-[#E6E3DC] bg-[#FCFBF8] text-[#1B1A18]"
            }`}
          >
            {xray ? "Hide Top Shell (X-Ray ON)" : "Inspect Inner Gold Leaf"}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E6E3DC] bg-[#FCFBF8] p-3 text-center">
          <div>
            <div className="text-[11px] text-[#6B6860]">Pre-Travel</div>
            <div className="font-mono text-sm font-bold text-[#1B1A18]">2.0 mm</div>
          </div>
          <div>
            <div className="text-[11px] text-[#6B6860]">Total</div>
            <div className="font-mono text-sm font-bold text-[#1B1A18]">4.0 mm</div>
          </div>
          <div>
            <div className="text-[11px] text-[#6B6860]">Force</div>
            <div className="font-mono text-sm font-bold text-[#D97706]">{forceGf} gf</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 2: LINEAR VS TACTILE VS CLICKY STEMS
 * ============================================================================ */
function StemsBrickLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selected, setSelected] = useState<"linear" | "tactile" | "clicky">("tactile");
  const [travelMm, setTravelMm] = useState(0);

  const curveForce = useMemo(() => {
    const x = travelMm;
    if (selected === "linear") return 35 + x * 6.5;
    if (selected === "tactile") return 35 + x * 5.8 + Math.exp(-Math.pow((x - 1.45) / 0.45, 2)) * 22;
    const clickPeak = x < 1.9 ? Math.exp(-Math.pow((x - 1.6) / 0.35, 2)) * 26 : -8 * Math.exp(-(x - 2.0) * 3);
    return 38 + x * 5.5 + clickPeak;
  }, [selected, travelMm]);

  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    switches: HyperSwitchRig[];
    envTex: THREE.Texture;
    maps: StudioMaps;
  } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    renderer.setSize(960, 460, false);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141720);
    const envTex = applyRoomStudioEnvironment(renderer, scene);
    const maps = createHyperSurfaceMaps();

    const sun = new THREE.DirectionalLight(0xfffcf5, 2.6);
    sun.position.set(5, 8, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.4, 8),
      new THREE.MeshStandardMaterial({ map: maps.woodDesk, roughness: 0.56 })
    );
    desk.position.y = -0.95;
    desk.receiveShadow = true;
    scene.add(desk);

    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(6.3, 0.3, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x2f3542, metalness: 0.82, roughness: 0.28, bumpMap: maps.aluBump, bumpScale: 0.005 })
    );
    tray.position.y = -0.58;
    tray.castShadow = true;
    tray.receiveShadow = true;
    scene.add(tray);

    const specs: Array<{ x: number; stem: number; cap: number; legend: string; type: "linear" | "tactile" | "clicky" }> = [
      { x: -1.9, stem: 0xdc2626, cap: 0xf4f2ec, legend: "LIN", type: "linear" },
      { x: 0.0, stem: 0xd97706, cap: 0xfaf0ca, legend: "TAC", type: "tactile" },
      { x: 1.9, stem: 0x0284c7, cap: 0xdbeafe, legend: "CLK", type: "clicky" },
    ];
    const switches = specs.map((s) => {
      const sw = buildHyperSwitch3D({
        housingMode: "clear-poly",
        stemColor: s.stem,
        keycapColor: s.cap,
        legend: s.legend,
        stemType: s.type,
        accentColor: s.stem,
        maps,
      });
      sw.root.position.set(s.x, -0.02, 0);
      scene.add(sw.root);
      return sw;
    });

    const camera = new THREE.PerspectiveCamera(30, 960 / 460, 0.2, 50);
    camera.position.set(0, 2.2, 6.2);
    camera.lookAt(0, 0.1, 0);
    threeRef.current = { renderer, scene, camera, switches, envTex, maps };
    return () => {
      envTex.dispose();
      maps.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const targetX = selected === "linear" ? -1.9 : selected === "tactile" ? 0.0 : 1.9;
    ctx.camera.position.x = lerp(ctx.camera.position.x, targetX * 0.45, 0.35);
    ctx.camera.lookAt(targetX * 0.3, 0.1, 0);

    const types: Array<"linear" | "tactile" | "clicky"> = ["linear", "tactile", "clicky"];
    ctx.switches.forEach((sw, i) => {
      const active = types[i] === selected;
      sw.setState({
        travel01: active ? travelMm / 4.0 : 0,
        explode01: active ? 0.22 : 0,
        xray: active,
        showKeycap: !active,
        stemType: types[i],
      });
    });
    ctx.renderer.render(ctx.scene, ctx.camera);
  }, [selected, travelMm]);

  const pts = useMemo(() => {
    const res: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = (i / 40) * 4;
      let yForce = 35 + x * 6.5;
      if (selected === "tactile") yForce = 35 + x * 5.8 + Math.exp(-Math.pow((x - 1.45) / 0.45, 2)) * 22;
      if (selected === "clicky") yForce = 38 + x * 5.5 + (x < 1.9 ? Math.exp(-Math.pow((x - 1.6) / 0.35, 2)) * 26 : -8 * Math.exp(-(x - 2.0) * 3));
      const sx = 24 + (x / 4) * 232;
      const sy = 104 - ((yForce - 30) / 55) * 86;
      res.push(`${sx.toFixed(1)},${clamp(sy, 8, 108).toFixed(1)}`);
    }
    return res.join(" ");
  }, [selected]);

  return (
    <div className="grid h-full gap-4 lg:grid-cols-12">
      <div className="relative overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#F4F3EF] lg:col-span-8">
        <canvas ref={canvasRef} width={960} height={460} className="h-full w-full object-cover" />
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap justify-center gap-2">
          {(["linear", "tactile", "clicky"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => {
                setSelected(kind);
                setTravelMm(2.6);
                playMechanicalSwitchSound(kind);
              }}
              className={`rounded-xl px-4 py-2 text-xs font-semibold shadow-sm transition ${
                selected === kind ? "bg-[#1B1A18] text-white" : "border border-[#E6E3DC] bg-white/95 text-[#1B1A18] hover:bg-white"
              }`}
            >
              {kind === "linear" ? "Red Linear (45 gf)" : kind === "tactile" ? "Amber Tactile (55 gf)" : "Blue Clicky (60 gf)"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E6E3DC] bg-white p-5 lg:col-span-4">
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#1B1A18]">Force vs Travel Profile</h3>

          <svg viewBox="0 0 280 120" className="w-full rounded-xl border border-[#E6E3DC] bg-[#FCFBF8]">
            <line x1="24" y1="104" x2="260" y2="104" stroke="#94A3B8" strokeWidth="1.2" />
            <line x1="24" y1="10" x2="24" y2="104" stroke="#94A3B8" strokeWidth="1.2" />
            <line x1="140" y1="10" x2="140" y2="104" stroke="#10B981" strokeDasharray="3 3" strokeWidth="1.2" />
            <polyline fill="none" stroke={selected === "linear" ? "#DC2626" : selected === "tactile" ? "#D97706" : "#0284C7"} strokeWidth="3" points={pts} />
            <circle
              cx={24 + (travelMm / 4) * 232}
              cy={clamp(104 - ((curveForce - 30) / 55) * 86, 8, 108)}
              r="5"
              fill="#1B1A18"
            />
            <text x="142" y="20" fontSize="9" fill="#047857" fontWeight="bold">Actuation (2.0 mm)</text>
            <text x="200" y="116" fontSize="9" fill="#6B6860">4.0 mm</text>
          </svg>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-[#1B1A18]">
              <span>Stem Compression</span>
              <span className="font-mono text-[#D97706]">{travelMm.toFixed(1)} mm · {Math.round(curveForce)} gf</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={0.1}
              value={travelMm}
              onChange={(e) => setTravelMm(Number(e.target.value))}
              className="w-full accent-[#D97706]"
            />
          </label>
        </div>

        <p className="rounded-xl border border-[#E6E3DC] bg-[#FCFBF8] p-3 text-xs leading-relaxed text-[#6B6860]">
          {selected === "linear"
            ? "Linear stems slide smoothly down straight rails with zero mid-stroke resistance spike."
            : selected === "tactile"
            ? "A raised bump on the stem leg deflects the copper leaf just before actuation."
            : "A dual-piece floating click-jacket snaps sharply onto the housing floor at 2.0 mm."}
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 3: TILT-SHIFT MATRIX & GHOSTING GRID
 * ============================================================================ */
function MatrixTiltShiftLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [heldKeys, setHeldKeys] = useState<string[]>(["0-0", "0-1", "1-0"]);
  const [diodesOn, setDiodesOn] = useState(false);

  const keyLabels = [
    ["Q", "W", "E", "R"],
    ["A", "S", "D", "F"],
    ["Z", "X", "C", "V"],
    ["SH", "CT", "AL", "SP"],
  ];

  const ghostSet = useMemo(() => {
    const out = new Set<string>();
    if (diodesOn) return out;
    const held = new Set(heldKeys);
    for (let r1 = 0; r1 < 4; r1++) {
      for (let r2 = 0; r2 < 4; r2++) {
        if (r1 === r2) continue;
        for (let c1 = 0; c1 < 4; c1++) {
          for (let c2 = 0; c2 < 4; c2++) {
            if (c1 === c2) continue;
            if (held.has(`${r1}-${c1}`) && held.has(`${r1}-${c2}`) && held.has(`${r2}-${c1}`) && !held.has(`${r2}-${c2}`)) {
              out.add(`${r2}-${c2}`);
            }
          }
        }
      }
    }
    return out;
  }, [heldKeys, diodesOn]);

  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    switches: HyperSwitchRig[];
    envTex: THREE.Texture;
    maps: StudioMaps;
  } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    renderer.setSize(760, 480, false);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141720);
    const envTex = applyRoomStudioEnvironment(renderer, scene);
    const maps = createHyperSurfaceMaps();

    const sun = new THREE.DirectionalLight(0xfffcf5, 2.6);
    sun.position.set(5, 9, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.44, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x3b4252, metalness: 0.85, roughness: 0.24, bumpMap: maps.aluBump, bumpScale: 0.005 })
    );
    chassis.position.y = -0.52;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    scene.add(chassis);

    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.12, 6.6),
      new THREE.MeshStandardMaterial({ map: maps.pcbMap, roughness: 0.35 })
    );
    pcb.position.y = -0.26;
    scene.add(pcb);

    const switches: HyperSwitchRig[] = [];
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const sw = buildHyperSwitch3D({
          housingMode: "smoked",
          stemColor: 0x0284c7,
          keycapColor: 0xf4f2ec,
          legend: keyLabels[r]?.[col],
          accentColor: 0x0ea5e9,
          maps,
        });
        sw.root.scale.setScalar(0.84);
        sw.root.position.set((col - 1.5) * 1.48, 0.02, (r - 1.5) * 1.48);
        scene.add(sw.root);
        switches.push(sw);
      }
    }

    const camera = new THREE.PerspectiveCamera(29, 760 / 480, 0.2, 50);
    camera.position.set(0.6, 7.4, 6.6);
    camera.lookAt(0, -0.15, 0);
    threeRef.current = { renderer, scene, camera, switches, envTex, maps };
    return () => {
      envTex.dispose();
      maps.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    ctx.switches.forEach((sw, idx) => {
      const r = Math.floor(idx / 4);
      const col = idx % 4;
      const keyId = `${r}-${col}`;
      const isHeld = heldKeys.includes(keyId);
      const isGhost = ghostSet.has(keyId);
      sw.setState({
        travel01: isHeld ? 0.95 : isGhost ? 0.52 : 0,
        explode01: 0,
        showDiode: diodesOn,
        showKeycap: true,
        actuatedPulse: isHeld || isGhost ? 1.5 : 0,
      });
    });
    ctx.renderer.render(ctx.scene, ctx.camera);
  }, [heldKeys, diodesOn, ghostSet]);

  const toggleKey = (k: string) => {
    playMechanicalSwitchSound("tactile");
    setHeldKeys((prev) => (prev.includes(k) ? prev.filter((p) => p !== k) : [...prev, k]));
  };

  return (
    <div className="grid h-full gap-4 lg:grid-cols-12">
      <div className="relative overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#F4F3EF] lg:col-span-7">
        <canvas ref={canvasRef} width={760} height={480} className="h-full w-full object-cover" />
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E6E3DC] bg-white p-5 lg:col-span-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1B1A18]">4×4 Diode Matrix Grid</h3>
            <button
              type="button"
              onClick={() => setDiodesOn((v) => !v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                diodesOn ? "bg-[#035D44] text-white" : "bg-rose-600 text-white"
              }`}
            >
              {diodesOn ? "Diodes ON (NKRO)" : "Diodes OFF (Ghosting!)"}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 rounded-xl border border-[#E6E3DC] bg-[#FCFBF8] p-3">
            {keyLabels.flatMap((row, r) =>
              row.map((lbl, cIdx) => {
                const k = `${r}-${cIdx}`;
                const held = heldKeys.includes(k);
                const ghost = ghostSet.has(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => toggleKey(k)}
                    className={`rounded-lg py-2.5 text-xs font-bold transition ${
                      held
                        ? "bg-[#395AFA] text-white shadow-inner"
                        : ghost
                        ? "animate-pulse bg-rose-500 text-white ring-2 ring-rose-300"
                        : "border border-[#E6E3DC] bg-white text-[#1B1A18] hover:bg-[#F4F3F0]"
                    }`}
                  >
                    {lbl}
                    {ghost ? "!" : ""}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={`rounded-xl border p-3 text-xs font-medium ${ghostSet.size > 0 ? "border-rose-200 bg-rose-50 text-rose-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
          {ghostSet.size > 0
            ? `Ghost signal triggered on ${[...ghostSet].join(", ")}! Enable 1N4148 diodes to block reverse current.`
            : diodesOn
            ? "One-way diodes active — zero false ghosts regardless of simultaneous keys."
            : "Click 3 keys forming a rectangle corner to observe real matrix ghosting."}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 4: 7-LAYER ACOUSTIC CUTAWAY & STABILIZER LAB
 * ============================================================================ */
function MemphisCutawayLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spreadPct, setSpreadPct] = useState(50);
  const [plateType, setPlateType] = useState<"alu" | "pc">("pc");
  const [stabOn, setStabOn] = useState(true);
  const [tapSide, setTapSide] = useState<"left" | "center" | "right" | null>(null);

  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    layers: THREE.Group[];
    spacebar: THREE.Group;
    wire: THREE.Group;
    envTex: THREE.Texture;
    maps: StudioMaps;
  } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    renderer.setSize(880, 500, false);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141720);
    const envTex = applyRoomStudioEnvironment(renderer, scene);
    const maps = createHyperSurfaceMaps();

    const sun = new THREE.DirectionalLight(0xfffcf5, 2.6);
    sun.position.set(4, 8, 5);
    sun.castShadow = true;
    scene.add(sun);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshStandardMaterial({ map: maps.feltMat, roughness: 0.94 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.25;
    floor.receiveShadow = true;
    scene.add(floor);

    const specs = [
      { h: 0.36, mat: new THREE.MeshStandardMaterial({ color: 0xc9c5bc, metalness: 0.85, roughness: 0.24, bumpMap: maps.aluBump, bumpScale: 0.005 }) },
      { h: 0.14, mat: new THREE.MeshStandardMaterial({ map: maps.foamHatch, roughness: 0.92 }) },
      { h: 0.14, mat: new THREE.MeshStandardMaterial({ map: maps.pcbMap, roughness: 0.36 }) },
      { h: 0.1, mat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 }) },
      { h: 0.14, mat: new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, transmission: 0.55, roughness: 0.18 }) },
    ];
    const layers = specs.map((s) => {
      const grp = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(6.2, s.h, 2.5), s.mat);
      box.castShadow = true;
      box.receiveShadow = true;
      grp.add(box);
      scene.add(grp);
      return grp;
    });

    const spacebar = buildSculptedKeycap({
      legend: "SPACE",
      color: 0xe64833,
      legendHex: "#FFFFFF",
      widthU: 4.3,
      maps,
    });
    scene.add(spacebar);

    const wire = new THREE.Group();
    const barMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.95, roughness: 0.12 });
    const lBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.7, 14), barMat);
    lBar.rotation.z = Math.PI / 2;
    wire.add(lBar);
    scene.add(wire);

    const camera = new THREE.PerspectiveCamera(29, 880 / 500, 0.2, 50);
    camera.position.set(0.6, 3.1, 7.6);
    camera.lookAt(0, 0.2, 0);

    threeRef.current = { renderer, scene, camera, layers, spacebar, wire, envTex, maps };
    return () => {
      envTex.dispose();
      maps.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const sp = spreadPct / 100;
    ctx.layers.forEach((grp, idx) => {
      grp.position.y = -0.92 + idx * (0.22 + sp * 0.28);
    });
    const baseSbY = -0.92 + 5 * (0.22 + sp * 0.28) + 0.35;
    const dropY = tapSide ? -0.22 : 0;
    const tiltZ = !stabOn && tapSide === "left" ? 0.13 : !stabOn && tapSide === "right" ? -0.13 : 0;
    ctx.spacebar.position.y = baseSbY + dropY;
    ctx.spacebar.rotation.z = tiltZ;
    ctx.wire.visible = stabOn;
    ctx.wire.position.y = baseSbY - 0.22 + dropY;
    ctx.renderer.render(ctx.scene, ctx.camera);
  }, [spreadPct, plateType, stabOn, tapSide]);

  return (
    <div className="grid h-full gap-4 lg:grid-cols-12">
      <div className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#F4F3EF] lg:col-span-8">
        <canvas ref={canvasRef} width={880} height={500} className="h-full w-full object-cover" />
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E6E3DC] bg-white p-5 lg:col-span-4">
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#1B1A18]">Acoustic Layers &amp; Stabilizer</h3>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-[#1B1A18]">
              <span>Layer Separation</span>
              <span className="font-mono text-[#6B6860]">{spreadPct}%</span>
            </div>
            <input type="range" min={0} max={100} value={spreadPct} onChange={(e) => setSpreadPct(Number(e.target.value))} className="w-full accent-[#1B1A18]" />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPlateType("pc");
                playMechanicalSwitchSound("thock");
              }}
              className={`rounded-xl px-3 py-2 text-xs font-semibold ${plateType === "pc" ? "bg-[#1B1A18] text-white" : "border border-[#E6E3DC] bg-[#FCFBF8] text-[#1B1A18]"}`}
            >
              PC Plate (Thock)
            </button>
            <button
              type="button"
              onClick={() => {
                setPlateType("alu");
                playMechanicalSwitchSound("clack");
              }}
              className={`rounded-xl px-3 py-2 text-xs font-semibold ${plateType === "alu" ? "bg-[#1B1A18] text-white" : "border border-[#E6E3DC] bg-[#FCFBF8] text-[#1B1A18]"}`}
            >
              Aluminum (Clack)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setStabOn((v) => !v)}
            className={`w-full rounded-xl px-3 py-2 text-xs font-semibold ${stabOn ? "bg-[#035D44] text-white" : "bg-rose-600 text-white"}`}
          >
            {stabOn ? "Stabilizer Bar: Installed" : "Stabilizer Bar: Removed"}
          </button>

          <div className="grid grid-cols-3 gap-1.5">
            {(["left", "center", "right"] as const).map((side) => (
              <button
                key={side}
                type="button"
                onPointerDown={() => {
                  setTapSide(side);
                  playMechanicalSwitchSound(plateType === "pc" ? "thock" : "clack");
                }}
                onPointerUp={() => setTapSide(null)}
                onPointerLeave={() => setTapSide(null)}
                className="rounded-lg bg-[#1B1A18] py-2 text-xs font-semibold capitalize text-white hover:bg-[#33312E]"
              >
                Tap {side}
              </button>
            ))}
          </div>
        </div>

        <p className="rounded-xl border border-[#E6E3DC] bg-[#FCFBF8] p-3 text-xs leading-relaxed text-[#6B6860]">
          Remove the stabilizer bar and tap Left vs Right to see why wide keys tilt without a torsion bar.
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 5: DEBOUNCE & USB HID PACKET LAB
 * ============================================================================ */
function DebounceUsbLab() {
  const [chatterMs, setChatterMs] = useState(5);
  const [debounceMs, setDebounceMs] = useState(5);
  const [pollingHz, setPollingHz] = useState<125 | 1000 | 8000>(1000);
  const [typedText, setTypedText] = useState("A");
  const [tapCount, setTapCount] = useState(1);

  const chatterBug = chatterMs > debounceMs;
  const usbLatencyMs = (1000 / pollingHz).toFixed(pollingHz === 8000 ? 3 : 1);

  const triggerKeyPress = () => {
    playMechanicalSwitchSound("clicky");
    setTapCount((c) => c + 1);
    const out = chatterBug ? "AA" : "A";
    setTypedText((prev) => (prev + out).slice(-14));
  };

  return (
    <div className="grid h-full gap-4 lg:grid-cols-12">
      <div className="flex flex-col justify-between rounded-2xl border border-[#E6E3DC] bg-[#FCFBF8] p-6 text-[#1B1A18] lg:col-span-8">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#395AFA]">
            Contact Leaf Signal vs Firmware Debounce
          </span>
          <span className="rounded-lg border border-[#E6E3DC] bg-white px-3 py-1 font-mono text-xs font-semibold text-[#035D44]">
            HID 0x04 (&apos;A&apos;) · {usbLatencyMs} ms
          </span>
        </div>

        <svg viewBox="0 0 600 220" className="my-2 w-full rounded-xl border border-[#E6E3DC] bg-white p-2">
          <text x="14" y="24" fontSize="11" fill="#D97706" fontFamily="monospace" fontWeight="bold">
            RAW METAL BOUNCE ({chatterMs} ms)
          </text>
          <polyline
            fill="none"
            stroke="#D97706"
            strokeWidth="2.5"
            points={
              chatterMs === 0
                ? "14,88 120,88 120,38 580,38"
                : chatterMs <= 3
                ? "14,88 120,88 120,38 148,38 148,88 176,88 176,38 580,38"
                : "14,88 120,88 120,38 144,38 144,88 168,88 168,38 198,38 198,88 228,88 228,38 580,38"
            }
          />
          <rect x="120" y="102" width={debounceMs * 24} height="22" fill="rgba(57,90,250,0.12)" stroke="#395AFA" strokeDasharray="3 2" />
          <text x="126" y="117" fontSize="10" fill="#395AFA" fontFamily="monospace" fontWeight="bold">
            DEBOUNCE TIMER ({debounceMs} ms)
          </text>

          <text x="14" y="150" fontSize="11" fill={chatterBug ? "#E11D48" : "#035D44"} fontFamily="monospace" fontWeight="bold">
            {chatterBug ? "DOUBLE CHATTER BUG DETECTED!" : "CLEAN HID PACKET READY"}
          </text>
          <polyline
            fill="none"
            stroke={chatterBug ? "#E11D48" : "#035D44"}
            strokeWidth="3"
            points={
              chatterBug
                ? "14,198 120,198 120,160 175,160 175,198 215,198 215,160 580,160"
                : "14,198 120,198 120,160 580,160"
            }
          />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-white p-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6860]">Live Buffer ({tapCount} taps)</div>
            <div className="font-mono text-2xl font-bold tracking-widest text-[#1B1A18]">{typedText}_</div>
          </div>
          <button
            type="button"
            onClick={triggerKeyPress}
            className="rounded-xl bg-[#1B1A18] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#33312E] active:scale-95"
          >
            Press Key &apos;A&apos; (0x04)
          </button>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-white p-5 lg:col-span-4">
        <div className="space-y-4">
          <h3 className="text-base font-bold text-[#1B1A18]">Debounce &amp; Polling Controls</h3>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-[#1B1A18]">
              <span>Spring Chatter</span>
              <span className="font-mono text-[#D97706]">{chatterMs} ms</span>
            </div>
            <input type="range" min={0} max={8} value={chatterMs} onChange={(e) => setChatterMs(Number(e.target.value))} className="w-full accent-[#D97706]" />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-[#1B1A18]">
              <span>Firmware Debounce</span>
              <span className="font-mono text-[#395AFA]">{debounceMs} ms</span>
            </div>
            <input type="range" min={0} max={10} value={debounceMs} onChange={(e) => setDebounceMs(Number(e.target.value))} className="w-full accent-[#395AFA]" />
          </label>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#1B1A18]">USB Polling Rate</div>
            <div className="grid grid-cols-3 gap-2">
              {([125, 1000, 8000] as const).map((hz) => (
                <button
                  key={hz}
                  type="button"
                  onClick={() => setPollingHz(hz)}
                  className={`rounded-lg py-2 font-mono text-xs font-bold ${
                    pollingHz === hz ? "bg-[#1B1A18] text-white" : "border border-[#E6E3DC] bg-[#FCFBF8] text-[#1B1A18]"
                  }`}
                >
                  {hz} Hz
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setTypedText("A");
            setTapCount(1);
          }}
          className="rounded-xl border border-[#E6E3DC] py-2 text-xs font-semibold text-[#6B6860] hover:bg-[#FCFBF8]"
        >
          Clear Monitor Buffer
        </button>
      </div>
    </div>
  );
}

export function MechKbdLabView({ diagramId }: { diagramId: MechKbdDiagramId }) {
  switch (diagramId) {
    case "mech-kbd-switch-lab":
      return <SwitchExplorerLab />;
    case "mech-kbd-stems-lab":
      return <StemsBrickLab />;
    case "mech-kbd-matrix-lab":
      return <MatrixTiltShiftLab />;
    case "mech-kbd-cutaway-lab":
      return <MemphisCutawayLab />;
    case "mech-kbd-debounce-lab":
      return <DebounceUsbLab />;
  }
}
