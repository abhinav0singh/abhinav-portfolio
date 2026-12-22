import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { WALLS, incomeAt, nextThousandCosts, positionOf, wallAt } from "./tax";

export type TaxState = {
  /** 0..1 scroll progress */
  progress: number;
  /** 0..1 position along the squeezed income axis (see incomeAt) */
  income: number;
  /** is the AI layer (Bedrock) available? */
  ai: boolean;
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const LIME = 0xd9ff67, BLUE = 0x90b9ff, ORANGE = 0xff966f, RED = 0xff5a3c, WHITE = 0xe6eef7;

const CH = { x0: -14.4, w: 11.4, h: 5 };
/** x is a position along the squeezed income axis; y is the share of the next ₹1,000 that goes to tax. */
const cx = (position: number) => CH.x0 + position * CH.w;
const cy = (share: number) => share * CH.h * 0.92;
const shareAt = (position: number) => nextThousandCosts(incomeAt(position)) / 1000;

function makeLabel(text: string, color: string, height = 0.55) {
  const canvas = document.createElement("canvas");
  canvas.width = 768; canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.font = '600 52px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, 384, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(height * 6, height, 1);
  sprite.renderOrder = 10;
  return { sprite, dispose: () => { tex.dispose(); mat.dispose(); } };
}

export function createTaxScene(mount: HTMLElement, state: TaxState) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x030407, 1);
  mount.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030407, 0.012);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(d: T) => { disposables.push(d); return d; };
  const add = (o: THREE.Object3D) => { scene.add(o); return o; };
  const additive = (color: number, opacity: number) => track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  const lineMat = (color: number, opacity: number) => track(new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));

  // floor
  const grid = new THREE.GridHelper(120, 120, 0x16212b, 0x0c131a);
  grid.position.y = -0.02;
  track(grid.geometry); track(grid.material as THREE.Material);
  add(grid);

  // ================= CHART: how much of the next rupee goes to tax =================
  const BARS = 100;
  const barGeo = track(new THREE.BoxGeometry(1, 1, 1));
  barGeo.translate(0, 0.5, 0);
  const barMat = additive(0xffffff, 0.13);
  const bars = new THREE.InstancedMesh(barGeo, barMat, BARS);
  const m4 = new THREE.Matrix4();
  const barW = CH.w / BARS;
  const barColour = new THREE.Color();
  for (let i = 0; i < BARS; i += 1) {
    const at = (i + 0.5) / BARS;
    const inWall = !!wallAt(incomeAt(at));
    m4.compose(new THREE.Vector3(cx(at), 0, 0), new THREE.Quaternion(), new THREE.Vector3(barW * 0.82, Math.max(0.03, cy(shareAt(at))), inWall ? 1 : 0.5));
    bars.setMatrixAt(i, m4);
    bars.setColorAt(i, barColour.setHex(inWall ? RED : BLUE).multiplyScalar(inWall ? 1 : 0.7));
  }
  add(bars);

  // outline along the tops
  const path = new THREE.CurvePath<THREE.Vector3>();
  const pts: THREE.Vector3[] = [];
  let previous = shareAt(0);
  for (let i = 0; i <= 400; i += 1) {
    const share = shareAt(i / 400);
    if (Math.abs(share - previous) > 1e-3) pts.push(new THREE.Vector3(cx(i / 400), cy(previous), 0));
    if (i === 0 || i === 400 || Math.abs(share - previous) > 1e-3) pts.push(new THREE.Vector3(cx(i / 400) + 1e-3, cy(share), 0));
    previous = share;
  }
  for (let i = 0; i < pts.length - 1; i += 1) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  add(new THREE.Mesh(track(new THREE.TubeGeometry(path, 900, 0.045, 6)), additive(LIME, 0.9)));
  add(new THREE.Mesh(track(new THREE.TubeGeometry(path, 500, 0.13, 6)), additive(LIME, 0.06)));

  // axes
  const axisPts = [new THREE.Vector3(CH.x0, 0, 0), new THREE.Vector3(CH.x0 + CH.w + 0.4, 0, 0), new THREE.Vector3(CH.x0, 0, 0), new THREE.Vector3(CH.x0, CH.h + 0.6, 0)];
  add(new THREE.LineSegments(track(new THREE.BufferGeometry().setFromPoints(axisPts)), lineMat(0x7d93b5, 0.7)));

  // the line every wall crosses: all of the next rupee
  const fullPts = [new THREE.Vector3(CH.x0, cy(1), 0), new THREE.Vector3(CH.x0 + CH.w + 0.4, cy(1), 0)];
  add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(fullPts)), lineMat(RED, 0.45)));

  // marker (the taxpayer)
  const markerMat = additive(WHITE, 1);
  const marker = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 16, 16)), markerMat);
  add(marker);
  const dropGeo = track(new THREE.BufferGeometry());
  dropGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 0], 3));
  const dropMat = lineMat(WHITE, 0.8);
  const drop = new THREE.Line(dropGeo, dropMat);
  add(drop);

  // labels
  const labels: { dispose(): void }[] = [];
  const sprites: { sprite: THREE.Sprite; height: number }[] = [];
  const label = (text: string, color: string, x: number, y: number, z: number, h = 0.5) => {
    const l = makeLabel(text, color, h);
    l.sprite.position.set(x, y, z);
    add(l.sprite);
    labels.push(l);
    sprites.push({ sprite: l.sprite, height: h });
    return l.sprite;
  };
  label("TAXABLE INCOME →", "#9fb2c4", cx(0.5), -0.95, 0.8, 0.42);
  label("INCOME AXIS NOT TO SCALE", "#c3ced8", cx(0.5), -1.95, 0.8, 0.36);
  label("FY 2026–27 · new regime", "#8494a2", cx(0.5), -1.45, 0.8, 0.32);
  label("TAX ON YOUR NEXT ₹100", "#9fb2c4", CH.x0 + 1.5, CH.h + 1.3, 0, 0.42);
  label("₹100", "#ff7a5c", CH.x0 - 0.6, cy(1), 0, 0.36);
  label("₹0", "#6f8398", CH.x0 - 0.4, 0.1, 0, 0.36);
  WALLS.forEach((w) => label(w.name, "#ff7a5c", cx((positionOf(w.start) + positionOf(w.end)) / 2), cy(1.04) + 0.45, 0, 0.5));

  // ================= ARCHITECTURE =================
  const AX = 4;
  type NodeDef = { pos: THREE.Vector3; color: number; text: string; core: THREE.MeshBasicMaterial; edges: THREE.LineBasicMaterial; lab: THREE.Sprite };
  const node = (pos: THREE.Vector3, color: number, text: string, size = 1): NodeDef => {
    const edgeGeo = track(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * size, 1.3 * size, 1.3 * size)));
    const edges = lineMat(color, 0.85);
    const e = new THREE.LineSegments(edgeGeo, edges);
    e.position.copy(pos);
    add(e);
    const core = additive(color, 0.5);
    const c = new THREE.Mesh(track(new THREE.BoxGeometry(1 * size, 0.55 * size, 0.55 * size)), core);
    c.position.copy(pos);
    add(c);
    const lab = label(text, "#" + color.toString(16).padStart(6, "0"), pos.x, pos.y + 1.25 * size, pos.z, 0.42);
    return { pos, color, text, core, edges, lab };
  };
  // The deployed shape: one API, three Lambdas. Only parseIncome and explain can reach Bedrock.
  const ui = node(new THREE.Vector3(AX, 2.6, 0), WHITE, "AMPLIFY · UI");
  const api = node(new THREE.Vector3(AX + 3.7, 2.6, 0), WHITE, "API GATEWAY", 0.85);
  const calc = node(new THREE.Vector3(AX + 7.6, 0.2, 0), LIME, "calculate · no AI", 1.05);
  const explain = node(new THREE.Vector3(AX + 7.6, 2.8, 0), BLUE, "explain", 0.85);
  const parse = node(new THREE.Vector3(AX + 7.6, 5.2, 0), BLUE, "parseIncome", 0.85);
  const db = node(new THREE.Vector3(AX + 11.8, 1.8, 0), BLUE, "DYNAMODB · reference", 0.85);
  const aiPos = new THREE.Vector3(AX + 11.8, 4.8, 0);
  const ai = node(aiPos, ORANGE, "BEDROCK · Nova Lite");
  const aiOffLabel = label("BEDROCK · offline", "#ff5a3c", aiPos.x, aiPos.y + 1.25, aiPos.z, 0.42);
  aiOffLabel.visible = false;

  type Link = { curve: THREE.Curve<THREE.Vector3>; color: number; packets: number; speed: number; kind: "core" | "ai" | "fallback" };
  const wire = (from: NodeDef, to: NodeDef) => new THREE.LineCurve3(from.pos.clone().add(new THREE.Vector3(1, 0, 0)), to.pos.clone().add(new THREE.Vector3(-1, 0, 0)));
  const links: Link[] = [
    { curve: wire(ui, api), color: WHITE, packets: 4, speed: 0.3, kind: "core" },
    { curve: wire(api, calc), color: LIME, packets: 4, speed: 0.3, kind: "core" },
    { curve: wire(api, explain), color: BLUE, packets: 3, speed: 0.26, kind: "core" },
    { curve: wire(api, parse), color: BLUE, packets: 3, speed: 0.26, kind: "core" },
    { curve: wire(explain, db), color: BLUE, packets: 3, speed: 0.26, kind: "core" },
    { curve: wire(explain, ai), color: ORANGE, packets: 4, speed: 0.3, kind: "ai" },
    { curve: wire(parse, ai), color: ORANGE, packets: 4, speed: 0.3, kind: "ai" },
    { curve: new THREE.QuadraticBezierCurve3(calc.pos.clone().add(new THREE.Vector3(-0.6, -0.6, 0.2)), new THREE.Vector3(AX + 1.6, -0.2, 0.6), ui.pos.clone().add(new THREE.Vector3(0, -0.7, 0.2))), color: LIME, packets: 5, speed: 0.26, kind: "fallback" },
  ];
  links.forEach((l) => {
    const g = track(new THREE.BufferGeometry().setFromPoints(l.curve.getPoints(40)));
    add(new THREE.Line(g, lineMat(l.color, l.kind === "ai" ? 0.35 : 0.3)));
  });

  const totalPackets = links.reduce((n, l) => n + l.packets, 0);
  const pPos = new Float32Array(totalPackets * 3);
  const pCol = new Float32Array(totalPackets * 3);
  { let i = 0; links.forEach((l) => { const c = new THREE.Color(l.color); for (let k = 0; k < l.packets; k += 1) { pCol.set([c.r, c.g, c.b], i * 3); i += 1; } }); }
  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pMat = track(new THREE.PointsMaterial({ size: 0.32, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const packets = new THREE.Points(pGeo, pMat);
  packets.frustumCulled = false;
  add(packets);

  // ambient dust
  const dustN = 600;
  const dust = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i += 1) { dust[i * 3] = (Math.random() - 0.5) * 60 - 2; dust[i * 3 + 1] = Math.random() * 12; dust[i * 3 + 2] = (Math.random() - 0.5) * 30 - 4; }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  add(new THREE.Points(dustGeo, track(new THREE.PointsMaterial({ color: 0x5c6c7a, size: 0.04, transparent: true, opacity: 0.5, depthWrite: false }))));

  // ================= camera rig =================
  let aspect = 1.6;
  /** `tall` moves the aim (x, y) on portrait screens, where the caption sits below the scene instead of beside it. */
  type KF = { p: number; pos: [number, number, number]; look: [number, number, number]; tall: [number, number] };
  const KF: KF[] = [
    { p: 0, pos: [-12.6, 3.4, 17], look: [-12.6, 2.2, 0], tall: [-9, 1] },
    { p: 0.28, pos: [-12.8, 3.4, 15], look: [-12, 2.3, 0], tall: [-9, 1] },
    { p: 0.42, pos: [AX + 4, 3.4, 17], look: [AX + 4, 0.9, 0], tall: [AX + 5.9, -0.5] },
    { p: 0.56, pos: [AX + 4, 3.4, 16.5], look: [AX + 4, 0.9, 0], tall: [AX + 5.9, -0.5] },
    { p: 0.68, pos: [AX + 6, 4.6, 14.5], look: [AX + 6, 1.4, 0], tall: [AX + 7.6, 0] },
    { p: 0.8, pos: [AX + 6, 4.6, 14.5], look: [AX + 6, 1.4, 0], tall: [AX + 7.6, 0] },
    { p: 0.92, pos: [1.5, 5.2, 26], look: [1.5, 0.6, 0], tall: [AX + 5.9, -4.8] },
  ];
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const rig = (p: number) => {
    let i = 0;
    while (i < KF.length - 2 && p > KF[i + 1].p) i += 1;
    const k0 = KF[i], k1 = KF[Math.min(i + 1, KF.length - 1)];
    const t = smooth(k0.p, k1.p, p);
    const zs = Math.min(2.7, Math.max(1, 1.45 / aspect));
    camPos.set(...k0.pos).lerp(a.set(...k1.pos), t);
    camLook.set(...k0.look).lerp(b.set(...k1.look), t);
    if (aspect < 1) {
      const x = k0.tall[0] + (k1.tall[0] - k0.tall[0]) * t;
      const y = k0.tall[1] + (k1.tall[1] - k0.tall[1]) * t;
      camPos.set(x, y + 1.6, Math.min(camPos.z, 15));
      camLook.set(x, y, 0);
    }
    camPos.z = camLook.z + (camPos.z - camLook.z) * zs;
  };

  // ================= post =================
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.5, 0.3);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const resize = () => {
    const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
    const pr = Math.min(window.devicePixelRatio, w < 700 ? 1.25 : 1.75);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    aspect = w / h;
    camera.aspect = aspect; camera.updateProjectionMatrix();
    sprites.forEach(({ sprite, height }) => { const k = aspect < 1 ? 1.7 : 1; sprite.scale.set(height * 6 * k, height * k, 1); });
  };
  const ro = new ResizeObserver(resize); ro.observe(mount); resize();

  // ================= loop =================
  let frame = 0, running = true, onScreen = true, elapsed = 0;
  const clock = new THREE.Clock();
  const prog = { v: 0 }, inc = { v: state.income }, aiAmt = { v: state.ai ? 1 : 0 };
  const height = { v: 0 };
  const tmp = new THREE.Vector3();
  const colA = new THREE.Color(), colB = new THREE.Color();

  const render = () => {
    frame = 0;
    if (!running || !onScreen) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    const k = Math.min(1, dt * 8);
    prog.v += (state.progress - prog.v) * Math.min(1, dt * 9);
    inc.v += (state.income - inc.v) * k;
    aiAmt.v += ((state.ai ? 1 : 0) - aiAmt.v) * Math.min(1, dt * 6);

    // marker rides the curve
    height.v += (cy(shareAt(inc.v)) - height.v) * Math.min(1, dt * 14);
    const mx = cx(inc.v), my = height.v;
    marker.position.set(mx, my, 0);
    const pos = dropGeo.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(0, mx, 0, 0); pos.setXYZ(1, mx, my, 0); pos.needsUpdate = true;
    const inWall = !!wallAt(incomeAt(inc.v));
    const colour = inWall ? RED : LIME;
    markerMat.color.setHex(colour);
    dropMat.color.setHex(colour);
    marker.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.12);
    barMat.opacity = 0.13 + (inWall ? 0.05 + Math.sin(elapsed * 9) * 0.02 : 0);

    // architecture emphasis by stage + AI availability
    const eCalc = smooth(0.3, 0.42, prog.v) * (1 - smooth(0.54, 0.6, prog.v));
    const eAi = smooth(0.56, 0.66, prog.v);
    calc.core.opacity = 0.4 + eCalc * 0.5 + Math.sin(elapsed * 3) * 0.05;
    calc.edges.opacity = 0.7 + eCalc * 0.3;
    colA.setHex(ORANGE); colB.setHex(0x555d66);
    ai.core.color.copy(colB).lerp(colA, aiAmt.v);
    ai.core.opacity = (0.12 + 0.38 * aiAmt.v) + eAi * 0.25 * aiAmt.v;
    ai.edges.color.copy(colB).lerp(colA, aiAmt.v);
    ai.edges.opacity = 0.4 + 0.45 * aiAmt.v;
    aiOffLabel.visible = aiAmt.v < 0.5;
    ai.lab.visible = aiAmt.v >= 0.5;

    // packets
    let n = 0;
    links.forEach((l) => {
      for (let i = 0; i < l.packets; i += 1) {
        const off = (i / l.packets + elapsed * l.speed) % 1;
        const active = l.kind === "ai" ? aiAmt.v > 0.5 : true;
        const dir = l.kind === "ai" ? (i % 2 === 0 ? off : 1 - off) : off;
        if (active) l.curve.getPoint(dir, tmp); else tmp.set(0, -100, 0);
        pPos[n * 3] = tmp.x; pPos[n * 3 + 1] = tmp.y; pPos[n * 3 + 2] = tmp.z;
        n += 1;
      }
    });
    pGeo.attributes.position.needsUpdate = true;

    rig(prog.v);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    camera.position.x += Math.sin(elapsed * 0.3) * 0.25;
    bloom.strength = 0.5;
    composer.render();
    frame = requestAnimationFrame(render);
  };
  const kick = () => { if (!frame && running && onScreen) { clock.getDelta(); frame = requestAnimationFrame(render); } };
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; kick(); }, { threshold: 0 });
  io.observe(mount);
  const onVis = () => { running = !document.hidden; kick(); };
  document.addEventListener("visibilitychange", onVis);
  kick();

  return () => {
    running = false;
    cancelAnimationFrame(frame);
    io.disconnect(); ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    bars.dispose();
    labels.forEach((l) => l.dispose());
    disposables.forEach((d) => d.dispose());
    composer.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
