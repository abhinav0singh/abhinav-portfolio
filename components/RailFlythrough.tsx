"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { RailState, RailStats } from "@/lib/railScene";

const STEPS = [
  { from: 0.04, to: 0.28, tag: "01 · map-first", title: "Every crossing is a live node.", body: "RailCache opens on the map, not a dashboard. Real Mumbai crossing data, rendered as a network you can read at a glance." },
  { from: 0.3, to: 0.54, tag: "02 · alerts", title: "Know before the gate drops.", body: "Watch the beacons flip from lime to red as trains approach. Closures are predicted along your route, not discovered at the barrier." },
  { from: 0.56, to: 0.78, tag: "03 · routing", title: "Route around the wait.", body: "Route optimisation prices in crossing closures, so the fastest path is the one that never stops at a gate." },
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const windowOpacity = (p: number, a: number, b: number, fade = 0.03) => clamp01(Math.min((p - a) / fade, (b - p) / fade));

export default function RailFlythrough({ live, repo, image }: { live: string; repo: string; image: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const finaleRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<RailState>({ progress: 0, time: 0 });
  const [time, setTime] = useState(0);
  const [stats, setStats] = useState<RailStats>({ closed: 0, total: 0 });
  const [mode, setMode] = useState<"pending" | "webgl" | "static">("pending");

  useEffect(() => { stateRef.current.time = time; }, [time]);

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
      stateRef.current.progress = p;
      STEPS.forEach((s, i) => {
        const el = stepRefs.current[i];
        if (!el) return;
        const o = windowOpacity(p, s.from, s.to);
        el.style.opacity = String(o);
        el.style.transform = `translateY(${(1 - o) * 22}px)`;
      });
      if (finaleRef.current) {
        const o = clamp01((p - 0.82) / 0.08);
        finaleRef.current.style.opacity = String(o);
        finaleRef.current.style.transform = `translateY(${(1 - o) * 30}px)`;
        finaleRef.current.style.pointerEvents = o > 0.5 ? "auto" : "none";
      }
    };

    const boot = async () => {
      if (started) return;
      started = true;
      const { createRailScene } = await import("@/lib/railScene");
      if (cancelled) return;
      dispose = createRailScene(mount, stateRef.current, (s) => setStats(s));
    };

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => update(self.progress),
    });
    // load three lazily when the section approaches
    const preload = ScrollTrigger.create({ trigger: section, start: "top bottom+=600", once: true, onEnter: boot });
    update(0);

    return () => {
      cancelled = true;
      trigger.kill();
      preload.kill();
      dispose?.();
    };
  }, []);

  const minutes = Math.round(time * 30);

  return (
    <section ref={sectionRef} className={`cinema rail-fly cinema-${mode}`} id="railcache" aria-label="RailCache 3D map flythrough">
      <div className="cinema-sticky">
        <div ref={mountRef} className="cinema-canvas" aria-hidden="true" />
        <div className="cinema-vignette" aria-hidden="true" />

        <div ref={labelRef} className="rail-label">
          <span className="stage-tag">Shipped product · RailCache</span>
        </div>

        <div className="rail-static-copy">
          <span className="stage-tag">Shipped product · RailCache</span>
          <h2>Predictive railway crossing navigation.</h2>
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
              <a className="button button-solid" href={live} target="_blank" rel="noreferrer">Open live demo <span>↗</span></a>
              <a className="button button-quiet" href={repo} target="_blank" rel="noreferrer">Source <span>↗</span></a>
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
