"use client";

import { useState, type KeyboardEvent } from "react";

type TabKey = "http" | "fix" | "md";

const TABS: ReadonlyArray<{ key: TabKey; code: string; label: string }> = [
  { key: "http", code: "01", label: "Evidência HTTP" },
  { key: "fix", code: "02", label: "Correção" },
  { key: "md", code: "03", label: "Manifesto .md" },
];

export function EvidenceDossier() {
  const [active, setActive] = useState<TabKey>("http");

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % TABS.length;
    else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = TABS.length - 1;
    if (nextIdx === null) return;
    event.preventDefault();
    const next = TABS[nextIdx]!;
    setActive(next.key);
    document.getElementById(`dossier-tab-${next.key}`)?.focus();
  };

  return (
    <div className="border border-void-600 border-t-2 border-t-ember bg-void-950">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-void-700 bg-void-900 px-4 py-2.5">
        <span className="inline-flex items-center gap-2 font-mono text-micro font-semibold uppercase tracking-[0.08em] text-ember-text">
          <span aria-hidden="true" className="size-2 bg-ember" />
          Achado crítico · BOLA / IDOR
        </span>
        <span className="font-mono text-micro uppercase tracking-[0.08em] text-alabaster-400">
          Exemplo ilustrativo · Relatório .md
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Camadas da prova"
        className="grid grid-cols-3 border-b border-void-700 bg-void-900"
      >
        {TABS.map((tab, idx) => {
          const selected = active === tab.key;
          return (
            <button
              key={tab.key}
              id={`dossier-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`dossier-panel-${tab.key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.key)}
              onKeyDown={(e) => onTabKeyDown(e, idx)}
              className={`relative flex min-h-11 items-center justify-center gap-1.5 border-r border-void-700 px-2 font-mono text-micro uppercase tracking-[0.06em] transition-colors duration-140 last:border-r-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ember-hot sm:px-3 ${
                selected
                  ? "bg-ember-wash text-alabaster-100"
                  : "text-alabaster-400 hover-fine:bg-void-850 hover-fine:text-alabaster-200"
              }`}
            >
              <span className="tabular-nums text-ember-text">{tab.code}</span>
              <span className="truncate">{tab.label}</span>
              {selected ? (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-ember" />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="min-h-[268px] p-4 font-mono text-micro leading-6 text-alabaster-300 sm:p-5">
        <div
          id="dossier-panel-http"
          role="tabpanel"
          aria-labelledby="dossier-tab-http"
          hidden={active !== "http"}
          className="tab-panel flex flex-col gap-3"
          data-switched="true"
        >
          <div className="border border-void-700 bg-void-900 px-3 py-2 text-alabaster-400">
            <p className="truncate text-alabaster-200">$ dig +short TXT _profanus.alvo.exemplo.br</p>
            <p className="truncate text-state-verified">
              ✓ &quot;profanus-verify=7f3a9c21&quot; · posse confirmada antes da varredura
            </p>
          </div>
          <div className="space-y-1 overflow-x-auto border border-void-700 bg-void-900 p-3">
            <p className="text-alabaster-100">GET /v1/tenants/ten_99281a/ledger HTTP/1.1</p>
            <p className="text-alabaster-400">Host: api.alvo.exemplo.br</p>
            <p className="text-alabaster-400">Cookie: session=usr_01_org_0011b (organização diferente)</p>
            <p className="mt-2 border-l-2 border-ember bg-ember-wash px-2.5 py-1 text-alabaster-100">
              &lt; HTTP/1.1 200 OK · vazamento entre organizações confirmado
            </p>
            <p className="text-alabaster-300">
              {`{"tenant_id":"ten_99281a","balance_brl":"48210.50","status":"active"}`}
            </p>
          </div>
        </div>

        <div
          id="dossier-panel-fix"
          role="tabpanel"
          aria-labelledby="dossier-tab-fix"
          hidden={active !== "fix"}
          className="tab-panel flex flex-col gap-3"
          data-switched="true"
        >
          <p className="font-text text-sm leading-6 text-alabaster-200">
            Vincule a consulta ao tenant da sessão autenticada no banco (ou via RLS) em vez de confiar no parâmetro da rota.
          </p>
          <div className="space-y-1 overflow-x-auto border border-void-700 bg-void-900 p-3">
            <p className="text-alabaster-400">-- sql/queries/ledger.sql</p>
            <p className="bg-ember-wash px-2 text-ember-text">
              - SELECT id, balance_brl FROM ledgers WHERE tenant_id = $1;
            </p>
            <p className="bg-void-850 px-2 text-state-verified">
              + SELECT id, balance_brl FROM ledgers
            </p>
            <p className="bg-void-850 px-2 text-state-verified">
              + WHERE tenant_id = $1 AND org_id = current_setting(&apos;app.org_id&apos;);
            </p>
          </div>
          <p className="text-alabaster-400">
            Validação: repetir o pedido com a sessão usr_01 deve retornar <span className="text-alabaster-100">403 Forbidden</span> ou <span className="text-alabaster-100">404 Not Found</span>.
          </p>
        </div>

        <div
          id="dossier-panel-md"
          role="tabpanel"
          aria-labelledby="dossier-tab-md"
          hidden={active !== "md"}
          className="tab-panel flex flex-col gap-3"
          data-switched="true"
        >
          <div className="space-y-1 overflow-x-auto border border-void-700 bg-void-900 p-3">
            <p className="text-ember-text"># Relatório Profanus · api.alvo.exemplo.br</p>
            <p className="text-alabaster-400">## [CRÍTICO] F-01 · Leitura cross-tenant em /v1/tenants/&#123;id&#125;/ledger</p>
            <p className="text-alabaster-300">- Vetor: BOLA / IDOR em rota autenticada</p>
            <p className="text-alabaster-300">- Prova reproduzível: pedido + resposta anexados abaixo</p>
            <p className="text-alabaster-300">- Escopo autorizado: TXT _profanus.alvo.exemplo.br</p>
            <p className="mt-2 border-t border-void-700 pt-2 text-alabaster-100">
              sha256:6f02c1a8e3b9d036a41e8c77f0192b5a
            </p>
          </div>
          <p className="font-text text-sm leading-6 text-alabaster-300">
            Formato Markdown pronto para abrir issue, anexar em auditoria ou passar direto ao agente de correção do seu repositório.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-void-700 bg-void-900 px-4 py-2.5 font-mono text-micro text-alabaster-400">
        <span className="truncate">POSSE: TXT _profanus.alvo.exemplo.br</span>
        <span className="border border-ember/60 bg-ember-wash px-2 py-0.5 text-ember-text">
          SHA-256 SELADO
        </span>
      </div>
    </div>
  );
}
