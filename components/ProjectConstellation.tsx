"use client";

import { animate } from "animejs";
import { useEffect, useRef, useState } from "react";
import { repoArchive } from "@/data/projects";

function wrappedDistance(index: number, active: number) {
  const raw = index - active;
  if (raw > repoArchive.length / 2) return raw - repoArchive.length;
  if (raw < -repoArchive.length / 2) return raw + repoArchive.length;
  return raw;
}

function ProjectVisual({ name }: { name: string }) {
  if (name === "taxsaathi") return <div className="deck-visual deck-visual-image"><img src="/projects/taxsaathi.png" alt="" /></div>;
  if (name === "rcip-frontend") return <div className="deck-visual deck-visual-image"><img src="/projects/railcache.png" alt="" /></div>;
  if (name === "TitanServer") return <div className="deck-visual deck-visual-terminal"><span>titan / benchmark</span><b>42,558 req/s</b><i>p99 latency ..... 15 ms</i><i>status .......... stable</i></div>;
  if (name === "BankingTransactionSystem") return <div className="deck-visual deck-visual-ledger"><span>immutable ledger</span><i>DEBIT&nbsp;&nbsp; ₹500</i><i>CREDIT&nbsp; ₹500</i><b>balance derived / safe retry</b></div>;
  if (name === "Sahara") return <div className="deck-visual deck-visual-heat">{Array.from({ length: 24 }, (_, index) => <i key={index} style={{ "--heat": `${(index * 17) % 100}%` } as React.CSSProperties} />)}<b>HEAT RISK / RESPONSE</b></div>;
  if (name === "Restaurant-Reconciliation-Agent") return <div className="deck-visual deck-visual-reconcile"><span>settlement check</span><i /><i /><i /><b>₹ 12,480 / matched 98.4%</b></div>;
  if (name === "HR_System") return <div className="deck-visual deck-visual-workflow"><i>ATTENDANCE</i><b>LEAVE → PAYROLL</b><i>AI INSIGHT</i></div>;
  if (name === "scout-agent") return <div className="deck-visual deck-visual-radar"><i /><i /><i /><b>PLAYER SCOUT / 94</b></div>;
  return <div className="deck-visual deck-visual-quests"><span>DAY 07 / 30</span><b>+ 120 XP</b><i>███████░░░</i><small>ALT+M / QUEST OVERLAY</small></div>;
}

export default function ProjectConstellation() {
  const [active, setActive] = useState(0);
  const pointerStart = useRef<number | null>(null);
  const pointerCard = useRef<number | null>(null);
  const wheelLock = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const move = (direction: number) => setActive((value) => (value + direction + repoArchive.length) % repoArchive.length);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const focusedCard = stage.querySelector<HTMLElement>(".deck-position-0");
    const focusedVisual = focusedCard?.querySelector<HTMLElement>(".deck-visual");
    if (!focusedCard || !focusedVisual) return;
    const focusedMain = focusedCard.querySelector<HTMLElement>(".deck-card-main");
    if (focusedMain) animate(focusedMain, { translateY: [12, 0], opacity: [0.35, 1], duration: 620, ease: "out(4)" });
    animate(focusedVisual, { opacity: [0.16, 0.42], scale: [1.04, 1], duration: 900, ease: "out(3)" });
  }, [active]);
  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => { event.preventDefault(); if (wheelLock.current) return; wheelLock.current = true; move(event.deltaY > 0 || event.deltaX > 0 ? 1 : -1); window.setTimeout(() => { wheelLock.current = false; }, 520); };
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => { pointerStart.current = event.clientX; const card = (event.target as HTMLElement).closest<HTMLElement>("[data-deck-index]"); pointerCard.current = card ? Number(card.dataset.deckIndex) : null; event.currentTarget.setPointerCapture(event.pointerId); };
  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => { if (pointerStart.current === null) return; const distance = event.clientX - pointerStart.current; if (Math.abs(distance) > 28) move(distance < 0 ? 1 : -1); else if (pointerCard.current !== null) setActive(pointerCard.current); pointerStart.current = null; pointerCard.current = null; };

  return (
    <section className="project-deck-section" id="archive" aria-labelledby="project-deck-title">
      <div className="page-shell deck-heading"><div><span className="section-number">02 / Selected projects</span><h2 id="project-deck-title">A small set of<br /><span>serious builds.</span></h2></div><p>Scroll or drag through the work. Every card has a reason to be here: a product shipped, a system measured, or a problem worth learning from.</p></div>
      <div ref={stageRef} className="project-deck-stage" onWheel={handleWheel} onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={() => { pointerStart.current = null; pointerCard.current = null; }} onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowDown") move(1); if (event.key === "ArrowLeft" || event.key === "ArrowUp") move(-1); }} tabIndex={0} aria-label="Project deck. Use arrow keys, mouse wheel, or drag to browse projects">
        <div className="deck-rule" aria-hidden="true" />
        {repoArchive.map((repo, index) => { const position = wrappedDistance(index, active); const visible = Math.abs(position) <= 1; return <article key={repo.name} data-deck-index={index} aria-hidden={!visible} tabIndex={visible && position !== 0 ? 0 : -1} role={position !== 0 ? "button" : undefined} className={`deck-card deck-${repo.tone} deck-position-${position}`} onClick={() => { if (position !== 0) setActive(index); }} onKeyDown={(event) => { if (position !== 0 && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); setActive(index); } }}><ProjectVisual name={repo.name} /><div className="deck-card-top"><span>{String(index + 1).padStart(2, "0")} / {String(repoArchive.length).padStart(2, "0")}</span><small>{repo.type} · {repo.language}</small></div><div className="deck-card-main"><div><h3>{repo.label ?? repo.name}</h3><p>{repo.description}</p></div></div><div className="deck-card-bottom"><span>{repo.updated}</span><div className="deck-card-links">{position === 0 && <a href={repo.href} target="_blank" rel="noreferrer">Source ↗</a>}{repo.live && <a href={repo.live} target="_blank" rel="noreferrer">Live demo ↗</a>}{repo.demo && <a href={repo.demo} target="_blank" rel="noreferrer">Walkthrough ↗</a>}{position !== 0 && <b>Bring to focus</b>}</div></div></article>; })}
        <div className="deck-controls"><button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => move(-1)} aria-label="Previous project">←</button><span>{String(active + 1).padStart(2, "0")} / {String(repoArchive.length).padStart(2, "0")}</span><button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => move(1)} aria-label="Next project">→</button></div>
      </div>
      <div className="page-shell deck-footer"><span><i /> scroll · drag · arrow keys</span><a href="https://github.com/abhinav0singh?tab=repositories" target="_blank" rel="noreferrer">GitHub repositories ↗</a></div>
    </section>
  );
}
