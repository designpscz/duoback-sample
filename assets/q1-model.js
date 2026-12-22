/* Q1: dimensioned from the supplied Q1 drawings (millimetres -> metres).
 * The head, arms, upholstery and hardware are Q1-specific surfaces.
 * Only the recentered white base moulding comes from the AR reference.
 */
window.createQ1Builder=function({THREE,V,box,cyl,rod,anchor,std,fab}){
 const mesh=(geo,mat,name)=>{const o=new THREE.Mesh(geo,mat);o.name=name;o.castShadow=true;o.receiveShadow=true;return o;};
 const smooth=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 let woven;
 function cloth(color,rx=3,ry=3){
  const m=fab(color);
  if(!woven&&typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const g=canvas.getContext('2d'),pixels=g.createImageData(256,256);
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const warp=x%4,weft=y%4,over=((x>>2)+(y>>2))%2,thread=over?(warp===0?-.10:warp===2?.035:0):(weft===0?-.10:weft===2?.035:0),noise=((x*73+y*137+x*y*7)%31)/31-.5,v=Math.round(235+thread*255+noise*14),i=(y*256+x)*4;
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;
   }
   g.putImageData(pixels,0,0);woven=new THREE.CanvasTexture(canvas);woven.wrapS=woven.wrapT=THREE.RepeatWrapping;woven.colorSpace=THREE.SRGBColorSpace;woven.anisotropy=8;
  }
  m.map=(woven||m.map).clone();m.map.userData.own=true;m.map.repeat.set(rx,ry);m.map.needsUpdate=true;m.bumpMap=m.map;m.bumpScale=.00028;m.roughness=.96;return m;
 }
 function tube(points,r,mat,name,closed=false,segments=96){const o=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,closed,'centripetal'),segments,r,8,closed),mat,name);if(/seam|welt/.test(name)){o.castShadow=false;o.receiveShadow=false;}return o;}
 function torus(r,t,mat,name){return mesh(new THREE.TorusGeometry(r,t,8,48),mat,name);}
 function fastener(g,p,n,m,r=.0055,name='Q1 recessed mounting fastener'){
  const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),n);
  for(const [radius,h,offset,mat,segments]of [[r+.0018,.0013,0,m.steel,40],[r,.0018,.0013,m.fastener,40],[r*.31,.00035,.0024,m.dark,6]]){
   const o=cyl(radius,radius,h,mat,segments);o.quaternion.copy(q);o.position.copy(p).addScaledVector(n,offset);o.name=name;g.add(o);
  }
 }
 function bellows(points,lengthFolds,mat,name){
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal'),N=lengthFolds*16,M=24,frames=curve.computeFrenetFrames(N,false),p=[],uv=[],idx=[];
  for(let j=0;j<=N;j++){
   const t=j/N,c=curve.getPointAt(t),fade=smooth(0,.04,t)*smooth(1,.96,t),r=.0064+.0026*fade*Math.pow(.5-.5*Math.cos(t*lengthFolds*Math.PI*2),.65);
   for(let i=0;i<=M;i++){const a=i/M*Math.PI*2,v=c.clone().addScaledVector(frames.normals[j],Math.cos(a)*r).addScaledVector(frames.binormals[j],Math.sin(a)*r);p.push(v.x,v.y,v.z);uv.push(i/M,t);if(i<M&&j<N){const k=j*(M+1)+i;idx.push(k,k+M+1,k+1,k+1,k+M+1,k+M+2);}}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return mesh(geo,mat,name);
 }
 function refineSurface(source){
  const a=source.attributes.position,out=[];
  function split(p,q,r,depth=0){const edges=[p.distanceToSquared(q),q.distanceToSquared(r),r.distanceToSquared(p)],longest=Math.max(...edges);if(longest<.0004||depth===9){for(const v of [p,q,r])out.push(v.x,v.y,v.z);return;}const k=edges.indexOf(longest);if(k===0){const m=p.clone().lerp(q,.5);split(p,m,r,depth+1);split(m,q,r,depth+1);}else if(k===1){const m=q.clone().lerp(r,.5);split(p,q,m,depth+1);split(p,m,r,depth+1);}else{const m=r.clone().lerp(p,.5);split(p,q,m,depth+1);split(m,q,r,depth+1);}}
  for(let i=0;i<a.count;i+=3)split(V(a.getX(i),a.getY(i),a.getZ(i)),V(a.getX(i+1),a.getY(i+1),a.getZ(i+1)),V(a.getX(i+2),a.getY(i+2),a.getZ(i+2)));
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(out,3));source.dispose();return geo;
 }
 function weldNormals(source){const p=source.attributes.position,map=new Map(),a=[],idx=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=[x,y,z].map(v=>Math.round(v*1e6)).join(',');if(!map.has(key)){map.set(key,map.size);a.push(x,y,z);}idx.push(map.get(key));}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.setIndex(idx);geo.computeVertexNormals();source.dispose();return geo;}
 function loft(rings,mat,name,caps=true){
  const n=rings[0].length,p=[],idx=[];for(const ring of rings)for(const q of ring)p.push(q.x,q.y,q.z);
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}
  if(caps){for(const [ring,reverse]of [[rings[0],true],[rings.at(-1),false]]){const off=p.length/3;for(const q of ring)p.push(q.x,q.y,q.z);for(let i=1;i<n-1;i++)idx.push(...(reverse?[off,off+i+1,off+i]:[off,off+i,off+i+1]));}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(geo,mat,name);
 }
 function outline(w,d){const s=new THREE.Shape(),x=w/2,z=d/2,f=.062,r=.038;s.moveTo(x-f,z);s.lineTo(-x+f,z);s.quadraticCurveTo(-x,z,-x,z-f);s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);s.lineTo(x,z-f);s.quadraticCurveTo(x,z,x-f,z);return s.getSpacedPoints(160).slice(0,-1).map(p=>V(p.x,0,p.y)).reverse();}
 function seat(g,s,c){
  const w=s.seatW,d=s.seatD,sh=s.seatH,edge=outline(w,d),rings=[];
  const rise=s.seatRise??.012;
  for(const [scale,y]of [[.90,-.078],[.965,-.073],[.994,-.054],[1,-.033],[.995,-.019],[.974,-.008]])rings.push(edge.map(p=>V(p.x*scale,sh+y+rise*(p.z*scale/d-.5),p.z*scale)));
  for(let j=0;j<20;j++){const k=.955*(1-j/20);rings.push(edge.map(p=>{const x=p.x*k,z=p.z*k,hollow=.008*Math.exp(-Math.pow(x/(w*.34),4)-Math.pow((z+.025)/(d*.33),4));return V(x,sh-.0015-hollow-.006*Math.pow(k,4)+rise*(z/d-.5),z);}));}
  const band=cloth(c.seat,16,2),top=cloth(c.seat,6,6),o=loft(rings,[band,top],'Q1 upholstered waterfall seat');
  const p=o.geometry.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(i<edge.length*6?(i%edge.length)/edge.length:p.getX(i)/w+.5,i<edge.length*6?(p.getY(i)-sh+.09)/.09:p.getZ(i)/d+.5);o.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const sideCount=5*edge.length*6,total=o.geometry.index.count;o.geometry.clearGroups();o.geometry.addGroup(0,sideCount,0);o.geometry.addGroup(sideCount,total-sideCount,1);g.add(o);
  const seamMat=std(new THREE.Color(c.seat).multiplyScalar(.72),.98),seam=edge.map(p=>V(p.x*1.0005,sh-.019+rise*(p.z*1.0005/d-.5),p.z*1.0005));
  g.add(tube(seam,.00065,seamMat,'Q1 seat perimeter stitched seam',true,240));
  for(const part of [o,g.getObjectByName('Q1 seat perimeter stitched seam')])part.position.y=.0052;
 }
 function back(w,h,face,rear){
  const g=new THREE.Group();g.name='Q1 continuous S back';const N=64,M=96;
  function p(u,v,offset=0){const y=v*h,r=v<.5?.027:.046,e=Math.min(y,h-y),q=Math.max(0,r-e),round=r-Math.sqrt(Math.max(0,r*r-q*q));const width=.965+.035*Math.sin(Math.PI*v);const lower=-.077*Math.exp(-Math.pow(v/.12,2)),lumbar=.065*Math.exp(-Math.pow((v-.27)/.18,2));return V(u*(w*width/2-round),y,-.023+lower+lumbar-.009*v+.017*u*u+offset);}
  for(const [mat,offset,rev,name]of [[face,0,false,'Q1 taut woven front'],[rear,-.017,true,'Q1 rear shell']]){
   const a=[],uv=[],idx=[];for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const v=p(i/N*2-1,j/M,offset);a.push(v.x,v.y,v.z);uv.push(i/N,j/M);if(i<N&&j<M){const k=j*(N+1)+i,t=[k,k+1,k+N+2,k,k+N+2,k+N+1];idx.push(...(rev?t.reverse():t));}}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();g.add(mesh(geo,mat,name));
  }
  const rim=[];for(let i=0;i<=N;i++)rim.push(p(i/N*2-1,0));for(let j=1;j<=M;j++)rim.push(p(1,j/M));for(let i=N-1;i>=0;i--)rim.push(p(i/N*2-1,1));for(let j=M-1;j>0;j--)rim.push(p(-1,j/M));g.add(loft([rim.map(v=>v.clone().add(V(0,0,-.017))),rim],rear,'Q1 narrow bound back edge',false));return g;
 }
 // Monotone cubic interpolation avoids shoulders/facets in the cushion outline.
 function profile(stops,t){let i=0;while(i<stops.length-2&&t>stops[i+1][0])i++;const [a,x]=stops[i],[b,y]=stops[i+1],u=THREE.MathUtils.clamp((t-a)/(b-a),0,1);const prev=stops[Math.max(0,i-1)],next=stops[Math.min(stops.length-1,i+2)];let m0=i===0?0:(y-prev[1])/(b-prev[0]),m1=i===stops.length-2?0:(next[1]-x)/(next[0]-a);if((y-x)*m0<0)m0=0;if((y-x)*m1<0)m1=0;return (2*u**3-3*u*u+1)*x+(u**3-2*u*u+u)*(b-a)*m0+(-2*u**3+3*u*u)*y+(u**3-u*u)*(b-a)*m1;}
 function headrest(s,c){
  const g=new THREE.Group();g.name='Q1 sculpted headrest';const w=s.headW,h=s.headH,N=64,M=64;
  const widths=[[0,.12],[.055,.46],[.17,.79],[.35,.97],[.68,1],[.9,.96],[1,.73]];
  function p(u,v,rear=false){const width=profile(widths,v),x=u*w/2*width,y=(v-.5)*h,r=h*.5136,z=-.030+Math.sqrt(Math.max(.000001,r*r-y*y))-.008*(v-.5)+.008*u*u;const thickness=.008+.022*Math.sin(Math.PI*v);return V(x,y,z-(rear?thickness:0));}
  const front=cloth(c.head||c.back,1.8,1.2),rear=std(new THREE.Color(c.head||c.back).multiplyScalar(.72),.85);
  for(const [mat,isRear,name]of [[front,false,'Q1 headrest shaped cushion'],[rear,true,'Q1 headrest rear crescent shell']]){const a=[],uv=[],idx=[];for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const q=p(i/N*2-1,j/M,isRear);a.push(q.x,q.y,q.z);uv.push(i/N,j/M);if(i<N&&j<M){const k=j*(N+1)+i,t=[k,k+1,k+N+2,k,k+N+2,k+N+1];idx.push(...(isRear?t.reverse():t));}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();g.add(mesh(geo,mat,name));}
  const perimeter=[];for(let i=0;i<=N;i++)perimeter.push([-1+i/N*2,0]);for(let j=1;j<=M;j++)perimeter.push([1,j/M]);for(let i=N-1;i>=0;i--)perimeter.push([-1+i/N*2,1]);for(let j=M-1;j>0;j--)perimeter.push([-1,j/M]);
  g.add(loft([perimeter.map(([u,v])=>p(u,v,true)),perimeter.map(([u,v])=>p(u,v,false))],rear,'Q1 headrest upholstered edge',false));g.add(tube(perimeter.map(([u,v])=>p(u,v,true).add(V(0,0,.0018))),.0008,rear,'Q1 headrest perimeter welt',true,240));return g;
 }
 function arm(side,sh,pan,m){
  const g=new THREE.Group();g.name='Q1 one-piece arm '+side;g.position.y=-.0035;const shape=new THREE.Shape();
  const mountDepth=-.104;
  const mountAcross=pan.geometry.boundingBox.max.x-.022;
  shape.moveTo(.143,sh+.200);shape.lineTo(-.103,sh+.200);
  shape.bezierCurveTo(-.136,sh+.200,-.149,sh+.190,-.153,sh+.160);
  shape.lineTo(-.205,sh-.020);
  shape.bezierCurveTo(-.216,sh-.057,-.201,sh-.068,-.179,sh-.068);
  shape.lineTo(-.071,sh-.068);shape.quadraticCurveTo(-.065,sh-.068,-.065,sh-.061);
  shape.lineTo(-.065,sh-.053);shape.quadraticCurveTo(-.065,sh-.047,-.071,sh-.047);
  shape.lineTo(-.158,sh-.047);
  shape.bezierCurveTo(-.175,sh-.047,-.180,sh-.034,-.175,sh-.012);
  shape.lineTo(-.117,sh+.150);
  shape.bezierCurveTo(-.110,sh+.180,-.099,sh+.185,-.078,sh+.185);
  shape.lineTo(.137,sh+.190);
  shape.bezierCurveTo(.150,sh+.190,.153,sh+.197,.143,sh+.200);shape.closePath();
  let geo=refineSurface(new THREE.ExtrudeGeometry(shape,{depth:.03,bevelEnabled:true,bevelSize:.0035,bevelThickness:.0035,bevelSegments:5,curveSegments:32}));const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
   const z=pos.getX(i),y=pos.getY(i),u=(pos.getZ(i)-.015)/.037,pad=smooth(sh+.15,sh+.188,y),low=smooth(sh+.16,sh-.04,y);
   const returnInward=smooth(-.176,mountDepth-.012,z)*smooth(sh-.030,sh-.048,y);
   const uprightAcross=THREE.MathUtils.lerp(.277,.2935,pad)-.009*low;
   const center=THREE.MathUtils.lerp(uprightAcross,mountAcross,returnInward);
   const padWidth=.078-.011*smooth(.035,.145,z);
   const width=THREE.MathUtils.lerp(THREE.MathUtils.lerp(.031,padWidth,pad),.054,returnInward);
   const postCenter=THREE.MathUtils.lerp(-.176,-.135,smooth(sh-.02,sh+.16,y)),dome=.0012*Math.max(0,1-Math.pow((z-postCenter)/.026,2))*(1-pad)*Math.sign(u)*smooth(.35,.5,Math.abs(u));
   pos.setXYZ(i,side*(center+u*width+dome*(1-returnInward)),y-.04*smooth(sh+.05,sh-.02,y)+.006*returnInward,z);
  }
  // Mapping (profile depth, height, extrusion) to (width, height, depth)
  // reverses the positive arm winding.
  if(side===1){for(let i=0;i<pos.count;i+=3)for(const attr of Object.values(geo.attributes))for(let k=0;k<attr.itemSize;k++){const a=(i+1)*attr.itemSize+k,b=(i+2)*attr.itemSize+k,t=attr.array[a];attr.array[a]=attr.array[b];attr.array[b]=t;}}
  geo=weldNormals(geo);g.add(mesh(geo,m.frame,'Q1 continuous moulded L arm'));

  // The moulded foot sweeps inboard to a dark flange on the seat pan.
  // The reference photos show the joint but hide the bolt pattern.
  const flange=box(.053,.010,.060,m.steel,.003);
  flange.name='Q1 seat-pan arm flange '+side;
  flange.position.set(side*mountAcross,sh-.088-pan.position.y,mountDepth-.008-pan.position.z);
  pan.add(flange);
  fastener(g,V(side*mountAcross,sh-.105,mountDepth),V(0,-1,0),m,.0048,'Q1 underside arm fastener');
  return g;
 }
 let baseGeometry;
 function baseMoulding(){if(baseGeometry)return baseGeometry.clone();const data=window.Q1_REFERENCE_PARTS?.base.find(p=>p.material===1);if(!data)return null;const decode=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(decode(data.position,Float32Array),3));geo.setAttribute('normal',new THREE.BufferAttribute(decode(data.normal,Float32Array),3));geo.setIndex(new THREE.BufferAttribute(decode(data.index,Uint32Array),1));const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,(p.getX(i)+.00145)*.94,p.getY(i), (p.getZ(i)-.05407)*.94);geo.computeVertexNormals();baseGeometry=geo;return geo.clone();}
 function caster(angle,m,i){
  const g=new THREE.Group();g.name='Q1 twin caster '+i;g.position.set(Math.sin(angle)*.294,0,Math.cos(angle)*.294);g.rotation.y=angle+(i%2?-.10:.08);
  const stem=cyl(.008,.008,.023,m.chrome,24);stem.position.y=.075;g.add(stem);
  const collar=cyl(.012,.012,.006,m.dark,32);collar.position.y=.070;g.add(collar);
  const fork=box(.027,.036,.038,m.dark,.007);fork.position.set(0,.054,-.002);g.add(fork);
  for(const k of [-1,1]){const wheel=cyl(.0315,.0315,.012,m.rubber,56);wheel.rotation.z=Math.PI/2;wheel.position.set(k*.011,.0315,.008);wheel.name='Q1 caster tyre';g.add(wheel);
   const rim=cyl(.025,.025,.0025,m.wheel,48);rim.rotation.z=Math.PI/2;rim.position.copy(wheel.position).add(V(k*.0072,0,0));rim.name='Q1 caster grey rim';g.add(rim);
   const cap=cyl(.0218,.0218,.0018,m.hub,48);cap.rotation.z=Math.PI/2;cap.position.copy(wheel.position).add(V(k*.0088,0,0));g.add(cap);
   const shoulder=torus(.0275,.0035,m.rubber,'Q1 rounded wheel shoulder');shoulder.rotation.y=Math.PI/2;shoulder.position.copy(wheel.position).add(V(k*.0052,0,0));g.add(shoulder);
  }return g;
 }
 function base(g,A,sh,m){const geo=baseMoulding();if(geo){const o=mesh(geo,m.base,'Q1 recentered moulded five-spoke base');o.rotation.y=Math.PI;g.add(o);}else{for(let i=0;i<5;i++){const a=i*2*Math.PI/5;g.add(rod(V(0,.163,0),V(Math.sin(a)*.302,.079,Math.cos(a)*.302),.018,m.base));}}
  for(let i=0;i<5;i++)g.add(caster(i*2*Math.PI/5,m,i));
  const lowerHousing=cyl(.0213,.0213,.143,m.dark,48);
  lowerHousing.position.y=.1055;lowerHousing.name='Q1 gas-lift housing below base';g.add(lowerHousing);
  const lowerLip=cyl(.0239,.0239,.008,m.dark,48);
  lowerLip.position.y=.1075;lowerLip.name='Q1 gas-lift lower lip';g.add(lowerLip);
  const sleeve=cyl(.023,.0245,.064,m.dark,48);sleeve.position.y=.205;sleeve.name='Q1 short gas-lift cover';g.add(sleeve);
  const collar=cyl(.025,.024,.005,m.dark,48);collar.position.y=.239;collar.name='Q1 gas-lift cover lip';g.add(collar);
  const top=sh-.093,gas=cyl(.014,.014,top-.242,m.piston,48);gas.position.y=(top+.242)/2;gas.name='Q1 exposed gas-lift piston';g.add(gas);
  anchor(g,A,'caster',V(Math.sin(2*Math.PI/5)*.302,.035,Math.cos(2*Math.PI/5)*.302),V(1,.3,.3));anchor(g,A,'base',V(0,.15,.19),V(0,1,1));
 }
 function fluted(r,h,mat,name,n=18){const rings=[];for(const [scale,y]of [[.91,-h/2],[1,-h/2+.004],[1,h/2-.004],[.91,h/2]]){const ring=[];for(let i=0;i<144;i++){const a=i/144*Math.PI*2,rad=r*scale-.0012*(.5+.5*Math.cos(a*n));ring.push(V(Math.cos(a)*rad,y,Math.sin(a)*rad));}rings.push(ring.reverse());}return loft(rings,mat,name);}
 function hardware(g,A,sh,m){
  const assembly=new THREE.Group();assembly.name='Q1 under-seat mechanism';g.add(assembly);g=assembly;
  const plate=box(.180,.012,.222,m.steel,.003);plate.name='Q1 pressed steel tilt housing';plate.position.set(0,sh-.087,-.009);g.add(plate);
  // Folded side walls, rather than a solid rectangular block below the cushion.
  for(const side of [-1,1]){
   const shape=new THREE.Shape();shape.moveTo(.112,sh-.083);shape.lineTo(-.118,sh-.083);shape.lineTo(-.118,sh-.100);shape.lineTo(-.074,sh-.117);shape.lineTo(.038,sh-.118);shape.quadraticCurveTo(.054,sh-.116,.063,sh-.105);shape.lineTo(.112,sh-.105);shape.closePath();
   const geo=new THREE.ExtrudeGeometry(shape,{depth:.003,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:3,curveSegments:12}),p=geo.attributes.position;
   for(let i=0;i<p.count;i++){const z=p.getX(i),y=p.getY(i),x=p.getZ(i);p.setXYZ(i,side*(.084+x),y,z);}
   if(side===1)for(let i=0;i<p.count;i+=3)for(const a of Object.values(geo.attributes))for(let k=0;k<a.itemSize;k++){const x=(i+1)*a.itemSize+k,y=(i+2)*a.itemSize+k,t=a.array[x];a.array[x]=a.array[y];a.array[y]=t;}
   geo.computeVertexNormals();g.add(mesh(geo,m.steel,'Q1 folded tilt-housing side plate'));
   for(const z of [-.075,.040])fastener(g,V(side*.089,sh-.098,z),V(side,0,0),m,.0045,'Q1 tilt-housing socket screw');
   for(const z of [-.084,.078])fastener(g,V(side*.067,sh-.094,z),V(0,-1,0),m,.005,'Q1 seat-pan mounting screw');
  }
  const saddle=box(.078,.014,.060,m.steel,.004);saddle.position.set(-.008,sh-.097,.065);saddle.rotation.x=-.10;saddle.name='Q1 tension spring mounting saddle';g.add(saddle);
  const knob=new THREE.Group();knob.name='Q1 tilt tension adjuster';knob.position.set(-.008,sh-.081,.065);knob.rotation.x=-.28;g.add(knob);
  const stem=cyl(.016,.018,.027,m.steel,48);stem.position.y=-.014;stem.name='Q1 tension adjuster neck';knob.add(stem);
  const gaiter=cyl(.0215,.0215,.036,m.gaiter,56);gaiter.position.y=-.047;knob.add(gaiter);
  for(let i=0;i<6;i++){const r=torus(.022,.0022,m.gaiter,'Q1 tension bellows fold');r.rotation.x=Math.PI/2;r.position.y=-.030-i*.006;knob.add(r);}
  const grip=fluted(.0295,.050,m.dark,'Q1 fluted tension handwheel',18);grip.position.y=-.087;knob.add(grip);
  const endCap=cyl(.0265,.0265,.002,m.dark,64);endCap.position.y=-.112;knob.add(endCap);
  const pivotBlock=box(.052,.041,.052,m.steel,.005);pivotBlock.position.set(.090,sh-.119,-.028);pivotBlock.name='Q1 locking-lever pivot bracket';g.add(pivotBlock);
  const hood=cyl(.020,.020,.039,m.dark,56);hood.rotation.z=Math.PI/2;hood.position.set(.113,sh-.123,-.027);hood.name='Q1 locking-lever round pivot cover';g.add(hood);
  fastener(g,V(.134,sh-.123,-.027),V(1,0,0),m,.004,'Q1 lever pivot centre screw');
  const root=V(.130,sh-.139,-.034),bootEnd=V(.190,sh-.190,-.075),end=V(.226,sh-.235,-.105);
  g.add(bellows([root,V(.155,sh-.156,-.046),V(.177,sh-.176,-.061),bootEnd],16,m.gaiter,'Q1 continuous corrugated lever boot'));
  const collar=rod(root.clone().add(V(-.007,.004,.002)),root,.010,m.gaiter,32);collar.name='Q1 rubber boot root collar';g.add(collar);
  const shaft=[bootEnd,V(.209,sh-.211,-.089),end];g.add(tube(shaft,.0034,m.steel,'Q1 exposed bent locking shaft',false,48));
  const paddleGroup=new THREE.Group();paddleGroup.name='Q1 locking lever paddle assembly';
  const outward=end.clone().sub(shaft[1]).normalize();paddleGroup.position.copy(end).addScaledVector(outward,.021);paddleGroup.quaternion.setFromUnitVectors(V(0,1,0),outward.clone().negate());paddleGroup.rotateY(.18);g.add(paddleGroup);
  const leaf=new THREE.Shape();leaf.moveTo(-.0035,.029);leaf.quadraticCurveTo(-.005,.020,-.011,.009);leaf.bezierCurveTo(-.017,-.003,-.017,-.017,-.011,-.025);leaf.quadraticCurveTo(-.003,-.032,.008,-.025);leaf.bezierCurveTo(.016,-.019,.014,-.005,.009,.008);leaf.quadraticCurveTo(.004,.021,.0035,.029);leaf.closePath();
  paddleGroup.add(mesh(new THREE.ExtrudeGeometry(leaf,{depth:.006,bevelEnabled:true,bevelSize:.0016,bevelThickness:.0016,bevelSegments:5,curveSegments:24}),m.dark,'Q1 swept spoon-shaped locking paddle'));
  // Very shallow moulded tilt symbol, visible only in the hardware close-up.
  const icon=[];for(let i=0;i<=30;i++){const a=.35+i/30*5.1;icon.push(V(Math.cos(a)*.0045,Math.sin(a)*.0045-.008,.0079));}
  const embossed=tube(icon,.00025,m.emboss,'Q1 moulded paddle tilt symbol',false,40);embossed.castShadow=false;paddleGroup.add(embossed);
  g.add(tube([V(-.055,sh-.099,.025),V(-.172,sh-.101,.035),V(-.220,sh-.098,.055)],.0030,m.steel,'Q1 height adjustment lever',false,32));
  const tab=box(.028,.006,.020,m.dark,.0025);tab.position.set(-.224,sh-.098,.055);tab.rotation.z=.18;tab.name='Q1 upturned height-lever thumb tab';g.add(tab);
  const lip=box(.008,.010,.018,m.dark,.003);lip.position.set(-.238,sh-.094,.055);lip.rotation.z=.18;g.add(lip);
  const rear=fluted(.021,.011,m.dark,'Q1 rear tilt stop dial',12);rear.position.set(0,sh-.102,-.224);g.add(rear);
  anchor(g,A,'mech',paddleGroup.position.clone(),V(1,0,.5));
 }
 return function buildQ1(s,c){
  const group=new THREE.Group(),A={},sh=s.seatH;group.name='Q1 dimensioned model';
  const m={frame:std(c.frame,.49),base:std(c.base,.53),dark:std('#232426',.75),steel:std('#2b2d30',.67,.24),piston:std('#3d3f41',.28,.72),gaiter:std('#252729',.94),fastener:std('#9a927e',.46,.65),emboss:std('#383a3c',.86),rubber:std('#2b2d30',.94),wheel:std('#747779',.68),hub:std('#484a4d',.80),chrome:std('#a9abad',.25,.85)};
  const baseGroup=new THREE.Group();baseGroup.name='Q1 base assembly';base(baseGroup,A,sh,m);
  group.add(baseGroup);baseGroup.rotation.y=s.baseRotation??.42;
  seat(group,s,c);
  const pan=box(s.seatW*.88,.015,s.seatD*.87,m.dark,.006);pan.position.set(0,sh-.079,-.01);pan.name='Q1 recessed seat pan';group.add(pan);
  pan.geometry.computeBoundingBox();
  anchor(group,A,'seat',V(.1,sh-.004,.1),V(0,1,.3));
  const backGroup=back(s.back.w,s.back.h,cloth(c.back,2.6,3.7),std('#33343b',.89));backGroup.position.set(0,sh+s.backOffset,s.backZ);backGroup.rotation.x=-s.recline;group.add(backGroup);
  anchor(backGroup,A,'back',V(-.10,s.back.h*.65,.015),V(0,0,1));anchor(backGroup,A,'lumbar',V(.085,s.back.h*.30,.05),V(0,0,1));
  const bracket=box(.077,.026,.17,m.dark,.005);bracket.position.set(0,sh-.084,-.177);bracket.name='Q1 back-to-seat steel bracket';group.add(bracket);
  const spine=tube([V(0,-.015,-.104),V(0,.10,-.051),V(0,.20,-.008),V(0,.29,-.035)],.013,m.dark,'Q1 rear lumbar mounting rib',false,48);backGroup.add(spine);
  const head=headrest(s,c);head.position.set(0,s.back.h+s.headGap+s.headH/2,s.headZ);head.rotation.x=s.headTilt;backGroup.add(head);
  // Height belongs to the Q1 drawing, rather than a perspective-photo fit.
  group.updateMatrixWorld(true);const hb=new THREE.Box3().setFromObject(head,true);head.position.y+=((s.overallH??sh+.73)-hb.max.y)/Math.cos(s.recline);
  const sleeve=box(.041,.159,.019,m.frame,.004);sleeve.position.set(0,s.back.h-.065,-.066);sleeve.name='Q1 telescopic headrest sleeve';backGroup.add(sleeve);
  const hp=head.position,points=[V(0,s.back.h-.13,-.065),V(0,hp.y-.026,-.065),V(0,hp.y-.008,-.045),V(0,hp.y-.008,hp.z-.012)];
  for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],delta=b.clone().sub(a),strip=box(.025,delta.length()+.006,.007,m.frame,.0025);strip.position.copy(a).add(b).multiplyScalar(.5);strip.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());strip.name='Q1 bent flat headrest support';backGroup.add(strip);}
  const pivot=cyl(.014,.014,.039,m.dark,40);pivot.rotation.z=Math.PI/2;pivot.position.set(0,hp.y-.008,hp.z-.008);pivot.name='Q1 headrest angle pivot';backGroup.add(pivot);
  for(const side of [-1,1]){const cap=cyl(.005,.005,.0025,m.wheel,32);cap.rotation.z=Math.PI/2;cap.position.copy(pivot.position).add(V(side*.021,0,0));backGroup.add(cap);}
  anchor(head,A,'headrest',V(.055,.012,.036),V(0,.15,1));
  const arms=new THREE.Group();arms.name='Q1 curved arm assembly';for(const side of [-1,1])arms.add(arm(side,sh,pan,m));group.add(arms);
  anchor(group,A,'arm',V(.294,sh+.20,.06),V(.3,1,.3));hardware(group,A,sh,m);
  group.userData.productFamily='q';group.userData.dimensions={overallWidth:.665,bodyDepth:.542,seatWidth:.487,seatDepth:.485,seatHeight:sh,height:s.overallH,armRise:.200};return {group,A};
 };
};

