/** Tempo médio de quadro, em ms, acima do qual a página parece travar. */
const LENTO = 26;

export interface Ritmo {
  /** No começo de cada quadro, com o tempo desde o anterior, em ms. 0 quando o laço acabou de ligar. */
  conta: (passou: number) => void;
  /** Depois de cada desenho, com o tempo que ele tomou do processador, em ms. */
  desenhou: (custo: number) => void;
  /** O laço parou: o intervalo até o próximo quadro não vale. */
  para: () => void;
}

/**
 * Percebe quando o aparelho não dá conta do 3D e chama `aoPesar` com a média de quadro.
 *
 * Só o intervalo depois de um desenho conta. Se a média de um segundo passa do limite, o segundo seguinte
 * confirma que a culpa é do desenho, com uma marca na fila da placa de vídeo. Quadro lento com a placa livre
 * é economia de bateria ou página ocupada, e aí baixar a resolução não adianta.
 */
export function criaRitmo(gl: WebGL2RenderingContext, aoPesar: (media: number) => void): Ritmo {
  let tempo = 0;
  let quadros = 0;
  let atrasos = 0;
  let gasto = 0;
  let suspeita = false;
  let haDesenho = false;
  let marca: WebGLSync | null = null;
  let marcadaEm = 0;

  function placaAtrasada() {
    if (!marca || performance.now() - marcadaEm <= 12) return false;
    return gl.getSyncParameter(marca, gl.SYNC_STATUS) !== gl.SIGNALED;
  }

  return {
    conta(passou) {
      if (!haDesenho || !passou) return;
      haDesenho = false;
      tempo += Math.min(passou, 500);
      quadros++;
      if (placaAtrasada()) atrasos++;
      if (tempo < 1000 || quadros < 4) return;

      const media = tempo / quadros;
      const lento = media > LENTO;
      const confirmado = suspeita && (atrasos > quadros * 0.4 || gasto / quadros > 14);
      tempo = 0;
      quadros = 0;
      atrasos = 0;
      gasto = 0;
      suspeita = lento;
      if (lento && confirmado) aoPesar(media);
    },
    desenhou(custo) {
      gasto += custo;
      haDesenho = true;
      if (!suspeita) return;
      if (marca) gl.deleteSync(marca);
      marca = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      marcadaEm = performance.now();
    },
    para() {
      haDesenho = false;
    },
  };
}
