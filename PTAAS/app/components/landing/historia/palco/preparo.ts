// O que o palco faz antes de aparecer, um pouco por vez, para a página não travar enquanto ele se monta.
import * as THREE from "three";

/** O programa do three, com a consulta que falta nos tipos dele. */
type Programa = NonNullable<THREE.WebGLRenderer["info"]["programs"]>[number] & { isReady: () => boolean };

export interface Fila {
  /** Devolve a vez para a página. */
  respira: () => Promise<void>;
  /** Espera a placa de vídeo terminar tudo o que já foi pedido. */
  esvazia: () => Promise<void>;
  /** Os programas que a placa já conhece. */
  programas: () => Programa[];
  /** Espera os programas ficarem prontos para uso. */
  compila: (programas: readonly Programa[]) => Promise<void>;
}

/**
 * Esperas que não prendem a página: com a fila da placa de vídeo cheia, qualquer desenho ou imagem nova
 * prenderia a página até ela esvaziar. Todas param com um erro quando o `sinal` é abortado.
 */
export function criaFila(
  renderer: THREE.WebGLRenderer,
  gl: WebGL2RenderingContext,
  sinal: AbortSignal,
): Fila {
  async function pausa(ms = 0) {
    await new Promise<void>((ok) => setTimeout(ok, ms));
    sinal.throwIfAborted();
  }

  async function ate(pronto: () => boolean) {
    while (!pronto() && !gl.isContextLost()) await pausa(10);
  }

  async function esvazia() {
    const marca = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!marca) return; // a placa de vídeo foi tomada
    await ate(() => gl.getSyncParameter(marca, gl.SYNC_STATUS) === gl.SIGNALED);
    gl.deleteSync(marca);
  }

  return {
    respira: pausa,
    esvazia,
    programas: () => [...(renderer.info.programs ?? [])] as Programa[],
    async compila(programas) {
      await ate(() => programas.every((programa) => programa.isReady()));
      await esvazia();
      // A primeira consulta a cada programa também é lenta: uma por vez
      for (const programa of programas) {
        programa.getUniforms();
        programa.getAttributes();
        await pausa();
      }
    },
  };
}

/**
 * Percorre um desenho sem desenhar, só pedindo os shaders, que a placa de vídeo prepara em paralelo.
 * Compilar um deles na hora de usar prende a página por meio segundo.
 */
function ensaia<T>(
  renderer: THREE.WebGLRenderer,
  cena: THREE.Scene,
  camera: THREE.Camera,
  desenho: () => T,
): T {
  const { render, renderBufferDirect } = renderer;
  renderer.render = renderer.compile;
  // O passo da sombra desenha por aqui, com um material que não é o do objeto
  renderer.renderBufferDirect = (_camera, _cena, _forma, material, objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    const seu: THREE.Material | THREE.Material[] = objeto.material;
    objeto.material = material;
    renderer.compile(objeto, camera, cena);
    objeto.material = seu;
  };
  try {
    return desenho();
  } finally {
    renderer.render = render;
    renderer.renderBufferDirect = renderBufferDirect;
  }
}

/** O estúdio que os metais refletem: preto, com poucos painéis acesos. Não aparece na tela, só no brilho. */
function criaSala(cor: number): { sala: THREE.Scene; desmonta: () => void } {
  const sala = new THREE.Scene();
  const forma = new THREE.PlaneGeometry(1, 1);
  const materiais: THREE.Material[] = [];
  const painel = (forca: number, largura: number, altura: number, x: number, y: number, z: number) => {
    const luz = new THREE.Color(cor).multiplyScalar(forca);
    const material = new THREE.MeshBasicMaterial({ color: luz, side: THREE.DoubleSide });
    const malha = new THREE.Mesh(forma, material);
    malha.scale.set(largura, altura, 1);
    malha.position.set(x, y, z);
    malha.lookAt(0, 0, 0);
    materiais.push(material);
    sala.add(malha);
  };
  painel(15, 3, 14, 9, 1, -6); // contorno: vem de trás, pela direita, e só pega a quina dos batentes
  painel(5, 9, 5, -6, 8, 6); // preenchimento: alto, à esquerda
  painel(9, 1.2, 9, 3, 2, 10); // um risco na frente, para o cabo da chave e as maçanetas
  return {
    sala,
    desmonta() {
      forma.dispose();
      for (const material of materiais) material.dispose();
    },
  };
}

export interface Reflexo {
  /** Os programas que desenham o estúdio. */
  programas: readonly Programa[];
  /** Desenha o estúdio de verdade. Só depois de os programas dele ficarem prontos. */
  acende: () => void;
  /** Devolve o que só servia para montar o reflexo. */
  desmonta: () => void;
  /** Devolve tudo. */
  libera: () => void;
}

/** Põe na cena o reflexo dos metais. Começa vazio: já basta para pedir os shaders da parede. */
export function criaReflexo(
  renderer: THREE.WebGLRenderer,
  cena: THREE.Scene,
  camera: THREE.Camera,
  fila: Fila,
  cor: number,
): Reflexo {
  const { sala, desmonta: desmontaSala } = criaSala(cor);
  const gerador = new THREE.PMREMGenerator(renderer);
  let alvo = ensaia(renderer, cena, camera, () => gerador.fromScene(sala, 0.03));
  gerador.compileEquirectangularShader(); // para o reflexo próprio da chave
  cena.environment = alvo.texture;

  function desmonta() {
    gerador.dispose();
    desmontaSala();
  }

  return {
    programas: fila.programas(),
    acende() {
      alvo.dispose();
      alvo = gerador.fromScene(sala, 0.03);
      cena.environment = alvo.texture;
    },
    desmonta,
    libera() {
      desmonta();
      alvo.dispose();
    },
  };
}

interface Peca {
  malha: THREE.Mesh;
  /** Reflete um estúdio só dela, em vez do da cena. */
  reflexoProprio: boolean;
}

function separa(cena: THREE.Scene): { pecas: Peca[]; imagens: Set<THREE.Texture> } {
  const pecas: Peca[] = [];
  const imagens = new Set<THREE.Texture>();
  cena.traverse((objeto) => {
    if (!(objeto instanceof THREE.Mesh)) return;
    const material: THREE.Material = objeto.material;
    const estudio = material instanceof THREE.MeshStandardMaterial ? material.envMap : null;
    pecas.push({ malha: objeto, reflexoProprio: estudio !== null });
    for (const valor of Object.values(material)) {
      if (valor instanceof THREE.Texture && valor !== estudio) imagens.add(valor);
    }
  });
  return { pecas, imagens };
}

/**
 * Pede os shaders de todas as peças em paralelo, acende o estúdio e sobe as imagens uma a uma.
 * Chame com tudo à vista na cena, para nada engasgar quando aparecer pela primeira vez.
 */
export async function aquece(
  renderer: THREE.WebGLRenderer,
  cena: THREE.Scene,
  camera: THREE.Camera,
  fila: Fila,
  reflexo: Reflexo,
  comSombra: THREE.Light | null,
): Promise<void> {
  const { pecas, imagens } = separa(cena);
  const pede = async (reflexoProprio: boolean) => {
    for (const peca of pecas) {
      if (peca.reflexoProprio !== reflexoProprio) continue;
      renderer.compile(peca.malha, camera, cena);
      await fila.respira();
    }
  };

  await pede(false);
  if (comSombra) ensaia(renderer, cena, camera, () => renderer.shadowMap.render([comSombra], cena, camera));
  await fila.compila(reflexo.programas);
  reflexo.acende();
  await fila.esvazia();
  await pede(true);
  await fila.compila(fila.programas());
  reflexo.desmonta();
  for (const imagem of imagens) {
    renderer.initTexture(imagem);
    await fila.esvazia();
  }
}
