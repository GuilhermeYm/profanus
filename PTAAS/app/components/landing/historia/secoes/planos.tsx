import { BillingPeriodProvider } from "@/app/precos/billing";
import {
  PLANS,
  planAnnualEquivalentBrl,
  planCreditCount,
  planCta,
  planPriceLabel,
  type BillingPeriod,
  type Plan,
} from "@/app/precos/plans";
import { Icone } from "../icones";
import { Secao } from "../secao";
import { BotaoDoPlano, ChavePeriodo, NoPeriodo } from "./planos-periodo";

/** A semana desenhada em cada cartão: sete dias de quatro portas, uma a cada 6 horas. */
const PORTAS = 7 * 4;

/**
 * Varreduras por semana, lidas da frase de frequência do plano: `plans.ts` não guarda esse número.
 * Frase desconhecida, ou número que não se reparte por igual nas 28 portas, devolve null.
 */
function varredurasPorSemana(frase: string | undefined): number | null {
  if (frase === "varredura semanal") return 1;
  if (frase === "varredura diária") return 7;
  const horas = Number(frase?.match(/^varredura a cada (\d+) horas$/)?.[1]);
  const vezes = (7 * 24) / horas;
  return Number.isInteger(vezes) && PORTAS % vezes === 0 ? vezes : null;
}

function emCadaPeriodo<T>(conta: (periodo: BillingPeriod) => T): Record<BillingPeriod, T> {
  return { mensal: conta("mensal"), anual: conta("anual") };
}

function Semana({ vezes, primeira }: { vezes: number; primeira: boolean }) {
  const unidade = vezes === 1 ? "varredura" : "varreduras";
  return (
    <div className="planos-semana">
      <div className="planos-parede" aria-hidden="true">
        <div className="planos-portas">
          {Array.from({ length: PORTAS }, (_, porta) => (
            <i key={porta}>{porta % (PORTAS / vezes) === 0 ? <b /> : null}</i>
          ))}
        </div>
        <span className="planos-dias">STQQSSD</span>
      </div>
      <p className="planos-cadencia">
        <b>{vezes}</b>{" "}
        <span>
          <span className={primeira ? undefined : "sr-only"}>{unidade} </span>
          por semana
        </span>
      </p>
    </div>
  );
}

function Cartao({ plano, numero }: { plano: Plan; numero: number }) {
  const titulo = `planos-${plano.code}`;
  const precos = emCadaPeriodo((periodo) => planPriceLabel(plano, periodo));
  const creditos = planCreditCount(plano);
  const equivalente = planAnnualEquivalentBrl(plano);
  const frequencia = plano.bullets.find((item) => /^(varredura|cadência)/.test(item));
  const vezes = varredurasPorSemana(frequencia);
  const classes = ["planos-cartao", plano.featured && "planos-destaque", !vezes && "planos-sem-parede"];

  return (
    <article className={classes.filter(Boolean).join(" ")} aria-labelledby={titulo}>
      <header className="planos-cabeca">
        <span className="planos-numero" aria-hidden="true">
          {String(numero).padStart(2, "0")}
        </span>
        <h3 id={titulo} className="planos-nome">
          {plano.name}
        </h3>
        {plano.featured ? <span className="planos-selo">Recomendado</span> : null}
      </header>
      <p className="planos-resumo">{plano.pitch}</p>
      <p className="planos-preco">
        <span className="sr-only">{plano.name} </span>
        {creditos ? <NoPeriodo {...precos} /> : "Sob consulta"}
      </p>
      <div className="planos-conta">
        {equivalente ? (
          <p className="planos-equivale">
            <NoPeriodo mensal={null} anual={`Equivale a ${equivalente}`} />
          </p>
        ) : null}
        <p className="planos-creditos">
          {creditos ? `${creditos} créditos por mês` : <NoPeriodo {...precos} />}
        </p>
      </div>
      {vezes ? (
        <Semana vezes={vezes} primeira={numero === 1} />
      ) : (
        <div className="planos-semana">
          <p className="planos-cadencia">{frequencia}</p>
        </div>
      )}
      <ul className="planos-lista" role="list">
        {plano.bullets.map((item) => (
          <li key={item}>
            <Icone nome="visto" />
            {item}
          </li>
        ))}
      </ul>
      <BotaoDoPlano
        {...emCadaPeriodo((periodo) => planCta(plano, periodo))}
        tipo={plano.featured ? "cheio" : "linha"}
        icone={plano.cta === "sales" ? "up-right" : "right"}
      />
    </article>
  );
}

export function Planos() {
  const falados = emCadaPeriodo((periodo) =>
    PLANS.map((plano) => `${plano.name}, ${planPriceLabel(plano, periodo)}`).join(". "),
  );

  return (
    <Secao nome="planos" id="planos" className="secao secao-alterna planos" aria-labelledby="planos-titulo">
      <div className="envolve">
        <h2 id="planos-titulo" className="titulo-secao">
          Planos e preços
        </h2>
        <BillingPeriodProvider>
          <div className="planos-abertura">
            <p className="planos-intro">
              Compare quantos alvos você pode acompanhar, a frequência dos testes e por quanto tempo as
              evidências ficam disponíveis.
            </p>
            <ChavePeriodo falados={falados} />
          </div>
          <div className="planos-cartoes">
            {PLANS.map((plano, n) => (
              <Cartao key={plano.code} plano={plano} numero={n + 1} />
            ))}
          </div>
        </BillingPeriodProvider>
        <p className="planos-nota">
          Cada teste consome créditos conforme o perfil escolhido. A cobrança começa após a confirmação de
          posse do domínio.
        </p>
      </div>
    </Secao>
  );
}
