import { PLANS, planPriceLabel } from "@/app/precos/plans";
import { GsapButtonContent } from "@/components/ui/button-motion";
import Link from "next/link";
import { EvidenceDossier } from "./evidence-dossier";
import { HeroGlobe } from "./hero-globe";
import { HeroHeadline } from "./hero-headline";

const STEPS = [
  {
    code: "01",
    title: "Escolha o plano",
    body: "Crie sua conta, informe o domínio e escolha a frequência das varreduras.",
  },
  {
    code: "02",
    title: "Confirme o domínio",
    body: "Use um registro TXT no DNS ou arquivo em /.well-known para comprovar a posse antes de qualquer pedido sair.",
  },
  {
    code: "03",
    title: "Receba a prova assinada",
    body: "Veja cada falha confirmada com requisição, resposta, orientação de correção e hash SHA-256 em Markdown (.md).",
  },
] as const;

export function Hero() {
  const entry = PLANS.find((plan) => plan.code === "essencial");

  return (
    <>
      <section
        aria-labelledby="hero-title"
        className="hero-stage relative overflow-hidden border-b border-void-700 px-4 pt-16 md:px-5 lg:px-8"
      >
        <div className="hero-layout relative mx-auto max-w-[1280px]">
          <div className="relative z-10 min-w-0">
            <p className="inline-flex items-center gap-2.5 border border-void-600 bg-void-900 px-3 py-1.5 font-mono text-micro uppercase tracking-[0.08em] text-alabaster-200">
              <span aria-hidden="true" className="size-2 bg-ember" />
              Pentest operado sob autorização
            </p>
            <HeroHeadline />
            <p className="mt-6 max-w-[36rem] text-balance font-text text-lg leading-relaxed text-alabaster-200">
              Um especialista testa seu site ou API com sua autorização.
              Você recebe um relatório com evidências e orientações para corrigir cada falha.
            </p>
            <div className="mt-8 flex flex-col gap-4 font-mono text-body font-semibold uppercase min-[769px]:flex-row">
              <Link
                href="/registro"
                data-magnetic="strong"
                className="pf-btn pf-btn-primary cta-chamfer inline-flex h-13 w-full items-center justify-center gap-5 bg-ember px-6 text-on-ember active:bg-blood active:text-on-blood min-[769px]:w-auto"
              >
                <GsapButtonContent label="Criar conta" icon="right" iconSize={18} />
              </Link>
              <a
                href="#planos"
                data-magnetic="strong"
                className="pf-btn pf-btn-outline inline-flex h-13 w-full items-center justify-center gap-5 border border-void-600 bg-void-900/90 px-6 text-alabaster-100 hover-fine:border-ember min-[769px]:w-auto"
              >
                <GsapButtonContent label="Ver planos" icon="down" iconSize={16} />
              </a>
            </div>

            <dl className="mt-8 grid grid-cols-1 gap-3 border-t border-void-700 pt-5 sm:grid-cols-3">
              <div className="min-w-0">
                <dt className="font-mono text-micro uppercase text-alabaster-400">Entrada</dt>
                <dd className="mt-1 font-mono text-[13px] font-semibold text-alabaster-100 tabular-nums">
                  {entry ? `A partir de ${planPriceLabel(entry)}` : "Cadastro sem cartão"}
                </dd>
                <dd className="font-text text-xs text-alabaster-300">Cadastro sem cartão</dd>
              </div>
              <div className="min-w-0 border-void-700 sm:border-l sm:pl-4">
                <dt className="font-mono text-micro uppercase text-alabaster-400">Autorização</dt>
                <dd className="mt-1 font-mono text-[13px] font-semibold text-alabaster-100">
                  Posse por DNS ou HTTP
                </dd>
                <dd className="font-text text-xs text-alabaster-300">Obrigatória antes do teste</dd>
              </div>
              <div className="min-w-0 border-void-700 sm:border-l sm:pl-4">
                <dt className="font-mono text-micro uppercase text-alabaster-400">Entrega</dt>
                <dd className="mt-1 font-mono text-[13px] font-semibold text-alabaster-100">
                  Relatório .md + SHA-256
                </dd>
                <dd className="font-text text-xs text-alabaster-300">Pedido, resposta e correção</dd>
              </div>
            </dl>
          </div>

          {/* Globo interativo 3D com contornos de domínio público do Natural Earth. */}
          <HeroGlobe />
        </div>
      </section>

      <section
        id="como-funciona"
        aria-labelledby="etapas-title"
        className="border-b border-void-700 bg-void-900 px-4 md:px-5 lg:px-8"
      >
        <div className="mx-auto max-w-[1280px] py-12 lg:py-16">
          <h2 id="etapas-title" className="font-display text-h2 font-bold uppercase text-alabaster-100">
            Como funciona
          </h2>
          <div aria-hidden="true" className="crimson-rule mt-4" />

          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
            <ol className="divide-y divide-void-700 border border-void-700 bg-void-950 lg:col-span-5">
              {STEPS.map((step) => (
                <li key={step.title} className="flex gap-4 p-5 sm:p-6">
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center border border-ember/40 bg-ember-wash font-mono text-micro font-bold tabular-nums text-ember-text"
                  >
                    {step.code}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-bold uppercase text-alabaster-100">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-[44ch] text-pretty font-text text-base leading-6 text-alabaster-300">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="min-w-0 lg:col-span-7">
              <EvidenceDossier />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
