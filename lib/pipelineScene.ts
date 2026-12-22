import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export type SceneState = {
  /** 0..1 scroll progress through the pinned hero */
  progress: number;
  /** 0..1 simulated connection load */
  load: number;
};

const FOV = 38;
/** Height of the fixed site header, in px. */
const HEADER = 72;
/** Blocks across the name. globals.css draws the same grid on the HTML heading. */
const NAME_COLUMNS = { stacked: 72, single: 150 };
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Morph amount (name → pipeline) for a scroll progress value. */
export const morphAt = (p: number) => smooth(0.12, 0.32, p);

/**
 * Turn the name into a grid of square blocks, like the portrait. Each block keeps how much
 * of its cell the letter covers, which becomes its size. The other particles sit behind
 * the letters, invisible, until the name breaks up into the pipeline.
 */
function sampleName(count: number, stacked: boolean, fontFamily: string) {
  const lines = stacked ? ["ABHINAV", "SINGH"] : ["ABHINAV SINGH"];
  const canvas = document.createElement("canvas");
  canvas.width = stacked ? 1500 : 2600;
  canvas.height = stacked ? 760 : 360;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = stacked ? 300 : 230;
  ctx.font = `800 ${size}px ${fontFamily}`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  size = Math.floor(size * ((canvas.width * 0.9) / widest));
  ctx.font = `800 ${size}px ${fontFamily}`;
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, canvas.height / 2 + (i - (lines.length - 1) / 2) * size * 1.02));

  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const step = (width * 0.9) / (stacked ? NAME_COLUMNS.stacked : NAME_COLUMNS.single);
  const cells: { x: number; y: number; cover: number }[] = [];
  let minX = width, maxX = 0, minY = height, maxY = 0;
  for (let top = 0; top + step <= height; top += step) {
    for (let left = width * 0.05; left + step <= width; left += step) {
      let ink = 0;
      let seen = 0;
      for (let y = Math.floor(top); y < top + step; y += 2) {
        for (let x = Math.floor(left); x < left + step; x += 2) { ink += data[(y * width + x) * 4 + 3]; seen += 255; }
      }
      const cover = ink / seen;
      if (cover < 0.2) continue;
      const x = left + step / 2;
      const y = top + step / 2;
      cells.push({ x, y, cover });
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }

  const worldWidth = stacked ? 6.4 : 11.5;
  const scale = worldWidth / (maxX - minX + step);
  const positions = new Float32Array(count * 3);
  const cover = new Float32Array(count);
  const start = new Float32Array(count);
  // When each block sets off (0..1): left to right, and within a line the bottom row first,
  // so every block lands on one that is already there.
  const lineHeight = (maxY - minY + step) / lines.length;
  const setsOff = (x: number, y: number) => {
    const line = Math.min(lines.length - 1, Math.floor((y - minY) / lineHeight));
    const up = 1 - ((y - minY) / lineHeight - line);
    const across = (x - minX) / (maxX - minX);
    return ((line + across) / lines.length) * 0.56 + up * 0.36 + Math.random() * 0.08;
  };
  for (let i = 0; i < count; i += 1) {
    const block = i < cells.length;
    const cell = cells[block ? i : Math.floor(Math.random() * cells.length)];
    positions[i * 3] = (cell.x - (minX + maxX) / 2) * scale;
    positions[i * 3 + 1] = -(cell.y - (minY + maxY) / 2) * scale;
    cover[i] = block ? cell.cover : 0;
    start[i] = setsOff(cell.x, cell.y);
  }
  return { positions, cover, start, worldHeight: (maxY - minY + step) * scale, worldWidth, cell: step * scale };
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uFlow;
  uniform float uMorph;
  uniform float uLoad;
  uniform float uBoot;
  uniform float uPixel;
  uniform float uCell;
  uniform float uLift;
  uniform vec3 uPointer;
  uniform float uPointerWeight;
  attribute vec4 aSeed;
  attribute float aCover;
  attribute float aStart;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSquare;

  float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }

  void main() {
    // ---------- name state ----------
    // blocks drop under gravity and stack into letters; before its turn a block is unseen
    float age = uBoot - aStart * 0.68;
    float fall = clamp(age / 0.32, 0.0, 1.0);
    vec3 pn = position + vec3((aSeed.x - 0.5) * 0.5, 1.7 + aSeed.y * 1.1, 0.0) * (1.0 - fall * fall);
    float born = smoothstep(0.0, 0.45, fall);
    float struck = step(1.0, fall) * exp(-(age - 0.32) * 16.0) * (1.0 - step(1.0, uBoot));
    pn.y += uLift;
    vec2 away = pn.xy - uPointer.xy;
    float pd = length(away);
    pn.xy += normalize(away + 1e-4) * smoothstep(1.1, 0.0, pd) * 0.55 * uPointerWeight;
    pn.z += smoothstep(1.1, 0.0, pd) * 0.6 * uPointerWeight * (aSeed.w - 0.5);

    // ---------- pipeline state ----------
    float phase = fract(aSeed.w * 91.7 + aSeed.y * 53.3);
    float t = fract(phase + uFlow * (0.8 + 0.4 * aSeed.y));
    vec2 c = (aSeed.xy - 0.5) * 2.0;
    float laneIdx = floor(aSeed.z * 8.0);
    float lane = laneIdx / 7.0;
    float laneY = (lane - 0.5) * 3.6 + sin(uTime * 3.0 + laneIdx * 5.0) * 0.05;
    float laneZ = (aSeed.w - 0.5) * 0.55;
    float h = fract(aSeed.z * 37.7 + aSeed.x * 13.1);
    float hit = step(h, 0.7);

    vec2 yz;
    if (t < 0.22) {
      float r = mix(3.2, 0.9, ease(t / 0.22));
      yz = c * r;
    } else if (t < 0.5) {
      float k = ease((t - 0.22) / 0.1);
      yz = mix(c * 0.9, vec2(laneY, laneZ), k);
    } else if (t < 0.78) {
      float u = ease((t - 0.5) / 0.28);
      vec2 away2 = hit > 0.5 ? vec2(2.35, 0.0) : vec2(-2.45, 0.0);
      yz = mix(vec2(laneY, laneZ), away2, sin(u * 3.14159));
    } else {
      float k = ease((t - 0.78) / 0.22);
      yz = mix(vec2(laneY, laneZ), vec2(0.0), k);
    }
    vec3 pp = vec3((t - 0.5) * 14.0, yz.x, yz.y);

    // ---------- morph ----------
    float m = ease(uMorph * 1.7 - aSeed.w * 0.7);
    vec3 swirl = vec3(sin(aSeed.x * 6.28 + uTime), cos(aSeed.y * 6.28 + uTime), sin(aSeed.z * 6.28)) * 2.4;
    vec3 pos = mix(pn, pp, m) + swirl * sin(m * 3.14159) * 0.9;

    // visibility by load, only once morphed
    float show = step(fract(aSeed.z * 17.3 + aSeed.x * 5.1), mix(0.12, 1.0, uLoad));
    float vis = mix(1.0, show, m);

    // colour
    // white blocks with a slow highlight crossing them, as on the portrait
    float sweep = exp(-pow((position.x * 0.9 - position.y) - (mod(uTime, 7.0) * 5.0 - 12.0), 2.0) * 0.5);
    float tone = 0.72 + 0.2 * aSeed.x + 0.35 * sweep + 0.5 * struck;
    vec3 nameCol = vec3(0.94, 0.97, 1.0) * tone;
    vec3 hitCol = vec3(0.85, 1.0, 0.4);
    vec3 missCol = vec3(1.0, 0.55, 0.38);
    vec3 workCol = vec3(0.56, 0.72, 1.0);
    vec3 pipeCol = t < 0.5 ? workCol : (hit > 0.5 ? hitCol : missCol);
    if (t >= 0.78) pipeCol = hitCol;
    vColor = mix(nameCol, pipeCol, m);
    float block = step(0.01, aCover);
    vAlpha = mix(block * born, 0.75 * vis, m);
    vSquare = 1.0 - smoothstep(0.05, 0.4, m);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float dot = uPixel * 3.1 * (0.6 + aSeed.y * 0.8) * vis * (9.0 / -mv.z);
    float square = uCell / -mv.z * (0.28 + 0.48 * aCover + 0.08 * sweep) * block;
    gl_PointSize = mix(dot, square, vSquare);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSquare;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * mix(1.25, 1.0, vSquare), mix(a * a, 1.0, vSquare) * vAlpha);
  }
`;

export function createPipelineScene(mount: HTMLElement, state: SceneState, fontFamily: string, copy: HTMLElement | null, onNameReady?: () => void) {
  const mobile = mount.clientWidth < 700;
  const navigatorInfo = navigator as Navigator & { deviceMemory?: number };
  const lowPower = mobile || (navigator.hardwareConcurrency ?? 8) <= 4 || (navigatorInfo.deviceMemory ?? 8) <= 4;
  const count = mobile ? 5500 : lowPower ? 9000 : 12000;

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x030407, 1);
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070a, 0.022);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 120);

  const name = sampleName(count, mobile && mount.clientHeight > mount.clientWidth, fontFamily);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(name.positions, 3));
  geometry.setAttribute("aStart", new THREE.BufferAttribute(name.start, 1));
  geometry.setAttribute("aCover", new THREE.BufferAttribute(name.cover, 1));
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = Math.random();
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);

  const uniforms = {
    uTime: { value: 0 },
    uFlow: { value: 0 },
    uMorph: { value: 0 },
    uLoad: { value: state.load },
    uBoot: { value: 0 },
    uPixel: { value: 1 },
    uCell: { value: 1 },
    uLift: { value: 0 },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
    uPointerWeight: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Points(geometry, material));

  // --- stage hardware: gate rings, worker rails, floor grid, ambient dust ---
  const structure = new THREE.Group();
  scene.add(structure);
  const ringMat = (color: number, opacity: number) => new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending });
  const disposables: { dispose(): void }[] = [geometry, material];
  const ringMaterials: THREE.LineBasicMaterial[] = [];

  const ring = (x: number, radius: number, color: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i += 1) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(x, Math.sin(a) * radius, Math.cos(a) * radius));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = ringMat(color, 0.5);
    ringMaterials.push(m);
    disposables.push(g, m);
    structure.add(new THREE.LineLoop(g, m));
  };
  ring(-7 + 14 * 0.22, 1.0, 0x90b9ff); // accept gate
  ring(-7 + 14 * 0.22, 1.18, 0x90b9ff);
  ring(-7 + 14 * 0.5, 2.2, 0xd9ff67); // cache gate
  ring(-7 + 14 * 0.78, 1.0, 0xd9ff67); // reply gate
  ring(-7 + 14 * 0.78, 1.18, 0xd9ff67);

  const railPts: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i += 1) {
    const y = (i / 7 - 0.5) * 3.6;
    railPts.push(new THREE.Vector3(-7 + 14 * 0.26, y, 0), new THREE.Vector3(-7 + 14 * 0.5, y, 0));
  }
  const railGeo = new THREE.BufferGeometry().setFromPoints(railPts);
  const railMat = ringMat(0x90b9ff, 0.28);
  disposables.push(railGeo, railMat);
  structure.add(new THREE.LineSegments(railGeo, railMat));

  const grid = new THREE.GridHelper(60, 60, 0x1c2630, 0x121a22);
  grid.position.y = -3.4;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.55;
  disposables.push(grid.geometry, grid.material as THREE.Material);
  structure.add(grid);

  const dustCount = 700;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    dustPos[i * 3] = (Math.random() - 0.5) * 40;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 24 - 4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ color: 0x5c6c7a, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false });
  disposables.push(dustGeo, dustMat);
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // --- post processing ---
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.8, 0.5, 0.22);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // --- camera rig ---
  let fitZ = 9;
  let wideZ = 15;
  const lookAt = new THREE.Vector3();
  const rig = (p: number) => {
    const push = smooth(0, 0.12, p) * 0.7; // slow push-in while name holds
    const pull = smooth(0.12, 0.32, p);
    const track = smooth(0.32, 0.66, p);
    const back = smooth(0.68, 0.82, p);
    const zName = fitZ - push;
    const wide = new THREE.Vector3(0, 1.4, wideZ);
    // tracking shot: low and close, moving with the data
    const tx = lerp(-6.5, 5, track);
    const trackPos = new THREE.Vector3(tx - 0.8, 0.9 + Math.sin(track * Math.PI) * 0.6, 4.4 + Math.cos(track * Math.PI * 1.2) * 0.5);
    const trackLook = new THREE.Vector3(tx + 1.6, 0, 0);

    const pos = new THREE.Vector3(0, 0, zName).lerp(wide, pull);
    const look = new THREE.Vector3(0, 0, 0);
    // enter tracking
    const inTrack = smooth(0.3, 0.36, p) * (1 - back);
    pos.lerp(trackPos, inTrack);
    look.lerp(trackLook, inTrack);
    // pull back to a wide hero shot for the interactive finale
    const finalPos = new THREE.Vector3(0, 1.1, wideZ * 0.98);
    pos.lerp(finalPos, back);
    look.lerp(new THREE.Vector3(0, 0, 0), back);
    return { pos, look };
  };

  const resize = () => {
    const w = mount.clientWidth || 1;
    const h = mount.clientHeight || 1;
    const aspect = w / h;
    const isMobile = w < 700;
    const pr = Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const tanHalf = Math.tan((FOV * Math.PI) / 360);
    fitZ = Math.max(9, (name.worldWidth * 0.62) / (tanHalf * aspect));
    wideZ = Math.min(60, Math.max(15, 8.4 / (tanHalf * aspect)));
    uniforms.uCell.value = (name.cell * h * pr) / (2 * tanHalf);
    // Keep the name clear of the copy below it. Where the screen is too short for a centred
    // name, it moves up into the middle of the space between the header and the copy.
    const unitsPerPx = (2 * tanHalf * (fitZ - 0.7)) / h;
    const half = name.worldHeight / 2 / unitsPerPx;
    const copyTop = copy?.offsetTop || h;
    const overlaps = h / 2 + half + 28 > copyTop;
    uniforms.uLift.value = overlaps ? (h / 2 - (HEADER + copyTop) / 2) * unitsPerPx : 0;
    uniforms.uPixel.value = pr * (h / 800) * (isMobile ? 1.15 : 1);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(mount);
  if (copy) resizeObserver.observe(copy);
  resize();

  // --- pointer ---
  const ndc = new THREE.Vector2(9, 9);
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hitPoint = new THREE.Vector3();
  const camParallax = new THREE.Vector2();
  const pointerSmooth = { x: 0, y: 0, w: 0 };
  const progSmooth = { v: 0 };
  const onMove = (e: PointerEvent) => {
    const r = mount.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const onLeave = () => ndc.set(9, 9);
  mount.addEventListener("pointermove", onMove);
  mount.addEventListener("pointerleave", onLeave);

  // --- loop ---
  let frame = 0;
  let running = true;
  let onScreen = true;
  const clock = new THREE.Clock();
  const morphSmooth = { v: 0 };
  const loadSmooth = { v: state.load };
  let introElapsed = 0;

  const render = () => {
    frame = 0;
    if (!running || !onScreen) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    introElapsed += dt;
    uniforms.uTime.value += dt;
    uniforms.uFlow.value += dt * (0.045 + 0.1 * loadSmooth.v);

    progSmooth.v += (state.progress - progSmooth.v) * Math.min(1, dt * 4.5);
    const targetMorph = morphAt(progSmooth.v);
    morphSmooth.v += (targetMorph - morphSmooth.v) * Math.min(1, dt * 3.2);
    loadSmooth.v += (state.load - loadSmooth.v) * Math.min(1, dt * 4);
    uniforms.uBoot.value = Math.min(1, introElapsed / 2);
    uniforms.uMorph.value = morphSmooth.v;
    uniforms.uLoad.value = loadSmooth.v;

    // pointer interaction only while the name is visible
    uniforms.uPointerWeight.value = (1 - morphSmooth.v) * pointerSmooth.w;
    raycaster.setFromCamera(ndc, camera);
    const inside = Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1;
    if (inside && raycaster.ray.intersectPlane(plane, hitPoint)) {
      pointerSmooth.x += (hitPoint.x - pointerSmooth.x) * Math.min(1, dt * 14);
      pointerSmooth.y += (hitPoint.y - pointerSmooth.y) * Math.min(1, dt * 14);
    }
    pointerSmooth.w += ((inside ? 1 : 0) - pointerSmooth.w) * Math.min(1, dt * 6);
    uniforms.uPointer.value.set(pointerSmooth.x, pointerSmooth.y, 0);

    const { pos, look } = rig(progSmooth.v);
    const k = Math.min(1, dt * 3);
    camParallax.x += ((inside ? ndc.x * 0.5 : 0) - camParallax.x) * k;
    camParallax.y += ((inside ? ndc.y * 0.3 : 0) - camParallax.y) * k;
    const px = camParallax.x;
    const py = camParallax.y;
    camera.position.set(pos.x + px, pos.y + py, pos.z);
    lookAt.copy(look);
    camera.lookAt(lookAt);

    const structureReveal = smooth(0.55, 0.92, morphSmooth.v);
    structure.visible = structureReveal > 0.01;
    ringMaterials.forEach((mat, index) => {
      const staggered = smooth(0.52 + index * 0.025, 0.78 + index * 0.025, morphSmooth.v);
      mat.opacity = 0.5 * staggered;
    });
    (railMat as THREE.LineBasicMaterial).opacity = 0.28 * smooth(0.42, 0.78, morphSmooth.v);
    grid.material.opacity = 0.55 * smooth(0.35, 0.7, morphSmooth.v);
    dust.rotation.y += dt * 0.01;
    bloom.strength = 0.1 + morphSmooth.v * 0.82;
    bloom.threshold = 0.38 - morphSmooth.v * 0.16;

    composer.render();
    if (onNameReady && introElapsed > 2) { onNameReady(); onNameReady = undefined; }
    frame = requestAnimationFrame(render);
  };
  const kick = () => { if (!frame && running && onScreen) { clock.getDelta(); frame = requestAnimationFrame(render); } };

  const io = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; kick(); }, { threshold: 0 });
  io.observe(mount);
  const onVisibility = () => { running = !document.hidden; kick(); };
  document.addEventListener("visibilitychange", onVisibility);
  kick();

  return () => {
    running = false;
    cancelAnimationFrame(frame);
    io.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    mount.removeEventListener("pointermove", onMove);
    mount.removeEventListener("pointerleave", onLeave);
    disposables.forEach((d) => d.dispose());
    composer.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
