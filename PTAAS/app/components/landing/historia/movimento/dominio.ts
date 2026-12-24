import type { Monta } from "../tipos";

/**
 * O terminal se digita quando fica inteiro na tela, e a posse é confirmada quando a resposta aparece.
 * Aqui se decide só a hora: os tempos e as curvas estão em estilo/dominio.css.
 */
export const monta: Monta = (secao, { reduzido }) => {
  const terminal = secao.querySelector<HTMLElement>(".dominio-terminal");
  const posse = secao.querySelector<HTMLElement>(".dominio-posse");
  const resposta = secao.querySelector<HTMLElement>(".dominio-resposta");
  if (!terminal || !posse || !resposta) return () => {};

  const ouvintes = new AbortController();
  const { signal } = ouvintes;
  const confirma = () => {
    document.dispatchEvent(new CustomEvent("historia:posse", { detail: null }));
  };

  // Quem continua rolando não espera a digitação: com o terminal na metade de cima da tela, a resposta
  // aparece na hora.
  const adianta = () => {
    if (terminal.getBoundingClientRect().top > innerHeight / 2) return;
    removeEventListener("scroll", adianta);
    for (const animacao of terminal.getAnimations({ subtree: true })) animacao.finish();
  };

  const digita = () => {
    resposta.addEventListener("animationstart", confirma, { once: true, signal });
    addEventListener("scroll", adianta, { passive: true, signal });
    secao.classList.add("dominio-digita");
  };

  // Se este código demorou e o texto já apareceu sozinho diante da pessoa, ele não some para se digitar.
  const naTela = terminal.getBoundingClientRect().top < innerHeight;
  const jaAparece = reduzido || (naTela && getComputedStyle(posse).opacity === "1");

  // Dispara com o terminal inteiro acima do pé da tela. A margem enorme em cima pega também quem pulou a
  // cena pelo menu.
  const olho = new IntersectionObserver(
    (avisos) => {
      const aviso = avisos.at(-1);
      if (signal.aborted || !aviso || aviso.intersectionRatio < 0.98) return;
      olho.disconnect();
      secao.classList.add("dominio-visto");
      if (jaAparece || aviso.boundingClientRect.bottom < 0) confirma();
      else digita();
    },
    { threshold: 0.98, rootMargin: "100000px 0px -8% 0px" },
  );

  secao.classList.add("dominio-montado");
  secao.classList.toggle("dominio-visto", jaAparece);
  olho.observe(terminal);

  return () => {
    olho.disconnect();
    ouvintes.abort();
    secao.classList.remove("dominio-montado", "dominio-visto", "dominio-digita");
  };
};
