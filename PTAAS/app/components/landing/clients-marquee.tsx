import { ClientsCarousel } from "@/components/landing/clients-carousel";
import { SectionShell } from "@/components/landing/section-shell";

export function ClientsMarquee() {
  return (
    <SectionShell id="clientes" titleId="clients-title" className="border-t border-void-700 bg-void-950">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h2 id="clients-title" className="font-display text-h2 font-bold uppercase text-alabaster-100">
          Nossos primeiros clientes
        </h2>
        <p className="max-w-[44ch] font-text text-base text-alabaster-300">
          Superfícies reais verificadas com autorização expressa.
        </p>
      </div>
      <div aria-hidden="true" className="crimson-rule mt-4" />
      <ClientsCarousel />
    </SectionShell>
  );
}
