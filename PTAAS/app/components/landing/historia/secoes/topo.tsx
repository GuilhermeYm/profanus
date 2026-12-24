import { PLANS, planPriceLabel } from "@/app/precos/plans";
import { Botao } from "../botao";

const entrada = PLANS.find((plano) => plano.code === "essencial");

const FATOS = [
  {
    rotulo: "Entrada",
    valor: entrada ? `A partir de ${planPriceLabel(entrada)}` : "Cadastro sem cartão",
    nota: "Cadastro sem cartão",
  },
  {
    rotulo: "Autorização",
    valor: "Posse por DNS ou HTTP",
    nota: "Obrigatória antes do teste",
  },
  {
    rotulo: "Entrega",
    valor: "Relatório .md + SHA-256",
    nota: "Pedido, resposta e correção",
  },
];

/** A primeira tela: o que a Profanus faz, sobre a parede de portas. A chegada é só CSS (estilo/topo.css). */
export function Topo() {
  return (
    <section className="topo" id="topo" data-bloco="topo" aria-labelledby="topo-titulo">
      <div className="envolve topo-coluna">
        <div className="topo-fala">
          <p className="topo-selo">Pentest operado sob autorização</p>
          <h1 className="topo-titulo" id="topo-titulo">
            <span className="topo-linha">Atacamos seu site</span>{" "}
            <span className="topo-linha topo-linha-vermelha">antes dos hackers.</span>
          </h1>
          <p className="topo-texto">
            Um especialista testa seu site ou API com sua autorização. Você recebe um relatório com
            evidências e orientações para corrigir cada falha.
          </p>
          <div className="topo-botoes">
            <Botao href="/registro" texto="Criar conta" />
            <Botao href="#planos" texto="Ver planos" tipo="linha" icone="down" />
          </div>
        </div>
        <dl className="topo-fatos">
          {FATOS.map(({ rotulo, valor, nota }) => (
            <div key={rotulo} className="topo-fato">
              <dt className="topo-rotulo">{rotulo}</dt>
              <dd className="topo-valor">{valor}</dd>
              <dd className="topo-nota">{nota}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
