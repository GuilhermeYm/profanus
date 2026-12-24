import type { Monta } from "../tipos";

type Marca = "aceso" | "posse" | "seguiu";
const MARCAS: Marca[] = ["aceso", "posse", "seguiu"];

/**
 * A luz acende o passo 1, corre até o 2, espera a posse ser confirmada e só então segue para o 3.
 * O desenho é todo do CSS. Aqui só se marca a hora, em `data-aceso`, `data-posse` e `data-seguiu`.
 */
export const monta: Monta = (secao, { reduzido }) => {
  if (reduzido) return () => {};

  const passos = [...secao.querySelectorAll<HTMLElement>(".passos-passo")];
  const vistos = new Set<Element>();
  const relogios = new Set<number>();
  let avisa = () => {};

  const olheiro = new IntersectionObserver(
    (mudancas) => {
      for (const { isIntersecting, target } of mudancas) {
        if (isIntersecting) vistos.add(target);
      }
      avisa();
    },
    { rootMargin: "100000px 0px -22% 0px" }, // a margem de cima conta também as placas que já passaram
  );

  // No celular um passo fica embaixo do outro: a luz só segue quando a pessoa já enxerga o próximo.
  const aparece = async (placa: Element) => {
    while (!vistos.has(placa)) {
      await new Promise<void>((segue) => {
        avisa = segue;
      });
    }
  };
  const espera = (ms: number) =>
    new Promise<void>((segue) => {
      const relogio = window.setTimeout(() => {
        relogios.delete(relogio);
        segue();
      }, ms);
      relogios.add(relogio);
    });
  const marca = (passo: HTMLElement, nome: Marca, ms: number) => {
    passo.dataset[nome] = "";
    return espera(ms);
  };

  const acende = async () => {
    const [um, dois, tres] = passos;
    const [placaUm, placaDois, placaTres] = passos.map((passo) => passo.querySelector(".passos-placa"));
    if (!um || !dois || !tres || !placaUm || !placaDois || !placaTres) return;
    for (const placa of [placaUm, placaDois, placaTres]) olheiro.observe(placa);

    await aparece(placaUm);
    await marca(um, "aceso", 380);
    await aparece(placaDois);
    await marca(um, "seguiu", 540);
    await marca(dois, "aceso", 340);
    await marca(dois, "posse", 800);
    await aparece(placaTres);
    await marca(dois, "seguiu", 540);
    await marca(tres, "aceso", 0);
    olheiro.disconnect();
  };
  void acende();

  return () => {
    olheiro.disconnect();
    for (const relogio of relogios) clearTimeout(relogio);
    avisa = () => {};
    for (const passo of passos) {
      for (const nome of MARCAS) delete passo.dataset[nome];
    }
  };
};
