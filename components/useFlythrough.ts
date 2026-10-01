"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export type Step = { from: number; to: number; tag: string; title: string; body: string };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const windowOpacity = (p: number, a: number, b: number, fade = 0.03) => clamp01(Math.min((p - a) / fade, (b - p) / fade));

/**
 * Shared plumbing for the pinned, scroll-driven product scenes:
 * progress tracking, caption fading, finale reveal, WebGL / reduced-motion gating,
 * and lazy scene boot when the section approaches the viewport.
 */
export function useFlythrough(opts: {
  steps: Step[];
  finaleFrom: number;
  onProgress: (p: number) => void;
  boot: (mount: HTMLElement) => Promise<() => void>;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const finaleRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"pending" | "webgl" | "static">("pending");
  const optsRef = useRef(opts);
  optsRef.current = opts;

  useEffect(() => {
    const section = sectionRef.current;
    const mount = mountRef.current;
    if (!section || !mount) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const probe = document.createElement("canvas");
    if (reduced || !(probe.getContext("webgl2") || probe.getContext("webgl"))) { setMode("static"); return; }
    setMode("webgl");

    gsap.registerPlugin(ScrollTrigger);
    let dispose: (() => void) | undefined;
    let cancelled = false;
    let started = false;

    const update = (p: number) => {
      const { steps, finaleFrom, onProgress } = optsRef.current;
      onProgress(p);
      steps.forEach((s, i) => {
        const el = stepRefs.current[i];
        if (!el) return;
        const o = windowOpacity(p, s.from, s.to);
        el.style.opacity = String(o);
        el.style.transform = `translateY(${(1 - o) * 22}px)`;
      });
      if (finaleRef.current) {
        const o = clamp01((p - finaleFrom) / 0.08);
        finaleRef.current.style.opacity = String(o);
        finaleRef.current.style.transform = `translateY(${(1 - o) * 30}px)`;
        finaleRef.current.style.pointerEvents = o > 0.5 ? "auto" : "none";
      }
    };

    const boot = async () => {
      if (started) return;
      started = true;
      const d = await optsRef.current.boot(mount);
      if (cancelled) d(); else dispose = d;
    };

    const trigger = ScrollTrigger.create({
      trigger: section, start: "top top", end: "bottom bottom", scrub: true,
      onUpdate: (self) => update(self.progress),
    });
    const preload = ScrollTrigger.create({ trigger: section, start: "top bottom+=600", once: true, onEnter: boot });
    update(0);

    return () => {
      cancelled = true;
      trigger.kill();
      preload.kill();
      dispose?.();
    };
  }, []);

  return { sectionRef, mountRef, stepRefs, finaleRef, mode };
}
