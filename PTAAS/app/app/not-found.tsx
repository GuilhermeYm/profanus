import type { Metadata } from "next";
import Link from "next/link";
import { Frame } from "@/components/hud/frame";
import { GsapButtonContent } from "@/components/ui/button-motion";

export const metadata: Metadata = {
  title: "404",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main
      id="conteudo"
      className="relative isolate flex min-h-dvh items-center justify-center bg-void-950 px-4 py-13 text-alabaster-100 md:px-6"
    >
      <Frame header="> ERRO 404" meta="NENHUM PEDIDO ENVIADO" className="w-full max-w-[560px]">
        <div className="flex flex-col gap-5 p-5 md:p-8">
          <h1 className="font-display text-display uppercase tabular-nums text-alabaster-100">
            404
          </h1>
          <p className="font-mono text-h3 text-alabaster-100">
            Este endereço não está na superfície.
          </p>
          <p className="max-w-[65ch] text-body text-alabaster-300">
            Nenhum pedido foi enviado daqui.
          </p>
          <Link
            href="/"
            data-magnetic="strong"
            className="pf-btn pf-btn-primary cta-chamfer inline-flex h-11 w-fit items-center gap-2.5 border border-ember bg-ember px-5 font-mono text-micro font-semibold uppercase text-on-ember active:bg-blood active:text-on-blood"
          >
            <GsapButtonContent label="Voltar ao início" icon="right" iconSize={15} />
          </Link>
        </div>
      </Frame>
    </main>
  );
}
