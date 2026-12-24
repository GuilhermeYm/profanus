// A chave da 404: nasce fora do quadro, entra na fechadura da 403, dá um quarto de volta e segue com a folha.
// Tudo é conta sobre entra, giro e abre, nunca sobre o tempo: a mesma posição da rolagem dá a mesma imagem.
import * as THREE from "three";
import {
  ARGOLA,
  CABECA,
  PLACA,
  fazArgola,
  fazCabeca,
  fazHaste,
  fazIlhos,
  fazPalhetao,
  fazPlaqueta,
  junta,
  suave,
  trecho,
} from "./chave-pecas";
import { pintaEstudio, pintaPlaqueta, pintaRiscos } from "./chave-pintura";
import { aplicaLuz } from "./luz";
import { ABERTURA } from "./medidas";
import type { OpcoesDoPalco } from "./parede";
import { descarta } from "./pecas";
import { pendulo } from "./pendulo";
import { letraPronta } from "./pintura";

/** Onde a chave está em cada gesto, tudo de 0 a 1. */
export interface PoseDaChave {
  /** 0 fora do quadro, 1 dentro da fechadura. */
  entra?: number;
  /** Um quarto de volta. */
  giro?: number;
  /** A porta. */
  abre?: number;
}

export interface Chave {
  /** Vai dentro da folha da 403, para girar com ela. */
  grupo: THREE.Group;
  etiqueta: THREE.Group;
  /** Chame depois de `parede.abre()`: a etiqueta desconta o giro da folha. */
  poe: (pose?: PoseDaChave) => void;
  /** Devolve a memória da placa de vídeo. A chave não serve mais depois disso. */
  libera: () => void;
}

const { PI, abs, cos, sin } = Math;
const { lerp } = THREE.MathUtils;
const GRAU = PI / 180;

const FRENTE = new THREE.Vector3(0, 0, 1);
const CIMA = new THREE.Vector3(0, 1, 0);
const BAIXO = new THREE.Vector3(0, -1, 0);

/* ---------- As malhas ---------- */

function montaMalhas(fino: boolean, fonte: string) {
  const riscos = pintaRiscos(fino ? 512 : 256);
  riscos.wrapS = THREE.MirroredRepeatWrapping;
  riscos.wrapT = THREE.MirroredRepeatWrapping;
  const estudio = pintaEstudio();
  estudio.mapping = THREE.EquirectangularReflectionMapping;
  const pintura = pintaPlaqueta(fino ? 640 : 320, fonte);

  const aco = new THREE.MeshStandardMaterial({
    color: 0xd2d0cc,
    vertexColors: true,
    roughness: 0.5,
    roughnessMap: riscos,
    metalness: 1,
    envMap: estudio,
    envMapIntensity: 1.5,
  });
  const esmalte = new THREE.MeshStandardMaterial({
    map: pintura,
    color: 0xe4dfdf,
    roughness: 0.42,
    envMap: estudio,
    envMapIntensity: 1.8,
  });
  aco.onBeforeCompile = aplicaLuz;
  esmalte.onBeforeCompile = aplicaLuz;

  const corpo = new THREE.Mesh(junta(fazCabeca(fino), fazHaste(fino), fazPalhetao(fino)), aco);
  const argola = new THREE.Mesh(fazArgola(fino), aco);
  const ilhos = new THREE.Mesh(fazIlhos(fino), aco);
  const plaqueta = new THREE.Group();
  plaqueta.add(new THREE.Mesh(fazPlaqueta(fino), esmalte), ilhos);
  plaqueta.position.y = ARGOLA.fio - 2 * ARGOLA.raio - PLACA.furo; // o furo descansa no fio
  const etiqueta = new THREE.Group();
  etiqueta.add(argola, plaqueta);

  const grupo = new THREE.Group();
  grupo.add(corpo, etiqueta);
  grupo.position.set(0.8, -0.11, 0.05); // o buraco da fechadura, nas medidas da folha
  grupo.traverse((objeto) => {
    objeto.castShadow = fino;
    objeto.frustumCulled = false;
  });
  return { grupo, corpo, etiqueta, argola, plaqueta, esmalte, texturas: [riscos, estudio, pintura] };
}

/* ---------- O gesto ---------- */

// O caminho nasce abaixo do quadro, à esquerda, em qualquer proporção de tela, e chega na linha do buraco.
// Dali em diante é reto.
const RETO = 0.15;
const CURVA = new THREE.CubicBezierCurve3(
  new THREE.Vector3(-0.45, -0.55, 1.4),
  new THREE.Vector3(-0.1, 0.15, 0.95),
  new THREE.Vector3(0, 0, 0.5),
  new THREE.Vector3(0, 0, RETO),
);

/** Quanto falta andar. Em 0,86 a chave encosta; o resto é a etiqueta assentando. */
function falta(entra: number) {
  const naCurva = CURVA.getLength() * (1 - sin((PI / 2) * trecho(entra, 0, 0.7)));
  const noReto = RETO * (1 - suave(entra, 0.6, 0.86));
  return naCurva + noReto;
}

/**
 * Um quarto de volta com peso: resiste, passa e encosta.
 * Anti-horário, que é o lado de destrancar com a dobradiça à esquerda.
 */
function volta(giro: number) {
  const resiste = 0.1 * suave(giro, 0, 0.42);
  const passa = 0.9 * suave(giro, 0.22, 0.8);
  const encosta = 0.022 * sin(PI * trecho(giro, 0.62, 1)) ** 2;
  return ((resiste + passa + encosta) * PI) / 2;
}

/** Põe a chave no lugar e devolve onde a argola se apoia na cabeça. O ponto vale até a próxima chamada. */
type Mao = (entra: number, angulo: number) => THREE.Vector3;

function criaMao(corpo: THREE.Object3D): Mao {
  const { b, z, meia, fina, quina } = CABECA;
  const apoio = new THREE.Vector3();
  const mira = new THREE.Euler(0, 0, 0, "YXZ");
  const gira = new THREE.Quaternion();

  return (entra, angulo) => {
    const resta = falta(entra);
    if (resta > RETO) CURVA.getPointAt(1 - (resta - RETO) / CURVA.getLength(), corpo.position);
    else corpo.position.set(0, 0, resta);

    // No voo, ela mostra o perfil e pega a luz
    const longe = trecho(resta - RETO, 0, 1.15);
    const k = suave(longe);
    mira.set(24 * GRAU * k, -34 * GRAU * k, 26 * GRAU * suave(longe, 0, 0.6));
    corpo.quaternion.setFromEuler(mira).multiply(gira.setFromAxisAngle(FRENTE, angulo));

    apoio.set(0, -b, z + 0.006).applyQuaternion(corpo.quaternion).add(corpo.position);
    apoio.y += (meia - quina) * abs(cos(angulo)) + (fina - quina) * abs(sin(angulo)) + quina + ARGOLA.fio;
    return apoio;
  };
}

/* ---------- O balanço da etiqueta ---------- */

/** Quantos segundos cada gesto levaria feito com a mão. É só para o balanço ter o peso certo. */
const TEMPO = { entra: 1.6, giro: 0.7, abre: 1.15 };

/** Um pêndulo para cada gesto. Cada um continua balançando nos gestos seguintes. */
function criaBalancos(segura: Mao) {
  return {
    naEntrada: pendulo({
      onde: (k, ponto) => ponto.copy(segura(k, 0)),
      dura: TEMPO.entra,
      passa: TEMPO.giro + TEMPO.abre,
      forca: 0.35,
      atrito: 0.3,
    }),
    noGiro: pendulo({
      onde: (k, ponto) => ponto.copy(segura(1, volta(k))),
      dura: TEMPO.giro,
      passa: TEMPO.abre,
      forca: 0.8,
      atrito: 0.3,
    }),
    naPorta: pendulo({
      onde: (k, ponto) => {
        const angulo = ABERTURA * suave(k, 0.08, 1);
        ponto.set(0.85 * cos(angulo) - 0.26 * sin(angulo), 0, 0.85 * sin(angulo) + 0.26 * cos(angulo));
      },
      dura: TEMPO.abre,
      passa: 0,
      forca: 0.21,
      atrito: 0.35,
    }),
  };
}

/* ---------- A montagem ---------- */

export async function criaChave({ simples = false, fonte }: OpcoesDoPalco): Promise<Chave> {
  await letraPronta(fonte);
  const { grupo, corpo, etiqueta, argola, plaqueta, esmalte, texturas } = montaMalhas(!simples, fonte);
  const segura = criaMao(corpo);
  const { naEntrada, noGiro, naPorta } = criaBalancos(segura);

  // No primeiro desenho a chave vai junto, sem tamanho: assim a placa de vídeo se prepara no carregamento,
  // e não quando ela aparece
  let preparada = false;
  corpo.onAfterRender = () => {
    preparada = true;
  };

  const peso = new THREE.Vector3();
  const prumo = new THREE.Quaternion();

  const chave: Chave = {
    grupo,
    etiqueta,
    poe({ entra = 0, giro = 0, abre = 0 } = {}) {
      const aparece = entra > 0;
      grupo.visible = aparece || !preparada;
      grupo.scale.setScalar(aparece ? 1 : 0);
      if (!aparece) return;
      etiqueta.position.copy(segura(entra, volta(giro)));

      // Os balanços se somam e vão sumindo: no fim de cada gesto a etiqueta assenta
      const girando = giro * TEMPO.giro;
      const abrindo = abre * TEMPO.abre;
      peso.set(0, 0, 0);
      naEntrada(entra * TEMPO.entra + girando + abrindo, peso, 1 - 0.7 * suave(entra, 0.86, 1));
      noGiro(girando + abrindo, peso, 1);
      naPorta(abrindo, peso, 1 - suave(abre, 0.58, 0.92));
      prumo.setFromUnitVectors(BAIXO, peso.setY(-1).normalize());

      // A folha gira, mas a etiqueta pende da argola: ela desconta o giro e segue de frente para a câmera
      const porta = -(grupo.parent?.rotation.y ?? 0);
      const noVoo = 14 * GRAU * sin(9.5 * entra) * (1 - entra) ** 1.5;
      const naAbertura = 9 * GRAU * sin(PI * trecho(abre, 0.08, 0.8)) ** 2;
      const torce = noVoo - naAbertura;
      etiqueta.quaternion.setFromAxisAngle(CIMA, porta).multiply(prumo);
      argola.rotation.y = -37 * GRAU + 0.5 * torce;
      plaqueta.rotation.y = lerp(24, 37, porta / ABERTURA) * GRAU + torce;

      // As luzes brancas baixam com a porta aberta, e o 404 continua legível
      esmalte.envMapIntensity = lerp(1.8, 3.8, abre);
    },
    libera() {
      descarta(grupo);
      for (const textura of texturas) textura.dispose();
    },
  };
  chave.poe();
  return chave;
}
