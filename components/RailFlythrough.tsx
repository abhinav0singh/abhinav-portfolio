"use client";

import { useEffect, useRef, useState } from "react";
import type { RailState, RailStats } from "@/lib/railScene";
import { useFlythrough, type Step } from "./useFlythrough";

const STEPS: Step[] = [
  { from: 0.04, to: 0.28, tag: "01 · map-first", title: "Every crossing is a live node.", body: "RailCache opens on the map, not a dashboard. Real Mumbai crossing positions, rendered as a network you can read at a glance." },
  { from: 0.3, to: 0.54, tag: "02 · alerts", title: "Know before the gate drops.", body: "Beacons flip from lime to red as trains approach, so you see a closure on your route before you reach the barrier." },
  { from: 0.56, to: 0.78, tag: "03 · routing", title: "Route around the wait.", body: "Route optimisation prices in crossing closures, so the fastest path is the one that never stops at a gate." },
];

export default function RailFlythrough({ live, repo, image, tabs }: { live: string; repo: string; image: string; tabs: React.ReactNode }) {
  const stateRef = useRef<RailState>({ progress: 0, time: 0 });
  const [time, setTime] = useState(0);
  const [stats, setStats] = useState<RailStats>({ closed: 0, total: 0 });

  useEffect(() => { stateRef.current.time = time; }, [time]);

  const { sectionRef, mountRef, stepRefs, finaleRef, mode } = useFlythrough({
    steps: STEPS,
    finaleFrom: 0.82,
    onProgress: (p) => { stateRef.current.progress = p; },
    boot: async (mount) => {
      const { createRailScene } = await import("@/lib/railScene");
      return createRailScene(mount, stateRef.current, (s) => setStats(s));
    },
  });

  const minutes = Math.round(time * 30);

  return (
    <section ref={sectionRef} className={`cinema rail-fly cinema-${mode}`} id="products" aria-label="Shipped products: RailCache 3D map flythrough">
      <div className="cinema-sticky">
        <div ref={mountRef} className="cinema-canvas" aria-hidden="true" />
        <div className="cinema-vignette" aria-hidden="true" />
        {tabs}

        <div className="rail-static-copy">
          <h2>RailCache — predictive railway crossing navigation.</h2>
          <p>A map-first workspace with route optimisation, crossing alerts and a time-machine view of the future network state.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="RailCache landing page" />
          <div className="rail-links"><a className="button button-solid" href={live} target="_blank" rel="noreferrer">Open live demo <span>↗</span></a><a className="button button-quiet" href={repo} target="_blank" rel="noreferrer">Source <span>↗</span></a></div>
        </div>

        {STEPS.map((s, i) => (
          <div key={s.tag} ref={(el) => { stepRefs.current[i] = el; }} className="cinema-stage" style={{ opacity: 0 }}>
            <span className="stage-tag">{s.tag}</span>
            <h2>{s.title}</h2>
            <p>{s.body}</p>
          </div>
        ))}

        <div ref={finaleRef} className="cinema-finale" style={{ opacity: 0 }}>
          <div className="finale-copy">
            <span className="stage-tag">Time machine</span>
            <h2>See the network<br />before it happens.</h2>
            <div className="rail-links">
              <a className="button button-quiet" href="/projects/railcache" target="_blank" rel="noopener">How it works <span>→</span></a>
              <a className="button button-solid" href={live} target="_blank" rel="noreferrer">Open live demo <span>↗</span></a>
            </div>
          </div>
          <div className="finale-console">
            <label htmlFor="time-slider"><span>forecast</span><b>{minutes === 0 ? "now" : `+${minutes} min`}</b></label>
            <input id="time-slider" type="range" min="0" max="1" step="0.005" value={time} onChange={(e) => setTime(Number(e.target.value))} aria-label="Forecast time offset" />
            <div className="finale-stats">
              <div><strong>{stats.closed}</strong><span>closed now</span></div>
              <div><strong>{Math.max(0, stats.total - stats.closed)}</strong><span>open</span></div>
              <div><strong>{stats.total}</strong><span>crossings</span></div>
            </div>
            <small>Illustrative network. Drag the forecast and watch which gates drop.</small>
          </div>
        </div>
      </div>
    </section>
  );
}
