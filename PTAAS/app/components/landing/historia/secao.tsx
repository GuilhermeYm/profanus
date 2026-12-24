"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { monta as chamada } from "./movimento/chamada";
import { monta as clientes } from "./movimento/clientes";
import { monta as dominio } from "./movimento/dominio";
import { monta as passos } from "./movimento/passos";
import { monta as perguntas } from "./movimento/perguntas";
import { monta as planos } from "./movimento/planos";
import { monta as portas } from "./movimento/portas";
import { monta as relatorio } from "./movimento/relatorio";
import type { Monta } from "./tipos";

const MOVIMENTO = { chamada, clientes, dominio, passos, perguntas, planos, portas, relatorio } satisfies Record<string, Monta>;

export interface SecaoProps extends ComponentPropsWithoutRef<"section"> {
  nome: keyof typeof MOVIMENTO;
}

/** Uma seção da história: o HTML vem pronto do servidor, e o movimento entra depois, no navegador. */
export function Secao({ nome, ...resto }: SecaoProps) {
  const secao = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!secao.current) return;
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      return MOVIMENTO[nome](secao.current, { reduzido });
    } catch (erro) {
      console.error(`Seção ${nome}:`, erro); // uma seção com defeito não derruba as outras
      return;
    }
  }, [nome]);

  return <section ref={secao} data-bloco={nome} {...resto} />;
}
