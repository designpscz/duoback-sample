// Injected into the studio module by render-q1-detail.cjs; no product UI changes.
{
const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const ease5 = t => t*t*t*(t*(6*t-15)+10);
const HEIGHT_LABEL_OFFSET_Y = -8;
const mix5 = (a,b,k) => a.map((v,i) => v+(b[i]-v)*k);
const cam5 = ([deg,r,y,ty,tz]) => ({ dist:r*Math.cos(deg*Math.PI/180), z:tz+r*Math.sin(deg*Math.PI/180), y,ty,tz });
const config = {
  height:{W:1200,H:900,key:'headY',max:50,sheen:.6,wide:[48,2.95,1.12,.82,-.08],close:[56,1.65,1.18,1.04,-.2],T:[18,34,6,46,26,46,24,34,12],labelTiming:{fadeInStart:52,fadeOutStart:188,fadeFrames:16}},
  angle:{W:1200,H:900,key:'headA',max:70,sheen:.33,wide:[22,2.95,1.06,.82,-.1],close:[9,1.45,1.12,1.07,-.19],T:[18,34,6,42,24,42,24,34,12]},
  tilt:{W:1600,H:900,key:'tilt',max:18,sheen:.33,camera:{dist:3.6,z:1.3,y:.8,ty:.62,tz:-.05,fov:23.6},T:[16,68,26,68,26]}
};
const panel = document.createElement('section');
panel.style.cssText='position:fixed;inset:12px auto auto 12px;z-index:10000;background:#fff;padding:14px;border:1px solid #aaa;font:14px/1.5 system-ui;max-width:440px';
panel.innerHTML='<strong>Q1 detail video renderer · production model</strong><p id="render-status">Loading production model…</p><button id="render-previews">Render previews</button> <button id="render-all">Render all videos</button>';
document.body.append(panel);
const status=panel.querySelector('#render-status');
let busy=false, fontMetrics, heightAxis;
function line(ctx, pts) { ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke(); }
function arrow(ctx,tip,from,length,width) {
  const dx=tip[0]-from[0],dy=tip[1]-from[1],l=Math.hypot(dx,dy),u=[dx/l,dy/l],b=[tip[0]-u[0]*length,tip[1]-u[1]*length];
  ctx.beginPath();ctx.moveTo(...tip);ctx.lineTo(b[0]-u[1]*width,b[1]+u[0]*width);ctx.lineTo(b[0]+u[1]*width,b[1]-u[0]*width);ctx.closePath();ctx.fill();return b;
}
function layer(w,h,draw) { const c=make(w,h),x=c.getContext('2d');x.strokeStyle=x.fillStyle='#fff';x.lineWidth=4;x.textBaseline='middle';x.textAlign='center';draw(x);return c; }
function background(c) {
  const b=make(c.W,c.H),x=b.getContext('2d'),px=c.key==='tilt'?.68:.5;
  const g=x.createRadialGradient(c.W*px,c.H*.45,0,c.W*px,c.H*.45,c.W*.75);
  g.addColorStop(0,'#243b5a');g.addColorStop(1,c.key==='tilt'?'#0b131f':'#0f1928');x.fillStyle=g;x.fillRect(0,0,c.W,c.H);
  const n=make(256,256),nx=n.getContext('2d'),d=nx.createImageData(256,256);let seed=11;
  for(let i=0;i<d.data.length;i+=4){seed=seed*16807%2147483647;d.data[i]=d.data[i+1]=d.data[i+2]=seed/2147483647*255;d.data[i+3]=5;}
  nx.putImageData(d,0,0);x.fillStyle=x.createPattern(n,'repeat');x.fillRect(0,0,c.W,c.H);return b;
}
function viewCamera(c,zoom) {
  const o=c.camera||cam5(mix5(c.wide,c.close,zoom)),cam=new THREE.PerspectiveCamera(o.fov||19.2,c.W/c.H,.01,60);
  cam.position.set((c.key==='tilt'?1:-1)*o.dist,o.y,o.z);cam.lookAt(0,o.ty,o.tz);cam.updateMatrixWorld();return cam;
}
function project(c,v,dx=0) { const p=v.clone().project(viewCamera(c,1));return [(p.x+1)*c.W/2+dx,(1-p.y)*c.H/2]; }
function markings(c) {
  if(c.key==='headY') {
    let cushion;model.traverse(o=>{if(o.isMesh&&glbName(o.name)===glbName('Headrest | sculpted black front and wrapped sides'))cushion=o;});
    if(!cushion)throw Error('Headrest cushion is required to center the height label');
    const centerAt=value=>{model.userData.setPose({headA:20,headY:value,tilt:0});model.updateMatrixWorld(true);return project(c,new THREE.Box3().setFromObject(cushion,true).getCenter(new THREE.Vector3()));};
    heightAxis={from:centerAt(0),to:centerAt(50)};
    const ax=y=>[heightAxis.from[0]+(y-heightAxis.from[1])*(heightAxis.to[0]-heightAxis.from[0])/(heightAxis.to[1]-heightAxis.from[1]),y];
    return layer(c.W,c.H,x=>{x.lineWidth=5;const t=ax(84),b=ax(437);line(x,[arrow(x,t,ax(200),30,16),ax(260)]);line(x,[ax(300),arrow(x,b,ax(300),30,16)]);});
  }
  if(c.key==='headA') return layer(c.W,c.H,x=>{
    const center=[515,347],radius=267,at=a=>[center[0]+radius*Math.cos(a*Math.PI/180),center[1]+radius*Math.sin(a*Math.PI/180)];
    // Preserve the previous curved angle indicator and its interruption at 70°.
    const stroke=(a,b)=>line(x,Array.from({length:65},(_,i)=>at(a+(b-a)*i/64)));
    stroke(-64,-38);stroke(-18,6);arrow(x,at(-64),at(-56),30,15);arrow(x,at(6),at(-2),30,15);
    x.font='600 54px Pretendard, Arial';x.fillText('70°',750,224);
  });
  const D=Math.PI/180,E=[.362,-.29],P=(t,r)=>project(c,new THREE.Vector3(0,E[0]+r*Math.sin(t*D),E[1]+r*Math.cos(t*D)),272);
  return layer(c.W,c.H,x=>{
    const o=P(0,0);x.fillStyle='rgba(150,190,240,.17)';x.beginPath();x.moveTo(...o);for(let t=0;t<=109;t+=.5)x.lineTo(...P(t,.6));x.closePath();x.fill();
    x.lineWidth=3.5;for(const [t,r] of [[0,.93],[7,.93],[91,.93],[109,.95]]){const e=P(t,r),g=x.createLinearGradient(...o,...e);g.addColorStop(0,'rgba(205,225,250,1)');g.addColorStop(.6,'rgba(205,225,250,.85)');g.addColorStop(1,'rgba(205,225,250,.15)');x.strokeStyle=g;line(x,[o,e]);}
    x.fillStyle='#fff';x.font='600 50px Pretendard, Arial';let m=P(98.6,.87);x.fillText('18°',...m);x.font='600 44px Pretendard, Arial';m=P(3.5,.83);x.fillText('7°',m[0],m[1]+2);
  });
}
function heightLabel(canvas,value,alpha) {
  if(alpha<=0)return;
  const x=canvas.getContext('2d'),dy=(heightAxis.to[1]-heightAxis.from[1])*value,dx=(heightAxis.to[0]-heightAxis.from[0])*value;
  const ax=y=>[heightAxis.from[0]+(y-heightAxis.from[1])*(heightAxis.to[0]-heightAxis.from[0])/(heightAxis.to[1]-heightAxis.from[1]),y];
  x.save();x.globalAlpha=alpha;x.translate(dx,dy+HEIGHT_LABEL_OFFSET_Y);x.strokeStyle=x.fillStyle='#0f2f5f';x.lineWidth=5;x.lineCap='round';x.textAlign='center';x.textBaseline='alphabetic';x.font='700 50px Pretendard, Arial';
  const metrics=x.measureText('50mm'),center=heightAxis.from[1],baseline=center+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
  const top=baseline-metrics.actualBoundingBoxAscent,bottom=baseline+metrics.actualBoundingBoxDescent,gap=12,halfStroke=2.5;
  x.fillText('50mm',ax(center)[0],baseline);
  const a=top-gap-halfStroke,b=bottom+gap+halfStroke;
  line(x,[ax(a-16),ax(a)]);line(x,[ax(b),ax(b+16)]);
  fontMetrics={inkTop:top+HEIGHT_LABEL_OFFSET_Y,inkBottom:bottom+HEIGHT_LABEL_OFFSET_Y,topGap:gap,bottomGap:gap,strokeLength:16,offsetYPx:HEIGHT_LABEL_OFFSET_Y,axis:heightAxis};x.restore();
}
function timeline(c) {
  const f=[],add=(n,zoom,value,back=false)=>{for(let i=1;i<=n;i++)f.push({zoom:zoom(i/n),value:value(i/n),back});},zero=()=>0,one=()=>1,T=c.T;
  if(c.key==='tilt'){add(T[0],one,zero);add(T[1],one,ease5);add(T[2],one,one);add(T[3],one,t=>1-ease5(t),true);add(T[4],one,zero,true);}
  else{add(T[0],zero,zero);add(T[1],ease5,zero);add(T[2],one,zero);add(T[3],one,ease5);add(T[4],one,one);add(T[5],one,t=>1-ease5(t),true);add(T[6],one,zero,true);add(T[7],t=>1-ease5(t),zero);add(T[8],zero,zero);}
  return f;
}
function annotationOpacity(c,index,frame) {
  if(c.key==='headY') {
    // Match the original video: reveal after the camera reaches its close
    // view, then fade away before the camera pulls back. Zoom opacity made
    // the fixed close-view label float over the backrest during the approach.
    const {fadeInStart,fadeOutStart,fadeFrames}=c.labelTiming,number=index+1;
    const clamp=t=>Math.max(0,Math.min(1,t));
    return ease5(clamp((number-fadeInStart)/fadeFrames))*(1-ease5(clamp((number-fadeOutStart)/fadeFrames)));
  }
  return c.key==='tilt'?1:Math.min(1,frame.zoom*2);
}
function look(c) {
  model.traverse(o=>{for(const m of [].concat(o.material||[])){if(/seat fabric/i.test(m.name)){m.userData.captureEnv??=m.envMapIntensity;m.envMapIntensity=m.userData.captureEnv*1.8;}if(/open-knit/i.test(m.name)){m.userData.captureSheen??=m.sheen;m.sheen=m.userData.captureSheen*c.sheen;}}});
}
async function cut(c,frame) {
  model.rotation.y=0;model.userData.setPose({headA:20,headY:0,tilt:0,[c.key]:c.max*frame.value});model.updateMatrixWorld(true);
  ground.visible=contact.visible=false;if(dimGroup)dimGroup.visible=false;
  renderer.setPixelRatio(1);renderer.setSize(c.W*2,c.H*2,false);renderer.render(scene,viewCamera(c,frame.zoom));
  const canvas=make(c.W,c.H);canvas.getContext('2d').drawImage(renderer.domElement,c.key==='tilt'?272:0,0,c.W,c.H);
  return createImageBitmap(canvas);
}
function compose(bg,annotation,current,ghosts,alpha) {
  const c=make(bg.width,bg.height),x=c.getContext('2d');x.drawImage(bg,0,0);x.globalAlpha=alpha;x.drawImage(annotation,0,0);x.globalAlpha=1;
  if(ghosts.length){const ghost=make(c.width,c.height),g=ghost.getContext('2d');for(const [im,opacity]of ghosts){g.globalAlpha=opacity;g.drawImage(im,0,0);}g.globalAlpha=1;g.globalCompositeOperation='destination-out';for(let i=0;i<3;i++)g.drawImage(current,0,0);x.drawImage(ghost,0,0);}
  x.drawImage(current,0,0);return c;
}
async function save(canvas,name) {
  const response=await fetch('/__frame?name='+encodeURIComponent(name),{method:'POST',body:await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))});
  if(!response.ok)throw Error('Frame save failed: '+name);
}
async function run(previews) {
  if(busy)return;busy=true;panel.querySelectorAll('button').forEach(b=>b.disabled=true);
  try {
    while(!model?.userData.setPose)await new Promise(requestAnimationFrame);
    const seams=[];model.traverse(o=>{if(o.userData?.q1FrontEndStitching===7)seams.push(o.name);});
    if(seams.length!==6)throw Error('Expected six approved stitching/piping meshes, found '+seams.length);
    window.__Q1_CAPTURING=true;intro=tween=poseAnim=null;
    await Promise.all([document.fonts.load('700 50px Pretendard','50mm'),document.fonts.load('600 54px Pretendard','70°18°7°')]);
    const clips=Object.fromEntries(Object.entries(config).map(([name,c])=>[name,{width:c.W,height:c.H,fps:30,frames:timeline(c).length}]));
    const only=new URLSearchParams(location.search).get('clip');
    for(const [name,c]of Object.entries(config)){
      if(only&&name!==only)continue;
      look(c);const bg=background(c),annotation=markings(c),frames=timeline(c),cache=new Map();
      const image=async frame=>{const key=frame.zoom.toFixed(6)+','+frame.value.toFixed(6);if(!cache.has(key))cache.set(key,await cut(c,frame));return cache.get(key);};
      const chosen=previews?[{index:0,frame:{zoom:1,value:0}},{index:1,frame:{zoom:1,value:1}}]:frames.map((frame,index)=>({frame,index}));
      for(const {frame,index}of chosen){
        status.textContent=name+' · '+(index+1)+' / '+(previews?2:frames.length);
        const current=await image(frame),ghosts=[];
        if(frame.back)for(const [back,opacity]of [[20,.04],[15,.07],[10,.10],[5,.145]]){
          const previous=frames[Math.max(0,index-back)];if(previous.zoom===frame.zoom&&Math.abs(previous.value-frame.value)>.001)ghosts.push([await image(previous),opacity]);
        }
        const alpha=previews?1:annotationOpacity(c,index,frame),canvas=compose(bg,annotation,current,ghosts,alpha);
        if(c.key==='headY')heightLabel(canvas,frame.value,alpha);
        await save(canvas,previews?'preview/'+name+'-'+index+'.png':name+'/f'+String(index).padStart(4,'0')+'.png');
      }
      for(const bitmap of cache.values())bitmap.close();clips[name]={width:c.W,height:c.H,fps:30,frames:frames.length};
    }
    if(!previews)await fetch('/__complete',{method:'POST',body:JSON.stringify({clips,seams,heightLabel:fontMetrics?{...fontMetrics,timing:config.height.labelTiming}:undefined})});
    status.textContent=previews?'Previews ready':'All 686 frames ready';
  }catch(error){status.textContent='ERROR: '+error.stack;console.error(error);}
  finally{busy=false;window.__Q1_CAPTURING=false;ground.visible=contact.visible=true;model?.userData.setPose(state.pose);resize();panel.querySelectorAll('button').forEach(b=>b.disabled=false);}
}
panel.querySelector('#render-previews').onclick=()=>run(true);
panel.querySelector('#render-all').onclick=()=>run(false);
status.textContent='Ready · approved Q1 stitched model';
}
