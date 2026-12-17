"use client";

import { useEffect, useRef, useState } from "react";
import ClickSpark, { type ClickSparkHandle } from "@/components/vendor/click-spark-rb";
import { readToken } from "@/components/webgl/webgl-gate";

const BUTTON_SELECTOR = ".pf-btn, .btn";
const DECRYPT_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_#";

function isDisabledButton(el: HTMLElement): boolean {
  return (
    (el as HTMLButtonElement).disabled === true ||
    el.getAttribute("aria-disabled") === "true" ||
    el.dataset.loading === "true"
  );
}

function ensureReactBitsLayers(el: HTMLElement) {
  // React Bits GlareHover sheen layer
  if (!el.querySelector(":scope > .rb-glare-sheen")) {
    const glare = document.createElement("span");
    glare.setAttribute("aria-hidden", "true");
    glare.className = "rb-glare-sheen";
    el.prepend(glare);
  }

  // React Bits StarBorder edge runners (primary + outline)
  const isGhost = el.classList.contains("btn-ghost");
  if (!isGhost && !el.querySelector(":scope > .rb-star-top")) {
    const top = document.createElement("span");
    top.setAttribute("aria-hidden", "true");
    top.className = "rb-star-top";
    const bottom = document.createElement("span");
    bottom.setAttribute("aria-hidden", "true");
    bottom.className = "rb-star-bottom";
    el.prepend(bottom);
    el.prepend(top);
  }
}

/**
 * Runtime global dos botões Profanus com animações gratuitas do React Bits:
 * - ClickSpark (faíscas geométricas ember no clique / Enter)
 * - GlareHover (varredura especular diagonal no hover)
 * - StarBorder (feixes luminosos percorrendo as bordas)
 * - DecryptedText (decodificação rápida monospace no hover dos rótulos)
 *
 * Sem qualquer efeito magnético (nenhuma translação x/y seguindo o cursor).
 */
export function ReactBitsButtonRuntime() {
  const sparkRef = useRef<ClickSparkHandle>(null);
  const [sparkColors, setSparkColors] = useState<string[]>(["#ec2f24", "#ff7a45", "#ffe6d8"]);

  useEffect(() => {
    setSparkColors([
      readToken("--color-ember", "#ec2f24"),
      readToken("--color-ember-hot", "#ff7a45"),
      "#ffe6d8",
    ]);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const decryptTimers = new WeakMap<HTMLElement, number>();

    const hydrateAll = () => {
      document.querySelectorAll<HTMLElement>(BUTTON_SELECTOR).forEach(ensureReactBitsLayers);
    };

    hydrateAll();
    const observer = new MutationObserver(hydrateAll);
    observer.observe(document.body, { childList: true, subtree: true });

    const cancelDecrypt = (labelEl: HTMLElement) => {
      const id = decryptTimers.get(labelEl);
      if (id !== undefined) {
        window.clearInterval(id);
        decryptTimers.delete(labelEl);
      }
      const original = labelEl.dataset.rbText;
      if (original !== undefined) {
        labelEl.textContent = original;
      }
    };

    const runDecrypt = (labelEl: HTMLElement) => {
      if (reduced.matches || !finePointer.matches) return;
      const original = labelEl.dataset.rbText ?? labelEl.textContent ?? "";
      if (!original || original.length < 2) return;
      labelEl.dataset.rbText = original;

      cancelDecrypt(labelEl);
      const chars = Array.from(original);
      const pool = Array.from(DECRYPT_CHARS);
      let revealed = 0;
      let tick = 0;

      const id = window.setInterval(() => {
        tick += 1;
        revealed += 1;
        if (revealed >= chars.length) {
          cancelDecrypt(labelEl);
          return;
        }
        let out = "";
        for (let i = 0; i < chars.length; i += 1) {
          const ch = chars[i] ?? "";
          if (ch === " " || i < revealed || i > revealed + 2) {
            out += ch;
          } else {
            out += pool[(i * 7 + tick * 5) % pool.length] ?? ch;
          }
        }
        labelEl.textContent = out;
      }, 24);
      decryptTimers.set(labelEl, id);
    };

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(BUTTON_SELECTOR) : null;
      if (!target || isDisabledButton(target)) return;
      const related = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (related && target.contains(related)) return;

      const labelEl = target.querySelector<HTMLElement>(".rb-decrypt-label");
      if (labelEl) runDecrypt(labelEl);
    };

    const onPointerOut = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(BUTTON_SELECTOR) : null;
      if (!target) return;
      const related = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (related && target.contains(related)) return;

      const labelEl = target.querySelector<HTMLElement>(".rb-decrypt-label");
      if (labelEl) cancelDecrypt(labelEl);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || reduced.matches) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(BUTTON_SELECTOR) : null;
      if (!target || isDisabledButton(target)) return;
      sparkRef.current?.spark(event.clientX, event.clientY);
    };

    const onClick = (event: MouseEvent) => {
      if (reduced.matches || event.detail !== 0) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(BUTTON_SELECTOR) : null;
      if (!target || isDisabledButton(target)) return;
      const rect = target.getBoundingClientRect();
      sparkRef.current?.spark(rect.left + rect.width / 2, rect.top + rect.height / 2);
    };

    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerout", onPointerOut);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("click", onClick);

    return () => {
      observer.disconnect();
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("click", onClick);
      document.querySelectorAll<HTMLElement>(".rb-decrypt-label").forEach(cancelDecrypt);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      <ClickSpark
        ref={sparkRef}
        sparkColor={sparkColors}
        sparkSize={9}
        sparkRadius={26}
        sparkCount={8}
        sparkWidth={1.6}
        duration={360}
        easing="ease-out"
        shape="line"
        glow={0.35}
        ring
        className="pointer-events-none"
      />
    </div>
  );
}
