// Render the production builder and spec against both attached reference views.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8');
const moduleSource=source.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const helpers=moduleSource.slice(moduleSource.indexOf('const PRODUCTS ='),moduleSource.indexOf('/* =====================================================================\n   5. 씬'));
const script=`import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
${helpers}
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0xffffff);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.VSMShadowMap;
document.querySelector('#model').prepend(renderer.domElement);
const scene=new THREE.Scene();scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
const product=PRODUCTS.find(p=>p.id==='q1'),{group}=buildChair(product.spec,product.options[0].c);scene.add(group);
scene.add(new THREE.HemisphereLight(0xffffff,0xe3e6e9,.55));
const key=new THREE.DirectionalLight(0xffffff,1.5);key.position.set(-1.4,3.4,2);key.castShadow=true;
key.shadow.mapSize.set(1024,1024);key.shadow.radius=14;key.shadow.blurSamples=24;
Object.assign(key.shadow.camera,{left:-1,right:1,top:1.5,bottom:-1});key.shadow.bias=-.0005;scene.add(key);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.ShadowMaterial({opacity:.1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const camera=new THREE.PerspectiveCamera(22,1,.01,20);
function render(view){
 const fit=window.Q1_FIT,ref=fit.reference[view],pose=fit.views[view],target=V(...pose.target);
 group.getObjectByName('Q1 base assembly').rotation.y=view==='front'?0:.42;
 renderer.setSize(ref.width,ref.height);camera.fov=pose.fov;camera.aspect=ref.width/ref.height;camera.updateProjectionMatrix();
 camera.position.setFromSpherical(new THREE.Spherical(pose.distance,pose.phi,pose.theta)).add(target);camera.lookAt(target);renderer.render(scene,camera);
 document.querySelectorAll('.reference').forEach(img=>img.src='../'+ref.image);
 document.querySelector('#model').style.aspectRatio=ref.width+'/'+ref.height;
 document.querySelector('#photo').style.aspectRatio=ref.width+'/'+ref.height;
 const data=renderer.domElement.toDataURL('image/png');document.querySelector('#zoomModel').src=data;
 const h=ref.head,zoom=3;document.querySelectorAll('.zoom img').forEach(img=>{img.style.width=ref.width*zoom+'px';img.style.height=ref.height*zoom+'px';img.style.left=-(h[0]+h[2])/2*zoom+180+'px';img.style.top=-h[1]*zoom+12+'px';});
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 document.querySelector('#status').textContent=(view==='front'?'정면':'사선')+' · 제품 화면과 동일한 형상·색상 사용';
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>render(b.dataset.view));
document.querySelector('#overlay').onchange=e=>document.querySelector('#ghost').hidden=!e.target.checked;
render('front');
`;
fs.writeFileSync(path.join(__dirname,'q1-compare.html'),`<!doctype html><html lang="ko"><meta charset="utf-8"><title>Q1 실물과 3D 비교</title>
<style>*{box-sizing:border-box}body{font:14px system-ui,sans-serif;background:#f4f4f4;color:#27282a;margin:20px}h1{font-size:22px;margin:0 0 12px}nav{display:flex;align-items:center;gap:8px;margin-bottom:12px}button{padding:9px 18px;border:1px solid #ccc;border-radius:7px;background:white;cursor:pointer}.active{background:#147d73;color:white}main,.zooms{display:flex;gap:20px}figure{margin:0;width:360px}h2{font-size:15px;margin:8px 0}#photo,#model{width:360px;position:relative;background:white}#photo img,canvas,#ghost{display:block;width:100%;height:100%;object-fit:contain}canvas{width:100%!important;height:100%!important}#ghost{position:absolute;inset:0;opacity:.45;pointer-events:none}[hidden]{display:none!important}.zoom{position:relative;overflow:hidden;width:360px;height:220px;background:white}.zoom img{position:absolute;max-width:none}p{color:#666;max-width:740px;line-height:1.6}</style>
<h1>Q1 실물과 3D 비교</h1><nav><button data-view="front">정면 사진</button><button data-view="quarter">사선 사진</button><label><input id="overlay" type="checkbox"> 실물 겹쳐 보기</label><a href="../index.html">제품 화면</a></nav>
<main><figure><h2>첨부한 실물 사진</h2><div id="photo"><img class="reference" alt="Q1 실물 사진"></div></figure><figure><h2>수정한 3D 모델</h2><div id="model"><img class="reference" id="ghost" alt="실물 겹침 비교" hidden></div></figure></main>
<p id="status"></p><div class="zooms"><figure><h2>실물 목받침 확대</h2><div class="zoom"><img class="reference" alt="실물 목받침"></div></figure><figure><h2>3D 목받침 확대</h2><div class="zoom"><img id="zoomModel" alt="3D 목받침"></div></figure></div>
<p>첨부한 두 사진을 기준으로 형태와 비율을 조정한 모델입니다. 사진의 조명과 배경은 3D 형상에 포함하지 않습니다.</p>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>
<script src="../assets/q1-reference-parts.js"></script><script src="../assets/q1-fit-data.js"></script><script src="../assets/products.js"></script><script src="../assets/q1-model.js"></script><script src="../assets/chair-models.js"></script><script src="../assets/desk-models.js"></script><script src="../assets/shelf-books.js"></script><script type="module">${script}</script></html>`);
fs.writeFileSync(path.join(__dirname,'compare-syntax.mjs'),script);
console.log('Generated front and quarter Q1 comparison using production assets.');

