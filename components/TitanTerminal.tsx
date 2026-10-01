"use client";

import { useEffect, useRef, useState } from "react";

const LINES: { text: string; cls?: string; delay: number }[] = [
  { text: "$ ./titan_bench --keep-alive", delay: 0 },
  { text: "warmup .............. done", cls: "terminal-dim", delay: 650 },
  { text: "connections ........ 1000", cls: "terminal-dim", delay: 1000 },
  { text: "static serving ..... 11.5x faster", cls: "terminal-dim", delay: 1350 },
  { text: "throughput ......... 42,558 req/s", cls: "terminal-accent", delay: 1800 },
  { text: "p99 latency ........ 15 ms", cls: "terminal-accent", delay: 2150 },
  { text: "status ............. stable", cls: "terminal-dim", delay: 2500 },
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
