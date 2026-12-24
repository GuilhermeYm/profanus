import { EASE_SMOOTH } from "@/lib/motion";
import type { Monta } from "../tipos";

const SAI = `cubic-bezier(${EASE_SMOOTH.join(", ")})`;
/** A mesma semana passa nos três planos ao mesmo tempo: quem testa mais vezes acende mais portas. */
const SEMANA = 3000;
const ACENDE = 340;
const DIAS = 7;

export const monta: Monta = (secao, { reduzido }) => {
  if (reduzido) return () => {};

  const paredes = secao.querySelectorAll<HTMLElement>(".planos-parede");
  const andando: Animation[] = [];
  let ligado = true;

  function passaASemana(parede: HTMLElement) {
    const portas = [...parede.querySelectorAll(".planos-portas > i")];
    const hora = (porta: number) => (porta * (SEMANA - ACENDE)) / (portas.length - 1);

    parede.classList.add("planos-vista");
    portas.forEach((porta, n) => {
      const luz = porta.querySelector("b");
      if (!luz) return;
      const tempo = { duration: ACENDE, delay: hora(n), easing: SAI, fill: "backwards" } as const;
      andando.push(luz.animate({ opacity: [0, 1] }, tempo));
    });

    // A letra do dia acende enquanto ele passa. O último quadro deixa todas apagadas.
    const letras = parede.querySelector(".planos-dias");
    if (!letras) return;
    const dias = Array.from({ length: DIAS + 1 }, (_, dia) => ({
      clipPath: `inset(0 ${((DIAS - 1 - dia) / DIAS) * 100}% 0 ${(dia / DIAS) * 100}%)`,
      easing: "step-end",
    }));
    andando.push(letras.animate(dias, { duration: hora(portas.length), pseudoElement: "::after" }));
  }

  // Cada parede começa quando já está na tela: lado a lado, partem juntas; no celular, uma de cada vez.
  const vigia = new IntersectionObserver(
    (avisos) => {
      for (const { target, intersectionRatio } of avisos) {
        if (!ligado || intersectionRatio < 0.75 || !(target instanceof HTMLElement)) continue;
        vigia.unobserve(target);
        passaASemana(target);
      }
    },
    { threshold: 0.8 },
  );
  paredes.forEach((parede) => vigia.observe(parede));

  return () => {
    ligado = false;
    vigia.disconnect();
    andando.forEach((animacao) => animacao.cancel());
    paredes.forEach((parede) => parede.classList.remove("planos-vista"));
  };
};
