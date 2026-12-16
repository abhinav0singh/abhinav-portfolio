"use client";

import { useState } from "react";

export default function PortfolioClient() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    await navigator.clipboard?.writeText("abhinavsingh0176@gmail.com");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <button className="mobile-menu-button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>
        <span /><span />
      </button>
      <nav className={`site-nav ${menuOpen ? "is-open" : ""}`} aria-label="Primary navigation">
        <a href="#work" onClick={() => setMenuOpen(false)}>Work</a>
        <a href="#skills" onClick={() => setMenuOpen(false)}>Skills</a>
        <a href="#about-start" onClick={() => setMenuOpen(false)}>About</a>
        <a href="https://github.com/abhinav0singh" target="_blank" rel="noreferrer">GitHub ↗</a>
        <button className="nav-contact" onClick={copyEmail}>{copied ? "Copied" : "Copy email"}</button>
      </nav>
    </>
  );
}
