"use client";

import { useState } from "react";

const PLANNED = 90;
const NEEDED = 30;
const R = 84;
const LENGTH = 2 * Math.PI * R;

/** Plain arithmetic, on purpose: this explains the question Fog Mode asks. It does not imitate the model. */
export default function FogConnection() {
  const [delay, setDelay] = useState(45);
  const left = PLANNED - delay;
  const state = left >= NEEDED + 20 ? "safe" : left >= NEEDED ? "tight" : "lost";
  const text = { safe: "Room to change", tight: "Cutting it close", lost: left > 0 ? "Not enough time" : "Second train has left" }[state];

  return (
    <div className="fog-demo" data-state={state}>
      <svg viewBox="0 0 200 200" className="fog-dial" role="img" aria-label={`${Math.max(0, left)} minutes left to change. ${text}.`}>
        <circle cx="100" cy="100" r={R} className="fog-dial-track" />
        <circle cx="100" cy="100" r={R} className="fog-dial-need" strokeDasharray={`${(NEEDED / PLANNED) * LENGTH} ${LENGTH}`} />
        <circle cx="100" cy="100" r={R} className="fog-dial-left" strokeDasharray={`${(Math.max(0, left) / PLANNED) * LENGTH} ${LENGTH}`} />
        <text x="100" y="106" className="fog-dial-number">{Math.max(0, left)}</text>
        <text x="100" y="128" className="fog-dial-label">min to change</text>
      </svg>
      <div className="fog-line" aria-hidden="true">
        <i style={{ left: `${50 - (delay / 120) * 43}%` }} />
        <span>New Delhi</span><span>Kanpur</span><span>Varanasi</span>
      </div>
      <p className="fog-verdict" aria-live="polite">{text}</p>
      <label className="range-label" htmlFor="fog-delay"><span>First train runs late by</span><b>{delay} min</b></label>
      <input className="range" id="fog-delay" type="range" min="0" max="120" step="5" value={delay} onChange={(e) => setDelay(Number(e.target.value))} />
      <small>Example journey: 90 minutes planned, 30 needed. Not a live prediction.</small>
    </div>
  );
}
