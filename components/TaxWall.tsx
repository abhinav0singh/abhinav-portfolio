"use client";

import { useState } from "react";
import { incomeAt, nextThousandCosts, positionOf, rupees, taxLakh, WALLS, wallAt } from "@/lib/tax";

const x = (position: number) => 46 + position * 540;
const y = (share: number) => 230 - share * 176;
const share = (position: number) => nextThousandCosts(incomeAt(position)) / 1000;

/** Outline of "how much of the next rupee goes to tax" along the squeezed income axis. */
const OUTLINE = (() => {
  const points = [`${x(0)},${y(0)}`];
  let last = 0;
  for (let i = 0; i <= 500; i += 1) {
    const s = share(i / 500);
    if (Math.abs(s - last) > 1e-3) points.push(`${x(i / 500).toFixed(1)},${y(last).toFixed(1)}`, `${x(i / 500).toFixed(1)},${y(s).toFixed(1)}`);
    last = s;
  }
  points.push(`${x(1)},${y(last).toFixed(1)}`);
  return points.join(" ");
})();

export default function TaxWall() {
  const [position, setPosition] = useState(positionOf(51));
  const lakh = Math.round(incomeAt(position) * 100) / 100;
  const cost = nextThousandCosts(lakh);
  const wall = wallAt(lakh);
  const next = WALLS.find((w) => lakh <= w.start);

  return (
    <div className="tax-wall">
      <svg viewBox="0 0 600 262" role="img" aria-label={`Tax on the next rupee against taxable income. There are four walls: ${WALLS.map((w) => w.name).join(", ")}. At ${rupees(lakh)}, the next ₹1,000 costs ₹${cost}.`}>
        <text x="46" y="16" className="tax-wall-caption">Tax on your next ₹100</text>
        <line x1="46" x2="586" y1={y(1)} y2={y(1)} className="tax-wall-full" />
        <text x="38" y={y(1) + 5} className="tax-wall-tick" textAnchor="end">₹100</text>
        <text x="38" y="234" className="tax-wall-tick" textAnchor="end">₹0</text>
        {WALLS.map((w) => {
          const from = x(positionOf(w.start));
          const to = x(positionOf(w.end));
          return (
            <g key={w.name} className="tax-wall-block" data-active={wall === w}>
              <rect x={from} y={y(1.04)} width={to - from} height={230 - y(1.04)} />
              <text x={(from + to) / 2} y="252">{w.name}</text>
            </g>
          );
        })}
        <line x1="46" x2="586" y1="230" y2="230" className="tax-wall-axis" />
        <polyline points={OUTLINE} className="tax-wall-curve" />
        <circle cx={x(position)} cy={y(cost / 1000)} r="8" className="tax-wall-dot" data-zone={wall ? "wall" : "open"} />
      </svg>
      <div className="tax-wall-picks" role="group" aria-label="Jump to a wall">
        {WALLS.map((w) => (
          <button key={w.name} type="button" aria-pressed={wall === w} onClick={() => setPosition((positionOf(w.start) + positionOf(w.end)) / 2)}>{w.name}</button>
        ))}
      </div>
      <label className="range-label" htmlFor="tax-income"><span>Taxable income</span><b>{rupees(lakh)}</b></label>
      <input className="range" id="tax-income" type="range" min="0" max="1" step="0.002" value={position} aria-valuetext={rupees(lakh)} onChange={(e) => setPosition(Number(e.target.value))} />
      <div className="finale-stats" aria-live="polite">
        <div><strong>{rupees(taxLakh(lakh))}</strong><span>tax with cess</span></div>
        <div><strong style={{ color: wall ? "var(--orange)" : undefined }}>₹{cost.toLocaleString("en-IN")}</strong><span>tax on your next ₹1,000</span></div>
        <div><strong>{wall ? wall.name : next ? next.name : "None"}</strong><span>{wall ? `inside: ${wall.why}` : next ? "next wall" : "walls left"}</span></div>
      </div>
      <small>New Regime, FY 2026–27. The income axis is squeezed so the walls are visible. Not tax advice.</small>
    </div>
  );
}
