"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  addInkEdges,
  buildGlassStripEnvironment,
  buildSwitch3D,
  clamp,
  lerp,
  makeHalftoneFloorTexture,
  makeHatchTexture,
  makeWoodTexture,
  playMechanicalSwitchSound,
  type SwitchRig,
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
 * LAB 1: GLASS SWITCH STUDIO 3D (Interactive Three.js WebGL Switch)
 * ============================================================================ */
function SwitchExplorerLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [travelMm, setTravelMm] = useState(0);
  const [explodePct, setExplodePct] = useState(0);
  const [xray, setXray] = useState(false);
  const [yaw, setYaw] = useState(0.58);
  const [pitch, setPitch] = useState(0.42);
  const draggingRef = useRef<{ x: number; y: number } | null>(null);
  const prevActuated = useRef(false);

  const actuated = travelMm >= 2.0;
  const forceGf = Math.round(35 + (travelMm / 4.0) * 28);

  useEffect(() => {
    if (actuated && !prevActuated.current) {
      playMechanicalSwitchSound("linear");
    }
    prevActuated.current = actuated;
  }, [actuated]);

  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    sw: SwitchRig;
    env: THREE.Texture;
  } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    renderer.setSize(960, 560, false);
    renderer.toneMapping = THREE.NeutralToneMapping;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050914);
    const env = buildGlassStripEnvironment(renderer, 0x38bdf8);
    scene.environment = env;

    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(4, 7, 5);
    scene.add(key);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7, 48),
      new THREE.MeshStandardMaterial({ color: 0x060b18, roughness: 0.16, metalness: 0.72 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.72;
    scene.add(floor);

    const sw = buildSwitch3D({
      mode: "glass",
      stemColor: 0xff4d1a,
      keycapColor: 0x1e293b,
      accentColor: 0x38bdf8,
      withCausticFloor: true,
    });
    scene.add(sw.root);

    const camera = new THREE.PerspectiveCamera(32, 960 / 560, 0.2, 60);
    threeRef.current = { renderer, scene, camera, sw, env };

    return () => {
      env.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const dist = 5.2 + (explodePct / 100) * 1.4;
    ctx.camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist + 0.45,
      Math.cos(yaw) * Math.cos(pitch) * dist
    );
    ctx.camera.lookAt(0, (explodePct / 100) * 0.45, 0);
    ctx.sw.setState({
      travel01: travelMm / 4.0,
      explode01: explodePct / 100,
      xray,
      actuatedPulse: actuated ? 1.5 : 0,
    });
    ctx.renderer.render(ctx.scene, ctx.camera);
  }, [travelMm, explodePct, xray, yaw, pitch, actuated]);

  return (
    <div className="grid h-full gap-4 lg:grid-cols-12">
      <div className="relative overflow-hidden rounded-2xl border border-[#1E293B] bg-[#050914] lg:col-span-8">
        <canvas
          ref={canvasRef}
          width={960}
          height={560}
          onPointerDown={(e) => {
            draggingRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            const dx = e.clientX - draggingRef.current.x;
            const dy = e.clientY - draggingRef.current.y;
            draggingRef.current = { x: e.clientX, y: e.clientY };
            setYaw((v) => v - dx * 0.01);
            setPitch((v) => clamp(v + dy * 0.008, -0.15, 1.15));
          }}
          onPointerUp={() => {
            draggingRef.current = null;
          }}
          onPointerLeave={() => {
            draggingRef.current = null;
          }}
          className="h-full w-full cursor-grab object-contain active:cursor-grabbing"
        />
        <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="rounded-lg bg-slate-900/85 px-3 py-1 font-mono text-xs font-semibold text-sky-300 ring-1 ring-sky-400/30">
            DRAG TO ORBIT 3D SWITCH
          </span>
          <span
            className={`rounded-lg px-3 py-1 font-mono text-xs font-bold ${
              actuated ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50" : "bg-slate-900/85 text-slate-300 ring-1 ring-white/15"
            }`}
          >
            {actuated ? "CIRCUIT CLOSED (ACTUATED >= 2.0 mm)" : "CIRCUIT OPEN"}
          </span>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 lg:col-span-4">
        <div className="space-y-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-600">Glass Product Studio 3D</div>
            <h3 className="text-lg font-bold text-slate-900">Inside 4.0 mm Keystroke</h3>
            <p className="mt-1 text-xs text-slate-600">
              Press and hold the keycap or scrub travel depth to watch the helical spring compress and gold crosspoint leaf snap shut at 2.0 mm.
            </p>
          </div>

          <button
            type="button"
            onPointerDown={() => setTravelMm(4.0)}
            onPointerUp={() => setTravelMm(0.0)}
            onPointerLeave={() => setTravelMm(0.0)}
            className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow transition active:scale-[0.98] hover:bg-slate-800"
          >
            HOLD KEYCAP DOWN (4.0 mm)
          </button>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Stem Travel Depth</span>
              <span className="font-mono text-sky-700">{travelMm.toFixed(2)} mm · {forceGf} gf</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={0.05}
              value={travelMm}
              onChange={(e) => setTravelMm(Number(e.target.value))}
              className="w-full accent-sky-600"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Exploded Cutaway View</span>
              <span className="font-mono text-slate-600">{explodePct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={explodePct}
              onChange={(e) => setExplodePct(Number(e.target.value))}
              className="w-full accent-orange-500"
            />
          </label>

          <button
            type="button"
            onClick={() => setXray((v) => !v)}
            className={`w-full rounded-xl border px-3 py-2 text-xs font-bold transition ${
              xray ? "border-sky-600 bg-sky-50 text-sky-800" : "border-slate-200 bg-slate-50 text-slate-700"
            }`}
          >
            {xray ? "Hide Top Housing (X-Ray ON)" : "Inspect Inner Leaf (Toggle X-Ray)"}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
          <div>
            <div className="text-[11px] text-slate-500">Pre-Travel</div>
            <div className="font-mono text-sm font-bold text-slate-900">2.0 mm</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Total</div>
            <div className="font-mono text-sm font-bold text-slate-900">4.0 mm</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Force</div>
            <div className="font-mono text-sm font-bold text-orange-600">{forceGf} gf</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 2: BRICK TOY STEMS & FORCE CURVE BENCH
 * ============================================================================ */
function StemsBrickLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selected, setSelected] = useState<"linear" | "tactile" | "clicky">("tactile");
  const [travelMm, setTravelMm] = useState(0);

  const curveForce = useMemo(() => {
    const x = travelMm;
    if (selected === "linear") return 35 + x * 6.5;
    if (selected === "tactile") {
      const bump = Math.exp(-Math.pow((x - 1.45) / 0.45, 2)) * 22;
      return 35 + x * 5.8 + bump;
    }
    const clickPeak = x < 1.9 ? Math.exp(-Math.pow((x - 1.6) / 0.35, 2)) * 26 : -8 * Math.exp(-(x - 2.0) * 3);
    return 38 + x * 5.5 + clickPeak;
  }, [selected, travelMm]);

  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    switches: SwitchRig[];
    oakTex: THREE.Texture;
  } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    renderer.setSize(960, 460, false);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.NeutralToneMapping;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f7);
    scene.add(new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.9));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sun.position.set(5, 8, 5);
    sun.castShadow = true;
    scene.add(sun);

    const oakTex = makeWoodTexture();
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.4, 8),
      new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.65 })
    );
    desk.position.y = -0.95;
    desk.receiveShadow = true;
    scene.add(desk);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.18, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 })
    );
    base.position.y = -0.68;
    base.receiveShadow = true;
    scene.add(base);

    const specs: Array<{ x: number; stem: number; cap: number; type: "linear" | "tactile" | "clicky" }> = [
      { x: -2.0, stem: 0xc91a09, cap: 0xf8fafc, type: "linear" },
      { x: 0.0, stem: 0xd97706, cap: 0xf2cd37, type: "tactile" },
      { x: 2.0, stem: 0x0055bf, cap: 0x237841, type: "clicky" },
    ];
    const switches = specs.map((s) => {
      const sw = buildSwitch3D({
        mode: "brick",
        stemColor: s.stem,
        keycapColor: s.cap,
        stemType: s.type,
        accentColor: s.stem,
      });
      sw.root.position.set(s.x, -0.08, 0);
      scene.add(sw.root);
      return sw;
    });

    const camera = new THREE.PerspectiveCamera(31, 960 / 460, 0.2, 50);
    camera.position.set(0, 2.25, 6.2);
    camera.lookAt(0, 0.1, 0);
    threeRef.current = { renderer, scene, camera, switches, oakTex };
    return () => {
      oakTex.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const targetX = selected === "linear" ? -2.0 : selected === "tactile" ? 0.0 : 2.0;
    ctx.camera.position.x = lerp(ctx.camera.position.x, targetX * 0.45, 0.35);
    ctx.camera.lookAt(targetX * 0.3, 0.1, 0);

    const types: Array<"linear" | "tactile" | "clicky"> = ["linear", "tactile", "clicky"];
    ctx.switches.forEach((sw, i) => {
      const active = types[i] === selected;
      sw.setState({
        travel01: active ? travelMm / 4.0 : 0,
        explode01: active ? 0.25 : 0,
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
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#EEF2F7] lg:col-span-8">
        <canvas ref={canvasRef} width={960} height={460} className="h-full w-full object-contain" />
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
              className={`rounded-xl px-4 py-2 text-xs font-bold shadow transition ${
                selected === kind ? "bg-slate-900 text-white" : "bg-white/95 text-slate-800 hover:bg-white"
              }`}
            >
              {kind === "linear" ? "Red Linear (Smooth)" : kind === "tactile" ? "Amber Tactile (Bump)" : "Blue Clicky (Click Jacket)"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4">
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-600">Brick Toy Studio · 12 fps Stem Test</div>
          <h3 className="text-lg font-bold text-slate-900">Force-Travel Personality Curve</h3>

          <svg viewBox="0 0 280 120" className="w-full rounded-xl border border-slate-200 bg-slate-50">
            <line x1="24" y1="104" x2="260" y2="104" stroke="#94A3B8" strokeWidth="1.2" />
            <line x1="24" y1="10" x2="24" y2="104" stroke="#94A3B8" strokeWidth="1.2" />
            <line x1="140" y1="10" x2="140" y2="104" stroke="#10B981" strokeDasharray="3 3" strokeWidth="1.2" />
            <polyline fill="none" stroke={selected === "linear" ? "#C91A09" : selected === "tactile" ? "#D97706" : "#0055BF"} strokeWidth="3" points={pts} />
            <circle
              cx={24 + (travelMm / 4) * 232}
              cy={clamp(104 - ((curveForce - 30) / 55) * 86, 8, 108)}
              r="5"
              fill="#111827"
            />
            <text x="142" y="20" fontSize="9" fill="#047857" fontWeight="bold">Actuation (2.0 mm)</text>
            <text x="200" y="116" fontSize="9" fill="#475569">4.0 mm</text>
          </svg>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Press Selected Switch</span>
              <span className="font-mono text-amber-700">{travelMm.toFixed(1)} mm · {Math.round(curveForce)} gf</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={0.1}
              value={travelMm}
              onChange={(e) => setTravelMm(Number(e.target.value))}
              className="w-full accent-amber-600"
            />
          </label>
        </div>

        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
          {selected === "linear"
            ? "Linear stem rails stay completely straight—offering a quiet, uninterrupted stroke popular for fast repeated taps."
            : selected === "tactile"
            ? "A raised bump on the stem legs creates crisp physical resistance right before the leaf closes."
            : "A loose white click-jacket rides down with the stem and snaps sharply at actuation, giving loud audible feedback."}
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 3: TILT-SHIFT MATRIX & GHOSTING LAB (4x4 3D Grid + Diodes ON/OFF)
 * ============================================================================ */
function MatrixTiltShiftLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [heldKeys, setHeldKeys] = useState<string[]>(["0-0", "0-1", "1-0"]);
  const [diodesOn, setDiodesOn] = useState(false);
  const [bandY, setBandY] = useState(48);

  const keyLabels = [
    ["Q", "W", "E", "R"],
    ["A", "S", "D", "F"],
    ["Z", "X", "C", "V"],
    ["SH", "CT", "AL", "SP"],
  ];

  // Detect matrix rectangle corners (r1,c1), (r1,c2), (r2,c1) -> ghosts (r2,c2) when diodes OFF!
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
    switches: SwitchRig[];
  } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    renderer.setSize(760, 480, false);
    renderer.shadowMap.enabled = true;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeafe);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 0.95));
    const sun = new THREE.DirectionalLight(0xfffbeb, 2.2);
    sun.position.set(5, 9, 4);
    sun.castShadow = true;
    scene.add(sun);

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.35, 7.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
    );
    plate.position.y = -0.5;
    scene.add(plate);

    const switches: SwitchRig[] = [];
    for (let r = 0; r < 4; r++) {
      for (let cIdx = 0; cIdx < 4; cIdx++) {
        const sw = buildSwitch3D({
          mode: "brick",
          stemColor: 0x0284c7,
          keycapColor: 0xf8fafc,
          accentColor: 0x38bdf8,
        });
        sw.root.scale.setScalar(0.84);
        sw.root.position.set((cIdx - 1.5) * 1.56, 0, (r - 1.5) * 1.56);
        scene.add(sw.root);
        switches.push(sw);
      }
    }

    const camera = new THREE.PerspectiveCamera(29, 760 / 480, 0.2, 50);
    camera.position.set(0.8, 7.5, 6.9);
    camera.lookAt(0, -0.2, 0);
    threeRef.current = { renderer, scene, camera, switches };
    return () => {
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
        travel01: isHeld ? 0.95 : isGhost ? 0.45 : 0,
        explode01: 0,
        showDiode: diodesOn,
        showKeycap: true,
        actuatedPulse: isHeld || isGhost ? 1.5 : 0,
      });
    });
    ctx.renderer.render(ctx.scene, ctx.camera);
  }, [heldKeys, diodesOn, ghostSet, bandY]);

  const toggleKey = (k: string) => {
    playMechanicalSwitchSound("tactile");
    setHeldKeys((prev) => (prev.includes(k) ? prev.filter((p) => p !== k) : [...prev, k]));
  };

  return (
    <div className="grid h-full gap-4 lg:grid-cols-12">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#DBEAFE] lg:col-span-7">
        <canvas ref={canvasRef} width={760} height={480} className="h-full w-full object-contain" />
        {/* Tilt-Shift focal strip CSS indicator */}
        <div
          className="pointer-events-none absolute inset-x-0 border-y-2 border-dashed border-sky-500/70 bg-sky-400/5"
          style={{ top: `${Math.max(10, bandY - 14)}%`, height: "28%" }}
        >
          <span className="ml-3 rounded bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] font-bold text-yellow-300">
            SHARP TILT-SHIFT PLANE
          </span>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700">4x4 Matrix Explorer (Only 8 MCU Wires!)</span>
            <button
              type="button"
              onClick={() => setDiodesOn((v) => !v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                diodesOn ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
              }`}
            >
              {diodesOn ? "Diodes: ON (NKRO Safe)" : "Diodes: OFF (Ghosting!)"}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 rounded-xl bg-slate-100 p-3">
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
                        ? "bg-sky-600 text-white shadow-inner"
                        : ghost
                        ? "animate-pulse bg-rose-500 text-white ring-2 ring-rose-300"
                        : "bg-white text-slate-800 shadow-sm hover:bg-slate-50"
                    }`}
                  >
                    {lbl}
                    {ghost ? " (GHOST)" : ""}
                  </button>
                );
              })
            )}
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Slide Tilt-Shift Focal Strip</span>
              <span className="font-mono">{bandY}%</span>
            </div>
            <input type="range" min={18} max={82} value={bandY} onChange={(e) => setBandY(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>
        </div>

        <div className={`rounded-xl p-3 text-xs font-medium ${ghostSet.size > 0 ? "bg-rose-50 text-rose-900" : "bg-emerald-50 text-emerald-900"}`}>
          {ghostSet.size > 0
            ? `Ghost detected! Holding 3 rectangle corners lets current sneak backwards into an unpressed key. Turn Diodes ON to block reverse flow.`
            : diodesOn
            ? "1N4148 diodes allow current one way only—zero ghost keys even when holding an entire row and column!"
            : "Press 3 keys forming an L-shape (e.g., Q + W + A) to trigger real electrical matrix ghosting!"}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 4: MEMPHIS DIORAMA ACOUSTIC CUTAWAY & STABILIZER LAB
 * ============================================================================ */
function MemphisCutawayLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spreadPct, setSpreadPct] = useState(55);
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
    halftoneTex: THREE.Texture;
  } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const renderer = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    renderer.setSize(880, 500, false);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfffcf6);
    scene.add(new THREE.HemisphereLight(0xfffcf6, 0x9f8cc2, 1.15));
    const sun = new THREE.DirectionalLight(0xffffff, 1.25);
    sun.position.set(4, 8, 5);
    scene.add(sun);

    const halftoneTex = makeHalftoneFloorTexture("#EAE1EE", "#9F8CC2");
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshStandardMaterial({ map: halftoneTex, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.3;
    scene.add(floor);

    const specs = [
      { col: "#B9A0FF", hex: 0xb9a0ff, h: 0.38 },
      { col: "#5EDFB0", hex: 0x5edfb0, h: 0.16 },
      { col: "#2FCB7A", hex: 0x2fcb7a, h: 0.18 },
      { col: "#FFD234", hex: 0xffd234, h: 0.12 },
      { col: "#5CC8FF", hex: 0x5cc8ff, h: 0.16 },
    ];
    const layers = specs.map((s) => {
      const grp = new THREE.Group();
      const hatch = makeHatchTexture(s.col);
      const mats = [
        new THREE.MeshToonMaterial({ color: s.hex }),
        new THREE.MeshToonMaterial({ color: s.hex }),
        new THREE.MeshToonMaterial({ color: s.hex }),
        new THREE.MeshToonMaterial({ color: s.hex }),
        new THREE.MeshBasicMaterial({ map: hatch }),
        new THREE.MeshToonMaterial({ color: s.hex }),
      ];
      const box = new THREE.Mesh(new THREE.BoxGeometry(5.6, s.h, 2.4), mats);
      addInkEdges(box, 0x25214a);
      grp.add(box);
      scene.add(grp);
      return grp;
    });

    const spacebar = new THREE.Group();
    const sb = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.44, 0.95), new THREE.MeshToonMaterial({ color: 0xff5a5f }));
    addInkEdges(sb, 0x25214a);
    spacebar.add(sb);
    scene.add(spacebar);

    const wire = new THREE.Group();
    const barMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.2 });
    const lBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.2, 12), barMat);
    lBar.rotation.z = Math.PI / 2;
    wire.add(lBar);
    scene.add(wire);

    const camera = new THREE.PerspectiveCamera(30, 880 / 500, 0.2, 50);
    camera.position.set(0.6, 3.3, 7.6);
    camera.lookAt(0, 0.2, 0);

    threeRef.current = { renderer, scene, camera, layers, spacebar, wire, halftoneTex };
    return () => {
      halftoneTex.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const sp = spreadPct / 100;
    ctx.layers.forEach((grp, idx) => {
      grp.position.y = -0.95 + idx * (0.24 + sp * 0.28);
    });
    const baseSbY = -0.95 + 5 * (0.24 + sp * 0.28) + 0.35;
    const dropY = tapSide ? -0.22 : 0;
    const tiltZ = !stabOn && tapSide === "left" ? 0.14 : !stabOn && tapSide === "right" ? -0.14 : 0;
    ctx.spacebar.position.y = baseSbY + dropY;
    ctx.spacebar.rotation.z = tiltZ;
    ctx.wire.visible = stabOn;
    ctx.wire.position.y = baseSbY - 0.22 + dropY;
    ctx.renderer.render(ctx.scene, ctx.camera);
  }, [spreadPct, plateType, stabOn, tapSide]);

  return (
    <div className="grid h-full gap-4 lg:grid-cols-12">
      <div className="overflow-hidden rounded-2xl border-2 border-[#25214A] bg-[#FFFCF6] lg:col-span-8">
        <canvas ref={canvasRef} width={880} height={500} className="h-full w-full object-contain" />
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4">
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">Memphis Diorama Cutaway</div>
          <h3 className="text-lg font-bold text-slate-900">Acoustic Stack & Stabilizers</h3>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Cutaway Layer Separation</span>
              <span className="font-mono">{spreadPct}%</span>
            </div>
            <input type="range" min={0} max={100} value={spreadPct} onChange={(e) => setSpreadPct(Number(e.target.value))} className="w-full accent-indigo-700" />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPlateType("pc");
                playMechanicalSwitchSound("thock");
              }}
              className={`rounded-xl px-3 py-2 text-xs font-bold ${plateType === "pc" ? "bg-indigo-700 text-white" : "bg-slate-100 text-slate-700"}`}
            >
              PC Plate (Deep Thock)
            </button>
            <button
              type="button"
              onClick={() => {
                setPlateType("alu");
                playMechanicalSwitchSound("clack");
              }}
              className={`rounded-xl px-3 py-2 text-xs font-bold ${plateType === "alu" ? "bg-indigo-700 text-white" : "bg-slate-100 text-slate-700"}`}
            >
              Aluminum (Crisp Clack)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setStabOn((v) => !v)}
            className={`w-full rounded-xl px-3 py-2 text-xs font-bold ${stabOn ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}`}
          >
            {stabOn ? "Spacebar Stabilizer Bar: INSTALLED" : "Stabilizer Bar: REMOVED (Watch It Tilt!)"}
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
                className="rounded-lg bg-slate-900 py-2 text-xs font-bold capitalize text-white hover:bg-slate-800"
              >
                Tap {side}
              </button>
            ))}
          </div>
        </div>

        <p className="rounded-xl bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-950">
          Without the bent steel stabilizer torsion wire, tapping the left edge tilts the 6.25u Spacebar instead of pushing straight down!
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * LAB 5: CONTACT BOUNCE, DEBOUNCE & USB HID PACKET LAB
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
      <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#050914] p-6 text-white lg:col-span-8">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-sky-400">
            OSCILLOSCOPE · LEAF BOUNCE vs MCU DEBOUNCE
          </span>
          <span className="rounded-md bg-slate-900 px-3 py-1 font-mono text-xs text-emerald-300 ring-1 ring-emerald-400/30">
            HID SCAN CODE: 0x04 (&apos;A&apos;) · {usbLatencyMs} ms
          </span>
        </div>

        <svg viewBox="0 0 600 220" className="my-2 w-full rounded-xl border border-slate-800 bg-slate-950 p-2">
          <text x="14" y="24" fontSize="11" fill="#F97316" fontFamily="monospace">
            RAW METAL LEAF SIGNAL ({chatterMs} ms bounce)
          </text>
          <polyline
            fill="none"
            stroke="#F97316"
            strokeWidth="2.5"
            points={
              chatterMs === 0
                ? "14,88 120,88 120,38 580,38"
                : chatterMs <= 3
                ? "14,88 120,88 120,38 148,38 148,88 176,88 176,38 580,38"
                : "14,88 120,88 120,38 144,38 144,88 168,88 168,38 198,38 198,88 228,88 228,38 580,38"
            }
          />
          {/* Debounce window highlight */}
          <rect x="120" y="102" width={debounceMs * 24} height="22" fill="rgba(56,189,248,0.22)" stroke="#38BDF8" strokeDasharray="3 2" />
          <text x="126" y="117" fontSize="10" fill="#7DD3FC" fontFamily="monospace">
            DEBOUNCE WINDOW ({debounceMs} ms)
          </text>

          <text x="14" y="150" fontSize="11" fill={chatterBug ? "#FB7185" : "#34D399"} fontFamily="monospace">
            {chatterBug ? "MCU OUTPUT -> DOUBLE CHATTER BUG!" : "MCU CLEAN OUTPUT -> 1 USB HID PACKET"}
          </text>
          <polyline
            fill="none"
            stroke={chatterBug ? "#FB7185" : "#34D399"}
            strokeWidth="3"
            points={
              chatterBug
                ? "14,198 120,198 120,160 175,160 175,198 215,198 215,160 580,160"
                : "14,198 120,198 120,160 580,160"
            }
          />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 p-4 ring-1 ring-white/10">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Monitor Output ({tapCount} taps)</div>
            <div className="font-mono text-2xl font-bold tracking-widest text-sky-300">{typedText}_</div>
          </div>
          <button
            type="button"
            onClick={triggerKeyPress}
            className="rounded-xl bg-sky-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-sky-400 active:scale-95"
          >
            PRESS KEY &apos;A&apos; (0x04)
          </button>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4">
        <div className="space-y-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-700">Signal Processing & USB HID</div>
            <h3 className="text-lg font-bold text-slate-900">Fix Contact Chatter Live</h3>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Spring Metal Chatter</span>
              <span className="font-mono text-orange-600">{chatterMs} ms</span>
            </div>
            <input type="range" min={0} max={8} value={chatterMs} onChange={(e) => setChatterMs(Number(e.target.value))} className="w-full accent-orange-500" />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Firmware Debounce Timer</span>
              <span className="font-mono text-sky-700">{debounceMs} ms</span>
            </div>
            <input type="range" min={0} max={10} value={debounceMs} onChange={(e) => setDebounceMs(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-700">USB Polling Frequency</div>
            <div className="grid grid-cols-3 gap-2">
              {([125, 1000, 8000] as const).map((hz) => (
                <button
                  key={hz}
                  type="button"
                  onClick={() => setPollingHz(hz)}
                  className={`rounded-lg py-2 font-mono text-xs font-bold ${
                    pollingHz === hz ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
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
          className="rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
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
