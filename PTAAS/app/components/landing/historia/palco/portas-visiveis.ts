import * as THREE from "three";
import { posicionaCamera, type Lente } from "./camera";
import { CAMPO, COLUNAS, FIM_DA_NEVOA, LINHAS, TOTAL, lugar } from "./medidas";

/** Da tela mais larga ao celular em pé: a câmera muda de rota quando a altura passa da largura. */
const TELAS = [[4000, 1000], [999, 1000]] as const;

/** O trecho de x em que uma fileira aparece. */
interface Trecho {
  de: number;
  ate: number;
}

/**
 * As portas que entram no quadro em algum ponto do caminho, com a 403 em qualquer abertura e em qualquer
 * tela. As outras ficam de fora ou depois do fim da névoa, e não são desenhadas.
 */
export function portasVisiveis(): number[] {
  const fileiras: Trecho[] = Array.from({ length: LINHAS }, () => ({ de: Infinity, ate: -Infinity }));
  const quadro = new THREE.Frustum();
  const matriz = new THREE.Matrix4();

  const olha = (camera: THREE.PerspectiveCamera, lente: Lente) => {
    posicionaCamera(camera, lente);
    camera.updateMatrixWorld();
    matriz.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    quadro.setFromProjectionMatrix(matriz);
    fileiras.forEach((fileira, linha) => {
      const visto = trechoNoQuadro(quadro, lugar(linha * COLUNAS)[1]);
      if (visto.de > visto.ate) return;
      fileira.de = Math.min(fileira.de, visto.de);
      fileira.ate = Math.max(fileira.ate, visto.ate);
    });
  };

  for (const [largura, altura] of TELAS) {
    const camera = new THREE.PerspectiveCamera(CAMPO, largura / altura, 0.1, FIM_DA_NEVOA);
    for (let k = 0; k <= 20; k++) {
      const avanco = k / 20;
      olha(camera, { avanco, topo: 1, largura, altura });
      for (let j = 0; j <= 10; j++) olha(camera, { avanco, abre: j / 10, largura, altura });
    }
  }

  return Array.from({ length: TOTAL }, (_, i) => i).filter((i) => {
    const x = lugar(i)[0];
    const { de, ate } = fileiras[Math.floor(i / COLUNAS)]!;
    return x >= de && x <= ate;
  });
}

// Cada fileira aparece num trecho só. A porta é uma caixa de 1,5 por 2 por 0,19, já com folga.
function trechoNoQuadro(quadro: THREE.Frustum, y: number): Trecho {
  let de = -Infinity;
  let ate = Infinity;
  for (const { normal: n, constant } of quadro.planes) {
    const meio = constant + n.x * 0.45 + n.y * y + n.z * 0.025;
    const c = meio + Math.abs(n.x) * 0.75 + Math.abs(n.y) + Math.abs(n.z) * 0.095;
    if (n.x > 1e-6) de = Math.max(de, -c / n.x);
    else if (n.x < -1e-6) ate = Math.min(ate, -c / n.x);
    else if (c < 0) de = Infinity;
  }
  return { de, ate };
}
