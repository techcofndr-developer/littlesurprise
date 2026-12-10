"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  applyTubeProgress,
  createChainStitchCurve,
  createCrochetPetalCurve,
  createSingleCrochetStitchGeometry,
} from "@/crochet/stitchMath";
import { getYarnMaterial } from "@/crochet/yarnMaterial";
import {
  BOOK_PAGES,
  PALETTE,
  SCENE_ANCHORS,
  rangeProgress,
  smoothstep,
} from "@/lib/experienceConfig";
import { MasterStitchRuntime } from "@/lib/masterTimeline";

interface Act3CrochetBookProps {
  runtimeRef: React.MutableRefObject<MasterStitchRuntime>;
  bookPhotoUrl: string | null;
}

function createEmbroideredPageTexture(
  text: string,
  motif: "rose" | "daisy" | "tulip" | "heart" | "photo",
  isBackside: boolean,
  photoImg?: HTMLImageElement | null
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Cream cotton textile base
  ctx.fillStyle = isBackside ? "#FBF0E2" : "#FFF6EA";
  ctx.fillRect(0, 0, 512, 680);

  // Subtle woven linen grain lines
  ctx.strokeStyle = "rgba(180, 150, 130, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 680);
    ctx.stroke();
  }
  for (let j = 0; j < 680; j += 6) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(512, j);
    ctx.stroke();
  }

  // Embroidered dashed border
  ctx.save();
  ctx.strokeStyle = isBackside ? "#D89AA8" : "#C9A5B0";
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(26, 26, 460, 628);
  ctx.restore();

  if (isBackside) {
    // Secret hidden embroidered note underneath the turning page
    ctx.fillStyle = "#B47A8C";
    ctx.font = "italic 26px Georgia, serif";
    ctx.textAlign = "center";
    wrapText(ctx, text, 256, 300, 380, 40);

    ctx.fillStyle = "#D89AA8";
    ctx.font = "18px Georgia, serif";
    ctx.fillText("~ stitched just for you ~", 256, 450);
  } else {
    // Optional personal photograph or stitched botanical keepsake on page 5
    if (motif === "photo") {
      ctx.save();
      ctx.fillStyle = "#F5DCE4";
      ctx.fillRect(106, 86, 300, 220);
      if (photoImg) {
        ctx.drawImage(photoImg, 118, 98, 276, 196);
      } else {
        // Stitched keepsake vignette if no photo uploaded
        ctx.strokeStyle = "#844C60";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(118, 98, 276, 196);
        ctx.setLineDash([]);
        drawStitchedHeart(ctx, 256, 196, 38, "#D89AA8");
      }
      ctx.restore();
    } else {
      // Pressed botanical embroidery motif at top
      drawPageMotif(ctx, motif, 256, 180);
    }

    // Main embroidered romantic quote
    ctx.fillStyle = "#5A3644";
    ctx.font = "italic 30px Georgia, serif";
    ctx.textAlign = "center";
    const startY = motif === "photo" ? 390 : 340;
    wrapText(ctx, `"${text}"`, 256, startY, 390, 44);

    // Delicate stitched flourish underneath
    ctx.strokeStyle = "#A8B89A";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(186, 560);
    ctx.quadraticCurveTo(256, 544, 326, 560);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(" ");
  let line = "";
  let currY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[n] + " ";
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currY);
}

function drawStitchedHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.45);
  ctx.bezierCurveTo(cx - size, cy - size * 0.2, cx - size * 0.5, cy - size * 0.85, cx, cy - size * 0.35);
  ctx.bezierCurveTo(cx + size * 0.5, cy - size * 0.85, cx + size, cy - size * 0.2, cx, cy + size * 0.45);
  ctx.fill();
  ctx.restore();
}

function drawPageMotif(
  ctx: CanvasRenderingContext2D,
  motif: "rose" | "daisy" | "tulip" | "heart",
  cx: number,
  cy: number
) {
  ctx.save();
  if (motif === "heart") {
    drawStitchedHeart(ctx, cx, cy, 42, "#D89AA8");
  } else if (motif === "daisy") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = "#F5DCE4";
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.cos(a) * 28,
        cy + Math.sin(a) * 28,
        18,
        9,
        a,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = "#E6C173";
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === "tulip") {
    ctx.strokeStyle = "#A8B89A";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 50);
    ctx.lineTo(cx, cy + 5);
    ctx.stroke();
    ctx.fillStyle = "#D89AA8";
    ctx.beginPath();
    ctx.ellipse(cx, cy - 10, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#844C60";
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#F5DCE4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

export const Act3CrochetBook: React.FC<Act3CrochetBookProps> = ({
  runtimeRef,
  bookPhotoUrl,
}) => {
  const bookGroupRef = useRef<THREE.Group>(null);
  const leftCoverPivotRef = useRef<THREE.Group>(null);
  const rightCoverPivotRef = useRef<THREE.Group>(null);
  const pageRefs = useRef<(THREE.Group | null)[]>([]);
  const gridInstRef = useRef<THREE.InstancedMesh>(null);
  const photoImgRef = useRef<HTMLImageElement | null>(null);

  const berryMat = useMemo(() => getYarnMaterial(PALETTE.warmBerry, { repeatU: 4 }), []);
  const dustyRoseMat = useMemo(() => getYarnMaterial(PALETTE.dustyRose, { repeatU: 4 }), []);
  const creamMat = useMemo(() => getYarnMaterial(PALETTE.vanillaCream, { repeatU: 4 }), []);
  const sageMat = useMemo(() => getYarnMaterial(PALETTE.sageGreen, { repeatU: 4 }), []);

  // Travelling "impossible thread" from bouquet to book with a hidden tiny accidental heart
  const travelCurve = useMemo(() => {
    const [bx, , bz] = SCENE_ANCHORS.bouquet;
    const [kx, , kz] = SCENE_ANCHORS.book;
    return createChainStitchCurve(
      [
        new THREE.Vector3(bx + 0.1, 0.03, bz + 0.05),
        new THREE.Vector3(-1.8, 0.025, -1.75),
        // Hidden tiny accidental yarn heart loop mid-path!
        new THREE.Vector3(-0.35, 0.022, -2.05),
        new THREE.Vector3(-0.18, 0.026, -2.26),
        new THREE.Vector3(0.0, 0.024, -2.1),
        new THREE.Vector3(0.18, 0.026, -2.26),
        new THREE.Vector3(0.32, 0.022, -2.0),
        new THREE.Vector3(0.0, 0.02, -1.76),
        new THREE.Vector3(-0.22, 0.02, -1.94),
        new THREE.Vector3(2.2, 0.022, -2.18),
        new THREE.Vector3(kx - 0.35, 0.025, kz + 0.15),
      ],
      0.02,
      0.014,
      202
    );
  }, []);
  const travelGeo = useMemo(
    () => new THREE.TubeGeometry(travelCurve, 180, 0.011, 5, false),
    [travelCurve]
  );

  // Scalloped decorative crochet trim around book covers
  const coverTrimGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const w = 0.46;
    const h = 0.62;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const p = t < 0.33
        ? new THREE.Vector3(THREE.MathUtils.lerp(0, w, t / 0.33), 0.022, -h * 0.5)
        : t < 0.66
        ? new THREE.Vector3(w, 0.022, THREE.MathUtils.lerp(-h * 0.5, h * 0.5, (t - 0.33) / 0.33))
        : new THREE.Vector3(THREE.MathUtils.lerp(w, 0, (t - 0.66) / 0.34), 0.022, h * 0.5);
      pts.push(p);
    }
    return new THREE.TubeGeometry(createChainStitchCurve(pts, 0.014, 0.012, 33), 90, 0.009, 5, false);
  }, []);

  // Pressed crochet flower accent on the open book corner
  const pressedFlowerGeo = useMemo(() => {
    const c = createCrochetPetalCurve(0.2, 0.004, 0.055, 0.035, 0.12, 0.01, 44);
    return new THREE.TubeGeometry(c, 22, 0.005, 4, false);
  }, []);

  // Instanced crochet grid forming the book's cover base stitch-by-stitch
  const stitchUnitGeo = useMemo(
    () => createSingleCrochetStitchGeometry(0.052, 0.036, 0.011, 10, 4),
    []
  );
  const gridCols = 8;
  const gridRows = 10;
  const totalGridStitches = gridCols * gridRows;

  // Textures for 5 front pages + 5 secret backside pages
  const pageTextures = useMemo(() => {
    return BOOK_PAGES.map((pg) => ({
      front: createEmbroideredPageTexture(pg.line, pg.motif, false, photoImgRef.current),
      back: createEmbroideredPageTexture(pg.secretNote, pg.motif, true),
    }));
  }, []);

  // Update page 5 texture dynamically if user uploads a custom photo
  useEffect(() => {
    if (!bookPhotoUrl) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      photoImgRef.current = img;
      const newTex = createEmbroideredPageTexture(
        BOOK_PAGES[4].line,
        "photo",
        false,
        img
      );
      pageTextures[4].front.dispose();
      pageTextures[4].front = newTex;
    };
    img.src = bookPhotoUrl;
  }, [bookPhotoUrl, pageTextures]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const _pt = useMemo(() => new THREE.Vector3(), []);
  const _tan = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const rt = runtimeRef.current;
    const p = rt.progress;
    const t = clock.getElapsedTime();
    const [kx, , kz] = SCENE_ANCHORS.book;

    // 1. Impossible thread travels from bouquet to book
    const travelP = rangeProgress(p, 0.25, 0.282);
    applyTubeProgress(travelGeo, travelP);

    // 2. Book cover stitch grid builds stitch-by-stitch (0.280 -> 0.312)
    const gridBuild = rangeProgress(p, 0.28, 0.312);
    if (gridInstRef.current) {
      const activeCount = Math.floor(gridBuild * totalGridStitches);
      for (let i = 0; i < totalGridStitches; i++) {
        const row = Math.floor(i / gridCols);
        const col = i % gridCols;
        const x = (col / (gridCols - 1)) * 0.42 + 0.02;
        const z = (row / (gridRows - 1) - 0.5) * 0.56;
        if (i < activeCount) {
          dummy.position.set(x, 0.014, z);
          dummy.rotation.set(Math.PI * 0.5, 0, 0);
          dummy.scale.setScalar(1);
        } else {
          dummy.position.set(x, -10, z);
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        gridInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      gridInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Scalloped edges & textile emergence
    const trimP = rangeProgress(p, 0.295, 0.322);
    applyTubeProgress(coverTrimGeo, trimP);

    // 3. Book floats upward & opens smoothly (0.315 -> 0.340)
    const floatUp = smoothstep(0.312, 0.338, p);
    const openAmt = smoothstep(0.316, 0.342, p);

    if (bookGroupRef.current) {
      bookGroupRef.current.position.set(
        kx,
        0.02 + floatUp * 0.26 + Math.sin(t * 1.1) * 0.015 * floatUp,
        kz
      );
      bookGroupRef.current.rotation.set(floatUp * 0.42, 0, 0);
      bookGroupRef.current.visible = p >= 0.278;
    }

    if (leftCoverPivotRef.current && rightCoverPivotRef.current) {
      // Closed: left cover lies on top (+PI rotation over spine), opens smoothly to -0.14 rad
      leftCoverPivotRef.current.rotation.z = THREE.MathUtils.lerp(Math.PI * 0.98, 0.16, openAmt);
      rightCoverPivotRef.current.rotation.z = THREE.MathUtils.lerp(0, -0.16, openAmt);
    }

    // 4. Turn 5 cream textile pages sequentially from 0.340 -> 0.425
    BOOK_PAGES.forEach((_, idx) => {
      const leaf = pageRefs.current[idx];
      if (!leaf) return;
      const pageStart = 0.342 + idx * 0.016;
      const pageEnd = pageStart + 0.014;
      const turnT = smoothstep(pageStart, pageEnd, p);
      // Resting stack on right -> flips cleanly across to left
      const startAngle = -0.12 + idx * 0.012;
      const endAngle = Math.PI - 0.14 - (4 - idx) * 0.012;
      const angle = THREE.MathUtils.lerp(startAngle, endAngle, turnT);
      leaf.rotation.z = angle;
      leaf.visible = openAmt > 0.15;
    });

    // 5. Update active stitch anchor during Act 3 (0.250 -> 0.430)
    if (p >= 0.25 && p < 0.282) {
      rt.hookMode = "crocheting";
      travelCurve.getPointAt(travelP, _pt);
      travelCurve.getTangentAt(travelP, _tan);
      rt.activeStitchPos.copy(_pt);
      rt.activeStitchTangent.copy(_tan);
      rt.activeYarnColor = PALETTE.dustyRose;
    } else if (p >= 0.282 && p < 0.335) {
      rt.hookMode = "crocheting";
      const idx = Math.min(totalGridStitches - 1, Math.floor(gridBuild * totalGridStitches));
      const row = Math.floor(idx / gridCols);
      const col = idx % gridCols;
      rt.activeStitchPos.set(
        kx + (col / (gridCols - 1)) * 0.42 + 0.02,
        0.03 + floatUp * 0.26,
        kz + (row / (gridRows - 1) - 0.5) * 0.56
      );
      rt.activeYarnColor = trimP > 0.4 ? PALETTE.dustyRose : PALETTE.warmBerry;
    } else if (p >= 0.335 && p < 0.43) {
      rt.hookMode = "crocheting";
      const pageProg = rangeProgress(p, 0.335, 0.43);
      rt.activeStitchPos.set(
        kx + Math.cos(pageProg * Math.PI * 5) * 0.18,
        0.34,
        kz + Math.sin(pageProg * Math.PI * 3) * 0.18
      );
      rt.activeYarnColor = PALETTE.vanillaCream;
    }
  });

  return (
    <group>
      {/* Impossible thread from bouquet to book */}
      <mesh geometry={travelGeo} material={dustyRoseMat} castShadow receiveShadow />

      {/* Crochet Book anchored at SCENE_ANCHORS.book */}
      <group ref={bookGroupRef} position={SCENE_ANCHORS.book} visible={false}>
        {/* Ribbed Crochet Spine */}
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={berryMat} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.62, 12]} />
        </mesh>

        {/* Right Cover (with stitched instanced grid + scalloped border) */}
        <group ref={rightCoverPivotRef} position={[0.02, 0.01, 0]}>
          <instancedMesh
            ref={gridInstRef}
            args={[stitchUnitGeo, berryMat, totalGridStitches]}
            castShadow
          />
          <mesh geometry={coverTrimGeo} material={dustyRoseMat} castShadow />
          {/* Soft textile backing plate */}
          <mesh position={[0.23, 0.008, 0]} material={berryMat} receiveShadow>
            <boxGeometry args={[0.45, 0.014, 0.6]} />
          </mesh>
        </group>

        {/* Left Cover */}
        <group ref={leftCoverPivotRef} position={[-0.02, 0.01, 0]}>
          <group scale={[-1, 1, 1]}>
            <mesh geometry={coverTrimGeo} material={dustyRoseMat} castShadow />
            <mesh position={[0.23, 0.008, 0]} material={berryMat} receiveShadow>
              <boxGeometry args={[0.45, 0.014, 0.6]} />
            </mesh>
          </group>
        </group>

        {/* 5 Cream Textile Turning Pages */}
        {BOOK_PAGES.map((_, idx) => (
          <group
            key={idx}
            ref={(el) => {
              pageRefs.current[idx] = el;
            }}
            position={[0, 0.028 + (4 - idx) * 0.003, 0]}
          >
            {/* Front embroidered page */}
            <mesh position={[0.215, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.4, 0.54]} />
              <meshStandardMaterial
                map={pageTextures[idx].front}
                roughness={0.94}
                side={THREE.FrontSide}
              />
            </mesh>
            {/* Underside hidden embroidered note (visible while page turns!) */}
            <mesh position={[0.215, -0.001, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.4, 0.54]} />
              <meshStandardMaterial
                map={pageTextures[idx].back}
                roughness={0.94}
                side={THREE.FrontSide}
              />
            </mesh>
            {/* Pressed miniature 3D crochet flower on the corner of page */}
            <group position={[0.35, 0.008, -0.21]} scale={0.65}>
              {[0, 1, 2, 3, 4].map((pIdx) => (
                <mesh
                  key={pIdx}
                  geometry={pressedFlowerGeo}
                  material={idx % 2 === 0 ? dustyRoseMat : creamMat}
                  rotation={[0, (pIdx / 5) * Math.PI * 2, 0]}
                />
              ))}
              <mesh material={sageMat} position={[0, 0.004, 0.03]}>
                <sphereGeometry args={[0.012, 8, 8]} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};
