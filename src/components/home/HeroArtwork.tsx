"use client";

import { motion, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/prefs";

const spring = { stiffness: 94, damping: 22, mass: 0.65 };

export function HeroArtwork() {
  const artwork = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  const lightX = useTransform(x, (value) => value * 3.5);
  const lightY = useTransform(y, (value) => value * 3.5);

  useEffect(() => {
    const hero = artwork.current?.closest("section");
    if (!hero || reduced) {
      x.jump(0);
      y.jump(0);
      return;
    }

    const follow = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = hero.getBoundingClientRect();
      x.set(((event.clientX - box.left) / box.width - 0.5) * 22);
      y.set(((event.clientY - box.top) / box.height - 0.5) * 16);
    };

    function settle() {
      x.set(0);
      y.set(0);
    }

    hero.addEventListener("pointermove", follow, { passive: true });
    hero.addEventListener("pointerleave", settle);
    return () => {
      hero.removeEventListener("pointermove", follow);
      hero.removeEventListener("pointerleave", settle);
    };
  }, [reduced, x, y]);

  return (
    <div ref={artwork} className="hero-art" aria-hidden="true">
      <motion.div className="hero-artwork-layer" style={{ x, y }}>
        <Image src="/images/blue-studio-hero.webp" alt="" fill preload sizes="(min-width: 860px) 49vw, 92vw" />
      </motion.div>
      <motion.div className="hero-artwork-light" style={{ x: lightX, y: lightY }}>
        <div />
      </motion.div>
      <div className="hero-atmosphere">
        <div className="hero-light-sweep" />
      </div>
    </div>
  );
}
