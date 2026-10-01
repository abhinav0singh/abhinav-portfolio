import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export type RailState = {
  /** 0..1 scroll progress through the section */
  progress: number;
  /** 0..1 "time machine" offset, 0 = now, 1 = +30 min */
  time: number;
};
export type RailStats = { closed: number; total: number };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mulberry = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const OPEN = new THREE.Color(0xd9ff67);
const CLOSED = new THREE.Color(0xff5a3c);

export function createRailScene(mount: HTMLElement, state: RailState, onStats: (s: RailStats) => void) {
  const mobile = mount.clientWidth < 700;
  const rand = mulberry(7);

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x030407, 1);
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030407, 0.017);
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 220);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(d: T) => { disposables.push(d); return d; };

  scene.add(new THREE.AmbientLight(0x7d93b5, 0.9));
  const sun = new THREE.DirectionalLight(0xaecbff, 1.2);
  sun.position.set(-20, 30, 10);
  scene.add(sun);

  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(220, 220)), track(new THREE.MeshBasicMaterial({ color: 0x04070b })));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const grid = new THREE.GridHelper(160, 80, 0x16212b, 0x0c131a);
  grid.position.y = 0.01;
  track(grid.geometry); track(grid.material as THREE.Material);
  scene.add(grid);

  // ---- rail network ----
  const P = (x: number, z: number) => new THREE.Vector3(x, 0.06, z);
  const curves = [
    new THREE.CatmullRomCurve3([P(-44, -8), P(-22, -5), P(-6, -1), P(8, 4), P(24, 6), P(46, 10)]),
    new THREE.CatmullRomCurve3([P(-44, 15), P(-22, 12), P(-4, 9), P(10, 0), P(26, -8), P(46, -13)]),
    new THREE.CatmullRomCurve3([P(-34, -32), P(-18, -20), P(-4, -14), P(8, -16), P(22, -26), P(38, -38)]),
  ];
  const roadsX = [-30, -14, 2, 18, 34];
  const roadsZ = [-24, 24];

  // sampled rail points (for building avoidance + crossing detection)
  const SAMPLES = 700;
  const sampled = curves.map((c) => Array.from({ length: SAMPLES + 1 }, (_, i) => c.getPoint(i / SAMPLES)));

  type Crossing = { pos: THREE.Vector3; curve: number; u: number; amt: number; ring: THREE.Mesh; beam: THREE.Mesh; head: THREE.Mesh; mats: THREE.MeshBasicMaterial[] };
  const crossings: Crossing[] = [];
  const addCrossing = (curve: number, u: number, pos: THREE.Vector3) => {
    const mk = (opacity: number) => track(new THREE.MeshBasicMaterial({ color: OPEN.clone(), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    const ringMat = mk(0.65), beamMat = mk(0.22), headMat = mk(0.9);
    const ring = new THREE.Mesh(track(new THREE.RingGeometry(0.75, 0.95, 40)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(pos).setY(0.09);
    const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 6, 1, true)), beamMat);
    beam.position.copy(pos).setY(1.4);
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.17, 12, 12)), headMat);
    head.position.copy(pos).setY(2.85);
    scene.add(ring, beam, head);
    crossings.push({ pos, curve, u, amt: 0, ring, beam, head, mats: [ringMat, beamMat, headMat] });
  };
  sampled.forEach((pts, ci) => {
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i], b = pts[i + 1];
      for (const rx of roadsX) {
        if ((a.x - rx) * (b.x - rx) < 0) {
          const f = (rx - a.x) / (b.x - a.x);
          addCrossing(ci, (i + f) / SAMPLES, new THREE.Vector3(rx, 0.06, a.z + (b.z - a.z) * f));
        }
      }
      for (const rz of roadsZ) {
        if ((a.z - rz) * (b.z - rz) < 0) {
          const f = (rz - a.z) / (b.z - a.z);
          addCrossing(ci, (i + f) / SAMPLES, new THREE.Vector3(a.x + (b.x - a.x) * f, 0.06, rz));
        }
      }
    }
  });

  curves.forEach((c) => {
    const core = new THREE.Mesh(track(new THREE.TubeGeometry(c, 420, 0.045, 6)), track(new THREE.MeshBasicMaterial({ color: 0xd9ff67, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })));
    const halo = new THREE.Mesh(track(new THREE.TubeGeometry(c, 220, 0.15, 6)), track(new THREE.MeshBasicMaterial({ color: 0x90b9ff, transparent: true, opacity: 0.025, blending: THREE.AdditiveBlending, depthWrite: false })));
    scene.add(core, halo);
  });

  // ---- roads ----
  const roadPts: number[] = [];
  roadsX.forEach((x) => roadPts.push(x, 0.03, -70, x, 0.03, 70));
  roadsZ.forEach((z) => roadPts.push(-70, 0.03, z, 70, 0.03, z));
  const roadGeo = track(new THREE.BufferGeometry());
  roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadPts, 3));
  scene.add(new THREE.LineSegments(roadGeo, track(new THREE.LineBasicMaterial({ color: 0x24384a, transparent: true, opacity: 0.9 }))));

  // traffic
  const cars = mobile ? 50 : 110;
  const carData = Array.from({ length: cars }, () => {
    const horizontal = rand() > 0.7;
    const line = horizontal ? roadsZ[Math.floor(rand() * roadsZ.length)] : roadsX[Math.floor(rand() * roadsX.length)];
    return { horizontal, line, s: rand(), v: (0.6 + rand() * 0.8) * (rand() > 0.5 ? 1 : -1), lane: (rand() > 0.5 ? 1 : -1) * 0.22 };
  });
  const carPos = new Float32Array(cars * 3);
  const carGeo = track(new THREE.BufferGeometry());
  carGeo.setAttribute("position", new THREE.BufferAttribute(carPos, 3));
  const carMat = track(new THREE.PointsMaterial({ color: 0xffb08a, size: 0.34, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  const carPoints = new THREE.Points(carGeo, carMat);
  carPoints.frustumCulled = false;
  scene.add(carPoints);

  // ---- buildings ----
  const cell = mobile ? 3 : 2.4;
  const bPos: { x: number; z: number; w: number; d: number; h: number }[] = [];
  for (let gx = -56; gx <= 56; gx += cell) {
    for (let gz = -56; gz <= 56; gz += cell) {
      const x = gx + (rand() - 0.5) * 0.6, z = gz + (rand() - 0.5) * 0.6;
      if (roadsX.some((r) => Math.abs(x - r) < 1.7) || roadsZ.some((r) => Math.abs(z - r) < 1.7)) continue;
      let near = false;
      for (const pts of sampled) {
        for (let i = 0; i < pts.length; i += 14) {
          const dx = pts[i].x - x, dz = pts[i].z - z;
          if (dx * dx + dz * dz < 26) { near = true; break; }
        }
        if (near) break;
      }
      if (near) continue;
      const falloff = Math.max(0.15, 1.15 - Math.hypot(x, z) / 70);
      const h = 0.4 + Math.pow(rand(), 2.4) * 6.5 * falloff;
      bPos.push({ x, z, w: 0.8 + rand() * 1.0, d: 0.8 + rand() * 1.0, h });
    }
  }
  const boxGeo = track(new THREE.BoxGeometry(1, 1, 1));
  boxGeo.translate(0, 0.5, 0);
  const boxes = new THREE.InstancedMesh(boxGeo, track(new THREE.MeshLambertMaterial({ color: 0x0b1118 })), bPos.length);
  const m4 = new THREE.Matrix4();
  const edge: number[] = [];
  bPos.forEach((b, i) => {
    m4.compose(new THREE.Vector3(b.x, 0, b.z), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, b.d));
    boxes.setMatrixAt(i, m4);
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    const c: [number, number, number][] = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, b.h, z0], [x1, b.h, z0], [x1, b.h, z1], [x0, b.h, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([p, q]) => edge.push(...c[p], ...c[q]));
  });
  scene.add(boxes);
  const edgeGeo = track(new THREE.BufferGeometry());
  edgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edge, 3));
  scene.add(new THREE.LineSegments(edgeGeo, track(new THREE.LineBasicMaterial({ color: 0x35506b, transparent: true, opacity: 0.55 }))));

  // ---- trains ----
  const trainDefs = [
    { c: 0, o: 0.12, v: 1.0 }, { c: 0, o: 0.58, v: 1.0 },
    { c: 1, o: 0.3, v: 0.9 }, { c: 1, o: 0.8, v: 0.9 },
    { c: 2, o: 0.2, v: 1.1 }, { c: 2, o: 0.66, v: 1.1 },
  ];
  const CARS = 4;
  const carBox = track(new THREE.BoxGeometry(0.34, 0.3, 1.0));
  const bodyMat = track(new THREE.MeshBasicMaterial({ color: 0xdfe8f5 }));
  const headGeo = track(new THREE.SphereGeometry(0.13, 12, 12));
  const headMat = track(new THREE.MeshBasicMaterial({ color: 0xd9ff67, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  const trains = trainDefs.map((d) => {
    const group = new THREE.Group();
    const meshes = Array.from({ length: CARS }, () => { const m = new THREE.Mesh(carBox, bodyMat); group.add(m); return m; });
    const head = new THREE.Mesh(headGeo, headMat);
    group.add(head);
    scene.add(group);
    return { ...d, meshes, head, u: d.o };
  });
  const CAR_GAP = 0.0075;

  // ---- camera rig ----
  const fly = curves[0];
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const tmpA = new THREE.Vector3();
  const tmpTan2 = new THREE.Vector3();
  const side = new THREE.Vector3();
  let overviewScale = 1;
  const rig = (p: number) => {
    const flyP = smooth(0, 0.8, p);
    const u0 = 0.03 + flyP * 0.82;
    camPos.copy(fly.getPoint(u0));
    fly.getTangent(u0, tmpTan2);
    side.set(-tmpTan2.z, 0, tmpTan2.x).normalize();
    const off = 5 + Math.sin(flyP * Math.PI * 2) * 1.0;
    camPos.addScaledVector(side, off);
    camPos.y = 6.8 + Math.sin(flyP * Math.PI * 3) * 1.0;
    camLook.copy(fly.getPoint(Math.min(1, u0 + 0.05)));
    camLook.addScaledVector(side, -1.2);
    camLook.y = 0.4;
    const over = smooth(0.8, 1, p);
    tmpA.set(0, 36 * overviewScale, 25 * overviewScale);
    camPos.lerp(tmpA, over);
    camLook.lerp(tmpA.set(0, 0, -2), over);
  };

  // ---- post ----
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.5, 0.32);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const resize = () => {
    const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
    const pr = Math.min(window.devicePixelRatio, w < 700 ? 1.25 : 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    overviewScale = camera.aspect < 1 ? 1.7 : 1;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(mount);
  resize();

  // ---- loop ----
  let frame = 0, running = true, onScreen = true, elapsed = 0, lastClosed = -1;
  const clock = new THREE.Clock();
  const prog = { v: 0 };
  const timeSmooth = { v: state.time };
  const tmpTan = new THREE.Vector3();
  const col = new THREE.Color();

  const render = () => {
    frame = 0;
    if (!running || !onScreen) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    prog.v += (state.progress - prog.v) * Math.min(1, dt * 9);
    timeSmooth.v += (state.time - timeSmooth.v) * Math.min(1, dt * 5);

    // trains: ambient motion + time-machine offset
    trains.forEach((t) => {
      t.u = (((t.o + elapsed * 0.011 * t.v + timeSmooth.v * 0.5) % 1) + 1) % 1;
      const c = curves[t.c];
      for (let i = 0; i < CARS; i += 1) {
        const u = (((t.u - i * CAR_GAP) % 1) + 1) % 1;
        const m = t.meshes[i];
        m.position.copy(c.getPoint(u)).setY(0.28);
        c.getTangent(u, tmpTan);
        m.lookAt(tmpA.copy(m.position).add(tmpTan));
      }
      t.head.position.copy(c.getPoint(t.u)).setY(0.32);
    });

    // crossings open/close as trains approach
    let closed = 0;
    crossings.forEach((x) => {
      let isClosed = false;
      for (const t of trains) {
        if (t.c !== x.curve) continue;
        const d = (((x.u - t.u) % 1) + 1) % 1;
        if (d < 0.06 || d > 0.955) { isClosed = true; break; }
      }
      if (isClosed) closed += 1;
      x.amt += ((isClosed ? 1 : 0) - x.amt) * Math.min(1, dt * 7);
      col.copy(OPEN).lerp(CLOSED, x.amt);
      x.mats.forEach((m) => m.color.copy(col));
      const pulse = isClosed ? 1 + Math.sin(elapsed * 9) * 0.12 : 1;
      x.ring.scale.setScalar(pulse * (1 + x.amt * 0.35));
      x.head.scale.setScalar(1 + x.amt * 0.7);
    });
    if (closed !== lastClosed) { lastClosed = closed; onStats({ closed, total: crossings.length }); }

    // traffic
    carData.forEach((c, i) => {
      c.s = (((c.s + c.v * dt * 0.02) % 1) + 1) % 1;
      const along = (c.s - 0.5) * 140;
      carPos[i * 3] = c.horizontal ? along : c.line + c.lane;
      carPos[i * 3 + 1] = 0.12;
      carPos[i * 3 + 2] = c.horizontal ? c.line + c.lane : along;
    });
    carGeo.attributes.position.needsUpdate = true;

    rig(prog.v);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    camera.rotation.z += Math.sin(prog.v * 9) * 0.025 * (1 - smooth(0.8, 1, prog.v));
    bloom.strength = 0.5 + (1 - smooth(0.8, 1, prog.v)) * 0.05;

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
    io.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    boxes.dispose();
    disposables.forEach((d) => d.dispose());
    composer.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
