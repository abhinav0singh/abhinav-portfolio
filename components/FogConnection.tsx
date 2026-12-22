"use client";

import { useState } from "react";
import TrainScene, { NEEDED, PLANNED } from "./TrainScene";

const R = 84;
const LENGTH = 2 * Math.PI * R;

/** Plain arithmetic, on purpose: this explains the question Fog Mode asks. It does not imitate the model. */
export default function FogConnection() {
  const [delay, setDelay] = useState(45);
  const left = Math.max(0, PLANNED - delay);
  const state = left >= NEEDED + 20 ? "safe" : left >= NEEDED ? "tight" : "lost";
  const verdict = { safe: "Room to change", tight: "Cutting it close", lost: left > 0 ? "Not enough time" : "The second train has left" }[state];
  const detail = state === "lost"
    ? `The change needs ${NEEDED} minutes. You would have ${left}.`
    : `You have ${left} minutes for a change that needs ${NEEDED}.`;

  return (
    <div className="fog-demo" data-state={state}>
      <TrainScene delay={delay} />
      <div className="fog-summary">
        <svg viewBox="0 0 200 200" className="fog-dial" aria-hidden="true">
          <circle cx="100" cy="100" r={R} className="fog-dial-track" />
          <circle cx="100" cy="100" r={R} className="fog-dial-need" strokeDasharray={`${(NEEDED / PLANNED) * LENGTH} ${LENGTH}`} />
          <circle cx="100" cy="100" r={R} className="fog-dial-left" strokeDasharray={`${(left / PLANNED) * LENGTH} ${LENGTH}`} />
          <text x="100" y="112" className="fog-dial-number">{left}</text>
          <text x="100" y="136" className="fog-dial-label">minutes</text>
        </svg>
        <div aria-live="polite"><p className="fog-verdict">{verdict}</p><p>{detail}</p></div>
      </div>
      <div>
        <label className="range-label" htmlFor="fog-delay"><span>First train runs late by</span><b>{delay} min</b></label>
        <input className="range" id="fog-delay" type="range" min="0" max="120" step="5" value={delay} onChange={(e) => setDelay(Number(e.target.value))} />
      </div>
      <small>Example journey: the second train leaves at 00:30. Not a live prediction.</small>
    </div>
  );
}
