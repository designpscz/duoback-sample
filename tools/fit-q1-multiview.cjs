// LEGACY_PHOTO_FITTER: Q1 now uses the user-supplied dimension drawings.
throw new Error('Use tools/calibrate-q1-cameras.cjs. Measured Q1 dimensions must remain fixed.');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
(async()=>{
 const T=await import('./vendor/three.module.mjs'),V=(x,y,z)=>new T.Vector3(x,y,z);
 const context=vm.createContext({window:{Q1_USE_REFERENCE_HEAD:true,Q1_USE_REFERENCE_BASE:true,Q1_USE_REFERENCE_ARMS:false},atob});
 for(const file of ['assets/products.js','assets/q1-reference-parts.js','assets/q1-model.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
 const std=(color,roughness=.5,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness}),texture=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1),fab=color=>new T.MeshStandardMaterial({color,map:texture});
 const box=(w,h,d,m)=>new T.Mesh(new T.BoxGeometry(w,h,d),m),cyl=(a,b,h,m,n=28)=>new T.Mesh(new T.CylinderGeometry(a,b,h,n),m);
 const rod=(a,b,r,m)=>{const d=b.clone().sub(a),o=cyl(r,r,d.length(),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;};
 const anchor=(g,A,n,p,v)=>{const o=new T.Object3D();o.position.copy(p);o.userData.n=v;g.add(o);A[n]=o;};
 const build=context.window.createQ1Builder({THREE:T,V,std,fab,box,cyl,rod,anchor}),product=context.window.PRODUCTS.find(p=>p.id==='q1');
 const reference={
  front:{width:354,height:568,image:'images/q1-front-reference.png',head:[124,46,215,94],back:[93,105,247,315],seat:[78,314,263,357],pads:[44,248,296,260],base:[36,433,307,535]},
  quarter:{width:514,height:743,image:'images/q1-reference.png',head:[270,1,385,73],back:[214,85,431,426],seat:[89,410,429,480],pads:[63,310,416,332],base:[64,595,484,742]}
 };
 const values={seatW:.49,seatD:.465,seatH:.47,backW:.435,backH:.61,backOffset:-.06,recline:.075,headW:.25,headH:.135,headGap:.04,headDepth:.09,headTilt:.12,armWidthScale:1,armLift:0,armDepthShift:0,baseScale:1,frontDistance:3.65,frontPhi:1.48,frontY:.6,frontX:0,quarterDistance:3.25,quarterPhi:1.47,quarterTheta:.42,quarterY:.6,quarterX:0};
 const definitions={seatW:[.44,.54,.015],seatD:[.45,.49,.008],seatH:[.43,.51,.012],backW:[.4,.5,.015],backH:[.55,.70,.02],backOffset:[-.14,-.02,.015],recline:[.02,.18,.025],headW:[.22,.28,.012],headH:[.115,.165,.01],headGap:[.015,.08,.01],headDepth:[.06,.13,.015],headTilt:[-.1,.3,.04],armWidthScale:[.96,1.05,.015],armLift:[-.03,.07,.015],armDepthShift:[-.06,.12,.02],baseScale:[.94,1.14,.03],frontDistance:[3,4.5,.12],frontPhi:[1.35,1.65,.04],frontY:[.5,.7,.02],frontX:[-.04,.04,.01],quarterDistance:[2.6,4,.12],quarterPhi:[1.35,1.65,.04],quarterTheta:[.39,.45,.012],quarterY:[.5,.7,.02],quarterX:[-.04,.04,.01]};
 function spec(){return {...product.spec,seatW:values.seatW,seatD:values.seatD,seatH:values.seatH,back:{...product.spec.back,w:values.backW,h:values.backH},backOffset:values.backOffset,recline:values.recline,headW:values.headW,headH:values.headH,headGap:values.headGap,headDepth:values.headDepth,headTilt:values.headTilt,headOffsetX:0,headScaleX:1,headScaleY:1,headRoll:0,headYaw:0,armWidthScale:values.armWidthScale,armLift:values.armLift,armDepthShift:values.armDepthShift,baseScale:values.baseScale};}
 function cameraConfig(name){return {fov:22,distance:values[name+'Distance'],phi:values[name+'Phi'],theta:name==='front'?0:values.quarterTheta,target:[values[name+'X'],values[name+'Y'],0]};}
 let lastKey='',lastPoints;
 function points(){
  const s=spec(),key=JSON.stringify(s);if(key===lastKey)return lastPoints;
  const {group}=build(s,product.options[0].c);group.updateMatrixWorld(true);
  const output={};const selections={head:o=>o.name==='Q1 headrest reference mesh',back:o=>o.name==='Q1 taut woven front',seat:o=>o.name==='Q1 upholstered waterfall seat',pads:o=>o.name==='Q1 arm pad',base:o=>o.name.startsWith('Q1 reference base part ')};
  for(const [name,predicate]of Object.entries(selections)){
   const data=[];group.traverse(o=>{if(!o.geometry||!predicate(o))return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(o.matrixWorld);data.push(v.x,v.y,v.z);}});output[name]=new Float32Array(data);
  }
  const mats=new Set();group.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material);});for(const m of mats)m.dispose();lastKey=key;return lastPoints=output;
 }
 function projections(name,data){
  const r=reference[name],c=cameraConfig(name),camera=new T.PerspectiveCamera(c.fov,r.width/r.height,.01,30),target=V(...c.target);camera.position.setFromSpherical(new T.Spherical(c.distance,c.phi,c.theta)).add(target);camera.lookAt(target);camera.updateMatrixWorld();const matrix=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements;
  const result={};for(const [part,p]of Object.entries(data)){
   const b=[Infinity,Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2],w=matrix[3]*x+matrix[7]*y+matrix[11]*z+matrix[15],sx=((matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12])/w+1)*r.width/2,sy=(1-(matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13])/w)*r.height/2;b[0]=Math.min(b[0],sx);b[1]=Math.min(b[1],sy);b[2]=Math.max(b[2],sx);b[3]=Math.max(b[3],sy);}result[part]=b;
  }return result;
 }
 function score(report=false){
  const data=points(),result={};let sum=0,count=0;
  for(const name of Object.keys(reference)){
   const r=reference[name],viewData={...data};
   // Floor base swivels independently of the seat in the two photographs.
   if(name==='front'){
    const p=data.base.slice(),a=-.42,c=Math.cos(a),s=Math.sin(a);
    for(let i=0;i<p.length;i+=3){const x=p[i],z=p[i+2];p[i]=x*c+z*s;p[i+2]=-x*s+z*c;}viewData.base=p;
   }
   const predicted=projections(name,viewData);result[name]=predicted;
   for(const [part,b]of Object.entries(predicted))for(let i=0;i<4;i++){
    if(part==='back'&&i===3)continue; // Lower back is hidden by the seat.
    const weight=part==='head'?1.3:part==='base'?.8:1;
    const d=(b[i]-r[part][i])*743/r.height;sum+=d*d*weight;count+=weight;
   }
  }
  const h=values.seatH+values.backOffset+values.backH+values.headGap+values.headH;
  sum+=Math.pow((h-1.228)*180,2);count++;
  return report?{rms:Math.sqrt(sum/count),predicted:result}:Math.sqrt(sum/count);
 }
 const measureOnly=process.argv.includes('--measure-only');
 let previous;
 if(measureOnly){
  previous=JSON.parse(fs.readFileSync(path.join(root,'tools/q1-fit-report.json'),'utf8'));
  const s=previous.spec;
  for(const k of Object.keys(values))if(s[k]!==undefined)values[k]=s[k];
  values.backW=s.back.w;values.backH=s.back.h;
  for(const [name,v]of Object.entries(previous.views)){
   values[name+'Distance']=v.distance;values[name+'Phi']=v.phi;values[name+'X']=v.target[0];values[name+'Y']=v.target[1];
   if(name==='quarter')values.quarterTheta=v.theta;
  }
 }
 const before=score(true);let best=before.rms;
 console.log('Initial multi-view reprojection error: '+best.toFixed(2)+' px');
 for(let pass=0;pass<(measureOnly?0:5);pass++){
  const stepScale=Math.pow(.55,pass);
  for(let round=0;round<4;round++)for(const [key,[min,max,step]]of Object.entries(definitions)){
   const original=values[key];let winner=original;
   for(const direction of [-1,1]){values[key]=Math.max(min,Math.min(max,original+direction*step*stepScale));const candidate=score();if(candidate<best){best=candidate;winner=values[key];}}
   values[key]=winner;
  }
  console.log('Pass '+(pass+1)+': '+best.toFixed(2)+' px');
 }
 const after=score(true),fitted=spec();
 const fit={reference,sourceProduct:'Q1SP-HDA-MW (adapted component reference; not a Q1 CAD file)',spec:fitted,views:{front:cameraConfig('front'),quarter:cameraConfig('quarter')},validation:{type:'Two-view part bounds, not complete silhouette or surface identity',before:previous?.validation.before??before.rms,after:after.rms,predicted:after.predicted}};
 fs.writeFileSync(path.join(root,'assets/q1-fit-data.js'),'window.Q1_USE_REFERENCE_HEAD=true;\nwindow.Q1_USE_REFERENCE_BASE=true;\nwindow.Q1_USE_REFERENCE_ARMS=false;\nwindow.Q1_FIT='+JSON.stringify(fit)+';\n');
 fs.writeFileSync(path.join(root,'tools/q1-fit-report.json'),JSON.stringify(fit,null,2));
 console.log(JSON.stringify(fit,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});



