"use client";

import { useState } from "react";
import { nextThousandCosts, rupees, taxLakh, taxZone, WALL_END_LAKH, WALL_LAKH } from "@/lib/tax";

const FROM = 11;
const TO = 14;
const TOP = 1; // lakh of tax at the top of the chart
const x = (lakh: number) => 40 + ((lakh - FROM) / (TO - FROM)) * 540;
const y = (tax: number) => 230 - (tax / TOP) * 200;
const CURVE = [FROM, WALL_LAKH, WALL_END_LAKH, TO].map((l) => `${x(l).toFixed(1)},${y(taxLakh(l)).toFixed(1)}`).join(" ");
const ZONES = { free: "No tax yet", wall: "Inside the wall", past: "Past the wall" };

export default function TaxWall() {
  const [lakh, setLakh] = useState(12.1);
  const tax = taxLakh(lakh);
  const zone = taxZone(lakh);

  return (
    <div className="tax-wall">
      <svg viewBox="0 0 600 270" role="img" aria-label={`Tax against taxable income. At ${rupees(lakh)} the tax is ${rupees(tax)}.`}>
        <rect x={x(WALL_LAKH)} y="24" width={x(WALL_END_LAKH) - x(WALL_LAKH)} height="206" className="tax-wall-zone" />
        <text x={(x(WALL_LAKH) + x(WALL_END_LAKH)) / 2} y="44" className="tax-wall-zone-label">the wall</text>
        <line x1="40" x2="580" y1="230" y2="230" className="tax-wall-axis" />
        {[11, 12, 13, 14].map((l) => <text key={l} x={x(l)} y="254" className="tax-wall-tick">₹{l}L</text>)}
        <polyline points={CURVE} className="tax-wall-curve" />
        <line x1={x(lakh)} x2={x(lakh)} y1="230" y2={y(tax)} className="tax-wall-drop" />
        <circle cx={x(lakh)} cy={y(tax)} r="8" className="tax-wall-dot" data-zone={zone} />
      </svg>
      <label className="range-label" htmlFor="tax-income"><span>Taxable income</span><b>{rupees(lakh)}</b></label>
      <input className="range" id="tax-income" type="range" min={FROM} max={TO} step="0.01" value={lakh} onChange={(e) => setLakh(Number(e.target.value))} />
      <div className="finale-stats" aria-live="polite">
        <div><strong>{rupees(tax)}</strong><span>tax with cess</span></div>
        <div><strong style={{ color: zone === "wall" ? "var(--orange)" : undefined }}>₹{nextThousandCosts(lakh).toLocaleString("en-IN")}</strong><span>tax on your next ₹1,000</span></div>
        <div><strong>{ZONES[zone]}</strong><span>where you are</span></div>
      </div>
      <small>New Regime, FY 2026–27. An illustration, not tax advice.</small>
    </div>
  );
}
