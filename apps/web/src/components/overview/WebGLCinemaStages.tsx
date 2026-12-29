"use client";

import React, { Component, Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  AdaptiveDpr,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useAnimations,
  useGLTF,
} from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

/* ============================================================================
 * Error Boundary so WebGL gracefully degrades instead of breaking the film
 * ============================================================================ */
class StageErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

/* ============================================================================
 * 1. CUSTOM GLSL SOLAR PLASMA STAR + VOLUMETRIC CORONA + GPU PHOTON STORM
 * ============================================================================ */
const SOLAR_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vPos;
  uniform float uTime;
  uniform float uFlux;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vPos = position;
    float disp = noise(position * 2.6 + vec3(uTime * 0.45, -uTime * 0.32, uTime * 0.25)) * 0.085 * clamp(uFlux, 0.3, 2.0);
    vec3 displaced = position + normal * disp;
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SOLAR_FRAG = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vPos;
  uniform float uTime;
  uniform float uFlux;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.12 + vec3(0.4, -0.3, 0.25);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = normalize(vPos) * 3.1;
    float n1 = fbm(p + vec3(uTime * 0.35, -uTime * 0.24, uTime * 0.18));
    float n2 = fbm(p * 1.9 - vec3(uTime * 0.28, uTime * 0.42, -uTime * 0.22));
    float heat = clamp(n1 * 0.65 + n2 * 0.55, 0.0, 1.0);

    vec3 deepUmbra = vec3(0.55, 0.08, 0.01);
    vec3 moltenAmber = vec3(0.98, 0.38, 0.03);
    vec3 solarGold = vec3(1.15, 0.78, 0.12);
    vec3 hotCore = vec3(1.55, 1.38, 0.78);

    vec3 col = mix(deepUmbra, moltenAmber, smoothstep(0.18, 0.52, heat));
    col = mix(col, solarGold, smoothstep(0.46, 0.78, heat));
    col = mix(col, hotCore, smoothstep(0.74, 0.96, heat));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = 1.0 - max(dot(normalize(vNormal), viewDir), 0.0);
    col += vec3(1.3, 0.45, 0.05) * pow(rim, 2.3) * 1.1;

    float fluxGain = 0.42 + clamp(uFlux, 0.1, 2.2) * 0.78;
    gl_FragColor = vec4(col * fluxGain, 1.0);
  }
`;

const CORONA_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CORONA_FRAG = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  uniform float uFlux;
  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float radial = max(dot(normalize(vNormal), viewDir), 0.0);
    float glow = pow(radial, 3.6);
    vec3 col = mix(vec3(1.0, 0.35, 0.02), vec3(1.0, 0.85, 0.32), pow(radial, 1.8));
    float alpha = clamp(glow * (0.48 + uFlux * 0.38), 0.0, 0.88);
    gl_FragColor = vec4(col * (0.85 + uFlux * 0.45), alpha);
  }
`;

function SolarPlasmaScene({
  solarFlux,
  localT,
  duration,
  variant = "hook",
}: {
  solarFlux: number;
  localT: number;
  duration: number;
  variant?: "hook" | "finale";
}) {
  const { camera } = useThree();
  const sunGroupRef = useRef<THREE.Group>(null);
  const photonMeshRef = useRef<THREE.InstancedMesh>(null);
  const o2MeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const solarMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SOLAR_VERT,
        fragmentShader: SOLAR_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uFlux: { value: solarFlux },
        },
      }),
    []
  );

  const coronaMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CORONA_VERT,
        fragmentShader: CORONA_FRAG,
        uniforms: {
          uFlux: { value: solarFlux },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
      }),
    []
  );

  useEffect(() => {
    return () => {
      solarMat.dispose();
      coronaMat.dispose();
    };
  }, [solarMat, coronaMat]);

  const photonSeeds = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => ({
        phase: (i / 72) * 1.0,
        spreadY: ((i * 37) % 100) / 100 - 0.5,
        spreadZ: ((i * 61) % 100) / 100 - 0.5,
        speed: 0.35 + ((i * 19) % 10) * 0.04,
        scale: 0.035 + ((i * 13) % 5) * 0.011,
      })),
    []
  );

  const o2Seeds = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => ({
        phase: (i / 44) * 1.0,
        angle: (i / 44) * Math.PI * 2 * 3,
        radius: 0.25 + ((i * 23) % 10) * 0.075,
        scale: 0.032 + ((i * 11) % 4) * 0.01,
      })),
    []
  );

  const sunOrigin = variant === "finale" ? new THREE.Vector3(-2.6, 1.55, -1.2) : new THREE.Vector3(-1.95, 0.72, -0.4);
  const leafTarget = variant === "finale" ? new THREE.Vector3(1.85, -0.35, 0.2) : new THREE.Vector3(1.95, -0.58, 0.35);

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();
    solarMat.uniforms.uTime!.value = elapsed;
    solarMat.uniforms.uFlux!.value = THREE.MathUtils.lerp(
      solarMat.uniforms.uFlux!.value as number,
      solarFlux,
      0.08
    );
    coronaMat.uniforms.uFlux!.value = solarMat.uniforms.uFlux!.value;

    if (sunGroupRef.current) {
      sunGroupRef.current.rotation.y = elapsed * 0.14;
      sunGroupRef.current.rotation.z = elapsed * 0.04;
    }

    // Deterministic timeline-driven camera push (NO idle sine wobble!)
    const progress = Math.max(0, Math.min(1, localT / Math.max(4, duration)));
    const camX = THREE.MathUtils.lerp(variant === "finale" ? -0.4 : 0.2, variant === "finale" ? 0.35 : -0.35, progress);
    const camY = THREE.MathUtils.lerp(0.65, 0.15, progress);
    const camZ = THREE.MathUtils.lerp(variant === "finale" ? 6.6 : 5.7, variant === "finale" ? 5.6 : 4.5, progress);
    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.06);
    camera.lookAt(0.05, 0.02, 0);

    // Stream 3D golden photon spheres along solar -> biosphere vector
    const fluxSpeed = Math.max(0.15, solarFlux);
    if (photonMeshRef.current) {
      for (let i = 0; i < photonSeeds.length; i++) {
        const s = photonSeeds[i]!;
        const p = (s.phase + elapsed * s.speed * fluxSpeed) % 1;
        const pos = new THREE.Vector3().lerpVectors(sunOrigin, leafTarget, p);
        pos.y += s.spreadY * (0.45 + p * 1.15);
        pos.z += s.spreadZ * (0.4 + p * 0.9);
        const fade = Math.sin(p * Math.PI);
        const sc = s.scale * (0.4 + 0.95 * fade) * Math.min(1.4, 0.55 + solarFlux * 0.55);
        dummy.position.copy(pos);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        photonMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      photonMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Cyan O2 exhaust spheres venting upward out of the sunlit chlorophyll core
    if (o2MeshRef.current) {
      for (let i = 0; i < o2Seeds.length; i++) {
        const s = o2Seeds[i]!;
        const p = (s.phase + elapsed * 0.28 * fluxSpeed) % 1;
        const x = leafTarget.x + Math.cos(s.angle + elapsed * 0.4) * s.radius * (0.4 + p * 1.1);
        const y = leafTarget.y + p * 2.45;
        const z = leafTarget.z + Math.sin(s.angle + elapsed * 0.4) * s.radius * (0.4 + p * 0.9);
        const sc = s.scale * Math.sin(p * Math.PI) * Math.min(1.35, 0.4 + solarFlux * 0.6);
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        o2MeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      o2MeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={["#141415"]} />
      <ambientLight intensity={0.35} />
      <pointLight position={[sunOrigin.x, sunOrigin.y, sunOrigin.z]} intensity={4.8 * Math.max(0.25, solarFlux)} color="#FFAA33" distance={16} />
      <pointLight position={[leafTarget.x, leafTarget.y + 1.2, 2.2]} intensity={2.2} color="#22D3EE" distance={12} />

      {/* Custom GLSL Turbulent Solar Star */}
      <group ref={sunGroupRef} position={[sunOrigin.x, sunOrigin.y, sunOrigin.z]}>
        <mesh material={solarMat}>
          <sphereGeometry args={[1.18, 64, 48]} />
        </mesh>
        <mesh material={coronaMat} scale={1.72}>
          <sphereGeometry args={[1.18, 40, 32]} />
        </mesh>
      </group>

      {/* Sunlit Living Chlorophyll Target Orb + Orbital Rings */}
      <group position={[leafTarget.x, leafTarget.y, leafTarget.z]}>
        <mesh>
          <icosahedronGeometry args={[0.72, 4]} />
          <meshPhysicalMaterial
            color="#0B5F43"
            emissive="#10B981"
            emissiveIntensity={0.35 * Math.max(0.2, solarFlux)}
            roughness={0.24}
            clearcoat={0.7}
            clearcoatRoughness={0.18}
          />
        </mesh>
        <mesh rotation={[Math.PI * 0.38, 0.3, 0]}>
          <torusGeometry args={[1.05, 0.014, 16, 80]} />
          <meshStandardMaterial color="#C5E000" emissive="#C5E000" emissiveIntensity={1.1} roughness={0.2} />
        </mesh>
        <mesh rotation={[-Math.PI * 0.25, 0.8, 0.4]}>
          <torusGeometry args={[1.28, 0.01, 16, 80]} />
          <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={0.95} roughness={0.2} />
        </mesh>
      </group>

      {/* GPU-Instanced Golden Photons (3D spheres — ZERO square pixels) */}
      <instancedMesh ref={photonMeshRef} args={[undefined, undefined, photonSeeds.length]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#FEF08A" emissive="#FF9900" emissiveIntensity={2.4} toneMapped={false} />
      </instancedMesh>

      {/* GPU-Instanced Cyan O2 Exhaust Spheres */}
      <instancedMesh ref={o2MeshRef} args={[undefined, undefined, o2Seeds.length]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#A5F3FC" emissive="#22D3EE" emissiveIntensity={1.85} toneMapped={false} />
      </instancedMesh>

      <EffectComposer multisampling={0}>
        <Bloom intensity={1.05} luminanceThreshold={0.55} luminanceSmoothing={0.28} mipmapBlur />
        <Vignette offset={0.28} darkness={0.48} />
      </EffectComposer>
    </>
  );
}

export function SolarPlasmaWebGLStage({
  solarFlux = 1.0,
  localT = 0,
  duration = 22,
  variant = "hook",
  className = "h-full w-full",
}: {
  solarFlux?: number;
  localT?: number;
  duration?: number;
  variant?: "hook" | "finale";
  className?: string;
}) {
  return (
    <StageErrorBoundary
      fallback={
        <div className="flex h-full w-full items-center justify-center bg-[#070B09] text-xs font-mono text-[#C5E000]">
          WebGL Solar Shader Ready
        </div>
      }
    >
      <div className={className} data-testid="webgl-solar-plasma-stage">
        <Canvas dpr={[1, 2]} camera={{ position: [0.2, 0.65, 5.7], fov: 42 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
          <AdaptiveDpr pixelated />
          <SolarPlasmaScene solarFlux={solarFlux} localT={localT} duration={duration} variant={variant} />
        </Canvas>
      </div>
    </StageErrorBoundary>
  );
}

/* ============================================================================
 * 2. LIVE BLENDER 3D MULTI-SPECIMEN STAGE WITH HDR BLOOM & DOLLY-CRANE CAMERA
 * ============================================================================ */
export type OverviewSpecimenKey =
  | "living-plant"
  | "leaf-cross-section"
  | "chloroplast-3d"
  | "thylakoid-reactions"
  | "stomata-closeup";

const SPECIMEN_CONFIG: Record<
  OverviewSpecimenKey,
  {
    url: string;
    targetSize: number;
    startPos: [number, number, number];
    endPos: [number, number, number];
    lookAt: [number, number, number];
    particleColor: string;
    particleEmissive: string;
  }
> = {
  "living-plant": {
    url: "/models/living-plant.glb",
    targetSize: 4.5,
    startPos: [0.6, 1.9, 6.8],
    endPos: [-0.8, 1.35, 5.4],
    lookAt: [0, 0.35, 0],
    particleColor: "#FEF08A",
    particleEmissive: "#F59E0B",
  },
  "leaf-cross-section": {
    url: "/models/leaf-cross-section.glb",
    targetSize: 4.8,
    startPos: [2.8, 1.75, 5.2],
    endPos: [-1.4, 0.95, 4.1],
    lookAt: [0, 0.1, 0],
    particleColor: "#BBF7D0",
    particleEmissive: "#22C55E",
  },
  "chloroplast-3d": {
    url: "/models/chloroplast-3d.glb",
    targetSize: 4.8,
    startPos: [2.4, 2.35, 4.7],
    endPos: [-1.2, 1.45, 3.7],
    lookAt: [0, 0.05, 0],
    particleColor: "#D9F99D",
    particleEmissive: "#84CC16",
  },
  "thylakoid-reactions": {
    url: "/models/thylakoid-reactions.glb",
    targetSize: 5.2,
    startPos: [0.4, 1.35, 5.3],
    endPos: [1.9, 0.95, 4.0],
    lookAt: [0.25, 0.05, 0],
    particleColor: "#FDE047",
    particleEmissive: "#F59E0B",
  },
  "stomata-closeup": {
    url: "/models/stomata-closeup.glb",
    targetSize: 4.6,
    startPos: [0.2, 2.45, 4.2],
    endPos: [-0.6, 1.85, 3.4],
    lookAt: [0, 0.05, 0],
    particleColor: "#7DD3FC",
    particleEmissive: "#0EA5E9",
  },
};

function SpecimenMeshRunner({
  specimenKey,
  exploded,
  speedMult,
  localT,
  duration,
  aperture = 1.0,
}: {
  specimenKey: OverviewSpecimenKey;
  exploded: boolean;
  speedMult: number;
  localT: number;
  duration: number;
  aperture?: number;
}) {
  const cfg = SPECIMEN_CONFIG[specimenKey];
  const gltf = useGLTF(cfg.url);
  const groupRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const userInteractingRef = useRef(false);
  const flowRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const { camera } = useThree();

  const { clonedScene, explodeEntries } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scaleFactor = cfg.targetSize / maxDim;

    clone.scale.setScalar(scaleFactor);
    clone.position.set(
      -center.x * scaleFactor,
      -center.y * scaleFactor,
      -center.z * scaleFactor
    );

    const entries: Array<{ obj: THREE.Object3D; basePos: THREE.Vector3; dir: THREE.Vector3 }> = [];
    clone.children.forEach((child) => {
      const cBox = new THREE.Box3().setFromObject(child);
      const cCenter = cBox.getCenter(new THREE.Vector3());
      const dir = cCenter.length() > 0.05 ? cCenter.clone().normalize() : new THREE.Vector3(0, 1, 0);
      entries.push({ obj: child, basePos: child.position.clone(), dir });
    });

    return { clonedScene: clone, explodeEntries: entries };
  }, [gltf.scene, cfg.targetSize]);

  const { actions } = useAnimations(gltf.animations, clonedScene);

  useEffect(() => {
    Object.values(actions).forEach((action) => {
      if (action) {
        action.reset().fadeIn(0.2).play();
        action.timeScale = Math.max(0.15, speedMult);
      }
    });
    return () => {
      Object.values(actions).forEach((action) => action?.stop());
    };
  }, [actions, specimenKey]);

  useEffect(() => {
    Object.values(actions).forEach((action) => {
      if (action) action.timeScale = Math.max(0.1, speedMult);
    });
  }, [actions, speedMult]);

  // Snap camera on specimen change so dolly flight begins cleanly
  useEffect(() => {
    userInteractingRef.current = false;
    camera.position.set(...cfg.startPos);
    camera.lookAt(...cfg.lookAt);
    if (controlsRef.current) {
      controlsRef.current.target.set(...cfg.lookAt);
      controlsRef.current.update();
    }
  }, [specimenKey, camera, cfg.startPos, cfg.lookAt]);

  const flowSeeds = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        phase: i / 28,
        angle: (i / 28) * Math.PI * 2 * 2,
        r: 0.75 + ((i * 17) % 10) * 0.14,
        scale: 0.036 + ((i * 7) % 3) * 0.012,
      })),
    []
  );

  useFrame((state, delta) => {
    const elapsed = state.clock.getElapsedTime();

    // Smooth 3D explode / collapse interpolation
    const targetAmt = exploded ? 0.65 : 0;
    for (const entry of explodeEntries) {
      const targetPos = entry.basePos.clone().addScaledVector(entry.dir, targetAmt);
      entry.obj.position.lerp(targetPos, Math.min(1, delta * 5.5));
    }

    // Stomata aperture scaling feedback when driven by Blackman water/light sliders
    if (specimenKey === "stomata-closeup" && groupRef.current) {
      const targetScale = 0.92 + Math.max(0.2, Math.min(1.2, aperture)) * 0.12;
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);
    }

    // Deterministic dolly-crane choreography (banned idle wobble)
    if (!userInteractingRef.current) {
      const progress = Math.max(0, Math.min(1, localT / Math.max(4, duration)));
      const goal = new THREE.Vector3(
        THREE.MathUtils.lerp(cfg.startPos[0], cfg.endPos[0], progress),
        THREE.MathUtils.lerp(cfg.startPos[1], cfg.endPos[1], progress),
        THREE.MathUtils.lerp(cfg.startPos[2], cfg.endPos[2], progress)
      );
      camera.position.lerp(goal, 0.06);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(new THREE.Vector3(...cfg.lookAt), 0.08);
        controlsRef.current.update();
      } else {
        camera.lookAt(...cfg.lookAt);
      }
    }

    // Smooth glossy 3D energy/gas spheres orbiting specimen
    if (flowRef.current) {
      const vSpeed = Math.max(0.15, speedMult) * (specimenKey === "stomata-closeup" ? Math.max(0.2, aperture) : 1);
      for (let i = 0; i < flowSeeds.length; i++) {
        const s = flowSeeds[i]!;
        const p = (s.phase + elapsed * 0.22 * vSpeed) % 1;
        const x = Math.cos(s.angle + p * 2.8) * s.r;
        const y = -1.2 + p * 2.8;
        const z = Math.sin(s.angle + p * 2.8) * s.r * 0.8;
        const sc = s.scale * Math.sin(p * Math.PI);
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        flowRef.current.setMatrixAt(i, dummy.matrix);
      }
      flowRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={["#141415"]} />
      <ambientLight intensity={0.62} />
      <directionalLight position={[5, 8, 6]} intensity={1.7} color="#FFFBEB" />
      <directionalLight position={[-5, 4, -4]} intensity={0.75} color="#A7F3D0" />
      <pointLight position={[0, 3.2, 2.8]} intensity={1.2} color="#FDE68A" />

      <Environment resolution={128}>
        <Lightformer intensity={2.4} position={[0, 6, 4]} scale={[8, 4, 1]} color="#FFFBEB" />
        <Lightformer intensity={1.4} position={[-6, 2, -2]} scale={[5, 5, 1]} color="#34D399" />
        <Lightformer intensity={1.2} position={[6, -1, 2]} scale={[4, 4, 1]} color="#F59E0B" />
      </Environment>

      <group ref={groupRef}>
        <primitive object={clonedScene} />
      </group>

      <instancedMesh ref={flowRef} args={[undefined, undefined, flowSeeds.length]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial
          color={cfg.particleColor}
          emissive={cfg.particleEmissive}
          emissiveIntensity={1.65}
          toneMapped={false}
        />
      </instancedMesh>

      <ContactShadows position={[0, -2.15, 0]} opacity={0.42} scale={9} blur={2.4} far={5} color="#020503" />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        minDistance={2.2}
        maxDistance={9.5}
        onStart={() => {
          userInteractingRef.current = true;
        }}
      />

      <EffectComposer multisampling={0}>
        <Bloom intensity={0.52} luminanceThreshold={0.78} luminanceSmoothing={0.25} mipmapBlur />
        <Vignette offset={0.32} darkness={0.42} />
      </EffectComposer>
    </>
  );
}

export function SpecimenDiveWebGLStage({
  specimenKey,
  exploded = false,
  speedMult = 1.0,
  localT = 0,
  duration = 22,
  aperture = 1.0,
  className = "h-full w-full",
}: {
  specimenKey: OverviewSpecimenKey;
  exploded?: boolean;
  speedMult?: number;
  localT?: number;
  duration?: number;
  aperture?: number;
  className?: string;
}) {
  return (
    <StageErrorBoundary
      fallback={
        <div className="flex h-full w-full items-center justify-center bg-[#0B120E] text-xs font-mono text-[#C5E000]">
          3D Botanical Specimen Ready
        </div>
      }
    >
      <div className={className} data-testid={`webgl-specimen-${specimenKey}`}>
        <Canvas dpr={[1, 2]} camera={{ position: [0.6, 1.9, 6.8], fov: 40 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
          <AdaptiveDpr pixelated />
          <Suspense fallback={null}>
            <SpecimenMeshRunner
              specimenKey={specimenKey}
              exploded={exploded}
              speedMult={speedMult}
              localT={localT}
              duration={duration}
              aperture={aperture}
            />
          </Suspense>
        </Canvas>
      </div>
    </StageErrorBoundary>
  );
}

// Preload all 5 photosynthesis GLBs for instant zero-hitch HyperFrames seams
Object.values(SPECIMEN_CONFIG).forEach((c) => {
  try {
    useGLTF.preload(c.url);
  } catch {
    // ignore SSR preload
  }
});
