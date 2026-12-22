"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { SceneState } from "@/lib/pipelineScene";

const STAGES = [
  { from: 0.33, to: 0.43, tag: "01 · accept", title: "Connections arrive.", body: "Thousands of sockets hit the listener at once. Most servers are friendly right up to this moment." },
  { from: 0.43, to: 0.52, tag: "02 · workers", title: "A thread pool takes the weight.", body: "Eight workers share one queue, so a burst of connections waits its turn instead of spawning a thread each." },
  { from: 0.52, to: 0.61, tag: "03 · cache", title: "Hot files skip the disk.", body: "An O(1) LRU cache answers the popular files from memory. Only a miss pays for a disk read." },
  { from: 0.61, to: 0.73, tag: "04 · reply", title: "Everything converges. Stable.", body: "42,558 req/s at a 15 ms p99. 13.8× where it started. This is TitanServer." },
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const windowOpacity = (p: number, a: number, b: number, fade = 0.025) => clamp01(Math.min((p - a) / fade, (b - p) / fade));

export default function CinemaHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const finaleRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stateRef = useRef<SceneState>({ progress: 0, load: 0.55 });
  const [load, setLoad] = useState(0.55);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"pending" | "webgl" | "static">("pending");

  useEffect(() => {
    stateRef.current.load = load;
  }, [load]);

  useEffect(() => {
    const section = sectionRef.current;
    const mount = mountRef.current;
    if (!section || !mount) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const probe = document.createElement("canvas");
    const hasGL = !!(probe.getContext("webgl2") || probe.getContext("webgl"));
    if (reduced || !hasGL) {
      setMode("static");
      return;
    }
    setMode("webgl");

    gsap.registerPlugin(ScrollTrigger);
    let disposeScene: (() => void) | undefined;
    let cancelled = false;
    const railTicks = STAGES.map((_, i) => railRef.current?.querySelector<HTMLElement>(`[data-tick]:nth-child(${i + 1})`));

    const update = (p: number) => {
      stateRef.current.progress = p;
      if (introRef.current) {
        const o = 1 - clamp01((p - 0.06) / 0.07);
        introRef.current.style.opacity = String(o);
        introRef.current.style.transform = `translateY(${(1 - o) * -24}px)`;
        introRef.current.style.pointerEvents = o < 0.05 ? "none" : "auto";
      }
      STAGES.forEach((s, i) => {
        const el = stageRefs.current[i];
        if (!el) return;
        const o = windowOpacity(p, s.from, s.to);
        el.style.opacity = String(o);
        el.style.transform = `translateY(${(1 - o) * 22}px)`;
        el.dataset.active = o > 0.5 ? "true" : "false";
      });
      if (finaleRef.current) {
        const o = clamp01((p - 0.8) / 0.08);
        finaleRef.current.style.opacity = String(o);
        finaleRef.current.style.transform = `translateY(${(1 - o) * 30}px)`;
        finaleRef.current.style.pointerEvents = o > 0.5 ? "auto" : "none";
      }
      if (railRef.current) {
        railRef.current.style.opacity = String(clamp01((p - 0.28) / 0.05) * (1 - clamp01((p - 0.72) / 0.05)));
        railTicks.forEach((tick, i) => {
          if (!tick) return;
          const s = STAGES[i];
          tick.dataset.active = p >= s.from && p < (STAGES[i + 1]?.from ?? s.to + 0.02) ? "true" : "false";
        });
      }
    };

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => update(self.progress),
    });
    update(0);

    const fontFamily = getComputedStyle(document.body).getPropertyValue("--font-display") || "Arial Black, sans-serif";
    const boot = async () => {
      try {
        const [{ createPipelineScene }] = await Promise.all([
          import("@/lib/pipelineScene"),
          document.fonts.load(`800 120px ${fontFamily.trim()}`, "ABHINAVSINGH").catch(() => undefined),
        ]);
        if (cancelled) return;
        disposeScene = createPipelineScene(mount, stateRef.current, `${fontFamily.trim()}, "Arial Black", sans-serif`, introRef.current, () => setReady(true));
      } catch {
        // no scene means no blocks, so show the written name instead
        if (cancelled) return;
        trigger.kill();
        setMode("static");
      }
    };
    boot();

    return () => {
      cancelled = true;
      trigger.kill();
      disposeScene?.();
    };
  }, []);

  // simulated figures, calibrated to the real TitanServer benchmark endpoints
  const rps = Math.round(3200 + (42558 - 3200) * Math.pow(load, 1.05));
  const p99 = (4 + (15 - 4) * Math.pow(load, 1.4)).toFixed(1);
  const conns = Math.round(100 + 900 * load);

  return (
    <section ref={sectionRef} className={`cinema cinema-hero cinema-${mode}`} data-ready={ready} id="top" aria-label="Abhinav Singh — introduction">
      <div className="cinema-sticky">
        <div ref={mountRef} className="cinema-canvas" aria-hidden="true" />
        <div className="cinema-vignette" aria-hidden="true" />
        <div className="cinema-bars" aria-hidden="true" />

        <noscript><style>{".cinema-hero .cinema-h1{opacity:1!important}"}</style></noscript>
        <h1 className="cinema-h1">
          <span className="cinema-h1-name">Abhinav <span>Singh</span></span>
          <span className="cinema-h1-role">Backend &amp; systems engineer</span>
        </h1>

        <div ref={introRef} className="cinema-intro">
          <div className="availability">Open to backend / SDE roles</div>
          <p className="cinema-role" aria-hidden="true">Backend &amp; Systems Engineer</p>
          <p className="cinema-sub">I build systems <em>you can trust.</em></p>
          <a className="button button-solid cinema-cta" href="#archive">See my projects <span>↓</span></a>
          <div className="cinema-cue" aria-hidden="true"><span /> or scroll</div>
        </div>

        {STAGES.map((s, i) => (
          <div key={s.tag} ref={(el) => { stageRefs.current[i] = el; }} className="cinema-stage" style={{ opacity: 0 }}>
            <span className="stage-tag">{s.tag}</span>
            <h2>{s.title}</h2>
            <p>{s.body}</p>
          </div>
        ))}

        <div ref={railRef} className="cinema-rail" style={{ opacity: 0 }} aria-hidden="true">
          {STAGES.map((s) => <div key={s.tag} data-tick><i />{s.tag.split(" · ")[1]}</div>)}
        </div>

        <div ref={finaleRef} className="cinema-finale" style={{ opacity: 0 }}>
          <div className="finale-copy">
            <span className="stage-tag">Your turn</span>
            <h2>Push it until it breaks.</h2>
            <p>Drag the load. Watch the pipeline hold.</p>
          </div>
          <div className="finale-console">
            <label htmlFor="load-slider"><span>connections</span><b>{conns.toLocaleString()}</b></label>
            <input id="load-slider" type="range" min="0" max="1" step="0.005" value={load} onChange={(e) => setLoad(Number(e.target.value))} aria-label="Simulated connection load" />
            <div className="finale-stats">
              <div><strong>{rps.toLocaleString()}</strong><span>req / s</span></div>
              <div><strong>{p99} ms</strong><span>p99 latency</span></div>
              <div><strong>stable</strong><span>status</span></div>
            </div>
            <small>Simulated · calibrated to the measured TitanServer run (42,558 req/s, 15 ms p99).</small>
          </div>
        </div>
      </div>
    </section>
  );
}
