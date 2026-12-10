"use client";

import React, { useMemo, useRef, useState } from "react";
import { useFrame, ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import {
  applyTubeProgress,
  createChainStitchCurve,
  createCrochetPetalCurve,
  createInfinityCurve,
  createSingleCrochetStitchGeometry,
  sampleHeartXZ,
  stitchJitter,
} from "@/crochet/stitchMath";
import { getYarnMaterial } from "@/crochet/yarnMaterial";
import {
  PALETTE,
  SCENE_ANCHORS,
  rangeProgress,
  smoothstep,
} from "@/lib/experienceConfig";
import { MasterStitchRuntime } from "@/lib/masterTimeline";

interface Act6And7Props {
  runtimeRef: React.MutableRefObject<MasterStitchRuntime>;
  letterOpen: boolean;
  onOpenLetter: () => void;
  isMobile: boolean;
}

export const Act6And7HeartTapestryAndSecret: React.FC<Act6And7Props> = ({
  runtimeRef,
  letterOpen,
  onOpenLetter,
  isMobile,
}) => {
  const borderInstRef = useRef<THREE.InstancedMesh>(null);
  const fillInstRef = useRef<THREE.InstancedMesh>(null);
  const lobeFlowerGroupRef = useRef<THREE.Group>(null);
  const secretPocketGroupRef = useRef<THREE.Group>(null);
  const pocketFlapRef = useRef<THREE.Group>(null);
  const foldedCardRef = useRef<THREE.Mesh>(null);
  const looseThreadRef = useRef<THREE.Mesh>(null);
  const [hoveredThread, setHoveredThread] = useState(false);

  const roseMat = useMemo(() => getYarnMaterial(PALETTE.dustyRose, { repeatU: 6 }), []);
  const milkMat = useMemo(() => getYarnMaterial(PALETTE.strawberryMilk, { repeatU: 5 }), []);
  const berryMat = useMemo(() => getYarnMaterial(PALETTE.warmBerry, { repeatU: 5 }), []);
  const sageMat = useMemo(() => getYarnMaterial(PALETTE.sageGreen, { repeatU: 5 }), []);
  const lavenderMat = useMemo(() => getYarnMaterial(PALETTE.softLavender, { repeatU: 5 }), []);
  const creamMat = useMemo(() => getYarnMaterial(PALETTE.vanillaCream, { repeatU: 4 }), []);
  const goldMat = useMemo(() => getYarnMaterial(PALETTE.sunflowerGold, { repeatU: 4 }), []);

  // 1. Connecting continuous vine from blanket/characters -> lower-left memory blossoms -> heart tip
  const tapestryVineCurve = useMemo(() => {
    const [bx, , bz] = SCENE_ANCHORS.blanketWorkshop;
    return createChainStitchCurve(
      [
        new THREE.Vector3(bx - 0.35, 0.02, bz + 0.2),
        new THREE.Vector3(0.4, 0.02, 4.4),
        new THREE.Vector3(-2.6, 0.02, 3.2),
        // Tiny accidental yarn heart in lower-left tapestry lobe
        new THREE.Vector3(-3.8, 0.025, 1.4),
        new THREE.Vector3(-4.1, 0.025, 1.15),
        new THREE.Vector3(-3.65, 0.025, 0.9),
        new THREE.Vector3(-3.2, 0.025, 1.15),
        new THREE.Vector3(-3.8, 0.025, 1.4),
        new THREE.Vector3(-5.1, 0.02, 0.2),
        new THREE.Vector3(-4.2, 0.02, -1.8),
        new THREE.Vector3(0.0, 0.02, -1.6),
        new THREE.Vector3(4.3, 0.02, -2.0),
        new THREE.Vector3(4.8, 0.02, 0.8),
        new THREE.Vector3(0.0, 0.02, 7.2),
      ],
      0.024,
      0.018,
      701
    );
  }, []);
  const tapestryVineGeo = useMemo(
    () => new THREE.TubeGeometry(tapestryVineCurve, isMobile ? 200 : 320, 0.016, 5, false),
    [tapestryVineCurve, isMobile]
  );

  // 2. Giant Heart Outer Scalloped Yarn Outline (stops just short of tip at PI for final missing stitch!)
  const heartBorderCurve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 110;
    for (let i = 0; i < steps; i++) {
      // Sweep from just past bottom tip (PI + 0.07) all the way around to (3*PI - 0.07)
      const t = Math.PI + 0.07 + (i / (steps - 1)) * (Math.PI * 2 - 0.14);
      const p = sampleHeartXZ(t, 0.84);
      p.y = 0.026;
      pts.push(p);
    }
    return new THREE.CatmullRomCurve3(pts, false);
  }, []);
  const heartBorderGeo = useMemo(
    () => new THREE.TubeGeometry(heartBorderCurve, isMobile ? 160 : 260, 0.042, 6, false),
    [heartBorderCurve, isMobile]
  );

  // 3. Final Missing Stitch right at bottom tip of heart (0.875 -> 0.896)
  const finalTipCurve = useMemo(() => {
    const pLeft = sampleHeartXZ(Math.PI - 0.07, 0.84);
    const pTip = sampleHeartXZ(Math.PI, 0.84);
    const pRight = sampleHeartXZ(Math.PI + 0.07, 0.84);
    pLeft.y = 0.026;
    pTip.y = 0.052;
    pRight.y = 0.026;
    return createChainStitchCurve([pLeft, pTip, pRight], 0.04, 0.032, 999);
  }, []);
  const finalTipGeo = useMemo(
    () => new THREE.TubeGeometry(finalTipCurve, 44, 0.04, 6, false),
    [finalTipCurve]
  );

  // 4. Hidden Detail: Leftover strand curling into an Infinity Symbol (∞) past the heart tip
  const infinityGeo = useMemo(() => {
    const tip = sampleHeartXZ(Math.PI, 0.84);
    const c = createInfinityCurve(new THREE.Vector3(tip.x, 0.018, tip.z + 0.72), 0.58);
    return new THREE.TubeGeometry(c, 72, 0.015, 5, false);
  }, []);

  // 5. Instanced scalloped border stitches & interior pastel crochet tapestry weave
  const bigStitchGeo = useMemo(
    () => createSingleCrochetStitchGeometry(0.18, 0.13, 0.032, 8, 4),
    []
  );
  const borderTargets = useMemo(() => {
    const count = isMobile ? 95 : 150;
    const arr = [];
    for (let i = 0; i < count; i++) {
      const t = Math.PI + 0.08 + (i / count) * (Math.PI * 2 - 0.16);
      const pos = sampleHeartXZ(t, 0.84);
      const next = sampleHeartXZ(t + 0.04, 0.84);
      const angle = Math.atan2(next.z - pos.z, next.x - pos.x);
      arr.push({ pos, angle, color: i % 2 === 0 ? PALETTE.dustyRose : PALETTE.strawberryMilk });
    }
    return arr;
  }, [isMobile]);

  const fillTargets = useMemo(() => {
    const arr: { pos: THREE.Vector3; rotY: number; color: string }[] = [];
    const palettePool = [
      PALETTE.vanillaCream,
      PALETTE.strawberryMilk,
      PALETTE.dustyRose,
      PALETTE.softLavender,
      PALETTE.sageGreen,
    ];
    const step = isMobile ? 0.65 : 0.46;
    for (let x = -7.2; x <= 7.2; x += step) {
      for (let z = -5.6; z <= 7.4; z += step) {
        // Test if (x, z) lies comfortably inside the heart curve using normalized heart implicit eqn
        const hx = x / 4.4;
        const hz = -(z - 0.4) / 4.4;
        const eq = Math.pow(hx * hx + hz * hz - 1, 3) - hx * hx * Math.pow(hz, 3);
        if (eq < -0.08) {
          const jx = stitchJitter(x * 13 + z * 7) * 0.09;
          const jz = stitchJitter(x * 17 - z * 11) * 0.09;
          const colorIdx = Math.abs(Math.floor((x + z) * 2.1)) % palettePool.length;
          arr.push({
            pos: new THREE.Vector3(x + jx, 0.008, z + jz),
            rotY: stitchJitter(x * 31 + z * 19) * 0.4,
            color: palettePool[colorIdx],
          });
        }
      }
    }
    return arr;
  }, [isMobile]);

  // Decorative crocheted flower medallions in lower-left tapestry lobe (for balance & beauty)
  const lobeFlowerPetalGeo = useMemo(() => {
    const c = createCrochetPetalCurve(0, 0.05, 0.42, 0.24, 0.2, 0.04, 555);
    return new THREE.TubeGeometry(c, 28, 0.025, 5, false);
  }, []);

  // Secret Pocket loose glowing thread (Act 7)
  const pocketThreadGeo = useMemo(() => {
    const c = createChainStitchCurve(
      [
        new THREE.Vector3(0, 0.04, 0.25),
        new THREE.Vector3(0.14, 0.06, 0.48),
        new THREE.Vector3(-0.08, 0.08, 0.68),
        new THREE.Vector3(0.06, 0.05, 0.88),
      ],
      0.018,
      0.014,
      888
    );
    return new THREE.TubeGeometry(c, 42, 0.013, 5, false);
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);
  const _pt = useMemo(() => new THREE.Vector3(), []);
  const _tan = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const rt = runtimeRef.current;
    const p = rt.progress;
    const t = clock.getElapsedTime();

    // Everything in Act 6 stays completely hidden before p = 0.768 so nothing spoils the reveal!
    const vineP = rangeProgress(p, 0.77, 0.86);
    const borderP = rangeProgress(p, 0.785, 0.878);
    const fillP = rangeProgress(p, 0.79, 0.88);
    const finalTipP = rangeProgress(p, 0.875, 0.896);
    const infinityP = rangeProgress(p, 0.894, 0.915);

    applyTubeProgress(tapestryVineGeo, vineP);
    applyTubeProgress(heartBorderGeo, borderP);
    applyTubeProgress(finalTipGeo, finalTipP);
    applyTubeProgress(infinityGeo, infinityP);

    if (borderInstRef.current) {
      const count = Math.floor(borderP * borderTargets.length);
      for (let i = 0; i < borderTargets.length; i++) {
        const bt = borderTargets[i];
        if (i < count) {
          dummy.position.set(bt.pos.x, 0.02, bt.pos.z);
          dummy.rotation.set(Math.PI * 0.5, 0, -bt.angle);
          dummy.scale.setScalar(1);
          colorObj.set(bt.color);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        borderInstRef.current.setMatrixAt(i, dummy.matrix);
        borderInstRef.current.setColorAt(i, colorObj);
      }
      borderInstRef.current.instanceMatrix.needsUpdate = true;
      if (borderInstRef.current.instanceColor) borderInstRef.current.instanceColor.needsUpdate = true;
    }

    if (fillInstRef.current) {
      const count = Math.floor(fillP * fillTargets.length);
      for (let i = 0; i < fillTargets.length; i++) {
        const ft = fillTargets[i];
        if (i < count) {
          dummy.position.copy(ft.pos);
          dummy.rotation.set(Math.PI * 0.5, 0, ft.rotY);
          dummy.scale.setScalar(1.25);
          colorObj.set(ft.color);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        fillInstRef.current.setMatrixAt(i, dummy.matrix);
        fillInstRef.current.setColorAt(i, colorObj);
      }
      fillInstRef.current.instanceMatrix.needsUpdate = true;
      if (fillInstRef.current.instanceColor) fillInstRef.current.instanceColor.needsUpdate = true;
    }

    if (lobeFlowerGroupRef.current) {
      const lobeScale = smoothstep(0.81, 0.87, p);
      lobeFlowerGroupRef.current.visible = p >= 0.81;
      lobeFlowerGroupRef.current.scale.setScalar(Math.max(0.001, lobeScale));
    }

    if (secretPocketGroupRef.current) {
      const pocketScale = smoothstep(0.84, 0.885, p);
      secretPocketGroupRef.current.visible = p >= 0.84;
      secretPocketGroupRef.current.scale.setScalar(Math.max(0.001, pocketScale));
    }

    // Secret pocket flap & letter animation when tapped
    if (pocketFlapRef.current && foldedCardRef.current) {
      const targetRot = letterOpen ? -Math.PI * 0.82 : 0;
      pocketFlapRef.current.rotation.x = THREE.MathUtils.lerp(
        pocketFlapRef.current.rotation.x,
        targetRot,
        0.12
      );
      const cardPop = letterOpen ? 1 : 0;
      foldedCardRef.current.position.z = THREE.MathUtils.lerp(
        foldedCardRef.current.position.z,
        cardPop * 0.35,
        0.1
      );
      foldedCardRef.current.position.y = THREE.MathUtils.lerp(
        foldedCardRef.current.position.y,
        0.03 + cardPop * 0.14,
        0.1
      );
    }

    // Gentle pulse on the final secret loose thread to invite tap
    if (looseThreadRef.current) {
      const pulse = 0.22 + Math.sin(t * 2.8) * 0.14 + (hoveredThread ? 0.35 : 0);
      const mat = looseThreadRef.current.material as THREE.MeshPhysicalMaterial;
      mat.emissiveIntensity = letterOpen ? 0 : pulse;
    }

    // Hook & Active Stitch tracking during Acts 6 & 7
    if (p >= 0.77 && p < 0.875) {
      rt.hookMode = "crocheting";
      heartBorderCurve.getPointAt(Math.min(1, borderP), _pt);
      heartBorderCurve.getTangentAt(Math.min(1, borderP), _tan);
      rt.activeStitchPos.copy(_pt);
      rt.activeStitchTangent.copy(_tan);
      rt.activeYarnColor = PALETTE.dustyRose;
    } else if (p >= 0.875 && p < 0.896) {
      rt.hookMode = "crocheting";
      finalTipCurve.getPointAt(finalTipP, _pt);
      finalTipCurve.getTangentAt(finalTipP, _tan);
      rt.activeStitchPos.copy(_pt);
      rt.activeStitchTangent.copy(_tan);
      rt.activeYarnColor = PALETTE.warmBerry;
    } else if (p >= 0.896) {
      rt.hookMode = "resting";
      const tip = sampleHeartXZ(Math.PI, 0.84);
      rt.activeStitchPos.set(tip.x, 0.03, tip.z);
    }
  });

  const handlePocketTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onOpenLetter();
  };

  return (
    <group>
      {/* Connecting tapestry vine */}
      <mesh geometry={tapestryVineGeo} material={sageMat} castShadow receiveShadow />

      {/* Giant Heart Outer Outline */}
      <mesh geometry={heartBorderGeo} material={roseMat} castShadow receiveShadow />

      {/* Final Missing Stitch at Heart Tip */}
      <mesh geometry={finalTipGeo} material={berryMat} castShadow />

      {/* Hidden Detail: Infinity symbol formed by leftover strand */}
      <mesh geometry={infinityGeo} material={roseMat} castShadow />

      {/* Instanced scalloped border stitches & pastel tapestry weave */}
      <instancedMesh
        ref={borderInstRef}
        args={[bigStitchGeo, roseMat, borderTargets.length]}
        castShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={fillInstRef}
        args={[bigStitchGeo, creamMat, fillTargets.length]}
        receiveShadow
        frustumCulled={false}
      />

      {/* Decorative crochet medallions in the lower-left lobe of the tapestry */}
      <group ref={lobeFlowerGroupRef} position={[-3.2, 0.025, 2.3]} visible={false}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh
            key={i}
            geometry={lobeFlowerPetalGeo}
            material={i % 2 === 0 ? lavenderMat : milkMat}
            rotation={[0, (i / 6) * Math.PI * 2, 0]}
            castShadow
          />
        ))}
        <mesh position={[0, 0.05, 0]} material={goldMat}>
          <sphereGeometry args={[0.11, 12, 10]} />
        </mesh>
      </group>

      {/* Act 7: Secret Embroidered Pocket & Glowing Loose Thread */}
      <group
        ref={secretPocketGroupRef}
        position={SCENE_ANCHORS.secretPocket}
        visible={false}
        onClick={handlePocketTap}
        onPointerOver={() => {
          setHoveredThread(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHoveredThread(false);
          document.body.style.cursor = "auto";
        }}
      >
        {/* Pocket Base Pouch */}
        <mesh position={[0, 0.018, 0]} material={milkMat} receiveShadow castShadow>
          <boxGeometry args={[0.66, 0.026, 0.56]} />
        </mesh>
        {/* Folded cream cotton letter tucked inside */}
        <mesh ref={foldedCardRef} position={[0, 0.03, 0]} material={creamMat} castShadow>
          <boxGeometry args={[0.5, 0.015, 0.38]} />
        </mesh>
        {/* Triangular Embroidered Pocket Flap */}
        <group ref={pocketFlapRef} position={[0, 0.036, -0.27]}>
          <mesh position={[0, 0.005, 0.2]} material={roseMat} castShadow>
            <boxGeometry args={[0.64, 0.014, 0.38]} />
          </mesh>
          <mesh position={[0, 0.018, 0.36]} material={berryMat}>
            <sphereGeometry args={[0.025, 10, 10]} />
          </mesh>
        </group>

        {/* Tappable Glowing Loose Thread */}
        <mesh ref={looseThreadRef} geometry={pocketThreadGeo}>
          <meshPhysicalMaterial
            color={PALETTE.warmBerry}
            emissive={PALETTE.dustyRose}
            emissiveIntensity={0.25}
            roughness={0.92}
            sheen={0.9}
          />
        </mesh>
      </group>
    </group>
  );
};
