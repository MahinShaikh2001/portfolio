"use client";

import { motion, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/prefs";

const spring = { stiffness: 94, damping: 22, mass: 0.65 };
const glints = [[44, 72], [53, 35], [62, 58], [71, 73], [76, 24], [85, 49], [92, 29], [94, 67]];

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
      x.set(((event.clientX - box.left) / box.width - 0.5) * 58);
      y.set(((event.clientY - box.top) / box.height - 0.5) * 32);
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
        <Image src="/images/kinetic-aluminum.webp" alt="" fill preload sizes="100vw" />
      </motion.div>
      <motion.div className="hero-artwork-light" style={{ x: lightX, y: lightY }}>
        <div />
      </motion.div>
      <div className="hero-atmosphere">
        <div className="hero-light-sweep" />
        {glints.map(([left, top], index) => (
          <i key={left} style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${index * 0.11}s` }} />
        ))}
      </div>
    </div>
  );
}
