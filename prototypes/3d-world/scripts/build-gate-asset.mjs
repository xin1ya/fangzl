// Original parametric architecture study. Units metres, Y up, origin at portal floor.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import crypto from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url)),assetDir=path.join(root,'assets/qy-gate-v01');fs.mkdirSync(assetDir,{recursive:true});
const mats=['stone','wood','roof','metal'],buckets=mats.map(()=>[]),parts=[];
function add(geo,mat,name,pos=[0,0,0],rotation=[0,0,0]){
 const matrix=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rotation)),new T.Vector3(1,1,1));geo.applyMatrix4(matrix);geo.computeBoundingBox();
 parts.push({name,material:mats[mat],bounds:[...geo.boundingBox.min.toArray(),...geo.boundingBox.max.toArray()]});buckets[mat].push(geo);
}
function box(name,w,h,d,x,y,z,mat=1,bevel=.035,rotation=[0,0,0]){
 const g=bevel?new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,w/5,h/5,d/5)):new T.BoxGeometry(w,h,d);
 // Wood fibers follow the longest axis; stone uses world-scale mapping per face.
 const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  let u,v;if(mat===1){v=(w>=h&&w>=d?p.getX(i):h>=d?p.getY(i):p.getZ(i))/2;u=Math.abs(n.getZ(i))>.5?p.getY(i)*2:p.getZ(i)*2;}
  else{u=Math.abs(n.getY(i))>.5?p.getX(i)/2:Math.abs(n.getX(i))>.5?p.getZ(i)/2:p.getX(i)/2;v=Math.abs(n.getY(i))>.5?p.getZ(i)/2:p.getY(i)/2;}
  uv.setXY(i,u,v);
 }
 add(g,mat,name,[x,y,z],rotation);
}
// Two masonry flanks leave the centre eight metres entirely open below y=5.
for(const side of [-1,1]){
 box('plinth',5.8,.4,9.8,side*7.05,.2,0,0,.06);
 for(let row=0;row<4;row++)for(let z=-4.2;z<4.5;z+=1.4){
  box('side-masonry-course',.7,.43,1.36,side*9.55,.65+row*.45,z,0,.025);
 }
 for(const z of [-4.45,4.45]){
  box('end-masonry',5.2,1.7,.65,side*7.1,1.25,z,0,.04);
  box('wall-cap',5.35,.22,.82,side*7.1,2.17,z,0,.04);
 }
 // Panelled flank bays, recessed between actual columns rather than solid slabs.
 for(const z of [-4.18,4.18]){
  box('wood-panel-frame',4.9,2.55,.2,side*7.05,3.52,z);
  for(let i=0;i<6;i++)box('recessed-panel',.68,2.14,.13,side*7.05-1.9+i*.76,3.52,z+(z>0?.14:-.14),1,.012);
 }
 for(const x of [side*4.48,side*9.43])for(const z of [-4.16,0,4.16]){
  add(new T.CylinderGeometry(.38,.45,.55,10),0,'stone-column-shoe',[x,.675,z]);
  add(new T.CylinderGeometry(.23,.29,4.3,12),1,'wood-column',[x,2.825,z]);
  box('column-cap',.65,.27,.65,x,5.10,z,1,.03);
 }
 for(const x of [side*4.48,side*9.43])box('longitudinal-tie',.4,.48,9.5,x,5.44,0);
 // Dougong-inspired layered bearing blocks, a study rather than archaeological reconstruction.
 for(const x of [side*4.48,side*9.43])for(const z of [-4.16,4.16])for(let i=0;i<3;i++){
  box('bracket-bearing',.72+i*.27,.18,.48+i*.24,x,5.72+i*.2,z,1,.018);
 }
}
for(const z of [-4.1,0,4.1])box('portal-crossbeam',19.5,.48,.52,0,5.45,z,1,.04);
for(const z of [-4.45,4.45])box('painted-frieze',19.4,.48,.26,0,6.05,z,1,.025);
for(const side of [-1,1])box('blank-plaque',3.2,.72,.18,0,6.12,side*4.64,1,.03);
// Subtle metal band details; no invented text or borrowed motif textures.
for(const z of [-4.79,4.79])for(const x of [-1.55,1.55])box('plaque-band',.075,.67,.025,x,6.12,z,3,.005);
function roofY(x,z){const t=Math.abs(z)/5.6;return 8.65-2.45*t+.65*t**4+.34*(Math.abs(x)/10.6)**10*t**4;}
function gridGeo(points,nu,nv){
 const p=[],uv=[],idx=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...points(i/nu,j/nv));uv.push(i/nu,j/nv);}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
// Two slopes, curved roof bed plus physical half-round cover tiles.
for(const side of [-1,1]){
 const roof=gridGeo((u,v)=>{const x=-10.6+21.2*u,z=side*5.6*v;return [x,roofY(x,z),z];},40,12);
 if(side<0){const idx=roof.index;for(let i=0;i<idx.count;i+=3){const a=idx.getX(i);idx.setX(i,idx.getX(i+2));idx.setX(i+2,a);}roof.computeVertexNormals();}
 add(roof,2,'curved-roof-bed');
 for(let row=0;row<59;row++)for(let piece=0;piece<11;piece++){
  const center=-10.44+row*.36;
  const tile=gridGeo((u,v)=>{const angle=u*Math.PI,x=center+Math.cos(angle)*.075,z=side*(.10+piece*.50+.48*v);return [x,roofY(x,z)+Math.sin(angle)*.075+.02+.008*v,z];},4,1);
  // Orient outward; normals are checked after export as part of the study.
  if(side>0){const idx=tile.index;for(let i=0;i<idx.count;i+=3){const a=idx.getX(i);idx.setX(i,idx.getX(i+2));idx.setX(i+2,a);}tile.computeVertexNormals();}
  add(tile,2,'individual-cover-tile');
 }
 // Eave fascia follows the corner upturn, not a straight dark box.
 for(let i=0;i<40;i++){
  const x=-10.6+(i+.5)*21.2/40,z=side*5.54;
  box('eave-fascia',21.2/40+.01,.15,.18,x,roofY(x,z)-.1,z,1,0);
 }
}
box('ridge-support',21.2,.22,.34,0,8.68,0,2,.07);
for(let i=0;i<42;i++){
 const g=new T.CylinderGeometry(.19,.19,.49,8,1,false,0,Math.PI);g.rotateZ(Math.PI/2);
 add(g,2,'ridge-cap',[-10.25+i*.5,8.78,0]);
}
// Load-bearing visual connections: posts, purlins and curved segmented rafters.
// This is an architectural game study, not a structural-engineering design.
for(const z of [-4.1,-2.05,0,2.05,4.1]){
 box('roof-purlin',19.7,.3,.3,0,roofY(0,z)-.27,z,1,0);
 for(const x of [-9.43,-4.48,4.48,9.43]){
  const bottom=5.67,top=roofY(0,z)-.37;box('roof-support-post',.32,top-bottom,.32,x,(top+bottom)/2,z,1,0);
 }
}
for(const x of [-9.4,-7,-4.48,-2.2,0,2.2,4.48,7,9.4])for(let i=0;i<24;i++){
 const z0=-5.55+i*11.1/24,z1=z0+11.1/24,y0=roofY(x,z0)-.2,y1=roofY(x,z1)-.2;
 box('roof-rafter',.18,.2,Math.hypot(y1-y0,z1-z0)+.018,x,(y0+y1)/2,(z0+z1)/2,1,0,[Math.atan2(-(y1-y0),z1-z0),0,0]);
}
// Standards-based glTF writer; small buffers keep every text line below MCP read limits.
const gltf={asset:{version:'2.0',generator:'Arena original parametric gate study v0.1'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'qy_gate_original_v01',mesh:0,extras:{designFootprint:[20,10],portalClearance:[8,5],origin:'portal floor centre',role:'standalone original study, not final asset acceptance'}}],meshes:[{name:'gate-study',primitives:[]}],materials:[],textures:[],images:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],buffers:[],bufferViews:[],accessors:[]};
function texture(filename){const bytes=fs.readFileSync(path.join(root,'art-source/qy-gate-v01/textures',filename));const image=gltf.images.push({uri:'data:image/png;base64,'+bytes.toString('base64')})-1;return gltf.textures.push({sampler:0,source:image})-1;}
for(const name of mats){
 if(name==='metal'){gltf.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[.26,.22,.14,1],metallicFactor:.75,roughnessFactor:.6}});continue;}
 const color=texture(name+'-color.png'),normal=texture(name+'-normal.png'),rough=texture(name+'-rough.png');
 gltf.materials.push({name,pbrMetallicRoughness:{baseColorTexture:{index:color},metallicRoughnessTexture:{index:rough},metallicFactor:0,roughnessFactor:1},normalTexture:{index:normal,scale:.65},doubleSided:name==='roof'});
}
function accessor(values,components,type,isIndex=false){
 const array=isIndex?new Uint16Array(values):new Float32Array(values),bytes=Buffer.from(array.buffer),bi=gltf.buffers.push({byteLength:bytes.length,uri:'data:application/octet-stream;base64,'+bytes.toString('base64')})-1;
 const view=gltf.bufferViews.push({buffer:bi,byteOffset:0,byteLength:bytes.length,target:isIndex?34963:34962})-1;
 const item={bufferView:view,componentType:isIndex?5123:5126,count:values.length/components,type};
 if(type==='VEC3'&&!isIndex){item.min=[];item.max=[];for(let j=0;j<3;j++){const v=values.filter((_,i)=>i%3===j);item.min.push(Math.min(...v));item.max.push(Math.max(...v));}}
 return gltf.accessors.push(item)-1;
}
for(let material=0;material<buckets.length;material++){
 const merged=mergeVertices(mergeGeometries(buckets[material].map(g=>g.index?g.toNonIndexed():g),false),1e-5),a=merged.attributes;
 let map=new Map(),p=[],n=[],uv=[],indices=[];
 const flush=()=>{if(!indices.length)return;gltf.meshes[0].primitives.push({attributes:{POSITION:accessor(p,3,'VEC3'),NORMAL:accessor(n,3,'VEC3'),TEXCOORD_0:accessor(uv,2,'VEC2')},indices:accessor(indices,1,'SCALAR',true),material,mode:4});map=new Map();p=[];n=[];uv=[];indices=[];};
 for(let i=0;i<merged.index.count;i+=3){
  const tri=[merged.index.getX(i),merged.index.getX(i+1),merged.index.getX(i+2)];
  if(map.size+tri.filter(v=>!map.has(v)).length>1500)flush();
  for(const old of tri){if(!map.has(old)){map.set(old,map.size);p.push(a.position.getX(old),a.position.getY(old),a.position.getZ(old));n.push(a.normal.getX(old),a.normal.getY(old),a.normal.getZ(old));uv.push(a.uv.getX(old),a.uv.getY(old));}indices.push(map.get(old));}
 }flush();
}
// A binary GLB of the same model is emitted for local exchange/download.
const binary=structuredClone(gltf),chunks=[];let offset=0;
function push(data){const aligned=(data.length+3)&~3,out=Buffer.alloc(aligned);data.copy(out);chunks.push(out);const at=offset;offset+=aligned;return at;}
for(let i=0;i<binary.buffers.length;i++){
 const data=Buffer.from(binary.buffers[i].uri.split(',')[1],'base64'),at=push(data);
 for(const v of binary.bufferViews.filter(v=>v.buffer===i)){v.buffer=0;v.byteOffset=(v.byteOffset||0)+at;}
}
for(const image of binary.images){const data=Buffer.from(image.uri.split(',')[1],'base64'),at=push(data);delete image.uri;image.mimeType='image/png';image.bufferView=binary.bufferViews.push({buffer:0,byteOffset:at,byteLength:data.length})-1;}
binary.buffers=[{byteLength:offset}];const bin=Buffer.concat(chunks),jsonRaw=Buffer.from(JSON.stringify(binary)),jsonChunk=Buffer.alloc((jsonRaw.length+3)&~3,0x20);jsonRaw.copy(jsonChunk);const header=Buffer.alloc(12);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+jsonChunk.length+8+bin.length,8);const jhead=Buffer.alloc(8);jhead.writeUInt32LE(jsonChunk.length);jhead.writeUInt32LE(0x4e4f534a,4);const bhead=Buffer.alloc(8);bhead.writeUInt32LE(bin.length);bhead.writeUInt32LE(0x004e4942,4);
fs.writeFileSync(path.join(assetDir,'original-gate.gltf'),JSON.stringify(gltf,null,2)+'\n');fs.writeFileSync(path.join(assetDir,'original-gate.glb'),Buffer.concat([header,jhead,jsonChunk,bhead,bin]));
const triangleCount=gltf.meshes[0].primitives.reduce((n,p)=>n+gltf.accessors[p.indices].count/3,0),bounds=new T.Box3();for(const b of buckets)for(const g of b){g.computeBoundingBox();bounds.union(g.boundingBox);}
const belowClearance=parts.filter(p=>p.bounds[1]<5-1e-5&&p.bounds[0]<4-1e-5&&p.bounds[3]>-4+1e-5&&p.bounds[2]<5&&p.bounds[5]>-5);
const report={revision:'original-gate-v0.1',status:'original_study_not_final_visual_acceptance',provenance:'Original equations/geometry and seeded procedural maps; no external model/photo/reference texture downloaded',triangles:triangleCount,primitives:gltf.meshes[0].primitives.length,materials:gltf.materials.length,textureImages:gltf.images.length,bounds:[...bounds.min.toArray(),...bounds.max.toArray()],designFootprint:[20,10],portal:[8,5],portalIntrusions:belowClearance,parts:parts.length,files:Object.fromEntries(['original-gate.gltf','original-gate.glb'].map(name=>{const b=fs.readFileSync(path.join(assetDir,name));return [name,{bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}];}))};
fs.writeFileSync(path.join(assetDir,'asset-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
