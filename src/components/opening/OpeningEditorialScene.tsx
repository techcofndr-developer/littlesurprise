"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HybridSequenceCanvas } from "@/hybrid/HybridSequenceCanvas";
import { OPENING_HERO_ASSET } from "@/hybrid/assetRegistry";

export const OpeningEditorialScene: React.FC = () => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [openingProgress, setOpeningProgress] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = scrollContainerRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.6,
      onUpdate: (self) => {
        setOpeningProgress(self.progress);
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  return (
    <div ref={scrollContainerRef} className="relative min-h-[135vh] w-full linen-backdrop">
      <section className="sticky top-0 flex min-h-screen w-full items-center">
        <div className="mx-auto flex w-full max-w-[1380px] flex-col justify-center gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:min-h-screen lg:flex-row lg:items-center lg:gap-8 lg:px-16 lg:py-0 xl:px-24">
          {/* Left 40% (Desktop) / Top Editorial Block (Mobile) */}
          <div className="z-10 flex w-full flex-col justify-center lg:w-[40%] lg:pr-6">
            <p className="font-sans text-[11px] font-medium uppercase tracking-[0.26em] text-[#7A4D5F] sm:text-xs">
              A LITTLE SOMETHING FOR YOU
            </p>

            <h1 className="mt-4 font-serif text-[2.95rem] font-normal leading-[1.03] tracking-[-0.02em] text-[#361B28] sm:text-[3.85rem] lg:mt-6 lg:text-[4.45rem] xl:text-[4.95rem]">
              Hey, my love.
            </h1>

            <div className="mt-4 max-w-[32ch] space-y-1.5 font-sans text-[15.5px] font-normal leading-[1.68] text-[#52303F] sm:text-[17px] lg:mt-7">
              <p>I started making something for you.</p>
              <p>But you&apos;ll have to help me finish it.</p>
            </div>

            {/* Delicate Scroll Indicator */}
            <div className="mt-7 flex items-center gap-3.5 lg:mt-14">
              <span
                aria-hidden="true"
                className="relative flex h-8 w-px items-start justify-center bg-[#C9A0AE]/55"
              >
                <span className="scroll-hairline h-5 w-px bg-[#6D4153]" />
              </span>
              <span className="font-sans text-xs font-normal tracking-[0.04em] text-[#6D4153]">
                Scroll slowly. There&apos;s no rush.
              </span>
            </div>
          </div>

          {/* Right 60% (Desktop) / Stacked Artwork Stage (Mobile) */}
          <div className="relative flex w-full items-center justify-center lg:w-[60%]">
            <div className="relative h-[44vh] min-h-[290px] max-h-[420px] w-full max-w-[440px] lg:h-[82vh] lg:min-h-[520px] lg:max-h-[760px] lg:max-w-none">
              <HybridSequenceCanvas
                asset={OPENING_HERO_ASSET}
                progress={openingProgress}
                featherMode="radial"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
