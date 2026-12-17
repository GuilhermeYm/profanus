"use client";

import { useEffect } from "react";
import gsap from "gsap";

function splitIntoChars(el: HTMLElement): HTMLElement[] {
  const existing = el.querySelectorAll<HTMLElement>(":scope > .gsap-ch");
  if (existing.length > 0) return Array.from(existing);

  const raw = el.textContent ?? "";
  if (!raw) return [];

  const frag = document.createDocumentFragment();
  const spans: HTMLElement[] = [];
  for (const ch of Array.from(raw)) {
    const span = document.createElement("span");
    span.className = "gsap-ch";
    span.textContent = ch === " " ? "\u00A0" : ch;
    frag.appendChild(span);
    spans.push(span);
  }
  el.textContent = "";
  el.appendChild(frag);
  return spans;
}

function isDisabledButton(el: HTMLElement): boolean {
  return (
    (el as HTMLButtonElement).disabled === true ||
    el.getAttribute("aria-disabled") === "true"
  );
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function attachDesktopController(el: HTMLElement): () => void {
  let flair = el.querySelector<HTMLElement>(":scope > .gsap-btn-flair");
  if (!flair) {
    flair = document.createElement("span");
    flair.setAttribute("aria-hidden", "true");
    flair.className = "gsap-btn-flair";
    el.prepend(flair);
  }

  const inner = el.querySelector<HTMLElement>(":scope > .gsap-btn-inner");
  const rollA = el.querySelector<HTMLElement>(".gsap-roll-a");
  const rollB = el.querySelector<HTMLElement>(".gsap-roll-b");
  const relay = el.querySelector<HTMLElement>(".pf-relay");
  const relayA = relay?.querySelector<HTMLElement>(".pf-relay-a") ?? null;
  const relayB = relay?.querySelector<HTMLElement>(".pf-relay-b") ?? null;
  const enterArrow = el.querySelector<SVGElement>(".pf-enter-arrow");

  const magneticMode = el.dataset.magnetic ?? "subtle";
  const maxX = magneticMode === "none" ? 0 : magneticMode === "strong" ? 6 : 4;
  const maxY = magneticMode === "none" ? 0 : magneticMode === "strong" ? 4 : 3;
  const pull = magneticMode === "none" ? 0 : magneticMode === "strong" ? 0.18 : 0.1;

  const relayAxis = (): [number, number] => {
    if (!relay) return [130, 0];
    if (relay.classList.contains("pf-relay-down")) return [0, 130];
    if (relay.classList.contains("pf-relay-diag")) return [120, -120];
    return [130, 0];
  };

  gsap.set(flair, { xPercent: -50, yPercent: -50, scale: 0 });
  if (relayA && relayB) {
    const [ax, ay] = relayAxis();
    gsap.set(relayA, { xPercent: 0, yPercent: 0, opacity: 1 });
    gsap.set(relayB, { xPercent: -ax, yPercent: -ay, opacity: 0 });
  }

  const xFlairTo = gsap.quickTo(flair, "x", { duration: 0.22, ease: "power2.out" });
  const yFlairTo = gsap.quickTo(flair, "y", { duration: 0.22, ease: "power2.out" });
  const xBtnTo =
    pull > 0 ? gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" }) : null;
  const yBtnTo =
    pull > 0 ? gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" }) : null;
  const xInnerTo =
    pull > 0 && inner
      ? gsap.quickTo(inner, "x", { duration: 0.32, ease: "power3.out" })
      : null;
  const yInnerTo =
    pull > 0 && inner
      ? gsap.quickTo(inner, "y", { duration: 0.32, ease: "power3.out" })
      : null;

  let charsA: HTMLElement[] = [];
  let charsB: HTMLElement[] = [];
  let hovered = false;

  const ensureSplit = () => {
    if (rollA && rollB && charsA.length === 0) {
      charsA = splitIntoChars(rollA);
      charsB = splitIntoChars(rollB);
      gsap.set(rollB, { y: 0, yPercent: 0 });
      gsap.set(charsB, { yPercent: 118, rotateX: -35 });
    }
  };

  const onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    if (isDisabledButton(el)) return;
    hovered = true;

    const rect = el.getBoundingClientRect();
    const localX = clamp(e.clientX - rect.left, 0, rect.width);
    const localY = clamp(e.clientY - rect.top, 0, rect.height);
    const maxDX = Math.max(localX, rect.width - localX);
    const maxDY = Math.max(localY, rect.height - localY);
    const diameter = Math.ceil(Math.hypot(maxDX, maxDY) * 2.2);

    flair.style.width = `${diameter}px`;
    flair.style.height = `${diameter}px`;

    xFlairTo.tween.kill();
    yFlairTo.tween.kill();
    gsap.killTweensOf(flair);
    gsap.set(flair, { x: localX, y: localY, xPercent: -50, yPercent: -50 });
    gsap.fromTo(
      flair,
      { scale: 0 },
      { scale: 1, duration: 0.46, ease: "expo.out", overwrite: "auto" },
    );

    el.dataset.gsapHover = "true";

    ensureSplit();
    if (charsA.length > 0 && charsB.length > 0) {
      const fromSide = localX < rect.width / 2 ? "start" : "end";
      gsap.to(charsA, {
        yPercent: -115,
        rotateX: 35,
        duration: 0.4,
        stagger: { each: 0.016, from: fromSide },
        ease: "expo.out",
        overwrite: "auto",
      });
      gsap.fromTo(
        charsB,
        { yPercent: 115, rotateX: -35 },
        {
          yPercent: 0,
          rotateX: 0,
          duration: 0.4,
          stagger: { each: 0.016, from: fromSide },
          ease: "expo.out",
          overwrite: "auto",
        },
      );
    }

    if (relayA && relayB) {
      const [ax, ay] = relayAxis();
      gsap.to(relayA, {
        xPercent: ax,
        yPercent: ay,
        opacity: 0,
        duration: 0.34,
        ease: "expo.out",
        overwrite: "auto",
      });
      gsap.fromTo(
        relayB,
        { xPercent: -ax, yPercent: -ay, opacity: 0 },
        {
          xPercent: 0,
          yPercent: 0,
          opacity: 1,
          duration: 0.38,
          delay: 0.04,
          ease: "expo.out",
          overwrite: "auto",
        },
      );
    }

    if (enterArrow) {
      gsap.to(enterArrow, {
        x: 3.5,
        duration: 0.32,
        ease: "back.out(2.2)",
        overwrite: "auto",
      });
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!hovered || isDisabledButton(el)) return;
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;

    const rect = el.getBoundingClientRect();
    const localX = clamp(e.clientX - rect.left, 0, rect.width);
    const localY = clamp(e.clientY - rect.top, 0, rect.height);

    xFlairTo(localX);
    yFlairTo(localY);

    if (pull > 0 && xBtnTo && yBtnTo) {
      const dx = clamp((e.clientX - (rect.left + rect.width / 2)) * pull, -maxX, maxX);
      const dy = clamp((e.clientY - (rect.top + rect.height / 2)) * pull, -maxY, maxY);
      xBtnTo(dx);
      yBtnTo(dy);
      if (xInnerTo && yInnerTo) {
        xInnerTo(dx * 0.48);
        yInnerTo(dy * 0.48);
      }
    }
  };

  const onPointerLeave = (e: PointerEvent) => {
    if (!hovered) return;
    hovered = false;
    delete el.dataset.gsapHover;

    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const exitX = relX < 0 ? -10 : relX > rect.width ? rect.width + 10 : relX;
    const exitY = relY < 0 ? -10 : relY > rect.height ? rect.height + 10 : relY;

    xFlairTo.tween.kill();
    yFlairTo.tween.kill();
    gsap.to(flair, {
      x: exitX,
      y: exitY,
      scale: 0,
      duration: 0.35,
      ease: "expo.out",
      overwrite: true,
    });

    if (charsA.length > 0 && charsB.length > 0) {
      const fromSide = relX < rect.width / 2 ? "start" : "end";
      gsap.to(charsA, {
        yPercent: 0,
        rotateX: 0,
        duration: 0.32,
        stagger: { each: 0.012, from: fromSide },
        ease: "power3.out",
        overwrite: "auto",
      });
      gsap.to(charsB, {
        yPercent: 118,
        rotateX: -35,
        duration: 0.32,
        stagger: { each: 0.012, from: fromSide },
        ease: "power3.out",
        overwrite: "auto",
      });
    }

    if (relayA && relayB) {
      const [ax, ay] = relayAxis();
      gsap.to(relayA, {
        xPercent: 0,
        yPercent: 0,
        opacity: 1,
        duration: 0.3,
        ease: "power3.out",
        overwrite: "auto",
      });
      gsap.to(relayB, {
        xPercent: -ax,
        yPercent: -ay,
        opacity: 0,
        duration: 0.28,
        ease: "power3.out",
        overwrite: "auto",
      });
    }

    if (enterArrow) {
      gsap.to(enterArrow, {
        x: 0,
        duration: 0.26,
        ease: "power3.out",
        overwrite: "auto",
      });
    }

    xBtnTo?.tween.kill();
    yBtnTo?.tween.kill();
    xInnerTo?.tween.kill();
    yInnerTo?.tween.kill();

    gsap.to(el, {
      x: 0,
      y: 0,
      scale: 1,
      duration: 0.68,
      ease: "elastic.out(1, 0.38)",
      overwrite: "auto",
    });
    if (inner) {
      gsap.to(inner, {
        x: 0,
        y: 0,
        duration: 0.54,
        ease: "elastic.out(1, 0.45)",
        overwrite: "auto",
      });
    }
  };

  const onPointerDown = () => {
    if (isDisabledButton(el)) return;
    gsap.to(el, { scale: 0.955, duration: 0.09, ease: "power2.out", overwrite: "auto" });
  };

  const onPointerUp = () => {
    if (isDisabledButton(el)) return;
    gsap.to(el, {
      scale: 1,
      duration: 0.46,
      ease: "elastic.out(1.15, 0.42)",
      overwrite: "auto",
    });
  };

  el.addEventListener("pointerenter", onPointerEnter);
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerleave", onPointerLeave);
  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointerup", onPointerUp);
  el.addEventListener("pointercancel", onPointerUp);

  return () => {
    el.removeEventListener("pointerenter", onPointerEnter);
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerleave", onPointerLeave);
    el.removeEventListener("pointerdown", onPointerDown);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("pointercancel", onPointerUp);
    delete el.dataset.gsapHover;
    gsap.killTweensOf([el, flair, inner, relayA, relayB, enterArrow, ...charsA, ...charsB]);
  };
}

function attachTouchController(el: HTMLElement): () => void {
  const onPointerDown = () => {
    if (isDisabledButton(el)) return;
    gsap.to(el, { scale: 0.96, duration: 0.09, ease: "power2.out", overwrite: "auto" });
  };
  const onPointerUp = () => {
    if (isDisabledButton(el)) return;
    gsap.to(el, {
      scale: 1,
      duration: 0.42,
      ease: "elastic.out(1.1, 0.45)",
      overwrite: "auto",
    });
  };
  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointerup", onPointerUp);
  el.addEventListener("pointercancel", onPointerUp);
  return () => {
    el.removeEventListener("pointerdown", onPointerDown);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("pointercancel", onPointerUp);
    gsap.killTweensOf(el);
  };
}

const SELECTOR = ".pf-btn, .btn";

export function GsapButtonRuntime() {
  useEffect(() => {
    const mm = gsap.matchMedia();

    const bindAll = (attach: (el: HTMLElement) => () => void) => {
      const cleanups = new Map<HTMLElement, () => void>();

      const scan = () => {
        const nodes = document.querySelectorAll<HTMLElement>(SELECTOR);
        const live = new Set<HTMLElement>();
        nodes.forEach((el) => {
          live.add(el);
          if (!cleanups.has(el)) {
            cleanups.set(el, attach(el));
          }
        });
        for (const [el, dispose] of cleanups.entries()) {
          if (!live.has(el)) {
            dispose();
            cleanups.delete(el);
          }
        }
      };

      scan();
      const observer = new MutationObserver(scan);
      observer.observe(document.body, { childList: true, subtree: true });

      return () => {
        observer.disconnect();
        for (const dispose of cleanups.values()) dispose();
        cleanups.clear();
      };
    };

    mm.add(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => bindAll(attachDesktopController),
    );

    mm.add(
      "(hover: none) and (prefers-reduced-motion: no-preference)",
      () => bindAll(attachTouchController),
    );

    return () => {
      mm.revert();
    };
  }, []);

  return null;
}
