// Generate a browser-run geometric smoke test and a contact sheet from the
// actual production builders, without duplicating their implementation.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const moduleSource = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
fs.writeFileSync(path.join(__dirname, 'studio-syntax.mjs'), moduleSource);
const helpers = moduleSource.slice(moduleSource.indexOf('const PRODUCTS ='), moduleSource.indexOf('/* =====================================================================\n   5. 씬'));
const review = `<!doctype html><meta charset="utf-8"><title>3D 모델 검증</title>
<style>body{font:14px sans-serif;margin:12px;color:#24272a}#result{white-space:pre-wrap;background:#edf8f5;padding:12px}#board{position:relative;width:1500px}canvas{display:block}article{position:absolute;width:300px;height:360px;box-sizing:border-box;border:1px solid #ddd;pointer-events:none}h3{margin:8px;font-size:15px}article img{position:absolute;right:2px;bottom:2px;width:112px;height:112px;object-fit:contain}small{position:absolute;bottom:116px;right:6px;color:#777}</style>
<h1>공식 사진 / 3D 모델 검증</h1><pre id="result">검증 중…</pre><div id="board"></div>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>
<script src="../assets/q1-reference-parts.js"></script><script src="../assets/q1-fit-data.js"></script><script src="../assets/products.js"></script><script src="../assets/q1-model.js"></script><script src="../assets/chair-models.js"></script><script src="../assets/desk-models.js"></script><script src="../assets/shelf-books.js"></script>
<script type="module">
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
${helpers}
const results = [], errors = [];
let checked = 0;
function release(group) { const mats=new Set(),geos=new Set(),textures=new Set();group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))mats.add(m)});for(const geo of geos)geo.dispose();for(const m of mats){for(const key of ['map','alphaMap'])if(m[key]?.userData.own)textures.add(m[key]);m.dispose()}for(const t of textures)t.dispose(); }
function validate(p,s,c) {
 const built=s.kind==='chair'?buildChair(s,c):buildDesk(s,c),{group,A}=built;
 group.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(group,true),size=bounds.getSize(V(0,0,0));
 if(![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>0))throw Error(p.code+': invalid bounds');
 if(bounds.min.y < -0.012)throw Error(p.code+': below ground '+bounds.min.y);
 for(const pt of p.points)if(!A[pt.at])throw Error(p.code+': missing hotspot '+pt.at);
 group.traverse(o=>{if(o.geometry){const a=o.geometry.attributes.position.array;if(!a.every(Number.isFinite))throw Error(p.code+': invalid geometry');}});
 checked++;return built;
}
try {
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setSize(1500,1080);renderer.setPixelRatio(1);renderer.setClearColor(0xffffff,1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.92;document.querySelector('#board').append(renderer.domElement);
 const env=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),0.04).texture;
 renderer.setScissorTest(true);
 for(let i=0;i<PRODUCTS.length;i++){
  const p=PRODUCTS[i];
  for(const opt of p.options){const b=validate(p,p.spec,opt.c);release(b.group);}
  if(p.spec.type==='motion')for(const H of [p.spec.Hmin,p.spec.Hmax]){const b=validate(p,{...p.spec,H},p.options[0].c);release(b.group);}
  const {group}=validate(p,p.spec,p.options[0].c),scene=new THREE.Scene();scene.environment=env;scene.add(group);scene.add(new THREE.HemisphereLight(0xffffff,0xe3e6e9,0.55));const light=new THREE.DirectionalLight(0xffffff,1.5);light.position.set(2,4,3);scene.add(light);
  const b=new THREE.Box3().setFromObject(group),center=b.getCenter(V(0,0,0)),r=b.getSize(V(0,0,0)).length()/2;
  const camera=new THREE.PerspectiveCamera(30,300/360,0.01,30);camera.position.setFromSpherical(new THREE.Spherical(r/Math.sin(Math.atan(Math.tan(Math.PI/12)*300/360))*1.06,1.28,0.5)).add(center);camera.lookAt(center);
  const x=i%5*300,y=Math.floor(i/5)*360;renderer.setViewport(x,1080-y-360,300,360);renderer.setScissor(x,1080-y-360,300,360);renderer.render(scene,camera);
  const card=document.createElement('article');card.style.left=x+'px';card.style.top=y+'px';card.innerHTML='<h3>'+p.code+'</h3><small>공식 제품 사진</small><img referrerpolicy="no-referrer" src="'+DB_IMG+p.img+'">';document.querySelector('#board').append(card);results.push(p.code+' PASS');release(group);
 }
 if(renderer.info.programs.some(p=>p.diagnostics?.runnable===false))throw Error('Shader compilation failed');
 document.querySelector('#result').textContent='PASS — '+PRODUCTS.length+'개 제품 / '+checked+'개 구성·높이 검증 / 모든 포인트 연결 / 유효한 형상·바닥 접지'+String.fromCharCode(10)+results.join(' · ');
}catch(e){document.querySelector('#result').textContent='FAIL: '+e.stack;document.querySelector('#result').style.background='#ffdddd';}
</script>`;
fs.writeFileSync(path.join(__dirname, 'model-review.html'), review);
console.log('Generated tools/model-review.html and extracted module for syntax validation.');

