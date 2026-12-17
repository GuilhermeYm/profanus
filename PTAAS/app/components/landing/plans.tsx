import { BillingPeriodProvider, PlanComparison } from "@/app/precos/billing";
import { SectionShell } from "./section-shell";

export function Plans() {
  return (
    <SectionShell id="planos" titleId="planos-title" className="border-t border-void-700 bg-void-900">
      <h2 id="planos-title" className="font-display text-h2 font-bold uppercase text-alabaster-100">
        Planos e preços
      </h2>
      <div aria-hidden="true" className="crimson-rule mt-4" />
      <BillingPeriodProvider>
        <PlanComparison heading="h3" />
      </BillingPeriodProvider>
    </SectionShell>
  );
}
