"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import {
  applyTubeProgress,
  createChainStitchCurve,
  createCrochetPetalCurve,
  createMagicRingCurve,
} from "@/crochet/stitchMath";
import { getYarnMaterial } from "@/crochet/yarnMaterial";
import {
  PALETTE,
  SCENE_ANCHORS,
  rangeProgress,
  smoothstep,
} from "@/lib/experienceConfig";
import { MasterStitchRuntime } from "@/lib/masterTimeline";

interface Act1And2BouquetProps {
  runtimeRef: React.MutableRefObject<MasterStitchRuntime>;
  girlfriendInitial: string;
}

export const Act1And2Bouquet: React.FC<Act1And2BouquetProps> = ({
  runtimeRef,
  girlfriendInitial,
}) => {
  const heroFlowerGroupRef = useRef<THREE.Group>(null);
  const butterflyGroupRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const initialRef = useRef<THREE.Group>(null);

  const dustyRoseMat = useMemo(
    () => getYarnMaterial(PALETTE.dustyRose, { repeatU: 5 }),
    []
  );
  const milkMat = useMemo(
    () => getYarnMaterial(PALETTE.strawberryMilk, { repeatU: 5 }),
    []
  );
  const creamMat = useMemo(
    () => getYarnMaterial(PALETTE.vanillaCream, { repeatU: 4 }),
    []
  );
  const berryMat = useMemo(
    () => getYarnMaterial(PALETTE.warmBerry, { repeatU: 5 }),
    []
  );
  const sageMat = useMemo(
    () => getYarnMaterial(PALETTE.sageGreen, { repeatU: 5 }),
    []
  );
  const goldMat = useMemo(
    () => getYarnMaterial(PALETTE.sunflowerGold, { repeatU: 4 }),
    []
  );
  const lavenderMat = useMemo(
    () => getYarnMaterial(PALETTE.softLavender, { repeatU: 4 }),
    []
  );

  // 1. Starter chain strand from yarn ball area to flower center
  const starterCurve = useMemo(() => {
    const [ox, , oz] = SCENE_ANCHORS.opening;
    const [bx, , bz] = SCENE_ANCHORS.bouquet;
    return createChainStitchCurve(
      [
        new THREE.Vector3(ox + 0.14, 0.02, oz + 0.16),
        new THREE.Vector3(ox + 0.34, 0.022, oz + 0.32),
        new THREE.Vector3((ox + bx) * 0.5 + 0.05, 0.02, (oz + bz) * 0.5 - 0.06),
        new THREE.Vector3(bx - 0.18, 0.02, bz - 0.12),
        new THREE.Vector3(bx, 0.02, bz),
      ],
      0.026,
      0.018,
      11
    );
  }, []);
  const starterGeo = useMemo(
    () => new THREE.TubeGeometry(starterCurve, 90, 0.011, 5, false),
    [starterCurve]
  );

  // 2. Hero Flower magic ring center
  const magicRingCurve = useMemo(
    () => createMagicRingCurve(new THREE.Vector3(0, 0, 0), 2, 0.048, 8, 0.004, 3),
    []
  );
  const magicRingGeo = useMemo(
    () => new THREE.TubeGeometry(magicRingCurve, 96, 0.011, 5, false),
    [magicRingCurve]
  );

  // 3. Hero Flower 8 petals - prebuild flat (fold=0) and folded (fold=1) positions for smooth morphing
  const heroPetalData = useMemo(() => {
    const count = 8;
    return Array.from({ length: count }).map((_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const flatCurve = createCrochetPetalCurve(angle, 0.065, 0.24, 0.11, 0.08, 0.12, i * 17);
      const foldedCurve = createCrochetPetalCurve(angle, 0.062, 0.23, 0.11, 1.0, 0.16, i * 17);
      const geo = new THREE.TubeGeometry(flatCurve, 56, 0.01, 5, false);
      const foldedGeo = new THREE.TubeGeometry(foldedCurve, 56, 0.01, 5, false);

      const flatPos = geo.getAttribute("position").array.slice() as Float32Array;
      const foldedPos = foldedGeo.getAttribute("position").array.slice() as Float32Array;
      foldedGeo.dispose();

      return { geo, flatPos, foldedPos, curve: flatCurve, foldedCurve, angle };
    });
  }, []);

  // 4. Hero Flower Sage Stem + 2 Leaves
  const heroStemCurve = useMemo(
    () =>
      createChainStitchCurve(
        [
          new THREE.Vector3(0, 0.02, 0),
          new THREE.Vector3(0.02, 0.14, 0.01),
          new THREE.Vector3(-0.01, 0.28, -0.01),
          new THREE.Vector3(0, 0.44, 0),
        ],
        0.022,
        0.016,
        29
      ),
    []
  );
  const heroStemGeo = useMemo(
    () => new THREE.TubeGeometry(heroStemCurve, 64, 0.013, 5, false),
    [heroStemCurve]
  );

  const heroLeafGeos = useMemo(() => {
    const l1 = new THREE.TubeGeometry(
      createCrochetPetalCurve(0.4, 0.01, 0.19, 0.085, 0.35, 0.06, 41),
      44,
      0.01,
      5,
      false
    );
    const l2 = new THREE.TubeGeometry(
      createCrochetPetalCurve(Math.PI + 0.5, 0.01, 0.17, 0.08, 0.35, 0.06, 53),
      44,
      0.01,
      5,
      false
    );
    return [l1, l2];
  }, []);

  // 5. Bouquet Tulip (Strawberry Milk), Daisy (Cream + Gold), Rose (Berry), and Ribbon Wrap
  const tulipStemCurve = useMemo(
    () =>
      createChainStitchCurve(
        [
          new THREE.Vector3(0, 0.02, 0),
          new THREE.Vector3(-0.09, 0.2, 0.05),
          new THREE.Vector3(-0.18, 0.42, 0.09),
        ],
        0.02,
        0.015,
        71
      ),
    []
  );
  const tulipStemGeo = useMemo(
    () => new THREE.TubeGeometry(tulipStemCurve, 50, 0.012, 5, false),
    [tulipStemCurve]
  );
  const tulipPetals = useMemo(() => {
    return Array.from({ length: 5 }).map((_, i) => {
      const c = createCrochetPetalCurve((i / 5) * Math.PI * 2, 0.02, 0.16, 0.11, 1.25, 0.14, 80 + i);
      return { geo: new THREE.TubeGeometry(c, 42, 0.01, 5, false), curve: c };
    });
  }, []);

  const daisyStemCurve = useMemo(
    () =>
      createChainStitchCurve(
        [
          new THREE.Vector3(0, 0.02, 0),
          new THREE.Vector3(0.08, 0.22, 0.04),
          new THREE.Vector3(0.19, 0.44, 0.07),
        ],
        0.02,
        0.015,
        91
      ),
    []
  );
  const daisyStemGeo = useMemo(
    () => new THREE.TubeGeometry(daisyStemCurve, 50, 0.012, 5, false),
    [daisyStemCurve]
  );
  const daisyCenterGeo = useMemo(() => {
    const c = createMagicRingCurve(new THREE.Vector3(0, 0, 0), 2, 0.024, 6, 0.004, 99);
    return new THREE.TubeGeometry(c, 48, 0.011, 5, false);
  }, []);
  const daisyPetals = useMemo(() => {
    return Array.from({ length: 10 }).map((_, i) => {
      const c = createCrochetPetalCurve((i / 10) * Math.PI * 2, 0.045, 0.125, 0.045, 0.28, 0.04, 110 + i);
      return new THREE.TubeGeometry(c, 32, 0.0085, 5, false);
    });
  }, []);

  const roseStemCurve = useMemo(
    () =>
      createChainStitchCurve(
        [
          new THREE.Vector3(0, 0.02, 0),
          new THREE.Vector3(0.01, 0.24, -0.08),
          new THREE.Vector3(-0.02, 0.5, -0.14),
        ],
        0.02,
        0.015,
        131
      ),
    []
  );
  const roseStemGeo = useMemo(
    () => new THREE.TubeGeometry(roseStemCurve, 50, 0.012, 5, false),
    [roseStemCurve]
  );
  const roseSpiralGeo = useMemo(() => {
    const c = createMagicRingCurve(new THREE.Vector3(0, 0, 0), 4, 0.036, 7, 0.026, 151);
    return new THREE.TubeGeometry(c, 130, 0.012, 5, false);
  }, []);

  const ribbonWrapGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 4;
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * 0.085,
          0.14 + (i / 28) * 0.06,
          Math.sin(a) * 0.085
        )
      );
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.011, 5, false);
  }, []);

  // 6. Hidden Detail: Miniature Crochet Butterfly emerging from unfinished flower
  const butterflyWingGeo = useMemo(() => {
    const c = createCrochetPetalCurve(0.25, 0.005, 0.085, 0.065, 0.2, 0.02, 200);
    return new THREE.TubeGeometry(c, 28, 0.007, 4, false);
  }, []);

  const _tmpPt = useMemo(() => new THREE.Vector3(), []);
  const _tmpTan = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const rt = runtimeRef.current;
    const p = rt.progress;
    const t = clock.getElapsedTime();
    const [bx, , bz] = SCENE_ANCHORS.bouquet;

    // Starter chain strand: visible tiny loose segment even at p=0 (0.16..1.0)
    const starterProg = 0.16 + 0.84 * rangeProgress(p, 0.005, 0.072);
    applyTubeProgress(starterGeo, starterProg);

    // Magic ring center
    const ringProg = rangeProgress(p, 0.072, 0.092);
    applyTubeProgress(magicRingGeo, ringProg);

    // 8 petals build sequentially from 0.090 -> 0.128, then fold up 0.125 -> 0.148
    const fold = smoothstep(0.125, 0.148, p);
    heroPetalData.forEach((pd, idx) => {
      const start = 0.088 + idx * 0.005;
      const end = start + 0.009;
      const prog = rangeProgress(p, start, end);
      applyTubeProgress(pd.geo, prog);

      // Morph vertex positions smoothly between flat and 3D folded petal
      const posAttr = pd.geo.getAttribute("position") as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let k = 0; k < arr.length; k++) {
        arr[k] = pd.flatPos[k] + (pd.foldedPos[k] - pd.flatPos[k]) * fold;
      }
      posAttr.needsUpdate = true;
    });

    // Stem & leaves lift the flower upward from 0.145 -> 0.175
    const stemProg = rangeProgress(p, 0.145, 0.172);
    applyTubeProgress(heroStemGeo, stemProg);
    applyTubeProgress(heroLeafGeos[0], rangeProgress(p, 0.155, 0.168));
    applyTubeProgress(heroLeafGeos[1], rangeProgress(p, 0.162, 0.175));

    if (heroFlowerGroupRef.current) {
      heroFlowerGroupRef.current.position.set(0, 0.02 + stemProg * 0.43, 0);
      // Flower gently turns towards viewer once folded!
      heroFlowerGroupRef.current.rotation.set(fold * 0.45, Math.sin(t * 0.7) * 0.05 * fold, 0);
    }

    // Butterfly hidden detail: hatches from petal loop at 0.105 and flutters softly
    if (butterflyGroupRef.current && leftWingRef.current && rightWingRef.current) {
      const bProg = rangeProgress(p, 0.102, 0.125);
      butterflyGroupRef.current.visible = bProg > 0.02;
      const lift = smoothstep(0.12, 0.19, p);
      butterflyGroupRef.current.position.set(
        bx + 0.28 + Math.sin(t * 1.1) * 0.08 * lift,
        0.04 + lift * 0.36 + Math.sin(t * 2.4) * 0.025,
        bz - 0.15 + Math.cos(t * 0.9) * 0.08 * lift
      );
      butterflyGroupRef.current.scale.setScalar(0.1 + 0.9 * bProg);
      const flap = 0.25 + Math.abs(Math.sin(t * 6.5)) * 0.75 * (0.3 + 0.7 * lift);
      leftWingRef.current.rotation.z = flap;
      rightWingRef.current.rotation.z = -flap;
    }

    // Bouquet flowers (Tulip, Daisy, Rose, Ribbon wrap): 0.175 -> 0.250
    applyTubeProgress(tulipStemGeo, rangeProgress(p, 0.175, 0.192));
    tulipPetals.forEach((tp, idx) => {
      applyTubeProgress(tp.geo, rangeProgress(p, 0.188 + idx * 0.0025, 0.203 + idx * 0.0025));
    });

    applyTubeProgress(daisyStemGeo, rangeProgress(p, 0.202, 0.216));
    applyTubeProgress(daisyCenterGeo, rangeProgress(p, 0.212, 0.22));
    daisyPetals.forEach((dg, idx) => {
      applyTubeProgress(dg, rangeProgress(p, 0.216 + idx * 0.0014, 0.228 + idx * 0.0014));
    });

    applyTubeProgress(roseStemGeo, rangeProgress(p, 0.225, 0.236));
    applyTubeProgress(roseSpiralGeo, rangeProgress(p, 0.232, 0.246));
    applyTubeProgress(ribbonWrapGeo, rangeProgress(p, 0.242, 0.25));

    // Hidden embroidered initial inside the rose/bouquet
    if (initialRef.current) {
      const initVis = rangeProgress(p, 0.238, 0.248);
      initialRef.current.visible = initVis > 0.05;
      initialRef.current.scale.setScalar(initVis);
    }

    // Drive active stitch anchor & yarn color for Acts 1 & 2 (0.00 -> 0.25)
    if (p < 0.012) {
      rt.hookMode = "idle";
      starterCurve.getPointAt(starterProg, _tmpPt);
      rt.activeStitchPos.copy(_tmpPt);
      rt.activeYarnColor = PALETTE.dustyRose;
    } else if (p < 0.072) {
      rt.hookMode = "crocheting";
      starterCurve.getPointAt(starterProg, _tmpPt);
      starterCurve.getTangentAt(starterProg, _tmpTan);
      rt.activeStitchPos.copy(_tmpPt);
      rt.activeStitchTangent.copy(_tmpTan);
      rt.activeYarnColor = PALETTE.dustyRose;
    } else if (p < 0.092) {
      rt.hookMode = "crocheting";
      magicRingCurve.getPointAt(ringProg, _tmpPt);
      rt.activeStitchPos.set(bx + _tmpPt.x, _tmpPt.y + 0.02, bz + _tmpPt.z);
      rt.activeYarnColor = PALETTE.dustyRose;
    } else if (p < 0.145) {
      rt.hookMode = "crocheting";
      const activeIdx = Math.min(
        heroPetalData.length - 1,
        Math.floor(rangeProgress(p, 0.088, 0.13) * heroPetalData.length)
      );
      const pd = heroPetalData[activeIdx];
      const localP = rangeProgress(p, 0.088 + activeIdx * 0.005, 0.097 + activeIdx * 0.005);
      pd.curve.getPointAt(localP, _tmpPt);
      rt.activeStitchPos.set(bx + _tmpPt.x, _tmpPt.y + 0.02 + fold * 0.08, bz + _tmpPt.z);
      rt.activeYarnColor = PALETTE.dustyRose;
    } else if (p < 0.175) {
      rt.hookMode = "crocheting";
      heroStemCurve.getPointAt(stemProg, _tmpPt);
      rt.activeStitchPos.set(bx + _tmpPt.x, _tmpPt.y, bz + _tmpPt.z);
      rt.activeYarnColor = PALETTE.sageGreen;
    } else if (p < 0.205) {
      rt.hookMode = "crocheting";
      const tp = rangeProgress(p, 0.175, 0.205);
      tulipStemCurve.getPointAt(Math.min(1, tp * 1.4), _tmpPt);
      rt.activeStitchPos.set(bx + _tmpPt.x, _tmpPt.y + (tp > 0.6 ? 0.08 : 0), bz + _tmpPt.z);
      rt.activeYarnColor = tp < 0.55 ? PALETTE.sageGreen : PALETTE.strawberryMilk;
    } else if (p < 0.230) {
      rt.hookMode = "crocheting";
      const dp = rangeProgress(p, 0.205, 0.230);
      daisyStemCurve.getPointAt(Math.min(1, dp * 1.4), _tmpPt);
      rt.activeStitchPos.set(bx + _tmpPt.x, _tmpPt.y + (dp > 0.5 ? 0.06 : 0), bz + _tmpPt.z);
      rt.activeYarnColor = dp < 0.45 ? PALETTE.sageGreen : PALETTE.vanillaCream;
    } else if (p < 0.250) {
      rt.hookMode = "crocheting";
      const rp = rangeProgress(p, 0.230, 0.250);
      roseStemCurve.getPointAt(Math.min(1, rp * 1.3), _tmpPt);
      rt.activeStitchPos.set(bx + _tmpPt.x, _tmpPt.y + (rp > 0.4 ? 0.05 : 0), bz + _tmpPt.z);
      rt.activeYarnColor = rp < 0.35 ? PALETTE.sageGreen : rp > 0.85 ? PALETTE.sageGreen : PALETTE.warmBerry;
    }
  });

  return (
    <group>
      {/* Starter chain strand */}
      <mesh geometry={starterGeo} material={dustyRoseMat} castShadow receiveShadow />

      {/* Bouquet cluster anchored at SCENE_ANCHORS.bouquet */}
      <group position={SCENE_ANCHORS.bouquet}>
        {/* Hero Flower Head */}
        <group ref={heroFlowerGroupRef} position={[0, 0.02, 0]}>
          <mesh geometry={magicRingGeo} material={goldMat} castShadow />
          {heroPetalData.map((pd, idx) => (
            <mesh key={idx} geometry={pd.geo} material={dustyRoseMat} castShadow receiveShadow />
          ))}
        </group>

        {/* Hero Stem & Leaves */}
        <mesh geometry={heroStemGeo} material={sageMat} castShadow />
        <mesh
          geometry={heroLeafGeos[0]}
          material={sageMat}
          position={[0.01, 0.18, 0.01]}
          castShadow
        />
        <mesh
          geometry={heroLeafGeos[1]}
          material={sageMat}
          position={[-0.01, 0.26, -0.01]}
          castShadow
        />

        {/* Tulip */}
        <mesh geometry={tulipStemGeo} material={sageMat} castShadow />
        <group position={[-0.18, 0.42, 0.09]} rotation={[0.22, 0.3, 0.15]}>
          {tulipPetals.map((tp, idx) => (
            <mesh key={idx} geometry={tp.geo} material={milkMat} castShadow />
          ))}
        </group>

        {/* Daisy */}
        <mesh geometry={daisyStemGeo} material={sageMat} castShadow />
        <group position={[0.19, 0.44, 0.07]} rotation={[0.35, -0.2, -0.18]}>
          <mesh geometry={daisyCenterGeo} material={goldMat} castShadow />
          {daisyPetals.map((dg, idx) => (
            <mesh key={idx} geometry={dg} material={creamMat} castShadow />
          ))}
        </group>

        {/* Rose */}
        <mesh geometry={roseStemGeo} material={sageMat} castShadow />
        <group position={[-0.02, 0.5, -0.14]} rotation={[0.3, 0, 0]}>
          <mesh geometry={roseSpiralGeo} material={berryMat} castShadow />
          {/* Hidden personalized initial nestled inside the rose */}
          <group ref={initialRef} position={[0, 0.07, 0.04]} rotation={[-0.25, 0, 0]}>
            <Text
              fontSize={0.045}
              color={PALETTE.vanillaCream}
              anchorX="center"
              anchorY="middle"
            >
              {girlfriendInitial}
            </Text>
          </group>
        </group>

        {/* Sage Crochet Bouquet Ribbon Wrap */}
        <mesh geometry={ribbonWrapGeo} material={sageMat} castShadow />
      </group>

      {/* Hidden Detail: Miniature Crochet Butterfly */}
      <group ref={butterflyGroupRef} visible={false}>
        <mesh material={berryMat}>
          <capsuleGeometry args={[0.008, 0.045, 4, 8]} />
        </mesh>
        <mesh
          ref={leftWingRef}
          geometry={butterflyWingGeo}
          material={lavenderMat}
          position={[0.008, 0.005, 0]}
        />
        <mesh
          ref={rightWingRef}
          geometry={butterflyWingGeo}
          material={dustyRoseMat}
          position={[-0.008, 0.005, 0]}
          scale={[-1, 1, 1]}
        />
      </group>
    </group>
  );
};
