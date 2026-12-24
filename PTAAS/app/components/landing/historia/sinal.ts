/** Para desligar a história em 3D, troque por false: a página segue inteira, com as imagens paradas. */
export const HISTORIA_3D = true;

/**
 * Escolhe como a página vai funcionar, antes de as seções abaixo do topo aparecerem.
 * Vai como texto dentro do HTML (com o nonce da CSP), então não pode usar nada de fora desta função.
 *
 * - `viva`: há JavaScript e o movimento está liberado.
 * - `parada`: o visitante pediu menos movimento.
 * - `presa`: as cenas das portas prendem a tela, porque o 3D vai rodar.
 */
export function sinal(raiz: HTMLElement, com3d: boolean) {
  const { classList: classes, dataset: dados } = raiz;
  if (classes.contains("viva") || classes.contains("parada")) return; // já decidido no HTML

  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rede = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const baixinha = matchMedia("(min-height: 1px) and (max-height: 259px)").matches; // página muito ampliada: não sobra altura para prender a cena
  const cabe = window.WebGL2RenderingContext && !rede?.saveData && !baixinha && !dados.tarde;
  classes.add(reduzido ? "parada" : "viva");
  if (com3d && cabe && !reduzido) classes.add("presa");

  // O resto do código escreve `data-pronto` quando liga a página. Se ele demora, as cenas se soltam, e os
  // textos delas aparecem um embaixo do outro.
  setTimeout(() => {
    if (!dados.pronto) classes.remove("presa");
  }, 8000);

  // Se nem 8 s depois de tudo baixar ele ligou, não vem mais (um arquivo bloqueado, por exemplo). A página fica
  // igual à de quem não tem JavaScript, para nada continuar escondido.
  if (document.readyState === "complete") return;
  const desiste = () => {
    if (dados.pronto) return;
    dados.tarde = "sim"; // se ainda assim ele chegar, a cena não prende de novo, e a página não pula
    classes.remove("viva", "parada", "presa");
  };
  addEventListener("load", () => setTimeout(desiste, 8000), { once: true });
}
