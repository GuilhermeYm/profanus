import type { Monta } from "../tipos";

/** Quanto o botão espera pela porta. Sem o 3D ninguém avisa que ela fechou, e ele acende assim mesmo. */
const ESPERA_MS = 1800;
const PASSOS = Array.from({ length: 21 }, (_, passo) => passo / 20);

/**
 * Quando a seção toma a tela, pede para a porta de trás fechar.
 * O botão acende por último, com a pessoa já olhando.
 */
export const monta: Monta = (secao, { reduzido }) => {
  const botao = secao.querySelector(".chamada-botao");
  if (!botao) return () => {};

  const ouvintes = new AbortController();
  const { signal } = ouvintes;
  let relogio = 0;
  let portaFechou = false;
  let botaoNaTela = false;

  const acende = () => {
    if (!portaFechou || !botaoNaTela) return;
    secao.classList.add("chamada-acesa");
    olhoDoBotao.disconnect();
  };
  const fechada = () => {
    portaFechou = true;
    clearTimeout(relogio);
    acende();
  };

  const olhoDaSecao = new IntersectionObserver(
    (avisos) => {
      const aviso = avisos.at(-1);
      if (signal.aborted || !aviso) return;
      const metade = aviso.intersectionRatio >= 0.5 || aviso.intersectionRect.height >= innerHeight / 2;
      // No celular o rodapé é alto: quem pula para o fim da página não chega a ver metade da seção.
      const fimDaPagina = aviso.isIntersecting && aviso.boundingClientRect.bottom <= innerHeight;
      if (!metade && !fimDaPagina) return;
      olhoDaSecao.disconnect();
      if (!reduzido && !portaFechou) relogio = window.setTimeout(fechada, ESPERA_MS);
      document.dispatchEvent(new CustomEvent("historia:fecha", { detail: null }));
    },
    { threshold: PASSOS },
  );

  // Se a porta fechar antes de o botão aparecer, ele espera a pessoa chegar.
  const olhoDoBotao = new IntersectionObserver(
    (avisos) => {
      if (signal.aborted) return;
      botaoNaTela = (avisos.at(-1)?.intersectionRatio ?? 0) > 0.9;
      acende();
    },
    { threshold: [0, 0.95] },
  );

  olhoDaSecao.observe(secao);
  if (!reduzido) {
    olhoDoBotao.observe(botao);
    document.addEventListener("historia:fechada", fechada, { once: true, signal });
  }
  // Uma resposta que abre nas perguntas, logo acima, empurra esta seção: ela desliza junto em vez de pular.
  document.addEventListener("perguntas:desliza", (evento) => evento.detail(secao), { signal });

  return () => {
    ouvintes.abort();
    olhoDaSecao.disconnect();
    olhoDoBotao.disconnect();
    clearTimeout(relogio);
    secao.classList.remove("chamada-acesa");
  };
};
