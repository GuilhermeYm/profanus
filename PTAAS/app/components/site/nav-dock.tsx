"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { RelayIcon } from "@/components/ui/button-motion";
import "./nav-dock.css";

const LINKS = [
  { key: "como-funciona", label: "Como funciona" },
  { key: "clientes", label: "Clientes" },
  { key: "planos", label: "Planos" },
  { key: "perguntas", label: "Perguntas" },
] as const;

export type NavDockActive = (typeof LINKS)[number]["key"];

export interface NavDockProps {
  active?: NavDockActive | undefined;
  className?: string | undefined;
}

export function NavDock({ active, className = "" }: NavDockProps) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const panel = menu.current;
    if (!panel) return;
    const closeOutside = (event: Event) => {
      if (!panel.contains(event.target as Node)) panel.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, []);

  const renderLinks = (variant: "desktop" | "mobile") =>
    LINKS.map(({ key, label }) => {
      const isCurrent = active === key;
      return (
        <a
          key={key}
          href={isCurrent ? `#${key}` : `/#${key}`}
          aria-current={isCurrent ? "location" : undefined}
          onClick={() => {
            if (menu.current) menu.current.open = false;
          }}
          className={
            variant === "desktop"
              ? "relative flex min-h-16 items-center border-r border-void-700 px-5 font-mono text-micro uppercase tracking-[0.08em] text-alabaster-300 outline-offset-[-2px] transition-colors duration-140 last:border-r-0 hover-fine:bg-void-900 hover-fine:text-alabaster-100 aria-[current=location]:bg-ember-wash aria-[current=location]:text-ember-text active:bg-void-850"
              : "flex min-h-12 items-center px-5 font-mono text-micro uppercase tracking-[0.08em] text-alabaster-300 outline-offset-[-2px] transition-colors duration-140 hover-fine:bg-void-850 hover-fine:text-alabaster-100 aria-[current=location]:bg-ember-wash aria-[current=location]:text-ember-text active:bg-void-800"
          }
        >
          {label}
          {variant === "desktop" && isCurrent ? (
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-ember" />
          ) : null}
        </a>
      );
    });

  return (
    <header
      className={`nav-dock fixed inset-x-0 top-0 z-40 border-b border-t border-b-void-700 border-t-ember/40 bg-void-950 ${className}`}
    >
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-void-900 focus:p-4"
      >
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 font-mono text-body md:px-5 lg:px-8">
        <Link
          href="/"
          aria-label="Profanus — início"
          className="inline-flex min-h-11 items-center gap-2 sm:gap-3"
        >
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center border border-ember bg-ember font-display text-base font-bold text-on-ember outline-1 outline-offset-2 outline-void-600"
          >
            P
          </span>
          <Wordmark size={110} />
        </Link>

        <nav
          aria-label="Principal"
          className="hidden lg:flex lg:items-stretch lg:border-x lg:border-void-700"
        >
          {renderLinks("desktop")}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            href="/login"
            className="pf-btn sm:pf-btn-outline inline-flex min-h-11 items-center justify-center gap-2.5 px-2 font-mono text-micro font-semibold uppercase tracking-[0.08em] text-alabaster-200 hover-fine:text-ember-text sm:border sm:border-void-600 sm:bg-void-900 sm:px-4 sm:hover-fine:border-ember sm:hover-fine:text-alabaster-100"
          >
            Entrar
            <span aria-hidden="true" className="hidden sm:inline-grid">
              <RelayIcon kind="enter" size={16} />
            </span>
          </Link>

          <Link
            href="/registro"
            className="pf-btn pf-btn-primary cta-chamfer hidden min-h-11 items-center justify-center gap-2 bg-ember px-4 font-mono text-micro font-semibold uppercase tracking-[0.08em] text-on-ember active:bg-blood active:text-on-blood md:inline-flex"
          >
            Criar conta
            <RelayIcon kind="right" size={14} />
          </Link>

          <details
            ref={menu}
            className="group lg:hidden"
            onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}
          >
            <summary className="grid size-11 cursor-pointer list-none place-items-center border border-void-600 bg-void-900 text-alabaster-100 transition-[border-color,background-color,scale] duration-120 ease-out hover-fine:border-ember active:scale-[0.95] motion-reduce:active:scale-100 [&::-webkit-details-marker]:hidden">
              <span className="sr-only">Menu</span>
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path className="group-open:hidden" d="M1 4h18M1 10h18M1 16h18" />
                <path className="hidden group-open:block" d="M3 3l14 14M3 17 17 3" />
              </svg>
            </summary>
            <nav
              aria-label="Principal"
              className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] divide-y divide-void-700 overflow-auto border-y border-void-600 bg-void-900"
            >
              {renderLinks("mobile")}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
