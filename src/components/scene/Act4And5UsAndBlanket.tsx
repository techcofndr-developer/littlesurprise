"use client";

import React, { useMemo, useRef } from "react";
import { useFrame, ThreeEvent } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import {
  applyTubeProgress,
  createChainStitchCurve,
  createMagicRingCurve,
  createSingleCrochetStitchGeometry,
  stitchJitter,
} from "@/crochet/stitchMath";
import { getYarnMaterial } from "@/crochet/yarnMaterial";
import {
  HairstyleOption,
  PALETTE,
  PersonalizationConfig,
  SCENE_ANCHORS,
  rangeProgress,
  smoothstep,
} from "@/lib/experienceConfig";
import { MasterStitchRuntime } from "@/lib/masterTimeline";

interface Act4And5UsAndBlanketProps {
  runtimeRef: React.MutableRefObject<MasterStitchRuntime>;
  config: PersonalizationConfig;
  onTriggerHug: () => void;
}

interface StitchTarget {
  pos: THREE.Vector3;
  rot: THREE.Euler;
}

/** Precomputes spiral single-crochet stitch placements over a body + head amigurumi shell */
function generateAmigurumiStitchTargets(
  bodyRadius: number,
  bodyHeight: number,
  headRadius: number,
  seed: number
): StitchTarget[] {
  const targets: StitchTarget[] = [];
  const bodyRings = 7;
  for (let r = 0; r < bodyRings; r++) {
    const v = (r + 0.5) / bodyRings;
    const y = v * bodyHeight;
    const ringR = bodyRadius * Math.sin(v * Math.PI * 0.85 + 0.25);
    const count = Math.max(8, Math.round((ringR / bodyRadius) * 16));
    for (let c = 0; c < count; c++) {
      const a = (c / count) * Math.PI * 2 + r * 0.22;
      const jitter = stitchJitter(seed + r * 31 + c * 7) * 0.004;
      targets.push({
        pos: new THREE.Vector3(Math.cos(a) * (ringR + jitter), y, Math.sin(a) * (ringR + jitter)),
        rot: new THREE.Euler(0, -a + Math.PI / 2, 0),
      });
    }
  }
  const headRings = 7;
  const headCenterY = bodyHeight + headRadius * 0.85;
  for (let r = 0; r < headRings; r++) {
    const v = (r + 0.5) / headRings;
    const phi = v * Math.PI;
    const y = headCenterY - Math.cos(phi) * headRadius;
    const ringR = Math.sin(phi) * headRadius;
    const count = Math.max(7, Math.round(Math.sin(phi) * 18));
    for (let c = 0; c < count; c++) {
      const a = (c / count) * Math.PI * 2 + r * 0.2;
      const jitter = stitchJitter(seed + 200 + r * 29 + c * 11) * 0.004;
      targets.push({
        pos: new THREE.Vector3(Math.cos(a) * (ringR + jitter), y, Math.sin(a) * (ringR + jitter)),
        rot: new THREE.Euler(0, -a + Math.PI / 2, 0),
      });
    }
  }
  return targets;
}

const AmigurumiHair: React.FC<{
  style: HairstyleOption;
  material: THREE.Material;
}> = ({ style, material }) => {
  if (style === "long-wavy") {
    return (
      <group>
        <mesh position={[0, 0.03, -0.01]} material={material} castShadow>
          <sphereGeometry args={[0.132, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        </mesh>
        {[-0.085, -0.03, 0.03, 0.085].map((x, i) => (
          <mesh key={i} position={[x, -0.075, -0.095]} rotation={[0.12, 0, 0]} material={material} castShadow>
            <capsuleGeometry args={[0.036, 0.17, 4, 8]} />
          </mesh>
        ))}
      </group>
    );
  }
  if (style === "bob") {
    return (
      <group>
        <mesh position={[0, 0.025, -0.01]} material={material} castShadow>
          <sphereGeometry args={[0.133, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.66]} />
        </mesh>
        {[-0.1, 0.1].map((x, i) => (
          <mesh key={i} position={[x, -0.035, -0.02]} material={material} castShadow>
            <capsuleGeometry args={[0.04, 0.075, 4, 8]} />
          </mesh>
        ))}
      </group>
    );
  }
  if (style === "ponytail") {
    return (
      <group>
        <mesh position={[0, 0.03, -0.01]} material={material} castShadow>
          <sphereGeometry args={[0.13, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        </mesh>
        <mesh position={[0, 0.03, -0.145]} rotation={[-0.6, 0, 0]} material={material} castShadow>
          <capsuleGeometry args={[0.042, 0.12, 4, 8]} />
        </mesh>
      </group>
    );
  }
  if (style === "short-curly") {
    return (
      <group>
        {[
          [0, 0.125, 0],
          [-0.07, 0.1, 0.04],
          [0.07, 0.1, 0.04],
          [-0.08, 0.08, -0.05],
          [0.08, 0.08, -0.05],
          [0, 0.095, -0.085],
          [0, 0.115, 0.06],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} material={material} castShadow>
            <sphereGeometry args={[0.052, 10, 10]} />
          </mesh>
        ))}
      </group>
    );
  }
  // neat-part
  return (
    <group>
      <mesh position={[0, 0.03, -0.01]} material={material} castShadow>
        <sphereGeometry args={[0.13, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
      </mesh>
      <mesh position={[0.03, 0.08, 0.08]} rotation={[0.2, 0, -0.35]} material={material}>
        <capsuleGeometry args={[0.03, 0.07, 4, 8]} />
      </mesh>
    </group>
  );
};

export const Act4And5UsAndBlanket: React.FC<Act4And5UsAndBlanketProps> = ({
  runtimeRef,
  config,
  onTriggerHug,
}) => {
  const gfGroupRef = useRef<THREE.Group>(null);
  const gfHeadRef = useRef<THREE.Group>(null);
  const bfGroupRef = useRef<THREE.Group>(null);
  const bfHeadRef = useRef<THREE.Group>(null);
  const bfRightArmRef = useRef<THREE.Group>(null);
  const bfLeftArmRef = useRef<THREE.Group>(null);
  const giftFlowerRef = useRef<THREE.Group>(null);
  const hugHeartRef = useRef<THREE.Group>(null);

  const gfStitchInstRef = useRef<THREE.InstancedMesh>(null);
  const bfStitchInstRef = useRef<THREE.InstancedMesh>(null);
  const blanketGroupRef = useRef<THREE.Group>(null);
  const blanketStitchInstRef = useRef<THREE.InstancedMesh>(null);
  const blanketMeshRef = useRef<THREE.Mesh>(null);

  const skinMat = useMemo(() => getYarnMaterial("#F3D7C8", { repeatU: 3 }), []);
  const gfOutfitMat = useMemo(
    () => getYarnMaterial(config.girlfriendOutfitColor, { repeatU: 4 }),
    [config.girlfriendOutfitColor]
  );
  const bfOutfitMat = useMemo(
    () => getYarnMaterial(config.senderOutfitColor, { repeatU: 4 }),
    [config.senderOutfitColor]
  );
  const gfHairMat = useMemo(
    () => getYarnMaterial(config.girlfriendHairColor, { repeatU: 4 }),
    [config.girlfriendHairColor]
  );
  const bfHairMat = useMemo(
    () => getYarnMaterial(config.senderHairColor, { repeatU: 4 }),
    [config.senderHairColor]
  );
  const roseMat = useMemo(() => getYarnMaterial(PALETTE.dustyRose, { repeatU: 4 }), []);
  const berryMat = useMemo(() => getYarnMaterial(PALETTE.warmBerry, { repeatU: 4 }), []);
  const sageMat = useMemo(() => getYarnMaterial(PALETTE.sageGreen, { repeatU: 4 }), []);
  const creamMat = useMemo(() => getYarnMaterial(PALETTE.vanillaCream, { repeatU: 4 }), []);
  const lavenderMat = useMemo(() => getYarnMaterial(PALETTE.softLavender, { repeatU: 4 }), []);
  const goldMat = useMemo(() => getYarnMaterial(PALETTE.sunflowerGold, { repeatU: 4 }), []);
  const milkMat = useMemo(() => getYarnMaterial(PALETTE.strawberryMilk, { repeatU: 4 }), []);

  // Thread escaping from the book to Us
  const travelCurve = useMemo(() => {
    const [kx, , kz] = SCENE_ANCHORS.book;
    const [cx, , cz] = SCENE_ANCHORS.characters;
    return createChainStitchCurve(
      [
        new THREE.Vector3(kx + 0.15, 0.04, kz + 0.25),
        new THREE.Vector3(4.65, 0.02, -0.8),
        new THREE.Vector3(4.25, 0.02, 0.55),
        new THREE.Vector3(cx, 0.02, cz),
      ],
      0.022,
      0.015,
      305
    );
  }, []);
  const travelGeo = useMemo(
    () => new THREE.TubeGeometry(travelCurve, 130, 0.011, 5, false),
    [travelCurve]
  );

  // Magic ring starters for both amigurumi figures
  const gfMagicGeo = useMemo(() => {
    const c = createMagicRingCurve(new THREE.Vector3(0, 0.01, 0), 2, 0.04, 7, 0.005, 401);
    return new THREE.TubeGeometry(c, 72, 0.011, 5, false);
  }, []);
  const bfMagicGeo = useMemo(() => {
    const c = createMagicRingCurve(new THREE.Vector3(0, 0.01, 0), 2, 0.04, 7, 0.005, 402);
    return new THREE.TubeGeometry(c, 72, 0.011, 5, false);
  }, []);

  // Instanced crochet shell stitches for girlfriend & boyfriend
  const stitchUnitGeo = useMemo(
    () => createSingleCrochetStitchGeometry(0.048, 0.034, 0.011, 8, 4),
    []
  );
  const gfTargets = useMemo(() => generateAmigurumiStitchTargets(0.115, 0.21, 0.125, 11), []);
  const bfTargets = useMemo(() => generateAmigurumiStitchTargets(0.12, 0.22, 0.128, 29), []);

  // 6-Patchwork Blanket geometry (2 rows x 3 cols = 6 distinct color patches)
  const patchColors = useMemo(
    () => [
      PALETTE.dustyRose, // Floral
      PALETTE.strawberryMilk, // Book
      PALETTE.warmBerry, // Heart
      PALETTE.softLavender, // Moon
      PALETTE.sunflowerGold, // Sunflower
      PALETTE.sageGreen, // Initial
    ],
    []
  );

  // Deformable soft crochet blanket plane (flat workshop -> draped wrap over her shoulders!)
  const blanketPlaneGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.78, 0.56, 24, 18);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);
  const blanketFlatPos = useMemo(
    () => (blanketPlaneGeo.getAttribute("position").array as Float32Array).slice(),
    [blanketPlaneGeo]
  );

  // Instanced crochet stitches forming the patchwork blanket during Act 5 construction
  const blanketCols = 18;
  const blanketRows = 12;
  const totalBlanketStitches = blanketCols * blanketRows;

  // Patchwork texture painted with 6 quilted crochet squares & motifs
  const patchworkTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 400;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.CanvasTexture(canvas);

    const pw = 200;
    const ph = 200;
    const labels = ["flower", "book", "heart", "moon", "sunflower", "initial"];

    patchColors.forEach((col, i) => {
      const gx = (i % 3) * pw;
      const gy = Math.floor(i / 3) * ph;
      ctx.fillStyle = col;
      ctx.fillRect(gx, gy, pw, ph);

      // Stitched patch seam border
      ctx.strokeStyle = "#FFF5E8";
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 7]);
      ctx.strokeRect(gx + 8, gy + 8, pw - 16, ph - 16);
      ctx.setLineDash([]);

      const cx = gx + pw / 2;
      const cy = gy + ph / 2;
      ctx.fillStyle = "#FFF5E8";
      ctx.strokeStyle = "#FFF5E8";

      const motif = labels[i];
      if (motif === "flower") {
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = PALETTE.sunflowerGold;
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.fill();
      } else if (motif === "book") {
        ctx.fillRect(cx - 34, cy - 26, 32, 52);
        ctx.fillRect(cx + 2, cy - 26, 32, 52);
        ctx.strokeStyle = PALETTE.warmBerry;
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - 34, cy - 26, 68, 52);
      } else if (motif === "heart") {
        ctx.beginPath();
        ctx.moveTo(cx, cy + 28);
        ctx.bezierCurveTo(cx - 46, cy - 8, cx - 26, cy - 42, cx, cy - 16);
        ctx.bezierCurveTo(cx + 26, cy - 42, cx + 46, cy - 8, cx, cy + 28);
        ctx.fill();
      } else if (motif === "moon") {
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cx + 14, cy - 8, 25, 0, Math.PI * 2);
        ctx.fill();
      } else if (motif === "sunflower") {
        ctx.fillStyle = "#FFF5E8";
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, 15, 7, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = PALETTE.warmBerry;
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.font = "bold italic 68px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(config.girlfriendInitial || "A", cx, cy + 4);
      }
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [patchColors, config.girlfriendInitial]);

  // Pre-assign stitch patch colors to InstancedMesh
  const colorObj = useMemo(() => new THREE.Color(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const _pt = useMemo(() => new THREE.Vector3(), []);
  const _tan = useMemo(() => new THREE.Vector3(), []);

  const handleTapCharacters = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onTriggerHug();
  };

  useFrame(({ clock }) => {
    const rt = runtimeRef.current;
    const p = rt.progress;
    const t = clock.getElapsedTime();
    const [cx, , cz] = SCENE_ANCHORS.characters;
    const [bx, , bz] = SCENE_ANCHORS.blanketWorkshop;

    // 1. Thread from book to Us
    const travelP = rangeProgress(p, 0.43, 0.456);
    applyTubeProgress(travelGeo, travelP);

    // 2. Magic rings start characters mysteriously (0.455 -> 0.482)
    applyTubeProgress(gfMagicGeo, rangeProgress(p, 0.455, 0.48));
    applyTubeProgress(bfMagicGeo, rangeProgress(p, 0.468, 0.492));

    // 3. Round-by-round amigurumi crochet build (0.475 -> 0.535)
    const gfBuild = rangeProgress(p, 0.475, 0.52);
    const bfBuild = rangeProgress(p, 0.492, 0.538);

    if (gfStitchInstRef.current) {
      const count = Math.floor(gfBuild * gfTargets.length);
      for (let i = 0; i < gfTargets.length; i++) {
        const tg = gfTargets[i];
        if (i < count) {
          dummy.position.copy(tg.pos);
          dummy.rotation.copy(tg.rot);
          dummy.scale.setScalar(1);
          colorObj.set(i < gfTargets.length * 0.48 ? config.girlfriendOutfitColor : "#F3D7C8");
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        gfStitchInstRef.current.setMatrixAt(i, dummy.matrix);
        gfStitchInstRef.current.setColorAt(i, colorObj);
      }
      gfStitchInstRef.current.instanceMatrix.needsUpdate = true;
      if (gfStitchInstRef.current.instanceColor) gfStitchInstRef.current.instanceColor.needsUpdate = true;
    }

    if (bfStitchInstRef.current) {
      const count = Math.floor(bfBuild * bfTargets.length);
      for (let i = 0; i < bfTargets.length; i++) {
        const tg = bfTargets[i];
        if (i < count) {
          dummy.position.copy(tg.pos);
          dummy.rotation.copy(tg.rot);
          dummy.scale.setScalar(1);
          colorObj.set(i < bfTargets.length * 0.48 ? config.senderOutfitColor : "#F3D7C8");
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        bfStitchInstRef.current.setMatrixAt(i, dummy.matrix);
        bfStitchInstRef.current.setColorAt(i, colorObj);
      }
      bfStitchInstRef.current.instanceMatrix.needsUpdate = true;
      if (bfStitchInstRef.current.instanceColor) bfStitchInstRef.current.instanceColor.needsUpdate = true;
    }

    // 4. Emotional choreography: Offer flower -> Sit beside -> Gentle Hug + Interactive Tap Hug!
    const approach = smoothstep(0.54, 0.575, p);
    const hug = smoothstep(0.568, 0.598, p);
    const crochetBlanketMode = smoothstep(0.602, 0.625, p) * (1 - smoothstep(0.73, 0.758, p));
    const finalSnuggle = smoothstep(0.74, 0.77, p);

    // Extra hug pulse triggered by user click/tap
    const nowSec = performance.now() / 1000;
    const sinceTap = nowSec - rt.hugBurstTime;
    const tapHugPulse = sinceTap >= 0 && sinceTap < 2.2 ? Math.sin((sinceTap / 2.2) * Math.PI) : 0;
    const effectiveHug = Math.min(1.25, hug * (1 - crochetBlanketMode * 0.75) + finalSnuggle * 0.3 + tapHugPulse * 0.45);

    if (gfGroupRef.current && gfHeadRef.current) {
      gfGroupRef.current.visible = p >= 0.454;
      gfGroupRef.current.position.set(cx + 0.16, 0.01, cz);
      // Slight gentle lean toward him during hug
      gfGroupRef.current.rotation.set(0, -0.22 - effectiveHug * 0.25, effectiveHug * 0.12);
      // Tired head tilt lifts gently when comforted
      gfHeadRef.current.rotation.x = THREE.MathUtils.lerp(0.24, 0.04, Math.min(1, hug + finalSnuggle));
      gfHeadRef.current.rotation.z = -effectiveHug * 0.1;
    }

    if (bfGroupRef.current && bfHeadRef.current && bfRightArmRef.current && bfLeftArmRef.current) {
      bfGroupRef.current.visible = p >= 0.466;
      // Walks closer to her -> leans over to crochet blanket -> returns beside her
      const standX = THREE.MathUtils.lerp(cx - 0.52, cx - 0.13, approach);
      const workX = THREE.MathUtils.lerp(standX, bx + 0.35, crochetBlanketMode);
      const workZ = THREE.MathUtils.lerp(cz + 0.04, bz - 0.25, crochetBlanketMode);
      bfGroupRef.current.position.set(workX, 0.01, workZ);

      // Faces her during hug, faces blanket workshop while crocheting
      bfGroupRef.current.rotation.set(
        0,
        THREE.MathUtils.lerp(0.55, -0.45, crochetBlanketMode),
        -effectiveHug * 0.12
      );

      // Arms wrap gently around her in a hug, or move rhythmically with scroll when crocheting!
      const stitchWave = Math.sin(p * 320) * 0.25;
      bfRightArmRef.current.rotation.set(
        crochetBlanketMode > 0.2 ? -0.9 + stitchWave : -0.45 - effectiveHug * 0.75,
        0,
        -0.3 - effectiveHug * 0.4
      );
      bfLeftArmRef.current.rotation.set(
        crochetBlanketMode > 0.2 ? -0.75 - stitchWave * 0.4 : -0.35 - effectiveHug * 0.55,
        0,
        0.3 + effectiveHug * 0.35
      );

      // Gift flower held forward before hug, tucked warmly between them afterward
      if (giftFlowerRef.current) {
        giftFlowerRef.current.visible = p >= 0.53 && crochetBlanketMode < 0.3;
        giftFlowerRef.current.position.set(0.08, 0.18 + (1 - hug) * 0.04, 0.14);
      }

      // Compute boyfriend hand position in world space so the wooden hook locks into his hand!
      if (p >= 0.602 && p < 0.745) {
        rt.hookMode = "boyfriend";
        const handLocal = new THREE.Vector3(0.02, -0.14, 0.14);
        bfRightArmRef.current.localToWorld(handLocal);
        rt.hookWorldPos.copy(handLocal);
        rt.hookWorldQuat.setFromEuler(
          new THREE.Euler(-0.9 + stitchWave * 0.6, 0.35 + stitchWave * 0.4, -0.5)
        );
      }
    }

    // Floating heart above them during tap-to-hug
    if (hugHeartRef.current) {
      hugHeartRef.current.visible = tapHugPulse > 0.02;
      hugHeartRef.current.position.set(cx + 0.02, 0.48 + tapHugPulse * 0.18, cz);
      hugHeartRef.current.scale.setScalar(0.4 + tapHugPulse * 0.65);
    }

    // 5. Patchwork Blanket Construction (0.620 -> 0.725) & Draping over her (0.725 -> 0.770)
    const blanketBuild = rangeProgress(p, 0.62, 0.725);
    const drapeAmt = smoothstep(0.725, 0.768, p);

    if (blanketGroupRef.current && blanketStitchInstRef.current && blanketMeshRef.current) {
      blanketGroupRef.current.visible = p >= 0.618;
      // Moves smoothly from workshop floor onto her seated body!
      blanketGroupRef.current.position.set(
        THREE.MathUtils.lerp(bx, cx + 0.16, drapeAmt),
        THREE.MathUtils.lerp(0.025, 0.22, drapeAmt),
        THREE.MathUtils.lerp(bz, cz + 0.02, drapeAmt)
      );

      // Stitch-by-stitch instanced buildup while flat on workshop
      const activeStitches = Math.floor(blanketBuild * totalBlanketStitches);
      for (let i = 0; i < totalBlanketStitches; i++) {
        const r = Math.floor(i / blanketCols);
        const c = i % blanketCols;
        const x = (c / (blanketCols - 1) - 0.5) * 0.74;
        const z = (r / (blanketRows - 1) - 0.5) * 0.52;
        if (i < activeStitches && drapeAmt < 0.25) {
          dummy.position.set(x, 0.012, z);
          dummy.rotation.set(Math.PI * 0.5, 0, 0);
          dummy.scale.setScalar(1);
          const patchCol = Math.min(2, Math.floor((c / blanketCols) * 3));
          const patchRow = Math.min(1, Math.floor((r / blanketRows) * 2));
          colorObj.set(patchColors[patchRow * 3 + patchCol]);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        blanketStitchInstRef.current.setMatrixAt(i, dummy.matrix);
        blanketStitchInstRef.current.setColorAt(i, colorObj);
      }
      blanketStitchInstRef.current.instanceMatrix.needsUpdate = true;
      if (blanketStitchInstRef.current.instanceColor) {
        blanketStitchInstRef.current.instanceColor.needsUpdate = true;
      }

      // Soft quilted surface fills in behind stitches and deforms smoothly around her shoulders!
      blanketMeshRef.current.visible = blanketBuild > 0.28;
      const posAttr = blanketPlaneGeo.getAttribute("position") as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let k = 0; k < arr.length; k += 3) {
        const fx = blanketFlatPos[k];
        const fy = blanketFlatPos[k + 1];
        const fz = blanketFlatPos[k + 2];

        // Draped cozy shoulder/lap wrap curve
        const wrapCurveY = -Math.pow(fx * 2.2, 2) * 0.16 - Math.max(0, fz) * 0.22 + 0.04;
        const wrapX = fx * 0.58;
        const wrapZ = fz * 0.62;

        arr[k] = THREE.MathUtils.lerp(fx, wrapX, drapeAmt);
        arr[k + 1] = THREE.MathUtils.lerp(fy, wrapCurveY, drapeAmt);
        arr[k + 2] = THREE.MathUtils.lerp(fz, wrapZ, drapeAmt);
      }
      posAttr.needsUpdate = true;
      blanketPlaneGeo.computeVertexNormals();
    }

    // 6. Active stitch anchor & yarn color during Acts 4 & 5 (0.43 -> 0.77)
    if (p >= 0.43 && p < 0.456) {
      rt.hookMode = "crocheting";
      travelCurve.getPointAt(travelP, _pt);
      travelCurve.getTangentAt(travelP, _tan);
      rt.activeStitchPos.copy(_pt);
      rt.activeStitchTangent.copy(_tan);
      rt.activeYarnColor = PALETTE.dustyRose;
    } else if (p >= 0.456 && p < 0.54) {
      rt.hookMode = "crocheting";
      const targetList = p < 0.505 ? gfTargets : bfTargets;
      const localP = p < 0.505 ? gfBuild : bfBuild;
      const idx = Math.min(targetList.length - 1, Math.floor(localP * targetList.length));
      const baseX = p < 0.505 ? cx + 0.16 : cx - 0.52;
      rt.activeStitchPos.set(
        baseX + targetList[idx].pos.x,
        targetList[idx].pos.y + 0.01,
        cz + targetList[idx].pos.z
      );
      rt.activeYarnColor = p < 0.505 ? config.girlfriendOutfitColor : config.senderOutfitColor;
    } else if (p >= 0.54 && p < 0.602) {
      rt.hookMode = "crocheting";
      rt.activeStitchPos.set(cx + 0.05, 0.24, cz + 0.12);
      rt.activeYarnColor = PALETTE.dustyRose;
    } else if (p >= 0.602 && p < 0.77) {
      const idx = Math.min(totalBlanketStitches - 1, Math.floor(blanketBuild * totalBlanketStitches));
      const r = Math.floor(idx / blanketCols);
      const c = idx % blanketCols;
      const patchCol = Math.min(2, Math.floor((c / blanketCols) * 3));
      const patchRow = Math.min(1, Math.floor((r / blanketRows) * 2));
      rt.activeStitchPos.set(
        bx + (c / (blanketCols - 1) - 0.5) * 0.74,
        0.04,
        bz + (r / (blanketRows - 1) - 0.5) * 0.52
      );
      rt.activeYarnColor = patchColors[patchRow * 3 + patchCol];
      if (p >= 0.745) rt.hookMode = "crocheting";
    }
  });

  return (
    <group>
      {/* Escaping yarn thread from book to Us */}
      <mesh geometry={travelGeo} material={roseMat} castShadow />

      {/* Girlfriend Amigurumi */}
      <group
        ref={gfGroupRef}
        position={[SCENE_ANCHORS.characters[0] + 0.16, 0.01, SCENE_ANCHORS.characters[2]]}
        onClick={handleTapCharacters}
        visible={false}
      >
        <mesh geometry={gfMagicGeo} material={gfOutfitMat} />
        <instancedMesh
          ref={gfStitchInstRef}
          args={[stitchUnitGeo, creamMat, gfTargets.length]}
          castShadow
        />
        {/* Inner soft crochet body core */}
        <mesh position={[0, 0.11, 0]} material={gfOutfitMat} castShadow>
          <capsuleGeometry args={[0.095, 0.09, 6, 12]} />
        </mesh>
        {/* Seated tucked legs */}
        <mesh position={[-0.048, 0.035, 0.095]} rotation={[1.35, 0.15, 0]} material={gfOutfitMat} castShadow>
          <capsuleGeometry args={[0.034, 0.075, 4, 8]} />
        </mesh>
        <mesh position={[0.048, 0.035, 0.095]} rotation={[1.35, -0.15, 0]} material={gfOutfitMat} castShadow>
          <capsuleGeometry args={[0.034, 0.075, 4, 8]} />
        </mesh>
        {/* Head + Hair + Embroidered Face */}
        <group ref={gfHeadRef} position={[0, 0.305, 0]}>
          <mesh material={skinMat} castShadow>
            <sphereGeometry args={[0.115, 16, 14]} />
          </mesh>
          <AmigurumiHair style={config.girlfriendHairstyle} material={gfHairMat} />
          {/* Gentle tired embroidered eyes */}
          <mesh position={[-0.042, 0.01, 0.108]} rotation={[0, 0, 0.1]} material={berryMat}>
            <boxGeometry args={[0.024, 0.006, 0.008]} />
          </mesh>
          <mesh position={[0.042, 0.01, 0.108]} rotation={[0, 0, -0.1]} material={berryMat}>
            <boxGeometry args={[0.024, 0.006, 0.008]} />
          </mesh>
          {/* Soft rosy cheeks */}
          <mesh position={[-0.068, -0.022, 0.092]} material={roseMat}>
            <sphereGeometry args={[0.016, 8, 8]} />
          </mesh>
          <mesh position={[0.068, -0.022, 0.092]} material={roseMat}>
            <sphereGeometry args={[0.016, 8, 8]} />
          </mesh>
        </group>
      </group>

      {/* Boyfriend Amigurumi */}
      <group
        ref={bfGroupRef}
        position={[SCENE_ANCHORS.characters[0] - 0.52, 0.01, SCENE_ANCHORS.characters[2]]}
        onClick={handleTapCharacters}
        visible={false}
      >
        <mesh geometry={bfMagicGeo} material={bfOutfitMat} />
        <instancedMesh
          ref={bfStitchInstRef}
          args={[stitchUnitGeo, creamMat, bfTargets.length]}
          castShadow
        />
        <mesh position={[0, 0.115, 0]} material={bfOutfitMat} castShadow>
          <capsuleGeometry args={[0.1, 0.095, 6, 12]} />
        </mesh>
        {/* Seated legs */}
        <mesh position={[-0.05, 0.035, 0.095]} rotation={[1.4, 0.15, 0]} material={bfOutfitMat} castShadow>
          <capsuleGeometry args={[0.035, 0.08, 4, 8]} />
        </mesh>
        <mesh position={[0.05, 0.035, 0.095]} rotation={[1.4, -0.15, 0]} material={bfOutfitMat} castShadow>
          <capsuleGeometry args={[0.035, 0.08, 4, 8]} />
        </mesh>
        {/* Arms */}
        <group ref={bfRightArmRef} position={[0.105, 0.18, 0.02]}>
          <mesh position={[0, -0.06, 0]} material={bfOutfitMat} castShadow>
            <capsuleGeometry args={[0.028, 0.09, 4, 8]} />
          </mesh>
        </group>
        <group ref={bfLeftArmRef} position={[-0.105, 0.18, 0.02]}>
          <mesh position={[0, -0.06, 0]} material={bfOutfitMat} castShadow>
            <capsuleGeometry args={[0.028, 0.09, 4, 8]} />
          </mesh>
        </group>

        {/* Miniature Crochet Flower he brings to her */}
        <group ref={giftFlowerRef} position={[0.08, 0.18, 0.14]} scale={0.55}>
          <mesh position={[0, -0.06, 0]} material={sageMat}>
            <cylinderGeometry args={[0.01, 0.01, 0.15, 6]} />
          </mesh>
          <mesh position={[0, 0.02, 0]} material={roseMat}>
            <dodecahedronGeometry args={[0.045, 0]} />
          </mesh>
          <mesh position={[0, 0.04, 0]} material={goldMat}>
            <sphereGeometry args={[0.018, 8, 8]} />
          </mesh>
        </group>

        {/* Head + Hair + Warm Embroidered Smile */}
        <group ref={bfHeadRef} position={[0, 0.315, 0]}>
          <mesh material={skinMat} castShadow>
            <sphereGeometry args={[0.118, 16, 14]} />
          </mesh>
          <AmigurumiHair style={config.senderHairstyle} material={bfHairMat} />
          <mesh position={[-0.04, 0.012, 0.11]} material={berryMat}>
            <sphereGeometry args={[0.011, 8, 8]} />
          </mesh>
          <mesh position={[0.04, 0.012, 0.11]} material={berryMat}>
            <sphereGeometry args={[0.011, 8, 8]} />
          </mesh>
          <mesh position={[-0.068, -0.02, 0.094]} material={milkMat}>
            <sphereGeometry args={[0.015, 8, 8]} />
          </mesh>
          <mesh position={[0.068, -0.02, 0.094]} material={milkMat}>
            <sphereGeometry args={[0.015, 8, 8]} />
          </mesh>
        </group>
      </group>

      {/* Floating stitched heart when tapped for an extra hug */}
      <group ref={hugHeartRef} visible={false}>
        <Text fontSize={0.14} color={PALETTE.dustyRose} anchorX="center" anchorY="middle">
          ♥
        </Text>
      </group>

      {/* Act 5: 6-Patch Soft Crochet Blanket */}
      <group ref={blanketGroupRef} position={SCENE_ANCHORS.blanketWorkshop} visible={false}>
        <instancedMesh
          ref={blanketStitchInstRef}
          args={[stitchUnitGeo, creamMat, totalBlanketStitches]}
          castShadow
        />
        <mesh ref={blanketMeshRef} geometry={blanketPlaneGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={patchworkTex}
            roughness={0.94}
            sheen={0.9}
            sheenRoughness={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
};
