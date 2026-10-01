"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_LAKH, WALL_LAKH, taxLakh, type TaxState } from "@/lib/taxScene";
import { useFlythrough, type Step } from "./useFlythrough";

const STEPS: Step[] = [
  { from: 0.04, to: 0.28, tag: "01 · the rebate wall", title: "Make the cliff visible.", body: "Most calculators hand you one number. TaxSaathi plots the whole curve, so you can see the exact point where a rebate ends and the tax jumps." },
  { from: 0.3, to: 0.54, tag: "02 · deterministic core", title: "The maths never touches AI.", body: "Calculation is a pure, tested Lambda function over rules stored in DynamoDB. 79 automated checks keep every slab honest." },
  { from: 0.56, to: 0.78, tag: "03 · AI at the edges", title: "AI explains. It never decides.", body: "Bedrock parses documents and writes the explanation. If it is slow or down, the answer still arrives. Graceful fallback, by design." },
];

const autoIncome = (p: number) => {
  const t = Math.min(1, Math.max(0, (p - 0.03) / 0.24));
  return 0.06 + 0.9 * (t * t * (3 - 2 * t));
};

export default function TaxFlythrough({ live, repo, image, tabs }: { live: string; repo: string; image: string; tabs: React.ReactNode }) {
  const stateRef = useRef<TaxState>({ progress: 0, income: 0.06, ai: true });
  const sliderRef = useRef(0.42);
  const [income, setIncome] = useState(0.42);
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

  const lakh = income * MAX_LAKH;
  const tax = taxLakh(lakh);
  const rate = lakh > 0 ? (tax / lakh) * 100 : 0;
  const past = lakh > WALL_LAKH;

  return (
    <section ref={sectionRef} className={`cinema rail-fly cinema-${mode}`} id="products" aria-label="Shipped products: TaxSaathi architecture and rebate wall">
      <div className="cinema-sticky">
        <div ref={mountRef} className="cinema-canvas" aria-hidden="true" />
        <div className="cinema-vignette" aria-hidden="true" />
        {tabs}

        <div className="rail-static-copy">
          <h2>TaxSaathi — the rebate wall, made visible.</h2>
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
              <a className="button button-solid" href={live} target="_blank" rel="noreferrer">Open live demo <span>↗</span></a>
              <a className="button button-quiet" href={repo} target="_blank" rel="noreferrer">Source <span>↗</span></a>
            </div>
          </div>
          <div className="finale-console">
            <label htmlFor="income-slider"><span>annual income</span><b>₹{lakh.toFixed(1)}L</b></label>
            <input id="income-slider" type="range" min="0" max="1" step="0.002" value={income} onChange={(e) => setIncome(Number(e.target.value))} aria-label="Annual income (illustrative)" />
            <div className="finale-stats">
              <div><strong style={{ color: past ? "var(--orange)" : undefined }}>₹{tax.toFixed(2)}L</strong><span>tax</span></div>
              <div><strong>{rate.toFixed(1)}%</strong><span>effective rate</span></div>
              <div><strong>{past ? "above" : "inside"}</strong><span>rebate wall</span></div>
            </div>
            <button type="button" className={`ai-toggle ${ai ? "is-on" : ""}`} onClick={() => setAi((v) => !v)} aria-pressed={ai}>
              <i /> AI layer (Bedrock): {ai ? "online" : "offline — fallback active"}
            </button>
            <small>Illustrative slabs, not tax advice. The tax figure above is identical with AI on or off.</small>
          </div>
        </div>
      </div>
    </section>
  );
}
