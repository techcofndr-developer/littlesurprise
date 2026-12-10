"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getYarnMaterial, getYarnTextureBundle } from "@/crochet/yarnMaterial";
import { PALETTE, SCENE_ANCHORS, rangeProgress, smoothstep } from "@/lib/experienceConfig";
import { MasterStitchRuntime } from "@/lib/masterTimeline";

interface WorkingYarnAndHookProps {
  runtimeRef: React.MutableRefObject<MasterStitchRuntime>;
  isMobile: boolean;
}

const STRAND_SEGMENTS = 36;
const RADIAL_SEGMENTS = 6;

function createDynamicStrandGeometry(): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const vertCount = (STRAND_SEGMENTS + 1) * (RADIAL_SEGMENTS + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let i = 0; i <= STRAND_SEGMENTS; i++) {
    for (let j = 0; j <= RADIAL_SEGMENTS; j++) {
      const idx = i * (RADIAL_SEGMENTS + 1) + j;
      uvs[idx * 2] = (i / STRAND_SEGMENTS) * 14;
      uvs[idx * 2 + 1] = j / RADIAL_SEGMENTS;
    }
  }

  for (let i = 0; i < STRAND_SEGMENTS; i++) {
    for (let j = 0; j < RADIAL_SEGMENTS; j++) {
      const a = i * (RADIAL_SEGMENTS + 1) + j;
      const b = (i + 1) * (RADIAL_SEGMENTS + 1) + j;
      const c = (i + 1) * (RADIAL_SEGMENTS + 1) + (j + 1);
      const d = i * (RADIAL_SEGMENTS + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geom.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
const _n = new THREE.Vector3();
const _b = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function updateDynamicStrandGeometry(
  geom: THREE.BufferGeometry,
  curve: THREE.CatmullRomCurve3,
  radius: number
): void {
  const posAttr = geom.getAttribute("position") as THREE.BufferAttribute;
  const normAttr = geom.getAttribute("normal") as THREE.BufferAttribute;

  for (let i = 0; i <= STRAND_SEGMENTS; i++) {
    const u = i / STRAND_SEGMENTS;
    curve.getPointAt(u, _p);
    curve.getTangentAt(u, _t).normalize();

    _n.crossVectors(_up, _t);
    if (_n.lengthSq() < 0.0001) _n.set(1, 0, 0);
    _n.normalize();
    _b.crossVectors(_t, _n).normalize();

    for (let j = 0; j <= RADIAL_SEGMENTS; j++) {
      const theta = (j / RADIAL_SEGMENTS) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      const nx = _n.x * cos + _b.x * sin;
      const ny = _n.y * cos + _b.y * sin;
      const nz = _n.z * cos + _b.z * sin;

      const idx = i * (RADIAL_SEGMENTS + 1) + j;
      posAttr.setXYZ(idx, _p.x + nx * radius, _p.y + ny * radius, _p.z + nz * radius);
      normAttr.setXYZ(idx, nx, ny, nz);
    }
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
  geom.computeBoundingSphere();
}

export const WorkingYarnAndHook: React.FC<WorkingYarnAndHookProps> = ({
  runtimeRef,
  isMobile,
}) => {
  const yarnBallGroupRef = useRef<THREE.Group>(null);
  const hookGroupRef = useRef<THREE.Group>(null);
  const catPawRef = useRef<THREE.Mesh>(null);
  const catGroupRef = useRef<THREE.Group>(null);
  const strandMeshRef = useRef<THREE.Mesh>(null);

  const bundle = useMemo(() => getYarnTextureBundle(), []);
  const dustyRoseMat = useMemo(
    () => getYarnMaterial(PALETTE.dustyRose, { repeatU: 6, fuzzIntensity: 0.34 }),
    []
  );
  const creamMat = useMemo(
    () => getYarnMaterial(PALETTE.vanillaCream, { repeatU: 4, fuzzIntensity: 0.3 }),
    []
  );
  const milkMat = useMemo(
    () => getYarnMaterial(PALETTE.strawberryMilk, { repeatU: 4, fuzzIntensity: 0.3 }),
    []
  );

  // Build wound yarn-ball strands (layered crisscrossed yarn tubes for tactile realism)
  const yarnBallStrands = useMemo(() => {
    const wraps = isMobile ? 16 : 26;
    const geometries: THREE.TubeGeometry[] = [];
    for (let w = 0; w < wraps; w++) {
      const pts: THREE.Vector3[] = [];
      const tiltX = ((w * 0.618) % 1) * Math.PI;
      const tiltZ = ((w * 0.382) % 1) * Math.PI;
      const r = 0.215 + (w / wraps) * 0.032;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, w * 0.5, tiltZ));
      const steps = 20;
      for (let s = 0; s <= steps; s++) {
        const a = (s / steps) * Math.PI * 2;
        const v = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.94, 0).applyQuaternion(q);
        pts.push(v);
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      geometries.push(new THREE.TubeGeometry(curve, 24, 0.017, 5, true));
    }
    return geometries;
  }, [isMobile]);

  // Carved wooden crochet hook lathe profile + curved hook beak
  const hookShaftGeo = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.001, -0.36),
      new THREE.Vector2(0.014, -0.34),
      new THREE.Vector2(0.019, -0.22),
      new THREE.Vector2(0.022, -0.10), // ergonomic thumb rest swell
      new THREE.Vector2(0.013, 0.02),
      new THREE.Vector2(0.011, 0.14),
      new THREE.Vector2(0.0085, 0.23), // neck throat
      new THREE.Vector2(0.001, 0.255),
    ];
    return new THREE.LatheGeometry(profile, 14);
  }, []);

  const hookBeakGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.235, 0),
      new THREE.Vector3(0.014, 0.268, 0),
      new THREE.Vector3(0.024, 0.282, 0),
      new THREE.Vector3(0.012, 0.258, 0),
    ]);
    return new THREE.TubeGeometry(curve, 12, 0.0065, 6, false);
  }, []);

  const strandGeo = useMemo(() => createDynamicStrandGeometry(), []);
  const strandCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]),
    []
  );

  const woodMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: bundle.woodMap,
        roughness: 0.48,
        metalness: 0.02,
      }),
    [bundle.woodMap]
  );

  // Reusable vectors for frame updates
  const _ballExit = useMemo(() => new THREE.Vector3(), []);
  const _hookCatch = useMemo(() => new THREE.Vector3(), []);
  const _mid1 = useMemo(() => new THREE.Vector3(), []);
  const _mid2 = useMemo(() => new THREE.Vector3(), []);
  const _targetPos = useMemo(() => new THREE.Vector3(), []);
  const _hookEuler = useMemo(() => new THREE.Euler(), []);

  useFrame(({ clock }) => {
    const rt = runtimeRef.current;
    const p = rt.progress;
    const t = clock.getElapsedTime();

    // 1. Yarn Ball Rotation & Gradual Shrinking as more objects are crocheted
    const shrinkScale = THREE.MathUtils.lerp(1.0, 0.42, smoothstep(0.02, 0.9, p));
    if (yarnBallGroupRef.current) {
      const [bx, , bz] = SCENE_ANCHORS.opening;
      yarnBallGroupRef.current.position.set(bx, 0.23 * shrinkScale, bz);
      yarnBallGroupRef.current.scale.setScalar(shrinkScale);
      // Spin ball directly proportional to scroll progress (reverses cleanly on scroll-up!)
      yarnBallGroupRef.current.rotation.set(p * 18.0, p * 34.0, p * 9.0);
      rt.yarnSupplyPos.set(bx + 0.16 * shrinkScale, 0.11 * shrinkScale, bz + 0.18 * shrinkScale);
    }

    // 2. Hidden Crochet Cat playfully batting near the yarn ball
    if (catGroupRef.current && catPawRef.current) {
      const catAppear = rangeProgress(p, 0.015, 0.06);
      catGroupRef.current.scale.setScalar(0.35 + 0.65 * catAppear);
      catGroupRef.current.visible = catAppear > 0.02;
      const bat = Math.sin(t * 2.2 + p * 25) * 0.22;
      catPawRef.current.rotation.x = -0.35 + bat;
    }

    // 3. Wooden Crochet Hook synchronized to 4-phase stitch cycle
    if (hookGroupRef.current) {
      const stitchCycles = p * 170;
      const phase = stitchCycles - Math.floor(stitchCycles);

      if (rt.hookMode === "idle") {
        // Resting gracefully beside starter strand in opening shot
        _targetPos.set(-5.05, 0.038, -2.78);
        _hookEuler.set(Math.PI * 0.48, 0.42, -Math.PI * 0.36);
        hookGroupRef.current.position.lerp(_targetPos, 0.18);
        hookGroupRef.current.quaternion.slerp(
          new THREE.Quaternion().setFromEuler(_hookEuler),
          0.18
        );
      } else if (rt.hookMode === "boyfriend") {
        // Hook is driven directly by boyfriend amigurumi hand pose in Act 5
        hookGroupRef.current.position.lerp(rt.hookWorldPos, 0.35);
        hookGroupRef.current.quaternion.slerp(rt.hookWorldQuat, 0.35);
      } else if (rt.hookMode === "resting") {
        // After final missing stitch at heart tip, hook gently sets down onto the linen
        const restT = rangeProgress(p, 0.892, 0.915);
        _targetPos.set(
          THREE.MathUtils.lerp(rt.activeStitchPos.x, 0.48, restT),
          THREE.MathUtils.lerp(0.16, 0.028, restT),
          THREE.MathUtils.lerp(rt.activeStitchPos.z, 7.65, restT)
        );
        _hookEuler.set(Math.PI * 0.49, -0.5, Math.PI * 0.42);
        hookGroupRef.current.position.lerp(_targetPos, 0.15);
        hookGroupRef.current.quaternion.slerp(
          new THREE.Quaternion().setFromEuler(_hookEuler),
          0.15
        );
      } else {
        // Active 4-phase physical crochet stitch cycle:
        // 0.00-0.25 dip/insert | 0.25-0.50 yarn over twist | 0.50-0.80 pull loop up | 0.80-1.00 glide
        const dipY =
          phase < 0.25
            ? -0.045 * Math.sin((phase / 0.25) * Math.PI * 0.5)
            : phase < 0.5
            ? -0.045
            : phase < 0.8
            ? THREE.MathUtils.lerp(-0.045, 0.065, (phase - 0.5) / 0.3)
            : THREE.MathUtils.lerp(0.065, 0.0, (phase - 0.8) / 0.2);

        const twistAngle =
          phase >= 0.25 && phase <= 0.75
            ? Math.sin(((phase - 0.25) / 0.5) * Math.PI) * 0.85
            : 0;

        const pullBack =
          phase >= 0.45 && phase <= 0.85
            ? Math.sin(((phase - 0.45) / 0.4) * Math.PI) * 0.055
            : 0;

        // Position hook shaft so its tip (at local +0.27 Y) lands precisely on activeStitchPos
        _hookEuler.set(-0.68 + twistAngle * 0.25, twistAngle * 0.45, -0.45 + twistAngle * 0.35);
        const q = new THREE.Quaternion().setFromEuler(_hookEuler);
        const tipOffset = new THREE.Vector3(0, 0.265, 0).applyQuaternion(q);

        _targetPos
          .copy(rt.activeStitchPos)
          .addScaledVector(rt.activeStitchTangent, -pullBack)
          .add(new THREE.Vector3(0, dipY, 0))
          .sub(tipOffset);

        hookGroupRef.current.position.lerp(_targetPos, 0.35);
        hookGroupRef.current.quaternion.slerp(q, 0.35);
      }

      // Compute exact throat/catch point on the hook in world space for the loose yarn
      _hookCatch.set(0.012, 0.255, 0).applyQuaternion(hookGroupRef.current.quaternion).add(
        hookGroupRef.current.position
      );
    }

    // 4. Update Continuous Loose Yarn Strand connecting supply -> hook catch -> active stitch
    if (strandMeshRef.current) {
      const showLooseStrand = p < 0.905;
      strandMeshRef.current.visible = showLooseStrand;
      if (showLooseStrand) {
        // Keep the working loose span grounded cleanly between supply/recent anchor and active stitch
        _ballExit.copy(rt.yarnSupplyPos);
        const dist = _ballExit.distanceTo(rt.activeStitchPos);
        // If working far away across the tapestry, drape gracefully from a nearer trailing anchor
        if (dist > 3.2) {
          _ballExit.lerpVectors(rt.activeStitchPos, rt.yarnSupplyPos, Math.min(1, 2.8 / dist));
          _ballExit.y = 0.025;
        }

        _mid1.lerpVectors(_ballExit, _hookCatch, 0.42);
        _mid1.y = Math.max(0.018, _mid1.y - 0.06 + Math.sin(t * 1.4) * 0.008);

        _mid2.lerpVectors(_hookCatch, rt.activeStitchPos, 0.55);
        _mid2.y = Math.max(0.015, _mid2.y + 0.012);

        strandCurve.points[0].copy(_ballExit);
        strandCurve.points[1].copy(_mid1);
        strandCurve.points[2].copy(_hookCatch);
        strandCurve.points[3].copy(_mid2);
        strandCurve.points[4].copy(rt.activeStitchPos);

        updateDynamicStrandGeometry(strandGeo, strandCurve, 0.01);
        const mat = strandMeshRef.current.material as THREE.MeshPhysicalMaterial;
        mat.color.set(rt.activeYarnColor);
      }
    }
  });

  return (
    <group>
      {/* Realistic wound dusty-pink yarn ball */}
      <group
        ref={yarnBallGroupRef}
        position={[SCENE_ANCHORS.opening[0], 0.23, SCENE_ANCHORS.opening[2]]}
      >
        <mesh castShadow receiveShadow material={dustyRoseMat}>
          <sphereGeometry args={[0.205, 20, 16]} />
        </mesh>
        {yarnBallStrands.map((geo, idx) => (
          <mesh
            key={idx}
            geometry={geo}
            material={dustyRoseMat}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Hidden Detail: Miniature Crochet Cat playfully tucked near the yarn ball */}
      <group
        ref={catGroupRef}
        position={[SCENE_ANCHORS.opening[0] - 0.46, 0.0, SCENE_ANCHORS.opening[2] - 0.34]}
        rotation={[0, 0.65, 0]}
      >
        {/* Curled amigurumi cat body */}
        <mesh position={[0, 0.075, 0]} castShadow material={creamMat}>
          <sphereGeometry args={[0.09, 14, 12]} />
        </mesh>
        {/* Cat head */}
        <mesh position={[0.055, 0.155, 0.04]} castShadow material={creamMat}>
          <sphereGeometry args={[0.068, 14, 12]} />
        </mesh>
        {/* Ears */}
        <mesh position={[0.03, 0.22, 0.01]} rotation={[0.1, 0, 0.3]} material={milkMat}>
          <coneGeometry args={[0.022, 0.042, 8]} />
        </mesh>
        <mesh position={[0.085, 0.22, 0.055]} rotation={[-0.1, 0, -0.3]} material={milkMat}>
          <coneGeometry args={[0.022, 0.042, 8]} />
        </mesh>
        {/* Embroidered sleepy eyes & nose */}
        <mesh position={[0.112, 0.165, 0.022]}>
          <sphereGeometry args={[0.006, 6, 6]} />
          <meshBasicMaterial color={PALETTE.inkBerry} />
        </mesh>
        <mesh position={[0.112, 0.165, 0.062]}>
          <sphereGeometry args={[0.006, 6, 6]} />
          <meshBasicMaterial color={PALETTE.inkBerry} />
        </mesh>
        <mesh position={[0.121, 0.148, 0.042]}>
          <sphereGeometry args={[0.007, 6, 6]} />
          <meshBasicMaterial color={PALETTE.dustyRose} />
        </mesh>
        {/* Playful batting paw */}
        <mesh
          ref={catPawRef}
          position={[0.095, 0.085, 0.085]}
          castShadow
          material={creamMat}
        >
          <capsuleGeometry args={[0.018, 0.04, 4, 8]} />
        </mesh>
        {/* Curled tail */}
        <mesh position={[-0.07, 0.035, 0.04]} rotation={[Math.PI / 2, 0, 0.8]} material={creamMat}>
          <torusGeometry args={[0.055, 0.016, 6, 14, Math.PI * 1.2]} />
        </mesh>
      </group>

      {/* Hand-carved Wooden Crochet Hook */}
      <group ref={hookGroupRef} position={[-5.05, 0.038, -2.78]}>
        <mesh geometry={hookShaftGeo} material={woodMat} castShadow />
        <mesh geometry={hookBeakGeo} material={woodMat} castShadow />
      </group>

      {/* Continuous dynamic working yarn strand */}
      <mesh ref={strandMeshRef} geometry={strandGeo} castShadow>
        <meshPhysicalMaterial
          color={PALETTE.dustyRose}
          roughness={0.93}
          sheen={0.95}
          sheenRoughness={0.78}
          normalMap={bundle.normalMap}
          normalScale={new THREE.Vector2(0.8, 0.8)}
        />
      </mesh>
    </group>
  );
};
