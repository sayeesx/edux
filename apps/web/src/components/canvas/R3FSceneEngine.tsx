"use client";

import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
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
  Camera,
  Expand,
  Eye,
  EyeOff,
  Gauge,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Tag,
} from "lucide-react";
import {
  DIAGRAM_LIBRARY,
  type Approved3DAssetDefinition,
  type CameraPreset3D,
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
 * In-3D atmospheric vapour + rain particles driven live by the student's Solar Heat slider.
 */
function WaterCycleAtmosphereFX({ temperatureC }: { temperatureC: number }) {
  const heatNorm = Math.max(0.15, Math.min(1.5, (temperatureC - 8) / 26));
  const vapourRef = useRef<THREE.Points | null>(null);
  const rainRef = useRef<THREE.Points | null>(null);

  const { vapourGeo, rainGeo } = useMemo(() => {
    const vCount = 90;
    const vPos = new Float32Array(vCount * 3);
    for (let i = 0; i < vCount; i++) {
      vPos[i * 3] = -2.2 + ((i * 0.37) % 2.4);
      vPos[i * 3 + 1] = -0.8 + ((i * 0.19) % 2.8);
      vPos[i * 3 + 2] = -1.1 + ((i * 0.53) % 2.2);
    }
    const vg = new THREE.BufferGeometry();
    vg.setAttribute("position", new THREE.BufferAttribute(vPos, 3));

    const rCount = 110;
    const rPos = new Float32Array(rCount * 3);
    for (let i = 0; i < rCount; i++) {
      rPos[i * 3] = 0.25 + ((i * 0.29) % 1.9);
      rPos[i * 3 + 1] = -0.7 + ((i * 0.23) % 2.7);
      rPos[i * 3 + 2] = -0.9 + ((i * 0.41) % 1.8);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
    return { vapourGeo: vg, rainGeo: rg };
  }, []);

  useEffect(() => {
    return () => {
      vapourGeo.dispose();
      rainGeo.dispose();
    };
  }, [vapourGeo, rainGeo]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.08);
    if (vapourRef.current) {
      const attr = vapourRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + dt * (0.55 + heatNorm * 0.95);
        if (y > 2.1) y = -0.7;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
    if (rainRef.current) {
      const attr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - dt * (1.2 + heatNorm * 1.3);
        if (y < -0.8) y = 1.95;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group>
      <points ref={vapourRef} geometry={vapourGeo}>
        <pointsMaterial
          color="#5EEAD4"
          size={0.075}
          transparent
          opacity={Math.min(0.85, 0.28 + heatNorm * 0.42)}
          depthWrite={false}
        />
      </points>
      <points ref={rainRef} geometry={rainGeo}>
        <pointsMaterial
          color="#60A5FA"
          size={0.068}
          transparent
          opacity={Math.min(0.92, 0.35 + heatNorm * 0.4)}
          depthWrite={false}
        />
      </points>
      <pointLight
        position={[-2.2, 2.2, 0.6]}
        color="#FBBF24"
        intensity={0.4 + heatNorm * 1.4}
        distance={14}
      />
    </group>
  );
}

/**
 * Smooth camera fly-to controller synced with presets, reset, and part picking.
 */
function CameraRig({
  controlsRef,
  targetGoal,
  cameraPosGoal,
  activeGoalKey,
  reducedMotion,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  targetGoal: [number, number, number] | null;
  cameraPosGoal: [number, number, number] | null;
  activeGoalKey: number;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const goalActiveRef = useRef(false);
  const camVec = useRef(new THREE.Vector3());
  const tgtVec = useRef(new THREE.Vector3());

  useEffect(() => {
    if (cameraPosGoal || targetGoal) {
      if (cameraPosGoal) camVec.current.set(...cameraPosGoal);
      if (targetGoal) tgtVec.current.set(...targetGoal);
      goalActiveRef.current = true;
      if (reducedMotion) {
        if (cameraPosGoal) camera.position.copy(camVec.current);
        if (targetGoal && controlsRef.current) {
          controlsRef.current.target.copy(tgtVec.current);
          controlsRef.current.update();
        }
        goalActiveRef.current = false;
      }
    }
  }, [activeGoalKey, cameraPosGoal, targetGoal, reducedMotion, camera, controlsRef]);

  useFrame((_, rawDelta) => {
    if (!goalActiveRef.current) return;
    const dt = Math.min(rawDelta, 0.08);
    const lambda = 5.5;
    let done = true;

    if (cameraPosGoal) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, camVec.current.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, camVec.current.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camVec.current.z, lambda, dt);
      if (camera.position.distanceTo(camVec.current) > 0.04) done = false;
    }
    if (targetGoal && controlsRef.current) {
      controlsRef.current.target.x = THREE.MathUtils.damp(controlsRef.current.target.x, tgtVec.current.x, lambda, dt);
      controlsRef.current.target.y = THREE.MathUtils.damp(controlsRef.current.target.y, tgtVec.current.y, lambda, dt);
      controlsRef.current.target.z = THREE.MathUtils.damp(controlsRef.current.target.z, tgtVec.current.z, lambda, dt);
      if (controlsRef.current.target.distanceTo(tgtVec.current) > 0.04) done = false;
      controlsRef.current.update();
    }
    if (done) goalActiveRef.current = false;
  });

  return null;
}

/**
 * Compensates for parent CSS transform: scale() so the WebGL canvas always fills 100%
 * of its unscaled layout container instead of shrinking by the stage scale factor.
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
 * Projected interactive Drei <Html> hotspot pills attached cleanly to 3D parts.
 */
function PartHotspots({
  asset,
  partMap,
  selectedId,
  hiddenSet,
  language,
  onPick,
}: {
  asset: Approved3DAssetDefinition;
  partMap: Map<string, THREE.Object3D>;
  selectedId: string | null;
  hiddenSet: Set<string>;
  language: "en" | "ml";
  onPick: (part: Part3DSpec, center: [number, number, number]) => void;
}) {
  const anchors = useMemo(() => {
    const out: Array<{ part: Part3DSpec; pos: [number, number, number] }> = [];
    for (const part of asset.parts) {
      const obj = partMap.get(part.id);
      if (obj) {
        const box = new THREE.Box3().setFromObject(obj);
        if (!box.isEmpty()) {
          const c = box.getCenter(new THREE.Vector3());
          out.push({ part, pos: [c.x, c.y + 0.16, c.z] });
          continue;
        }
      }
      out.push({ part, pos: [part.position[0], part.position[1] + 0.35, part.position[2]] });
    }
    return out;
  }, [asset, partMap]);

  return (
    <>
      {anchors.map(({ part, pos }) => {
        if (hiddenSet.has(part.id)) return null;
        const active = selectedId === part.id;
        // Show only the selected part's floating 3D callout when multiple parts exist so labels never overlap the specimen
        if (selectedId && !active) return null;
        return (
          <Html key={part.id} position={pos} center zIndexRange={[20, 0]}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPick(part, pos);
              }}
              className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-lg backdrop-blur-md transition-transform ${
                active
                  ? "scale-105 border-emerald-300 bg-emerald-600/95 text-white"
                  : "border-white/25 bg-slate-950/85 text-slate-100 hover:scale-105 hover:border-white/60"
              }`}
            >
              <span
                className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                style={{ backgroundColor: part.color }}
              />
              {language === "ml" ? part.labelMl : part.labelEn}
            </button>
          </Html>
        );
      })}
    </>
  );
}

/**
 * Loads the real Blender PBR .glb asset via Drei useGLTF with animation playback,
 * exploded view separation, raycast picking, and emissive part highlighting.
 */
function GLBAssetModel({
  asset,
  selectedId,
  hiddenSet,
  exploded,
  paused,
  simSpeed,
  showLabels,
  reducedMotion,
  language,
  onSelect,
  onLoaded,
}: {
  asset: Approved3DAssetDefinition;
  selectedId: string | null;
  hiddenSet: Set<string>;
  exploded: boolean;
  paused: boolean;
  simSpeed: number;
  showLabels: boolean;
  reducedMotion: boolean;
  language: "en" | "ml";
  onSelect: (part: Part3DSpec, worldCenter: [number, number, number]) => void;
  onLoaded: (mode: "glb") => void;
}) {
  const gltf = useGLTF(asset.glbUrl!);
  const rootRef = useRef<THREE.Group | null>(null);
  const clonedScene = useMemo(() => {
    const c = gltf.scene.clone(true);
    const bbox = new THREE.Box3().setFromObject(c);
    const size = bbox.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const targetSize = asset.id === "solar-system" ? 9.5 : 4.8;
    c.scale.setScalar(targetSize / maxDim);
    const scaledBox = new THREE.Box3().setFromObject(c);
    c.position.sub(scaledBox.getCenter(new THREE.Vector3()));
    return c;
  }, [gltf.scene, asset.id]);

  const { actions, mixer } = useAnimations(gltf.animations, clonedScene);

  const { partMap, partNodesMap } = useMemo(() => {
    const map = new Map<string, THREE.Object3D>();
    const nodesMap = new Map<string, THREE.Object3D[]>();
    // Sort longest IDs first so e.g. 'thylakoid_membrane' matches before 'thylakoids' and 'leaf_veins' before 'leaves'
    const sortedPartIds = [...asset.parts.map((p) => p.id)].sort((a, b) => b.length - a.length);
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
    return { partMap: map, partNodesMap: nodesMap };
  }, [clonedScene, asset.parts]);

  const explodeEntries = useMemo(() => buildExplodeEntries(partMap), [partMap]);
  const explodeFactorRef = useRef(0);

  useEffect(() => {
    onLoaded("glb");
  }, [onLoaded, asset.id]);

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

    const goal = exploded ? 1 : 0;
    explodeFactorRef.current += (goal - explodeFactorRef.current) * Math.min(1, dt * 6);
    if (explodeFactorRef.current > 0.002 || goal > 0) {
      for (const entry of explodeEntries) {
        entry.obj.position.copy(entry.basePos).addScaledVector(entry.dir, explodeFactorRef.current * 1.15);
      }
    }

    const elapsed = state.clock.elapsedTime;
    for (const [id, obj] of partMap.entries()) {
      if (id === selectedId) {
        // Subtle natural sunlit rim sheen so real botanical foliage colors stay scientifically accurate
        const pulse = reducedMotion ? 0.08 : 0.05 + 0.05 * Math.sin(elapsed * 3.2);
        setObjectEmissive(obj, 0xc5e000, pulse);
      } else {
        setObjectEmissive(obj, 0x000000, 0);
      }
    }
  });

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
                const targetObj = partMap.get(pid) ?? curr;
                const box = new THREE.Box3().setFromObject(targetObj);
                const c = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());
                onSelect(spec, [c.x, c.y, c.z]);
              }
              break;
            }
            curr = curr.parent;
          }
        }}
      />
      {showLabels && (
        <PartHotspots
          asset={asset}
          partMap={partMap}
          selectedId={selectedId}
          hiddenSet={hiddenSet}
          language={language}
          onPick={onSelect}
        />
      )}
    </group>
  );
}

/**
 * Honest procedural Three.js fallback ONLY when a GLB fails to load or is absent.
 */
function ProceduralFallbackModel({
  asset,
  selectedId,
  hiddenSet,
  exploded,
  paused,
  simSpeed,
  showLabels,
  reducedMotion,
  language,
  onSelect,
  onLoaded,
}: {
  asset: Approved3DAssetDefinition;
  selectedId: string | null;
  hiddenSet: Set<string>;
  exploded: boolean;
  paused: boolean;
  simSpeed: number;
  showLabels: boolean;
  reducedMotion: boolean;
  language: "en" | "ml";
  onSelect: (part: Part3DSpec, worldCenter: [number, number, number]) => void;
  onLoaded: (mode: "procedural_fallback") => void;
}) {
  const groupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    onLoaded("procedural_fallback");
  }, [onLoaded]);

  useFrame((_, rawDelta) => {
    if (!groupRef.current || paused || reducedMotion) return;
    groupRef.current.rotation.y += Math.min(rawDelta, 0.08) * 0.28 * simSpeed;
  });

  return (
    <group ref={groupRef}>
      {asset.parts.map((spec) => {
        if (hiddenSet.has(spec.id)) return null;
        const active = selectedId === spec.id;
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
            {showLabels && (
              <Html position={[0, Math.max(...spec.scale) * 0.65 + 0.2, 0]} center>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(spec, pos);
                  }}
                  className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold shadow backdrop-blur-sm ${
                    active
                      ? "border-sky-300 bg-sky-500 text-white"
                      : "border-white/25 bg-slate-950/85 text-slate-100"
                  }`}
                >
                  {language === "ml" ? spec.labelMl : spec.labelEn}
                </button>
              </Html>
            )}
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
}

export default function R3FSceneEngine({
  asset: primaryAsset,
  secondaryAsset = null,
  focusPartId,
  initialHiddenParts = [],
  initialShowLabels = true,
  language = "en",
  height = 380,
  simulationValue,
  onSimulationChange,
  reducedMotion = false,
  onSelectPart,
}: R3FSceneEngineProps) {
  const director = useLessonDirector();
  const { lowPerf3dFallback, setAccessibility } = useAppStore();

  const [useSecondary, setUseSecondary] = useState(false);
  const asset = useSecondary && secondaryAsset ? secondaryAsset : primaryAsset;

  const [selectedPart, setSelectedPart] = useState<Part3DSpec | null>(
    () => asset.parts.find((p) => p.id === focusPartId) ?? asset.parts[0] ?? null
  );
  const [hiddenSet, setHiddenSet] = useState<Set<string>>(() => new Set(initialHiddenParts));
  const [showLabels, setShowLabels] = useState(initialShowLabels);
  const [exploded, setExploded] = useState(false);
  const [paused, setPaused] = useState(reducedMotion);
  const [simSpeed, setSimSpeed] = useState(1);
  const [loadMode, setLoadMode] = useState<"loading" | "glb" | "procedural_fallback">("loading");
  const [dpr, setDpr] = useState(1.5);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [userInteracted, setUserInteracted] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string>(asset.cameraPresets[0]?.id ?? "wide");
  const [localSimVal, setLocalSimVal] = useState<number>(
    simulationValue ?? asset.simulationControl?.defaultValue ?? 28
  );

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const glCleanupRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    return () => {
      glCleanupRef.current?.();
      glCleanupRef.current = null;
    };
  }, []);
  const [camGoal, setCamGoal] = useState<{
    pos: [number, number, number] | null;
    target: [number, number, number] | null;
    key: number;
  }>({
    pos: asset.cameraPresets[0]?.position ?? [0, 2.6, 6.8],
    target: asset.cameraPresets[0]?.target ?? [0, 0, 0],
    key: 1,
  });

  const effectiveSimVal = simulationValue ?? localSimVal;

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

  // Reset cleanly on asset switch — auto-rotate & showcase immediately on arrival
  useEffect(() => {
    const initial = asset.parts.find((p) => p.id === focusPartId) ?? asset.parts[0] ?? null;
    setSelectedPart(initial);
    setHiddenSet(new Set(initialHiddenParts));
    setExploded(false);
    setAutoRotate(true);
    setUserInteracted(false);
    setLoadMode(asset.glbUrl ? "loading" : "procedural_fallback");
    const preset = asset.cameraPresets[0];
    setActivePresetId(preset?.id ?? "wide");
    setCamGoal((g) => ({
      pos: preset?.position ?? [0, 2.6, 6.8],
      target: preset?.target ?? [0, 0, 0],
      key: g.key + 1,
    }));
  }, [asset.id]);

  // Automatic Guided Showcase Tour: gently cycles through key anatomical viewpoints for the viewer
  useEffect(() => {
    if (!autoRotate || paused || reducedMotion || userInteracted || asset.cameraPresets.length < 2) {
      return;
    }
    let idx = 0;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % asset.cameraPresets.length;
      const nextPreset = asset.cameraPresets[idx];
      if (!nextPreset) return;
      setActivePresetId(nextPreset.id);
      setCamGoal((g) => ({ pos: nextPreset.position, target: nextPreset.target, key: g.key + 1 }));
      if (nextPreset.focusPart) {
        const p = asset.parts.find((x) => x.id === nextPreset.focusPart);
        if (p) setSelectedPart(p);
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, [autoRotate, paused, reducedMotion, userInteracted, asset.id, asset.cameraPresets, asset.parts]);

  // External focusPartId (from AI tutor / narration cues)
  useEffect(() => {
    if (!focusPartId) return;
    const found = asset.parts.find((p) => p.id === focusPartId);
    if (found) setSelectedPart(found);
  }, [focusPartId, asset.parts]);

  const handleSelectPart = (part: Part3DSpec, center?: [number, number, number]) => {
    setUserInteracted(true);
    setSelectedPart(part);
    onSelectPart?.(part.id);
    if (center) {
      setCamGoal((g) => ({ pos: null, target: center, key: g.key + 1 }));
    }
    emitStudentInteraction(director, {
      kind: "3d_part_select",
      label: part.labelEn,
      detail: part.detail,
      mood: "curious",
    });
  };

  const applyCameraPreset = (preset: CameraPreset3D) => {
    setUserInteracted(true);
    setActivePresetId(preset.id);
    setCamGoal((g) => ({ pos: preset.position, target: preset.target, key: g.key + 1 }));
    if (preset.focusPart) {
      const p = asset.parts.find((x) => x.id === preset.focusPart);
      if (p) setSelectedPart(p);
    }
    emitStudentInteraction(director, {
      kind: "3d_camera_preset",
      label: preset.label,
      detail: `Moved 3D camera to ${preset.label}`,
      mood: "guiding",
    });
  };

  const handleSimChange = (val: number) => {
    setLocalSimVal(val);
    onSimulationChange?.(val);
    if (asset.simulationControl?.key === "temperature_c") {
      if (val >= 38) {
        emitStudentInteraction(director, {
          kind: "sim_slider",
          label: "Solar Heat High",
          detail: `Raised solar heat to ${val}°C`,
          value: val,
          teacherReaction: `At ${val}°C, surface evaporation accelerates and denser rain clouds form over the ridge!`,
          mood: "celebrating",
        });
      } else if (val <= 15) {
        emitStudentInteraction(director, {
          kind: "sim_slider",
          label: "Solar Heat Low",
          detail: `Lowered solar heat to ${val}°C`,
          value: val,
          teacherReaction: `At ${val}°C, less solar energy reaches the sea so vapour rises much more slowly.`,
          mood: "curious",
        });
      }
    }
  };

  // Explicit 2D Lite fallback or WebGL unavailable
  if (webglUnavailable || lowPerf3dFallback) {
    const fallbackDiagram = DIAGRAM_LIBRARY[asset.fallbackDiagramId];
    return (
      <div key="r3f-2d-lite" className="space-y-2.5" data-testid="three-3d-lab">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] px-3 py-2 text-xs text-[#1B1A18]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span className="font-bold text-[#1B1A18]">
              {webglUnavailable
                ? "WebGL Unavailable — Interactive 2D Plate"
                : "2D Lite Mode Active"}
            </span>
          </div>
          {!webglUnavailable && (
            <button
              type="button"
              onClick={() => setAccessibility({ lowPerf3dFallback: false })}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#035D44] px-2.5 text-[11px] font-bold text-white hover:bg-[#024936]"
            >
              <Box className="h-3 w-3" />
              Switch to 3D Specimen
            </button>
          )}
        </div>
        <div
          data-testid="three-3d-canvas"
          className="flex items-center justify-center overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-3"
        >
          <div className="w-full max-w-[820px]">
            {fallbackDiagram ? (
              <AccurateDiagramPlate
                diagramId={fallbackDiagram.id}
                activeId={selectedPart?.id ?? null}
                paramValue={effectiveSimVal}
                lang="en"
              />
            ) : (
              <div className="p-8 text-center text-sm text-[#6B6860]">
                2D plate ready for {asset.titleEn}.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div key="r3f-full-3d" className="space-y-2.5" data-testid="three-3d-lab">
      {/* Clean Editorial 3D Specimen Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] px-3 py-2 text-xs text-[#1B1A18]">
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="specimen-3d-status"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-[#F4F3F0] px-2 py-0.5 text-[10.5px] font-semibold text-[#4A4842]"
          >
            <Box className="h-3 w-3 text-[#035D44]" />
            {loadMode === "glb"
              ? "Interactive 3D Specimen"
              : loadMode === "procedural_fallback"
              ? "3D Geometry View"
              : "Loading 3D Specimen..."}
          </span>
          <span className="font-bold text-[#1B1A18]">{asset.titleEn}</span>
          {secondaryAsset && (
            <button
              type="button"
              data-testid="switch-3d-model-btn"
              onClick={() => {
                const next = !useSecondary;
                setUseSecondary(next);
                emitStudentInteraction(director, {
                  kind: "3d_model_switch",
                  label: next ? secondaryAsset.titleEn : primaryAsset.titleEn,
                  detail: `Switched 3D lab to ${next ? secondaryAsset.titleEn : primaryAsset.titleEn}`,
                  mood: "curious",
                });
              }}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-[#E6E3DC] bg-[#F4F3F0] px-2 text-[10.5px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              {useSecondary ? `Back to ${primaryAsset.titleEn.replace("3D ", "")}` : `Inspect ${secondaryAsset.titleEn.replace("3D ", "")}`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            data-testid="toggle-autorotate-3d"
            aria-pressed={autoRotate}
            onClick={() => {
              const next = !autoRotate;
              setAutoRotate(next);
              if (next) setUserInteracted(false);
            }}
            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
              autoRotate
                ? "border-[#C8DDD4] bg-[#E8F2EE] text-[#035D44]"
                : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            }`}
            title="Toggle automatic 3D specimen showcase rotation"
          >
            <RefreshCw className={`h-3 w-3 ${autoRotate && !paused ? "animate-spin" : ""}`} style={{ animationDuration: "6s" }} />
            Auto-Rotate
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play 3D animation" : "Pause 3D animation"}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {paused ? "Play" : "Pause"}
          </button>

          <button
            type="button"
            onClick={() => setSimSpeed((s) => (s === 1 ? 2 : s === 2 ? 0.5 : 1))}
            className="inline-flex h-7 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 font-mono text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            title="Animation speed"
          >
            {simSpeed}x
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !exploded;
              setExploded(next);
              emitStudentInteraction(director, {
                kind: "3d_explode",
                label: next ? "Exploded View" : "Assembled View",
                detail: next ? "Separated 3D components" : "Reassembled 3D components",
                teacherReaction: next
                  ? "Great idea! Pulling the parts apart makes it easy to see how everything fits together."
                  : undefined,
                mood: "encouraging",
              });
            }}
            data-testid="toggle-exploded-3d"
            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
              exploded
                ? "border-amber-400 bg-amber-100 text-amber-900"
                : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            }`}
          >
            <Expand className="h-3 w-3" />
            Explode
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((l) => !l)}
            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
              showLabels
                ? "border-[#C8DDD4] bg-[#E8F2EE] text-[#035D44]"
                : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            }`}
          >
            <Tag className="h-3 w-3" />
            Labels
          </button>

          {hiddenSet.size > 0 && (
            <button
              type="button"
              data-testid="show-all-3d-parts-btn"
              onClick={() => setHiddenSet(new Set())}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-2 text-[11px] font-bold text-sky-900 hover:bg-sky-100"
            >
              <Eye className="h-3 w-3" />
              Show All ({hiddenSet.size} hidden)
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const p = asset.cameraPresets[0];
              if (p) applyCameraPreset(p);
            }}
            aria-label="Reset 3D camera"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>

          <button
            type="button"
            data-testid="toggle-2d-lite-btn"
            onClick={() => setAccessibility({ lowPerf3dFallback: true })}
            title="Switch to low-RAM 2D fallback"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 text-[11px] font-semibold text-[#6B6860] hover:bg-[#EBE8E1] hover:text-[#1B1A18]"
          >
            <Gauge className="h-3 w-3" />
            2D Lite
          </button>
        </div>
      </div>

      {/* Real React Three Fiber Viewport — warm EduX botanical studio */}
      <div
        data-testid="three-3d-canvas"
        style={{ height }}
        className="relative w-full overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#F3F2EC] shadow-xs [&_canvas]:!h-full [&_canvas]:!w-full"
      >
        <Canvas
          shadows
          dpr={dpr}
          camera={{
            position: asset.cameraPresets[0]?.position ?? [0, 2.6, 6.8],
            fov: 42,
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
              // Only treat genuine runtime context loss as unavailable (ignore intentional unmount when toggling 2D Lite)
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

                {/* Hyperrealistic Studio Botanical Environment (Procedural HDRI Lightformers — natural warm daylight specular & cuticle sheen) */}
                <Environment resolution={256} frames={1} environmentIntensity={0.62}>
                  <group rotation={[-Math.PI / 3, 0, 1]}>
                    <Lightformer form="rect" intensity={1.75} position={[0, 6, 3]} scale={[10, 6, 1]} color="#FFFDF7" />
                    <Lightformer form="ring" intensity={0.95} position={[-6, 4, -4]} scale={8} color="#F3F7F2" />
                    <Lightformer form="circle" intensity={1.55} position={[6, 3, -5]} scale={5} color="#FEF6DD" />
                    <Lightformer form="rect" intensity={0.75} position={[0, -5, 0]} scale={[14, 14, 1]} color="#D6D3C9" />
                  </group>
                </Environment>

                {/* Natural three-point museum daylight studio lighting */}
                <hemisphereLight
                  args={[
                    "#FFFDF8",
                    isBotanical ? "#B2C9B6" : "#D6D3CB",
                    1.05,
                  ]}
                />
                <directionalLight
                  position={[6, 10, 7]}
                  intensity={2.25}
                  color="#FFF9EB"
                  castShadow
                  shadow-mapSize={[1024, 1024]}
                  shadow-bias={-0.0004}
                />
                <directionalLight
                  position={[-7, 5, -6]}
                  intensity={0.7}
                  color="#F5F6F0"
                />
                <pointLight
                  position={[-4, 2, 5]}
                  intensity={0.6}
                  color="#FEF3C7"
                  distance={25}
                />

                {asset.id === "solar-system" ? (
                  <Stars radius={40} depth={25} count={800} factor={3} saturation={0.1} fade speed={paused || reducedMotion ? 0 : 0.6} />
                ) : (
                  <ContactShadows
                    position={[0, -2.25, 0]}
                    opacity={0.34}
                    scale={12}
                    blur={2.4}
                    far={5.5}
                    color="#2B2822"
                  />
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
                  selectedId={selectedPart?.id ?? null}
                  hiddenSet={hiddenSet}
                  exploded={exploded}
                  paused={paused}
                  simSpeed={simSpeed}
                  showLabels={showLabels}
                  reducedMotion={reducedMotion}
                  language={language}
                  onSelect={handleSelectPart}
                  onLoaded={setLoadMode}
                />
              }
            >
              <Suspense fallback={null}>
                <GLBAssetModel
                  key={asset.id}
                  asset={asset}
                  selectedId={selectedPart?.id ?? null}
                  hiddenSet={hiddenSet}
                  exploded={exploded}
                  paused={paused}
                  simSpeed={simSpeed}
                  showLabels={showLabels}
                  reducedMotion={reducedMotion}
                  language={language}
                  onSelect={handleSelectPart}
                  onLoaded={setLoadMode}
                />
              </Suspense>
            </GLBErrorBoundary>
          ) : (
            <ProceduralFallbackModel
              asset={asset}
              selectedId={selectedPart?.id ?? null}
              hiddenSet={hiddenSet}
              exploded={exploded}
              paused={paused}
              simSpeed={simSpeed}
              showLabels={showLabels}
              reducedMotion={reducedMotion}
              language={language}
              onSelect={handleSelectPart}
              onLoaded={setLoadMode}
            />
          )}

          <OrbitControls
            ref={controlsRef}
            enableDamping
            dampingFactor={0.07}
            autoRotate={autoRotate && !paused && !reducedMotion}
            autoRotateSpeed={1.25}
            onStart={() => setUserInteracted(true)}
            minDistance={2.0}
            maxDistance={24.0}
          />
          <CameraRig
            controlsRef={controlsRef}
            cameraPosGoal={camGoal.pos}
            targetGoal={camGoal.target}
            activeGoalKey={camGoal.key}
            reducedMotion={reducedMotion}
          />
        </Canvas>

        {/* Camera Preset Pills Overlay */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1">
          {asset.cameraPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-testid={`cam-preset-${preset.id}`}
              onClick={() => applyCameraPreset(preset)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold backdrop-blur-md transition-colors ${
                activePresetId === preset.id
                  ? "border-[#035D44] bg-[#035D44] text-white shadow-xs"
                  : "border-[#E6E3DC] bg-[#FEFDFB]/92 text-[#1B1A18] hover:border-[#035D44] hover:bg-white"
              }`}
            >
              <Camera className="h-2.5 w-2.5" />
              {preset.label}
            </button>
          ))}
        </div>

        {/* Custom In-3D Simulation Control */}
        {asset.simulationControl && (
          <div className="absolute bottom-3 right-3 flex w-56 flex-col gap-1 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB]/94 px-3 py-2 text-[#1B1A18] shadow-sm backdrop-blur-md">
            <div className="flex items-center justify-between text-[10.5px] font-bold">
              <span>{asset.simulationControl.label}</span>
              <span className="font-mono text-[#035D44]">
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

        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-[#E6E3DC] bg-[#FEFDFB]/90 px-2.5 py-1 text-[10.5px] font-medium text-[#6B6860] backdrop-blur-xs">
          Drag to spin · Scroll to zoom · Click a part or eye icon to hide/show
        </div>
      </div>

      {/* Part Selector Pills (with working Hide/Show Eye Toggle) & Inspector Card */}
      <div className="grid gap-2.5 sm:grid-cols-12">
        <div className="flex flex-wrap items-center gap-1.5 sm:col-span-7">
          {asset.parts.map((part) => {
            const active = selectedPart?.id === part.id;
            const isHidden = hiddenSet.has(part.id);
            return (
              <div
                key={part.id}
                className={`inline-flex items-center overflow-hidden rounded-xl border text-xs transition-colors ${
                  isHidden
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : active
                    ? "border-[#035D44] bg-[#035D44] text-white"
                    : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18] hover:border-[#035D44]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectPart(part)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: part.color }}
                  />
                  <span className={isHidden ? "line-through opacity-65" : ""}>
                    {language === "ml" ? part.labelMl : part.labelEn}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid={`toggle-hide-part-${part.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setHiddenSet((prev) => {
                      const next = new Set(prev);
                      if (next.has(part.id)) next.delete(part.id);
                      else next.add(part.id);
                      return next;
                    });
                  }}
                  title={isHidden ? `Show ${part.labelEn}` : `Hide ${part.labelEn}`}
                  aria-label={isHidden ? `Show ${part.labelEn}` : `Hide ${part.labelEn}`}
                  className={`border-l px-2 py-1.5 transition-colors ${
                    active && !isHidden
                      ? "border-white/25 hover:bg-white/15"
                      : "border-[#E6E3DC] hover:bg-[#F4F3F0]"
                  }`}
                >
                  {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            );
          })}
        </div>

        {selectedPart && (
          <div className="rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-3 text-xs text-[#4A4842] shadow-2xs sm:col-span-5">
            <div className="flex items-center gap-2 font-bold text-[#1B1A18]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: selectedPart.color }}
              />
              {language === "ml" ? selectedPart.labelMl : selectedPart.labelEn}
            </div>
            <p className="mt-1 leading-relaxed text-[#6B6860]">{selectedPart.detail}</p>
          </div>
        )}
      </div>
    </div>
  );
}
