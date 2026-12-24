"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Approved3DAssetDefinition, Part3DSpec } from "@edux/visual-engine";

interface ProjectedLabel {
  id: string;
  xPct: number;
  yPct: number;
  visible: boolean;
}

/**
 * High-craft Three.js interactive 3D science & math lab.
 * Includes orbital trail rings, procedural starfield, covalent molecular bonds,
 * smooth exponential camera target fly-to interpolation, raycast picking, and
 * React-managed screen-projected HUD labels.
 */
export default function Three3DLayer({
  asset,
  focusPartId,
  initialHiddenParts,
  initialShowLabels,
  language,
}: {
  asset: Approved3DAssetDefinition;
  focusPartId: string | null;
  initialHiddenParts: string[];
  initialShowLabels: boolean;
  language: "en" | "ml";
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const meshesMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const simSpeedRef = useRef<number>(1);
  const selectedIdRef = useRef<string | null>(focusPartId ?? asset.parts[0]?.id ?? null);
  const hiddenSetRef = useRef<Set<string>>(new Set(initialHiddenParts));

  const [selectedPart, setSelectedPart] = useState<Part3DSpec | null>(
    () => asset.parts.find((p) => p.id === focusPartId) ?? asset.parts[0] ?? null
  );
  const [hiddenSet, setHiddenSet] = useState<Set<string>>(() => new Set(initialHiddenParts));
  const [showLabels, setShowLabels] = useState<boolean>(initialShowLabels);
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  useEffect(() => {
    simSpeedRef.current = simSpeed;
  }, [simSpeed]);

  useEffect(() => {
    selectedIdRef.current = selectedPart?.id ?? focusPartId ?? null;
  }, [selectedPart, focusPartId]);

  useEffect(() => {
    hiddenSetRef.current = hiddenSet;
    for (const [id, mesh] of meshesMapRef.current.entries()) {
      mesh.visible = !hiddenSet.has(id);
    }
  }, [hiddenSet]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(300, container.clientWidth);
    const height = 370;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const canvasEl = renderer.domElement;
    container.appendChild(canvasEl);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#070B14");

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(0, 4.2, 10.2);

    const controls = new OrbitControls(camera, canvasEl);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 20;

    scene.add(new THREE.AmbientLight(0xe2e8f0, 0.75));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(7, 10, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-7, 3, -6);
    scene.add(rimLight);

    // Subtle starfield for space scenes, subtle floor grid for lab scenes
    if (asset.id === "solar-system" || asset.id === "earth-layers") {
      const starCoords = new Float32Array(240 * 3);
      for (let i = 0; i < 240; i++) {
        starCoords[i * 3] = (Math.sin(i * 12.9898) * 28);
        starCoords[i * 3 + 1] = (Math.cos(i * 78.233) * 18);
        starCoords[i * 3 + 2] = -10 - (i % 18);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.BufferAttribute(starCoords, 3));
      const starMat = new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.09 });
      scene.add(new THREE.Points(starGeo, starMat));
      scene.add(new THREE.PointLight(0xfbbf24, 2.2, 22));
    } else {
      const grid = new THREE.GridHelper(16, 16, 0x1e293b, 0x0f172a);
      grid.position.y = -1.85;
      scene.add(grid);
    }

    const meshesMap = new Map<string, THREE.Mesh>();
    const anglesMap = new Map<string, number>();

    for (const part of asset.parts) {
      // Draw crisp orbital path ring if planet orbits
      if (part.orbitRadius) {
        const curvePts: THREE.Vector3[] = [];
        for (let s = 0; s <= 72; s++) {
          const theta = (s / 72) * Math.PI * 2;
          curvePts.push(
            new THREE.Vector3(
              Math.cos(theta) * part.orbitRadius,
              0,
              Math.sin(theta) * part.orbitRadius
            )
          );
        }
        const orbitGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
        const orbitMat = new THREE.LineBasicMaterial({
          color: 0x334155,
          transparent: true,
          opacity: 0.55,
        });
        scene.add(new THREE.LineLoop(orbitGeo, orbitMat));
      }

      let geometry: THREE.BufferGeometry;
      if (part.geometry === "sphere") {
        geometry = new THREE.SphereGeometry(1, 32, 32);
      } else if (part.geometry === "box") {
        geometry = new THREE.BoxGeometry(1, 1, 1);
      } else if (part.geometry === "cylinder") {
        geometry = new THREE.CylinderGeometry(0.7, 0.7, 1.4, 28);
      } else if (part.geometry === "cone") {
        geometry = new THREE.ConeGeometry(0.9, 1.5, 28);
      } else {
        geometry = new THREE.TorusGeometry(1, 0.25, 20, 48);
      }

      const isSun = part.id === "sun";
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(part.color),
        emissive: isSun ? new THREE.Color("#F59E0B") : new THREE.Color("#000000"),
        emissiveIntensity: isSun ? 0.55 : 0,
        roughness: 0.36,
        metalness: 0.14,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(part.position[0], part.position[1], part.position[2]);
      mesh.scale.set(part.scale[0], part.scale[1], part.scale[2]);
      mesh.visible = !hiddenSetRef.current.has(part.id);
      mesh.userData = { partId: part.id };
      scene.add(mesh);
      meshesMap.set(part.id, mesh);
      anglesMap.set(part.id, part.position[0]);
    }

    // Add covalent bond cylinders for H2O molecule
    if (asset.id === "molecule-h2o") {
      const oxy = asset.parts.find((p) => p.id === "oxygen_atom");
      const hyds = asset.parts.filter((p) => p.id.startsWith("hydrogen_"));
      if (oxy) {
        const start = new THREE.Vector3(...oxy.position);
        for (const h of hyds) {
          const end = new THREE.Vector3(...h.position);
          const dir = new THREE.Vector3().subVectors(end, start);
          const len = dir.length();
          const bondGeo = new THREE.CylinderGeometry(0.11, 0.11, len, 16);
          const bondMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3 });
          const bondMesh = new THREE.Mesh(bondGeo, bondMat);
          bondMesh.position.copy(start).add(end).multiplyScalar(0.5);
          bondMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          scene.add(bondMesh);
        }
      }
    }

    meshesMapRef.current = meshesMap;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (ev: PointerEvent) => {
      const rect = canvasEl.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(Array.from(meshesMap.values()), false);
      const hitId = hits[0]?.object?.userData?.partId as string | undefined;
      if (hitId) {
        const found = asset.parts.find((p) => p.id === hitId);
        if (found) setSelectedPart(found);
      }
    };
    canvasEl.addEventListener("pointerdown", onPointerDown);

    const ro = new ResizeObserver(() => {
      const nw = Math.max(300, container.clientWidth);
      camera.aspect = nw / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, height);
    });
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let frameCounter = 0;
    const tempVec = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3(0, 0, 0);

    const animate = (now: number) => {
      const delta = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      for (const part of asset.parts) {
        const mesh = meshesMap.get(part.id);
        if (!mesh) continue;

        // Gentle axial self-rotation for spatial depth
        mesh.rotation.y += delta * 0.45 * simSpeedRef.current;

        if (part.orbitRadius && part.orbitSpeed) {
          const nextAng =
            (anglesMap.get(part.id) ?? 0) + delta * part.orbitSpeed * simSpeedRef.current * 0.55;
          anglesMap.set(part.id, nextAng);
          mesh.position.x = Math.cos(nextAng) * part.orbitRadius;
          mesh.position.z = Math.sin(nextAng) * part.orbitRadius;
        }

        const isFocused = selectedIdRef.current === part.id;
        if (isFocused) {
          desiredTarget.copy(mesh.position).multiplyScalar(0.35);
        }
        if (part.id !== "sun") {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.emissive.setHex(isFocused ? 0x38bdf8 : 0x000000);
          mat.emissiveIntensity = isFocused ? 0.28 : 0;
        }
        const targetMul = isFocused ? 1.12 : 1.0;
        mesh.scale.lerp(
          new THREE.Vector3(
            part.scale[0] * targetMul,
            part.scale[1] * targetMul,
            part.scale[2] * targetMul
          ),
          0.12
        );
      }

      // Smooth exponential camera target tracking
      controls.target.lerp(desiredTarget, 0.06);
      controls.update();
      renderer.render(scene, camera);

      frameCounter += 1;
      if (frameCounter % 3 === 0) {
        const nextLabels: ProjectedLabel[] = [];
        for (const part of asset.parts) {
          const mesh = meshesMap.get(part.id);
          if (!mesh || !mesh.visible) continue;
          tempVec.copy(mesh.position);
          tempVec.y += part.scale[1] * 0.9 + 0.35;
          tempVec.project(camera);
          const inFront = tempVec.z < 1;
          const xPct = (tempVec.x * 0.5 + 0.5) * 100;
          const yPct = (-tempVec.y * 0.5 + 0.5) * 100;
          nextLabels.push({
            id: part.id,
            xPct,
            yPct,
            visible: inFront && xPct >= 4 && xPct <= 96 && yPct >= 6 && yPct <= 94,
          });
        }
        setProjectedLabels(nextLabels);
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvasEl.removeEventListener("pointerdown", onPointerDown);
      controls.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
      meshesMapRef.current.clear();
    };
  }, [asset]);

  const toggleHide = (partId: string) => {
    setHiddenSet((prev) => {
      const next = new Set(prev);
      if (next.has(partId)) next.delete(partId);
      else next.add(partId);
      return next;
    });
  };

  if (webglUnavailable) {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs font-semibold text-amber-950">
        WebGL 3D acceleration is unavailable on this browser—switch to 2D Lite Fallback above.
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="three-3d-canvas">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs shadow-sm">
        <span className="font-bold text-slate-800">
          {language === "ml" ? asset.titleMl : asset.titleEn}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLabels((s) => !s)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
          >
            {showLabels ? "Hide Labels" : "Show Labels"}
          </button>
          <button
            type="button"
            onClick={() => setSimSpeed((s) => (s === 0 ? 1 : 0))}
            className="rounded-lg bg-slate-900 px-3 py-1 font-semibold text-white hover:bg-slate-800"
          >
            {simSpeed === 0 ? "Resume Orbit" : "Pause Motion"}
          </button>
        </div>
      </div>

      <div className="relative h-[370px] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#070B14] shadow-md">
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {showLabels && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {projectedLabels.map((lbl) => {
              if (!lbl.visible) return null;
              const part = asset.parts.find((p) => p.id === lbl.id);
              if (!part) return null;
              const isFocused = selectedPart?.id === part.id || focusPartId === part.id;
              return (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => setSelectedPart(part)}
                  style={{ left: `${lbl.xPct}%`, top: `${lbl.yPct}%` }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm transition-all ${
                    isFocused
                      ? "border-cyan-300 bg-cyan-400/95 text-slate-950 shadow-md"
                      : "border-white/20 bg-slate-900/75 text-slate-100 hover:border-white/50"
                  }`}
                >
                  {language === "ml" ? part.labelMl : part.labelEn}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {asset.parts.map((p) => {
            const hidden = hiddenSet.has(p.id);
            const active = selectedPart?.id === p.id;
            return (
              <div
                key={p.id}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50"
              >
                <button
                  type="button"
                  onClick={() => setSelectedPart(p)}
                  className={`px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active ? "rounded-l-lg bg-slate-900 text-white" : "text-slate-700"
                  }`}
                >
                  {language === "ml" ? p.labelMl : p.labelEn}
                </button>
                <button
                  type="button"
                  aria-label={`Toggle ${p.labelEn} visibility`}
                  onClick={() => toggleHide(p.id)}
                  className="border-l border-slate-200 px-2 py-1 text-[11px] text-slate-500 hover:text-slate-900"
                >
                  {hidden ? "Show" : "Hide"}
                </button>
              </div>
            );
          })}
        </div>

        {selectedPart && (
          <p className="text-xs font-medium text-slate-600">
            <strong className="text-slate-900">
              {language === "ml" ? selectedPart.labelMl : selectedPart.labelEn}:
            </strong>{" "}
            {selectedPart.detail}
          </p>
        )}
      </div>
    </div>
  );
}
