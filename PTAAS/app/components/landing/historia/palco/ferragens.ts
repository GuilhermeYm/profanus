// As ferragens da porta: fechadura, maçaneta, dobradiças e o trinco na borda da folha.
// Cada função devolve peças soltas, nas medidas da folha. Quem monta a malha junta tudo com mergeGeometries.
import * as THREE from "three";
import { naParede, type Receita, type Uniformes } from "./luz-na-parede";
import { cilindro, moldura, peca, pontos, quadro } from "./pecas";

/* ---------- O material ---------- */

/** Metal acetinado, escovado nas faces planas. A quina brilha mais, e a maçaneta faz sombra na chapa. */
const RECEITA: Receita = {
  vertice: {
    declara: "varying vec3 vPeca, vLado;",
    calcula: "vPeca = position;\nvLado = normal;",
  },
  antes: "varying vec3 vPeca, vLado;\nuniform sampler2D uMetal;",
  sombra: /* glsl */ `
float sombra(vec3 d) {
  vec3 L = noMuro(d);
  float luz = sombraDoMuro(vMuro, L);
  if (vLado.z > 0.9 && abs(vPeca.z - 0.054) < 0.003) {
    vec2 l = naFolha(L);
    float pen = 0.002 + 0.0022 * length(l);
    luz *= smoothstep(-pen, pen, daMacaneta(vPeca.xy, l, 0.038));
  }
  return luz;
}
`,
  depois: {
    map_fragment: /* glsl */ `
vec4 met = texture2D(uMetal, (abs(vLado.x) > 0.9 ? vPeca.zy : vPeca.xy) * vec2(2.3, 1.1) + 0.37);
float plana = smoothstep(0.9, 0.99, max(abs(vLado.x), abs(vLado.z)));
diffuseColor.rgb *= 1.0 + plana * ((met.r - 0.5) * 0.16 + (met.b - 0.5) * 0.24);
`,
    roughnessmap_fragment: /* glsl */ `
roughnessFactor += plana * (0.06 + (met.r - 0.5) * 0.2 + (met.b - 0.5) * 0.16);
`,
  },
  teto: "float teto = mix(0.05, mix(1.0, 0.5, plana), vColor.r);",
};

export function materialDaFerragem(uniformes: Uniformes, nome: string, definicoes?: Record<string, number>) {
  const material = new THREE.MeshStandardMaterial({
    color: 0x92929c,
    roughness: 0.34,
    metalness: 0.8,
    vertexColors: true,
  });
  return naParede(material, uniformes, nome, { ...RECEITA, definicoes });
}

/* ---------- As peças ---------- */

const { PI } = Math;

/** Onde fica o eixo da maçaneta, na folha. */
export const EIXO_DA_MACANETA = { x: 0.8, y: 0.03 };

/** O tom das dobradiças: elas ficam no escuro para não brigar com a fechadura. */
const ESCURO = 0.17;
const ALTURAS_DAS_DOBRADICAS = [0.5, 0, -0.5];

/** A cabeça e a fenda, virada em `giro`. */
const parafuso = (x: number, y: number, z: number, raio: number, lados: number, giro: number, tom = 1) => {
  const cabeca = cilindro(raio, raio * 1.12, 0.003, lados, false).rotateX(PI / 2).translate(x, y, z);
  const fenda = new THREE.PlaneGeometry(raio * 1.7, raio * 0.3).rotateZ(giro).translate(x, y, z + 0.0021);
  return [peca(cabeca, tom), peca(fenda, 0.05)];
};

/** Haste e cabo, com as pontas redondas. O eixo fica na origem, para ela poder descer. */
export const macaneta = (lados: number) => {
  const raio = 0.0125;
  const bola = () => new THREE.SphereGeometry(raio, lados, lados >> 1);
  return [
    peca(cilindro(raio, raio, 0.034, lados).rotateX(PI / 2).translate(0, 0, 0.075)),
    peca(bola().translate(0, 0, 0.092)),
    peca(cilindro(raio, raio, 0.14, lados).rotateZ(PI / 2).translate(-0.07, 0, 0.092)),
    peca(bola().translate(-0.14, 0, 0.092)),
  ];
};

/** A chapa da fechadura, com o buraco da chave furado de verdade, em (0,8; -0,11). */
export function espelho(lados: number) {
  const m = 0.038; // meia largura
  const a = 0.155; // meia altura
  const c = 0.012; // corte dos cantos
  const chapa = new THREE.Shape(
    pontos([
      [-m + c, -a],
      [m - c, -a],
      [m, -a + c],
      [m, a - c],
      [m - c, a],
      [-m + c, a],
      [-m, a - c],
      [-m, -a + c],
    ]),
  );

  // O buraco: um círculo e, embaixo, uma fenda de meia largura f
  const raio = 0.0155;
  const f = 0.0078;
  const s = Math.asin(f / raio);
  const furo = new THREE.Path();
  furo.absarc(0, -0.06, raio, -PI / 2 + s, PI * 1.5 - s, false);
  furo.lineTo(-f, -0.11);
  furo.lineTo(f, -0.11);
  chapa.holes.push(furo);

  const furada = new THREE.ExtrudeGeometry(chapa, {
    depth: 0.0085,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelOffset: -0.003,
    bevelSegments: 1,
    curveSegments: lados,
  });
  const roseta = cilindro(0.0185, 0.0215, 0.01, lados * 2, false).rotateX(PI / 2).translate(0.8, 0.03, 0.059);
  return [
    peca(furada.translate(0.8, -0.05, 0.0425)),
    peca(quadro(0.05, 0.09, 0.8, -0.13, 0.0404), 0), // o escuro de dentro do buraco
    peca(roseta),
    ...parafuso(0.8, 0.0875, 0.0555, 0.0068, lados, 0.6),
    ...parafuso(0.8, -0.1875, 0.0555, 0.0068, lados, -0.35),
  ];
}

/** Os pinos das dobradiças: três nós e o miolo. Ficam presos ao batente. */
export const pinos = (lados: number) =>
  ALTURAS_DAS_DOBRADICAS.flatMap((y) => {
    const nos = [-0.0415, 0, 0.0415].map((d) => {
      return peca(cilindro(0.0125, 0.0125, 0.0385, lados, false).translate(0.006, y + d, 0.0525), ESCURO);
    });
    const miolo = peca(cilindro(0.0085, 0.0085, 0.136, lados, false).translate(0.006, y, 0.0525), 0.06);
    return [...nos, miolo];
  });

/** As abas das dobradiças, com três parafusos cada. Andam com a folha. */
export const abas = (lados: number) =>
  ALTURAS_DAS_DOBRADICAS.flatMap((y, k) => {
    const aba = moldura(
      [0.036, y - 0.03, 0.036, y + 0.03],
      [
        [0, 0.0445],
        [0.0195, 0.0445],
        [0.022, 0.0395],
      ],
    );
    const parafusos = [-0.034, 0, 0.034].flatMap((d, j) => {
      return parafuso(0.038, y + d, 0.0452, 0.0052, lados, k + j * 0.9, ESCURO * 1.3);
    });
    return [peca(aba, ESCURO), ...parafusos];
  });

/** Fechadura, maçaneta e dobradiças para quem está longe. */
export const simplificada = () => {
  const chapa = moldura(
    [0.8, -0.167, 0.8, 0.067],
    [
      [0, 0.054],
      [0.036, 0.054],
      [0.038, 0.0395],
    ],
  );
  const cabo = cilindro(0.0125, 0.0125, 0.1525, 6).rotateZ(PI / 2).translate(0.73625, 0.03, 0.092);
  const haste = cilindro(0.0125, 0.0125, 0.05, 6, false).rotateX(PI / 2).translate(0.8, 0.03, 0.0795);
  const dobradicas = ALTURAS_DAS_DOBRADICAS.flatMap((y) => [
    peca(cilindro(0.0125, 0.0125, 0.125, 5).translate(0.006, y, 0.0525), ESCURO),
    peca(quadro(0.042, 0.102, 0.037, y, 0.0445), ESCURO),
  ]);
  return [
    peca(chapa),
    peca(quadro(0.018, 0.05, 0.8, -0.125, 0.0555), 0.02), // o buraco da chave, pintado
    peca(cabo),
    peca(haste),
    ...dobradicas,
  ];
};

/** Na borda da folha: chapa, trinco e lingueta. */
export const testa = () => [
  peca(new THREE.BoxGeometry(0.003, 0.25, 0.03).translate(0.9, -0.05, 0)),
  peca(new THREE.BoxGeometry(0.012, 0.03, 0.014).translate(0.905, 0.03, 0), 0.9),
  peca(quadro(0.016, 0.036, 0, 0, 0).rotateY(PI / 2).translate(0.9017, -0.11, 0), 0.04),
  peca(new THREE.BoxGeometry(0.004, 0.03, 0.011).translate(0.9, -0.11, 0), 0.8),
];
