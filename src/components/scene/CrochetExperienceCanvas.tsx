"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PersonalizationConfig, clamp01 } from "@/lib/experienceConfig";
import {
  MasterStitchRuntime,
  evaluateCameraRig,
} from "@/lib/masterTimeline";
import { StudioEnvironment } from "./StudioEnvironment";
import { WorkingYarnAndHook } from "./WorkingYarnAndHook";
import { Act1And2Bouquet } from "./Act1And2Bouquet";
import { Act3CrochetBook } from "./Act3CrochetBook";
import { Act4And5UsAndBlanket } from "./Act4And5UsAndBlanket";
import { Act6And7HeartTapestryAndSecret } from "./Act6And7HeartTapestryAndSecret";

interface CrochetExperienceCanvasProps {
  runtimeRef: React.MutableRefObject<MasterStitchRuntime>;
  config: PersonalizationConfig;
  reducedMotion: boolean;
  isMobile: boolean;
  letterOpen: boolean;
  onOpenLetter: () => void;
  onTriggerHug: () => void;
  onProgressStep: (progress: number) => void;
}

const CameraRigAndTimelineSync: React.FC<{
  runtimeRef: React.MutableRefObject<MasterStitchRuntime>;
  reducedMotion: boolean;
  onProgressStep: (progress: number) => void;
}> = ({ runtimeRef, reducedMotion, onProgressStep }) => {
  const { camera, size } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const currentLook = useRef(new THREE.Vector3(-5.32, 0.22, -3.02));
  const lastReportedRef = useRef(-1);

  useFrame(({ clock }, delta) => {
    const rt = runtimeRef.current;
    const damp = reducedMotion ? 1 : 1 - Math.exp(-8.5 * Math.min(delta, 0.05));
    const prev = rt.progress;
    rt.progress = THREE.MathUtils.lerp(rt.progress, clamp01(rt.rawProgress), damp);
    rt.velocity = (rt.progress - prev) / Math.max(0.001, delta);

    const isPortraitMobile = size.width < size.height && size.width < 768;
    const targetFov = evaluateCameraRig(rt.progress, desiredPos, desiredLook, isPortraitMobile);

    // Subtle macro breathing sway
    if (!reducedMotion) {
      const t = clock.getElapsedTime();
      desiredPos.x += Math.sin(t * 0.45) * 0.012;
      desiredPos.y += Math.cos(t * 0.38) * 0.008;
    }

    camera.position.lerp(desiredPos, reducedMotion ? 1 : 0.14);
    currentLook.current.lerp(desiredLook, reducedMotion ? 1 : 0.14);
    camera.lookAt(currentLook.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.12);
      camera.updateProjectionMatrix();
    }

    // Throttle React overlay progress notifications cleanly
    if (Math.abs(rt.progress - lastReportedRef.current) > 0.0025) {
      lastReportedRef.current = rt.progress;
      onProgressStep(rt.progress);
    }
  });

  return null;
};

export const CrochetExperienceCanvas: React.FC<CrochetExperienceCanvasProps> = ({
  runtimeRef,
  config,
  reducedMotion,
  isMobile,
  letterOpen,
  onOpenLetter,
  onTriggerHug,
  onProgressStep,
}) => {
  return (
    <div className="fixed inset-0 z-0 h-screen w-screen overflow-hidden">
      <Canvas
        shadows
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        camera={{ position: [-4.72, 0.56, -2.28], fov: 36, near: 0.08, far: 90 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
      >
        <CameraRigAndTimelineSync
          runtimeRef={runtimeRef}
          reducedMotion={reducedMotion}
          onProgressStep={onProgressStep}
        />

        <StudioEnvironment
          runtimeRef={runtimeRef}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
        />

        <WorkingYarnAndHook runtimeRef={runtimeRef} isMobile={isMobile} />

        <Act1And2Bouquet
          runtimeRef={runtimeRef}
          girlfriendInitial={config.girlfriendInitial}
        />

        <Act3CrochetBook
          runtimeRef={runtimeRef}
          bookPhotoUrl={config.bookPhotoUrl}
        />

        <Act4And5UsAndBlanket
          runtimeRef={runtimeRef}
          config={config}
          onTriggerHug={onTriggerHug}
        />

        <Act6And7HeartTapestryAndSecret
          runtimeRef={runtimeRef}
          letterOpen={letterOpen}
          onOpenLetter={onOpenLetter}
          isMobile={isMobile}
        />
      </Canvas>
    </div>
  );
};
