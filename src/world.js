import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FED_FUNDS, SKILLS, SKILL_GROUPS } from './data.js';
import { CAMERA_KEYS } from './keys.js';
export { CAMERA_KEYS };

// ─── "Golden hour sky archipelago" ─────────────────────────
// A bright, sunlit world of floating low-poly islands above a sea of clouds.
// Everything is generated in code (no downloaded models or textures), flat
// shaded so edges stay crisp at any resolution, and rendered with no
// post-processing blur.

const PAL = {
  skyTop: new THREE.Color('#4fa8ff'),
  skyMid: new THREE.Color('#9fd3ff'),
  horizon: new THREE.Color('#ffe2c4'),
  sun: new THREE.Color('#fff3d1'),
  grass: [new THREE.Color('#8fd16a'), new THREE.Color('#a6dc72'), new THREE.Color('#79c25e')],
  grassEdge: new THREE.Color('#5fa84f'),
  rock: [new THREE.Color('#d9b48f'), new THREE.Color('#c79c74'), new THREE.Color('#b7875f'), new THREE.Color('#e8c9a3')],
  snow: new THREE.Color('#ffffff'),
  cloud: new THREE.Color('#ffffff'),
  cloudShade: new THREE.Color('#cfe0ff'),
  coral: new THREE.Color('#ff7a59'),
  teal: new THREE.Color('#1fb5a8'),
  sunflower: new THREE.Color('#ffc93c'),
  blue: new THREE.Color('#3d8bff'),
  ink: new THREE.Color('#1b2a4a'),
};
const GROUP_COLORS = [PAL.blue, PAL.coral, PAL.teal, PAL.sunflower];
const UP = new THREE.Vector3(0, 1, 0);

// ─── Small seeded noise helpers ────────────────────────────
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function hash2(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
const fbm = (x, y) => vnoise(x, y) * 0.6 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.1;

function paint(g, c) {
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
}

// A floating island: grassy dome on top, stratified rock cone underneath.
function makeIsland(radius, depth, seed, { flat = false } = {}) {
  const R = 7, S = 22, K = 6;
  const rand = rng(seed);
  const pos = [], col = [], idx = [];
  const ox = rand() * 100, oy = rand() * 100;
  const edgeR = (a) => radius * (1 + fbm(Math.cos(a) * 1.3 + ox, Math.sin(a) * 1.3 + oy) * 0.18);
  const c = new THREE.Color();
  pos.push(0, flat ? 0.2 : radius * 0.06 + 0.3, 0);
  c.copy(PAL.grass[0]); col.push(c.r, c.g, c.b);
  for (let i = 1; i <= R; i++) {
    for (let j = 0; j < S; j++) {
      const a = (j / S) * Math.PI * 2;
      const r = edgeR(a) * (i / R);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const dome = flat ? 0 : (1 - (i / R) ** 2) * radius * 0.06;
      const y = dome + (i === R ? 0 : fbm(x * 0.25 + ox, z * 0.25 + oy) * 0.35) + 0.2;
      pos.push(x, y, z);
      c.copy(i === R ? PAL.grassEdge : PAL.grass[Math.floor(rand() * 3)]);
      col.push(c.r, c.g, c.b);
    }
  }
  const ring = (i) => 1 + (i - 1) * S;
  for (let j = 0; j < S; j++) {
    const j2 = (j + 1) % S;
    idx.push(0, ring(1) + j2, ring(1) + j);
    for (let i = 1; i < R; i++) {
      const a = ring(i) + j, b = ring(i) + j2, cc = ring(i + 1) + j, d = ring(i + 1) + j2;
      idx.push(a, b, cc, b, d, cc);
    }
  }
  let prev = ring(R);
  for (let k = 1; k <= K; k++) {
    const base = pos.length / 3;
    const f = k / K;
    for (let j = 0; j < S; j++) {
      const a = (j / S) * Math.PI * 2;
      const r = edgeR(a) * Math.pow(1 - f, 0.85) * (0.9 + rand() * 0.2);
      const y = -depth * Math.pow(f, 1.1) + (rand() - 0.5) * 0.6;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      c.copy(PAL.rock[(k + (rand() < 0.3 ? 1 : 0)) % 4]);
      col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < S; j++) {
      const j2 = (j + 1) % S;
      idx.push(prev + j, prev + j2, base + j, prev + j2, base + j2, base + j);
    }
    prev = base;
  }
  const tip = pos.length / 3;
  pos.push(0, -depth * 1.15, 0);
  c.copy(PAL.rock[2]); col.push(c.r, c.g, c.b);
  for (let j = 0; j < S; j++) idx.push(prev + j, prev + (j + 1) % S, tip);

  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

function makeTree(h = 2) {
  const trunk = new THREE.CylinderGeometry(0.12, 0.16, h * 0.35, 5);
  trunk.translate(0, h * 0.17, 0);
  const crown = new THREE.ConeGeometry(h * 0.33, h * 0.8, 6);
  crown.translate(0, h * 0.75, 0);
  const g = mergeGeometries([paint(trunk, new THREE.Color('#9b6b43')), paint(crown, PAL.grass[2])]);
  g.computeVertexNormals();
  return g;
}

export class World {
  constructor(canvas, { tier = 'high', reducedMotion = false } = {}) {
    this.canvas = canvas;
    this.tier = tier;
    this.reduced = reducedMotion;
    this._t0 = performance.now();
    this.progress = 0;
    this.keyT = 0;
    this.labels = [];
    this.anim = [];
    this.treeList = [];

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.setDpr();
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(PAL.horizon, 80, 360);
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1500);

    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 });

    this.buildCurves();
    this.buildSky();
    this.buildLights();
    this.buildClouds();
    this.buildHero();
    this.buildSkills();
    this.buildFed();
    this.buildProjects();
    this.buildTimeline();
    this.buildBirds();
    this.plantTrees();

    this.resize();
    this.applyKey(0);
  }

  // Sharpness first: render near the screen's real resolution (capped so phones
  // with 3x screens stay smooth). The watchdog only trims this a little.
  setDpr(scale = 1) {
    const cap = this.tier === 'high' ? 2 : this.tier === 'mid' ? 1.75 : 1.5;
    const device = window.devicePixelRatio || 1;
    this.dpr = Math.max(Math.min(device, 1.25), Math.min(device, cap) * scale);
    this.renderer.setPixelRatio(this.dpr);
  }

  // Called by the frame-time monitor when the device struggles:
  // thin out clouds and trees first, then trim resolution slightly.
  degrade() {
    if (!this._thinned) {
      this._thinned = true;
      this.clouds.count = Math.floor(this.clouds.count * 0.6);
      this.trees.count = Math.floor(this.trees.count * 0.6);
      return true;
    }
    const before = this.dpr;
    this._dprScale = (this._dprScale || 1) * 0.85;
    this.setDpr(this._dprScale);
    if (this.dpr < before - 0.01) { this.resize(); return true; }
    return false;
  }

  // ─── Builders ───────────────────────────────────────────
  buildCurves() {
    const v = (a) => new THREE.Vector3(...a);
    this.posCurve = new THREE.CatmullRomCurve3(CAMERA_KEYS.map((k) => v(k.pos)), false, 'centripetal');
    this.tgtCurve = new THREE.CatmullRomCurve3(CAMERA_KEYS.map((k) => v(k.target)), false, 'centripetal');
  }

  buildSky() {
    this.sunDir = new THREE.Vector3(0.55, 0.32, -0.77).normalize();
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(900, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: {
          uTop: { value: PAL.skyTop }, uMid: { value: PAL.skyMid }, uHorizon: { value: PAL.horizon },
          uSun: { value: PAL.sun }, uSunDir: { value: this.sunDir },
        },
        vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uSunDir;
          varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 col = mix(uHorizon, uMid, smoothstep(-0.05, 0.22, h));
            col = mix(col, uTop, smoothstep(0.22, 0.85, h));
            col = mix(col, uHorizon, 1. - smoothstep(-0.25, -0.02, h));
            float s = max(dot(d, uSunDir), 0.);
            col += uSun*(pow(s, 900.)*2.2 + pow(s, 24.)*.35 + pow(s, 4.)*.12);
            gl_FragColor = vec4(col, 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      })
    );
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    this.sky = sky;
    this.scene.add(sky);
  }

  buildLights() {
    this.scene.add(new THREE.HemisphereLight('#cfe8ff', '#f4cfae', 1.35));
    const sun = new THREE.DirectionalLight('#fff0d6', 2.4);
    sun.position.copy(this.sunDir).multiplyScalar(100);
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight('#bcd7ff', 0.5);
    fill.position.set(-60, 20, 60);
    this.scene.add(fill);
  }

  buildClouds() {
    const n = this.tier === 'high' ? 900 : this.tier === 'mid' ? 560 : 320;
    const puff = new THREE.IcosahedronGeometry(1, 1);
    const cols = new Float32Array(puff.attributes.position.count * 3);
    for (let i = 0; i < puff.attributes.position.count; i++) {
      const y = puff.attributes.position.getY(i);
      const c = PAL.cloudShade.clone().lerp(PAL.cloud, THREE.MathUtils.smoothstep(y, -0.8, 0.4));
      cols.set([c.r, c.g, c.b], i * 3);
    }
    puff.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.55 });
    const inst = new THREE.InstancedMesh(puff, mat, n);
    const rand = rng(7);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    let i = 0;
    while (i < n) {
      const high = rand() < 0.12;
      const cx = (rand() - 0.5) * 380;
      const cz = 80 - rand() * 420;
      if (high && Math.abs(cx) < 22) continue; // keep high clouds off the flight path
      const cy = high ? 26 + rand() * 18 : -15 + (rand() - 0.5) * 4;
      const big = high ? 2.2 + rand() * 1.5 : 4 + rand() * 4;
      const puffs = 4 + Math.floor(rand() * 6);
      for (let k = 0; k < puffs && i < n; k++, i++) {
        const sc = big * (0.55 + rand() * 0.6);
        p.set(cx + (rand() - 0.5) * big * 3, cy + rand() * big * 0.5, cz + (rand() - 0.5) * big * 1.6);
        s.set(sc * 1.25, sc * 0.75, sc);
        m.compose(p, q.setFromEuler(e.set(rand(), rand() * 6, rand())), s);
        inst.setMatrixAt(i, m);
      }
    }
    this.clouds = inst;
    this.cloudLayer = new THREE.Group();
    this.cloudLayer.add(inst);
    this.scene.add(this.cloudLayer);
    this.anim.push((t) => { this.cloudLayer.position.x = Math.sin(t * 0.03) * 6; });
  }

  addIsland(x, y, z, radius, depth, seed, { bob = false, flat = false } = {}) {
    const mesh = new THREE.Mesh(makeIsland(radius, depth, seed, { flat }), this.mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    if (bob && !this.reduced) {
      const amp = 0.3 + (seed % 5) * 0.06, ph = seed * 0.7;
      this.anim.push((t) => { mesh.position.y = y + Math.sin(t * 0.5 + ph) * amp; });
    }
    return mesh;
  }

  plantTrees() {
    const list = this.treeList;
    const inst = new THREE.InstancedMesh(makeTree(2), this.mat, Math.max(1, list.length));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    list.forEach(([x, y, z, sc], i) => {
      m.compose(p.set(x, y, z), q.setFromAxisAngle(UP, i * 1.3), s.set(sc, sc, sc));
      inst.setMatrixAt(i, m);
    });
    inst.count = list.length;
    this.trees = inst;
    this.scene.add(inst);
  }

  buildHero() {
    this.addIsland(0, 0, 0, 10, 9, 11);
    const r = rng(3);
    for (let i = 0; i < (this.tier === 'low' ? 14 : 26); i++) {
      const a = r() * Math.PI * 2, d = 4 + r() * 5;
      if (a > 0.3 && a < 1.3) continue; // leave room by the waterfall
      this.treeList.push([Math.cos(a) * d, 0.5, Math.sin(a) * d, 0.7 + r() * 0.7]);
    }
    // Crystal core: faceted and bright, the "signal" the world orbits
    const crystalGeo = new THREE.OctahedronGeometry(2, 0);
    crystalGeo.scale(1, 1.55, 1);
    const crystal = new THREE.Mesh(crystalGeo, new THREE.MeshStandardMaterial({
      color: '#7fdcff', emissive: '#2fa6ff', emissiveIntensity: 0.45, flatShading: true, roughness: 0.2, metalness: 0.15,
    }));
    crystal.position.set(0, 6.4, 0);
    this.scene.add(crystal);
    const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.15 }), 9);
    const sc = [PAL.coral, PAL.sunflower, PAL.teal];
    for (let i = 0; i < 9; i++) shards.setColorAt(i, sc[i % 3]);
    shards.frustumCulled = false;
    this.scene.add(shards);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    this.anim.push((t) => {
      crystal.rotation.y = t * 0.35;
      crystal.position.y = 6.4 + Math.sin(t * 0.9) * 0.35;
      for (let i = 0; i < 9; i++) {
        const a = t * 0.45 + (i / 9) * Math.PI * 2;
        const rad = 4 + (i % 3) * 0.7;
        p.set(Math.cos(a) * rad, 6.4 + Math.sin(a * 2 + i) * 0.8, Math.sin(a) * rad);
        m.compose(p, q.setFromEuler(e.set(t + i, t * 0.7 + i, 0)), s);
        shards.setMatrixAt(i, m);
      }
      shards.instanceMatrix.needsUpdate = true;
    });
    [[-16, 3, -4, 2.2, 41], [15, -2, 4, 1.8, 42], [10, 7, -11, 1.3, 43], [-11, -4, 9, 1.5, 44]].forEach(([x, y, z, rr, sd]) => this.addIsland(x, y, z, rr, rr * 1.4, sd, { bob: true }));

    // Waterfall pouring off the edge into the clouds
    const fallGeo = new THREE.PlaneGeometry(2.2, 22, 1, 1);
    fallGeo.translate(0, -11, 0);
    const fall = new THREE.Mesh(fallGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `uniform float uTime; varying vec2 vUv;
        void main(){
          float s1 = sin(vUv.x*38. + 1.7) * .5 + .5;
          float flow = fract(vUv.y*5. + uTime*1.1 + s1*.6);
          float streak = smoothstep(.2, .9, flow) * (.55 + s1*.45);
          float edge = smoothstep(0., .12, vUv.x) * (1. - smoothstep(.88, 1., vUv.x));
          float a = (.5 + streak*.4) * edge * smoothstep(0., .4, vUv.y);
          vec3 col = mix(vec3(.66,.88,1.), vec3(1.), streak);
          gl_FragColor = vec4(col, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    const fa = 0.8;
    fall.position.set(Math.cos(fa) * 9.6, 0.35, Math.sin(fa) * 9.6);
    fall.rotation.y = -fa + Math.PI / 2;
    this.scene.add(fall);
    this.anim.push((t) => { fall.material.uniforms.uTime.value = t; });
  }

  buildSkills() {
    const center = new THREE.Vector3(0, 9, -46);
    const hubs = SKILL_GROUPS.map((_, i) => {
      const a = (i / SKILL_GROUPS.length) * Math.PI * 2 + Math.PI / 4;
      return new THREE.Vector3(Math.cos(a) * 9, Math.sin(a) * 4.6, Math.sin(a * 2) * 2).add(center);
    });
    const perGroup = SKILL_GROUPS.map(() => 0);
    const counts = SKILL_GROUPS.map((_, i) => SKILLS.filter((s) => s.group === i).length);
    const nodes = SKILLS.map((s) => {
      const k = perGroup[s.group]++;
      const a = (k / counts[s.group]) * Math.PI * 2 + s.group;
      const p = new THREE.Vector3(Math.cos(a) * 3.4, Math.sin(a) * 2.5, Math.sin(a * 1.7) * 2.4).add(hubs[s.group]);
      return { ...s, pos: p };
    });
    const rockGeo = makeIsland(0.9, 1.3, 5, { flat: true });
    const all = [...nodes.map((n) => ({ p: n.pos, s: 1, c: GROUP_COLORS[n.group] })), ...hubs.map((h, i) => ({ p: h, s: 1.9, c: GROUP_COLORS[i] }))];
    const rocks = new THREE.InstancedMesh(rockGeo, this.mat, all.length);
    const gemGeo = new THREE.OctahedronGeometry(0.35, 0);
    gemGeo.scale(1, 1.4, 1);
    const gems = new THREE.InstancedMesh(gemGeo, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.2 }), all.length);
    rocks.frustumCulled = false; gems.frustumCulled = false;
    all.forEach((o, i) => gems.setColorAt(i, o.c));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
    const place = (t) => {
      all.forEach((o, i) => {
        const bob = this.reduced ? 0 : Math.sin(t * 0.7 + i * 1.3) * 0.18;
        m.compose(pv.set(o.p.x, o.p.y + bob, o.p.z), q.setFromAxisAngle(UP, i * 0.9), sv.set(o.s, o.s, o.s));
        rocks.setMatrixAt(i, m);
        m.compose(pv.set(o.p.x, o.p.y + bob + 0.95 * o.s, o.p.z), q.setFromAxisAngle(UP, t * 0.8 + i), sv);
        gems.setMatrixAt(i, m);
      });
      rocks.instanceMatrix.needsUpdate = true;
      gems.instanceMatrix.needsUpdate = true;
    };
    place(0);
    this.anim.push(place);
    this.scene.add(rocks, gems);

    const seg = [], segC = [];
    const push = (a, b, c) => { seg.push(a.x, a.y + 0.9, a.z, b.x, b.y + 0.9, b.z); segC.push(c.r, c.g, c.b, c.r, c.g, c.b); };
    nodes.forEach((n) => push(hubs[n.group], n.pos, GROUP_COLORS[n.group]));
    for (let i = 0; i < hubs.length; i++) push(hubs[i], hubs[(i + 1) % hubs.length], PAL.ink);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute(segC, 3));
    this.scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55 })));

    nodes.forEach((n) => this.labels.push({ text: n.name, pos: n.pos.clone().add(new THREE.Vector3(0, 2, 0)), section: 'skills', kind: 'skill', group: n.group }));
    hubs.forEach((h, i) => this.labels.push({ text: SKILL_GROUPS[i], pos: h.clone().add(new THREE.Vector3(0, 3.3, 0)), section: 'skills', kind: 'hub', group: i }));
  }

  // The Fed funds rate since 1990, as a mountain ridge: every peak is a hiking cycle.
  buildFed() {
    const z0 = -95, x0 = -48, x1 = 48;
    const yScale = 1.75, yBase = 1.2;
    const t0 = 1990, t1 = 2027;
    const toX = (ym) => {
      const [y, mo] = ym.split('-').map(Number);
      return x0 + ((y + (mo - 1) / 12 - t0) / (t1 - t0)) * (x1 - x0);
    };
    const pts = FED_FUNDS.map(([ym, r]) => new THREE.Vector2(toX(ym), r));
    const rateAt = (x) => {
      if (x <= pts[0].x) return pts[0].y;
      for (let i = 0; i < pts.length - 1; i++) {
        if (x <= pts[i + 1].x) {
          const u = (x - pts[i].x) / (pts[i + 1].x - pts[i].x);
          return pts[i].y + (pts[i + 1].y - pts[i].y) * u * u * (3 - 2 * u);
        }
      }
      return pts[pts.length - 1].y;
    };
    this.fedX = [x0, x1];
    const NX = this.tier === 'low' ? 120 : 190, NZ = 16, W = 9, pad = 6;
    const xa = x0 - pad, xb = x1 + pad;
    const taper = (x) => THREE.MathUtils.smoothstep(x, xa, xa + pad) * (1 - THREE.MathUtils.smoothstep(x, xb - pad, xb));
    const heightAt = (x, zz) => {
      const fz = Math.abs(zz) / W;
      const prof = Math.pow(Math.max(0, 1 - fz * fz), 0.75);
      const crest = yBase + rateAt(THREE.MathUtils.clamp(x, x0, x1)) * yScale;
      return (crest + fbm(x * 0.18, zz * 0.3) * 0.7) * prof * taper(x);
    };
    const bellyAt = (x, zz) => {
      const fz = Math.abs(zz) / W;
      return -(6 + fbm(x * 0.2 + 9, zz * 0.4) * 1.5) * Math.pow(Math.max(0, 1 - fz * fz), 0.6) * taper(x);
    };
    const pos = [], col = [];
    const c = new THREE.Color();
    const tri = (a, b, d, top) => {
      pos.push(...a, ...b, ...d);
      const yAvg = (a[1] + b[1] + d[1]) / 3;
      if (top) {
        const steep = Math.abs(a[1] - b[1]) + Math.abs(a[1] - d[1]);
        if (yAvg > yBase + 5.4 * yScale) c.copy(PAL.snow);
        else if (yAvg > yBase + 3.6 * yScale || steep > 2.4) c.copy(PAL.rock[Math.floor(yAvg * 3) % 2 ? 0 : 3]);
        else c.copy(PAL.grass[Math.abs(Math.floor(a[0] * 7 + a[2] * 3)) % 3]);
      } else c.copy(PAL.rock[Math.abs(Math.floor(yAvg * 0.9)) % 3]);
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    };
    const gx = (i) => xa + (i / NX) * (xb - xa);
    const gz = (j) => -W + (j / NZ) * 2 * W;
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NZ; j++) {
        const A = [gx(i), heightAt(gx(i), gz(j)), z0 + gz(j)];
        const B = [gx(i + 1), heightAt(gx(i + 1), gz(j)), z0 + gz(j)];
        const C2 = [gx(i), heightAt(gx(i), gz(j + 1)), z0 + gz(j + 1)];
        const D = [gx(i + 1), heightAt(gx(i + 1), gz(j + 1)), z0 + gz(j + 1)];
        tri(A, C2, B, true); tri(B, C2, D, true);
        const a2 = [A[0], bellyAt(A[0], gz(j)), A[2]], b2 = [B[0], bellyAt(B[0], gz(j)), B[2]];
        const c2 = [C2[0], bellyAt(C2[0], gz(j + 1)), C2[2]], d2 = [D[0], bellyAt(D[0], gz(j + 1)), D[2]];
        tri(a2, b2, c2, false); tri(b2, d2, c2, false);
      }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    rg.computeVertexNormals();
    this.scene.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide })));

    // The trail: the rate path along the crest, drawn as you scroll
    const trailPts = [];
    for (let i = 0; i <= 400; i++) {
      const x = x0 + (i / 400) * (x1 - x0);
      trailPts.push(new THREE.Vector3(x, heightAt(x, 0) + 0.35, z0));
    }
    this.fedRevealU = { value: this.reduced ? 1 : 0 };
    const trailMat = new THREE.ShaderMaterial({
      uniforms: { uReveal: this.fedRevealU, uA: { value: PAL.coral }, uB: { value: new THREE.Color('#ff4d6d') } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `uniform float uReveal; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
        void main(){
          if (vUv.x > uReveal) discard;
          float head = 1. - smoothstep(0., .015, uReveal - vUv.x);
          vec3 col = mix(uA, uB, vUv.x) + vec3(1., .9, .7)*head*.8;
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trailPts), 500, 0.22, 6, false), trailMat));

    const marks = [['1990', '1990-01'], ['2001', '2001-01'], ['2008', '2008-07'], ['2015', '2015-12'], ['2020', '2020-03'], ['2022', '2022-03'], ['2026', '2026-11']];
    const flagCols = [PAL.blue, PAL.coral, PAL.teal, PAL.sunflower];
    const poleMat = new THREE.MeshStandardMaterial({ color: '#f5f5f5' });
    marks.forEach(([label, ym], i) => {
      const x = toX(ym);
      const y = heightAt(x, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), poleMat);
      pole.position.set(x, y + 1.6, z0 + 0.6);
      const flagGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.8, 0), new THREE.Vector3(1.2, -0.4, 0)]);
      flagGeo.computeVertexNormals();
      const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: flagCols[i % 4], side: THREE.DoubleSide, flatShading: true }));
      flag.position.set(x, y + 3.2, z0 + 0.6);
      this.scene.add(pole, flag);
      this.anim.push((t) => { flag.rotation.y = Math.sin(t * 2 + i) * 0.25; });
      this.labels.push({ text: label, pos: new THREE.Vector3(x, y + 4.4, z0), section: 'fed', kind: 'year', revealX: x });
    });
    [0, 2, 4, 6, 8].forEach((r) => this.labels.push({ text: `${r}%`, pos: new THREE.Vector3(x0 - 3, yBase + r * yScale, z0 + 9), section: 'fed', kind: 'axis' }));

    const rr = rng(21);
    for (let i = 0; i < (this.tier === 'low' ? 30 : 70); i++) {
      const x = x0 + rr() * (x1 - x0), zz = (rr() < 0.5 ? -1 : 1) * (4 + rr() * 4);
      const y = heightAt(x, zz);
      if (y < yBase + 3 * yScale) this.treeList.push([x, y - 0.1, z0 + zz, 0.6 + rr() * 0.5]);
    }
  }

  buildProjects() {
    const spots = [[-10, 2, -128, 61], [10, 3, -143, 62], [-10, 2, -158, 63], [10, 3, -173, 64]];
    const islands = spots.map(([x, y, z, sd]) => this.addIsland(x, y, z, 6.5, 7, sd));
    const std = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.55, ...extra });
    const groups = islands.map((isl) => { const g = new THREE.Group(); g.position.y = 0.4; isl.add(g); return g; });

    // 01 sales: rising bar chart
    [1.5, 2.4, 2.1, 3.4, 4.2, 5.4].forEach((h, i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, h, 0.9), std(PAL.teal.clone().lerp(PAL.sunflower, i / 5)));
      b.position.set(-2.6 + i * 1.05, h / 2, 0);
      groups[0].add(b);
    });
    // 02 retention: a big low-poly tree
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 3, 6), std('#9b6b43'));
    trunk.position.y = 1.5;
    groups[1].add(trunk);
    [[0, 4.2, 0, 2.2, PAL.coral], [1.4, 3.5, 0.6, 1.4, PAL.sunflower], [-1.3, 3.6, -0.4, 1.5, '#ff9a7a'], [0.2, 5.4, -0.3, 1.3, PAL.sunflower]].forEach(([x, y, z, r, cc]) => {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), std(cc));
      leaf.position.set(x, y, z);
      groups[1].add(leaf);
    });
    // 03 risk: a donut chart standing on edge
    const donut = new THREE.Group();
    [[0, 0.42, PAL.blue], [0.42, 0.3, PAL.teal], [0.72, 0.28, PAL.sunflower]].forEach(([start, len, cc]) => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.7, 6, 40, len * Math.PI * 2 - 0.08), std(cc));
      arc.rotation.z = start * Math.PI * 2;
      donut.add(arc);
    });
    donut.position.y = 3.6;
    groups[2].add(donut);
    this.anim.push((t) => { donut.rotation.y = t * 0.4; });
    // 04 social app: a paper plane circling a speech bubble
    const bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), std('#ffffff'));
    bubble.scale.set(1.3, 1, 0.8);
    bubble.position.y = 3.6;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1, 4), std('#ffffff'));
    tail.position.set(-0.9, 2.3, 0);
    tail.rotation.z = 2.6;
    groups[3].add(bubble, tail);
    const planeGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 1.2), new THREE.Vector3(-0.9, 0, -0.6), new THREE.Vector3(0, 0.15, -0.3),
      new THREE.Vector3(0, 0, 1.2), new THREE.Vector3(0, 0.15, -0.3), new THREE.Vector3(0.9, 0, -0.6),
      new THREE.Vector3(0, 0, 1.2), new THREE.Vector3(0, 0.15, -0.3), new THREE.Vector3(0, -0.35, -0.5),
    ]);
    planeGeo.computeVertexNormals();
    const plane = new THREE.Mesh(planeGeo, std(PAL.coral, { side: THREE.DoubleSide }));
    groups[3].add(plane);
    this.anim.push((t) => {
      const a = t * 0.8;
      plane.position.set(Math.cos(a) * 3.6, 4 + Math.sin(a * 2) * 0.5, Math.sin(a) * 3.6);
      plane.rotation.set(0, -a, Math.sin(a * 2) * 0.3);
    });
    const rr = rng(31);
    spots.forEach(([x, y, z]) => {
      for (let i = 0; i < 6; i++) {
        const a = rr() * Math.PI * 2, d = 4.2 + rr() * 1.4;
        this.treeList.push([x + Math.cos(a) * d, y + 0.45, z + Math.sin(a) * d, 0.6 + rr() * 0.4]);
      }
    });
  }

  buildTimeline() {
    const z = -212;
    const stops = [[-30, 0, PAL.blue], [-10, 2, PAL.sunflower], [10, 4, PAL.teal], [30, 7, PAL.coral]];
    const isl = stops.map(([x, y], i) => this.addIsland(x, y, z, i === 3 ? 4.6 : 3.8, 4.5, 81 + i));
    const poleMat = new THREE.MeshStandardMaterial({ color: '#f5f5f5' });
    stops.forEach(([x, y, c], i) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4, 5), poleMat);
      pole.position.set(0, 2.4, 0);
      const flagGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1.6, -0.5, 0)]);
      flagGeo.computeVertexNormals();
      const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, flatShading: true }));
      flag.position.set(0, 4.4, 0);
      isl[i].add(pole, flag);
      this.anim.push((t) => { flag.rotation.y = Math.sin(t * 2 + i) * 0.3; });
      this.labels.push({ text: ['2022', '2023', '2026', '2027'][i], pos: new THREE.Vector3(x, y + 6.3, z), section: 'experience', kind: 'year' });
    });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 3.2, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true }));
    tower.position.set(1.6, 1.9, 1);
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffb000', emissiveIntensity: 1, flatShading: true }));
    lamp.position.set(1.6, 3.9, 1);
    isl[3].add(tower, lamp);
    this.anim.push((t) => { lamp.rotation.y = t; lamp.material.emissiveIntensity = 0.8 + Math.sin(t * 3) * 0.3; });

    // plank bridge connecting the stops
    const curve = new THREE.CatmullRomCurve3(stops.map(([x, y]) => new THREE.Vector3(x, y + 0.6, z + 2.5)));
    const n = 70;
    const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.12, 1.6), new THREE.MeshStandardMaterial({ color: '#c8935f', flatShading: true }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), tan = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zAxis = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      curve.getPoint(u, p);
      p.y -= Math.sin(u * Math.PI * 3) ** 2 * 1.4;
      curve.getTangent(u, tan);
      m.compose(p, q.setFromAxisAngle(zAxis, Math.atan2(tan.y, tan.x)), one);
      planks.setMatrixAt(i, m);
    }
    this.scene.add(planks);
  }

  buildBirds() {
    const n = this.tier === 'low' ? 8 : 16;
    const wing = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.25), new THREE.Vector3(0, 0, -0.25), new THREE.Vector3(1, 0, -0.1)]);
    wing.computeVertexNormals();
    const inst = new THREE.InstancedMesh(wing, new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, flatShading: true, emissive: '#ffffff', emissiveIntensity: 0.25 }), n * 2);
    inst.frustumCulled = false;
    this.scene.add(inst);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), c = new THREE.Vector3();
    const flock = Array.from({ length: n }, (_, i) => ({ off: new THREE.Vector3((i % 4) * 1.6 - 2.4, Math.floor(i / 4) * 0.8, Math.floor(i / 4) * 1.4), ph: i * 0.9 }));
    this.anim.push((t) => {
      const a = t * 0.06;
      c.set(Math.cos(a) * 34, 20 + Math.sin(t * 0.3) * 2, -40 + Math.sin(a) * 60);
      const heading = -a + Math.PI;
      flock.forEach((b, i) => {
        p.copy(b.off).applyAxisAngle(UP, heading).add(c);
        const flap = this.reduced ? 0.2 : Math.sin(t * 7 + b.ph) * 0.6;
        m.compose(p, q.setFromEuler(e.set(0, heading, flap)), s); inst.setMatrixAt(i * 2, m);
        m.compose(p, q.setFromEuler(e.set(0, heading + Math.PI, -flap)), s); inst.setMatrixAt(i * 2 + 1, m);
      });
      inst.instanceMatrix.needsUpdate = true;
    });
  }

  // ─── Runtime ────────────────────────────────────────────
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 66 : 48;
    this.camera.updateProjectionMatrix();
    this.width = w; this.height = h;
  }

  setTarget(keyT) { this.keyT = keyT; }

  applyKey(t) {
    const n = CAMERA_KEYS.length - 1;
    const u = THREE.MathUtils.clamp(t / n, 0, 1);
    this.posCurve.getPoint(u, this._p || (this._p = new THREE.Vector3()));
    this.tgtCurve.getPoint(u, this._t || (this._t = new THREE.Vector3()));
  }

  update(dt, { force = false } = {}) {
    const t = this.reduced ? 8 : (performance.now() - this._t0) / 1000;
    // Camera follows scroll only: no cursor-driven movement, so text never shifts while reading.
    if (this.reduced || force) this.progress = this.keyT;
    else this.progress += (this.keyT - this.progress) * (1 - Math.exp(-dt * 3.4));
    this.applyKey(this.progress);
    this.camera.position.copy(this._p);
    this.camera.lookAt(this._t);
    this.frameSubject(this.progress);

    const k = this.progress;
    if (!this.reduced) this.fedRevealU.value = THREE.MathUtils.clamp((k - 2.9) / 2.15, 0, 1);
    this.sky.position.copy(this.camera.position);
    const over = THREE.MathUtils.smoothstep(k, CAMERA_KEYS.length - 2.2, CAMERA_KEYS.length - 1);
    this.scene.fog.far = THREE.MathUtils.lerp(360, 560, over);
    this.scene.fog.near = THREE.MathUtils.lerp(80, 120, over);

    if (!this.reduced || !this._staticDone) {
      for (const f of this.anim) f(t, dt);
      this._staticDone = true;
    }
    this.renderer.render(this.scene, this.camera);
  }

  // Shift the view so the subject sits beside the text card, not under it.
  frameSubject(k) {
    const i = Math.floor(THREE.MathUtils.clamp(k, 0, CAMERA_KEYS.length - 1));
    const j = Math.min(i + 1, CAMERA_KEYS.length - 1);
    const f = THREE.MathUtils.smoothstep(k - i, 0, 1);
    const side = THREE.MathUtils.lerp(CAMERA_KEYS[i].side, CAMERA_KEYS[j].side, f);
    const w = this.width, h = this.height;
    const narrow = w < 820;
    const ox = narrow ? 0 : side * 0.2 * w;
    const oy = narrow ? (side !== 0 || i > 0 ? 0.17 * h : 0) : 0;
    if (Math.abs(ox - (this._ox || 0)) < 0.5 && Math.abs(oy - (this._oy || 0)) < 0.5 && this._ovSet) return;
    this._ox = ox; this._oy = oy; this._ovSet = true;
    this.camera.setViewOffset(w, h, ox, oy, w, h);
  }

  projectLabels(out) {
    const v = this._lv || (this._lv = new THREE.Vector3());
    const camDir = this._cd || (this._cd = new THREE.Vector3());
    const toP = this._tp || (this._tp = new THREE.Vector3());
    this.camera.getWorldDirection(camDir);
    for (let i = 0; i < this.labels.length; i++) {
      const L = this.labels[i];
      toP.copy(L.pos).sub(this.camera.position);
      const dist = toP.length();
      const front = toP.dot(camDir) > 0;
      v.copy(L.pos).project(this.camera);
      out[i] = {
        x: (v.x * 0.5 + 0.5) * this.width,
        y: (-v.y * 0.5 + 0.5) * this.height,
        visible: front && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1,
        dist,
        revealed: L.revealX === undefined || this.fedRevealU.value >= (L.revealX - this.fedX[0]) / (this.fedX[1] - this.fedX[0]) - 0.01,
      };
    }
    return out;
  }
}
