// Read the supplied PNG without altering it. The crop only limits analysis;
// it does not change or generate the product photograph.
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
const root=path.resolve(__dirname,'..'),png=fs.readFileSync(path.join(root,'images/q1-reference.png'));
const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
if(png[24]!==8||png[25]!==6||png[28]!==0)throw Error('Expected non-interlaced RGBA8 PNG');
let offset=8;const chunks=[];
while(offset<png.length){const n=png.readUInt32BE(offset),type=png.toString('ascii',offset+4,offset+8);if(type==='IDAT')chunks.push(png.subarray(offset+8,offset+8+n));offset+=12+n;}
const raw=zlib.inflateSync(Buffer.concat(chunks)),stride=width*4,pixels=Buffer.alloc(stride*height);
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
for(let y=0;y<height;y++){
 const filter=raw[y*(stride+1)];
 for(let x=0;x<stride;x++){
  const a=x>=4?pixels[y*stride+x-4]:0,b=y?pixels[(y-1)*stride+x]:0,c=y&&x>=4?pixels[(y-1)*stride+x-4]:0;
  const correction=[0,a,b,(a+b)>>1,paeth(a,b,c)][filter];
  pixels[y*stride+x]=(raw[y*(stride+1)+1+x]+correction)&255;
 }
}
const rows=[];
for(let y=2;y<=68;y+=2){
 const runs=[];let start=null;
 for(let x=260;x<=395;x++){
  const i=(y*width+x)*4,brightness=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
  const inside=brightness<214;
  if(inside&&start===null)start=x;
  if((!inside||x===395)&&start!==null){runs.push([start,inside?x:x-1]);start=null;}
 }
 const interior=runs.filter(r=>r[0]>260&&r[1]<395).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
 if(interior.length){const left=interior[0][0],right=Math.max(...interior.filter(r=>r[0]>=left).map(r=>r[1]));if(right-left>12)rows.push({y,left,right});}
}
const data={source:'User-supplied Q1 photograph',width,height,threshold:214,rows};
fs.writeFileSync(path.join(root,'assets/q1-head-reference.js'),'window.Q1_HEAD_REFERENCE = '+JSON.stringify(data)+';\n');
console.log(JSON.stringify(data));
