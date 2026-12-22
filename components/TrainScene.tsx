"use client";

import { useEffect, useRef } from "react";

/** The example journey, in minutes after the first train's scheduled arrival (23:00). */
export const PLANNED = 90;
export const NEEDED = 30;

const START = -28;
const MINUTES_PER_SECOND = 21;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const clock = (minutes: number) => {
  const m = (23 * 60 + Math.round(minutes) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** Drawn with the nose at x = 0 and the wheels on y = 0, facing right. */
function Train({ colour, beam }: { colour: string; beam: string }) {
  return (
    <>
      <path d="M0 -13 L150 -34 L150 6 Z" fill={`url(#${beam})`} />
      {[1, 2, 3].map((n) => (
        <g key={n} transform={`translate(${-n * 74 - 76} 0)`}>
          <rect x="0" y="-33" width="70" height="27" rx="3" fill="#1d2632" stroke={colour} strokeOpacity=".55" />
          <rect x="0" y="-14" width="70" height="3" fill={colour} opacity=".85" />
          {[7, 22, 37, 52].map((x) => <rect key={x} x={x} y="-28" width="10" height="9" rx="1.5" fill="#ffe2a3" opacity=".9" />)}
          {[13, 57].map((x) => <circle key={x} cx={x} cy="-4" r="4" fill="#0b0f15" stroke="#8494a2" strokeWidth="1.5" />)}
        </g>
      ))}
      <path d="M-76 -35 H-24 Q-4 -34 0 -12 V-6 H-76 Z" fill={colour} />
      <path d="M-26 -30 Q-10 -29 -6 -17 H-26 Z" fill="#0b0f15" opacity=".8" />
      <rect x="-68" y="-28" width="30" height="9" rx="1.5" fill="#0b0f15" opacity=".35" />
      <path d="M-58 -35 l8 -9 h12" fill="none" stroke="#8494a2" strokeWidth="1.5" />
      <circle cx="-3" cy="-12" r="2.6" fill="#fff7d6" />
      {[-62, -46, -26, -12].map((x) => <circle key={x} cx={x} cy="-4" r="4" fill="#0b0f15" stroke="#8494a2" strokeWidth="1.5" />)}
    </>
  );
}

const Track = ({ y }: { y: number }) => (
  <g>
    <line x1="0" x2="600" y1={y + 5} y2={y + 5} stroke="#2a3542" strokeWidth="6" strokeDasharray="5 9" />
    <line x1="0" x2="600" y1={y + 1} y2={y + 1} stroke="#8494a2" strokeWidth="1.6" />
  </g>
);

/**
 * Plays one change of trains on a loop: the first arrives late, a passenger walks across
 * the platform, and the second leaves on time, with or without them.
 */
export default function TrainScene({ delay }: { delay: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const first = useRef<SVGGElement>(null);
  const second = useRef<SVGGElement>(null);
  const person = useRef<SVGGElement>(null);
  const signal = useRef<SVGCircleElement>(null);
  const time = useRef<SVGTextElement>(null);
  const status = useRef<SVGTextElement>(null);
  const minute = useRef(START);
  const wanted = useRef(delay);

  const draw = useRef((m: number) => {
    const late = wanted.current;
    const catches = late + NEEDED <= PLANNED;
    const arriving = clamp((m - (late - 46)) / 46);
    const leaving = clamp((m - PLANNED) / 34);
    const walk = clamp((m - late) / NEEDED);
    const arrived = m >= late;
    const aboard = catches && walk >= 1;
    const missed = !catches && arrived && m >= PLANNED;

    first.current?.setAttribute("transform", `translate(${-160 + 520 * (1 - (1 - arriving) ** 2.2)} 104)`);
    second.current?.setAttribute("transform", `translate(${392 + 620 * leaving ** 2} 222)`);
    signal.current?.setAttribute("fill", m >= PLANNED - 4 ? "#d9ff67" : "#ff6b4a");
    if (person.current) {
      // stops at the platform edge if the train has already gone
      const reach = missed ? Math.min(walk, clamp((PLANNED - late) / NEEDED), 0.8) : walk;
      const step = arrived && !aboard && !missed ? Math.abs(Math.sin(m * 1.1)) * 2.5 : 0;
      person.current.setAttribute("transform", `translate(${238 + 66 * reach} ${136 + 44 * reach - step})`);
      person.current.setAttribute("opacity", arrived && !aboard ? "1" : "0");
      person.current.setAttribute("fill", missed ? "#ff966f" : "#ffffff");
    }
    if (time.current) time.current.textContent = clock(m);
    if (status.current) {
      status.current.textContent = missed ? "Missed it" : aboard ? (leaving > 0 ? "On the way" : "On board") : arrived ? "Changing trains" : m >= PLANNED ? "Second train has left" : m > 0 ? "First train is late" : "First train on its way";
    }
  });

  useEffect(() => {
    wanted.current = delay;
    // pick the story up just before the first train pulls in
    minute.current = Math.max(START, delay - 34);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) minute.current = Math.max(delay + 12, PLANNED - 8);
    draw.current(minute.current);
  }, [delay]);

  useEffect(() => {
    if (!svg.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      minute.current += Math.min(0.05, (now - last) / 1000) * MINUTES_PER_SECOND;
      last = now;
      // the extra minutes hold the ending on screen before it starts again
      if (minute.current > Math.max(PLANNED + 34, wanted.current + 14) + 26) minute.current = START;
      draw.current(minute.current);
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick); }
    }, { threshold: 0.2 });
    io.observe(svg.current);
    return () => { cancelAnimationFrame(frame); io.disconnect(); };
  }, []);

  const fog = 0.12 + (delay / 120) * 0.42;

  return (
    <svg ref={svg} className="train-scene" viewBox="0 0 600 270" aria-hidden="true">
      <defs>
        <linearGradient id="beam-a"><stop stopColor="#fff3c4" stopOpacity=".55" /><stop offset="1" stopColor="#fff3c4" stopOpacity="0" /></linearGradient>
        <linearGradient id="night" x2="0" y2="1"><stop stopColor="#0a0f18" /><stop offset="1" stopColor="#131a25" /></linearGradient>
      </defs>
      <rect width="600" height="270" fill="url(#night)" />
      {[[40, 22], [118, 44], [205, 18], [402, 30], [470, 52], [560, 20]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.1" fill="#9fb2c4" />)}

      <Track y={104} />
      <g ref={first} transform="translate(-160 104)"><Train colour="#c8b7ff" beam="beam-a" /></g>

      {/* the platform between the two tracks */}
      <path d="M150 122 H470 L488 178 H132 Z" fill="#1a222d" stroke="#3a4757" />
      <path d="M133 175 H487" stroke="#e4c466" strokeWidth="2.5" strokeDasharray="10 6" />
      <g transform="translate(404 122)"><rect x="-44" y="8" width="88" height="24" rx="2" fill="#e4c466" /><text x="0" y="26" textAnchor="middle" style={{ fill: "#0b0f15", font: "700 15px var(--sans)" }}>KANPUR</text></g>
      {[176, 330].map((x) => <g key={x}><path d={`M${x} 134 V84 h16`} fill="none" stroke="#5c6a7a" strokeWidth="2.5" /><circle cx={x + 17} cy="87" r="4" fill="#ffe2a3" /><circle cx={x + 17} cy="87" r="13" fill="#ffe2a3" opacity=".13" /></g>)}

      <Track y={222} />
      <g ref={second} transform="translate(392 222)"><Train colour="#d9ff67" beam="beam-a" /></g>
      <g transform="translate(520 222)"><path d="M0 0 V-46" stroke="#5c6a7a" strokeWidth="3" /><rect x="-8" y="-64" width="16" height="22" rx="4" fill="#0b0f15" stroke="#5c6a7a" /><circle ref={signal} cy="-53" r="5" fill="#ff6b4a" /></g>

      <g ref={person} opacity="0" fill="#ffffff"><circle cy="-17" r="4.4" /><path d="M-5 0 L-3.4 -11 H3.4 L5 0 Z" /><rect x="5" y="-8" width="6" height="8" rx="1" /></g>

      <g className="train-fog" style={{ opacity: fog }}><ellipse cx="110" cy="92" rx="190" ry="24" /><ellipse cx="470" cy="70" rx="170" ry="20" /><ellipse cx="300" cy="196" rx="230" ry="20" /><ellipse cx="60" cy="236" rx="150" ry="22" /></g>

      <text x="16" y="30">From New Delhi</text>
      <text x="584" y="258" textAnchor="end">To Varanasi</text>
      <text ref={time} x="584" y="32" textAnchor="end" className="train-clock">23:00</text>
      <text ref={status} x="16" y="258">First train on its way</text>
    </svg>
  );
}
