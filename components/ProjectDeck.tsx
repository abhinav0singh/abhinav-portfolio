"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import ProjectVisual from "./ProjectVisual";

const N = projects.length;
const mod = (v: number) => ((v % N) + N) % N;
/** Shortest way round the ring, in cards. */
const around = (v: number) => { const m = mod(v); return m > N / 2 ? m - N : m; };

const Arrow = ({ back = false }: { back?: boolean }) => (
  <i aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={back ? "M20 12H4m6-6-6 6 6 6" : "M4 12h16m-6-6 6 6-6 6"} /></svg></i>
);

/**
 * An endless ring of cards. `position` is a plain number that keeps growing or shrinking;
 * wrapping happens only when cards are placed, so there is no first or last card.
 */
export default function ProjectDeck() {
  const track = useRef<HTMLUListElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const motion = useRef({ position: 0, target: 0, frame: 0, last: 0 });
  const drag = useRef<{ x: number; y: number; from: number; at: number; speed: number; lastX: number; moved: boolean } | null>(null);
  const [active, setActive] = useState(0);

  const place = useCallback(() => {
    const { position } = motion.current;
    Array.from(track.current?.children ?? []).forEach((el, i) => {
      const d = around(i - position);
      const card = el as HTMLElement;
      card.style.setProperty("--d", d.toFixed(4));
      card.style.setProperty("--far", Math.abs(d).toFixed(4));
      card.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
      card.style.pointerEvents = Math.abs(d) > 1.6 ? "none" : "";
      const mark = dial.current?.children[i] as HTMLElement | undefined;
      mark?.style.setProperty("--d", d.toFixed(4));
      mark?.style.setProperty("--far", Math.abs(d).toFixed(4));
    });
    setActive(mod(Math.round(position)));
  }, []);

  const run = useCallback(() => {
    const m = motion.current;
    if (m.frame) return;
    m.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - m.last) / 1000);
      m.last = now;
      const gap = m.target - m.position;
      m.position = Math.abs(gap) < 0.0008 ? m.target : m.position + gap * (1 - Math.exp(-dt * 7.5));
      place();
      m.frame = m.position === m.target && !drag.current ? 0 : requestAnimationFrame(tick);
    };
    m.frame = requestAnimationFrame(tick);
  }, [place]);

  const goBy = useCallback((steps: number) => {
    const m = motion.current;
    m.target = Math.round(m.target) + steps;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { m.position = m.target; place(); } else run();
  }, [place, run]);
  const goTo = (index: number) => goBy(around(index - Math.round(motion.current.target)));

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const m = motion.current;
    const spacing = () => (el.firstElementChild as HTMLElement).offsetWidth;

    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { d.moved = true; el.dataset.dragging = "true"; run(); }
      if (!d.moved) return;
      const now = performance.now();
      d.speed = d.speed * 0.6 + ((e.clientX - d.lastX) / Math.max(1, now - d.at)) * 0.4;
      d.lastX = e.clientX;
      d.at = now;
      m.target = d.from - dx / spacing();
    };
    const onUp = () => {
      const d = drag.current;
      if (!d) return;
      delete el.dataset.dragging;
      if (d.moved) {
        const flick = performance.now() - d.at < 80 ? (d.speed * 140) / spacing() : 0;
        const travelled = m.target - d.from;
        let end = Math.round(m.target - flick);
        if (end === Math.round(d.from) && Math.abs(travelled) > 0.12) end += Math.sign(travelled);
        m.target = end;
        run();
      }
      // keep `moved` until the click that follows this release has been handled
      window.setTimeout(() => { drag.current = null; }, 0);
    };

    // sideways trackpad scrolling turns the ring; vertical scrolling always belongs to the page
    let settle = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      m.target += e.deltaX / spacing();
      run();
      window.clearTimeout(settle);
      settle = window.setTimeout(() => { m.target = Math.round(m.target); run(); }, 130);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(settle);
      cancelAnimationFrame(m.frame);
      m.frame = 0;
    };
  }, [run]);

  const indexOf = (target: EventTarget) => Array.from(track.current?.children ?? []).findIndex((c) => c.contains(target as Node));

  return (
    <section className="projects-section" id="archive" aria-labelledby="projects-title">
      <div className="page-shell section-intro">
        <span className="section-number">02 / Projects</span>
        <h2 id="projects-title">Pick one.<br /><span>See how it works.</span></h2>
        <p>Spin through them, then open one for the full story: the problem, how it works step by step, and where it still falls short.</p>
      </div>

      <div className="pdeck-stage">
        <ul
          ref={track}
          className="pdeck"
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            drag.current = { x: e.clientX, y: e.clientY, from: motion.current.target, at: performance.now(), speed: 0, lastX: e.clientX, moved: false };
          }}
          onDragStart={(e) => e.preventDefault()}
          onClickCapture={(e) => {
            const index = indexOf(e.target);
            const dragged = drag.current?.moved;
            if (!dragged && (index < 0 || index === active)) return;
            e.preventDefault();
            e.stopPropagation();
            if (!dragged) goTo(index);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); goBy(1); }
            if (e.key === "ArrowLeft") { e.preventDefault(); goBy(-1); }
          }}
          onFocusCapture={(e) => {
            const index = indexOf(e.target);
            if (index >= 0 && index !== active && (e.target as HTMLElement).matches(":focus-visible")) goTo(index);
          }}
        >
          {projects.map((p, i) => {
            const d = around(i);
            return (
              <li key={p.slug} className={`pcard deck-${p.tone}`} data-active={i === active} style={{ "--d": d, "--far": Math.abs(d), zIndex: 100 - Math.abs(d) * 10 } as React.CSSProperties}>
                <ProjectVisual project={p} sizes="(max-width: 840px) 80vw, 560px" />
                <div className="pcard-body">
                  <span className="pcard-meta">{p.type} · {p.language} · {p.updated}</span>
                  <h3><a className="pcard-open" href={`/projects/${p.slug}`} target="_blank" rel="noopener">{p.name}<span className="sr-only"> — how it works (opens in a new tab)</span></a></h3>
                  <p>{p.summary}</p>
                  <div className="pcard-foot">
                    <span className="pcard-cta" aria-hidden="true">How it works <b>→</b></span>
                    <span className="pcard-links">
                      {p.live && <a href={p.live} target="_blank" rel="noreferrer" aria-label={`${p.name} live demo`}>Live ↗</a>}
                      <a href={p.repo} target="_blank" rel="noreferrer" aria-label={`${p.name} source code`}>Code ↗</a>
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="page-shell pdeck-controls">
        <button type="button" className="pdeck-step" onClick={() => goBy(-1)} aria-label={`Previous project: ${projects[mod(active - 1)].name}`}>
          <Arrow back /><span>{projects[mod(active - 1)].name}</span>
        </button>
        <div className="pdeck-dial" ref={dial}>
          {projects.map((p, i) => (
            <button key={p.slug} type="button" tabIndex={-1} aria-label={`Show ${p.name}`} aria-current={i === active} onClick={() => goTo(i)} style={{ "--d": around(i), "--far": Math.abs(around(i)) } as React.CSSProperties} />
          ))}
        </div>
        <button type="button" className="pdeck-step pdeck-step-next" onClick={() => goBy(1)} aria-label={`Next project: ${projects[mod(active + 1)].name}`}>
          <span>{projects[mod(active + 1)].name}</span><Arrow />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{projects[active].name}, project {active + 1} of {N}</p>
    </section>
  );
}
