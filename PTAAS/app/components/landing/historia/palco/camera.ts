import { Vector3, type PerspectiveCamera } from "three";

type Ponto = [x: number, y: number, z: number];

interface Parada {
  pos: Ponto;
  alvo: Ponto;
}

interface Rota {
  topo: Parada;
  chave: Parada;
  aberta: Parada;
  /** Quanto da altura da tela a parede desce no topo, para ficar embaixo do texto. */
  desvio: number;
}

/** O caminho da câmera: sempre pela direita da porta, num ritmo só. */
const ROTAS: { deitada: Rota; emPe: Rota } = {
  deitada: {
    topo: { pos: [11.5, 1.6, 9.5], alvo: [3.2, 0.1, 0] },
    chave: { pos: [5.05, 0.2, 1.75], alvo: [3.82, 0.08, 0.05] },
    aberta: { pos: [5.45, 0.15, 3.2], alvo: [3.62, -0.1, 0.1] },
    desvio: 0,
  },
  emPe: {
    topo: { pos: [13, 2.2, 12.8], alvo: [3.75, 0, 0] },
    chave: { pos: [4.92, -0.02, 2.75], alvo: [3.88, -0.2, 0.05] },
    aberta: { pos: [5.1, 0.1, 3.7], alvo: [3.62, -0.3, 0.1] },
    desvio: 0.27,
  },
};

const MEIO_DA_PORTA = new Vector3(3.75, 0, 0); // a 403
const direcao = new Vector3();
const chegada = new Vector3();
const alvo = new Vector3();
const auxiliar = new Vector3();

export interface Lente {
  /** 0 no topo da página, 1 na fechadura. */
  avanco?: number;
  /** 0 com a porta fechada, 1 com ela aberta. */
  abre?: number;
  /** 1 com o texto do topo na tela, 0 depois que ele sai. */
  topo?: number;
  largura?: number;
  altura?: number;
}

/** Põe a câmera no ponto do caminho. Com a tela mais alta que larga, vale a rota em pé. */
export function posicionaCamera(
  camera: PerspectiveCamera,
  { avanco = 0, abre = 0, topo = 0, largura = 1, altura = 1 }: Lente = {},
): void {
  const rota = camera.aspect < 1 ? ROTAS.emPe : ROTAS.deitada;
  direcao.fromArray(rota.topo.pos).sub(MEIO_DA_PORTA);
  chegada.fromArray(rota.chave.pos).sub(MEIO_DA_PORTA);
  const longe = direcao.length();
  const perto = chegada.length();
  const distancia = longe * (perto / longe) ** avanco; // a porta cresce sempre na mesma proporção
  const resta = (distancia - perto) / (longe - perto);

  direcao.normalize().lerp(chegada.normalize(), avanco).normalize();
  camera.position.copy(MEIO_DA_PORTA).addScaledVector(direcao, distancia);
  camera.position.lerp(auxiliar.fromArray(rota.aberta.pos), abre);
  alvo.fromArray(rota.chave.alvo).lerp(auxiliar.fromArray(rota.topo.alvo), resta);
  alvo.lerp(auxiliar.fromArray(rota.aberta.alvo), abre);

  if (rota.desvio && topo) {
    camera.setViewOffset(largura, altura, 0, -rota.desvio * topo * altura, largura, altura);
  } else {
    camera.clearViewOffset();
  }
  camera.lookAt(alvo);
}
