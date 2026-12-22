"use client";

import { useEffect, useRef, useState } from "react";

const EMAIL = "abhinavsingh0176@gmail.com";
const LINKS = [["Projects", "archive"], ["Demos", "work"], ["Skills", "skills"], ["About", "about-start"]] as const;

/** `home` = the sections live on this page. Elsewhere the links lead back to it. */
export default function SiteHeader({ home = false }: { home?: boolean }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [current, setCurrent] = useState("");
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Tuck the bar away while reading down, bring it back on the way up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > window.innerHeight * 0.6 || !home);
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 120);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [home]);

  // The open menu closes on scroll, on a tap anywhere else, on Escape, or when focus leaves it.
  useEffect(() => {
    if (!open) return;
    const startY = window.scrollY;
    const outside = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onScroll = () => { if (Math.abs(window.scrollY - startY) > 8) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  useEffect(() => {
    if (!home) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) setCurrent(e.target.id);
        else setCurrent((id) => (id === e.target.id ? "" : id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    LINKS.forEach(([, id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [home]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <header ref={ref} className="site-header" data-hidden={hidden && !open} data-solid={solid}>
      <a className="wordmark" href={home ? "#top" : "/"} aria-label="Abhinav Singh, home"><span className="wordmark-mark">AS</span><span>abhinav<span className="wordmark-dim">/systems</span></span></a>
      <button ref={button} type="button" className="mobile-menu-button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((v) => !v)}>
        <span /><span />
      </button>
      <nav id="site-nav" className={`site-nav ${open ? "is-open" : ""}`} aria-label="Primary navigation">
        {LINKS.map(([label, id]) => (
          <a key={id} href={home ? `#${id}` : `/#${id}`} aria-current={current === id ? "true" : undefined} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <a href="https://github.com/abhinav0singh" target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>GitHub ↗</a>
        <button type="button" className="nav-contact" onClick={copyEmail}><span aria-live="polite">{copied ? "Copied" : "Copy email"}</span></button>
      </nav>
    </header>
  );
}
