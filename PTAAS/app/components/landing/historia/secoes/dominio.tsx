import type { CSSProperties } from "react";
import { Icone } from "../icones";
import { Secao } from "../secao";

const COMANDO = "dig +short TXT ";
const REGISTRO = "_profanus.alvo.exemplo.br";

/**
 * Um pedaço da linha que se digita sozinho. O texto vem inteiro no HTML, e o CSS só abre o recorte,
 * letra por letra: para isso precisa saber quantas letras há aqui e quantas vieram antes.
 */
function Trecho({ texto, antes = 0 }: { texto: string; antes?: number }) {
  return (
    <span className="dominio-trecho" style={{ "--letras": texto.length, "--antes": antes } as CSSProperties}>
      <span>{texto}</span>
    </span>
  );
}

/** Antes de qualquer teste, o cliente prova que o domínio é dele. O exemplo é o mesmo do relatório. */
export function Dominio() {
  return (
    <Secao nome="dominio" className="dominio" id="dominio" aria-labelledby="dominio-titulo">
      <div className="envolve">
        <h2 className="fala" id="dominio-titulo">
          Nada começa sem a sua autorização.
        </h2>
        <div className="dominio-terminal">
          <p className="dominio-linha">
            <span className="dominio-sinal">$</span>{" "}
            <span>
              <Trecho texto={COMANDO} />
              <Trecho texto={REGISTRO} antes={COMANDO.length} />
            </span>
          </p>
          <p className="dominio-linha dominio-posse">
            <span className="dominio-sinal">
              <Icone nome="visto" />
            </span>{" "}
            <span className="dominio-resposta">
              <span className="dominio-valor">&quot;profanus-verify=7f3a9c21&quot;</span>
              <span className="dominio-ponto"> · </span>
              <span className="dominio-valor">posse confirmada antes da varredura</span>
            </span>
          </p>
        </div>
      </div>
    </Secao>
  );
}
