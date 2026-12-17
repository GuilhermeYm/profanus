"use client";

import type { ComponentPropsWithoutRef, CSSProperties, ElementType, ReactNode } from "react";

export type StarBorderProps<T extends ElementType = "button"> = {
  as?: T;
  className?: string;
  color?: string;
  speed?: string;
  thickness?: number;
  children?: ReactNode;
  style?: CSSProperties;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "color" | "style" | "children">;

/**
 * React Bits (Free) — StarBorder.
 * Dois pontos luminosos percorrem as bordas superior e inferior do botão, sem deslocar o elemento.
 */
export default function StarBorder<T extends ElementType = "button">({
  as,
  className = "",
  color = "#ff7a45",
  speed = "4.8s",
  thickness = 1,
  children,
  style,
  ...rest
}: StarBorderProps<T>) {
  const Component = (as ?? "button") as ElementType;
  const vars = {
    "--rb-star-color": color,
    "--rb-star-speed": speed,
    padding: `${thickness}px 0`,
  } as CSSProperties;

  return (
    <Component
      className={`rb-star-border ${className}`.trim()}
      style={{ ...vars, ...style }}
      {...rest}
    >
      <span aria-hidden="true" className="rb-star-bottom" />
      <span aria-hidden="true" className="rb-star-top" />
      <span className="rb-star-inner">{children}</span>
    </Component>
  );
}
