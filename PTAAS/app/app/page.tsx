import type { Metadata } from "next";
import "@/components/landing/landing.css";
import { NavDock } from "@/components/site/nav-dock";
import { Hero } from "@/components/landing/hero";
import { ClientsMarquee } from "@/components/landing/clients-marquee";
import { Plans } from "@/components/landing/plans";
import { Faq, QUESTIONS } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { Footer } from "@/components/landing/footer";
import { ScrollProgress } from "@/components/landing/scroll-reveal";
import { JsonLd } from "@/components/seo/json-ld";
import { OG_BASE, twitterFrom } from "@/lib/site";
import { faqPage, organizationGraph } from "@/lib/structured-data";

const HOME_TITLE = "Pentest para Sites e APIs com Prova de Cada Falha · Profanus";
const HOME_DESCRIPTION =
  "Teste de intrusão (pentest) e análise de vulnerabilidades para sites e APIs no Brasil. Relatório de pentest com evidência e hash. A partir de R$ 99/mês.";

export const metadata: Metadata = {
  title: {
    absolute: HOME_TITLE,
  },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    ...OG_BASE,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: "/",
  },
  twitter: twitterFrom(HOME_TITLE, HOME_DESCRIPTION),
};

export default function Home() {
  return (
    <div className="relative isolate bg-void-950 text-alabaster-100">
      <JsonLd data={organizationGraph()} />
      <JsonLd data={faqPage(QUESTIONS)} />
      <ScrollProgress />
      <NavDock />
      <div className="mx-auto max-w-[1440px] border-x border-void-700">
        <main id="conteudo" className="overflow-x-clip">
          <Hero />
          <ClientsMarquee />
          <Plans />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </div>
  );
}
