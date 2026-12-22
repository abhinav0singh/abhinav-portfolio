"use client";

import { useEffect, useRef, useState } from "react";

const HOLD = 4200;

/** Walks through the steps by itself while on screen. The first tap hands control to the reader. */
export default function FlowSteps({ steps }: { steps: { title: string; body: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(false);
  const taken = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => setAuto(e.isIntersecting && !taken.current), { threshold: 0.35 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % steps.length), HOLD);
    return () => window.clearTimeout(timer);
  }, [auto, active, steps.length]);

  const pick = (i: number) => { taken.current = true; setAuto(false); setActive(i); };

  return (
    <ol ref={ref} className="flow" data-auto={auto} style={{ "--hold": `${HOLD}ms` } as React.CSSProperties}>
      {steps.map((s, i) => (
        <li key={s.title} data-state={i === active ? "active" : i < active ? "done" : "next"}>
          <button type="button" aria-current={i === active ? "step" : undefined} onClick={() => pick(i)}>
            <span className="flow-dot">{i + 1}</span>
            <span className="flow-text"><strong>{s.title}</strong><span>{s.body}</span></span>
          </button>
        </li>
      ))}
    </ol>
  );
}
