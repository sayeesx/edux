"use client";

import React, { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  AdaptiveDpr,
  AdaptiveEvents,
  ContactShadows,
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  PerformanceMonitor,
  Stars,
  useAnimations,
  useGLTF,
} from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  AlertTriangle,
  Box,
  Expand,
  Video,
} from "@/components/ui/EduxIcons";
import {
  DIAGRAM_LIBRARY,
  type Approved3DAssetDefinition,
  type Part3DSpec,
} from "@edux/visual-engine";
import { useAppStore } from "@/store/useAppStore";
import { AccurateDiagramPlate } from "./AccurateTextbookDiagrams";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";

interface ExplodeEntry {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  dir: THREE.Vector3;
}

export interface PartWorldBounds {
  center: [number, number, number];
  radius: number;
}

type FunctionFlowKind =
  | "water_uptake"
  | "vascular_ascent"
  | "photon_capture"
  | "gas_exchange"
  | "electron_proton"
  | "sugar_export"
  | "structure";

const PART_FUNCTION_META: Record<string, { fn: string; flow: FunctionFlowKind }> = {
  // 1. Living Plant
  sun: { fn: "Radiates 400–700 nm photons powering photosynthesis", flow: "photon_capture" },
  roots: { fn: "Absorbs soil H₂O & mineral ions", flow: "water_uptake" },
  stem: { fn: "Conducts water upward & elevates leaves", flow: "vascular_ascent" },
  leaves: { fn: "Broad solar blades capturing photons", flow: "photon_capture" },
  leaf_veins: { fn: "Delivers xylem H₂O · exports phloem sugar", flow: "vascular_ascent" },
  flower: { fn: "Powered by leaf sugars to form seeds", flow: "sugar_export" },
  plant_cells: { fn: "Holds turgor pressure & positions plastids", flow: "structure" },
  chlorophyll: { fn: "Absorbs blue & red wavelengths of light", flow: "photon_capture" },

  // 2. Plant Water Transport
  soil_water: { fn: "Capillary H₂O films coat mineral grains", flow: "water_uptake" },
  root_hairs: { fn: "Draws soil water inward by osmosis", flow: "water_uptake" },
  root_cortex: { fn: "Filters water across Casparian strip", flow: "water_uptake" },
  xylem: { fn: "Lifts unbroken H₂O column under tension", flow: "vascular_ascent" },
  stem_cutaway: { fn: "Protects internal vascular conduits", flow: "vascular_ascent" },
  leaf_mesophyll: { fn: "Hydrates chloroplasts for photolysis", flow: "photon_capture" },
  water_flow: { fn: "Hydrogen bonds chain rising H₂O molecules", flow: "vascular_ascent" },
  transpiration: { fn: "Evaporation pull lifts water from roots", flow: "gas_exchange" },

  // 3. Leaf Cross-Section
  cuticle: { fn: "Waxy barrier preventing water loss", flow: "structure" },
  upper_epidermis: { fn: "Clear cell layer transmitting sunlight", flow: "photon_capture" },
  palisade_mesophyll: { fn: "Dense chloroplast columns trapping light", flow: "photon_capture" },
  spongy_mesophyll: { fn: "Circulates CO₂ across moist cell walls", flow: "gas_exchange" },
  air_spaces: { fn: "Internal gas-diffusion corridors", flow: "gas_exchange" },
  vein: { fn: "Bundle sheath enclosing xylem & phloem", flow: "structure" },
  phloem: { fn: "Transports sucrose to growing organs", flow: "sugar_export" },
  lower_epidermis: { fn: "Abaxial skin studded with stomata", flow: "structure" },
  guard_cells: { fn: "Bows open with turgor · closes in drought", flow: "gas_exchange" },
  stomata: { fn: "Admits CO₂ · releases O₂ & H₂O vapour", flow: "gas_exchange" },

  // 4. Chloroplast 3D
  outer_membrane: { fn: "Porous outer organelle envelope", flow: "structure" },
  inner_membrane: { fn: "Controls triose-phosphate & ion traffic", flow: "structure" },
  grana: { fn: "Stacked thylakoid discs trapping light", flow: "photon_capture" },
  thylakoids: { fn: "Acidic lumen stores H⁺ proton force", flow: "electron_proton" },
  thylakoid_membrane: { fn: "Synthesises ATP & NADPH from sunlight", flow: "electron_proton" },
  photosynthetic_pigments: { fn: "Funnels photon energy to P680 & P700", flow: "photon_capture" },
  stroma: { fn: "RuBisCO fixes CO₂ into G3P sugars", flow: "sugar_export" },

  // 5. Stomata Closeup
  epidermis: { fn: "Interlocking waterproof pavement cells", flow: "structure" },
  stomatal_pore: { fn: "Regulated aperture into leaf air cavity", flow: "gas_exchange" },
  co2_in: { fn: "CO₂ diffuses inward for carbon fixation", flow: "gas_exchange" },
  o2_out: { fn: "O₂ from split water exits into air", flow: "gas_exchange" },
  water_vapour: { fn: "Humid leaf vapour escapes via transpiration", flow: "gas_exchange" },

  // 6. Thylakoid Reactions
  thylakoid_bilayer: { fn: "Insulates stromal & lumenal H⁺ pools", flow: "structure" },
  psii: { fn: "P680 absorbs light & excites electrons", flow: "photon_capture" },
  water_splitting: { fn: "Splits 2 H₂O → 4 H⁺ + 4 e⁻ + O₂", flow: "water_uptake" },
  oxygen_release: { fn: "Diatomic O₂ evolves inside lumen", flow: "gas_exchange" },
  etc: { fn: "Cyt b₆f shuttles e⁻ & pumps H⁺ inward", flow: "electron_proton" },
  psi: { fn: "P700 re-energises electrons with light", flow: "photon_capture" },
  nadph_production: { fn: "FNR reduces NADP⁺ + H⁺ → NADPH", flow: "electron_proton" },
  proton_gradient: { fn: "High lumen H⁺ drives chemiosmosis", flow: "electron_proton" },
  atp_synthase: { fn: "Rotary CF₀–CF₁ turbine builds ATP", flow: "electron_proton" },
};

function getPartFunctionMeta(part: Part3DSpec): { fn: string; flow: FunctionFlowKind } {
  const known = PART_FUNCTION_META[part.id];
  if (known) return known;
  const concise = part.detail.split(/[.;—]/)[0]?.trim() || part.labelEn;
  return {
    fn: concise.length > 54 ? `${concise.slice(0, 51)}...` : concise,
    flow: "structure",
  };
}

class GLBErrorBoundary extends Component<
  { fallback: React.ReactNode; onError?: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  override state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  override componentDidCatch() {
    this.props.onError?.();
  }
  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function setObjectEmissive(root: THREE.Object3D, hex: number, intensity: number) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && "emissive" in m) {
          const std = m as THREE.MeshStandardMaterial;
          if (std.userData.__baseEmissiveHex === undefined) {
            std.userData.__baseEmissiveHex = std.emissive.getHex();
            std.userData.__baseEmissiveIntensity = std.emissiveIntensity ?? 0;
          }
          if (intensity > 0) {
            std.emissive.setHex(hex);
            std.emissiveIntensity = intensity;
          } else {
            std.emissive.setHex(std.userData.__baseEmissiveHex ?? 0x000000);
            std.emissiveIntensity = std.userData.__baseEmissiveIntensity ?? 0;
          }
        }
      }
    }
  });
}

function buildExplodeEntries(objects: Map<string, THREE.Object3D>): ExplodeEntry[] {
  const entries: ExplodeEntry[] = [];
  const centroid = new THREE.Vector3();
  const centers = new Map<THREE.Object3D, THREE.Vector3>();
  let count = 0;

  for (const obj of objects.values()) {
    const box = new THREE.Box3().setFromObject(obj);
    const c = box.isEmpty() ? obj.position.clone() : box.getCenter(new THREE.Vector3());
    centers.set(obj, c);
    centroid.add(c);
    count++;
  }
  if (count > 0) centroid.divideScalar(count);

  let idx = 0;
  for (const obj of objects.values()) {
    const c = centers.get(obj) ?? obj.position.clone();
    const dir = c.clone().sub(centroid);
    if (dir.lengthSq() < 0.01) {
      const angle = (idx / Math.max(1, count)) * Math.PI * 2;
      dir.set(Math.cos(angle), 0.35, Math.sin(angle));
    }
    dir.normalize();
    entries.push({ obj, basePos: obj.position.clone(), dir });
    idx++;
  }
  return entries;
}

/**
 * Live 3D functional particle visualiser using smooth glossy `InstancedMesh` 3D spheres
 * (ZERO ugly square `PointsMaterial` pixels!). Visually demonstrates biological activity
 * directly on the active 3D structure: osmotic water uptake, xylem sap ascent, photon
 * capture, gas exchange, electron/proton flow, or sugar export.
 */
function ActiveFunctionFlow3D({
  center,
  radius,
  flow,
  paused,
}: {
  center: [number, number, number];
  radius: number;
  flow: FunctionFlowKind;
  paused: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = 24;
  const rScale = Math.max(0.45, Math.min(1.65, radius));

  const { seeds, colorHex } = useMemo(() => {
    const s = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      s[i * 3] = (i / count) * Math.PI * 2;
      s[i * 3 + 1] = ((i * 7) % count) / count;
      s[i * 3 + 2] = 0.65 + ((i * 3) % 5) * 0.14;
    }

    const col =
      flow === "water_uptake" || flow === "vascular_ascent"
        ? "#0EA5E9"
        : flow === "photon_capture"
        ? "#F59E0B"
        : flow === "gas_exchange"
        ? "#10B981"
        : flow === "electron_proton"
        ? "#F43F5E"
        : flow === "sugar_export"
        ? "#D97706"
        : "#035D44";
    return { seeds: s, colorHex: col };
  }, [flow]);

  useFrame((state) => {
    const t = paused ? 0.5 : state.clock.elapsedTime;
    if (ringRef.current) {
      const pulse = 0.94 + 0.08 * Math.sin(t * 2.2);
      ringRef.current.scale.setScalar(pulse);
    }
    const inst = meshRef.current;
    if (!inst) return;
    const [cx, cy, cz] = center;

    for (let i = 0; i < count; i++) {
      const ang = seeds[i * 3]!;
      const phaseOffset = seeds[i * 3 + 1]!;
      const spd = seeds[i * 3 + 2]!;
      const u = (t * 0.36 * spd + phaseOffset) % 1;
      const envScale = Math.max(0.05, Math.sin(u * Math.PI));

      let px = cx;
      let py = cy;
      let pz = cz;

      if (flow === "water_uptake") {
        const dist = (1 - u) * rScale * 1.1;
        px = cx + Math.cos(ang) * dist;
        py = cy - 0.25 * (1 - u) + u * 0.28;
        pz = cz + Math.sin(ang) * dist * 0.52 + 0.14;
      } else if (flow === "vascular_ascent") {
        const spread = 0.14 * rScale;
        px = cx + Math.cos(ang) * spread;
        py = cy - rScale * 0.8 + u * rScale * 1.65;
        pz = cz + Math.sin(ang) * spread * 0.48 + 0.16;
      } else if (flow === "photon_capture") {
        // Golden solar photons streaming diagonally onto leaves / PSII / PSI
        const fall = 1 - u;
        px = cx + Math.cos(ang) * rScale * 0.45 - fall * 0.65;
        py = cy + fall * rScale * 1.15;
        pz = cz + Math.sin(ang) * rScale * 0.28 + 0.18;
      } else if (flow === "gas_exchange") {
        if (i % 2 === 0) {
          const d = (1 - u) * rScale * 0.9;
          px = cx + Math.cos(ang) * d * 0.5;
          py = cy + (1 - u) * 0.52 - u * 0.15;
          pz = cz + d * 0.42 + 0.14;
        } else {
          const d = u * rScale * 1.05;
          px = cx + Math.cos(ang) * d * 0.62;
          py = cy + u * 0.72;
          pz = cz + Math.sin(ang) * d * 0.36 + 0.16;
        }
      } else if (flow === "electron_proton") {
        const spin = ang + t * 2.0;
        const rad = rScale * (0.3 + 0.22 * Math.sin(u * Math.PI));
        px = cx + Math.cos(spin) * rad;
        py = cy - rScale * 0.42 + u * rScale * 0.9;
        pz = cz + Math.sin(spin) * rad * 0.65 + 0.14;
      } else if (flow === "sugar_export") {
        const dist = u * rScale * 1.0;
        px = cx + Math.cos(ang) * dist;
        py = cy + Math.sin(ang * 2) * 0.16 * dist;
        pz = cz + Math.sin(ang) * dist * 0.5 + 0.14;
      } else {
        const spin = ang + t * 0.35;
        px = cx + Math.cos(spin) * rScale * 0.58;
        py = cy + Math.sin(spin * 2) * 0.06;
        pz = cz + Math.sin(spin) * rScale * 0.38 + 0.14;
      }

      dummy.position.set(px, py, pz);
      dummy.scale.setScalar(0.65 + envScale * 0.85);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
        <sphereGeometry args={[0.036, 14, 10]} />
        <meshPhysicalMaterial
          color={colorHex}
          emissive={colorHex}
          emissiveIntensity={0.65}
          roughness={0.14}
          clearcoat={0.9}
          transparent
          opacity={0.92}
        />
      </instancedMesh>
      <mesh ref={ringRef} position={[center[0], center[1], center[2] + 0.08]}>
        <ringGeometry args={[Math.max(0.16, rScale * 0.25), Math.max(0.185, rScale * 0.285), 48]} />
        <meshBasicMaterial color={colorHex} transparent opacity={0.34} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/**
 * In-3D atmospheric vapour + rain glossy spheres for water-cycle-3d scene (zero square pixels!).
 */
function WaterCycleAtmosphereFX({ temperatureC }: { temperatureC: number }) {
  const heatNorm = Math.max(0.15, Math.min(1.5, (temperatureC - 8) / 26));
  const vapourRef = useRef<THREE.InstancedMesh | null>(null);
  const rainRef = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const vCount = 34;
  const rCount = 38;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (vapourRef.current) {
      for (let i = 0; i < vCount; i++) {
        const x = -2.2 + ((i * 0.37) % 2.4);
        const y = -0.7 + ((i * 0.19 + t * (0.45 + heatNorm * 0.5)) % 2.8);
        const z = -1.0 + ((i * 0.53) % 2.0);
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(0.85);
        dummy.updateMatrix();
        vapourRef.current.setMatrixAt(i, dummy.matrix);
      }
      vapourRef.current.instanceMatrix.needsUpdate = true;
    }
    if (rainRef.current) {
      for (let i = 0; i < rCount; i++) {
        const x = 0.25 + ((i * 0.29) % 1.9);
        const y = 1.95 - ((i * 0.23 + t * (1.0 + heatNorm * 0.9)) % 2.75);
        const z = -0.85 + ((i * 0.41) % 1.7);
        dummy.position.set(x, y, z);
        dummy.scale.set(0.55, 1.8, 0.55);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
      }
      rainRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={vapourRef} args={[undefined, undefined, vCount]}>
        <sphereGeometry args={[0.042, 10, 8]} />
        <meshStandardMaterial color="#5EEAD4" emissive="#5EEAD4" emissiveIntensity={0.45} transparent opacity={0.65} />
      </instancedMesh>
      <instancedMesh ref={rainRef} args={[undefined, undefined, rCount]}>
        <sphereGeometry args={[0.032, 10, 8]} />
        <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.3} transparent opacity={0.78} />
      </instancedMesh>
    </group>
  );
}

/**
 * @fern-tv Virtual Documentary Camera Director (`motion-doctrine`: "Camera with intent —
 * establish wide → travel → arrive on subject; NO idle sine wobble!").
 * Deterministically tracks along each structure's shot arc from `tourProgress`.
 */
function DocumentaryCameraDirector({
  controlsRef,
  asset,
  activePart,
  activeBounds,
  overviewMode,
  autoCamEnabled,
  manualHoldRef,
  reducedMotion,
  shotProgress,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  asset: Approved3DAssetDefinition;
  activePart: Part3DSpec | null;
  activeBounds: PartWorldBounds | null;
  overviewMode: boolean;
  autoCamEnabled: boolean;
  manualHoldRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  shotProgress: number;
}) {
  const { camera } = useThree();
  const goalCam = useRef(new THREE.Vector3());
  const goalTgt = useRef(new THREE.Vector3());

  useFrame((_, rawDelta) => {
    if (!autoCamEnabled) return;
    if (performance.now() < manualHoldRef.current) return;

    const dt = Math.min(rawDelta, 0.08);
    const wide = asset.cameraPresets[0] ?? { position: [0.2, 1.8, 6.2], target: [0, 0, 0] };
    // Smooth eased arc progress within the current shot (0 = slightly wider establish, 1 = close macro arrival)
    const u = Math.max(0, Math.min(1, shotProgress));
    const eased = 1 - Math.pow(1 - u, 3);

    if (overviewMode || !activePart) {
      // Purposeful establishing dolly push-in across front hemisphere (no back-and-forth wobble!)
      const pushZ = reducedMotion ? 0 : -eased * 0.9;
      const panX = reducedMotion ? 0 : (eased - 0.5) * 1.1;
      goalCam.current.set(wide.position[0] + panX, wide.position[1] + (1 - eased) * 0.35, wide.position[2] + pushZ);
      goalTgt.current.set(wide.target[0], wide.target[1], wide.target[2]);
    } else {
      const matchingPreset = asset.cameraPresets.find((p) => p.focusPart === activePart.id);
      const center = activeBounds?.center ?? activePart.position;
      const rad = activeBounds?.radius ?? 0.85;

      if (matchingPreset) {
        const dollyIn = reducedMotion ? 0 : (1 - eased) * 0.72;
        const arcOffset = reducedMotion ? 0 : (eased - 0.5) * 0.42;
        goalCam.current.set(
          matchingPreset.position[0] + arcOffset,
          matchingPreset.position[1] + (1 - eased) * 0.16,
          Math.max(2.25, matchingPreset.position[2] + dollyIn)
        );
        goalTgt.current.set(center[0], center[1], center[2]);
      } else {
        const baseDist = Math.max(2.55, Math.min(4.75, rad * 2.35 + 1.55));
        const dist = reducedMotion ? baseDist : baseDist + (1 - eased) * 0.85;
        const lateralBias = Math.max(-1.4, Math.min(1.4, center[0] * 0.52));
        const arcX = reducedMotion ? 0 : (eased - 0.5) * 0.55;
        const lift = asset.id === "stomata-closeup" ? 1.8 : 0.55 + rad * 0.25;
        goalCam.current.set(
          center[0] + lateralBias * 0.45 + arcX,
          center[1] + lift + (1 - eased) * 0.18,
          Math.max(2.3, center[2] + dist)
        );
        goalTgt.current.set(center[0], center[1], center[2]);
      }
    }

    if (reducedMotion) {
      camera.position.copy(goalCam.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(goalTgt.current);
        controlsRef.current.update();
      }
      return;
    }

    const camLambda = 3.2;
    const tgtLambda = 3.8;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goalCam.current.x, camLambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goalCam.current.y, camLambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goalCam.current.z, camLambda, dt);

    if (controlsRef.current) {
      controlsRef.current.target.x = THREE.MathUtils.damp(controlsRef.current.target.x, goalTgt.current.x, tgtLambda, dt);
      controlsRef.current.target.y = THREE.MathUtils.damp(controlsRef.current.target.y, goalTgt.current.y, tgtLambda, dt);
      controlsRef.current.target.z = THREE.MathUtils.damp(controlsRef.current.target.z, goalTgt.current.z, tgtLambda, dt);
      controlsRef.current.update();
    }
  });

  return null;
}

/**
 * Compensates for parent CSS transform: scale() so the WebGL canvas always fills 100%
 * of its unscaled layout container.
 */
function UnscaledViewportSync() {
  const { gl, camera } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const container = canvas.parentElement?.parentElement;
    if (!container) return;
    const sync = () => {
      const w = Math.max(100, container.clientWidth);
      const h = Math.max(100, container.clientHeight);
      gl.setSize(w, h, false);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(container);
    return () => ro.disconnect();
  }, [gl, camera]);
  return null;
}

/**
 * Minimalist @fern-tv kinetic spatial callout tracked directly onto the active 3D structure.
 */
function SpatialTrackedCallout({
  part,
  pos,
  stepNum,
}: {
  part: Part3DSpec;
  pos: [number, number, number];
  stepNum: number;
}) {
  const meta = getPartFunctionMeta(part);
  return (
    <Html position={[pos[0], pos[1] + 0.22, pos[2]]} center zIndexRange={[20, 0]}>
      <div className="pointer-events-none flex flex-col items-center select-none">
        <div className="rounded-lg border border-[#1B1A18]/15 bg-[#1B1A18]/90 px-3 py-1.5 text-left text-white shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums text-[#C5E000]">
            <span>{String(stepNum).padStart(2, "0")}</span>
            <span>·</span>
            <span>{part.labelEn.replace(/^\d+\.\s*/, "").split("(")[0]?.trim()}</span>
          </div>
          <div className="mt-0.5 whitespace-nowrap text-xs font-medium tracking-tight text-[#F7F6F2]">
            {meta.fn}
          </div>
        </div>
        <div className="h-4 w-[1.5px] bg-[#1B1A18]/75" />
        <div className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#C5E000] shadow" />
      </div>
    </Html>
  );
}

/**
 * Loads the real Blender PBR .glb asset via Drei useGLTF with animation playback,
 * subtle specimen breathing tilt, exploded view separation, raycast picking, and bounds reporting.
 */
function GLBAssetModel({
  asset,
  selectedPart,
  overviewMode,
  hiddenSet,
  exploded,
  paused,
  simSpeed,
  reducedMotion,
  stepIndex,
  onSelect,
  onLoaded,
  onBoundsReady,
}: {
  asset: Approved3DAssetDefinition;
  selectedPart: Part3DSpec | null;
  overviewMode: boolean;
  hiddenSet: Set<string>;
  exploded: boolean;
  paused: boolean;
  simSpeed: number;
  reducedMotion: boolean;
  stepIndex: number;
  onSelect: (part: Part3DSpec, worldCenter: [number, number, number]) => void;
  onLoaded: (mode: "glb") => void;
  onBoundsReady: (bounds: Map<string, PartWorldBounds>) => void;
}) {
  const gltf = useGLTF(asset.glbUrl!);
  const rootRef = useRef<THREE.Group | null>(null);
  const clonedScene = useMemo(() => {
    const c = gltf.scene.clone(true);
    const bbox = new THREE.Box3().setFromObject(c);
    const size = bbox.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const targetSize = asset.id === "solar-system" ? 9.5 : 5.0;
    c.scale.setScalar(targetSize / maxDim);
    const scaledBox = new THREE.Box3().setFromObject(c);
    c.position.sub(scaledBox.getCenter(new THREE.Vector3()));
    return c;
  }, [gltf.scene, asset.id]);

  const { actions, mixer } = useAnimations(gltf.animations, clonedScene);

  const { partMap, partNodesMap, boundsMap } = useMemo(() => {
    const map = new Map<string, THREE.Object3D>();
    const nodesMap = new Map<string, THREE.Object3D[]>();
    const sortedPartIds = [...asset.parts.map((p) => p.id)].sort((a, b) => b.length - a.length);

    clonedScene.updateMatrixWorld(true);
    clonedScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
      const cleanName = obj.name
        .toLowerCase()
        .replace(/\.\d+$/, "")
        .replace(/_mesh$/, "");
      if (!cleanName) return;
      for (const pid of sortedPartIds) {
        const pLow = pid.toLowerCase();
        if (
          cleanName === pLow ||
          cleanName.startsWith(`${pLow}_`) ||
          cleanName.startsWith(`${pLow}-`) ||
          cleanName.startsWith(pLow)
        ) {
          if (!map.has(pid)) map.set(pid, obj);
          const list = nodesMap.get(pid) ?? [];
          list.push(obj);
          nodesMap.set(pid, list);
          obj.userData.partId = pid;
          obj.traverse((child) => {
            if (!child.userData.partId) child.userData.partId = pid;
          });
          break;
        }
      }
    });

    const bMap = new Map<string, PartWorldBounds>();
    for (const part of asset.parts) {
      const nodes = nodesMap.get(part.id);
      const box = new THREE.Box3();
      if (nodes && nodes.length > 0) {
        for (const n of nodes) {
          box.expandByObject(n);
        }
      }
      if (!box.isEmpty()) {
        const c = box.getCenter(new THREE.Vector3());
        const sphere = box.getBoundingSphere(new THREE.Sphere());
        bMap.set(part.id, {
          center: [c.x, c.y, c.z],
          radius: Math.max(0.35, sphere.radius),
        });
      } else {
        bMap.set(part.id, {
          center: part.position,
          radius: Math.max(...part.scale, 0.5) * 0.5,
        });
      }
    }

    return { partMap: map, partNodesMap: nodesMap, boundsMap: bMap };
  }, [clonedScene, asset.parts]);

  const explodeEntries = useMemo(() => buildExplodeEntries(partMap), [partMap]);
  const explodeFactorRef = useRef(0);

  useEffect(() => {
    onLoaded("glb");
    onBoundsReady(boundsMap);
  }, [onLoaded, onBoundsReady, boundsMap, asset.id]);

  useEffect(() => {
    for (const action of Object.values(actions)) {
      if (action) action.reset().play();
    }
    return () => {
      for (const action of Object.values(actions)) {
        action?.stop();
      }
    };
  }, [actions]);

  useEffect(() => {
    for (const part of asset.parts) {
      const visible = !hiddenSet.has(part.id);
      const list = partNodesMap.get(part.id);
      if (list) {
        for (const obj of list) {
          obj.visible = visible;
          obj.traverse((child) => {
            child.visible = visible;
          });
        }
      }
    }
  }, [asset.parts, partNodesMap, hiddenSet]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.08);
    if (mixer) {
      mixer.timeScale = paused || reducedMotion ? 0 : simSpeed;
    }

    // Subtle organic specimen turntable sway (keeps front cutaway oriented toward viewer!)
    if (rootRef.current && !paused && !reducedMotion) {
      const t = state.clock.elapsedTime;
      const targetRotY = Math.sin(t * 0.35) * 0.14;
      rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, targetRotY, 2.5, dt);
    }

    const goal = exploded ? 1 : 0;
    explodeFactorRef.current += (goal - explodeFactorRef.current) * Math.min(1, dt * 6);
    if (explodeFactorRef.current > 0.002 || goal > 0) {
      for (const entry of explodeEntries) {
        entry.obj.position.copy(entry.basePos).addScaledVector(entry.dir, explodeFactorRef.current * 1.15);
      }
    }

    const elapsed = state.clock.elapsedTime;
    const activeId = overviewMode ? null : selectedPart?.id ?? null;
    for (const [id, obj] of partMap.entries()) {
      if (id === activeId) {
        const pulse = reducedMotion ? 0.09 : 0.06 + 0.05 * Math.sin(elapsed * 3.4);
        setObjectEmissive(obj, 0xc5e000, pulse);
      } else {
        setObjectEmissive(obj, 0x000000, 0);
      }
    }
  });

  const activeBounds = selectedPart ? boundsMap.get(selectedPart.id) ?? null : null;
  const activeMeta = selectedPart ? getPartFunctionMeta(selectedPart) : null;

  return (
    <group ref={rootRef}>
      <primitive
        object={clonedScene}
        onClick={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
          e.stopPropagation();
          let curr: THREE.Object3D | null = e.object;
          while (curr) {
            const pid = curr.userData?.partId as string | undefined;
            if (pid) {
              const spec = asset.parts.find((p) => p.id === pid);
              if (spec) {
                const b = boundsMap.get(pid);
                onSelect(spec, b?.center ?? spec.position);
              }
              break;
            }
            curr = curr.parent;
          }
        }}
      />

      {/* Live 3D functional particles + minimalist @fern-tv tracked callout on active structure */}
      {!overviewMode && selectedPart && activeBounds && activeMeta && (
        <>
          {!reducedMotion && (
            <ActiveFunctionFlow3D
              center={activeBounds.center}
              radius={activeBounds.radius}
              flow={activeMeta.flow}
              paused={paused}
            />
          )}
          <SpatialTrackedCallout
            part={selectedPart}
            pos={activeBounds.center}
            stepNum={stepIndex + 1}
          />
        </>
      )}
    </group>
  );
}

/**
 * Procedural fallback ONLY when a GLB fails to load or is absent.
 */
function ProceduralFallbackModel({
  asset,
  selectedPart,
  hiddenSet,
  exploded,
  paused,
  simSpeed,
  reducedMotion,
  stepIndex,
  onSelect,
  onLoaded,
}: {
  asset: Approved3DAssetDefinition;
  selectedPart: Part3DSpec | null;
  hiddenSet: Set<string>;
  exploded: boolean;
  paused: boolean;
  simSpeed: number;
  reducedMotion: boolean;
  stepIndex: number;
  onSelect: (part: Part3DSpec, worldCenter: [number, number, number]) => void;
  onLoaded: (mode: "procedural_fallback") => void;
}) {
  const groupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    onLoaded("procedural_fallback");
  }, [onLoaded]);

  useFrame((state, rawDelta) => {
    if (!groupRef.current || paused || reducedMotion) return;
    const targetY = Math.sin(state.clock.elapsedTime * 0.4) * 0.25 * simSpeed;
    groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, targetY, 2.5, Math.min(rawDelta, 0.08));
  });

  return (
    <group ref={groupRef}>
      {asset.parts.map((spec) => {
        if (hiddenSet.has(spec.id)) return null;
        const active = selectedPart?.id === spec.id;
        const mul = exploded ? 1.48 : 1.0;
        const pos: [number, number, number] = [
          spec.position[0] * mul,
          spec.position[1] * mul,
          spec.position[2] * mul,
        ];
        return (
          <group key={spec.id} position={pos}>
            <mesh
              scale={spec.scale}
              castShadow
              receiveShadow
              onClick={(e) => {
                e.stopPropagation();
                onSelect(spec, pos);
              }}
            >
              {spec.geometry === "box" ? (
                <boxGeometry args={[1, 1, 1]} />
              ) : spec.geometry === "cylinder" ? (
                <cylinderGeometry args={[0.5, 0.5, 1, 32]} />
              ) : spec.geometry === "cone" ? (
                <coneGeometry args={[0.55, 1, 32]} />
              ) : spec.geometry === "torus" ? (
                <torusGeometry args={[0.5, 0.16, 18, 48]} />
              ) : (
                <sphereGeometry args={[0.5, 32, 24]} />
              )}
              <meshStandardMaterial
                color={spec.color}
                roughness={0.32}
                metalness={0.18}
                emissive={active ? "#C5E000" : "#000000"}
                emissiveIntensity={active ? 0.12 : 0}
              />
            </mesh>
            {active && <SpatialTrackedCallout part={spec} pos={[0, 0.25, 0]} stepNum={stepIndex + 1} />}
          </group>
        );
      })}
    </group>
  );
}

export interface R3FSceneEngineProps {
  asset: Approved3DAssetDefinition;
  secondaryAsset?: Approved3DAssetDefinition | null;
  focusPartId: string | null;
  initialHiddenParts?: string[];
  initialShowLabels?: boolean;
  language?: "en" | "ml";
  height?: number;
  simulationValue?: number;
  onSimulationChange?: (val: number) => void;
  reducedMotion?: boolean;
  onSelectPart?: (partId: string) => void;
  /** Video timeline sync (seconds elapsed in segment & segment speech duration) */
  timelineTime?: number;
  timelineDuration?: number;
  timelinePlaying?: boolean;
}

export default function R3FSceneEngine({
  asset: primaryAsset,
  secondaryAsset = null,
  focusPartId,
  initialHiddenParts = [],
  height = 560,
  simulationValue,
  onSimulationChange,
  reducedMotion = false,
  onSelectPart,
  timelineTime,
  timelineDuration,
  timelinePlaying = true,
}: R3FSceneEngineProps) {
  const director = useLessonDirector();
  const { lowPerf3dFallback, setAccessibility } = useAppStore();

  const [useSecondary, setUseSecondary] = useState(false);
  const asset = useSecondary && secondaryAsset ? secondaryAsset : primaryAsset;

  const [manualPartId, setManualPartId] = useState<string | null>(focusPartId);
  const [standaloneIdx, setStandaloneIdx] = useState<number>(0);
  const [hiddenSet, setHiddenSet] = useState<Set<string>>(() => new Set(initialHiddenParts));
  const [exploded, setExploded] = useState(false);
  const [loadMode, setLoadMode] = useState<"loading" | "glb" | "procedural_fallback">("loading");
  const [dpr, setDpr] = useState(1.5);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [boundsMap, setBoundsMap] = useState<Map<string, PartWorldBounds>>(() => new Map());
  const [localSimVal, setLocalSimVal] = useState<number>(
    simulationValue ?? asset.simulationControl?.defaultValue ?? 1
  );

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const manualHoldUntilRef = useRef<number>(0);
  const glCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      glCleanupRef.current?.();
      glCleanupRef.current = null;
    };
  }, []);

  const effectiveSimVal = simulationValue ?? localSimVal;
  const hasVideoTimeline =
    typeof timelineTime === "number" && typeof timelineDuration === "number" && timelineDuration > 1;

  // Standalone automatic tour clock when mounted outside a timed video segment (or before playback starts)
  useEffect(() => {
    if (hasVideoTimeline && timelinePlaying) return;
    if (!autoRotate || reducedMotion || asset.parts.length < 2) return;
    const timer = window.setInterval(() => {
      if (performance.now() < manualHoldUntilRef.current) return;
      setManualPartId(null);
      setStandaloneIdx((prev) => (prev + 1) % asset.parts.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [hasVideoTimeline, timelinePlaying, autoRotate, reducedMotion, asset.id, asset.parts.length]);

  // Clear temporary manual selection once video playback advances cleanly past user hold window
  useEffect(() => {
    if (!hasVideoTimeline || !timelinePlaying || !manualPartId) return;
    const timer = window.setTimeout(() => {
      if (performance.now() >= manualHoldUntilRef.current) {
        setManualPartId(null);
      }
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [hasVideoTimeline, timelinePlaying, manualPartId, timelineTime]);

  // Compute time-driven active part, overview establishing phases & shotProgress from video clock
  const { activePart, stepIndex, overviewMode, tourProgress, shotProgress } = useMemo(() => {
    const parts = asset.parts;
    const n = Math.max(1, parts.length);

    if (manualPartId && performance.now() < manualHoldUntilRef.current + 3600) {
      const idx = parts.findIndex((p) => p.id === manualPartId);
      if (idx >= 0) {
        return {
          activePart: parts[idx]!,
          stepIndex: idx,
          overviewMode: false,
          tourProgress: (idx + 1) / n,
          shotProgress: 0.72,
        };
      }
    }

    if (hasVideoTimeline && timelineDuration) {
      const prog = Math.max(0, Math.min(1, (timelineTime ?? 0) / timelineDuration));
      if (prog < 0.09 || prog > 0.93) {
        const edgePart = prog < 0.09 ? parts[0] ?? null : parts[n - 1] ?? null;
        return {
          activePart: edgePart,
          stepIndex: prog < 0.09 ? 0 : n - 1,
          overviewMode: true,
          tourProgress: prog,
          shotProgress: prog < 0.09 ? prog / 0.09 : (prog - 0.93) / 0.07,
        };
      }
      const norm = (prog - 0.09) / 0.84;
      const scaled = norm * n;
      const idx = Math.min(n - 1, Math.floor(scaled));
      return {
        activePart: parts[idx] ?? parts[0] ?? null,
        stepIndex: idx,
        overviewMode: false,
        tourProgress: prog,
        shotProgress: Math.max(0, Math.min(1, scaled - idx)),
      };
    }

    const idx = standaloneIdx % n;
    return {
      activePart: parts[idx] ?? parts[0] ?? null,
      stepIndex: idx,
      overviewMode: false,
      tourProgress: (idx + 1) / n,
      shotProgress: 0.65,
    };
  }, [asset.parts, manualPartId, hasVideoTimeline, timelineTime, timelineDuration, standaloneIdx]);

  // Detect WebGL capability once on mount
  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) setWebglUnavailable(true);
    } catch {
      setWebglUnavailable(true);
    }
  }, []);

  // Reset cleanly on asset switch
  useEffect(() => {
    setManualPartId(focusPartId);
    setStandaloneIdx(0);
    setHiddenSet(new Set(initialHiddenParts));
    setExploded(false);
    setAutoRotate(true);
    manualHoldUntilRef.current = 0;
    setLoadMode(asset.glbUrl ? "loading" : "procedural_fallback");
  }, [asset.id]);

  // External focusPartId from AI tutor
  useEffect(() => {
    if (!focusPartId) return;
    if (asset.parts.some((p) => p.id === focusPartId)) {
      setManualPartId(focusPartId);
      manualHoldUntilRef.current = performance.now() + 4500;
    }
  }, [focusPartId, asset.parts]);

  const handleBoundsReady = useCallback((b: Map<string, PartWorldBounds>) => {
    setBoundsMap(b);
  }, []);

  const handleSelectPart = useCallback(
    (part: Part3DSpec) => {
      manualHoldUntilRef.current = performance.now() + 4500;
      setManualPartId(part.id);
      onSelectPart?.(part.id);
      emitStudentInteraction(director, {
        kind: "3d_part_select",
        label: part.labelEn,
        detail: part.detail,
        mood: "curious",
      });
    },
    [director, onSelectPart]
  );

  const handleSimChange = (val: number) => {
    setLocalSimVal(val);
    onSimulationChange?.(val);
  };

  if (webglUnavailable || lowPerf3dFallback) {
    const fallbackDiagram = DIAGRAM_LIBRARY[asset.fallbackDiagramId];
    return (
      <div key="r3f-2d-lite" className="relative h-full w-full" data-testid="three-3d-lab">
        <div
          data-testid="three-3d-canvas"
          style={{ height }}
          className="relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-4"
        >
          <div className="absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-[#E6E3DC] bg-[#F7F6F2] px-2.5 py-1 text-[11px] font-semibold text-[#1B1A18]">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            <span>{webglUnavailable ? "2D Plate" : "2D Lite"}</span>
            {!webglUnavailable && (
              <button
                type="button"
                onClick={() => setAccessibility({ lowPerf3dFallback: false })}
                className="ml-1 rounded bg-[#035D44] px-2 py-0.5 text-[11px] font-semibold text-white"
              >
                3D
              </button>
            )}
          </div>
          <div className="w-full max-w-[820px]">
            {fallbackDiagram ? (
              <AccurateDiagramPlate
                diagramId={fallbackDiagram.id}
                activeId={activePart?.id ?? null}
                paramValue={effectiveSimVal}
                lang="en"
              />
            ) : (
              <div className="p-8 text-center text-sm text-[#6B6860]">{asset.titleEn}</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const activeMeta = activePart ? getPartFunctionMeta(activePart) : null;
  const activeBounds = activePart ? boundsMap.get(activePart.id) ?? null : null;
  const paused = hasVideoTimeline ? !timelinePlaying && !autoRotate : !autoRotate;

  return (
    <div key="r3f-full-3d" className="relative h-full w-full" data-testid="three-3d-lab">
      <div
        data-testid="three-3d-canvas"
        style={{ height }}
        className="relative w-full overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#F3F2EC] [&_canvas]:!h-full [&_canvas]:!w-full"
      >
        <Canvas
          shadows
          dpr={dpr}
          camera={{
            position: asset.cameraPresets[0]?.position ?? [0, 2.6, 6.8],
            fov: 40,
            near: 0.1,
            far: 120,
          }}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            glCleanupRef.current?.();
            const onLost = (e: Event) => {
              e.preventDefault();
              if (gl.domElement.isConnected) {
                setWebglUnavailable(true);
              }
            };
            gl.domElement.addEventListener("webglcontextlost", onLost);
            glCleanupRef.current = () => gl.domElement.removeEventListener("webglcontextlost", onLost);
          }}
        >
          <UnscaledViewportSync />
          {(() => {
            const isBotanical =
              asset.id === "living-plant" ||
              asset.id === "plant-water-transport" ||
              asset.id === "leaf-cross-section" ||
              asset.id === "chloroplast-3d" ||
              asset.id === "stomata-closeup" ||
              asset.id === "thylakoid-reactions";
            const bgHex =
              asset.id === "solar-system"
                ? "#050814"
                : isBotanical
                ? "#F3F2EC"
                : "#F4F3EE";
            return (
              <>
                <color attach="background" args={[bgHex]} />
                <fog attach="fog" args={[bgHex, 18, 46]} />

                <PerformanceMonitor
                  onIncline={() => setDpr((v) => Math.min(2, v + 0.25))}
                  onDecline={() => setDpr((v) => Math.max(0.85, v - 0.35))}
                />
                <AdaptiveDpr pixelated />
                <AdaptiveEvents />

                <Environment resolution={256} frames={1} environmentIntensity={0.64}>
                  <group rotation={[-Math.PI / 3, 0, 1]}>
                    <Lightformer form="rect" intensity={1.8} position={[0, 6, 3]} scale={[10, 6, 1]} color="#FFFDF7" />
                    <Lightformer form="ring" intensity={0.95} position={[-6, 4, -4]} scale={8} color="#F3F7F2" />
                    <Lightformer form="circle" intensity={1.55} position={[6, 3, -5]} scale={5} color="#FEF6DD" />
                    <Lightformer form="rect" intensity={0.75} position={[0, -5, 0]} scale={[14, 14, 1]} color="#D6D3C9" />
                  </group>
                </Environment>

                <hemisphereLight args={["#FFFDF8", isBotanical ? "#B2C9B6" : "#D6D3CB", 1.05]} />
                <directionalLight
                  position={[6, 10, 7]}
                  intensity={2.3}
                  color="#FFF9EB"
                  castShadow
                  shadow-mapSize={[1024, 1024]}
                  shadow-bias={-0.0004}
                />
                <directionalLight position={[-7, 5, -6]} intensity={0.72} color="#F5F6F0" />
                <pointLight position={[-4, 2, 5]} intensity={0.6} color="#FEF3C7" distance={25} />

                {asset.id === "solar-system" ? (
                  <Stars radius={40} depth={25} count={800} factor={3} saturation={0.1} fade speed={reducedMotion ? 0 : 0.6} />
                ) : (
                  <ContactShadows position={[0, -2.35, 0]} opacity={0.32} scale={12} blur={2.4} far={5.5} color="#2B2822" />
                )}
              </>
            );
          })()}

          {asset.id === "water-cycle-3d" && !reducedMotion && (
            <WaterCycleAtmosphereFX temperatureC={effectiveSimVal} />
          )}

          {asset.glbUrl ? (
            <GLBErrorBoundary
              fallback={
                <ProceduralFallbackModel
                  asset={asset}
                  selectedPart={activePart}
                  hiddenSet={hiddenSet}
                  exploded={exploded}
                  paused={paused}
                  simSpeed={asset.simulationControl?.unit === "x" ? effectiveSimVal : 1}
                  reducedMotion={reducedMotion}
                  stepIndex={stepIndex}
                  onSelect={handleSelectPart}
                  onLoaded={setLoadMode}
                />
              }
            >
              <Suspense fallback={null}>
                <GLBAssetModel
                  key={asset.id}
                  asset={asset}
                  selectedPart={activePart}
                  overviewMode={overviewMode}
                  hiddenSet={hiddenSet}
                  exploded={exploded}
                  paused={paused}
                  simSpeed={asset.simulationControl?.unit === "x" ? effectiveSimVal : 1}
                  reducedMotion={reducedMotion}
                  stepIndex={stepIndex}
                  onSelect={handleSelectPart}
                  onLoaded={setLoadMode}
                  onBoundsReady={handleBoundsReady}
                />
              </Suspense>
            </GLBErrorBoundary>
          ) : (
            <ProceduralFallbackModel
              asset={asset}
              selectedPart={activePart}
              hiddenSet={hiddenSet}
              exploded={exploded}
              paused={paused}
              simSpeed={asset.simulationControl?.unit === "x" ? effectiveSimVal : 1}
              reducedMotion={reducedMotion}
              stepIndex={stepIndex}
              onSelect={handleSelectPart}
              onLoaded={setLoadMode}
            />
          )}

          <OrbitControls
            ref={controlsRef}
            enableDamping
            dampingFactor={0.07}
            onStart={() => {
              manualHoldUntilRef.current = performance.now() + 3600;
            }}
            minDistance={1.8}
            maxDistance={24.0}
          />
          <DocumentaryCameraDirector
            controlsRef={controlsRef}
            asset={asset}
            activePart={activePart}
            activeBounds={activeBounds}
            overviewMode={overviewMode}
            autoCamEnabled={autoRotate}
            manualHoldRef={manualHoldUntilRef}
            reducedMotion={reducedMotion}
            shotProgress={shotProgress}
          />
        </Canvas>

        {/* Minimalist @fern-tv Top-Right Corner Controls (Zero toolbar clutter) */}
        <div
          data-no-stage-pause="true"
          className="absolute right-3.5 top-3.5 flex items-center gap-1.5"
        >
          <span
            data-testid="specimen-3d-status"
            className="sr-only"
          >
            {loadMode}
          </span>
          {secondaryAsset && (
            <button
              type="button"
              data-testid="switch-3d-model-btn"
              onClick={() => setUseSecondary((u) => !u)}
              className="inline-flex h-7 items-center gap-1 rounded-full border border-[#E6E3DC] bg-[#FEFDFB]/90 px-2.5 text-[11px] font-medium text-[#1B1A18] backdrop-blur-md hover:bg-white"
            >
              <Box className="h-3 w-3 text-[#035D44]" />
              {useSecondary ? primaryAsset.titleEn.replace("3D ", "") : secondaryAsset.titleEn.replace("3D ", "")}
            </button>
          )}
          <button
            type="button"
            data-testid="toggle-autorotate-3d"
            aria-pressed={autoRotate}
            onClick={() => {
              const next = !autoRotate;
              setAutoRotate(next);
              if (next) {
                manualHoldUntilRef.current = 0;
                setManualPartId(null);
              }
            }}
            title={autoRotate ? "Pause automatic 3D camera movement" : "Resume automatic 3D camera movement"}
            className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium backdrop-blur-md transition-colors ${
              autoRotate
                ? "border-[#1B1A18] bg-[#1B1A18]/90 text-[#F7F6F2]"
                : "border-[#E6E3DC] bg-[#FEFDFB]/90 text-[#4A4842] hover:bg-white"
            }`}
          >
            <Video className="h-3 w-3 text-[#C5E000]" />
            Auto-Cam
          </button>
          <button
            type="button"
            data-testid="toggle-exploded-3d"
            onClick={() => setExploded((e) => !e)}
            title="Toggle exploded anatomy view"
            className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium backdrop-blur-md transition-colors ${
              exploded
                ? "border-[#035D44] bg-[#035D44] text-white"
                : "border-[#E6E3DC] bg-[#FEFDFB]/90 text-[#1B1A18] hover:bg-white"
            }`}
          >
            <Expand className="h-3 w-3" />
            Explode
          </button>
        </div>

        {/* Minimalist @fern-tv Kinetic Lower-Left Function HUD */}
        {activePart && activeMeta && (
          <div
            data-testid="active-3d-function-card"
            className="pointer-events-none absolute bottom-4 left-4 max-w-[340px] rounded-xl border border-[#E6E3DC] bg-[#FEFDFB]/95 px-4 py-3 shadow-sm backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-4 font-mono text-[11px] font-medium tabular-nums text-[#035D44]">
              <span>
                {overviewMode
                  ? `Overview · ${asset.parts.length} structures`
                  : `${String(stepIndex + 1).padStart(2, "0")} / ${String(asset.parts.length).padStart(2, "0")}`}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#035D44]" />
            </div>
            <div className="mt-1 text-base font-semibold leading-tight tracking-[-0.02em] text-[#1B1A18]">
              {overviewMode
                ? asset.titleEn.replace(/^3D\s+/i, "")
                : activePart.labelEn.replace(/^\d+\.\s*/, "").split("(")[0]?.trim()}
            </div>
            <div className="mt-0.5 text-xs font-medium leading-snug text-[#4A4842]">
              {overviewMode ? "Virtual camera touring anatomical functions" : activeMeta.fn}
            </div>
            <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-[#E6E3DC]">
              <div
                className="h-full w-full origin-left bg-[#035D44] transition-transform duration-300"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, tourProgress))})` }}
              />
            </div>
          </div>
        )}

        {/* Compact Speed / Rate Slider Only When Applicable */}
        {asset.simulationControl && (
          <div
            data-no-stage-pause="true"
            className="absolute bottom-4 right-4 flex w-48 flex-col gap-1 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB]/90 px-3 py-2 text-[#1B1A18] backdrop-blur-md"
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-[#4A4842]">
              <span>{asset.simulationControl.label}</span>
              <span className="font-mono tabular-nums text-[#035D44]">
                {effectiveSimVal}
                {asset.simulationControl.unit}
              </span>
            </div>
            <input
              type="range"
              aria-label={asset.simulationControl.label}
              min={asset.simulationControl.min}
              max={asset.simulationControl.max}
              step={asset.simulationControl.unit === "x" ? 0.1 : 1}
              value={effectiveSimVal}
              onChange={(e) => handleSimChange(Number(e.target.value))}
              className="w-full accent-[#035D44]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
