import type { ReactNode } from "react";
import { Icone } from "../icones";
import { Secao } from "../secao";

/** Trecho que não quebra no meio: caminho, sigla, nome de arquivo. */
function Junto({ children }: { children: ReactNode }) {
  return <span className="passos-junto">{children}</span>;
}

/** Os três passos, os mesmos de `STEPS` em `components/landing/hero`. */
const PASSOS = [
  {
    numero: "01",
    nome: "Escolha o plano",
    texto: "Crie sua conta, informe o domínio e escolha a frequência das varreduras.",
    confirmaPosse: false,
  },
  {
    numero: "02",
    nome: "Confirme o domínio",
    texto: (
      <>
        Use um registro TXT no DNS ou arquivo em <Junto>/.well-known</Junto> para comprovar a posse antes de
        qualquer pedido sair.
      </>
    ),
    confirmaPosse: true,
  },
  {
    numero: "03",
    nome: "Receba a prova assinada",
    texto: (
      <>
        Veja cada falha confirmada com requisição, resposta, orientação de correção e hash{" "}
        <Junto>SHA-256</Junto> em <Junto>Markdown (.md)</Junto>.
      </>
    ),
    confirmaPosse: false,
  },
];

/** O HTML já é o estado final, com os três passos acesos. O movimento apaga e acende na ordem. */
export function Passos() {
  return (
    <Secao nome="passos" className="secao passos" id="como-funciona" aria-labelledby="passos-titulo">
      <div className="envolve">
        <h2 className="titulo-secao" id="passos-titulo">
          Como funciona
        </h2>
        <ol className="passos-lista" role="list">
          {PASSOS.map(({ numero, nome, texto, confirmaPosse }, i) => (
            <li key={numero} className="passos-passo">
              <span className="passos-placa" data-numero={numero} aria-hidden="true">
                {numero}
              </span>
              {i < PASSOS.length - 1 ? (
                <span className="passos-trecho" aria-hidden="true">
                  <i className="passos-luz" />
                </span>
              ) : null}
              <div className="passos-texto">
                <h3 className="passos-nome">{nome}</h3>
                <p>{texto}</p>
              </div>
              {confirmaPosse ? (
                <p className="passos-posse">
                  <span className="passos-visto">
                    <Icone nome="visto" />
                  </span>
                  <span className="passos-aviso">posse confirmada</span>
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </Secao>
  );
}
