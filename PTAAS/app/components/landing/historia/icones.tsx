const TRACOS = {
  seta: "M2 8h11.5M9 3.5 13.5 8 9 12.5",
  volta: "M14 8H2.5M7 3.5 2.5 8 7 12.5",
  baixo: "M8 2v11.5M3.5 9 8 13.5 12.5 9",
  fora: "M4 12 12 4M5.5 4H12v6.5",
  mais: "M8 3v10M3 8h10",
  visto: "m2.5 8.5 3.5 3.5 7.5-8",
  pausa: "M5.5 3.5v9M10.5 3.5v9",
  toca: "M4.5 3v10l8-5z",
} as const;

/** Ícones de 16px das seções. Os dos botões vêm de `components/ui/button-motion`. */
export function Icone({ nome, className }: { nome: keyof typeof TRACOS; className?: string | undefined }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill={nome === "toca" ? "currentColor" : "none"}
      stroke={nome === "toca" ? "none" : "currentColor"}
      strokeWidth={nome === "pausa" ? 2 : 1.5}
      className={className}
    >
      <path d={TRACOS[nome]} />
    </svg>
  );
}
