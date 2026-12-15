// Original parametric architecture study. Units metres, Y up, origin at portal floor.
import * as T from 'three';
import * as MikkTSpace from 'three/addons/libs/mikktspace.module.js';
await MikkTSpace.ready;
import { mergeGeometries, mergeVertices, computeMikkTSpaceTangents } from 'three/addons/utils/BufferGeometryUtils.js';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import crypto from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url)),assetDir=path.join(root,'assets/qy-gate-v02');fs.mkdirSync(assetDir,{recursive:true});
const mats=['stone','wood','roof','metal','endgrain'],buckets=mats.map(()=>[]),parts=[];
// A chamfered solid: 6 broad faces, 12 edge bevels and 8 corner triangles.
// Purposeful edge topology replaces the previous over-tessellated rounded boxes.
function chamferBox(w,h,d,b){
 const half=[w/2,h/2,d/2],inner=half.map(v=>v-b),verts=[],indices=[];
 function face(points,normal){
  const vs=points.map(p=>new T.Vector3(...p)),cross=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0]));
  if(cross.dot(new T.Vector3(...normal))<0)points.reverse();const at=verts.length/3;for(const p of points)verts.push(...p);
  for(let i=1;i<points.length-1;i++)indices.push(at,at+i,at+i+1);
 }
 for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
  const other=[0,1,2].filter(a=>a!==axis),points=[];
  for(const [u,v]of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0];p[axis]=half[axis]*sign;p[other[0]]=inner[other[0]]*u;p[other[1]]=inner[other[1]]*v;points.push(p);}
  const n=[0,0,0];n[axis]=sign;face(points,n);
 }
 for(const [a,baxis]of [[0,1],[0,2],[1,2]])for(const sa of [-1,1])for(const sb of [-1,1]){
  const k=3-a-baxis,points=[];
  for(const [end,outer]of [[-1,0],[-1,1],[1,1],[1,0]]){const p=[0,0,0];p[a]=sa*(outer?inner[a]:half[a]);p[baxis]=sb*(outer?half[baxis]:inner[baxis]);p[k]=end*inner[k];points.push(p);}
  const n=[0,0,0];n[a]=sa;n[baxis]=sb;face(points,n);
 }
 for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
  const signs=[sx,sy,sz],points=[];for(let a=0;a<3;a++)points.push(signs.map((sign,k)=>sign*(k===a?half[k]:inner[k])));face(points,signs);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Array(verts.length/3*2).fill(0),2));return g;
}
const fract=v=>v-Math.floor(v),salt=(x,y,z)=>fract(Math.sin(x*23.17+y*7.43+z*12.13)*43127.19);
function add(geo,mat,name,pos=[0,0,0],rotation=[0,0,0]){
 const endAxis=geo.userData.endgrainAxis??(name==='wood-column'?1:null);
 const matrix=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rotation)),new T.Vector3(1,1,1));
 // Separate only planar end faces, preserving per-face UVs and material semantics.
 const raw=geo.index?geo.toNonIndexed():geo,groups=new Map();
 for(let i=0;i<raw.attributes.position.count;i+=3){
  const cut=mat===1&&endAxis!==null&&[0,1,2].every(j=>Math.abs(raw.attributes.normal.array[(i+j)*3+endAxis])>.99),m=cut?4:mat;
  if(!groups.has(m))groups.set(m,{position:[],normal:[],uv:[]});const group=groups.get(m);
  for(const attr of ['position','normal','uv'])for(let j=0;j<3;j++)for(let k=0;k<raw.attributes[attr].itemSize;k++)group[attr].push(raw.attributes[attr].array[(i+j)*raw.attributes[attr].itemSize+k]);
 }
 for(const [m,data]of groups){const g=new T.BufferGeometry();for(const attr of ['position','normal','uv'])g.setAttribute(attr,new T.Float32BufferAttribute(data[attr],attr==='uv'?2:3));g.applyMatrix4(matrix);g.computeBoundingBox();parts.push({name:name+(m===4?'-cut-end':''),material:mats[m],bounds:[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()]});buckets[m].push(g);}
}
function box(name,w,h,d,x,y,z,mat=1,bevel=.035,rotation=[0,0,0]){
 const g=bevel?chamferBox(w,h,d,Math.min(bevel,w/5,h/5,d/5)):new T.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,dimensions=[w,h,d];
 const long=dimensions.indexOf(Math.max(...dimensions)),offsetU=salt(x,y,z)*5.7,offsetV=salt(z,x,y)*4.3;
 if(mat===1)g.userData.endgrainAxis=long;
 for(let i=0;i<p.count;i++){
  const normal=[n.getX(i),n.getY(i),n.getZ(i)],position=[p.getX(i),p.getY(i),p.getZ(i)],axis=normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs))),others=[0,1,2].filter(v=>v!==axis);
  const va=mat===1&&axis!==long?long:others[1],ua=others.find(v=>v!==va);
  // Nondegenerate face projection, metre-based grain, deterministic per-piece phase.
  const end=mat===1&&axis===long;
  uv.setXY(i,end?position[ua]/dimensions[ua]+.5:position[ua]/(mat===1?.85:1.7)+offsetU,end?position[va]/dimensions[va]+.5:position[va]/(mat===1?3.6:1.7)+offsetV);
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
  box('recessed-mortar-bed',5.16,1.67,.58,side*7.1,1.25,z,0,0);
  for(let row=0;row<4;row++){
   const bounds=row%2?[-2.6,-1.95,-.65,.65,1.95,2.6]:[-2.6,-1.3,0,1.3,2.6];
   for(let col=0;col<bounds.length-1;col++)box('end-wall-ashlar',bounds[col+1]-bounds[col]-.018,.405,.65,side*7.1+(bounds[col]+bounds[col+1])/2,.615+row*.426,z,0,.012);
  }
  box('wall-cap',5.35,.22,.82,side*7.1,2.17,z,0,.04);
 }
 // Panelled flank bays, recessed between actual columns rather than solid slabs.
 for(const z of [-4.18,4.18]){
  box('wood-panel-frame',4.9,2.55,.2,side*7.05,3.52,z);
  for(let i=0;i<6;i++)box('recessed-panel',.68,2.14,.13,side*7.05-1.9+i*.76,3.52,z+(z>0?.14:-.14),1,.012);
 }
 for(const x of [side*4.48,side*9.43])for(const z of [-4.16,0,4.16]){
  add(new T.CylinderGeometry(.38,.45,.55,10),0,'stone-column-shoe',[x,.675,z]);
  add(new T.CylinderGeometry(.23,.29,4.3,24),1,'wood-column',[x,2.825,z]);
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
// Thick, hollow semicircular mouths at the last cover tile on both eaves.
const rim=new T.Shape();rim.absarc(0,0,.078,0,Math.PI,false);rim.lineTo(-.051,0);rim.absarc(0,0,.051,Math.PI,0,true);rim.closePath();
for(const side of [-1,1])for(let row=0;row<59;row++){
 const x=-10.44+row*.36,z=side*5.58,g=new T.ExtrudeGeometry(rim,{depth:.025,bevelEnabled:false,curveSegments:4,steps:1});
 add(g,2,'thick-hollow-tile-mouth',[x,roofY(x,z)+.028,z],[0,side<0?Math.PI:0,0]);
}
// Gable-edge timber now follows the curved roof rather than leaving a thin open sheet.
for(const x of [-10.5,10.5])for(let i=0;i<24;i++){
 const z0=-5.55+i*11.1/24,z1=z0+11.1/24,y0=roofY(x,z0)-.1,y1=roofY(x,z1)-.1;
 box('curved-bargeboard',.17,.21,Math.hypot(y1-y0,z1-z0)+.012,x,(y0+y1)/2,(z0+z1)/2,1,0,[Math.atan2(-(y1-y0),z1-z0),0,0]);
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
const gltf={asset:{version:'2.0',generator:'Arena original parametric gate study v0.2'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],scene:0,scenes:[{nodes:[0]}],nodes:[{name:'qy_gate_original_v02',mesh:0,scale:[1/2048,1/2048,1/2048],extras:{designFootprint:[20,10],portalClearance:[8,5],origin:'portal floor centre',role:'standalone original study, not final asset acceptance'}}],meshes:[{name:'gate-study',primitives:[]}],materials:[],textures:[],images:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],buffers:[],bufferViews:[],accessors:[]};
function texture(filename){const bytes=fs.readFileSync(path.join(root,'art-source/qy-gate-v02/textures',filename));const image=gltf.images.push({uri:'data:image/png;base64,'+bytes.toString('base64')})-1;return gltf.textures.push({sampler:0,source:image})-1;}
for(const name of mats){
 if(name==='metal'){gltf.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[.26,.22,.14,1],metallicFactor:.75,roughnessFactor:.6}});continue;}
 const color=texture(name+'-color.png'),normal=texture(name+'-normal.png'),rough=texture(name+'-rough.png');
 gltf.materials.push({name,pbrMetallicRoughness:{baseColorTexture:{index:color},metallicRoughnessTexture:{index:rough},metallicFactor:0,roughnessFactor:1},normalTexture:{index:normal,scale:.65},doubleSided:name==='roof'});
}
function accessor(values,components,type,isIndex=false,semantic=null){
 const quantized=semantic==='POSITION'||semantic==='NORMAL'||semantic==='TANGENT',packedComponents=quantized&&components===3?4:components;
 const encoded=quantized?values.map(v=>Math.round(v*(semantic==='POSITION'?2048:32767))):values;
 if(quantized&&encoded.some(v=>v< -32767||v>32767))throw new Error('quantization range overflow');
 const packed=[];for(let i=0;i<encoded.length;i+=components){packed.push(...encoded.slice(i,i+components));if(packedComponents>components)packed.push(0);}
 const array=isIndex?new Uint16Array(packed):quantized?new Int16Array(packed):new Float32Array(packed),bytes=Buffer.from(array.buffer),bi=gltf.buffers.push({byteLength:bytes.length,uri:'data:application/octet-stream;base64,'+bytes.toString('base64')})-1;
 const view={buffer:bi,byteOffset:0,byteLength:bytes.length,target:isIndex?34963:34962};if(quantized&&components===3)view.byteStride=8;
 const vi=gltf.bufferViews.push(view)-1,item={bufferView:vi,componentType:isIndex?5123:quantized?5122:5126,count:values.length/components,type};
 if(semantic==='NORMAL'||semantic==='TANGENT')item.normalized=true;
 if(semantic==='POSITION'){item.min=[];item.max=[];for(let j=0;j<3;j++){const v=encoded.filter((_,i)=>i%3===j);item.min.push(Math.min(...v));item.max.push(Math.max(...v));}}
 return gltf.accessors.push(item)-1;
}
let degenerateUvTriangles=0;
for(let material=0;material<buckets.length;material++){
 const raw=mergeGeometries(buckets[material].map(g=>g.index?g.toNonIndexed():g),false),uvs=raw.attributes.uv;
 for(let i=0;i<uvs.count;i+=3){const du1=uvs.getX(i+1)-uvs.getX(i),dv1=uvs.getY(i+1)-uvs.getY(i),du2=uvs.getX(i+2)-uvs.getX(i),dv2=uvs.getY(i+2)-uvs.getY(i);if(Math.abs(du1*dv2-du2*dv1)<1e-10)degenerateUvTriangles++;}
 const merged=mergeVertices(computeMikkTSpaceTangents(raw,MikkTSpace,true),1e-5),a=merged.attributes;
 let map=new Map(),p=[],n=[],uv=[],t=[],indices=[];
 const flush=()=>{if(!indices.length)return;gltf.meshes[0].primitives.push({attributes:{POSITION:accessor(p,3,'VEC3',false,'POSITION'),NORMAL:accessor(n,3,'VEC3',false,'NORMAL'),...(material===3?{}:{TEXCOORD_0:accessor(uv,2,'VEC2'),TANGENT:accessor(t,4,'VEC4',false,'TANGENT')})},indices:accessor(indices,1,'SCALAR',true),material,mode:4});map=new Map();p=[];n=[];uv=[];t=[];indices=[];};
 for(let i=0;i<merged.index.count;i+=3){
  const tri=[merged.index.getX(i),merged.index.getX(i+1),merged.index.getX(i+2)];
  if(map.size+tri.filter(v=>!map.has(v)).length>3500)flush();
  for(const old of tri){if(!map.has(old)){map.set(old,map.size);p.push(a.position.getX(old),a.position.getY(old),a.position.getZ(old));n.push(a.normal.getX(old),a.normal.getY(old),a.normal.getZ(old));uv.push(a.uv.getX(old),a.uv.getY(old));t.push(a.tangent.getX(old),a.tangent.getY(old),a.tangent.getZ(old),a.tangent.getW(old));}indices.push(map.get(old));}
 }flush();
}
if(degenerateUvTriangles)throw new Error('Degenerate UV triangles: '+degenerateUvTriangles);
// Independently valid material components keep each archived text file bounded.
// The combined glTF and GLB remain the exchange deliverables; all use the same geometry.
const componentNames=[];
for(let mi=0;mi<mats.length;mi++){
 const component=structuredClone(gltf),selected=gltf.meshes[0].primitives.filter(p=>p.material===mi),accessorMap=new Map(),bufferViewMap=new Map(),bufferMap=new Map();
 component.accessors=[];component.bufferViews=[];component.buffers=[];
 function copyAccessor(ai){
  if(accessorMap.has(ai))return accessorMap.get(ai);const a=structuredClone(gltf.accessors[ai]),oldView=a.bufferView;
  if(!bufferViewMap.has(oldView)){const v=structuredClone(gltf.bufferViews[oldView]),oldBuffer=v.buffer;if(!bufferMap.has(oldBuffer)){bufferMap.set(oldBuffer,component.buffers.length);component.buffers.push(structuredClone(gltf.buffers[oldBuffer]));}v.buffer=bufferMap.get(oldBuffer);bufferViewMap.set(oldView,component.bufferViews.length);component.bufferViews.push(v);}
  a.bufferView=bufferViewMap.get(oldView);const next=component.accessors.length;accessorMap.set(ai,next);component.accessors.push(a);return next;
 }
 component.meshes[0].primitives=selected.map(p=>({...p,material:0,indices:copyAccessor(p.indices),attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,a])=>[k,copyAccessor(a)]))}));
 component.materials=[structuredClone(gltf.materials[mi])];component.textures=[];component.images=[];const tm=new Map();
 for(const info of [component.materials[0].pbrMetallicRoughness.baseColorTexture,component.materials[0].pbrMetallicRoughness.metallicRoughnessTexture,component.materials[0].normalTexture].filter(Boolean)){
  const old=info.index;if(!tm.has(old)){const t=structuredClone(gltf.textures[old]);component.images.push(structuredClone(gltf.images[t.source]));t.source=component.images.length-1;tm.set(old,component.textures.length);component.textures.push(t);}info.index=tm.get(old);
 }
 if(!component.textures.length){delete component.samplers;delete component.textures;delete component.images;}
 component.nodes[0].name+='_'+mats[mi];const filename='part-'+mats[mi]+'.gltf';componentNames.push(filename);fs.writeFileSync(path.join(assetDir,filename),JSON.stringify(component,null,2)+'\n');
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
const report={revision:'original-gate-v0.2',status:'original_study_not_final_visual_acceptance',provenance:'Original equations/geometry and seeded procedural maps; no external model/photo/reference texture downloaded',triangles:triangleCount,primitives:gltf.meshes[0].primitives.length,materials:gltf.materials.length,textureImages:gltf.images.length,tangentBasis:'explicit MikkTSpace, signed normalized SHORT',quantization:{extension:'KHR_mesh_quantization',positionStepM:1/2048,maxPositionRoundingErrorM:Math.sqrt(3)/4096},degenerateUvTriangles,bounds:[...bounds.min.toArray(),...bounds.max.toArray()].map(v=>Math.round(v*2048)/2048),designFootprint:[20,10],portal:[8,5],portalIntrusions:belowClearance,parts:parts.length,assembly:componentNames,files:Object.fromEntries(['original-gate.gltf','original-gate.glb',...componentNames].map(name=>{const b=fs.readFileSync(path.join(assetDir,name));return [name,{bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}];}))};
fs.writeFileSync(path.join(assetDir,'asset-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
