"use client";

import { useEffect, useRef, useState } from "react";

export default function CoderScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) { setFallback(true); return; }
    const animated = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/coderScene").then(({ createCoderScene }) => {
      if (!cancelled) dispose = createCoderScene(mount, animated);
    });
    return () => { cancelled = true; dispose?.(); };
  }, []);

  return (
    <div className="about-coder" role="img" aria-label="Illustration of a developer coding at a desk, made of particles">
      <div ref={mountRef} className="about-coder-canvas" />
      {fallback && <div className="about-coder-fallback">AS<small>backend / systems</small></div>}
      <span className="about-coder-caption">coding · always</span>
    </div>
  );
}
