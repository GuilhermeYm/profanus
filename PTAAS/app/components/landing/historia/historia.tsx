"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { montaHistoria } from "./palco/roteiro";
import { HISTORIA_3D, sinal } from "./sinal";

const semAviso = () => () => {};

/**
 * Raiz da história: guarda as classes que dizem como a página funciona e liga a parede de portas à rolagem.
 * O conteúdo vem pronto do servidor; sem JavaScript, a página inteira continua legível.
 */
export function Historia({ children }: { children: ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);

  // Quem chega por um link de dentro do site não executa o script do HTML.
  useLayoutEffect(() => {
    if (raiz.current) sinal(raiz.current, HISTORIA_3D);
  }, []);

  // Roda depois dos efeitos das seções: quando a rolagem começa a mandar, todas já estão ligadas.
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const classes = el.className;
    const desliga = montaHistoria(el);
    el.dataset.pronto = "sim";
    return () => {
      delete el.dataset.pronto;
      desliga();
      el.className = classes;
    };
  }, []);

  return (
    <div className="historia">
      <div ref={raiz} className="historia-raiz" suppressHydrationWarning>
        {children}
      </div>
    </div>
  );
}

/**
 * O script do HTML que decide como a página funciona, antes de o resto dela aparecer. Fica logo depois do topo:
 * o navegador para nele até o estilo chegar, e o que veio antes, o menu e o título, já entra na primeira pintura.
 */
export function Sinal({ nonce }: { nonce?: string | undefined }) {
  const doServidor = useSyncExternalStore(semAviso, () => false, () => true);
  if (!doServidor) return null;
  return (
    <script
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{
        __html: `(${sinal})(document.currentScript.closest(".historia-raiz"),${HISTORIA_3D})`,
      }}
    />
  );
}
