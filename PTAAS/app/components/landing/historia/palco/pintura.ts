// Texturas desenhadas em código: nenhum arquivo de imagem entra no 3D.
import * as THREE from "three";

/** Devolve um número de 0 a 1 a cada chamada. */
export type Sorteio = () => number;

/** Sorteio fixo: a imagem é a mesma em toda visita. */
export function sorteio(semente = 7): Sorteio {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Devolve a vez para a página entre uma conta e outra. */
export const respira = () => new Promise<void>((ok) => setTimeout(ok));

const limita = (x: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, x));

/* ---------- A letra dos títulos ---------- */

/** O valor de `font` do canvas, no peso dos títulos. */
const letra = (fonte: string, corpo: number) => `700 ${corpo}px ${fonte}, Arial, sans-serif`;

/**
 * Espera a letra dos títulos chegar, uma família por vez. O `Fallback` do Next procura a Arial no aparelho:
 * onde ela não existe, a família falha, e essa falha não pode adiantar nem impedir a pintura.
 */
export async function letraPronta(fonte: string): Promise<void> {
  const carrega = (familia: string) => document.fonts.load(`700 80px ${familia}`, "0123456789");
  await Promise.allSettled(fonte.split(",").map(carrega));
}

/** Escreve no meio de uma caixa, na letra dos títulos. Espere `letraPronta` antes. */
export function escreve(
  g: CanvasRenderingContext2D,
  fonte: string,
  texto: string,
  x: number,
  y: number,
  largura: number,
  altura: number,
) {
  g.font = letra(fonte, altura * 0.86);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(texto, x + largura / 2, y + altura * 0.54, largura * 0.94);
}

/* ---------- Texturas ---------- */

// Pinta no processador: na placa de vídeo, cada tipo de pincel novo travava a página por até 0,5 s.
function criaCanvas(largura: number, altura: number) {
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("O navegador não abriu o canvas 2D");
  return { canvas, g };
}

export type Desenho = (g: CanvasRenderingContext2D, largura: number, altura: number) => void;

/** Textura pintada num canvas. `cor: false` para a que guarda medidas, e não cores. */
export function pinta(largura: number, altura: number, desenha: Desenho, { cor = true } = {}) {
  const { canvas, g } = criaCanvas(largura, altura);
  desenha(g, largura, altura);
  const textura = new THREE.CanvasTexture(canvas);
  textura.anisotropy = 8;
  if (cor) textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

/** Textura feita de números, e não de cor: cada canal guarda uma medida. */
function mapa(dados: Uint8Array<ArrayBuffer>, largura: number, altura: number, { repete = false } = {}) {
  const textura = new THREE.DataTexture(dados, largura, altura);
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.magFilter = THREE.LinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = 8;
  if (repete) {
    textura.wrapS = THREE.RepeatWrapping;
    textura.wrapT = THREE.RepeatWrapping;
  }
  textura.needsUpdate = true;
  return textura;
}

/* ---------- A régua: de cada ponto até a borda do traço ---------- */

/** A parte da imagem que interessa. Não encosta na beirada: as contas olham os vizinhos de cada ponto. */
interface Caixa {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * Cria quem mede um desenho de w por h pontos: a distância de cada um até a borda do traço, positiva dentro e
 * negativa fora. A memória é uma só, e cada medida vale até a próxima.
 */
function criaRegua(w: number, h: number) {
  // De cada ponto até a borda mais próxima: o caminho e a distância ao quadrado
  const bx = new Float32Array(w * h);
  const by = new Float32Array(w * h);
  const longe = new Float32Array(w * h);

  /** Os pontos da borda sabem a distância pelo quanto estão pintados. Os outros ainda não sabem nenhuma. */
  function achaBorda(pontos: Uint8ClampedArray, { x0, x1, y0, y1 }: Caixa) {
    longe.fill(2e8);
    bx.fill(1e4);
    by.fill(1e4);
    const tinta = (i: number) => pontos[i * 4 + 3]! / 255;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * w + x;
        const aqui = tinta(i);
        const esquerda = tinta(i - 1);
        const direita = tinta(i + 1);
        const cima = tinta(i - w);
        const baixo = tinta(i + w);
        const dentro = aqui >= 0.5;
        const cercado = [esquerda, direita, cima, baixo].every((tom) => (tom >= 0.5) === dentro);
        if (cercado && (aqui === 0 || aqui === 1)) continue; // longe da borda
        const inclina = Math.hypot(direita - esquerda, baixo - cima) || 1;
        const k = (0.5 - aqui) / inclina;
        bx[i] = (direita - esquerda) * k;
        by[i] = (baixo - cima) * k;
        longe[i] = (0.5 - aqui) ** 2;
      }
    }
  }

  /** O ponto i aprende com o vizinho j, que está a (dx, dy) dele. */
  function herda(i: number, j: number, dx: number, dy: number) {
    const x = bx[j]! + dx;
    const y = by[j]! + dy;
    const d = x * x + y * y;
    if (d < longe[i]!) {
      longe[i] = d;
      bx[i] = x;
      by[i] = y;
    }
  }

  /** O resto herda dos vizinhos, em duas varridas: de cima para baixo e de baixo para cima. */
  function espalha({ x0, x1, y0, y1 }: Caixa) {
    for (let y = y0; y < y1; y++) {
      const a = y * w + x0;
      const b = y * w + x1 - 1;
      for (let i = a; i <= b; i++) {
        herda(i, i - w - 1, -1, -1);
        herda(i, i - w, 0, -1);
        herda(i, i - w + 1, 1, -1);
        herda(i, i - 1, -1, 0);
      }
      for (let i = b; i >= a; i--) herda(i, i + 1, 1, 0);
    }
    for (let y = y1 - 1; y >= y0; y--) {
      const a = y * w + x0;
      const b = y * w + x1 - 1;
      for (let i = b; i >= a; i--) {
        herda(i, i + w + 1, 1, 1);
        herda(i, i + w, 0, 1);
        herda(i, i + w - 1, -1, 1);
        herda(i, i + 1, 1, 0);
      }
      for (let i = a; i <= b; i++) herda(i, i - 1, -1, 0);
    }
  }

  return (pontos: Uint8ClampedArray, caixa: Caixa) => {
    achaBorda(pontos, caixa);
    espalha(caixa);
    for (let i = 0; i < w * h; i++) {
      const sinal = pontos[i * 4 + 3]! >= 127.5 ? 1 : -1;
      longe[i] = Math.sqrt(longe[i]!) * sinal;
    }
    return longe;
  };
}

/* ---------- Os algarismos ---------- */

/** Largura de cada casa da textura, em corpos da letra. */
const CASA = 0.8;
/** Até onde a distância é guardada, para cada lado da borda, em corpos da letra. */
const ALCANCE = 0.06;

export interface Algarismos {
  mapa: THREE.DataTexture;
  /** Largura de cada algarismo, de 0 a 9, em corpos da letra. */
  larguras: number[];
}

/** O retângulo em volta do que foi escrito no meio de uma imagem de w por h, com uma folga. */
function emVolta(medida: TextMetrics, w: number, h: number, folga: number): Caixa {
  return {
    x0: Math.max(1, Math.floor(w / 2 - medida.actualBoundingBoxLeft - folga)),
    x1: Math.min(w - 1, Math.ceil(w / 2 + medida.actualBoundingBoxRight + folga)),
    y0: Math.max(1, Math.floor(h / 2 - medida.actualBoundingBoxAscent - folga)),
    y1: Math.min(h - 1, Math.ceil(h / 2 + medida.actualBoundingBoxDescent + folga)),
  };
}

/**
 * Os dez algarismos lado a lado, para montar o número de qualquer porta com nitidez de perto e de longe.
 *
 * - R: distância até a borda do traço (0,5 na borda, mais por dentro).
 * - G: quanto do ponto é tinta.
 * - B e A: para que lado fica o miolo do traço.
 */
export async function algarismos(corpo: number, fonte: string): Promise<Algarismos> {
  const w = Math.round(corpo * CASA);
  const h = corpo;
  const alcance = ALCANCE * corpo;
  const { g } = criaCanvas(w, h);
  g.font = letra(fonte, corpo);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";

  const larguras: number[] = [];
  const dados = new Uint8Array(w * 10 * h * 4);
  new Uint32Array(dados.buffer).fill(0x7f7f0000); // longe de qualquer traço, sem tinta e sem direção
  const mede = criaRegua(w, h);

  for (let n = 0; n < 10; n++) {
    await respira();
    g.clearRect(0, 0, w, h);
    g.fillText(`${n}`, w / 2, h / 2);
    const medida = g.measureText(`${n}`);
    larguras.push(medida.width / corpo);

    const caixa = emVolta(medida, w, h, alcance + 2);
    const pontos = g.getImageData(0, 0, w, h).data;
    const longe = mede(pontos, caixa);
    for (let y = caixa.y0; y < caixa.y1; y++) {
      for (let x = caixa.x0; x < caixa.x1; x++) {
        const i = y * w + x;
        let dx = 0;
        let dy = 0;
        // A direção sai da média dos vizinhos, para a diagonal não serrilhar
        if (Math.abs(longe[i]!) < alcance) {
          const cimaEsq = longe[i - w - 1]!;
          const cima = longe[i - w]!;
          const cimaDir = longe[i - w + 1]!;
          const esq = longe[i - 1]!;
          const dir = longe[i + 1]!;
          const baixoEsq = longe[i + w - 1]!;
          const baixo = longe[i + w]!;
          const baixoDir = longe[i + w + 1]!;
          dx = cimaDir + 2 * dir + baixoDir - cimaEsq - 2 * esq - baixoEsq;
          dy = cimaEsq + 2 * cima + cimaDir - baixoEsq - 2 * baixo - baixoDir;
          const m = 127.5 / (Math.sqrt(dx * dx + dy * dy) || 1);
          dx *= m;
          dy *= m;
        }
        const o = ((h - 1 - y) * w * 10 + n * w + x) * 4; // a textura começa embaixo
        dados[o] = 255 * limita(0.5 + longe[i]! / (2 * alcance), 0, 1);
        dados[o + 1] = pontos[i * 4 + 3]!;
        dados[o + 2] = 127.5 + dx;
        dados[o + 3] = 127.5 + dy;
      }
    }
  }
  return { mapa: mapa(dados, w * 10, h), larguras };
}

/* ---------- O metal ---------- */

/** Soma uma camada de sorteio na linha `y` da textura. */
type Camada = (soma: Float32Array, y: number) => void;

interface Grade {
  colunas: number;
  linhas: number;
  /** O sorteio vai de -forca a forca. */
  forca: number;
}

/** Sorteios numa grade, ligados com suavidade e sem emenda, para uma textura de w por h. */
function criaCamada(w: number, h: number, sorte: Sorteio, { colunas, linhas, forca }: Grade): Camada {
  const suave = (t: number) => t * t * (3 - 2 * t);
  const grade = Float32Array.from({ length: colunas * linhas }, () => (sorte() * 2 - 1) * forca);
  const de = new Uint16Array(w);
  const ate = new Uint16Array(w);
  const mistura = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const coluna = (x * colunas) / w;
    de[x] = Math.floor(coluna);
    ate[x] = (de[x]! + 1) % colunas;
    mistura[x] = suave(coluna - de[x]!);
  }
  return (soma, y) => {
    const linha = (y * linhas) / h;
    const j = Math.floor(linha);
    const v = suave(linha - j);
    const acima = j * colunas;
    const abaixo = ((j + 1) % linhas) * colunas;
    for (let x = 0; x < w; x++) {
      const i = de[x]!;
      const k = ate[x]!;
      const u = mistura[x]!;
      const p = grade[acima + i]!;
      const q = grade[abaixo + i]!;
      const t = p + (grade[acima + k]! - p) * u;
      soma[x]! += t + (q + (grade[abaixo + k]! - q) * u - t) * v;
    }
  };
}

/** Arranhões finos, inclinados, quase invisíveis até a luz pegar. Vão para o canal A. */
function arranha(dados: Uint8Array, w: number, h: number, sorte: Sorteio) {
  for (let k = 0; k < 46; k++) {
    const x = sorte() * w;
    const y = sorte() * h;
    const passos = h * (0.03 + sorte() * 0.16);
    const deLado = ((sorte() - 0.5) * 0.9 * w) / h;
    const forca = 70 + sorte() * 185;
    for (let p = 0; p < passos; p += 0.5) {
      const linha = Math.floor(y + p) % h;
      const coluna = Math.floor(x + p * deLado + w * 4) % w;
      const o = (linha * w + coluna) * 4 + 3;
      dados[o] = Math.max(dados[o]!, forca * Math.sin((Math.PI * p) / passos));
    }
  }
}

/**
 * Metal escovado na vertical, sem emenda.
 *
 * - R: tom do risco.
 * - G: para que lado o risco inclina.
 * - B: mancha larga.
 * - A: arranhão.
 */
export async function metalEscovado(w: number, h: number, sorte: Sorteio) {
  // A ordem dos sorteios faz parte do desenho: não troque
  const riscos = [
    criaCamada(w, h, sorte, { colunas: w, linhas: 2, forca: 0.75 }),
    criaCamada(w, h, sorte, { colunas: w / 2, linhas: 2, forca: 0.55 }),
    criaCamada(w, h, sorte, { colunas: Math.round(w / 5), linhas: 1, forca: 0.06 }),
  ];
  const largas = [
    criaCamada(w, h, sorte, { colunas: 5, linhas: 4, forca: 85 }),
    criaCamada(w, h, sorte, { colunas: 13, linhas: 9, forca: 40 }),
  ];

  const dados = new Uint8Array(w * h * 4);
  const risco = new Float32Array(w);
  const mancha = new Float32Array(w);
  for (let y = 0; y < h; y++) {
    if (y % 48 === 0) await respira();
    risco.fill(0);
    mancha.fill(0);
    for (const soma of riscos) soma(risco, y);
    for (const soma of largas) soma(mancha, y);
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const inclina = risco[(x + 1) % w]! - risco[(x + w - 1) % w]!;
      dados[o] = 127.5 + 90 * limita(risco[x]!, -1.4, 1.4);
      dados[o + 1] = limita(127.5 + 60 * inclina, 0, 255);
      dados[o + 2] = 127.5 + mancha[x]!;
    }
  }
  arranha(dados, w, h, sorte);
  return mapa(dados, w, h, { repete: true });
}
