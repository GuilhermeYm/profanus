import { RelayIcon } from "@/components/ui/button-motion";
import { Botao } from "../botao";
import { Secao } from "../secao";

const CRIAR_CONTA = "Criar conta";

/** A chamada final: a porta fecha atrás do texto, e o botão acende por último. */
export function Chamada() {
  return (
    <Secao nome="chamada" className="chamada" id="chamada" aria-labelledby="chamada-titulo">
      <div className="envolve">
        <div className="chamada-conteudo">
          <p className="fala">Agora você sabe qual porta fechar primeiro.</p>
          <div className="chamada-caixa">
            <h2 className="titulo-secao chamada-titulo" id="chamada-titulo">
              Comece pelo seu domínio
            </h2>
            <p className="chamada-texto">
              Crie sua conta sem cartão. Você só paga após confirmar a posse do domínio.
            </p>
            <div className="chamada-acao">
              <Botao href="/registro" texto={CRIAR_CONTA} className="chamada-botao" />
              {/* O mesmo rótulo, apagado, por cima do botão: as letras precisam cair no mesmo lugar. */}
              <span aria-hidden="true" className="chamada-apagado">
                <span className="gap-5 font-mono text-body font-semibold uppercase">
                  {CRIAR_CONTA}
                  <RelayIcon kind="right" size={18} />
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </Secao>
  );
}
