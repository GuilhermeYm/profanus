import type { ButtonHTMLAttributes, ReactNode } from "react";
import { RelayIcon } from "@/components/ui/button-motion";

interface AuthSubmitProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  pending: boolean;
  children: ReactNode;
}

/**
 * CTA primária dos ecrãs de entrada: ember sólido com flair radial GSAP,
 * texto rolante 3D quando rótulo é string, e cursor "_" enquanto espera (aria-busy).
 */
export function AuthSubmit({
  pending,
  children,
  className = "",
  disabled,
  ...props
}: AuthSubmitProps) {
  const isLabel = typeof children === "string";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={[
        "pf-btn pf-btn-primary cta-chamfer inline-flex h-11 w-full items-center justify-center gap-2.5 border border-ember",
        "bg-ember font-mono text-micro font-semibold uppercase text-on-ember",
        "active:bg-blood active:text-on-blood",
        "disabled:cursor-not-allowed disabled:border-void-700 disabled:bg-void-850 disabled:text-alabaster-400",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <span aria-hidden="true" className="gsap-btn-flair" />
      <span className="gsap-btn-inner">
        {isLabel ? (
          <span className="gsap-roll-mask">
            <span className="gsap-roll-a">{children}</span>
            <span aria-hidden="true" className="gsap-roll-b">
              {children}
            </span>
          </span>
        ) : (
          children
        )}
        {pending ? (
          <span aria-hidden="true" className="cursor-blink" />
        ) : (
          <RelayIcon kind="right" size={15} />
        )}
      </span>
    </button>
  );
}
