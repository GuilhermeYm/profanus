// A parede: 600 portas com batente, número e fechadura. A 403, da história, abre sobre um corredor vermelho.
// Relevo, número, sombra do batente e luz vermelha saem do material, e não de malha nem de mapa de sombra.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { formaDoBatente, formaDoRebaixo, materialDoBatente } from "./batente";
import { criaCorredor } from "./corredor";
import {
  EIXO_DA_MACANETA,
  abas,
  espelho,
  macaneta,
  materialDaFerragem,
  pinos,
  simplificada,
  testa,
} from "./ferragens";
import { materialDaFolha } from "./folha";
import { GIRA, naParede } from "./luz-na-parede";
import { ABERTURA, COLUNAS, PORTA, TOTAL, lugar } from "./medidas";
import { avessa, descarta, pontos, quadro } from "./pecas";
import { algarismos, letraPronta, metalEscovado, respira, sorteio, type Sorteio } from "./pintura";
import { portasVisiveis } from "./portas-visiveis";

export { ABERTURA, COLUNAS, LINHAS, PORTA, lugar } from "./medidas";

export interface OpcoesDoPalco {
  /** Menos triângulos, texturas menores e nenhum mapa de sombra: para celular. */
  simples?: boolean;
  /** A família da letra dos títulos, pronta para CSS. */
  fonte: string;
}

export interface Parede {
  grupo: THREE.Group;
  /** A folha da 403. O que for posto aqui gira com ela. */
  folha: THREE.Group;
  /**
   * 0 fechada, 1 aberta. Primeiro a maçaneta desce; depois a folha gira, o vermelho aparece e ela volta.
   */
  abre: (k: number) => void;
  /** Devolve a memória da placa de vídeo. A parede não serve mais depois disso. */
  libera: () => void;
}

/** Até este ponto da abertura só a maçaneta desce. A folha se solta depois. */
const SOLTA = 0.08;
/** Quanto a maçaneta desce, em radianos. */
const DESCIDA = 0.62;

const suave = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/* ---------- As portas fechadas ---------- */

/** O que uma porta tem de diferente da outra, pelo índice dela. */
interface Sortes {
  /** O tom da folha. */
  tons: number[];
  /** O pedaço do metal escovado que aparece nela. */
  pedacos: number[];
}

const sorteiaPortas = (sorte: Sorteio): Sortes => ({
  tons: Array.from({ length: TOTAL }, () => 0.82 + sorte() * 0.3),
  pedacos: Array.from({ length: TOTAL }, () => sorte()),
});

/** O que o material da folha precisa saber da porta: os três algarismos e o pedaço de metal. */
function dadosDaPorta(i: number, { pedacos }: Sortes) {
  const numero = i + 100;
  return [Math.floor(numero / 100), Math.floor(numero / 10) % 10, numero % 10, pedacos[i]!];
}

/** A mesma peça em cada porta da lista, desenhada de uma vez só. */
function enfileira(forma: THREE.BufferGeometry, material: THREE.Material, portas: readonly number[]) {
  const fila = new THREE.InstancedMesh(forma, material, portas.length);
  const matriz = new THREE.Matrix4();
  portas.forEach((i, k) => fila.setMatrixAt(k, matriz.makeTranslation(...lugar(i))));
  return fila;
}

/** As folhas: um retângulo por porta. */
function criaFolhas(material: THREE.Material, portas: readonly number[], sortes: Sortes) {
  const forma = quadro(0.9, 1.5, 0.45, 0, 0.04).deleteAttribute("uv");
  const dados = new Float32Array(portas.flatMap((i) => dadosDaPorta(i, sortes)));
  forma.setAttribute("porta", new THREE.InstancedBufferAttribute(dados, 4));
  const folhas = enfileira(forma, material, portas);
  const cor = new THREE.Color();
  portas.forEach((i, k) => folhas.setColorAt(k, cor.setScalar(sortes.tons[i]!)));
  return folhas;
}

const linhaDe = (i: number) => Math.floor(i / COLUNAS);
const colunaDe = (i: number) => i % COLUNAS;

/** As ferragens: completas nas portas que chegam perto da câmera, simplificadas nas outras. */
function criaFerragens(material: THREE.Material, portas: readonly number[], simples: boolean) {
  const lados = simples ? 8 : 14;
  const vizinhas = simples ? 2 : 3;
  const ehVizinha = (i: number) => {
    const linhas = Math.abs(linhaDe(i) - linhaDe(PORTA));
    const colunas = Math.abs(colunaDe(i) - colunaDe(PORTA));
    return linhas < 2 && colunas < vizinhas;
  };
  const { x, y } = EIXO_DA_MACANETA;
  const completa = mergeGeometries([
    ...espelho(simples ? 6 : 10),
    ...macaneta(lados).map((forma) => forma.translate(x, y, 0)),
    ...pinos(lados),
    ...abas(8),
  ]);
  return {
    perto: enfileira(completa, material, portas.filter(ehVizinha)),
    longe: enfileira(
      mergeGeometries(simplificada()),
      material,
      portas.filter((i) => !ehVizinha(i)),
    ),
  };
}

/* ---------- A 403 ---------- */

interface Materiais {
  folha: THREE.Material;
  metal: THREE.Material;
}

/** A folha da 403: uma caixa com ferragens dos dois lados. A maçaneta é outra malha, para poder descer. */
function criaFolha403({ folha: chapa, metal }: Materiais, dados: readonly number[], simples: boolean) {
  const lados = simples ? 8 : 14;

  const forma = new THREE.BoxGeometry(0.9, 1.5, 0.08).translate(0.45, 0, 0).deleteAttribute("uv");
  const emCadaCanto = Array.from({ length: forma.getAttribute("position").count }, () => dados).flat();
  forma.setAttribute("porta", new THREE.Float32BufferAttribute(emCadaCanto, 4));

  const presas = mergeGeometries([
    ...espelho(simples ? 8 : 12),
    ...espelho(simples ? 6 : 10).map(avessa),
    ...abas(8),
    ...testa(),
  ]);
  const alavancas = mergeGeometries([...macaneta(lados), ...macaneta(lados).map(avessa)]);
  const alavanca = new THREE.Mesh(alavancas, metal);
  alavanca.position.set(EIXO_DA_MACANETA.x, EIXO_DA_MACANETA.y, 0);

  const folha = new THREE.Group();
  folha.add(new THREE.Mesh(forma, chapa), new THREE.Mesh(presas, metal), alavanca);
  return { folha, alavanca };
}

/** O fundo da parede, com um buraco atrás da 403. */
function formaDoFundo() {
  const [x, y] = lugar(PORTA);
  const fundo = new THREE.Shape(
    pontos([
      [-32, -18],
      [32, -18],
      [32, 18],
      [-32, 18],
    ]),
  );
  const vao = pontos([
    [x, y - 0.75],
    [x, y + 0.75],
    [x + 0.9, y + 0.75],
    [x + 0.9, y - 0.75],
  ]);
  fundo.holes.push(new THREE.Path(vao));
  return new THREE.ShapeGeometry(fundo);
}

/* ---------- A montagem ---------- */

export async function criaParede({ simples = false, fonte }: OpcoesDoPalco): Promise<Parede> {
  await letraPronta(fonte);
  const sorte = sorteio();
  const letras = await algarismos(simples ? 128 : 200, fonte);
  const metal = await metalEscovado(simples ? 512 : 1024, 256, sorte);
  await respira();

  const uAberta = { value: new THREE.Vector3(0, 1, 0) };
  const uGiro = { value: 0 };
  const uniformes = { uAberta, uGiro, uMetal: { value: metal } };
  const daFolha = { ...uniformes, uAlgarismos: { value: letras.mapa }, larguras: { value: letras.larguras } };

  const sortes = sorteiaPortas(sorte);
  const visiveis = portasVisiveis();
  const fechadas = visiveis.filter((i) => i !== PORTA);

  await respira();
  const folhas = criaFolhas(materialDaFolha(daFolha, "folha"), fechadas, sortes);
  const batentes = enfileira(formaDoBatente(), materialDoBatente(uniformes), visiveis);

  await respira();
  const ferragens = criaFerragens(materialDaFerragem(uniformes, "ferragem"), fechadas, simples);

  await respira();
  const materiais403 = {
    metal: materialDaFerragem(uniformes, "ferragem403", GIRA),
    folha: materialDaFolha(daFolha, "folha403", GIRA),
  };
  const { folha, alavanca } = criaFolha403(materiais403, dadosDaPorta(PORTA, sortes), simples);

  // O que fica parado em volta dela: os pinos das dobradiças e o rebaixo do batente, onde ela encosta
  const formaDosPinos = mergeGeometries(pinos(simples ? 8 : 14));
  const pinos403 = new THREE.Mesh(formaDosPinos, materialDaFerragem(uniformes, "ferragem"));
  const rebaixo = new THREE.Mesh(formaDoRebaixo(), materialDoBatente(uniformes));
  for (const parte of [folha, pinos403, rebaixo]) parte.position.set(...lugar(PORTA));

  const escuro = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 });
  const fundo = new THREE.Mesh(formaDoFundo(), naParede(escuro, uniformes, "fundo"));
  fundo.position.z = -0.07;
  const corredor = criaCorredor();

  const fazemSombra = [...folha.children, ferragens.perto];
  for (const malha of fazemSombra) malha.castShadow = !simples;
  for (const malha of [...fazemSombra, folhas, batentes, fundo]) malha.receiveShadow = !simples;

  const grupo = new THREE.Group();
  grupo.add(fundo, corredor, folhas, batentes, rebaixo, ferragens.perto, ferragens.longe, pinos403, folha);

  const parede: Parede = {
    grupo,
    folha,
    abre(k) {
      const aberta = Math.min(1, Math.max(0, (k - SOLTA) / (1 - SOLTA)));
      const angulo = aberta * ABERTURA;
      const descida = DESCIDA * suave(k / SOLTA) * (1 - suave((k - 0.17) / 0.25));
      folha.rotation.y = -angulo;
      alavanca.rotation.z = descida;
      uGiro.value = descida;
      uAberta.value.set(aberta, Math.cos(angulo), Math.sin(angulo));
      corredor.geometry.setDrawRange(0, aberta > 0 ? Infinity : 0);
    },
    libera() {
      descarta(grupo);
      letras.mapa.dispose();
      metal.dispose();
    },
  };
  parede.abre(0);
  return parede;
}
