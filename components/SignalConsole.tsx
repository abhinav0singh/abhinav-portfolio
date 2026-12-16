"use client";

import { useMemo, useState } from "react";

const capabilities = [
  { label: "Systems", value: "C++ · networking · profiling", tone: "lime" },
  { label: "Backend", value: "Node · APIs · data", tone: "blue" },
  { label: "Product", value: "Next.js · maps · motion", tone: "orange" },
];

export default function SignalConsole() {
  const [active, setActive] = useState(1);

  const bars = useMemo(() => Array.from({ length: 36 }, (_, index) => {
    const wave = Math.abs(Math.sin(index * 0.72) * 0.58 + Math.cos(index * 0.19) * 0.2);
    return Math.round(18 + wave * 68);
  }), []);

  return (
    <section className="signal-section page-shell" id="signal" aria-labelledby="signal-title">
      <div className="signal-copy">
        <span className="section-number">01 / System signal</span>
        <h2 id="signal-title">Good systems<br /><span>make a quiet sound.</span></h2>
        <p>I like interfaces that explain what is happening underneath. Trace the signal, move through the stack, and keep the useful parts visible.</p>
      </div>
      <div className="signal-console" aria-label="Interactive system signal visualizer">
        <div className="signal-console-head"><span>trace / abhinav.systems</span><span className="signal-status"><i /> nominal</span></div>
        <div className="signal-wave" aria-hidden="true">
          {bars.map((height, index) => <i key={index} style={{ "--bar-height": `${height}%`, "--bar-delay": `${index * 0.035}s` } as React.CSSProperties} />)}
        </div>
        <div className="signal-readout"><strong>{String(active + 1).padStart(2, "0")}</strong><span>{capabilities[active].label} / focus layer</span><b>stable</b></div>
        <div className="capability-tabs" role="tablist" aria-label="Engineering focus layers">
          {capabilities.map((capability, index) => <button key={capability.label} className={`capability-tab tone-${capability.tone} ${active === index ? "is-active" : ""}`} type="button" role="tab" aria-selected={active === index} onClick={() => setActive(index)}><span>{capability.label}</span><small>{capability.value}</small><b>↗</b></button>)}
        </div>
        <div className="signal-console-foot"><span>latency <b>15ms p99</b></span><span>throughput <b>42.5k req/s</b></span><span>failure mode <b>honest</b></span></div>
      </div>
    </section>
  );
}
