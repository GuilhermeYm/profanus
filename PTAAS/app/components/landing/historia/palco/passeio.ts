import { MathUtils } from "three";
import type { Estado } from "./palco";

const { clamp, damp } = MathUtils;

export interface Passeio {
  /** Quanto a luz macia está fora do foco, com a tela indo de -1 a 1. Vale só com o texto do topo à vista. */
  readonly desvio: { x: number; y: number };
  /** Anda um quadro. Devolve se a luz mudou de lugar. */
  anda: (dt: number, estado: Estado) => boolean;
}

/**
 * O passeio da luz macia no topo. No computador ela segue o cursor com atraso, mas não entra embaixo do
 * texto: ali o véu a esconderia. Sem cursor ela anda sozinha, bem devagar.
 */
export function criaPasseio(
  tela: { readonly largura: number; readonly altura: number },
  simples: boolean,
  sinal: AbortSignal,
): Passeio {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const desvio = { x: 0, y: 0 };
  const cursor = { x: 0, y: 0, dentro: false };
  let sozinha = simples || !matchMedia("(hover: hover) and (pointer: fine)").matches;
  let relogio = 0;
  let folego = 0;

  if (!simples) {
    const segue = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      sozinha = false;
      cursor.dentro = true;
      cursor.x = (e.clientX / tela.largura) * 2 - 1;
      cursor.y = 1 - (e.clientY / tela.altura) * 2;
    };
    const larga = () => {
      cursor.dentro = false;
    };
    window.addEventListener("pointermove", segue, { signal: sinal, passive: true });
    document.documentElement.addEventListener("pointerleave", larga, { signal: sinal, passive: true });
  }

  function andaSozinha(dt: number) {
    relogio += dt;
    folego += dt;
    if (folego < 1 / 30 - 0.001) return false; // no máximo 30 desenhos por segundo
    folego = Math.min(folego - 1 / 30, 1 / 30);
    const emPe = tela.largura < tela.altura;
    const chega = Math.min(1, relogio / 5);
    desvio.x = chega * (emPe ? 0.5 : 0.34) * Math.sin(relogio * 0.36);
    desvio.y = chega * (emPe ? 0.2 : 0.28) * Math.sin(relogio * 0.23);
    return true;
  }

  function segueOCursor(dt: number, [focoX, focoY]: Estado["foco"]) {
    const x = cursor.dentro ? clamp(cursor.x, 0.2, 0.92) - focoX : 0;
    const y = cursor.dentro ? clamp(cursor.y, -0.75, 0.8) - focoY : 0;
    if (x === desvio.x && y === desvio.y) return false;
    desvio.x = damp(desvio.x, x, 4.5, dt);
    desvio.y = damp(desvio.y, y, 4.5, dt);
    if (Math.abs(x - desvio.x) + Math.abs(y - desvio.y) < 0.001) {
      desvio.x = x;
      desvio.y = y;
    }
    return true;
  }

  return {
    desvio,
    anda(dt, estado) {
      if (!(estado.topo > 0) || quieto.matches) return false;
      return sozinha ? andaSozinha(dt) : segueOCursor(dt, estado.foco);
    },
  };
}
