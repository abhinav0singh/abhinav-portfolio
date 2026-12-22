"use client";

import { useEffect, useRef, useState } from "react";

const LINES: { text: string; cls?: string; delay: number }[] = [
  { text: "$ autocannon -c 8 -d 15 /health", delay: 0 },
  { text: "before keep-alive", cls: "terminal-dim", delay: 500 },
  { text: "  throughput ..... 3,084 req/s", cls: "terminal-dim", delay: 700 },
  { text: "  p99 latency .... 6,691 ms", cls: "terminal-dim", delay: 900 },
  { text: "after keep-alive", delay: 1500 },
  { text: "  throughput ..... 42,558 req/s", cls: "terminal-accent", delay: 1700 },
  { text: "  p99 latency .... 15 ms", cls: "terminal-accent", delay: 1900 },
];

export default function TitanTerminal() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(LINES.length);
  useEffect(() => {
    const el = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShown(0);
    const timers: number[] = [];
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      LINES.forEach((l, i) => timers.push(window.setTimeout(() => setShown(i + 1), l.delay)));
    }, { threshold: 0.5 });
    io.observe(el);
    return () => { io.disconnect(); timers.forEach(clearTimeout); };
  }, []);
  return (
    <div ref={ref} className="titan-terminal" aria-label="TitanServer benchmark output">
      <div className="terminal-bar"><span /><span /><span /><b>titan / benchmark</b></div>
      <div className="terminal-content">
        {LINES.slice(0, shown).map((l) => <p key={l.text} className={l.cls}>{l.text}</p>)}
        <p className="terminal-cursor">_</p>
      </div>
    </div>
  );
}
