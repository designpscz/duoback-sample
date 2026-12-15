
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const PRODUCTS = window.PRODUCTS;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const won = (n) => n.toLocaleString('ko-KR') + '원';
const imgURL = (p) => window.DB_IMG + p.img;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const state = { filter: 'all', q: '', id: PRODUCTS[0].id, opt: 0, dims: false, points: true, deskH: null, tab: 'core' };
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

  if (s.type === 'cabinet') {
    // GLB를 못 불러왔을 때만 쓰는 단순 상자 모델
    const body = box(W, H, D, m.frame, 0.006); body.position.y = H / 2; g.add(body);
    anchor(g, A, 'door', V(-W * 0.25, H * 0.35, D / 2), V(0, 0, 1));
    anchor(g, A, 'frame', V(W / 2 - 0.02, H * 0.85, D / 2), V(0.7, 0, 1));
    anchor(g, A, 'handle', V(0.03, H * 0.55, D / 2), V(0, 0, 1));
    return { group: g, A };
  }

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
    // 상판 모서리 · 앞 엣지 · 상판 오른쪽 뒤 · 옆 프레임
    anchor(g, A, 'corner', V(W / 2 - 0.012, H, D / 2 - 0.012), V(0.6, 0.6, 1));
    anchor(g, A, 'edge', V(W * 0.12, H - T / 2, D / 2), V(0, 0, 1));
    anchor(g, A, 'top2', V(W * 0.28, H + 0.002, -D * 0.22), V(0, 1, 0.2));
    anchor(g, A, 'frame', V(-ix, lh * 0.88, iz + 0.016), V(0, 0, 1));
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
   4-1. 제품 빌더 — GLB 모델 (spec.glb 가 있는 제품)
   ===================================================================== */
const glbCache = {}, glbJobs = {}, glbFailed = {};
// GLB 상판에는 UV가 없어서, 우드 옵션용으로 상판 면에 평면 UV를 만들어 준다.
function planarUV(geo) {
  if (geo.attributes.uv) return;
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox, pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
  const v0 = min.y + min.z, vr = (max.y + max.z - v0) || 1, ur = (max.x - min.x) || 1;
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - min.x) / ur;
    uv[i * 2 + 1] = (pos.getY(i) + pos.getZ(i) - v0) / vr;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
// GLB는 base64로 JS 파일에 들어 있다(file:// 로 열어도 fetch 없이 동작). 필요할 때 한 번만 붙인다.
const ASSET_V = '__V__';
function loadScript(src) {
  return new Promise((ok, fail) => {
    const el = document.createElement('script');
    el.src = `${src}?v=${ASSET_V}`; el.onload = ok; el.onerror = () => fail(new Error('스크립트 로드 실패: ' + src));
    document.head.appendChild(el);
  });
}
function loadGLB(name, script) {
  return (glbJobs[name] ||= (window[name] ? Promise.resolve() : loadScript(script)).then(() => {
    const bin = atob(window[name]), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return new GLTFLoader().parseAsync(buf.buffer, '');
  }).then((gltf) => {
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.userData.shared = true;   // 캐시 원본과 공유하므로 모델 교체 때 버리지 않는다
      if (o.material.name === '흰 상판') planarUV(o.geometry);
    });
    return (glbCache[name] = gltf.scene);
  }));
}
// 면 방향으로 삼각형을 나눠 그룹을 만든다: 그룹 0 = 법선이 axis 쪽(앞·뒷면), 그룹 1 = 나머지(옆 마구리).
// 재질이 하나일 때는 그룹이 무시되므로, 캐시와 공유하는 지오메트리에 한 번 해 둬도 다른 옵션에 영향이 없다.
function splitFaces(geo, axis) {
  if (geo.userData.split === axis) return;
  const pos = geo.attributes.position, idx = geo.index ? [...geo.index.array] : [...Array(pos.count).keys()];
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), face = [], edge = [];
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(pos, idx[i]); b.fromBufferAttribute(pos, idx[i + 1]); c.fromBufferAttribute(pos, idx[i + 2]);
    const n = b.sub(a).cross(c.sub(a)).normalize();
    (Math.abs(n[axis]) > 0.7 ? face : edge).push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex([...face, ...edge]);
  geo.clearGroups(); geo.addGroup(0, face.length, 0); geo.addGroup(face.length, edge.length, 1);
  geo.userData.split = axis;
}
function buildGLB(s, c) {
  const g = new THREE.Group(), A = {};
  const root = glbCache[s.glb].clone(true);
  root.scale.setScalar(s.glbScale || 1); g.add(root);
  // 옵션 색이 있으면 SIDE-TABLE-700의 상판·프레임 재질을 바꾸고, 나머지는 GLB 원래 재질을 쓴다.
  const top = c.top && (c.wood ? new THREE.MeshStandardMaterial({ map: woodTex(c.top), roughness: 0.55 }) : std(c.top, 0.6));
  const frame = c.frame && std(c.frame, 0.5, 0.1);
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const n = o.material.name;
    o.material = (n === '흰 상판' && top) || (n === '흰 분체도장 철제' && frame) || o.material.clone();
    // spec.glbTint: 이름이 이 글자로 시작하는 재질의 색(텍스처에 곱해짐)을 제품 사진 톤에 맞춘다.
    for (const [prefix, col] of Object.entries(s.glbTint || {})) if (n.startsWith(prefix)) o.material.color.set(col);
    // c.recolor: 재질 이름별로 색만 바꾼다 (예: 블랙 바디)
    if (c.recolor?.[n]) o.material.color.set(c.recolor[n]);
    // c.replace: 재질 이름별로 텍스처 없는 단색 재질로 바꾼다 (예: 원목 상판 → 화이트 상판)
    if (c.replace?.[n]) o.material = std(c.replace[n], 0.6);
    // c.faces: 지정한 재질의 앞·뒷면만 다른 색으로 (예: 화이트 도어 + 원목 마구리).
    // grain: true 면 원래 나뭇결 텍스처를 살리고 색만 곱한다 (예: 블랙 나뭇결 도어).
    if (c.faces?.mats.includes(n)) {
      splitFaces(o.geometry, c.faces.axis || 'z');
      const face = c.faces.grain ? o.material.clone() : std(c.faces.color, 0.55);
      if (c.faces.grain) face.color.set(c.faces.color);
      o.material = [face, o.material];
    }
  });
  g.updateMatrixWorld(true);
  for (const [name, [part, f, n]] of Object.entries(s.glbAnchors || {})) {
    const obj = g.getObjectByName(part); if (!obj) continue;
    const b = new THREE.Box3().setFromObject(obj, true);
    anchor(g, A, name, V(...f.map((k, i) => THREE.MathUtils.lerp(b.min.getComponent(i), b.max.getComponent(i), k))), V(...n));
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

// 하단 안내 문구·툴바가 캔버스 아래쪽을 덮으므로, 화면 중심을 그 높이의 절반(lift)만큼 올리고
// 맞춤 거리도 툴바 위쪽 영역(viewH) 기준으로 잡는다. 확대해도 제품이 툴바와 덜 겹친다.
let lift = 0, viewH = 1;
function fitDistance() {
  const vh = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * viewH);
  const hh = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  return (radius / Math.sin(Math.min(vh, hh))) * 1.04;
}
function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
  const sb = $('#stageBottom');
  const covered = sb ? wrap.getBoundingClientRect().bottom - sb.getBoundingClientRect().top : 0;
  lift = Math.max(0, Math.min(Math.round(covered / 2), Math.round(h * 0.15)));
  viewH = (h - 2 * lift) / h;
  renderer.setSize(w, h); labels.setSize(w, h);
  camera.aspect = w / h;
  camera.setViewOffset(w, h, 0, lift, w, h);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(wrap);
new ResizeObserver(resize).observe($('#stageBottom'));

/* =====================================================================
   6. 모델 교체 · 치수 · 포인트
   ===================================================================== */
function disposeModel() {
  if (!model) return;
  model.traverse((o) => {
    if (o.isCSS2DObject) o.element.remove();
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    if (o.material) for (const mat of (Array.isArray(o.material) ? o.material : [o.material])) {
      for (const key of ['map', 'alphaMap']) if (mat[key]?.userData.own) mat[key].dispose();
      mat.dispose();
    }
  });
  scene.remove(model); model = null; hotspots = []; dimObjs = []; dimGroup = null;
}

let modelRequest = 0;
function buildModel({ animate = false, refit = false } = {}) {
  const request = ++modelRequest;
  const p = cur(), opt = p.options[state.opt];
  camera.fov = p.id === 'q1' ? window.Q1_FIT.views.quarter.fov : 30;
  camera.updateProjectionMatrix();
  disposeModel();
  const spec = { ...p.spec };
  if (spec.type === 'motion' && state.deskH) spec.H = state.deskH;
  const useGLB = spec.glb && !glbFailed[spec.glb];
  if (useGLB && !glbCache[spec.glb]) {
    // GLB를 받는 동안 로딩 문구를 띄우고, 다 받으면 같은 제품일 때만 다시 그린다.
    $('#loading').classList.remove('done');
    loadGLB(spec.glb, spec.glbScript)
      .catch((err) => { console.warn('GLB 로드 실패, 코드 모델로 대체', err); glbFailed[spec.glb] = true; })
      .then(() => {
        if (request !== modelRequest) return;
        buildModel({ animate, refit: true }); setView('home', 700);
      });
    return;
  }
  const { group, A } = useGLB ? buildGLB(spec, opt.c) : spec.kind === 'chair' ? buildChair(spec, opt.c) : buildDesk(spec, opt.c);
  model = group; scene.add(model); model.updateMatrixWorld(true);
  $('#loading').classList.add('done');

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
  const cm = cmText;
  const lab =(txt, pos) => { const el = document.createElement('div'); el.className = 'dim-label'; el.textContent = txt; const ob = new CSS2DObject(el); ob.position.copy(pos); g.add(ob); dimObjs.push(ob); };
  // 도면 치수(p.dims, mm)가 있으면 그 값을, 없으면 모델 크기를 쓴다.
  const d = p.dims, dw = d ? mmCm(d.W) : cm(max.x - min.x), dd = d ? mmCm(d.D) : cm(max.z - min.z), dh = d ? mmCm(d.H) : cm(max.y);
  lab(`가로 ${dw} cm`, V((min.x + max.x) / 2, y0, zf + 0.07));
  lab(`깊이 ${dd} cm`, V(xr + 0.08, y0, (min.z + max.z) / 2));
  lab(`높이 ${dh} cm`, V(xl - 0.02, max.y / 2, zb));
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
  { key: 'desk', label: '책상/책장', fn: (p) => p.cat === 'desk' }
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
// m → cm, 정수로 반올림하지 않고 mm 단위(소수 첫째 자리)까지 보여준다.
const cmText = (m) => String(+(m * 100).toFixed(1));
// 도면 mm 값 → cm 글자. 높이 조절 제품은 [최소, 최대] 범위로 적는다.
const mmCm = (v) => Array.isArray(v) ? v.map((x) => x / 10).join('–') : String(v / 10);
function updateSize(size) {
  const p = cur(), d = p.dims;
  $('#dSize').textContent = p.id === 'q1' ? '66.5 × 54.2 × 115–121'
    : d ? `${mmCm(d.W)} × ${mmCm(d.D)} × ${mmCm(d.H)}` : `${cmText(size.x)} × ${cmText(size.z)} × ${cmText(size.y)}`;
  $('#dSizeNote').textContent = p.id === 'q1' ? '제공 도면의 가로 × 본체 깊이 × 높이 · 좌판 폭 48.7cm · 좌면 높이 42–48cm'
    : d ? `가로 × 깊이 × 높이 · ${d.note}` : '가로 × 깊이 × 높이 · 사진 기반 추정';
}
function renderDetail() {
  const p = cur(), opt = p.options[state.opt], idx = PRODUCTS.indexOf(p);
  $('#sCol').textContent = `${p.collection} · ${p.label || (p.cat === 'chair' ? 'CHAIR' : 'DESK')}`;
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
    $('#hsimCap').textContent = `슬라이더로 상판 높이를 바꿔보세요 (높이 조절 범위 ${r.min}~${r.max} cm)`;
  } else hs.hidden = true;

  $('#phBig').innerHTML = `<img src="${imgURL(p)}" alt="${esc(p.name)}" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode('이미지를 불러오지 못했습니다'))">`;
  $('#phLink').href = window.DB_URL + p.pno;

  const H = p.spec.kind === 'desk' ? `${Math.round(p.spec.W * 100)} × ${Math.round(p.spec.D * 100)} cm 상판` : '—';
  $('#specTable').innerHTML = [
    ['모델명', p.code], ['상품명', p.name], ['분류', `${p.cat === 'chair' ? '의자' : '책상/책장'} › ${p.sub}`],
    ['컬렉션', p.collection], ['색상 옵션', p.options.map((o) => o.name).join(', ')],
    ...(p.id === 'q1' ? [['도면 크기', 'W665 × D542 × H1150–1210 mm'], ['좌판', '폭 487 × 깊이 485 mm · 좌면 높이 420–480 mm'], ['팔걸이', '고정형 일체형 · 좌면에서 200 mm']] : []),
    ...(p.spec.kind === 'desk' ? [['상판', H]] : []),
    ['주요 특징', p.feats.join('<br>')]
  ].map(([k, v]) => `<tr><th>${k}</th><td>${k === '주요 특징' ? v : esc(v)}</td></tr>`).join('');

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
$('#pointList').addEventListener('click', (e) => { const b = e.target.closest('[data-pt]'); if (b) focusPoint(+b.dataset.pt); });
$('#hsimRange').addEventListener('input', (e) => { state.deskH = e.target.value / 100; $('#hsimOut').textContent = e.target.value + ' cm'; buildModel(); });
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return; state.tab = b.dataset.tab;
  $$('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
  $$('[data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== state.tab));
});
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
const startId = location.hash.slice(1);
if (PRODUCTS.some((p) => p.id === startId)) state.id = startId;
renderChips(); renderList(); renderDetail();
resize();
buildModel({ animate: true, refit: true });
placeCamera('home');
requestAnimationFrame(loop);
requestAnimationFrame(() => { if (model) $('#loading').classList.add('done'); });
