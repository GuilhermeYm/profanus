// Onde cada luz está e quanto ela acende, em função do estado da cena e do que a câmera mostra.
import * as THREE from "three";
import { apontaFaixa, apontaPoca, criaLuzes, type Luzes } from "./luz";
import { COLUNAS, LINHAS, PASSO_X, PASSO_Y, PORTA, lugar } from "./medidas";
import type { Estado } from "./palco";

const { clamp, lerp, smoothstep } = THREE.MathUtils;

const Y0 = lugar(0)[1];
const COLUNA_403 = PORTA % COLUNAS;
const MEIO_403 = lugar(PORTA)[0] + 0.45;

// Em que ponto de `varre` acaba cada passada da faixa. Em pé a tela perde as portas vizinhas mais cedo, e a
// faixa se adianta para testar cada uma enquanto ela ainda aparece.
const PASSADAS = { deitada: [0.42, 0.72, 0.95], emPe: [0.26, 0.44, 0.72] } as const;

/** De `a` até `b` enquanto `x` vai de `de` até `ate`, saindo e chegando devagar. */
function desliza(x: number, de: number, ate: number, a: number, b: number) {
  const k = clamp((x - de) / (ate - de), 0, 1);
  return lerp(a, b, 0.5 - 0.5 * Math.cos(Math.PI * k));
}

/**
 * Onde a faixa está, em portas contadas a partir da 403: entra pela esquerda, vai até a última porta inteira
 * da direita, volta até passar da 403 e para nela. Cada passada é mais curta que a anterior.
 */
function caminhoDaFaixa(
  varre: number,
  [ida, volta, chegada]: readonly [number, number, number],
  esquerda: number,
  direita: number,
  passa: number,
) {
  let portas = desliza(varre, volta, chegada, passa, 0);
  if (varre < ida) portas = desliza(varre, 0, ida, esquerda, direita);
  else if (varre < volta) portas = desliza(varre, ida, volta, direita, passa);
  return portas - 0.1 * Math.sin(2 * Math.PI * portas); // demora um instante no meio de cada porta
}

export interface Iluminacao {
  luzes: Luzes;
  /** Leva a faixa ao lugar dela e devolve o número da porta que ela testa. Chame com a câmera já no lugar. */
  varre: (varre: number) => number;
  /** Aponta e acende tudo. `desvio` é o quanto a luz macia está fora do foco. */
  acende: (estado: Estado, desvio: { x: number; y: number }) => void;
}

export function criaIluminacao(
  cena: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  cor: number,
  sombra: boolean,
): Iluminacao {
  const luzes = criaLuzes(cor, sombra);
  const { principal, macia, faixa } = luzes;
  for (const luz of [principal, macia, faixa]) cena.add(luz, luz.target);

  const naFaixa = { x: 0, y: 0, forca: 0 };
  const olhar = new THREE.Vector3();
  const direcao = new THREE.Vector3();
  const projecao = new THREE.Matrix4();

  /** O ponto da parede que aparece em (u, v) da tela, que vai de -1 a 1. Vale até a próxima chamada. */
  function naParede(u: number, v: number) {
    const { position } = camera;
    olhar.set(u, v, 0.5).unproject(camera).sub(position);
    const ate = olhar.z < -1e-3 ? Math.min(-position.z / olhar.z, 60) : 60;
    return olhar.multiplyScalar(ate).add(position);
  }

  /** Quantas portas cabem entre a 403 e o ponto u da tela, na horizontal. */
  const portasAte = (u: number) => Math.abs(naParede(u, 0).x - MEIO_403) / PASSO_X;

  /** A fileira de portas que passa pelo meio da tela, na altura em que a faixa a cruza. */
  function fileiraDoMeio(x: number) {
    const { elements: m } = projecao.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const y = -(m[1] * x + m[13]) / m[5];
    return clamp(Math.round((y - Y0) / PASSO_Y), 0, LINHAS - 1);
  }

  return {
    luzes,

    varre(varre) {
      const deitada = camera.aspect >= 1;
      // Deitada, o texto cobre a esquerda da tela, e a faixa trabalha do meio para a direita
      const esquerda = clamp(deitada ? portasAte(-0.27) : portasAte(-1) - 0.42, 0, 5);
      const direita = clamp(portasAte(1) - 0.42, 0, 3.6);
      const passa = -Math.min(1.1, esquerda + (deitada ? 0 : 0.25));
      const passadas = deitada ? PASSADAS.deitada : PASSADAS.emPe;
      const portas = caminhoDaFaixa(clamp(varre, 0, 1), passadas, -esquerda, direita, passa);
      naFaixa.x = MEIO_403 + portas * PASSO_X;
      naFaixa.forca = smoothstep(varre, 0, 0.07);

      const fileira = fileiraDoMeio(naFaixa.x);
      naFaixa.y = Y0 + fileira * PASSO_Y;
      // O brilho pesa um nada para a esquerda do tubo, e o número acompanha o brilho
      const coluna = clamp(COLUNA_403 + Math.round(portas - 0.06), 0, COLUNAS - 1);
      return fileira * COLUNAS + coluna + 100;
    },

    acende({ abre, luz, topo, foco, varre }, desvio) {
      const { x: olhoX, y: olhoY, z } = camera.position;
      const longe = 5.5 + 1.55 * z;
      const parada = smoothstep(varre, 0.8, 1);
      const branco = luz * (1 - 0.6 * abre) * (1 - lerp(0.74, 0.5, parada) * naFaixa.forca);

      // Acompanha a macia só um pouco: com o cursor no texto, o outro lado da parede continua aceso
      const largo = Math.min(7, 0.06 + 0.73 * z);
      const alvo = naParede(foco[0] + 0.25 * topo * desvio.x, foco[1] + 0.25 * topo * desvio.y);
      apontaPoca(principal, alvo, direcao.set(-0.95, 1.05, 0.62), longe, largo);
      principal.intensity = 7.6 * branco;

      const ponto = naParede(foco[0] + topo * desvio.x, foco[1] + topo * desvio.y);
      const aberta = 0.2 + 0.3 * z;
      const raio = Math.min(camera.aspect < 1 ? 1.9 : 2.9, aberta);
      apontaPoca(macia, ponto, direcao.set(ponto.x - olhoX, ponto.y - olhoY, z), longe, raio);
      macia.intensity = (5 + 0.9 * (aberta - raio)) * branco;

      // Rente à parede enquanto anda. Ao parar na 403 ela recua, abre um pouco e vira a luz da cena da chave
      const recuo = lerp(0.4, 1.3, parada);
      apontaFaixa(faixa, {
        x: naFaixa.x,
        y: naFaixa.y + 0.32 * parada,
        recuo: 0.04 + recuo,
        lado: (recuo * (olhoX - naFaixa.x)) / z,
        meiaLargura: lerp(1.15, 1.3, parada),
        fecho: lerp(0.03, 0.6, parada),
      });
      const forca = lerp(Math.min(20, 11 + z), 8.5, parada);
      faixa.intensity = forca * recuo * naFaixa.forca * luz * (1 - abre) ** 2;

      // No escuro, só as quinas do metal ainda aparecem
      cena.environmentIntensity = 0.1 + 0.45 * branco + 0.3 * (1 - Math.min(1, luz)) ** 2;
    },
  };
}
