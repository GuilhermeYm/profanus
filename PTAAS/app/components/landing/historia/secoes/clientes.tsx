import type { CSSProperties, ReactNode } from "react";
import { CLIENTS } from "@/components/landing/clients";
import { GsapIconButtonContent } from "@/components/ui/button-motion";
import { Icone } from "../icones";
import { Secao } from "../secao";

const CONTROLE =
  "pf-btn pf-btn-outline inline-flex size-11 shrink-0 items-center justify-center " +
  "border border-void-700 bg-void-900 text-alabaster-200 hover-fine:border-ember";

interface ControleProps {
  nome: string;
  className: string;
  children: ReactNode;
}

/** Botão só com ícone, no visual dos controles do site. */
function Controle({ nome, className, children }: ControleProps) {
  return (
    <button type="button" aria-label={nome} className={`${CONTROLE} ${className}`}>
      <GsapIconButtonContent>{children}</GsapIconButtonContent>
    </button>
  );
}

/**
 * Clientes: uma fila de cartões, um por empresa de `CLIENTS`, na mesma ordem.
 *
 * Nas imagens, `loading` fica antes de `src`: o carrossel clona os cartões, e na ordem contrária o Chrome
 * baixa todas elas nessa hora, mesmo com a seção longe da tela.
 */
export function Clientes() {
  const total = CLIENTS.length;
  const gira = total > 1; // com um cliente só não há carrossel: o cartão já vem aceso, sem botões

  return (
    <Secao nome="clientes" className="secao clientes" id="clientes" aria-labelledby="clientes-titulo">
      <div className="envolve">
        <div className="clientes-alto">
          <h2 className="titulo-secao" id="clientes-titulo">
            Nossos primeiros clientes
          </h2>
          <p className="clientes-nota">Superfícies reais verificadas com autorização expressa.</p>
        </div>

        <div className="clientes-palco">
          <div className="clientes-trilho">
            <ul className="clientes-fila" role="list">
              {CLIENTS.map((cliente) => (
                <li key={cliente.url} className="clientes-item" data-acesa={gira ? undefined : ""}>
                  <a
                    className="clientes-cartao"
                    href={cliente.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${cliente.name}, ${cliente.about} (abre o site)`}
                  >
                    <span className="clientes-tela">
                      <img
                        loading="lazy"
                        decoding="async"
                        src={cliente.screen}
                        alt=""
                        width={960}
                        height={600}
                      />
                    </span>
                    <span className="clientes-ficha">
                      <img
                        loading="lazy"
                        decoding="async"
                        className="clientes-logo"
                        src={cliente.logo}
                        alt=""
                        width={40}
                        height={40}
                      />
                      <span className="clientes-dados">
                        <span className="clientes-nome">
                          {cliente.name}
                          <Icone nome="fora" />
                        </span>{" "}
                        <span className="clientes-descricao">{cliente.about}</span>
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {gira ? (
          <>
            <div className="clientes-controles" role="group" aria-label="Controles do carrossel">
              <p className="clientes-conta" aria-hidden="true">
                <b>01</b>
                {` / ${String(total).padStart(2, "0")}`}
              </p>
              <span
                className="clientes-linha"
                style={{ "--total": total } as CSSProperties}
                aria-hidden="true"
              >
                <span className="clientes-marca">
                  <span className="clientes-tempo" />
                </span>
              </span>
              <div className="clientes-botoes">
                <Controle nome="Pausar o carrossel" className="clientes-pausa">
                  <Icone nome="pausa" />
                  <Icone nome="toca" />
                </Controle>
                <Controle nome="Cliente anterior" className="clientes-volta">
                  <Icone nome="volta" />
                </Controle>
                <Controle nome="Próximo cliente" className="clientes-segue">
                  <Icone nome="seta" />
                </Controle>
              </div>
            </div>
            <p className="clientes-voz sr-only" aria-live="polite" />
          </>
        ) : null}
      </div>
    </Secao>
  );
}
