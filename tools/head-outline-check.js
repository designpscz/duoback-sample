/* Diagnostic only: compare the actual projected 3D mesh with the boundary
 * measured from the supplied photograph. No photograph is altered.
 */
window.installHeadOutlineCheck = function({THREE,group,camera,render,reference}) {
  document.querySelector('#headOutline').innerHTML='<path id="referencePath" fill="none" stroke="#e24848" stroke-width="1.2"/><path id="modelPath" fill="none" stroke="#118fbc" stroke-width="1.2" stroke-dasharray="3 2"/>';
  const head=group.getObjectByName('Q1 sculpted headrest');
  const rows=reference.rows.map(r=>({...r,y:r.y*742/reference.height}));
  function boundary() {
    const range=rows.map(()=>[Infinity,-Infinity]);head.updateWorldMatrix(true,true);camera.updateMatrixWorld();
    head.traverse(object=>{
      if(!object.geometry)return;
      const geometry=object.geometry,positions=geometry.attributes.position,index=geometry.index,screen=[];
      for(let i=0;i<positions.count;i++){
        const p=new THREE.Vector3().fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld).project(camera);
        screen.push([(p.x+1)*257,(1-p.y)*371]);
      }
      const count=index?index.count:positions.count;
      for(let i=0;i<count;i+=3){
        const points=[0,1,2].map(k=>screen[index?index.getX(i+k):i+k]);
        const minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1]));
        for(let j=0;j<rows.length;j++){
          const y=rows[j].y;if(y<minY||y>maxY)continue;
          for(let k=0;k<3;k++){
            const a=points[k],b=points[(k+1)%3];
            if(Math.abs(a[1]-b[1])<1e-8||y<Math.min(a[1],b[1])||y>Math.max(a[1],b[1]))continue;
            const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);range[j][0]=Math.min(range[j][0],x);range[j][1]=Math.max(range[j][1],x);
          }
        }
      }
    });
    return range;
  }
  function errors(range) {
    const differences=[];
    for(let i=0;i<rows.length;i++){
      if(!range[i].every(Number.isFinite)){differences.push(30,30);continue;}
      differences.push(range[i][0]-rows[i].left,range[i][1]-rows[i].right);
    }
    return {mean:differences.reduce((a,v)=>a+Math.abs(v),0)/differences.length,rms:Math.sqrt(differences.reduce((a,v)=>a+v*v,0)/differences.length),max:Math.max(...differences.map(Math.abs))};
  }
  function path(ranges) {
    const left=[],right=[];for(let i=0;i<rows.length;i++)if(ranges[i].every(Number.isFinite)){left.push([ranges[i][0],rows[i].y]);right.push([ranges[i][1],rows[i].y]);}
    return [...left,...right.reverse()].map((p,i)=>(i?'L':'M')+p.map(v=>v.toFixed(2)).join(' ')).join(' ')+'Z';
  }
  const initial={x:head.position.x,y:head.position.y,sx:head.scale.x,sy:head.scale.y,roll:head.rotation.z,pitch:head.rotation.x,yaw:head.rotation.y};
  function set(p){head.position.x=p.x;head.position.y=p.y;head.scale.x=p.sx;head.scale.y=p.sy;head.rotation.z=p.roll;head.rotation.x=p.pitch;head.rotation.y=p.yaw;head.updateMatrixWorld(true);}
  function update(){
    const range=boundary(),e=errors(range);
    document.querySelector('#outlineError').textContent='사진에서 추출한 목받침 양옆 윤곽: 평균 '+e.mean.toFixed(1)+' px / 최대 '+e.max.toFixed(1)+' px 차이 (34개 높이 비교)';
    document.querySelector('#referencePath').setAttribute('d',path(rows.map(r=>[r.left,r.right])));
    document.querySelector('#modelPath').setAttribute('d',path(range));
    document.querySelector('#headCalibration').textContent=JSON.stringify({position:head.position.toArray(),scale:head.scale.toArray(),rotation:[head.rotation.x,head.rotation.y,head.rotation.z],error:e});
    return e.rms;
  }
  // Fit only the headrest's small pose/scale adjustments. It remains a closed
  // 3D cushion with a rear wall; the photograph is not used as a billboard.
  document.querySelector('#fitHead').onclick=async()=>{
    const p={...initial},limits={x:[-.035,.035],y:[initial.y-.03,initial.y+.03],sx:[.88,1.12],sy:[.88,1.12],roll:[-.18,.18],pitch:[-.1,.25],yaw:[-.2,.25]};
    const steps={x:.006,y:.006,sx:.03,sy:.03,roll:.025,pitch:.04,yaw:.04};
    let best=update();
    for(let pass=0;pass<5;pass++){
      for(let round=0;round<3;round++)for(const key of Object.keys(steps)){
        const start=p[key];let winner=start;
        for(const direction of [-1,1]){
          p[key]=Math.max(limits[key][0],Math.min(limits[key][1],start+direction*steps[key]));set(p);
          const score=errors(boundary()).rms;
          if(score<best){best=score;winner=p[key];}
        }
        p[key]=winner;set(p);
      }
      for(const key of Object.keys(steps))steps[key]*=.5;
      document.querySelector('#outlineError').textContent='윤곽 비교 중…';await new Promise(resolve=>setTimeout(resolve,0));
    }
    render();update();
  };
  update();return {update};
};
