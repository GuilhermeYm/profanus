import Link from "next/link";
import { GsapButtonContent } from "@/components/ui/button-motion";

export function FinalCta() {
  return (
    <section
      id="pedido"
      aria-labelledby="pedido-title"
      className="hero-stage landing-section relative border-t-2 border-t-ember bg-void-900 px-4 md:px-5 lg:px-8"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-6 border border-void-600 bg-void-950/90 p-6 sm:p-8 md:flex-row md:items-center lg:p-10">
        <div className="min-w-0">
          <h2 id="pedido-title" className="text-balance font-display text-h2 font-bold uppercase text-alabaster-100">
            Comece pelo seu domínio
          </h2>
          <div aria-hidden="true" className="crimson-rule mt-3 max-w-64" />
          <p className="mt-4 max-w-[54ch] text-pretty font-text text-lg text-alabaster-200">
            Crie sua conta sem cartão. Você só paga após confirmar a posse do domínio.
          </p>
        </div>
        <Link
          href="/registro"
          data-magnetic="strong"
          className="pf-btn pf-btn-primary cta-chamfer inline-flex h-13 w-full shrink-0 items-center justify-center gap-5 bg-ember px-7 font-mono text-body font-semibold uppercase text-on-ember active:bg-blood active:text-on-blood md:w-auto"
        >
          <GsapButtonContent label="Criar conta" icon="right" iconSize={18} />
        </Link>
      </div>
    </section>
  );
}
