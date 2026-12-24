import type { StaticImageData } from "next/image";
import { Icone } from "../icones";
import abertaEmPe from "../imagens/aberta-cel.webp";
import aberta from "../imagens/aberta.webp";
import chaveEmPe from "../imagens/chave-cel.webp";
import chave from "../imagens/chave.webp";
import trancadasEmPe from "../imagens/trancadas-cel.webp";
import trancadas from "../imagens/trancadas.webp";
import { Secao } from "../secao";

interface FotoProps {
  deitada: StaticImageData;
  emPe: StaticImageData;
  alt: string;
  className?: string;
}

/** Uma imagem da cena: um recorte para a tela deitada, outro para a tela em pé. */
function Foto({ deitada, emPe, alt, className }: FotoProps) {
  return (
    <picture className={className}>
      <source media="(orientation: portrait)" srcSet={emPe.src} width={emPe.width} height={emPe.height} />
      <img
        src={deitada.src}
        width={deitada.width}
        height={deitada.height}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

/**
 * A falha contada em duas falas: a chave de um cliente abre a porta de outro.
 * O 3D anda por trás, com a rolagem.
 */
export function Portas() {
  return (
    <Secao nome="portas" className="portas" id="historia" aria-labelledby="portas-titulo">
      <div className="portas-palco">
        <div className="portas-cena portas-cena-tres">
          <div className="portas-fotos">
            <Foto
              deitada={trancadas}
              emPe={trancadasEmPe}
              alt="Portas de metal numeradas, todas fechadas. A 403 está no meio."
            />
          </div>
          <div className="portas-texto envolve">
            <h2 className="fala" id="portas-titulo">
              De fora, todas parecem trancadas.
            </h2>
            <p className="tecnica">
              porta <span className="portas-numero">403</span> · acesso negado
            </p>
          </div>
        </div>
        <div className="portas-cena portas-cena-quatro">
          <div className="portas-fotos">
            <Foto
              className="portas-foto-chave"
              deitada={chave}
              emPe={chaveEmPe}
              alt="Uma chave com a etiqueta 404 dentro da fechadura da porta 403."
            />
            <Foto
              deitada={aberta}
              emPe={abertaEmPe}
              alt="A porta 403 aberta, com luz vermelha saindo do vão."
            />
          </div>
          <div className="portas-texto envolve">
            <h2 className="fala">A chave de um cliente abriu a porta de outro.</h2>
            <p className="tecnica">
              porta 403 · <b>aberta</b> com a chave da 404
              <br />
              GET /v1/tenants/ten_99281a/ledger
              <br />
              <b>200 OK</b> · deveria ser 403
            </p>
          </div>
        </div>
        <div className="portas-pe envolve">
          <p className="portas-aviso">Exemplo ilustrativo</p>
          <a className="portas-pula" href="#como-funciona">
            Pular a história <Icone nome="baixo" />
          </a>
        </div>
      </div>
    </Secao>
  );
}
