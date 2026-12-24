// As peças da chave da 404. A haste corre em z, com a ponta para a porta, e o zero fica na boca da fechadura.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { pontos } from "./pecas";

const { PI, abs, cos, sin } = Math;

/** A cabeça: um anel de canto cortado. */
export const CABECA = {
  /** Onde fica o meio dela. */
  z: 0.206,
  /** Do meio dela até o meio do anel, no comprimento e na altura. */
  a: 0.066,
  b: 0.053,
  /** Quanto cada canto é cortado. */
  corte: 0.03,
  /** Meia largura e meia grossura do anel, e o raio das quinas dele. */
  meia: 0.0112,
  fina: 0.009,
  quina: 0.0056,
};

/** A argola e a meia grossura do fio dela. */
export const ARGOLA = { raio: 0.018, fio: 0.0026 };

/** A etiqueta. Baixa de propósito: numa tela de 1280 por 600, a fala chega perto dela. */
export const PLACA = {
  largura: 0.142,
  altura: 0.0865,
  grossura: 0.007,
  corte: 0.026,
  /** O raio do furo e a distância do meio dele até o alto. */
  furo: 0.0068,
  alto: 0.0142,
};

/** 0 antes de a, 1 depois de b, em linha reta no meio. */
export const trecho = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

/** Como `trecho`, mas sai e chega parado. */
export const suave = (x: number, a = 0, b = 1) => {
  const k = trecho(x, a, b);
  return k * k * k * (k * (k * 6 - 15) + 10);
};

/* ---------- O tom e as quinas ---------- */

type Tom = (x: number, y: number, z: number, nx: number) => number;

/** Guarda em cada ponto o tom do metal: escuro nos cantos fundos, claro nas quinas que a mão gasta. */
function comTom(forma: THREE.BufferGeometry, tom: Tom) {
  const p = forma.getAttribute("position");
  const n = forma.getAttribute("normal");
  const tons = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) tons[i] = tom(p.getX(i), p.getY(i), p.getZ(i), n.getX(i));
  return forma.setAttribute("tom", new THREE.BufferAttribute(tons, 1));
}

/**
 * Alisa a passagem entre faces vizinhas e guarda as quinas mais fechadas que `angulo`.
 *
 * O `toCreasedNormals` do three 0.187 trata como um ponto só o que está a menos de 0,01, e a chave inteira
 * tem 0,3. Por isso a conta é feita numa cópia cem vezes maior. Do 0.188 em diante isso não é mais preciso.
 */
function comQuinas(forma: THREE.BufferGeometry, angulo: number) {
  const solta = forma.index ? forma.toNonIndexed() : forma;
  const posicoes = Float64Array.from(solta.getAttribute("position").array, (medida) => medida * 100);
  const ampliada = new THREE.BufferGeometry();
  ampliada.setAttribute("position", new THREE.BufferAttribute(posicoes, 3));
  return solta.setAttribute("normal", toCreasedNormals(ampliada, angulo).getAttribute("normal"));
}

/* ---------- O corpo ---------- */

/** A secção do anel da cabeça: um retângulo de quinas redondas, com `arco` passos em cada uma. */
function secaoDaCabeca(arco: number) {
  const { meia, fina, quina } = CABECA;
  const secao: { raio: number; x: number; nRaio: number; nx: number; tom: number }[] = [];
  for (let q = 0; q < 4; q++) {
    for (let k = 0; k <= arco; k++) {
      const t = ((q + k / arco) * PI) / 2;
      const deFora = q === 0 || q === 3;
      const naQuina = k % arco !== 0;
      const porDentro = cos(t) < -0.5;
      secao.push({
        raio: (deFora ? 1 : -1) * (meia - quina) + quina * cos(t),
        x: (q < 2 ? 1 : -1) * (fina - quina) + quina * sin(t),
        nRaio: cos(t),
        nx: sin(t),
        tom: naQuina ? 1.06 : porDentro ? 0.62 : 0.9,
      });
    }
  }
  return secao;
}

/** O caminho da secção: um retângulo de cantos cortados, com `leque` passos em cada canto. */
function caminhoDaCabeca(leque: number) {
  const { z, a, b, corte } = CABECA;
  const cantos = [
    [a, corte - b],
    [a, b - corte],
    [a - corte, b],
    [corte - a, b],
    [-a, b - corte],
    [-a, corte - b],
    [corte - a, -b],
    [a - corte, -b],
  ] as const;
  return cantos.flatMap(([cz, cy], i) =>
    Array.from({ length: leque + 1 }, (_, k) => {
      const t = ((i - 1 + k / leque) * PI) / 4;
      return { z: z + cz, y: cy, dz: cos(t), dy: sin(t) }; // dz e dy: para que lado fica o lado de fora
    }),
  );
}

/** A cabeça é o zero da letra dos títulos, deitado na haste. */
export function fazCabeca(fino: boolean) {
  const secao = secaoDaCabeca(fino ? 3 : 2);
  const caminho = caminhoDaCabeca(fino ? 3 : 2);
  const posicoes: number[] = [];
  const normais: number[] = [];
  const tons: number[] = [];
  const indices: number[] = [];

  // Os dois dão a volta: depois do último ponto vem o primeiro
  const ponto = (i: number, j: number) => (i % caminho.length) * secao.length + (j % secao.length);
  caminho.forEach((c, i) => {
    secao.forEach((s, j) => {
      posicoes.push(s.x, c.y + c.dy * s.raio, c.z + c.dz * s.raio);
      normais.push(s.nx, c.dy * s.nRaio, c.dz * s.nRaio);
      tons.push(s.tom);
      indices.push(ponto(i, j), ponto(i, j + 1), ponto(i + 1, j));
      indices.push(ponto(i, j + 1), ponto(i + 1, j + 1), ponto(i + 1, j));
    });
  });

  const forma = new THREE.BufferGeometry();
  forma.setAttribute("position", new THREE.Float32BufferAttribute(posicoes, 3));
  forma.setAttribute("normal", new THREE.Float32BufferAttribute(normais, 3));
  forma.setAttribute("tom", new THREE.Float32BufferAttribute(tons, 1));
  forma.setIndex(indices);
  return forma.toNonIndexed();
}

/** O perfil da haste, da ponta até o pescoço que some dentro da cabeça. */
const PERFIL: readonly (readonly [raio: number, z: number, tom: number])[] = [
  // a ponta
  [0, -0.08, 0.9],
  [0.0062, -0.08, 0.95],
  [0.0088, -0.0772, 1],
  [0.0088, 0.0062, 0.6],
  // o encosto, que para na chapa da fechadura
  [0.0165, 0.0066, 0.8],
  [0.0185, 0.0088, 1.05],
  [0.0185, 0.0156, 1.05],
  [0.0165, 0.0178, 1],
  [0.0122, 0.0186, 0.55],
  // o corpo
  [0.0112, 0.0215, 0.8],
  [0.0112, 0.096, 0.85],
  [0.0118, 0.0985, 0.55],
  // um filete e o anel
  [0.0145, 0.0992, 0.9],
  [0.0152, 0.101, 1.05],
  [0.0145, 0.1028, 0.9],
  [0.0122, 0.1036, 0.5],
  [0.0122, 0.1056, 0.5],
  [0.0172, 0.1064, 0.85],
  [0.02, 0.1092, 1.05],
  [0.0205, 0.1125, 1.05],
  [0.02, 0.1158, 1.05],
  [0.0172, 0.1186, 0.85],
  // o pescoço
  [0.0128, 0.1194, 0.5],
  [0.0118, 0.1218, 0.7],
  [0.0104, 0.126, 0.85],
  [0.0086, 0.131, 0.8],
  [0, 0.134, 0.8],
];

/** O tom do ponto do perfil mais próximo de z. */
function tomDoPerfil(z: number) {
  let perto = PERFIL[0]!;
  for (const ponto of PERFIL) {
    if (abs(ponto[1] - z) < abs(perto[1] - z)) perto = ponto;
  }
  return perto[2];
}

export function fazHaste(fino: boolean) {
  const perfil = pontos(PERFIL.map(([raio, z]) => [raio, z] as const));
  const torneada = new THREE.LatheGeometry(perfil, fino ? 40 : 18).rotateX(PI / 2);
  return comTom(comQuinas(torneada, 1.05), (_x, _y, z) => tomDoPerfil(z));
}

/** O palhetão: dentes de alturas diferentes, como os números de um segredo. Cada ponto é [z, y]. */
const DENTES = [
  [-0.071, 0],
  [-0.071, -0.041],
  [-0.0605, -0.041],
  [-0.0605, -0.0275],
  [-0.0525, -0.0275],
  [-0.0525, -0.045],
  [-0.041, -0.045],
  [-0.041, -0.031],
  [-0.0335, -0.031],
  [-0.0335, -0.021],
  [-0.0275, -0.021],
  [-0.0275, -0.045],
  [-0.0165, -0.045],
  [-0.0165, 0],
] as const;

export function fazPalhetao(fino: boolean) {
  const chapa = new THREE.ExtrudeGeometry(new THREE.Shape(pontos(DENTES)), {
    depth: 0.0066,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0012,
    bevelOffset: -0.0012,
    bevelSegments: fino ? 2 : 1,
    steps: 1,
  });
  const noLugar = chapa.translate(0, 0, -0.0033).rotateY(-PI / 2);
  return comTom(comQuinas(noLugar, 0.3), (_x, _y, _z, nx) => (abs(nx) > 0.9 ? 0.92 : 1.05));
}

/* ---------- Uma malha só ---------- */

/** Só o que o metal usa: posição, normal e tom. */
function limpa(peca: THREE.BufferGeometry) {
  const solta = peca.index ? peca.toNonIndexed() : peca;
  if (!solta.hasAttribute("tom")) comTom(solta, () => 1);
  const forma = new THREE.BufferGeometry();
  for (const nome of ["position", "normal", "tom"]) forma.setAttribute(nome, solta.getAttribute(nome));
  return forma;
}

/** Junta peças de metal numa malha só e estende nelas a mesma textura de riscos, na mesma medida. */
export function junta(...pecas: THREE.BufferGeometry[]) {
  const forma = mergeGeometries(pecas.map(limpa));
  const p = forma.getAttribute("position");
  const n = forma.getAttribute("normal");
  const tom = forma.getAttribute("tom");
  const uv = new Float32Array(p.count * 2);
  const cor = new Float32Array(p.count * 3);

  for (let i = 0; i < p.count; i += 3) {
    // O lado para onde o triângulo olha decide de onde os riscos são projetados nele
    let x = 0;
    let y = 0;
    let z = 0;
    for (let k = i; k < i + 3; k++) {
      x += abs(n.getX(k));
      y += abs(n.getY(k));
      z += abs(n.getZ(k));
    }
    const deFrente = z > x && z > 1.1 * y;
    for (let k = i; k < i + 3; k++) {
      uv[2 * k] = (deFrente ? p.getY(k) : p.getZ(k)) / 0.17;
      uv[2 * k + 1] = (deFrente || y > x ? p.getX(k) + 0.07 : p.getY(k)) / 0.17;
      cor.fill(tom.getX(k), 3 * k, 3 * k + 3);
    }
  }
  forma.deleteAttribute("tom");
  forma.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  forma.setAttribute("color", new THREE.BufferAttribute(cor, 3));
  return forma;
}

/* ---------- A etiqueta ---------- */

/** A argola dá quase duas voltas, como as de chaveiro. O alto do fio é o ponto de onde tudo pende. */
class Espira extends THREE.Curve<THREE.Vector3> {
  constructor() {
    super();
  }

  override getPoint(t: number, alvo = new THREE.Vector3()) {
    const a = PI / 2 + 0.5 + t * 3.86 * PI;
    const deLado = (suave(t, 0.4, 0.6) - 0.5) * 2 * ARGOLA.fio; // a segunda volta corre ao lado da primeira
    return alvo.set(ARGOLA.raio * cos(a), ARGOLA.raio * (sin(a) - 1), deLado);
  }
}

export function fazArgola(fino: boolean) {
  const { raio, fio } = ARGOLA;
  if (fino) return junta(new THREE.TubeGeometry(new Espira(), 84, fio, 7));
  return junta(new THREE.TorusGeometry(raio, fio, 7, 26).translate(0, -raio, 0));
}

/** O anel de metal em volta do furo da etiqueta. */
export function fazIlhos(fino: boolean) {
  const anel = new THREE.TorusGeometry(PLACA.furo + 0.0022, 0.0027, fino ? 8 : 6, fino ? 28 : 18);
  return junta(anel.scale(1, 1, 1.9));
}

/** O contorno da plaqueta: cantos de cima cortados, como os botões do site, e o furo na origem. */
function contornoDaPlaqueta() {
  const { largura, altura, corte, furo, alto } = PLACA;
  const m = largura / 2;
  const pe = alto - altura;
  const raio = 0.007; // dos cantos de baixo
  const contorno = new THREE.Shape();
  contorno.moveTo(raio - m, pe);
  contorno.lineTo(m - raio, pe);
  contorno.absarc(m - raio, pe + raio, raio, -PI / 2, 0);
  contorno.lineTo(m, alto - corte);
  contorno.lineTo(m - corte, alto);
  contorno.lineTo(corte - m, alto);
  contorno.lineTo(-m, alto - corte);
  contorno.lineTo(-m, pe + raio);
  contorno.absarc(raio - m, pe + raio, raio, PI, PI * 1.5);
  contorno.holes.push(new THREE.Path().absarc(0, 0, furo, 0, 2 * PI, true));
  return contorno;
}

/** A plaqueta. Frente e verso recebem o mesmo desenho, os dois legíveis. */
export function fazPlaqueta(fino: boolean) {
  const { largura, altura, alto, grossura } = PLACA;
  const chanfro = 0.0014;
  const chapa = new THREE.ExtrudeGeometry(contornoDaPlaqueta(), {
    depth: grossura - 2 * chanfro,
    bevelEnabled: true,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelOffset: -chanfro,
    bevelSegments: fino ? 2 : 1,
    curveSegments: fino ? 9 : 5,
  });
  const forma = comQuinas(chapa.translate(0, 0, chanfro - grossura / 2), 0.3);

  const p = forma.getAttribute("position");
  const uv = forma.getAttribute("uv");
  const pe = alto - altura;
  for (let i = 0; i < p.count; i += 3) {
    const lado = Math.sign(p.getZ(i));
    // A espessura fica lisa, sem pedaço do número
    const naEspessura = lado !== Math.sign(p.getZ(i + 1)) || lado !== Math.sign(p.getZ(i + 2));
    for (let k = i; k < i + 3; k++) {
      if (naEspessura) uv.setXY(k, 0.03, 0.4);
      else uv.setXY(k, 0.5 + (lado * p.getX(k)) / largura, (p.getY(k) - pe) / altura);
    }
  }
  forma.clearGroups();
  return forma;
}
