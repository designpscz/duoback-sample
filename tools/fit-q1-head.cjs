// LEGACY_PHOTO_FITTER: Q1 now uses the user-supplied dimension drawings.
throw new Error('Use tools/calibrate-q1-cameras.cjs. Measured Q1 dimensions must remain fixed.');
// Run the actual product geometry and contour fitter without a browser/GPU.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
(async()=>{
 const THREE=await import('./vendor/three.module.mjs');
 const elements=new Map();const document={querySelector(id){if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:'',setAttribute(){}});return elements.get(id);}};
 const context=vm.createContext({window:{Q1_USE_REFERENCE_HEAD:true,Q1_USE_REFERENCE_BASE:true},document,atob,setTimeout,console});
 for(const file of ['assets/products.js','assets/q1-reference-parts.js','assets/q1-head-reference.js','assets/q1-model.js','tools/head-outline-check.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
 const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const std=(color,roughness=.5,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const texture=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);
 const fab=color=>new THREE.MeshStandardMaterial({color,map:texture});
 const box=(w,h,d,mat)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 const cyl=(rt,rb,h,mat,n=28)=>new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,n),mat);
 const rod=(a,b,r,mat)=>{const d=b.clone().sub(a),o=cyl(r,r,d.length(),mat);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;};
 const anchor=(g,A,name,p,n)=>{const o=new THREE.Object3D();o.position.copy(p);o.userData.n=n;g.add(o);A[name]=o;};
 const p=context.window.PRODUCTS.find(p=>p.id==='q1');
 const {group}=context.window.createQ1Builder({THREE,V,std,fab,box,cyl,rod,anchor})(p.spec,p.options[0].c);
 const camera=new THREE.PerspectiveCamera(30,514/742,.01,20),target=V(0,.595,0);
 camera.position.setFromSpherical(new THREE.Spherical(2.46,1.5,.42)).add(target);camera.lookAt(target);camera.updateMatrixWorld();
 context.window.installHeadOutlineCheck({THREE,group,camera,render(){},reference:context.window.Q1_HEAD_REFERENCE});
 const before=document.querySelector('#outlineError').textContent;
 await document.querySelector('#fitHead').onclick();
 const result=JSON.parse(document.querySelector('#headCalibration').textContent);
 const calibration={sourceProduct:'Q1SP-HDA-MW',referencePhoto:'images/q1-reference.png',head:{position:[result.position[0],result.position[1]-p.spec.back.h,result.position[2]],scale:result.scale,rotation:result.rotation},outlineError:result.error};
 fs.writeFileSync(path.join(root,'assets/q1-calibration.js'),'window.Q1_USE_REFERENCE_HEAD=true;\nwindow.Q1_USE_REFERENCE_BASE=true;\nwindow.Q1_MODEL_CALIBRATION='+JSON.stringify(calibration)+';\n');
 console.log(JSON.stringify({before,after:document.querySelector('#outlineError').textContent,calibration},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
