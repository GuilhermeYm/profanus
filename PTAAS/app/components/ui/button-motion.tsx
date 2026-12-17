import type { ReactNode } from "react";

export type RelayIconKind = "right" | "down" | "up-right" | "enter";

export function RelayIcon({
  kind,
  size = 18,
  className = "",
}: {
  kind: RelayIconKind;
  size?: number;
  className?: string;
}) {
  if (kind === "enter") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className={`shrink-0 ${className}`}
      >
        <path d="M11 3h6v14h-6" />
        <path className="pf-enter-arrow" d="M2 10h10m-4-4 4 4-4 4" />
      </svg>
    );
  }

  const meta =
    kind === "down"
      ? { track: "pf-relay-down", viewBox: "0 0 16 16", d: "M8 1v13m-6-6 6 6 6-6", sw: 1.6 }
      : kind === "up-right"
        ? { track: "pf-relay-diag", viewBox: "0 0 16 16", d: "M4 12 12 4M5.5 4H12v6.5", sw: 1.7 }
        : { track: "pf-relay-right", viewBox: "0 0 20 20", d: "M2 10h15m-7-7 7 7-7 7", sw: 1.8 };

  return (
    <span
      aria-hidden="true"
      className={`pf-relay ${meta.track} ${className}`}
      style={{ width: size, height: size }}
    >
      <span className="pf-relay-a inline-grid place-items-center">
        <svg
          aria-hidden="true"
          viewBox={meta.viewBox}
          width={size}
          height={size}
          fill="none"
          stroke="currentColor"
          strokeWidth={meta.sw}
        >
          <path d={meta.d} />
        </svg>
      </span>
      <span className="pf-relay-b inline-grid place-items-center">
        <svg
          aria-hidden="true"
          viewBox={meta.viewBox}
          width={size}
          height={size}
          fill="none"
          stroke="currentColor"
          strokeWidth={meta.sw}
        >
          <path d={meta.d} />
        </svg>
      </span>
    </span>
  );
}

/**
 * Estrutura interna padrão dos botões com animações gratuitas do React Bits
 * (sem efeito magnético):
 * - `.rb-star-top` / `.rb-star-bottom`: StarBorder percorrendo as bordas.
 * - `.rb-glare-sheen`: GlareHover diagonal no hover.
 * - `.rb-decrypt-label`: DecryptedText sequencial no hover + RelayIcon CSS.
 */
export function ReactBitsButtonContent({
  label,
  icon,
  iconSize = 18,
  iconClassName = "",
}: {
  label: string;
  icon?: RelayIconKind;
  iconSize?: number;
  iconClassName?: string;
}) {
  return (
    <>
      <span aria-hidden="true" className="rb-star-top" />
      <span aria-hidden="true" className="rb-star-bottom" />
      <span aria-hidden="true" className="rb-glare-sheen" />
      <span className="rb-btn-inner">
        <span className="rb-decrypt-label" data-rb-text={label}>
          {label}
        </span>
        {icon ? <RelayIcon kind={icon} size={iconSize} className={iconClassName} /> : null}
      </span>
    </>
  );
}

/** Variante para botões só com ícone (ex.: controles de carrossel). */
export function ReactBitsIconButtonContent({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden="true" className="rb-star-top" />
      <span aria-hidden="true" className="rb-star-bottom" />
      <span aria-hidden="true" className="rb-glare-sheen" />
      <span className="rb-btn-inner">{children}</span>
    </>
  );
}

export { ReactBitsButtonContent as GsapButtonContent, ReactBitsIconButtonContent as GsapIconButtonContent };
