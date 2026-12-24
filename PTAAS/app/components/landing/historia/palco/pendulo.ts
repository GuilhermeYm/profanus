import { Vector3 } from "three";
import { trecho } from "./chave-pecas";

const PASSOS = 480;
/** Ritmo do balanço, em radianos por segundo. */
const RITMO = 8.2;
/** Quanto o movimento do apoio pesa menos do que o balanço. */
const PESO = 7;

interface Gesto {
  /** Escreve em `ponto` por onde anda o apoio, de k = 0 a k = 1. */
  onde: (k: number, ponto: Vector3) => void;
  /** Segundos que o apoio leva andando. */
  dura: number;
  /** Segundos em que ele segue balançando depois que o apoio para. */
  passa: number;
  forca: number;
  atrito: number;
}

/** Soma em `inclina`, em x e z, `quanto` da inclinação no segundo s do gesto. */
export type Balanco = (s: number, inclina: Vector3, quanto: number) => void;

/**
 * Um pêndulo com atrito, calculado uma vez só: recebe por onde anda o ponto de apoio e devolve a inclinação
 * em cada instante. Assim a mesma posição da rolagem dá sempre a mesma imagem.
 */
export function pendulo({ onde, dura, passa, forca, atrito }: Gesto): Balanco {
  const dt = (dura + passa) / PASSOS;
  const inclinacoes = new Float32Array(2 * PASSOS + 4); // x e z, um depois do outro
  const antes = new Vector3();
  const agora = new Vector3();
  const depois = new Vector3();
  let x = 0;
  let z = 0;
  let vx = 0;
  let vz = 0;

  for (let i = 1; i <= PASSOS + 1; i++) {
    onde(trecho((i - 2) * dt, 0, dura), antes);
    onde(trecho((i - 1) * dt, 0, dura), agora);
    onde(trecho(i * dt, 0, dura), depois);
    // A aceleração do apoio empurra o que está pendurado para o outro lado
    const ax = (forca * (antes.x - 2 * agora.x + depois.x)) / (dt * dt * PESO);
    const az = (forca * (antes.z - 2 * agora.z + depois.z)) / (dt * dt * PESO);
    const h = dt / 4;
    for (let k = 0; k < 4; k++) {
      vx -= (RITMO * RITMO * (x + ax) + 2 * atrito * RITMO * vx) * h;
      vz -= (RITMO * RITMO * (z + az) + 2 * atrito * RITMO * vz) * h;
      x += vx * h;
      z += vz * h;
    }
    inclinacoes[2 * i] = x;
    inclinacoes[2 * i + 1] = z;
  }

  return (s, inclina, quanto) => {
    const passo = Math.min(PASSOS, Math.max(0, s / dt));
    const i = Math.floor(passo);
    const k = passo - i;
    const [x0, z0, x1, z1] = inclinacoes.subarray(2 * i, 2 * i + 4);
    inclina.x += quanto * (x0! + (x1! - x0!) * k);
    inclina.z += quanto * (z0! + (z1! - z0!) * k);
  };
}
