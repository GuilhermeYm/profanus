import Link from "next/link";
import { SectionShell } from "@/components/landing/section-shell";

/** Também alimenta o FAQPage da home: o JSON-LD repete o texto visível, letra por letra. */
export const QUESTIONS = [
  {
    question: "O que é testado?",
    answer:
      "O especialista avalia seu site e suas APIs, incluindo o acesso às contas, as regras de negócio e as dependências expostas. Os testes se limitam ao que você autorizou, com controle da taxa de requisições e sem alterar seus dados.",
  },
  {
    question: "Como confirmo que o domínio é meu?",
    answer:
      "Com um registro TXT em _profanus.<domínio> ou um arquivo em /.well-known/profanus-verify.txt. Sem posse confirmada, nenhum pedido é enviado.",
  },
  {
    question: "E se o teste não encontrar falhas?",
    answer:
      "Você ainda recebe um relatório com o que foi testado, o horário do teste e um hash para verificar a integridade do arquivo.",
  },
  {
    question: "Quem pode ver as evidências?",
    answer:
      "Só a sua organização. O plano escolhido define por quanto tempo as evidências ficam disponíveis. Você pode baixar o relatório em Markdown (.md).",
  },
] as const;

/** Perguntas: quatro `<details>`, sem acordeão de JavaScript. */
export function Faq() {
  return (
    <SectionShell id="perguntas" titleId="perguntas-title" className="border-t border-void-700 bg-void-950">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:sticky lg:top-24 lg:col-span-4">
          <h2 id="perguntas-title" className="font-display text-h2 font-bold uppercase text-alabaster-100">
            Perguntas frequentes
          </h2>
          <div aria-hidden="true" className="crimson-rule mt-4" />
          <p className="mt-5 max-w-[36ch] font-text text-base leading-relaxed text-alabaster-300">
            Dúvidas técnicas sobre escopo, posse de domínio ou contrato? Consulte os endpoints e limites na documentação.
          </p>
          <Link
            href="/docs"
            className="mt-3 inline-flex min-h-11 items-center gap-2 font-mono text-micro font-semibold uppercase tracking-[0.08em] text-ember-text underline decoration-ember underline-offset-[6px] transition-colors duration-140 hover-fine:text-alabaster-100"
          >
            Ler documentação
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="faq-list border-t border-void-700 lg:col-span-8">
          {QUESTIONS.map((item, idx) => (
            <details
              key={item.question}
              className="group border-b border-void-700 transition-colors duration-140 open:bg-void-900"
            >
              <summary className="faq-summary flex min-h-14 cursor-pointer items-center justify-between gap-4 px-2 py-4 text-left font-mono text-h3 text-alabaster-100 outline-offset-[-2px] transition-colors duration-140 ease-smooth hover-fine:text-ember-text sm:px-4">
                <span className="flex min-w-0 items-baseline gap-3">
                  <span aria-hidden="true" className="font-mono text-micro font-bold tabular-nums text-ember-text">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{item.question}</span>
                </span>
                <span
                  aria-hidden="true"
                  className="faq-plus grid size-7 shrink-0 place-items-center border border-void-600 bg-void-900 font-mono text-body leading-none text-ember-text transition-colors duration-140 group-open:border-ember group-open:bg-ember group-open:text-on-ember"
                >
                  +
                </span>
              </summary>
              <p className="max-w-[70ch] px-2 pb-5 font-text text-base leading-relaxed [overflow-wrap:anywhere] text-alabaster-300 sm:pl-11 sm:pr-4">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}
