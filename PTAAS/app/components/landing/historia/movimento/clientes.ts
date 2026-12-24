import type { Monta } from "../tipos";

/** Tempo parado em cada cartão, em milissegundos. */
const CADA = 4500;

/** Quanto a fila espera depois do dedo para voltar a andar sozinha. */
const DESCANSO = 6000;

/** Cópias de cada lado: a ponta da fila nunca aparece, seja qual for o número de clientes. */
const LADO = 6;

/** Quantos cartões, no máximo, a fila corre de uma vez. */
const ALCANCE = LADO - 2;

/** Quantos cartões de cada lado carregam as imagens antes de aparecer. */
const VIZINHOS = 2;

/** Quanto a primeira luz espera, no máximo, pela imagem do cartão. */
const LIMITE = 3000;

const APERTO = { duration: 560, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
const PASSEIO = { duration: 900, easing: "cubic-bezier(0.77, 0, 0.175, 1)" };

/** Como a luz passa para outro cartão. */
interface Troca {
  /** Na hora, sem correr. */
  seca?: boolean;
  /** No ritmo do passeio sozinho, mais devagar que o dos botões. */
  calma?: boolean;
  /** Com aviso para o leitor de tela. */
  falada?: boolean;
}

/** Cópia de um cartão, fora do teclado e do leitor de tela. */
function copia(item: HTMLElement) {
  const igual = item.cloneNode(true) as HTMLElement;
  igual.setAttribute("aria-hidden", "true");
  igual.querySelector("a")?.setAttribute("tabindex", "-1");
  return igual;
}

function centro(elemento: Element | undefined) {
  if (!elemento) return 0;
  const { left, width } = elemento.getBoundingClientRect();
  return left + width / 2;
}

/** Tira o atributo `style`. Sem perguntar antes se ele existe, o Chrome deixa para trás um `style=""`. */
function limpaEstilo(elemento: HTMLElement) {
  if (elemento.hasAttribute("style")) elemento.removeAttribute("style");
}

/**
 * Carrossel dos clientes. O dedo usa a rolagem do navegador, com scroll-snap. As setas e o passeio sozinho
 * não rolam: a fila já pula para o lugar novo, e os cartões correm até ele com `animate()`, que não trava
 * quando a página está ocupada.
 *
 * A fila dá a volta porque ganha cópias dos dois lados. Quem para numa cópia passa depois para o cartão
 * verdadeiro, que é igual, e ninguém vê a troca. Ela nunca acontece com o dedo na tela: o toque que caísse
 * naquele instante se perderia, e o Chrome chegava a voltar a página.
 */
export const monta: Monta = (secao, { reduzido }) => {
  const originais = [...secao.querySelectorAll<HTMLElement>(".clientes-item")];
  const trilho = secao.querySelector<HTMLElement>(".clientes-trilho");
  const fila = secao.querySelector<HTMLElement>(".clientes-fila");
  const marca = secao.querySelector<HTMLElement>(".clientes-marca");
  const tempo = secao.querySelector<HTMLElement>(".clientes-tempo");
  const numero = secao.querySelector(".clientes-conta b")?.firstChild;
  const voz = secao.querySelector<HTMLElement>(".clientes-voz");
  const pausa = secao.querySelector<HTMLElement>(".clientes-pausa");
  const volta = secao.querySelector<HTMLElement>(".clientes-volta");
  const segue = secao.querySelector<HTMLElement>(".clientes-segue");
  const n = originais.length;
  if (n < 2 || !trilho || !fila || !marca || !tempo || !voz || !pausa || !volta || !segue) return () => {};
  if (!(numero instanceof Text)) return () => {};

  const repetidos = Array.from({ length: Math.ceil(LADO / n) }, () => originais).flat();
  const antes = repetidos.slice(-LADO).map(copia);
  const depois = repetidos.slice(0, LADO).map(copia);
  const itens = [...antes, ...originais, ...depois];
  const cartoes = itens.flatMap((item) => item.querySelector<HTMLElement>(".clientes-cartao") ?? []);
  const aviso = new Text();
  const fim = new AbortController();
  const { signal } = fim;

  let lugar = LADO; // que cartão da fila está aceso
  let passo = 1; // distância entre dois cartões
  let inicio = 0; // onde a rolagem estaria com o primeiro cartão da fila no centro
  let largura = 0;
  let corrida: Animation[] = [];
  let espera: { quanto: number; troca: Troca } | null = null; // pedido que chegou com a fila rolando
  let chegou = false;
  let naTela = false;
  let rolando = false;
  let dedo = false;
  let ponteiro = false;
  let parou = false; // a pessoa apertou a pausa
  let descanso = 0; // relógio que corre depois do dedo; zero quando a fila já descansou
  let silencio = 0; // relógio do fim da rolagem
  let saida = 0; // relógio da saída do foco
  let demora = 0; // relógio do limite da primeira luz

  const resto = (k: number) => ((k % n) + n) % n;
  const cliente = (k: number) => resto(k - LADO); // de quem é o cartão do lugar k
  const casa = (k: number) => LADO + cliente(k); // o lugar do cartão verdadeiro desse cliente
  const correndo = () => corrida[0]?.playState === "running";

  const mede = () => {
    largura = trilho.clientWidth;
    passo = centro(itens[1]) - centro(itens[0]);
  };

  const paraCorrida = () => {
    corrida.forEach((animacao) => animacao.cancel());
    corrida = [];
  };

  /** Deixa no centro, sem correr, o cartão do lugar k. */
  const poe = (k: number) => {
    lugar = k;
    trilho.scrollLeft += centro(itens[k]) - centro(trilho);
    inicio = trilho.scrollLeft - k * passo;
  };

  // O tempo de cada cartão é a própria linha vermelha enchendo. Parar o carrossel é parar a linha.
  const relogio = tempo.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
    duration: CADA,
    fill: "both",
  });
  relogio.pause();

  const podeAndar = () => {
    const ativo = document.activeElement;
    const foco = ativo !== pausa && secao.contains(ativo) && ativo?.matches(":focus-visible");
    const ocupado = parou || ponteiro || dedo || rolando || descanso > 0 || foco || document.hidden;
    return chegou && naTela && !reduzido && !ocupado;
  };

  const confere = () => {
    if (reduzido) relogio.currentTime = CADA;
    else if (!podeAndar()) relogio.pause();
    else if (relogio.playState !== "running") relogio.play();
  };

  /** Pede as imagens do cartão do lugar k e dos vizinhos antes de eles aparecerem. */
  const carrega = (k: number) => {
    itens.forEach((item, j) => {
      const distancia = resto(j - k);
      if (Math.min(distancia, n - distancia) > VIZINHOS) return;
      item.querySelectorAll("img").forEach((imagem) => (imagem.loading = "eager"));
    });
  };

  const acende = (k: number, sentido: number, vem: number) => {
    const dono = cliente(k);
    lugar = k;
    secao.toggleAttribute("data-volta", sentido < 0);
    secao.style.setProperty("--vem", `${vem}ms`);
    marca.style.transform = `translateX(${dono * 100}%)`;
    numero.data = String(dono + 1).padStart(2, "0");
    // As cópias acendem junto
    itens.forEach((item, j) => item.toggleAttribute("data-acesa", chegou && cliente(j) === dono));
    if (chegou) carrega(k);
    relogio.currentTime = 0;
    confere();
  };

  /** Leva a luz para outro cartão. Com a fila ainda rolando do dedo, espera ela encaixar no centro. */
  const vai = (quanto: number, troca: Troca = {}) => {
    if (rolando || dedo) {
      espera = { quanto: (espera?.quanto ?? 0) + quanto, troca };
      return;
    }
    const { seca = reduzido, calma = false, falada = false } = troca;
    const k = lugar + quanto;
    const novo = casa(k);
    // Onde o cartão está agora, mesmo no meio de outra corrida: um clique no caminho continua dali
    const de = centro(cartoes[novo]) + (k - novo) * passo;
    paraCorrida();
    poe(novo);
    acende(novo, quanto, seca ? 0 : calma ? 340 : 150);
    if (falada) {
      const nome = cartoes[novo]?.querySelector(".clientes-nome")?.textContent.trim() ?? "";
      aviso.data = `${nome}, ${cliente(novo) + 1} de ${n}`;
    }
    // Com Enter preso na seta o atraso cresceria até aparecer a ponta da fila
    const teto = ALCANCE * passo;
    const dx = Math.max(-teto, Math.min(teto, de - centro(cartoes[novo])));
    if (seca || Math.abs(dx) < 1) return;
    const quadros = [{ transform: `translateX(${dx}px)` }, { transform: "none" }];
    const visiveis = cartoes.slice(novo - LADO, novo + LADO + 1);
    corrida = visiveis.map((cartao) => cartao.animate(quadros, calma ? PASSEIO : APERTO));
  };

  relogio.onfinish = () => {
    if (podeAndar()) vai(1, { calma: true });
  };

  /** Parou numa cópia? Passa para o cartão verdadeiro, quando ninguém está mexendo. */
  const recolhe = () => {
    const certo = casa(lugar);
    if (certo === lugar || rolando || dedo || correndo()) return;
    trilho.scrollLeft += (certo - lugar) * passo;
    lugar = certo;
  };

  /** A fila parou de rolar. */
  const pousa = () => {
    rolando = false;
    clearTimeout(silencio);
    // Quem arrasta sem parar chega à ponta antes do descanso: ali, e só com o dedo fora, a troca é na hora
    if (!espera && (lugar < 2 || lugar > itens.length - 3)) recolhe();
    if (espera && !dedo) {
      const { quanto, troca } = espera;
      espera = null;
      vai(quanto, troca);
    }
    confere();
  };

  /** Para os navegadores que não avisam o fim da rolagem com `scrollend`. */
  const escuta = () => {
    clearTimeout(silencio);
    silencio = window.setTimeout(() => {
      if (!dedo) pousa();
    }, 200);
  };

  // O dedo: a luz passa quando o próximo cartão cruza o meio
  const aoRolar = () => {
    if (trilho.clientWidth !== largura) return; // a tela girou: quem arruma é a régua
    const onde = (trilho.scrollLeft - inicio) / passo;
    if (Math.abs(onde - lugar) > 0.01) rolando = true;
    const novo = Math.max(0, Math.min(itens.length - 1, Math.round(onde)));
    if (novo !== lugar) acende(novo, novo - lugar, 0);
    escuta();
  };
  const aoTocar = () => {
    dedo = true;
    clearTimeout(descanso);
    descanso = 0;
    confere();
  };
  const aoSoltar = () => {
    dedo = false;
    escuta();
    clearTimeout(descanso);
    descanso = window.setTimeout(() => {
      descanso = 0;
      recolhe();
      confere();
    }, DESCANSO);
    confere();
  };
  trilho.addEventListener("scroll", aoRolar, { signal, passive: true });
  trilho.addEventListener("scrollend", pousa, { signal });
  trilho.addEventListener("touchstart", aoTocar, { signal, passive: true });
  trilho.addEventListener("touchend", aoSoltar, { signal, passive: true });
  trilho.addEventListener("touchcancel", aoSoltar, { signal, passive: true });

  const aoPassar = (evento: PointerEvent) => {
    if (evento.pointerType === "touch") return;
    ponteiro = evento.type === "pointerenter";
    if (!ponteiro) recolhe();
    confere();
  };
  trilho.addEventListener("pointerenter", aoPassar, { signal });
  trilho.addEventListener("pointerleave", aoPassar, { signal });

  // Teclado: o cartão com foco vem para o centro na hora, e as setas levam ao vizinho
  const aoFocar = (evento: FocusEvent) => {
    const k = cartoes.findIndex((cartao) => cartao === evento.target);
    if (k >= 0 && k !== lugar && cartoes[k]?.matches(":focus-visible")) {
      const adiante = resto(k - lugar);
      vai(adiante > n / 2 ? adiante - n : adiante, { seca: true });
    }
    confere();
  };
  const aoTeclar = (evento: KeyboardEvent) => {
    const quanto = evento.key === "ArrowRight" ? 1 : evento.key === "ArrowLeft" ? -1 : 0;
    if (!quanto || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    evento.preventDefault();
    cartoes[casa(lugar + quanto)]?.focus({ preventScroll: true });
  };
  const aoDesfocar = () => {
    clearTimeout(saida);
    saida = window.setTimeout(confere);
  };
  secao.addEventListener("focusin", aoFocar, { signal });
  secao.addEventListener("focusout", aoDesfocar, { signal });
  trilho.addEventListener("keydown", aoTeclar, { signal });

  const lugarDe = (evento: Event) => {
    const cartao = evento.target instanceof Element ? evento.target.closest(".clientes-cartao") : null;
    return cartoes.findIndex((outro) => outro === cartao);
  };
  // O clique numa cópia abre o site, mas não deixa o foco nela, que o leitor de tela não enxerga
  const aoApertar = (evento: MouseEvent) => {
    const k = lugarDe(evento);
    if (k >= 0 && k !== casa(k)) evento.preventDefault();
  };
  // Cartão cortado pela borda: o primeiro toque o traz para o centro, e o segundo abre o site
  const aoClicar = (evento: MouseEvent) => {
    const k = lugarDe(evento);
    const outraAba = evento.ctrlKey || evento.metaKey || evento.shiftKey;
    const teclado = evento.detail === 0; // vale também para o leitor de tela
    if (k < 0 || k === lugar || outraAba || teclado) return;
    const janela = trilho.getBoundingClientRect();
    const caixa = cartoes[k]?.getBoundingClientRect();
    if (!caixa || (caixa.left >= janela.left - 2 && caixa.right <= janela.right + 2)) return;
    evento.preventDefault();
    vai(k - lugar);
  };
  trilho.addEventListener("mousedown", aoApertar, { signal });
  trilho.addEventListener("click", aoClicar, { signal });

  const nomeDaPausa = pausa.getAttribute("aria-label") ?? "";
  const aoPausar = () => {
    parou = !parou;
    secao.toggleAttribute("data-parado", parou);
    pausa.setAttribute("aria-label", parou ? "Fazer o carrossel andar" : nomeDaPausa);
    confere();
  };
  volta.addEventListener("click", () => vai(-1, { falada: true }), { signal });
  segue.addEventListener("click", () => vai(1, { falada: true }), { signal });
  pausa.addEventListener("click", aoPausar, { signal });
  document.addEventListener("visibilitychange", confere, { signal });

  /** A primeira luz. */
  const estreia = () => {
    clearTimeout(demora);
    if (chegou || signal.aborted) return;
    chegou = true;
    acende(lugar, 1, 0);
  };
  const chega = new IntersectionObserver(
    (avisos) => {
      const ultimo = avisos.at(-1);
      if (!ultimo || (!ultimo.isIntersecting && ultimo.boundingClientRect.top > 0)) return;
      chega.disconnect();
      carrega(lugar);
      if (reduzido) {
        estreia();
        return;
      }
      // Quem pula direto para a seção chega antes das imagens: a luz não acende sobre uma tela vazia
      demora = window.setTimeout(estreia, LIMITE);
      cartoes[lugar]?.querySelector("img")?.decode().then(estreia, estreia);
    },
    // Com menos movimento a luz não entra na frente da pessoa: já está acesa quando a seção aparece
    { rootMargin: reduzido ? "50% 0px" : "0px 0px -25% 0px" },
  );
  const vigia = new IntersectionObserver(
    (avisos) => {
      const ultimo = avisos.at(-1);
      if (!ultimo) return;
      naTela = ultimo.intersectionRatio >= 0.5;
      secao.toggleAttribute("data-perto", ultimo.isIntersecting);
      confere();
    },
    { threshold: [0, 0.5] },
  );
  const regua = new ResizeObserver(() => {
    if (trilho.clientWidth === largura) return;
    mede();
    paraCorrida();
    poe(casa(lugar));
  });

  fila.prepend(...antes);
  fila.append(...depois);
  voz.append(aviso);
  secao.setAttribute("data-gira", "");
  mede();
  poe(LADO);
  chega.observe(trilho);
  vigia.observe(trilho);
  regua.observe(trilho);

  return () => {
    fim.abort();
    chega.disconnect();
    vigia.disconnect();
    regua.disconnect();
    clearTimeout(descanso);
    clearTimeout(silencio);
    clearTimeout(saida);
    clearTimeout(demora);
    relogio.onfinish = null;
    relogio.cancel();
    paraCorrida();
    antes.forEach((item) => item.remove());
    depois.forEach((item) => item.remove());
    aviso.remove();
    originais.forEach((item) => {
      item.removeAttribute("data-acesa");
      item.querySelectorAll("img").forEach((imagem) => (imagem.loading = "lazy"));
    });
    for (const nome of ["data-gira", "data-volta", "data-perto", "data-parado"]) secao.removeAttribute(nome);
    limpaEstilo(secao);
    limpaEstilo(marca);
    pausa.setAttribute("aria-label", nomeDaPausa);
    numero.data = "01";
    trilho.scrollLeft = 0;
  };
};
