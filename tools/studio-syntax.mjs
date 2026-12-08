
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const PRODUCTS = window.PRODUCTS;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const won = (n) => n.toLocaleString('ko-KR') + '원';
const imgURL = (p) => window.DB_IMG + p.img;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const state = { filter: 'all', q: '', id: PRODUCTS[0].id, opt: 0, dims: false, points: true, mode: '3d', deskH: null, tab: 'core' };
const cur = () => PRODUCTS.find((p) => p.id === state.id);

/* =====================================================================
   1. 텍스처 (코드로 생성: 메쉬 · 패브릭 · 우드 · 그림자)
   ===================================================================== */
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const meshTex = canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 19, h); g.fillRect(0, 0, w, 13);
  g.fillStyle = '#999'; g.fillRect(19, 0, 7, h); g.fillRect(0, 13, w, 5);
}, false);
const fabricTex = canvasTex(128, 128, (g, w, h) => {
  const id = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = (i / w) | 0;
    const v = 228 + Math.random() * 27 - ((x + y) % 3 === 0 ? 8 : 0) - (x % 2 ? 4 : 0);
    id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255;
  }
  g.putImageData(id, 0, 0);
});
fabricTex.repeat.set(3, 3);
const woodCache = {};
function woodTex(hex) {
  if (woodCache[hex]) return woodCache[hex];
  const base = new THREE.Color(hex);
  const t = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = Math.random() * h, amp = 1 + Math.random() * 4, f = 0.002 + Math.random() * 0.006, ph = Math.random() * 6;
      const k = Math.random() < 0.6 ? -(0.04 + Math.random() * 0.1) : 0.04 + Math.random() * 0.06;
      const c = base.clone().offsetHSL(0, 0, k);
      g.strokeStyle = '#' + c.getHexString(); g.globalAlpha = 0.15 + Math.random() * 0.35; g.lineWidth = 0.6 + Math.random() * 2.2;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) { const yy = y + Math.sin(x * f + ph) * amp; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  return (woodCache[hex] = t);
}
const shadowTex = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, false);

/* =====================================================================
   2. 지오메트리 헬퍼
   ===================================================================== */
const std = (color, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const fab = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, map: fabricTex });
function meshMat(color, dense = false) {
  if (dense) return fab(color);
  const t = meshTex.clone(); t.needsUpdate = true; t.userData.own = true;
  return new THREE.MeshStandardMaterial({ color, alphaMap: t, alphaTest: 0.25, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.9 });
}
function mk(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m; }
function box(w, h, d, mat, r = 0) {
  r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  return mk(r > 5e-4 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), mat);
}
const cyl = (rt, rb, h, mat, seg = 28) => mk(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
function rod(a, b, r, mat, seg = 16) {
  const d = b.clone().sub(a); const m = cyl(r, r, d.length(), mat, seg);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}
function tube(pts, r, mat, closed = false, seg = 64) {
  return mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), seg, r, 10, closed), mat);
}
function rrShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function pad(w, h, r, depth, mat) {
  const geo = new THREE.ExtrudeGeometry(rrShape(w, h, r), { depth, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 4, curveSegments: 14 });
  geo.translate(0, 0, -depth / 2); return mk(geo, mat);
}
function anchor(parent, A, name, p, n) {
  const o = new THREE.Object3D(); o.position.copy(p); o.userData.n = n.clone().normalize(); parent.add(o); A[name] = o;
}
const { buildChair } = window.createChairBuilders({ THREE, V, box, cyl, rod, tube, anchor, std, fab, meshMat });

/* =====================================================================
   4. 제품 빌더 — 책상
   ===================================================================== */
function buildDesk(s, c) {
  const g = new THREE.Group(), A = {};
  const m = {
    top: c.wood ? new THREE.MeshStandardMaterial({ map: woodTex(c.top), roughness: 0.55 }) : std(c.top, 0.55),
    frame: std(c.frame, 0.35, 0.3), dark: std('#1f2022', 0.5), rubber: std('#18191a', 0.8),
    led: new THREE.MeshBasicMaterial({ color: '#1fa497' })
  };
  const { W, D, H } = s, T = 0.025;

  if (s.type === 'side') {
    // LS1: independently tilting main leaf, level side leaf, two uprights,
    // flat feet and manual adjustment knobs. No wheels on the reference model.
    const mainW = W * 0.7, smallW = W - mainW - 0.008;
    for (const k of [-1, 1]) {
      const x = k * (W / 2 - 0.12);
      const foot = box(0.065, 0.019, 0.48, m.frame, 0.008); foot.position.set(x, 0.016, 0); g.add(foot);
      for (const z of [-0.19, 0.19]) { const f = box(0.055, 0.007, 0.045, m.rubber, 0.003); f.position.set(x, 0.004, z); g.add(f); }
      const outer = box(0.045, 0.43, 0.052, m.frame, 0.006); outer.position.set(x, 0.24, 0); g.add(outer);
      const inner = box(0.033, H - 0.43, 0.039, m.frame, 0.004); inner.position.set(x, (H + 0.39) / 2 - 0.025, 0); g.add(inner);
      const knob = cyl(0.025, 0.025, 0.023, m.dark); knob.rotation.x = Math.PI / 2; knob.position.set(x, 0.43, 0.039); g.add(knob);
      const support = box(0.04, 0.027, D * 0.75, m.frame, 0.006); support.position.set(x, H - 0.045, 0); g.add(support);
      if (k === 1) anchor(g, A, 'column', V(x + 0.03, 0.46, 0.035), V(1, 0, 1));
      if (k === -1) anchor(g, A, 'foot', V(x, 0.025, 0.21), V(-0.2, 1, 1));
    }
    const cross = box(W - 0.24, 0.028, 0.035, m.frame, 0.005); cross.position.set(0, H - 0.065, -0.02); g.add(cross);
    const leaf = new THREE.Group(); leaf.position.set(-W / 2 + mainW / 2, H - 0.012, 0); leaf.rotation.x = s.tilt; g.add(leaf);
    leaf.add(box(mainW, 0.02, D, m.top, 0.008));
    const lip = box(mainW * 0.85, 0.023, 0.012, m.frame, 0.004); lip.position.set(0, 0.016, D / 2 - 0.018); leaf.add(lip);
    const small = box(smallW, 0.02, D, m.top, 0.008); small.position.set(W / 2 - smallW / 2, H - 0.012, 0); g.add(small);
    const pivot = cyl(0.026, 0.026, 0.03, m.dark); pivot.rotation.z = Math.PI / 2; pivot.position.set(-W / 2 + 0.105, H - 0.045, 0); g.add(pivot);
    anchor(leaf, A, 'top', V(0.05, 0.015, 0.02), V(0, 1, 0.3));
    return { group: g, A };
  }

  const top = box(W, T, D, m.top, 0.006); top.position.y = H - T / 2; g.add(top);
  anchor(g, A, 'top', V(-W * 0.22, H + 0.002, D * 0.12), V(0, 1, 0.35));

  if (s.type === 'motion') {
    const xs = W / 2 - 0.12;
    for (const k of [-1, 1]) {
      const x = k * xs;
      const foot = box(0.07, 0.035, D * 0.92, m.frame, 0.012); foot.position.set(x, 0.0255, 0); g.add(foot);
      for (const z of [-D * 0.42, D * 0.42]) { const lv = cyl(0.018, 0.02, 0.008, m.rubber); lv.position.set(x, 0.004, z); g.add(lv); }
      const colTop = H - T - 0.03, colH = colTop - 0.043;
      const oh = Math.min(0.46, colH * 0.62);
      const outer = box(0.078, oh, 0.052, m.frame, 0.006); outer.position.set(x, 0.043 + oh / 2, 0); g.add(outer);
      const ih = colH - oh + 0.04;
      const inner = box(0.066, ih, 0.044, m.frame, 0.005); inner.position.set(x, colTop - ih / 2, 0); g.add(inner);
      const brk = box(0.06, 0.03, D * 0.8, m.frame, 0.006); brk.position.set(x, H - T - 0.015, 0); g.add(brk);
      if (k === 1) anchor(g, A, 'column', V(x + 0.04, 0.043 + oh * 0.7, 0.02), V(1, 0, 0.7));
      if (k === -1) anchor(g, A, 'foot', V(x, 0.045, D * 0.46), V(-0.2, 0.4, 1));
    }
    const cb = box(xs * 2 - 0.07, 0.05, 0.028, m.frame, 0.006); cb.position.set(0, H - T - 0.045, -D * 0.12); g.add(cb);
    const ctl = box(0.13, 0.022, 0.06, m.dark, 0.006); ctl.position.set(W / 2 - 0.32, H - T - 0.011, D / 2 - 0.045); g.add(ctl);
    for (let i = 0; i < 3; i++) { const b = box(0.016, 0.004, 0.012, m.led); b.position.set(W / 2 - 0.355 + i * 0.03, H - T - 0.0215, D / 2 - 0.022); g.add(b); }
    anchor(g, A, 'control', V(W / 2 - 0.32, H - T - 0.028, D / 2 - 0.02), V(0, -0.4, 1));
  } else {
    const ix = W / 2 - 0.035, iz = D / 2 - 0.035, lh = H - T;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const l = box(0.03, lh, 0.03, m.frame, 0.004); l.position.set(sx * ix, lh / 2, sz * iz); g.add(l);
      const f = cyl(0.014, 0.016, 0.008, m.rubber); f.position.set(sx * ix, 0.004, sz * iz); g.add(f);
    }
    for (const sz of [-1, 1]) { const a = box(W - 0.07, 0.04, 0.018, m.frame, 0.004); a.position.set(0, lh - 0.02, sz * iz); g.add(a); }
    for (const sx of [-1, 1]) { const a = box(0.018, 0.04, D - 0.07, m.frame, 0.004); a.position.set(sx * ix, lh - 0.02, 0); g.add(a); }
    anchor(g, A, 'leg', V(ix + 0.016, lh * 0.5, iz), V(1, 0, 0.8));
    anchor(g, A, 'foot', V(-ix, 0.02, iz + 0.018), V(-0.2, 0.4, 1));
    if (s.tray) {
      const tr = box(W * 0.55, 0.012, 0.12, m.frame, 0.004); tr.position.set(0, lh - 0.12, -iz + 0.07); g.add(tr);
      const lipb = box(W * 0.55, 0.06, 0.008, m.frame, 0.003); lipb.position.set(0, lh - 0.093, -iz + 0.13); g.add(lipb);
      for (const sx of [-1, 1]) g.add(rod(V(sx * W * 0.26, lh - 0.12, -iz + 0.02), V(sx * W * 0.26, lh, -iz + 0.02), 0.005, m.frame));
      anchor(g, A, 'tray', V(W * 0.12, lh - 0.06, -iz + 0.14), V(0, -0.5, 1));
    }
  }
  return { group: g, A };
}

/* =====================================================================
   5. 씬 · 카메라 · 조명
   ===================================================================== */
const wrap = $('#canvasWrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0xffffff, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
wrap.appendChild(renderer.domElement);

const labels = new CSS2DRenderer();
labels.domElement.className = 'label-layer';
wrap.appendChild(labels.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 60);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.rotateSpeed = 0.8; controls.zoomSpeed = 0.9;
controls.addEventListener('start', () => { tween = null; closeHotspots(); });

scene.add(new THREE.HemisphereLight(0xffffff, 0xe3e6e9, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 1.5);
key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 14; key.shadow.blurSamples = 24; key.shadow.bias = -0.0005;
scene.add(key, key.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
contact.rotation.x = -Math.PI / 2; contact.position.y = 0.0015; contact.renderOrder = -1; scene.add(contact);

let model = null, hotspots = [], dimObjs = [], dimGroup = null, bbox = null, center = new THREE.Vector3(), radius = 1, intro = null, tween = null;

function fitDistance() {
  const vh = THREE.MathUtils.degToRad(camera.fov / 2);
  const hh = Math.atan(Math.tan(vh) * camera.aspect);
  return (radius / Math.sin(Math.min(vh, hh))) * 1.04;
}
function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h); labels.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(wrap);

/* =====================================================================
   6. 모델 교체 · 치수 · 포인트
   ===================================================================== */
function disposeModel() {
  if (!model) return;
  model.traverse((o) => {
    if (o.isCSS2DObject) o.element.remove();
    if (o.geometry) o.geometry.dispose();
    if (o.material) for (const mat of (Array.isArray(o.material) ? o.material : [o.material])) {
      for (const key of ['map', 'alphaMap']) if (mat[key]?.userData.own) mat[key].dispose();
      mat.dispose();
    }
  });
  scene.remove(model); model = null; hotspots = []; dimObjs = []; dimGroup = null;
}

function buildModel({ animate = false, refit = false } = {}) {
  const p = cur(), opt = p.options[state.opt];
  camera.fov = p.id === 'q1' ? window.Q1_FIT.views.quarter.fov : 30;
  camera.updateProjectionMatrix();
  disposeModel();
  const spec = { ...p.spec };
  if (spec.type === 'motion' && state.deskH) spec.H = state.deskH;
  const { group, A } = spec.kind === 'chair' ? buildChair(spec, opt.c) : buildDesk(spec, opt.c);
  model = group; scene.add(model); model.updateMatrixWorld(true);

  bbox = new THREE.Box3().setFromObject(model, true);
  const size = bbox.getSize(V(0, 0, 0));
  const c = bbox.getCenter(V(0, 0, 0));
  contact.scale.set(size.x * 1.15 + 0.12, size.z * 1.15 + 0.12, 1); contact.position.set(c.x, 0.0015, c.z);
  const R = Math.max(size.x, size.y, size.z) * 0.9 + 0.2, sc = key.shadow.camera;
  sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 0.1; sc.far = 12; sc.updateProjectionMatrix();
  key.position.set(c.x + (p.id === 'q1' ? -1.4 : 1.4), 3.4, c.z + 2.0); key.target.position.set(c.x, 0, c.z);

  buildDims(bbox, p);
  p.points.forEach((pt, i) => {
    const a = A[pt.at]; if (!a) return;
    const el = document.createElement('div'); el.className = 'hs';
    el.innerHTML = `<button class="pin" aria-label="${esc(pt.t)}">${i + 1}</button><div class="hcard"><b>${esc(pt.t)}</b><span>${esc(pt.d)}</span></div>`;
    el.querySelector('.pin').addEventListener('click', (e) => { e.stopPropagation(); focusPoint(i); });
    const obj = new CSS2DObject(el); a.add(obj);
    hotspots.push({ i, anchor: a, el, obj, pt });
  });
  applyToggles();
  updateSize(size);

  if (refit) {
    center.copy(c); radius = size.length() / 2;
    controls.minDistance = radius * 0.7; controls.maxDistance = radius * 7;
  }
  if (animate) { intro = { t: performance.now(), d: 1100, r: -1.15 }; model.rotation.y = intro.r; }
}

function buildDims(b, p) {
  const g = new THREE.Group(), mat = new THREE.LineBasicMaterial({ color: 0x1fa497 });
  const o = 0.07, t = 0.03, y0 = 0.003, { min, max } = b;
  const seg = (pts) => g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat));
  const zf = max.z + o, xr = max.x + o, xl = min.x - o, zb = min.z;
  seg([V(min.x, y0, zf), V(max.x, y0, zf), V(min.x, y0, zf - t), V(min.x, y0, zf + t), V(max.x, y0, zf - t), V(max.x, y0, zf + t)]);
  seg([V(xr, y0, min.z), V(xr, y0, max.z), V(xr - t, y0, min.z), V(xr + t, y0, min.z), V(xr - t, y0, max.z), V(xr + t, y0, max.z)]);
  seg([V(xl, 0, zb), V(xl, max.y, zb), V(xl - t, 0, zb), V(xl + t, 0, zb), V(xl - t, max.y, zb), V(xl + t, max.y, zb)]);
  const cm = (v) => Math.round(v * 100);
  const lab = (txt, pos) => { const el = document.createElement('div'); el.className = 'dim-label'; el.textContent = txt; const ob = new CSS2DObject(el); ob.position.copy(pos); g.add(ob); dimObjs.push(ob); };
  lab(`가로 ${cm(max.x - min.x)} cm`, V((min.x + max.x) / 2, y0, zf + 0.07));
  lab(`깊이 ${cm(max.z - min.z)} cm`, V(xr + 0.08, y0, (min.z + max.z) / 2));
  lab(`높이 ${cm(max.y)} cm`, V(xl - 0.02, max.y / 2, zb));
  model.add(g); dimGroup = g;
}

function applyToggles() {
  if (dimGroup) dimGroup.visible = state.dims;
  dimObjs.forEach((o) => (o.visible = state.dims));
  hotspots.forEach((h) => (h.obj.visible = state.points));
  $$('#toolbar [data-toggle]').forEach((b) => b.classList.toggle('on', !!state[b.dataset.toggle]));
}

const _p = V(0, 0, 0), _n = V(0, 0, 0), _c = V(0, 0, 0), _q = new THREE.Quaternion();
function updateHotspots() {
  for (const h of hotspots) {
    h.anchor.getWorldPosition(_p); h.anchor.getWorldQuaternion(_q);
    _n.copy(h.anchor.userData.n).applyQuaternion(_q);
    _c.copy(camera.position).sub(_p).normalize();
    h.el.classList.toggle('back', _n.dot(_c) < -0.08);
  }
}
function closeHotspots() { hotspots.forEach((h) => h.el.classList.remove('open')); $$('#pointList button').forEach((b) => b.classList.remove('on')); }

/* =====================================================================
   7. 카메라 이동 (정면·측면·후면·하단·포인트)
   ===================================================================== */
const VIEWS = { home: [0.62, 1.2], front: [0, 1.42], side: [Math.PI / 2, 1.42], back: [Math.PI, 1.36], bottom: [0.45, 2.6] };
function flyTo(target, theta, phi, r, dur = 850) {
  const t0 = controls.target.clone(), s0 = new THREE.Spherical().setFromVector3(camera.position.clone().sub(t0));
  let dTh = theta - s0.theta; dTh = Math.atan2(Math.sin(dTh), Math.cos(dTh));
  tween = { start: performance.now(), dur, t0, t1: target.clone(), r0: s0.radius, r1: r, th0: s0.theta, th1: s0.theta + dTh, ph0: s0.phi, ph1: phi };
}
function viewAngles(name) {
  const view = cur().id === 'q1' && window.Q1_FIT?.views[name === 'home' ? 'quarter' : name];
  return view ? [view.theta, view.phi] : VIEWS[name];
}
function applyViewPose(name) {
  const base = cur().id === 'q1' && model?.getObjectByName('Q1 base assembly');
  if (base && (name === 'front' || name === 'home')) base.rotation.y = name === 'front' ? 0 : 0.42;
}
function setView(name, dur) { applyViewPose(name); const [th, ph] = viewAngles(name); flyTo(center, th, ph, fitDistance(), dur); }
function placeCamera(name) {
  applyViewPose(name);
  const [th, ph] = viewAngles(name);
  controls.target.copy(center);
  camera.position.setFromSpherical(new THREE.Spherical(fitDistance(), ph, th)).add(center);
  camera.lookAt(center);
}
function focusPoint(i) {
  const h = hotspots.find((x) => x.i === i); if (!h) return;
  closeHotspots();
  h.el.classList.add('open');
  $$('#pointList button')[i]?.classList.add('on');
  if (!state.points) { state.points = true; applyToggles(); }
  h.anchor.getWorldPosition(_p); h.anchor.getWorldQuaternion(_q);
  const n = h.anchor.userData.n.clone().applyQuaternion(_q);
  const curDir = camera.position.clone().sub(controls.target).normalize();
  const dir = n.multiplyScalar(0.75).add(curDir.multiplyScalar(0.25)).normalize();
  const s = new THREE.Spherical().setFromVector3(dir);
  const tgt = _p.clone().lerp(center, 0.35);
  flyTo(tgt, s.theta, THREE.MathUtils.clamp(s.phi, 0.35, 2.7), fitDistance() * 0.8);
}
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/* =====================================================================
   8. 렌더 루프
   ===================================================================== */
function loop(now) {
  requestAnimationFrame(loop);
  if (intro && model) {
    const k = Math.min(1, (now - intro.t) / intro.d), e = 1 - Math.pow(1 - k, 3);
    model.rotation.y = intro.r * (1 - e);
    if (k >= 1) intro = null;
  }
  if (tween) {
    const k = Math.min(1, (now - tween.start) / tween.dur), e = ease(k);
    const tg = tween.t0.clone().lerp(tween.t1, e);
    const sp = new THREE.Spherical(THREE.MathUtils.lerp(tween.r0, tween.r1, e), THREE.MathUtils.lerp(tween.ph0, tween.ph1, e), THREE.MathUtils.lerp(tween.th0, tween.th1, e));
    camera.position.setFromSpherical(sp).add(tg); controls.target.copy(tg); camera.lookAt(tg);
    if (k >= 1) tween = null;
  } else controls.update();
  updateHotspots();
  renderer.render(scene, camera);
  labels.render(scene, camera);
}

/* =====================================================================
   9. UI — 제품 목록 · 필터 · 정보 패널
   ===================================================================== */
const FILTERS = [
  { key: 'all', label: '전체', fn: () => true },
  { key: 'chair', label: '의자', fn: (p) => p.cat === 'chair' },
  { key: 'desk', label: '책상', fn: (p) => p.cat === 'desk' },
  { key: 'mesh', label: '메쉬의자', fn: (p) => p.sub === '메쉬의자' },
  { key: 'dual', label: '듀얼백', fn: (p) => p.sub === '듀얼백' },
  { key: 'motion', label: '모션데스크', fn: (p) => p.sub === '모션데스크' }
];
const visible = () => {
  const f = FILTERS.find((x) => x.key === state.filter).fn, q = state.q.trim().toLowerCase();
  return PRODUCTS.filter((p) => f(p) && (!q || [p.code, p.name, p.sub, ...p.tags, ...p.feats].join(' ').toLowerCase().includes(q)));
};
function thumbHTML(p) {
  return `<img src="${imgURL(p)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode('${esc(p.code)}'))">`;
}
function renderChips() {
  $('#chips').innerHTML = FILTERS.map((f) => `<button class="chip${state.filter === f.key ? ' on' : ''}" data-f="${f.key}">${f.label} <small>${PRODUCTS.filter(f.fn).length}</small></button>`).join('');
}
function renderList() {
  const list = visible();
  $('#caption').textContent = `${list.length}개 모델 · 전체 ${PRODUCTS.length}개 컬렉션`;
  $('#plist').innerHTML = list.length ? list.map((p) => {
    const disc = Math.round((1 - p.price / p.orig) * 100);
    return `<li><button class="pcard${p.id === state.id ? ' on' : ''}" data-id="${p.id}" aria-current="${p.id === state.id}">
      <span class="thumb">${thumbHTML(p)}</span>
      <span class="pmeta"><b>${esc(p.code)}</b><span class="pn">${esc(p.sub)} · ${esc(p.collection)}</span>
      <span class="pp"><em>${disc}%</em>${won(p.price)}</span>
      <span class="cdots">${p.options.map((o) => `<i style="background:${o.sw}"></i>`).join('')}</span></span></button></li>`;
  }).join('') : `<li class="empty">검색 결과가 없습니다.</li>`;
}
function updateSize(size) {
  const p = cur(), cm = (v) => Math.round(v * 100);
  $('#dSize').textContent = p.id === 'q1' ? '66.5 × 54.2 × 115–121' : `${cm(size.x)} × ${cm(size.z)} × ${cm(size.y)}`;
  $('#dSizeNote').textContent = p.id === 'q1' ? '제공 도면의 가로 × 본체 깊이 × 높이 · 좌판 폭 48.7cm · 좌면 높이 42–48cm' : '가로 × 깊이 × 높이 · 사진 기반 추정';
}
function renderDetail() {
  const p = cur(), opt = p.options[state.opt], idx = PRODUCTS.indexOf(p);
  $('#sCol').textContent = `${p.collection} · ${p.cat === 'chair' ? 'CHAIR' : 'DESK'}`;
  $('#sName').textContent = p.code;
  $('#dCat').textContent = p.sub;
  $('#dIdx').textContent = `${String(idx + 1).padStart(2, '0')} / ${PRODUCTS.length}`;
  $('#dCode').textContent = p.code;
  $('#dName').textContent = p.name;
  $('#dTags').innerHTML = p.tags.map((t) => `<span>${esc(t)}</span>`).join('');
  $('#optName').textContent = opt.name;
  $('#swatches').innerHTML = p.options.map((o, i) => `<button class="sw${i === state.opt ? ' on' : ''}" data-opt="${i}"><i style="background:${o.sw}"></i>${esc(o.name)}</button>`).join('');
  $('#pointList').innerHTML = p.points.map((pt, i) => `<li><button data-pt="${i}"><span class="n">${i + 1}</span><span><b>${esc(pt.t)}</b><span>${esc(pt.d)}</span></span></button></li>`).join('');

  const hs = $('#hsim');
  if (p.spec.type === 'motion') {
    hs.hidden = false;
    const r = $('#hsimRange'); r.min = Math.round(p.spec.Hmin * 100); r.max = Math.round(p.spec.Hmax * 100);
    r.value = Math.round((state.deskH || p.spec.H) * 100);
    $('#hsimOut').textContent = r.value + ' cm';
    $('#hsimCap').textContent = `슬라이더로 상판 높이를 바꿔보세요 (샘플 범위 ${r.min}~${r.max} cm)`;
  } else hs.hidden = true;

  $('#phBig').innerHTML = `<img src="${imgURL(p)}" alt="${esc(p.name)}" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode('이미지를 불러오지 못했습니다'))">`;
  $('#phLink').href = window.DB_URL + p.pno;
  $('#stagePhoto').src = imgURL(p); $('#stagePhoto').alt = p.name;

  const H = p.spec.kind === 'desk' ? `${Math.round(p.spec.W * 100)} × ${Math.round(p.spec.D * 100)} cm 상판` : '—';
  $('#specTable').innerHTML = [
    ['모델명', p.code], ['상품명', p.name], ['분류', `${p.cat === 'chair' ? '의자' : '책상/책장'} › ${p.sub}`],
    ['컬렉션', p.collection], ['색상 옵션', p.options.map((o) => o.name).join(', ')],
    ...(p.id === 'q1' ? [['도면 크기', 'W665 × D542 × H1150–1210 mm'], ['좌판', '폭 487 × 깊이 485 mm · 좌면 높이 420–480 mm'], ['팔걸이', '고정형 일체형 · 좌면에서 200 mm']] : []),
    ...(p.spec.kind === 'desk' ? [['상판', H]] : []),
    ['주요 특징', p.feats.join('<br>')], ['상품번호', `<a class="link" style="margin:0" href="${window.DB_URL + p.pno}" target="_blank" rel="noopener">${p.pno} ↗</a>`]
  ].map(([k, v]) => `<tr><th>${k}</th><td>${k === '주요 특징' || k === '상품번호' ? v : esc(v)}</td></tr>`).join('');

  $('#pDate').textContent = `${window.PRICE_DATE} 기준`;
  $('#pNow').textContent = won(p.price);
  $('#pDisc').textContent = Math.round((1 - p.price / p.orig) * 100) + '%';
  $('#pOrig').textContent = won(p.orig);
  $('#pBest').textContent = p.best ? `최대혜택가 ${won(p.best)}` : '';
  $('#pOpt').textContent = `${p.code} · ${opt.name}`;
  $('#cta').href = window.DB_URL + p.pno;
}

function selectProduct(id, { push = true } = {}) {
  if (!PRODUCTS.some((p) => p.id === id)) return;
  state.id = id; state.opt = 0; state.deskH = null;
  closeHotspots(); $('#infoPop').hidden = true;
  renderList(); renderDetail();
  buildModel({ animate: true, refit: true });
  setView('home', 900);
  if (push) history.replaceState(null, '', '#' + id);
  $('.pcard.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
}

/* ---------- events ---------- */
$('#chips').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; state.filter = b.dataset.f; renderChips(); renderList(); });
$('#q').addEventListener('input', (e) => { state.q = e.target.value; renderList(); });
$('#plist').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) selectProduct(b.dataset.id); });
$('#swatches').addEventListener('click', (e) => {
  const b = e.target.closest('[data-opt]'); if (!b) return;
  state.opt = +b.dataset.opt; renderDetail(); buildModel();
});
$('#pointList').addEventListener('click', (e) => { const b = e.target.closest('[data-pt]'); if (b) { if (state.mode !== '3d') setMode('3d'); focusPoint(+b.dataset.pt); } });
$('#hsimRange').addEventListener('input', (e) => { state.deskH = e.target.value / 100; $('#hsimOut').textContent = e.target.value + ' cm'; buildModel(); });
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return; state.tab = b.dataset.tab;
  $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
  $$('[data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== state.tab));
});
function setMode(mode) {
  state.mode = mode;
  $$('#modeSeg button').forEach((b) => { const on = b.dataset.mode === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('#photoWrap').hidden = mode !== 'photo';
  $('#stageBottom').style.visibility = mode === 'photo' ? 'hidden' : '';
  $('#infoPop').hidden = true;
}
$('#modeSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
$('#toolbar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.view) { closeHotspots(); setView(b.dataset.view); }
  else if (b.dataset.toggle) { state[b.dataset.toggle] = !state[b.dataset.toggle]; if (!state.points) closeHotspots(); applyToggles(); }
  else if (b.dataset.act === 'reset') { closeHotspots(); intro = null; if (model) model.rotation.y = 0; setView('home'); }
  else if (b.dataset.act === 'info') { $('#infoPop').hidden = !$('#infoPop').hidden; b.classList.toggle('on', !$('#infoPop').hidden); }
});
renderer.domElement.addEventListener('pointerdown', () => { $('#infoPop').hidden = true; $('[data-act=info]').classList.remove('on'); });
document.addEventListener('keydown', (e) => {
  const typing = e.target.matches('input, textarea');
  if (e.key === '/' && !typing) { e.preventDefault(); $('#q').focus(); return; }
  if (e.key === 'Escape') { if (typing) e.target.blur(); closeHotspots(); $('#infoPop').hidden = true; return; }
  if (typing) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const list = visible(), i = list.findIndex((p) => p.id === state.id);
    const n = list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length];
    if (n) { e.preventDefault(); selectProduct(n.id); }
  }
});

/* ---------- init ---------- */
$('#totalCount').textContent = PRODUCTS.length;
const startId = location.hash.slice(1);
if (PRODUCTS.some((p) => p.id === startId)) state.id = startId;
renderChips(); renderList(); renderDetail();
resize();
buildModel({ animate: true, refit: true });
placeCamera('home');
requestAnimationFrame(loop);
requestAnimationFrame(() => $('#loading').classList.add('done'));
