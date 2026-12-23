"use client";

import { motion, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setMotion, useReducedMotion } from "@/lib/prefs";
import { NeuralCore } from "./NeuralCore";

const spring = { stiffness: 94, damping: 22, mass: 0.65 };

export function HeroArtwork() {
  const artwork = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [shape, setShape] = useState<"network" | "inference">("network");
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
    <div ref={artwork} className="hero-art" data-theme="dark">
      <motion.div className="hero-artwork-layer" style={{ x, y }}>
        <NeuralCore mode={shape} />
      </motion.div>
      <motion.div aria-hidden className="hero-artwork-light" style={{ x: lightX, y: lightY }}>
        <div />
      </motion.div>
      <div className="hero-atmosphere" aria-hidden>
        <div className="hero-light-sweep" />
      </div>
      <div className="hero-scene-tools">
        <div className="hero-shape-switch" role="group" aria-label="Neural visualisation">
          <button type="button" aria-pressed={shape === "network"} onClick={() => setShape("network")}>Neural network</button>
          <button type="button" aria-pressed={shape === "inference"} onClick={() => setShape("inference")}>Inference flow</button>
        </div>
        <button type="button" className="hero-motion-toggle" onClick={() => setMotion(reduced ? "full" : "reduced")}>{reduced ? "Play animation" : "Pause animation"}</button>
      </div>
      <div className="neural-scene-caption" aria-hidden>
        <span className="neural-crosshair">+</span>
        <span>{shape === "network" ? "Graph topology" : "Input / hidden / output"}</span>
        <span className="neural-crosshair">+</span>
      </div>
      <div className="hero-art-caption"><div><span className="hero-art-label">Interactive visualisation</span><p>{shape === "network" ? "Neural connectivity" : "Signal propagation"}</p></div><Link href="/lab" className="hero-art-link">Explore demos <span aria-hidden>↗</span></Link></div>
    </div>
  );
}
