"use client";

import { useEffect, useRef, useState } from "react";
import { WALLS, incomeAt, nextThousandCosts, positionOf, rupees, taxLakh, wallAt } from "@/lib/tax";
import type { TaxState } from "@/lib/taxScene";
import { useFlythrough, type Step } from "./useFlythrough";

const STEPS: Step[] = [
  { from: 0.04, to: 0.28, tag: "01 · the walls", title: "There are four walls.", body: "At ₹12 lakh the rebate ends. At ₹50 lakh, ₹1 crore and ₹2 crore the surcharge goes up. Just past each one, an extra ₹100 of income costs about ₹104 in tax. TaxSaathi shows which wall is yours." },
  { from: 0.3, to: 0.54, tag: "02 · deterministic core", title: "The maths never touches AI.", body: "The calculate Lambda is pure JavaScript: no AI, no database, no network calls. 120 automated checks cover the maths, the fallbacks and the page itself." },
  { from: 0.56, to: 0.78, tag: "03 · AI at the edges", title: "AI explains. It never decides.", body: "Bedrock turns “I earn 12 lakhs freelancing” into form fields, and phrases answers from a reference table. If it is slow or down, you get the reference text itself." },
];

const autoIncome = (p: number) => {
  const t = Math.min(1, Math.max(0, (p - 0.03) / 0.24));
  return 0.02 + 0.94 * t;
};

export default function TaxFlythrough({ live, repo, image, tabs }: { live: string; repo: string; image: string; tabs: React.ReactNode }) {
  const stateRef = useRef<TaxState>({ progress: 0, income: 0.02, ai: true });
  const sliderRef = useRef(positionOf(51));
  const [income, setIncome] = useState(positionOf(51));
  const [ai, setAi] = useState(true);

  useEffect(() => { sliderRef.current = income; }, [income]);
  useEffect(() => { stateRef.current.ai = ai; }, [ai]);

  const { sectionRef, mountRef, stepRefs, finaleRef, mode } = useFlythrough({
    steps: STEPS,
    finaleFrom: 0.82,
    onProgress: (p) => {
      const s = stateRef.current;
      s.progress = p;
      s.income = p < 0.8 ? autoIncome(p) : sliderRef.current;
    },
    boot: async (mount) => {
      const { createTaxScene } = await import("@/lib/taxScene");
      return createTaxScene(mount, stateRef.current);
    },
  });

  // slider drives the marker once the finale is on screen
  useEffect(() => {
    if (stateRef.current.progress >= 0.8) stateRef.current.income = income;
  }, [income]);

  const lakh = Math.round(incomeAt(income) * 100) / 100;
  const tax = taxLakh(lakh);
  const wall = wallAt(lakh);
  const next = WALLS.find((w) => lakh <= w.start);

  return (
    <section ref={sectionRef} className={`cinema rail-fly cinema-${mode}`} id="products" aria-label="Shipped products: TaxSaathi architecture and tax walls">
      <div className="cinema-sticky">
        <div ref={mountRef} className="cinema-canvas" aria-hidden="true" />
        <div className="cinema-vignette" aria-hidden="true" />
        {tabs}

        <div className="rail-static-copy">
          <h2>TaxSaathi — the tax walls, made visible.</h2>
          <p>A serverless AWS tax calculator. Deterministic calculation stays separate from the AI-assisted parsing and explanation paths, with a graceful fallback when AI is unavailable.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="TaxSaathi landing page" />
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
            <span className="stage-tag">Break the AI</span>
            <h2>Switch AI off.<br />The answer stays.</h2>
            <div className="rail-links">
              <a className="button button-quiet" href="/projects/taxsaathi" target="_blank" rel="noopener">How it works <span>→</span></a>
              <a className="button button-solid" href={live} target="_blank" rel="noreferrer">Open live demo <span>↗</span></a>
            </div>
          </div>
          <div className="finale-console">
            <label htmlFor="income-slider"><span>taxable income</span><b>{rupees(lakh)}</b></label>
            <input id="income-slider" type="range" min="0" max="1" step="0.002" value={income} aria-valuetext={rupees(lakh)} onChange={(e) => setIncome(Number(e.target.value))} />
            <div className="finale-stats">
              <div><strong>{rupees(tax)}</strong><span>tax with cess</span></div>
              <div><strong style={{ color: wall ? "var(--orange)" : undefined }}>₹{nextThousandCosts(lakh).toLocaleString("en-IN")}</strong><span>tax on next ₹1,000</span></div>
              <div><strong>{wall ? wall.name : next ? next.name : "none"}</strong><span>{wall ? "you’re inside" : "next wall"}</span></div>
            </div>
            <button type="button" className={`ai-toggle ${ai ? "is-on" : ""}`} onClick={() => setAi((v) => !v)} aria-pressed={ai}>
              <i /> AI layer (Bedrock): {ai ? "online" : "offline — fallback active"}
            </button>
            <small>New Regime, FY 2026–27. Not tax advice. The figure is identical with AI on or off.</small>
          </div>
        </div>
      </div>
    </section>
  );
}
