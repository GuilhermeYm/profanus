"use client";

import type { CSSProperties, ReactNode } from "react";

export interface GlareHoverProps {
  children?: ReactNode;
  glareColor?: string;
  glareOpacity?: number;
  glareAngle?: number;
  glareSize?: number;
  transitionDuration?: number;
  playOnce?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * React Bits (Free) — GlareHover.
 * Varredura especular diagonal sobre a superfície no hover, sem deslocamento magnético.
 */
export default function GlareHover({
  children,
  glareColor = "#fff2e8",
  glareOpacity = 0.28,
  glareAngle = -35,
  glareSize = 220,
  transitionDuration = 620,
  playOnce = false,
  className = "",
  style,
}: GlareHoverProps) {
  const vars = {
    "--rb-glare-color": glareColor,
    "--rb-glare-opacity": String(glareOpacity),
    "--rb-glare-angle": `${glareAngle}deg`,
    "--rb-glare-size": `${glareSize}%`,
    "--rb-glare-duration": `${transitionDuration}ms`,
  } as CSSProperties;

  return (
    <span
      className={`rb-glare-wrap ${playOnce ? "rb-glare-once" : ""} ${className}`.trim()}
      style={{ ...vars, ...style }}
    >
      <span aria-hidden="true" className="rb-glare-sheen" />
      {children}
    </span>
  );
}
