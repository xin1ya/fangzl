// Original v0.3 is read-only. Offline simplification only, never a runtime dependency.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {MeshoptSimplifier as simplifier} from 'meshoptimizer';
import {fileURLToPath}from'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),source=path.join(root,'assets/qy-gate-v03'),dest=path.join(root,'assets/qy-gate-runtime');fs.mkdirSync(dest,{recursive:true});
const original=JSON.parse(fs.readFileSync(path.join(source,'asset-report.json'))),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),files={};
export function accessor(g,id){const a=g.accessors[id],v=g.bufferViews[a.bufferView],b=Buffer.from(g.buffers[v.buffer].uri.split(',')[1],'base64'),n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],size={5122:2,5123:2,5126:4}[a.componentType],stride=v.byteStride||size*n,values=[];for(let i=0;i<a.count;i++)for(let k=0;k<n;k++){const p=(v.byteOffset||0)+(a.byteOffset||0)+i*stride+k*size;values.push(a.componentType===5126?b.readFloatLE(p):a.componentType===5122?b.readInt16LE(p):b.readUInt16LE(p));}return {a,n,size,values};}
function reject(indices,pos,uv){for(let i=0;i<indices.length;i+=3){const [a,b,c]=[0,1,2].map(k=>indices[i+k]);const u=[0,1,2].map(k=>pos[b*3+k]-pos[a*3+k]),v=[0,1,2].map(k=>pos[c*3+k]-pos[a*3+k]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-9)return true;if(uv&&Math.abs((uv[b*2]-uv[a*2])*(uv[c*2+1]-uv[a*2+1])-(uv[c*2]-uv[a*2])*(uv[b*2+1]-uv[a*2+1]))<1e-10)return true;}return false;}
function save(name,g){const data=Buffer.from(JSON.stringify(g,null,2)+'\n');fs.writeFileSync(path.join(dest,name),data);files[name]={bytes:data.length,sha256:hash(data)};}
await simplifier.ready;
const priorReduced=new Map();
const report={schema:'gate-runtime-study-v1',sourceRevision:original.revision,sourceHashes:Object.fromEntries(original.assembly.map(n=>[n,hash(fs.readFileSync(path.join(source,n)))])),policy:'Keep original v0.3 unchanged; source vertices only, preserve attribute discontinuities and primitive extrema, no pruning of whole decorative components; no texture compression.',levels:{},bounds:original.bounds,materials:6,textureImages:12,levelsAreProposals:true};
for(const [level,ratio,error]of[['L1',.55,.02],['L2',.25,.065]]){
 let triangles=0,vertices=0,maxError=0,fallbacks=0,primitives=0;const assembly=[];
 for(const name of original.assembly){
  const src=JSON.parse(fs.readFileSync(path.join(source,name))),out=structuredClone(src),binary=[];let bytes=0;out.accessors=[];out.bufferViews=[];out.buffers=[];
  function put(values,n,type,normalized,target){const size=type===5126?4:2,packed=(n===3&&size===2)?4:n,stride=packed*size,b=Buffer.alloc(values.length/n*stride);values.forEach((v,i)=>{const at=Math.floor(i/n)*stride+(i%n)*size;type===5126?b.writeFloatLE(v,at):type===5122?b.writeInt16LE(v,at):b.writeUInt16LE(v,at);});const bi=out.buffers.push({byteLength:b.length,uri:'data:application/octet-stream;base64,'+b.toString('base64')})-1;const desc={buffer:bi,byteOffset:0,byteLength:b.length,target};if(packed!==n)desc.byteStride=stride;const view=out.bufferViews.push(desc)-1;const a={bufferView:view,componentType:type,count:values.length/n,type:{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[n]};if(normalized)a.normalized=true;if(n===3&&type===5122&&!normalized){a.min=[];a.max=[];for(let k=0;k<n;k++){const col=values.filter((_,i)=>i%n===k);a.min.push(Math.min(...col));a.max.push(Math.max(...col));}}return out.accessors.push(a)-1;}
  out.meshes[0].primitives=src.meshes[0].primitives.map((p,primitiveIndex)=>{
   const attrs=Object.fromEntries(Object.entries(p.attributes).map(([k,id])=>[k,accessor(src,id)])),points=attrs.POSITION.values.map((v,i)=>v*src.nodes[0].scale[i%3]),pos=new Float32Array(points),idx=new Uint32Array(accessor(src,p.indices).values),norm=attrs.NORMAL,uv=attrs.TEXCOORD_0?.values;
   const count=pos.length/3,locks=new Uint8Array(count),attribute=new Float32Array(count*5);const min=[0,1,2].map(k=>Math.min(...points.filter((_,i)=>i%3===k))),max=[0,1,2].map(k=>Math.max(...points.filter((_,i)=>i%3===k)));
   for(let i=0;i<count;i++){for(let k=0;k<3;k++){attribute[i*5+k]=norm.values[i*3+k]/32767;if(pos[i*3+k]===min[k]||pos[i*3+k]===max[k])locks[i]=1;}attribute[i*5+3]=uv?.[i*2]||0;attribute[i*5+4]=uv?.[i*2+1]||0;}
   let [reduced,achieved]=simplifier.simplifyWithAttributes(idx,pos,3,attribute,5,[.01,.01,.01,.001,.001],locks,Math.floor(idx.length*ratio/3)*3,error,['ErrorAbsolute']);
   const key=name+':'+primitiveIndex;
   if(reject(reduced,pos,uv)){[reduced,achieved]=priorReduced.get(key)||[idx,0];fallbacks++;}
   if(level==='L2'&&priorReduced.has(key)&&reduced.length>priorReduced.get(key)[0].length)[reduced,achieved]=priorReduced.get(key);
   if(level==='L1')priorReduced.set(key,[reduced,achieved]);
   maxError=Math.max(maxError,achieved);const used=[...new Set(reduced)],remap=new Map(used.map((v,i)=>[v,i])),np={...p,attributes:{}};
   for(const [key,d]of Object.entries(attrs)){const v=used.flatMap(i=>d.values.slice(i*d.n,i*d.n+d.n));np.attributes[key]=put(v,d.n,d.a.componentType,d.a.normalized,34962);}
   np.indices=put(Array.from(reduced,i=>remap.get(i)),1,5123,false,34963);triangles+=reduced.length/3;vertices+=used.length;primitives++;return np;
  });
  out.asset.extras={...out.asset.extras,level,studyOnly:true};const filename=level.toLowerCase()+'-'+name;save(filename,out);assembly.push(filename);
 }
 report.levels[level]={triangles,vertices,primitives,requestedRatio:ratio,actualTriangleRatio:triangles/original.triangles,errorLimitMeters:error,maxSimplifierErrorMeters:maxError,primitiveFallbacks:fallbacks,assembly,bytes:assembly.reduce((s,n)=>s+files[n].bytes,0)};
}
const colliders=[];
for(const s of [-1,1]){
 const box=(id,min,max)=>colliders.push({id:id+(s<0?'-west':'-east'),min:[s<0?-max[0]:min[0],min[1],min[2]],max:[s<0?-min[0]:max[0],max[1],max[2]]});
 box('pier',[4.04,0,-4.9],[6.5,8.85,4.9]);box('side-turret',[6.5,0,-4.7],[9.94,8.1,4.7]);
}
for(const s of [-1,1])colliders.push({id:'lintel-'+s,min:[-6.1,8.05,s<0?-4.56:3.8],max:[6.1,8.65,s<0?-3.8:4.56]});
const proxy={schema:'gate-player-proxy-v1',units:'meters',coordinateSpace:'asset local; Y up; no world placement applied',scope:'Ground-level upright capsule locomotion study only. Not camera/flying/upper-gallery/interior collision. Roof and upper story intentionally omitted; not an integration-ready complete collision asset.',protectedPortal:{width:8,height:5},agentProposal:{radius:.45,height:1.78},conservative:true,boxes:colliders};save('player-proxy.json',proxy);
report.levels.L0={triangles:original.triangles,vertices:103215,primitives:original.primitives,assembly:original.assembly,bytes:original.assembly.reduce((s,n)=>s+fs.statSync(path.join(source,n)).size,0)};report.files=files;report.proxy='player-proxy.json';report.limitations=['Not hardware/visual acceptance','Same texture maps and primitive count, no promise of lower draw calls or total resident memory','Simplifier error is algorithmic error, not measured Hausdorff distance','Ground player proxy only; camera/upper route integration not implemented'];save('runtime-report.json',report);console.log(JSON.stringify(report,null,2));
