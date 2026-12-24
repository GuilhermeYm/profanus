// Formas simples que a parede e a chave usam para montar as suas malhas.
import * as THREE from "three";

type Ponto = readonly [x: number, y: number];

export const pontos = (lista: readonly Ponto[]) => lista.map(([x, y]) => new THREE.Vector2(x, y));

export const quadro = (largura: number, altura: number, x: number, y: number, z: number) =>
  new THREE.PlaneGeometry(largura, altura).translate(x, y, z);

export const cilindro = (raio0: number, raio1: number, altura: number, lados: number, aberto = true) =>
  new THREE.CylinderGeometry(raio0, raio1, altura, lados, 1, aberto);

type Retangulo = readonly [x0: number, y0: number, x1: number, y1: number];
/** Pontos do perfil, de dentro para fora. */
type Perfil = readonly (readonly [afastamento: number, z: number])[];

/** Um perfil que corre em volta de um retângulo, com os cantos em meia-esquadria. */
export function moldura([x0, y0, x1, y1]: Retangulo, perfil: Perfil) {
  const posicoes: number[] = [];
  const normais: number[] = [];
  const paraFora: readonly Ponto[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const cantos = (o: number): readonly Ponto[] => [
    [x0 - o, y0 - o],
    [x1 + o, y0 - o],
    [x1 + o, y1 + o],
    [x0 - o, y1 + o],
  ];
  const ponto = ([x, y]: Ponto, z: number, normal: readonly number[]) => {
    posicoes.push(x, y, z);
    normais.push(...normal);
  };

  for (let k = 0; k + 1 < perfil.length; k++) {
    const [dentro, zDentro] = perfil[k]!;
    const [fora, zFora] = perfil[k + 1]!;
    const comprimento = Math.hypot(fora - dentro, zFora - zDentro);
    const deLado = (zDentro - zFora) / comprimento;
    const deFrente = (fora - dentro) / comprimento;
    const A = cantos(dentro);
    const B = cantos(fora);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const [nx, ny] = paraFora[i]!;
      const normal = [nx * deLado, ny * deLado, deFrente];
      ponto(B[i]!, zFora, normal);
      ponto(B[j]!, zFora, normal);
      ponto(A[j]!, zDentro, normal);
      ponto(B[i]!, zFora, normal);
      ponto(A[j]!, zDentro, normal);
      ponto(A[i]!, zDentro, normal);
    }
  }

  const forma = new THREE.BufferGeometry();
  forma.setAttribute("position", new THREE.Float32BufferAttribute(posicoes, 3));
  forma.setAttribute("normal", new THREE.Float32BufferAttribute(normais, 3));
  return forma;
}

/** Só posição, direção e tom, para juntar peças diferentes numa malha só. O tom vai de 0, preto, a 1. */
export function peca(forma: THREE.BufferGeometry, tom = 1) {
  const solta = forma.index ? forma.toNonIndexed() : forma;
  const cor = new Float32Array(solta.getAttribute("position").count * 3).fill(tom);
  solta.deleteAttribute("uv");
  solta.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3));
  return solta;
}

/** A mesma peça do lado de dentro da porta. Muda a que recebeu, que precisa ter saído de `peca`. */
export function avessa(forma: THREE.BufferGeometry) {
  forma.scale(1, 1, -1);
  // Espelhar vira os triângulos do avesso: troca o segundo ponto de cada um pelo terceiro
  for (const { array, count } of Object.values(forma.attributes)) {
    for (let i = 0; i < count; i += 3) {
      for (let c = 0; c < 3; c++) {
        const segundo = i * 3 + 3 + c;
        const terceiro = segundo + 3;
        const guardado = array[segundo]!;
        array[segundo] = array[terceiro]!;
        array[terceiro] = guardado;
      }
    }
  }
  return forma;
}

const ehMalha = (objeto: THREE.Object3D): objeto is THREE.Mesh => "isMesh" in objeto;
const ehFila = (malha: THREE.Mesh): malha is THREE.InstancedMesh => "isInstancedMesh" in malha;

/** Devolve a memória da placa de vídeo usada pelas malhas de um grupo. As texturas são de quem as criou. */
export function descarta(grupo: THREE.Object3D) {
  grupo.traverse((objeto) => {
    if (!ehMalha(objeto)) return;
    objeto.geometry.dispose();
    for (const material of [objeto.material].flat()) material.dispose();
    if (ehFila(objeto)) objeto.dispose();
  });
}
