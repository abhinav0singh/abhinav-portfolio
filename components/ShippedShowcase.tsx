"use client";

import { useEffect, useRef, useState } from "react";
import RailFlythrough from "./RailFlythrough";
import TaxFlythrough from "./TaxFlythrough";

type Product = { live: string; repo: string; image: string };
type Key = "rail" | "tax";

export default function ShippedShowcase({ rail, tax }: { rail: Product; tax: Product }) {
  const [active, setActive] = useState<Key>("rail");
  const topRef = useRef<number | null>(null);

  // after swapping scenes, restart from the top of the section instead of mid-scroll
  useEffect(() => {
    if (topRef.current === null) return;
    window.scrollTo({ top: topRef.current, behavior: "instant" });
    topRef.current = null;
  }, [active]);

  const choose = (key: Key) => {
    if (key === active) return;
    const el = document.getElementById("products");
    if (el) topRef.current = el.getBoundingClientRect().top + window.scrollY;
    setActive(key);
  };

  const tabs = (
    <div className="product-tabs" role="tablist" aria-label="Shipped products">
      <span className="product-tabs-label">Shipped products</span>
      {([["rail", "RailCache"], ["tax", "TaxSaathi"]] as [Key, string][]).map(([key, name], i) => (
        <button key={key} role="tab" aria-selected={active === key} className={active === key ? "is-active" : ""} onClick={() => choose(key)}>
          <b>0{i + 1}</b>{name}
        </button>
      ))}
    </div>
  );

  return active === "rail"
    ? <RailFlythrough key="rail" tabs={tabs} {...rail} />
    : <TaxFlythrough key="tax" tabs={tabs} {...tax} />;
}
