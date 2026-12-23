"use client";

import Image, { type ImageProps } from "next/image";
import { useInView } from "motion/react";
import { useRef } from "react";
import { useReducedMotion } from "@/lib/prefs";

/** Continuous, gentle movement only while artwork is on screen. */
export function MotionImage({ alt, className = "", ...props }: ImageProps) {
  const image = useRef<HTMLImageElement>(null);
  const visible = useInView(image, { amount: .2 });
  const reduced = useReducedMotion();
  return <Image ref={image} {...props} alt={alt} className={`motion-cover-image ${className}`} data-ambient={visible && !reduced ? "true" : "false"} />;
}
