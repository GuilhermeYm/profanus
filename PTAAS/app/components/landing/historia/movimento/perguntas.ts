import { EASE_SMOOTH } from "@/lib/motion";
import type { Monta } from "../tipos";

const SAI = `cubic-bezier(${EASE_SMOOTH.join(", ")})`;
const ABRE = 380;
const FECHA = 200;

/** De onde a peça sai e aonde chega, em pixels a partir do lugar dela na página. */
interface Deslize {
  de: number;
  para: number;
}

function listaItens(secao: HTMLElement) {
  return [...secao.querySelectorAll<HTMLDetailsElement>(".perguntas-item")].flatMap((caixa) => {
    const pergunta = caixa.querySelector("summary");
    const resposta = caixa.querySelector<HTMLElement>(".perguntas-resposta");
    return pergunta && resposta ? [{ caixa, pergunta, resposta, fechando: false }] : [];
  });
}

/**
 * As perguntas são `<details>` comuns e funcionam sem este arquivo. Aqui entram dois gestos: a luz que passa
 * uma vez por trás de todas, e o abrir e fechar sem pulo, que pode ser interrompido a qualquer hora.
 */
export const monta: Monta = (secao, { reduzido }) => {
  const lista = secao.querySelector(".perguntas-lista");
  const fundo = secao.querySelector<HTMLElement>(".perguntas-fundo");
  if (reduzido || !lista || !fundo) return () => {};

  const itens = listaItens(secao);
  const pecas = [...itens.map(({ caixa }) => caixa), fundo];
  const lugares = () =>
    pecas.map((peca) => {
      const { top, bottom } = peca.getBoundingClientRect();
      return peca === fundo ? bottom : top;
    });
  let andando: Animation[] = [];

  function termina() {
    for (const item of itens) {
      if (item.fechando) item.caixa.open = false;
      item.caixa.classList.remove("perguntas-fechando");
      item.fechando = false;
    }
    andando.forEach((animacao) => animacao.cancel());
    andando = [];
  }

  /**
   * Muda a página de uma vez e leva cada peça, só com transform, de onde ela estava na tela até o lugar novo.
   * Quem fecha ocupa espaço até o fim: as peças de baixo sobem por cima, e só então o `<details>` fecha.
   */
  function arruma(duracao: number, muda: () => void) {
    const antes = lugares();
    muda();
    andando.forEach((animacao) => animacao.cancel());
    andando = [];

    let sobe = 0;
    const deslizes = lugares().map((lugar, n): Deslize => {
      const acima = itens[n - 1];
      if (acima?.fechando) sobe -= acima.resposta.offsetHeight;
      return { de: (antes[n] ?? lugar) - lugar, para: sobe };
    });
    const anda = (alvo: HTMLElement, { de, para }: Deslize, quadro: (px: number) => Keyframe) => {
      if (Math.abs(de) < 0.5 && para === 0) return;
      const tempo = { duration: duracao, easing: SAI, fill: "both" } as const;
      andando.push(alvo.animate([quadro(de), quadro(para)], tempo));
    };
    const desce = (px: number) => ({ transform: `translateY(${px}px)` });
    const corta = (px: number) => ({ clipPath: `inset(0 0 ${px}px 0)` });

    deslizes.forEach((deslize, n) => {
      const peca = pecas[n];
      const item = itens[n];
      const seguinte = deslizes[n + 1];
      if (peca) anda(peca, deslize, desce);
      if (!item?.caixa.open || !seguinte) return;
      anda(item.resposta, { de: deslize.de - seguinte.de, para: deslize.para - seguinte.para }, corta);
    });

    // A seção de baixo encosta no fundo desta e desliza junto com ele.
    const ultimo = deslizes.at(-1);
    if (ultimo) {
      const detail = (vizinha: HTMLElement) => anda(vizinha, ultimo, desce);
      document.dispatchEvent(new CustomEvent("perguntas:desliza", { detail }));
    }

    if (andando[0]) andando[0].onfinish = termina;
    else termina();
  }

  const ouvintes = new AbortController();
  const { signal } = ouvintes;
  for (const item of itens) {
    item.pergunta.addEventListener(
      "click",
      (evento) => {
        evento.preventDefault();
        const abre = !item.caixa.open || item.fechando;
        arruma(abre ? ABRE : FECHA, () => {
          item.fechando = !abre;
          item.caixa.classList.toggle("perguntas-fechando", !abre);
          if (abre) item.caixa.open = true;
        });
      },
      { signal },
    );
  }

  // Alguém anda no corredor do outro lado: a luz passa por baixo de uma porta, depois da outra.
  let passando: Animation[] = [];
  const vigia = new IntersectionObserver(
    (avisos) => {
      if (signal.aborted || !avisos.at(-1)?.isIntersecting) return;
      vigia.disconnect();
      passando = [...secao.querySelectorAll(".perguntas-fresta i")].map((luz, n) =>
        luz.animate(
          [
            { transform: "translateX(-60%)", opacity: 0 },
            { opacity: 1, offset: 0.25 },
            { opacity: 1, offset: 0.75 },
            { transform: "translateX(60%)", opacity: 0 },
          ],
          { duration: 950, delay: n * 320, easing: "cubic-bezier(0.35, 0.1, 0.65, 0.9)", fill: "backwards" },
        ),
      );
    },
    { rootMargin: "0px 0px -25% 0px" },
  );
  vigia.observe(lista);

  return () => {
    ouvintes.abort();
    vigia.disconnect();
    termina();
    passando.forEach((animacao) => animacao.cancel());
  };
};
