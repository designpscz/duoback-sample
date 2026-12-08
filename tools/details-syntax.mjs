import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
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


const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(420,520);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0xf7f8f9);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.querySelector('#model').append(renderer.domElement);
const scene=new THREE.Scene();scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;scene.add(new THREE.HemisphereLight(0xffffff,0xd1d5df,.7));const key=new THREE.DirectionalLight(0xffffff,2);key.position.set(-1.5,3,2);key.castShadow=true;Object.assign(key.shadow.camera,{left:-1,right:1,top:2,bottom:-1});key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0003;scene.add(key);const fill=new THREE.DirectionalLight(0xffffff,.6);fill.position.set(1.5,1,-1);scene.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(5,5),new THREE.ShadowMaterial({opacity:.10}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const product=PRODUCTS.find(p=>p.id==='q1');let group,A;const camera=new THREE.PerspectiveCamera(30,420/520,.005,20),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
const views={whole:{image:'q1-front-dimensions',theta:.45,phi:1.46,note:'도면 기준 · 폭 665mm / 본체 깊이 542mm / 좌판 487 × 485mm'},side:{image:'q1-side-dimensions',theta:Math.PI/2,phi:Math.PI/2,note:'좌면 420–480mm · 전체 높이 1,150–1,210mm · 팔받침 높이 200mm'},head:{image:'q1-side-recline',part:'Q1 sculpted headrest',theta:1.45,phi:1.5,note:'C자 쿠션 단면 · 가장자리 봉제선 · 꺾인 플랫 지지대와 각도 힌지',pad:.09},arm:{image:'q1-arm-seat-detail',target:[.06,.51,.04],distance:1.55,theta:1.1,phi:1.46,note:'하나로 이어지는 사출 팔걸이 · 둥근 안쪽 코너 · 좌판 상판과 측면 원단 · 봉제선'},mech:{image:'q1-mechanism-detail',target:[0,.345,.03],distance:1.30,theta:.65,phi:1.63,note:'기울어진 강도 조절 노브 · 6단 주름관과 세로 홈 · 레버 고무 주름과 패들'},caster:{image:'q1-caster-detail',part:'Q1 twin caster 1',theta:2.9,phi:1.32,note:'쌍바퀴 간격 · 회색 림과 검은 허브 · 둥근 타이어 숄더 · 회전 포크',pad:.02}};
let selected='whole';function build(){if(group){scene.remove(group);const mats=new Set(),geos=new Set();group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))mats.add(m)});geos.forEach(g=>g.dispose());mats.forEach(m=>{if(m.map?.userData.own)m.map.dispose();m.dispose()});}const sh=Number(document.querySelector('#height').value)/1000,idx=Number(document.querySelector('#color').value),built=buildChair({...product.spec,seatH:sh,overallH:sh+.73},product.options[idx].c);group=built.group;A=built.A;scene.add(group);show(selected);}
function show(name){selected=name;const v=views[name];document.querySelector('#reference').src='../images/'+v.image+'.png';document.querySelector('#note').textContent=v.note;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));group.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(v.part?group.getObjectByName(v.part):group,true),center=b.getCenter(V(0,0,0));let target=v.target?V(...v.target):center;let distance=v.distance;
if(!distance){const size=b.getSize(V()),extent=Math.max(size.y,size.x/camera.aspect,size.z);distance=(extent+2*(v.pad||0))/2/Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*1.16;}controls.target.copy(target);camera.position.setFromSpherical(new THREE.Spherical(distance,v.phi,v.theta)).add(target);camera.lookAt(target);controls.update();}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));document.querySelector('#height').onchange=build;document.querySelector('#color').onchange=build;build();renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera)});
