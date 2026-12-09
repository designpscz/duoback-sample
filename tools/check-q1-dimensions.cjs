const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
(async()=>{const T=await import('./vendor/three.module.mjs'),V=(x,y,z)=>new T.Vector3(x,y,z),context=vm.createContext({window:{},atob});for(const file of ['q1-fit-data','products','q1-reference-parts','q1-model'])vm.runInContext(fs.readFileSync('assets/'+file+'.js','utf8'),context);const std=(color,roughness=.5,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness}),texture=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1),fab=color=>new T.MeshStandardMaterial({color,map:texture}),box=(w,h,d,m)=>new T.Mesh(new T.BoxGeometry(w,h,d),m),cyl=(a,b,h,m,n=28)=>new T.Mesh(new T.CylinderGeometry(a,b,h,n),m),rod=(a,b,r,m)=>{const d=b.clone().sub(a),o=cyl(r,r,d.length(),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;},anchor=(g,A,n,p,v)=>{const o=new T.Object3D();o.position.copy(p);o.userData.n=v;g.add(o);A[n]=o;};
const build=context.window.createQ1Builder({THREE:T,V,std,fab,box,cyl,rod,anchor}),p=context.window.PRODUCTS.find(p=>p.id==='q1');

function checkArmMounts(group,seatH){
 const pan=group.getObjectByName('Q1 recessed seat pan');
 for(const side of [-1,1]){
  const flange=pan.getObjectByName('Q1 seat-pan arm flange '+side);
  const arm=group.getObjectByName('Q1 one-piece arm '+side);
  const armShell=arm.getObjectByName('Q1 continuous moulded L arm');
  const bolt=arm.getObjectByName('Q1 underside arm fastener');
  const {x,z}=bolt.getWorldPosition(V());
  function surfaceAt(mesh,direction,name){
   const origin=V(x,seatH+(direction<0?.02:-.18),z);
   const hit=new T.Raycaster(origin,V(0,direction,0)).intersectObject(mesh,false)[0];
   assert(hit,name+' must reach the arm fastener axis');
   return hit.point.y;
  }
  assert(surfaceAt(armShell,-1,'Arm foot')>=surfaceAt(flange,1,'Flange')+.001,'Arm foot seats against flange');
  assert(surfaceAt(flange,-1,'Flange')>=surfaceAt(pan,1,'Seat pan')+.001,'Flange joins the seat pan');
  assert(Math.abs(surfaceAt(armShell,1,'Arm foot')-bolt.getWorldPosition(V()).y)<.0019,'Fastener seats on arm underside');
 }
}
for(const seatH of [.420,.480])for(const option of p.options){const s={...p.spec,seatH,overallH:seatH+.73},b=build(s,option.c);b.group.updateMatrixWorld(true);checkArmMounts(b.group,seatH);const bounds=new T.Box3().setFromObject(b.group,true),size=bounds.getSize(V());let meshes=0;const body=new T.Box3();b.group.traverse(o=>{if(!o.geometry)return;meshes++;assert(o.geometry.attributes.position.array.every(Number.isFinite));if(!b.group.getObjectByName('Q1 base assembly').getObjectById(o.id))body.union(new T.Box3().setFromObject(o,true));});assert(Math.abs(bounds.max.y-s.overallH)<.001,'height');assert(bounds.min.y>=-.001,'floor');assert(Math.abs(size.x-.665)<.001,'665mm width');assert(Math.abs(body.max.z-body.min.z-.542)<.002,'542mm body depth');const seat=new T.Box3().setFromObject(b.group.getObjectByName('Q1 upholstered waterfall seat'),true),arms=new T.Box3().setFromObject(b.group.getObjectByName('Q1 curved arm assembly'),true);assert(Math.abs(seat.max.y-seatH)<.001,'seat height');assert(Math.abs(seat.max.x-seat.min.x-.487)<.001,'487mm seat width');assert(Math.abs(seat.max.z-seat.min.z-.485)<.001,'485mm seat depth');assert(Math.abs(arms.max.y-seatH-.200)<.001,'200mm arm rise');for(const name of ['headrest','back','lumbar','arm','mech','caster','seat','base'])assert(b.A[name],name);console.log(JSON.stringify({seatH,color:option.name,bounds:[...bounds.min.toArray(),...bounds.max.toArray()],size:size.toArray(),bodyDepth:body.max.z-body.min.z,meshes}));}
})().catch(e=>{console.error(e);process.exitCode=1;});
