import type { Metadata } from "next";
import { SiteShell } from "./_components/site-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { OG_BASE, twitterFrom } from "@/lib/site";
import { breadcrumbList, faqPage, pentestService } from "@/lib/structured-data";
import { Frame } from "@/components/hud/frame";
import { BillingPeriodProvider, PlanComparison } from "./billing";
import { ProposalForm } from "./_components/proposal-form";

const PAGE_TITLE = "Planos e Preços de Pentest Contínuo (PTaaS)";
const OG_TITLE = `${PAGE_TITLE} · Profanus`;
const DESCRIPTION =
  "Quanto custa um pentest contínuo? Compare os planos Essencial, Contínuo, Operado e Enterprise para sites e APIs. A partir de R$ 99/mês.";

const PRICING_FAQ = [
  {
    question: "Quanto custa um pentest contínuo na Profanus?",
    answer:
      "Os planos públicos começam em R$ 99/mês no Essencial (até 5 alvos, varredura semanal), R$ 199/mês no Contínuo (até 20 alvos, varredura diária) e R$ 899/mês no Operado (até 100 alvos, a cada 6 horas, com operador dedicado). O Enterprise começa em R$ 2.500/mês com escopo e SLA em contrato.",
  },
  {
    question: "Qual a diferença entre scanner de vulnerabilidades e pentest operado?",
    answer:
      "Na Profanus, as varreduras rodam em fases com comprovação de posse do domínio e entregam cada falha com pedido, resposta e hash em relatório .md. No plano Operado, um especialista dedicado revisa os achados críticos e acompanha a correção junto com a sua equipe.",
  },
  {
    question: "Há desconto no pagamento anual?",
    answer:
      "Sim. Nos planos Essencial, Contínuo e Operado, a cobrança anual corresponde a 10 mensalidades (R$ 990/ano, R$ 1.990/ano e R$ 8.990/ano).",
  },
] as const;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/precos" },
  openGraph: {
    ...OG_BASE,
    title: OG_TITLE,
    description: DESCRIPTION,
    url: "/precos",
  },
  twitter: twitterFrom(OG_TITLE, DESCRIPTION),
};

export default function PrecosPage() {
  return (
    <SiteShell current="precos">
      <JsonLd data={pentestService()} />
      <JsonLd
        data={breadcrumbList([
          { name: "Início", path: "/" },
          { name: "Preços", path: "/precos" },
        ])}
      />
      <JsonLd data={faqPage(PRICING_FAQ)} />
      <BillingPeriodProvider>
        <section id="planos" aria-labelledby="precos-title" className="mx-auto max-w-[1344px] px-4 pt-28 pb-13 md:px-5 lg:px-8">
          <h1 id="precos-title" className="font-display text-h2 font-bold uppercase text-alabaster-100">
            Planos e preços
          </h1>
          <div aria-hidden="true" className="crimson-rule mt-4" />
          <PlanComparison heading="h2" />
          <p className="mt-3 max-w-[80ch] font-text text-base leading-6 text-alabaster-300">
            Os prazos de resposta e o nível de serviço são definidos em contrato.
          </p>
        </section>

        <section
          id="proposta"
          aria-labelledby="proposta-title"
          className="border-t border-void-700"
        >
          <div className="mx-auto grid max-w-[1344px] gap-8 px-4 py-13 md:px-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-13 lg:px-8 lg:py-16">
            <div>
              <h2
                id="proposta-title"
                className="text-balance font-display text-h2 uppercase text-alabaster-100"
              >
                Pedir proposta
              </h2>
              <div aria-hidden="true" className="crimson-rule mt-4" />
              <p className="mt-5 max-w-[44ch] text-pretty font-text text-lg leading-7 text-alabaster-300">
                Informe a quantidade de domínios e os dados da empresa. Você poderá revisar a mensagem no WhatsApp antes de enviá-la à equipe de vendas.
              </p>
            </div>
            <Frame header="Pedido" className="min-w-0">
              <div className="p-5">
                <ProposalForm />
              </div>
            </Frame>
          </div>
        </section>

        <section
          id="duvidas-precos"
          aria-labelledby="duvidas-precos-title"
          className="border-t border-void-700"
        >
          <div className="mx-auto max-w-[1344px] px-4 py-13 md:px-5 lg:px-8 lg:py-16">
            <h2
              id="duvidas-precos-title"
              className="text-balance font-display text-h2 uppercase text-alabaster-100"
            >
              Dúvidas sobre planos e preços
            </h2>
            <div aria-hidden="true" className="crimson-rule mt-4" />
            <div className="mt-6 max-w-3xl border-t border-void-700">
              {PRICING_FAQ.map((item) => (
                <details
                  key={item.question}
                  className="group border-b border-void-700"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-text text-base font-medium text-alabaster-100 [&::-webkit-details-marker]:hidden">
                    {item.question}
                  </summary>
                  <p className="max-w-[68ch] pb-5 font-text text-base leading-6 text-alabaster-300">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </BillingPeriodProvider>
    </SiteShell>
  );
}
