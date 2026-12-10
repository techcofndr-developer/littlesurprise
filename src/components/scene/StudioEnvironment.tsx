"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getYarnTextureBundle } from "@/crochet/yarnMaterial";
import { PALETTE, rangeProgress } from "@/lib/experienceConfig";
import { MasterStitchRuntime } from "@/lib/masterTimeline";

interface StudioEnvironmentProps {
  runtimeRef: React.MutableRefObject<MasterStitchRuntime>;
  reducedMotion: boolean;
  isMobile: boolean;
}

export const StudioEnvironment: React.FC<StudioEnvironmentProps> = ({
  runtimeRef,
  reducedMotion,
  isMobile,
}) => {
  const bundle = useMemo(() => getYarnTextureBundle(), []);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const comfortGlowRef = useRef<THREE.PointLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const fibresRef = useRef<THREE.InstancedMesh>(null);

  const fibreCount = isMobile ? 45 : 95;

  const fibreGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.015, -0.008, 0),
      new THREE.Vector3(-0.004, 0.005, 0.004),
      new THREE.Vector3(0.008, -0.002, -0.003),
      new THREE.Vector3(0.018, 0.009, 0.002),
    ]);
    return new THREE.TubeGeometry(curve, 6, 0.0012, 3, false);
  }, []);

  const fibreSeeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < fibreCount; i++) {
      arr.push({
        ox: (Math.sin(i * 12.7) * 0.5 + (Math.random() - 0.5) * 0.5) * 2.2,
        oy: 0.08 + ((i * 0.173) % 1) * 0.75,
        oz: (Math.cos(i * 19.3) * 0.5 + (Math.random() - 0.5) * 0.5) * 2.2,
        rx: (i * 1.7) % Math.PI,
        ry: (i * 2.3) % Math.PI,
        speed: 0.25 + ((i * 0.31) % 0.45),
        scale: 0.65 + ((i * 0.47) % 0.8),
      });
    }
    return arr;
  }, [fibreCount]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const coolDayColor = useMemo(() => new THREE.Color("#FFF6EA"), []);
  const warmComfortColor = useMemo(() => new THREE.Color("#FFCC99"), []);
  const bgDayColor = useMemo(() => new THREE.Color(PALETTE.vanillaCream), []);
  const bgWarmColor = useMemo(() => new THREE.Color("#F7E6D8"), []);

  useFrame(({ clock, scene }, delta) => {
    const p = runtimeRef.current.progress;
    const t = clock.getElapsedTime();

    // Warm up lighting subtly during Act 5 (blanket comfort) and Act 6/7
    const comfortWarmth = rangeProgress(p, 0.68, 0.77) * (1 - rangeProgress(p, 0.84, 0.90) * 0.35);

    if (keyLightRef.current) {
      keyLightRef.current.color.lerpColors(coolDayColor, warmComfortColor, comfortWarmth);
      keyLightRef.current.intensity = THREE.MathUtils.lerp(1.55, 1.35, comfortWarmth);
    }
    if (comfortGlowRef.current) {
      comfortGlowRef.current.intensity = THREE.MathUtils.lerp(0.0, 2.2, comfortWarmth);
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(0.88, 0.98, comfortWarmth);
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.lerpColors(bgDayColor, bgWarmColor, comfortWarmth);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerpColors(bgDayColor, bgWarmColor, comfortWarmth);
      // Push fog far back when zooming out for the giant heart reveal
      const zoomOut = rangeProgress(p, 0.76, 0.89);
      scene.fog.near = THREE.MathUtils.lerp(4.5, 22, zoomOut);
      scene.fog.far = THREE.MathUtils.lerp(11.5, 42, zoomOut);
    }

    // Float subtle stray wool fibres gently around current camera look / active region
    if (fibresRef.current) {
      const anchor = runtimeRef.current.activeStitchPos;
      const motionScale = reducedMotion ? 0.15 : 1.0;
      for (let i = 0; i < fibreCount; i++) {
        const s = fibreSeeds[i];
        const drift = t * s.speed * motionScale;
        dummy.position.set(
          anchor.x + s.ox + Math.sin(drift + i) * 0.08,
          s.oy + Math.cos(drift * 0.8 + i) * 0.04,
          anchor.z + s.oz + Math.cos(drift * 0.6 + i) * 0.08
        );
        dummy.rotation.set(s.rx + drift * 0.3, s.ry + drift * 0.25, drift * 0.15);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        fibresRef.current.setMatrixAt(i, dummy.matrix);
      }
      fibresRef.current.instanceMatrix.needsUpdate = true;
    }

    void delta;
  });

  return (
    <>
      <color attach="background" args={[PALETTE.vanillaCream]} />
      <fog attach="fog" args={[PALETTE.vanillaCream, 4.5, 12.0]} />

      <ambientLight ref={ambientRef} intensity={0.9} color="#FFF6EC" />
      <hemisphereLight args={["#FFF8F0", "#E8D3C5", 0.55]} />

      {/* Natural soft window light casting gentle diagonal warmth */}
      <directionalLight
        ref={keyLightRef}
        position={[7, 11, 6]}
        intensity={1.55}
        color="#FFF6EA"
        castShadow
        shadow-mapSize={[isMobile ? 1024 : 2048, isMobile ? 1024 : 2048]}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Soft lavender/rose fill light from opposite side for delicate textile depth */}
      <directionalLight position={[-8, 6, -5]} intensity={0.42} color="#F5DCE4" />

      {/* Warm hearth glow centered near the blanket comfort sequence */}
      <pointLight
        ref={comfortGlowRef}
        position={[3.6, 1.3, 2.5]}
        intensity={0}
        distance={6.5}
        decay={2}
        color="#FFB878"
      />

      {/* Woven ivory linen craft table surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial
          map={bundle.linenColorMap}
          normalMap={bundle.linenNormalMap}
          normalScale={new THREE.Vector2(0.35, 0.35)}
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* Subtle sunlit window strip glow on the linen in opening studio */}
      <mesh rotation={[-Math.PI / 2, 0, 0.32]} position={[-5.1, -0.002, -3.0]}>
        <planeGeometry args={[2.8, 5.2]} />
        <meshBasicMaterial
          color="#FFFBF2"
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </mesh>

      {/* Floating stray wool micro-fibres catching sunlight */}
      <instancedMesh
        ref={fibresRef}
        args={[fibreGeometry, undefined, fibreCount]}
        frustumCulled={false}
      >
        <meshBasicMaterial
          color="#FFF9F2"
          transparent
          opacity={0.48}
          depthWrite={false}
        />
      </instancedMesh>
    </>
  );
};
