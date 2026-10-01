import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

const mulberry = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Kind = 0 | 1 | 2; // 0 static, 1 floating code glyph, 2 typing hands

const LIME = new THREE.Color(0xd9ff67);
const BLUE = new THREE.Color(0x9cc0ff);
const WHITE = new THREE.Color(0xe6eef7);
const ORANGE = new THREE.Color(0xff966f);
const DIM = new THREE.Color(0x7fa0c4);

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uAssemble;
  uniform float uPixel;
  attribute vec3 aColor;
  attribute vec4 aSeed;
  attribute float aKind;
  varying vec3 vColor;
  varying float vAlpha;
  float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
  void main() {
    vec3 p = position;
    // breathing + typing
    p.y += sin(uTime * 1.4 + p.x * 0.8) * 0.006;
    if (aKind > 1.5) p.y += sin(uTime * 16.0 + aSeed.x * 40.0) * 0.012;
    float alpha = 1.0;
    if (aKind > 0.5 && aKind < 1.5) {
      float life = fract(aSeed.y + uTime * (0.07 + aSeed.z * 0.06));
      p.y += life * 1.5;
      p.x += sin(life * 6.0 + aSeed.x * 20.0) * 0.08;
      alpha = smoothstep(0.0, 0.15, life) * (1.0 - smoothstep(0.55, 1.0, life));
    }
    // assemble from scatter
    vec3 scatter = (aSeed.xyz - 0.5) * 9.0;
    float m = ease(uAssemble * 1.7 - aSeed.w * 0.7);
    vec3 swirl = vec3(sin(aSeed.x * 6.28 + uTime), cos(aSeed.y * 6.28 + uTime), sin(aSeed.z * 6.28)) * 1.4;
    vec3 pos = mix(scatter, p, m) + swirl * sin(m * 3.14159) * 0.6;
    vColor = aColor;
    vAlpha = alpha * (0.35 + 0.65 * m);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPixel * (1.0 + aSeed.w * 1.1) * (7.0 / -mv.z);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * 0.62, a * a * vAlpha * 0.8);
  }
`;

export function createCoderScene(mount: HTMLElement, animated: boolean) {
  const rand = mulberry(11);
  const mobile = mount.clientWidth < 420;
  const budget = mobile ? 0.6 : 1;

  const positions: number[] = [];
  const colors: number[] = [];
  const kinds: number[] = [];

  const addGeometry = (geo: THREE.BufferGeometry, count: number, color: THREE.Color, kind: Kind = 0, tint = 0.12) => {
    const mesh = new THREE.Mesh(geo);
    const sampler = new MeshSurfaceSampler(mesh).build();
    const v = new THREE.Vector3();
    const n = Math.max(8, Math.round(count * budget));
    for (let i = 0; i < n; i += 1) {
      sampler.sample(v);
      positions.push(v.x, v.y, v.z);
      const k = 1 - tint + rand() * tint * 2;
      colors.push(color.r * k, color.g * k, color.b * k);
      kinds.push(kind);
    }
    geo.dispose();
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, count: number, color: THREE.Color, kind: Kind = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    addGeometry(g, count, color, kind);
  };
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number, count: number, color: THREE.Color, kind: Kind = 0) => {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r, r, len, 12, 1, false);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.applyQuaternion(q);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    g.translate(mid.x, mid.y, mid.z);
    addGeometry(g, count, color, kind);
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // ---------- room ----------
  // floor disc
  const floor = new THREE.CircleGeometry(3.1, 48);
  floor.rotateX(-Math.PI / 2);
  floor.translate(0, -1.5, 0.3);
  addGeometry(floor, 900, DIM, 0, 0.3);

  // desk
  box(3.7, 0.1, 1.5, 0, -0.05, -0.1, 1100, BLUE);
  [[-1.7, -0.7], [1.7, -0.7], [-1.7, 0.5], [1.7, 0.5]].forEach(([x, z]) => box(0.08, 1.4, 0.08, x, -0.8, z, 110, DIM));

  // monitor
  box(1.9, 1.15, 0.05, 0, 1.0, -0.5, 330, BLUE); // panel
  box(0.12, 0.55, 0.1, 0, 0.27, -0.5, 60, BLUE); // neck
  box(0.7, 0.03, 0.4, 0, 0.02, -0.5, 70, BLUE); // foot

  // code on screen: rows of lime segments (reads as syntax-highlighted lines)
  const rows = 11;
  for (let r = 0; r < rows; r += 1) {
    const y = 1.46 - r * 0.092;
    let x = -0.8 + (r % 4 === 1 || r % 4 === 2 ? 0.16 : 0) + (r % 5 === 3 ? 0.32 : 0);
    const end = 0.82;
    while (x < end - 0.1) {
      const len = 0.1 + rand() * 0.34;
      const color = rand() > 0.72 ? ORANGE : rand() > 0.5 ? LIME : WHITE;
      const pts = Math.round(len * 95 * budget);
      for (let i = 0; i < pts; i += 1) {
        positions.push(x + rand() * len, y + (rand() - 0.5) * 0.026, -0.468 + (rand() - 0.5) * 0.01);
        colors.push(color.r, color.g, color.b);
        kinds.push(0);
      }
      x += len + 0.07 + rand() * 0.07;
      if (rand() > 0.88) break;
    }
  }
  // blinking cursor block
  box(0.05, 0.075, 0.01, 0.25, 0.54, -0.468, 24, LIME);

  // keyboard, mouse, mug
  box(1.15, 0.04, 0.4, -0.05, 0.03, 0.28, 150, WHITE);
  box(0.14, 0.04, 0.2, 0.9, 0.03, 0.3, 24, WHITE);
  const mug = new THREE.CylinderGeometry(0.13, 0.13, 0.26, 18, 1, false);
  mug.translate(-1.25, 0.13, 0.1);
  addGeometry(mug, 120, ORANGE);
  const handle = new THREE.TorusGeometry(0.08, 0.02, 6, 12, Math.PI);
  handle.rotateZ(-Math.PI / 2);
  handle.translate(-1.1, 0.13, 0.1);
  addGeometry(handle, 22, ORANGE);

  // ---------- coder (seen from behind, facing the monitor) ----------
  const cz = 1.35;
  // chair
  box(0.95, 0.09, 0.95, 0, -0.62, cz, 140, DIM);
  const stem = new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8, 1, true);
  stem.translate(0, -1.07, cz);
  addGeometry(stem, 40, DIM);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    limb(V(0, -1.48, cz), V(Math.cos(a) * 0.55, -1.48, cz + Math.sin(a) * 0.55), 0.03, 22, DIM);
  }
  // torso (slight forward lean), shoulders, neck, head
  const torso = new THREE.CylinderGeometry(0.38, 0.33, 1.0, 20, 1, true);
  torso.rotateX(-0.16);
  torso.translate(0, -0.08, cz);
  addGeometry(torso, 460, WHITE);
  box(0.95, 0.16, 0.34, 0, 0.4, cz - 0.08, 120, WHITE);
  limb(V(0, 0.5, cz - 0.1), V(0, 0.66, cz - 0.16), 0.09, 24, WHITE);
  const head = new THREE.SphereGeometry(0.25, 22, 18);
  head.translate(0, 0.9, cz - 0.2);
  addGeometry(head, 360, WHITE);
  // headphones
  const band = new THREE.TorusGeometry(0.29, 0.03, 8, 28, Math.PI);
  band.translate(0, 0.9, cz - 0.2);
  addGeometry(band, 120, LIME);
  [-1, 1].forEach((s) => {
    const cup = new THREE.CylinderGeometry(0.1, 0.1, 0.07, 14);
    cup.rotateZ(Math.PI / 2);
    cup.translate(s * 0.29, 0.9, cz - 0.2);
    addGeometry(cup, 60, LIME);
  });
  // arms to the keyboard
  [-1, 1].forEach((s) => {
    const shoulder = V(s * 0.46, 0.38, cz - 0.1);
    const elbow = V(s * 0.55, -0.12, cz - 0.28);
    const hand = V(s * 0.32, 0.07, 0.5);
    limb(shoulder, elbow, 0.1, 110, WHITE);
    limb(elbow, hand, 0.08, 110, WHITE);
    const fist = new THREE.SphereGeometry(0.09, 10, 8);
    fist.translate(hand.x, hand.y, hand.z);
    addGeometry(fist, 40, WHITE, 2);
  });
  // legs
  [-1, 1].forEach((s) => {
    limb(V(s * 0.2, -0.55, cz), V(s * 0.24, -0.55, cz - 0.6), 0.14, 80, DIM);
    limb(V(s * 0.24, -0.55, cz - 0.6), V(s * 0.25, -1.45, cz - 0.62), 0.1, 80, DIM);
  });

  // floating code glyphs rising from the screen
  const glyphs = Math.round(150 * budget);
  for (let i = 0; i < glyphs; i += 1) {
    positions.push((rand() - 0.5) * 1.7, 1.2 + rand() * 0.3, -0.4 + (rand() - 0.5) * 0.5);
    const c = rand() > 0.5 ? LIME : BLUE;
    colors.push(c.r, c.g, c.b);
    kinds.push(1);
  }

  const count = kinds.length;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("aKind", new THREE.Float32BufferAttribute(kinds, 1));
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = rand();
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);

  const uniforms = { uTime: { value: 0 }, uAssemble: { value: animated ? 0 : 1 }, uPixel: { value: 1 } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geometry, material);

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  mount.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.add(points);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.4, 0.55));
  composer.addPass(new OutputPass());

  const resize = () => {
    const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
    const pr = Math.min(window.devicePixelRatio, 1.5);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uPixel.value = pr * (h / 420) * 2.4;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();

  const target = { x: 0, y: 0 };
  const cur = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    const r = mount.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  const onLeave = () => { target.x = 0; target.y = 0; };
  mount.addEventListener("pointermove", onMove);
  mount.addEventListener("pointerleave", onLeave);

  let frame = 0, running = true, onScreen = true, started = false, assemble = 0;
  const clock = new THREE.Clock();
  const render = () => {
    frame = 0;
    if (!running || !onScreen) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (animated) {
      uniforms.uTime.value += dt;
      if (started) assemble = Math.min(1, assemble + dt / 2.6);
      uniforms.uAssemble.value = assemble;
    }
    const k = Math.min(1, dt * 3);
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    const sway = animated ? Math.sin(uniforms.uTime.value * 0.35) * 0.12 : 0;
    camera.position.set(2.6 + cur.x * 0.8 + sway * 2, 1.7 - cur.y * 0.5, 6.1);
    camera.lookAt(0, -0.05, 0.35);
    composer.render();
    frame = requestAnimationFrame(render);
  };
  const kick = () => { if (!frame && running && onScreen) { clock.getDelta(); frame = requestAnimationFrame(render); } };
  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen) started = true;
    kick();
  }, { threshold: 0.25 });
  io.observe(mount);
  const onVis = () => { running = !document.hidden; kick(); };
  document.addEventListener("visibilitychange", onVis);
  if (!animated) { started = true; }
  kick();

  return () => {
    running = false;
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    mount.removeEventListener("pointermove", onMove);
    mount.removeEventListener("pointerleave", onLeave);
    geometry.dispose();
    material.dispose();
    composer.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
