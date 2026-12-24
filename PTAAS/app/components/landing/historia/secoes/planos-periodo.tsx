"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { BillingPeriodToggle, useBillingPeriod } from "@/app/precos/billing";
import { isBillingPeriod, type BillingPeriod, type PlanCta } from "@/app/precos/plans";
import { Botao, type BotaoProps } from "../botao";

/** A chave Mensal/Anual da página de preços. `falados` é o que o leitor de tela anuncia na troca. */
export function ChavePeriodo({ falados }: { falados: Record<BillingPeriod, string> }) {
  const { period, setPeriod } = useBillingPeriod();
  const chave = useRef<HTMLDivElement>(null);

  // O React não percebe a escolha feita antes de ele chegar, nem a que o navegador devolve ao recarregar.
  useEffect(() => {
    const marcado = chave.current?.querySelector<HTMLInputElement>("input:checked")?.value ?? null;
    if (isBillingPeriod(marcado)) setPeriod(marcado);
  }, [setPeriod]);

  return (
    <div ref={chave} className="planos-chave">
      <BillingPeriodToggle name="periodo-cobranca" />
      <span role="status" className="sr-only">
        {falados[period]}
      </span>
    </div>
  );
}

/** O texto do período escolhido. Os dois ocupam o mesmo lugar: a troca não muda o tamanho do cartão. */
export function NoPeriodo({ mensal, anual }: Record<BillingPeriod, ReactNode>) {
  const { period } = useBillingPeriod();
  return (
    <span className="planos-troca" data-periodo={period}>
      <span>{mensal}</span> <span>{anual}</span>
    </span>
  );
}

type BotaoDoPlanoProps = Record<BillingPeriod, PlanCta> & Pick<BotaoProps, "tipo" | "icone">;

/** O botão do plano. O de vendas leva o período escolhido no endereço. */
export function BotaoDoPlano({ mensal, anual, ...aparencia }: BotaoDoPlanoProps) {
  const { period } = useBillingPeriod();
  const { href, label } = period === "anual" ? anual : mensal;
  return <Botao href={href} texto={label} className="planos-botao" {...aparencia} />;
}
