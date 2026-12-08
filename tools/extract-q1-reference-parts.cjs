// Extract only the headrest and floor-base geometry for visual comparison.
// The full Q1 Supreme is a different product and is not substituted for Q1.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),data=fs.readFileSync(path.join(root,'assets/models/q1-supreme-reference.glb'));
const jsonLength=data.readUInt32LE(12),gltf=JSON.parse(data.toString('utf8',20,20+jsonLength));
const binaryStart=20+jsonLength+8;
function accessor(id){
 const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],bytes={5121:1,5123:2,5125:4,5126:4}[a.componentType],offset=binaryStart+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*bytes;
 const values=[];for(let i=0;i<a.count;i++)for(let j=0;j<size;j++){const at=offset+i*stride+j*bytes;values.push(a.componentType===5126?data.readFloatLE(at):a.componentType===5125?data.readUInt32LE(at):a.componentType===5123?data.readUInt16LE(at):data.readUInt8(at));}return values;
}
function encode(values,Type){const typed=new Type(values);return Buffer.from(typed.buffer).toString('base64');}
function primitive(p,select,head=false,mode='base'){
 const positions=accessor(p.attributes.POSITION),normals=accessor(p.attributes.NORMAL),uv=accessor(p.attributes.TEXCOORD_0),indices=accessor(p.indices),map=new Map(),out={position:[],normal:[],uv:[],index:[]};
 for(let i=0;i<indices.length;i+=3){const tri=indices.slice(i,i+3);if(!select(tri.map(v=>positions.slice(v*3,v*3+3))))continue;
  for(const old of tri){if(!map.has(old)){
   const id=map.size;map.set(old,id);let [x,y,z]=positions.slice(old*3,old*3+3);
   if(head){x=(x+1.2626953125)/263.271484375;y=(y-1075.8547973632812)/159.5145263671875;z=(z+301.6962890625)/147.177734375;}
   else if(mode==='arm'){x*=.001*.8;y=y*.001+.08;z*=.001;}
   else if(mode==='pad'){x*=.001*.8;y=.69+(y*.001-.610741455078125)*.5;z*=.001;}
   else{x*=.001*.94;y*=.001;z*=.001*.94;}
   out.position.push(x,y,z);out.normal.push(...normals.slice(old*3,old*3+3));out.uv.push(...uv.slice(old*2,old*2+2));
  }out.index.push(map.get(old));}
 }
 return {position:encode(out.position,Float32Array),normal:encode(out.normal,Float32Array),uv:encode(out.uv,Float32Array),index:encode(out.index,Uint32Array),vertices:map.size,triangles:out.index.length/3};
}
const primitives=gltf.meshes[0].primitives;
const head=primitive(primitives[0],()=>true,true);
const base=[1,2,3].map(i=>({material:i,...primitive(primitives[i],tri=>Math.max(...tri.map(p=>p[1]))<205&&(i===1||Math.max(...tri.map(p=>Math.hypot(p[0],p[2])))>90))}));
const arms=[{material:1,...primitive(primitives[1],tri=>tri.every(p=>Math.abs(p[0])>260&&p[1]>300&&p[1]<650),false,'arm')},{material:3,...primitive(primitives[3],tri=>tri.every(p=>p[1]>500),false,'pad')}];
const result={source:'https://cylinder.archisketch.com/?id=YPEwIIA9BED00399D9C40F5&mode=3d',sourceProduct:'Q1SP-HDA-MW',head,base,arms};
fs.writeFileSync(path.join(root,'assets/q1-reference-parts.js'),'window.Q1_REFERENCE_PARTS = '+JSON.stringify(result)+';\n');
console.log(JSON.stringify({head:{vertices:head.vertices,triangles:head.triangles},base:base.map(p=>({material:p.material,vertices:p.vertices,triangles:p.triangles})),arms:arms.map(p=>({material:p.material,vertices:p.vertices,triangles:p.triangles}))}));
