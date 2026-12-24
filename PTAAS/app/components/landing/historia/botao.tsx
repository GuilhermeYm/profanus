import type { Route } from "next";
import Link from "next/link";
import { GsapButtonContent, type RelayIconKind } from "@/components/ui/button-motion";

const TIPOS = {
  cheio: "pf-btn-primary cta-chamfer bg-ember text-on-ember active:bg-blood active:text-on-blood",
  linha: "pf-btn-outline border border-void-600 bg-void-900/90 text-alabaster-100 hover-fine:border-ember",
} as const;

export interface BotaoProps {
  href: Route | `#${string}`;
  texto: string;
  tipo?: keyof typeof TIPOS;
  icone?: RelayIconKind;
  className?: string;
}

/** O botão de sempre do site (`pf-btn`), com as medidas usadas na home. */
export function Botao({ href, texto, tipo = "cheio", icone = "right", className = "" }: BotaoProps) {
  const classes = `pf-btn ${TIPOS[tipo]} inline-flex h-13 items-center justify-center gap-5 px-6 font-mono text-body font-semibold uppercase ${className}`;
  const conteudo = <GsapButtonContent label={texto} icon={icone} iconSize={icone === "right" ? 18 : 16} />;
  return href.startsWith("#") ? (
    <a href={href} className={classes}>
      {conteudo}
    </a>
  ) : (
    <Link href={href as Route} className={classes}>
      {conteudo}
    </Link>
  );
}
