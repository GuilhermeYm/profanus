import type { Metadata } from "next";
import { SiteShell } from "./_components/site-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { OG_BASE, twitterFrom } from "@/lib/site";
import { pentestService } from "@/lib/structured-data";
import { Frame } from "@/components/hud/frame";
import { BillingPeriodProvider, PlanComparison } from "./billing";
import { ProposalForm } from "./_components/proposal-form";

const OG_TITLE = "Preços · Profanus";
const OG_DESCRIPTION =
  "Essencial, Contínuo, Operado e Enterprise: alvos, cadência e retenção de evidência. A partir de R$ 99 por mês.";

export const metadata: Metadata = {
  title: "Preços",
  description:
    "Quatro regimes de verificação contínua: Essencial, Contínuo, Operado e Enterprise. Alvos, cadência e retenção de evidência. A partir de R$ 99 por mês.",
  alternates: { canonical: "/precos" },
  openGraph: {
    ...OG_BASE,
    title: OG_TITLE,
    description: OG_DESCRIPTION,
    url: "/precos",
  },
  twitter: twitterFrom(OG_TITLE, OG_DESCRIPTION),
};

export default function PrecosPage() {
  return (
    <SiteShell current="precos">
      <JsonLd data={pentestService()} />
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
      </BillingPeriodProvider>
    </SiteShell>
  );
}
