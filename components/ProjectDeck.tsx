"use client";

import { useEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import ProjectVisual from "./ProjectVisual";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A native, snapping horizontal strip. Touch, trackpad and keyboard scrolling come from
 * the browser, so the page never gets stuck under the pointer. Mouse drag is added on top.
 */
export default function ProjectDeck() {
  const track = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [active, setActive] = useState(0);

  const cards = () => Array.from(track.current?.children ?? []) as HTMLElement[];
  const leftOf = (card: HTMLElement) => card.offsetLeft - (cards()[0]?.offsetLeft ?? 0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      let best = 0;
      let distance = Infinity;
      cards().forEach((card, i) => {
        const d = Math.abs(leftOf(card) - el.scrollLeft);
        if (d < distance) { distance = d; best = i; }
      });
      setActive(best);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => { el.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, []);

  const go = (index: number) => {
    const card = cards()[Math.min(projects.length - 1, Math.max(0, index))];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (card) track.current?.scrollTo({ left: leftOf(card), behavior: calm ? "auto" : "smooth" });
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !track.current) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
  };
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || !track.current) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 6) { d.moved = true; track.current.dataset.dragging = "true"; }
      if (d.moved) track.current.scrollLeft = d.left - dx;
    };
    const onUp = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || !track.current) return;
      delete track.current.dataset.dragging;
      if (d.moved) {
        const dx = e.clientX - d.x;
        const start = cards().reduce((best, card, i, all) => (Math.abs(leftOf(card) - d.left) < Math.abs(leftOf(all[best]) - d.left) ? i : best), 0);
        const step = Math.max(1, Math.round(Math.abs(dx) / (cards()[0]?.offsetWidth ?? 1)));
        if (Math.abs(dx) > 40) go(start + (dx < 0 ? step : -step)); else go(start);
      }
      // keep the flag until the click that follows this release has been handled
      window.setTimeout(() => { drag.current = null; }, 0);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <section className="projects-section" id="archive" aria-labelledby="projects-title">
      <div className="page-shell section-intro">
        <span className="section-number">02 / Projects</span>
        <h2 id="projects-title">Pick one.<br /><span>See how it works.</span></h2>
        <p>Open any card for the full story: the problem, how it works step by step, and where it still falls short.</p>
      </div>

      <ul ref={track} className="pdeck" onPointerDown={onDown} onDragStart={(e) => e.preventDefault()} onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}>
        {projects.map((p, i) => (
          <li key={p.slug} className={`pcard deck-${p.tone}`} data-active={i === active}>
            <ProjectVisual project={p} sizes="(max-width: 840px) 86vw, 560px" />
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
        ))}
      </ul>

      <div className="page-shell pdeck-controls">
        <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous project">←</button>
        <div className="pdeck-progress" aria-hidden="true"><i style={{ width: `${((active + 1) / projects.length) * 100}%` }} /></div>
        <span aria-live="polite" aria-label={`Project ${active + 1} of ${projects.length}`}>{pad(active + 1)} / {pad(projects.length)}</span>
        <button type="button" onClick={() => go(active + 1)} disabled={active === projects.length - 1} aria-label="Next project">→</button>
      </div>
    </section>
  );
}
