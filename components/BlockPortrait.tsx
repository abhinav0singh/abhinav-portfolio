"use client";

import { useEffect, useRef } from "react";
import { PORTRAIT } from "@/data/portrait";

const COLS = PORTRAIT[0].length;
const ROWS = PORTRAIT.length;
const LEVELS = 15;

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** slate → lime → near white, the same ramp the rest of the site uses */
const COLOURS = Array.from({ length: LEVELS }, (_, i) => {
  const v = i / (LEVELS - 1);
  const c = v < 0.65 ? mix([42, 58, 74], [217, 255, 103], v / 0.65) : mix([217, 255, 103], [250, 255, 245], (v - 0.65) / 0.35);
  return `rgb(${c.join(",")})`;
});

type Block = { x: number; y: number; hx: number; hy: number; vx: number; vy: number; level: number; wait: number };

/** Blocks rain in and stack into the portrait. The pointer pushes them apart; a tap knocks them loose. */
export default function BlockPortrait() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // positions are in grid cells, so resizing never disturbs the animation
    const groups: Block[][] = Array.from({ length: LEVELS }, () => []);
    PORTRAIT.forEach((row, y) => [...row].forEach((digit, x) => {
      const level = parseInt(digit, 16) - 1;
      if (level < 0) return;
      groups[level].push({
        hx: x, hy: y, vx: 0, vy: 0, level,
        x: calm ? x : x + (Math.random() - 0.5) * 10,
        y: calm ? y : -6 - Math.random() * 30,
        wait: calm ? 0 : ((ROWS - y) / ROWS) * 0.75 + Math.random() * 0.25,
      });
    }));
    const blocks = groups.flat();

    let cell = 1;
    const draw = (sweep: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      groups.forEach((group, level) => {
        ctx.fillStyle = COLOURS[level];
        const base = 0.26 + (level / (LEVELS - 1)) * 0.62;
        group.forEach((b) => {
          const lift = Math.max(0, 1 - Math.abs(b.hy + b.hx * 0.35 - sweep) / 5) * 0.3;
          const size = Math.min(0.96, base + lift) * cell;
          const inset = (cell - size) / 2;
          ctx.fillRect(b.x * cell + inset, b.y * cell + inset, size, size);
        });
      });
    };

    const resize = () => {
      const width = canvas.clientWidth * Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(width);
      canvas.height = Math.round((width / COLS) * ROWS);
      cell = canvas.width / COLS;
      draw(-99);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    if (calm) return () => observer.disconnect();

    const pointer = { x: -99, y: -99 };
    let clock = 0;
    let last = 0;
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;
      clock += dt;
      const damp = Math.exp(-9 * dt);
      for (const b of blocks) {
        if (clock < b.wait) continue;
        b.vx += (b.hx - b.x) * 95 * dt;
        b.vy += (b.hy - b.y) * 95 * dt;
        const dx = b.x - pointer.x;
        const dy = b.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < 9) { const push = ((9 - d) * 60 * dt) / (d + 0.2); b.vx += dx * push; b.vy += dy * push; }
        b.vx *= damp; b.vy *= damp;
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      // a soft highlight crosses the finished portrait every few seconds
      draw(clock > 2.5 ? ((clock - 2.5) % 6) * 90 - 10 : -99);
      frame = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick); }
    }, { threshold: 0.25 });
    io.observe(canvas);

    const place = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * COLS;
      pointer.y = ((e.clientY - r.top) / r.height) * ROWS;
    };
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") place(e); };
    const leave = () => { pointer.x = -99; pointer.y = -99; };
    const burst = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * COLS;
      const y = ((e.clientY - r.top) / r.height) * ROWS;
      blocks.forEach((b) => {
        const dx = b.x - x;
        const dy = b.y - y;
        const force = 2600 / (Math.hypot(dx, dy) + 14);
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5);
        b.vx += Math.cos(angle) * force * (0.5 + Math.random());
        b.vy += Math.sin(angle) * force * (0.5 + Math.random());
      });
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("click", burst);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", burst);
    };
  }, []);

  return <canvas ref={ref} className="block-portrait" style={{ aspectRatio: `${COLS} / ${ROWS}` }} role="img" aria-label="Portrait of Abhinav, built from small square blocks" />;
}
