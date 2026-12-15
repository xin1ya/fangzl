// Original sculptural form study. No downloaded mesh/image, no reference-image copy.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import * as T from 'three';import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {MeshoptSimplifier} from 'meshoptimizer';import {fileURLToPath}from'node:url';
import {repairSlivers} from './lib/repair-slivers.mjs';
import {relaxOrbitalRegion} from './lib/relax-orbital-region.mjs';
import {inspectTopology} from './lib/mesh-topology.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),dir=path.join(root,'assets/qy-guardian-study');fs.mkdirSync(dir,{recursive:true});
// Broad cranial planes, angled brow and a weight-bearing stance, not a spherical cat mask.
const forms=[
 [0,.39,-.18,.34,.34,.32],[0,.70,-.045,.315,.455,.26],[0,.87,.16,.285,.34,.175],[0,1.085,.09,.27,.235,.245],
 [0,1.285,.105,.292,.237,.255],[0,1.052,.328,.211,.094,.136],[0,1.247,.486,.142,.063,.065]
];
forms[4].boxRadius=.125;forms[5].boxRadius=.080;forms[6].boxRadius=.040;
for(const s of [-1,1]){
 forms.push([s*.226,1.223,.192,.155,.164,.181],[s*.096,1.179,.398,.133,.086,.136]);
 forms.push([s*.19,.47,.235,.106,.335,.103],[s*.225,.70,.152,.132,.182,.125],[s*.19,.26,.274,.108,.143,.112]);
 forms.push([s*.189,.085,.374,.145,.110,.173],[s*.296,.347,-.183,.162,.228,.219],[s*.292,.103,-.010,.119,.106,.190]);
 for(const off of [-.077,0,.077])forms.push([s*.189+off,.083,.482,.049,.077,.067]);
 forms.push([s*.255,1.453,.035,.108,.129,.109]);
 // Brow and lower orbital ridge are part of the same sampled stone volume.
 forms.push([s*.154,1.382,.335,.162,.057,.088,s*.28,.029],[s*.205,1.282,.316,.113,.047,.088,s*.28,.026]);
 for(let i=0;i<4;i++)forms.push([s*(.307-i*.006),1.355-i*.126,.025-i*.020,.140,.151,.173,-s*.37,.031]);
 // Broad breast/mane plates embedded in the thorax, replacing hanging tube beards.
 forms.push([s*.143,.987,.246,.088,.160,.107,s*.24,.025],[s*.212,.843,.212,.087,.174,.104,-s*.28,.024]);
}
forms.push([0,1.407,.315,.044,.104,.077,0,.026],[0,.946,.287,.045,.166,.064,0,.020]);
function prepare(f){f.cos=Math.cos(f[6]||0);f.sin=Math.sin(f[6]||0);const xy=Math.hypot(f[3],f[4]);f.extent=[f[6]?xy:f[3],f[6]?xy:f[4],f[5]].map(x=>x+.10);}
function ell(x,y,z,e){x-=e[0];y-=e[1];z-=e[2];const xx=x*e.cos+y*e.sin; y=-x*e.sin+y*e.cos;x=xx;
 if(e.boxRadius){const r=e.boxRadius,q=[Math.abs(x)-e[3]+r,Math.abs(y)-e[4]+r,Math.abs(z)-e[5]+r];return Math.hypot(...q.map(v=>Math.max(v,0)))+Math.min(Math.max(...q),0)-r;}
 const k0=Math.hypot(x/e[3],y/e[4],z/e[5]),k1=Math.hypot(x/e[3]**2,y/e[4]**2,z/e[5]**2);return k1<1e-9?-Math.min(...e.slice(3,6)):k0*(k0-1)/k1;}
function smooth(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;}
const cuts=[[0,1.126,.453,.186,.029,.104]];
for(const s of [-1,1]){
 cuts.push([s*.170,1.333,.367,.099,.038,.069,s*.28],[s*.067,1.239,.531,.030,.018,.024,-s*.20]);
 for(const off of [-.0385,.0385])cuts.push([s*.189+off,.105,.518,.010,.086,.046]);
 // Incised seams in the mane are cuts, not detached ribbons laid over the stone.
 // Surface-following swept cuts are sampled below, not punched ellipsoidal holes.
}
for(const f of [...forms,...cuts])prepare(f);
// Incised mane and breast flow lines follow the actual uncut union surface.
function uncut(x,y,z){let d=1e3;for(const f of forms)d=smooth(d,ell(x,y,z,f),f[7]||.042);return d;}
function front(x,y){let z=.65;for(;z>-.65;z-=.012)if(uncut(x,y,z)<0)break;let lo=z,hi=z+.012;for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(uncut(x,y,mid)<0)lo=mid;else hi=mid;}return (lo+hi)/2;}
const grooves=[];function groove(xy,r){const curve=new T.CatmullRomCurve3(xy.map(([x,y])=>new T.Vector3(x,y,0))),points=[];for(let i=0;i<=20;i++){const t=i/20,p=curve.getPoint(t),radius=r*(.45+.55*Math.sin(Math.PI*t));points.push({p:[p.x,p.y,front(p.x,p.y)+radius*.40],r:radius});}const min=[0,1,2].map(k=>Math.min(...points.map(q=>q.p[k]))-r-.025),max=[0,1,2].map(k=>Math.max(...points.map(q=>q.p[k]))+r+.025);grooves.push({points,min,max});}
for(const s of[-1,1]){for(let i=0;i<3;i++){const y=1.405-i*.125;groove([[s*.275,y],[s*.345,y-.038],[s*.358,y-.092],[s*.319,y-.143]],.020);}groove([[s*.044,.935],[s*.092,.88],[s*.115,.785],[s*.090,.745]],.016);}
function grooveField(x,y,z,line){let d=1e3;for(let i=0;i<line.points.length-1;i++){const a=line.points[i],b=line.points[i+1],v=b.p.map((q,k)=>q-a.p[k]),q=[x-a.p[0],y-a.p[1],z-a.p[2]],t=Math.max(0,Math.min(1,(q[0]*v[0]+q[1]*v[1]+q[2]*v[2])/(v[0]**2+v[1]**2+v[2]**2)));d=Math.min(d,Math.hypot(q[0]-v[0]*t,q[1]-v[1]*t,q[2]-v[2]*t)-(a.r+(b.r-a.r)*t));}return d;}
// Rooted features are unioned in the same scalar field, not intersecting surface shells.
const rootedCurves=[],rootedEyes=[];
function rootedCurve(points,radii,segments,blend){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),line={points:[],blend};for(let i=0;i<=segments;i++){const t=i/segments,q=curve.getPointAt(t),f=t*(radii.length-1),j=Math.min(radii.length-2,Math.floor(f));line.points.push({p:q.toArray(),r:T.MathUtils.lerp(radii[j],radii[j+1],f-j)});}const radius=Math.max(...radii)+blend+.025;line.min=[0,1,2].map(k=>Math.min(...line.points.map(q=>q.p[k]))-radius);line.max=[0,1,2].map(k=>Math.max(...line.points.map(q=>q.p[k]))+radius);rootedCurves.push(line);}
for(const s of[-1,1]){rootedCurve([[s*.245,1.46,.02],[s*.31,1.555,-.022],[s*.34,1.64,-.07],[s*.285,1.685,-.09]],[.068,.058,.036,.004],30,.013);rootedCurve([[s*.131,1.168,.470],[s*.132,1.126,.488],[s*.120,1.102,.481]],[.025,.017,.004],16,.010);const eye=[s*.171,1.333,.315,.058,.022,.065,s*.28];prepare(eye);rootedEyes.push(eye);}
rootedCurve([[.20,.32,-.395],[.415,.385,-.375],[.484,.59,-.293],[.463,.737,-.145],[.358,.699,-.07]],[.067,.064,.051,.031,.005],44,.018);
const N=256,mc=new MarchingCubes(N,new T.MeshStandardMaterial(),false,false,600000);mc.isolation=0;
const min=[-.72,-.15,-.72],size=[1.44,2,1.47];
for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const px=min[0]+x/N*size[0],py=min[1]+y/N*size[1],pz=min[2]+z/N*size[2];let d=1e3;
 for(const f of forms){if(Math.abs(px-f[0])>f.extent[0]||Math.abs(py-f[1])>f.extent[1]||Math.abs(pz-f[2])>f.extent[2])continue;d=smooth(d,ell(px,py,pz,f),f[7]||.042);}
 for(const f of cuts)d=-smooth(-d,ell(px,py,pz,f),.013);
 for(const line of grooves)if(px>=line.min[0]&&px<=line.max[0]&&py>=line.min[1]&&py<=line.max[1]&&pz>=line.min[2]&&pz<=line.max[2])d=-smooth(-d,grooveField(px,py,pz,line),.015);
 for(const line of rootedCurves)if(px>=line.min[0]&&px<=line.max[0]&&py>=line.min[1]&&py<=line.max[1]&&pz>=line.min[2]&&pz<=line.max[2])d=smooth(d,grooveField(px,py,pz,line),line.blend);
 for(const eye of rootedEyes)if(Math.abs(px-eye[0])<eye.extent[0]&&Math.abs(py-eye[1])<eye.extent[1]&&Math.abs(pz-eye[2])<eye.extent[2])d=smooth(d,ell(px,py,pz,eye),.012);
 d=Math.max(d,-py);mc.field[x+y*N+z*N*N]=-d;
}
mc.update();if(mc.count/3>=600000)throw new Error("Marching-cubes capacity reached");const raw=new T.BufferGeometry();for(const key of ['position','normal'])raw.setAttribute(key,new T.Float32BufferAttribute(mc.geometry.attributes[key].array.slice(0,mc.count*3),3));
raw.scale(size[0]/2,size[1]/2,size[2]/2);raw.translate(min[0]+size[0]/2,min[1]+size[1]/2,min[2]+size[2]/2);raw.normalizeNormals();
// Weld geometry positions before simplification; attribute seams are created only at export.
const welded=new Map(),wp=[],wn=[],wi=[];for(let i=0;i<raw.attributes.position.count;i++){const p=new T.Vector3().fromBufferAttribute(raw.attributes.position,i),n=new T.Vector3().fromBufferAttribute(raw.attributes.normal,i),key=p.toArray().map(x=>Math.round(x*1e5)).join(',');let id=welded.get(key);if(id===undefined){id=wp.length/3;welded.set(key,id);wp.push(...p.toArray());wn.push(...n.toArray());}wi.push(id);}const cleaned=[];for(let i=0;i<wi.length;i+=3)if(new Set(wi.slice(i,i+3)).size===3)cleaned.push(...wi.slice(i,i+3));let body=new T.BufferGeometry();body.setAttribute('position',new T.Float32BufferAttribute(wp,3));body.setAttribute('normal',new T.Float32BufferAttribute(wn,3));body.setIndex(cleaned);await MeshoptSimplifier.ready;const [simplified,error]=MeshoptSimplifier.simplify(new Uint32Array(body.index.array),body.attributes.position.array,3,Math.floor(body.index.count*.165/3)*3,.0015,['ErrorAbsolute']);body.setIndex(Array.from(simplified));
// Canonicalize exactly the geometric weld used by the checker before index-space repair.
{const p=body.attributes.position,n=body.attributes.normal,keys=new Map(),points=[],normals=[],out=[];for(const id of body.index.array){const q=[p.getX(id),p.getY(id),p.getZ(id)],key=q.map(x=>Math.round(x*1e6)).join(',');if(!keys.has(key)){keys.set(key,points.length/3);points.push(...q);normals.push(n.getX(id),n.getY(id),n.getZ(id));}out.push(keys.get(key));}body=new T.BufferGeometry();body.setAttribute('position',new T.Float32BufferAttribute(points,3));body.setAttribute('normal',new T.Float32BufferAttribute(normals,3));body.setIndex(out);}
// Repair slivers by changing diagonals, never by deleting isolated faces.
const {microEdgeCollapses,maxCollapsedEdgeMeters,sliverEdgeFlips}=repairSlivers(body);
const orbitalCorrection=relaxOrbitalRegion(body);
const topology=inspectTopology(body.attributes.position.array,body.index.array);console.error('Fusion topology',JSON.stringify(topology));if(topology.components!==1||topology.eulerCharacteristic!==2||topology.signedVolumeM3<=0||['boundaryEdges','nonManifoldEdges','nonManifoldVertices','inconsistentWindingEdges','duplicateTriangles','degenerateIndexTriangles'].some(k=>topology[k]!==0))throw new Error('Fused topology gate failed');
// Material partitions share the very same fused surface. No eyeball mesh is appended.
const materialIndices=[[],[]],pp=body.attributes.position;
for(let i=0;i<body.index.count;i+=3){const ids=[0,1,2].map(k=>body.index.getX(i+k)),q=[0,1,2].map(k=>ids.reduce((n,j)=>n+pp.array[j*3+k],0)/3);let eye=false;for(const e of rootedEyes){const dx=q[0]-e[0],dy=q[1]-e[1],x=dx*e.cos+dy*e.sin,y=-dx*e.sin+dy*e.cos;if((x/.058)**2+(y/.022)**2<1.08&&q[2]>.330)eye=true;}materialIndices[eye?1:0].push(...ids);}
const merged=materialIndices.map(idx=>{const g=body.clone();g.setIndex(idx);return g;});
const materials=[{name:'warm-grey-clay-stone',pbrMetallicRoughness:{baseColorFactor:[.28,.29,.26,1],metallicFactor:0,roughnessFactor:.9}},{name:'recess-stone',pbrMetallicRoughness:{baseColorFactor:[.23,.25,.225,1],metallicFactor:0,roughnessFactor:1}}];
const gltf={asset:{version:'2.0',generator:'Original guardian volume and relief form study; not final sculpture'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'cloud_ridge_guardian_form_study'}],meshes:[{primitives:[]}],materials,accessors:[],bufferViews:[],buffers:[]};
function addAccessor(values,n,type,target){const a=type===5123?new Uint16Array(values):new Float32Array(values),b=Buffer.from(a.buffer),buffer=gltf.buffers.push({byteLength:b.length,uri:'data:application/octet-stream;base64,'+b.toString('base64')})-1,view=gltf.bufferViews.push({buffer,byteOffset:0,byteLength:b.length,target})-1,item={bufferView:view,componentType:type,count:values.length/n,type:n===1?'SCALAR':'VEC3'};if(n===3){item.min=[0,1,2].map(k=>Math.min(...values.filter((_,i)=>i%3===k)));item.max=[0,1,2].map(k=>Math.max(...values.filter((_,i)=>i%3===k)));}return gltf.accessors.push(item)-1;}
let triangles=0,vertices=0,degenerateDiscarded=0;const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
for(let mat=0;mat<merged.length;mat++){
 const g=merged[mat],p=g.attributes.position,n=g.attributes.normal;let remap=new Map(),positions=[],normals=[],idx=[];
 const flush=()=>{if(!idx.length)return;gltf.meshes[0].primitives.push({attributes:{POSITION:addAccessor(positions,3,5126,34962),NORMAL:addAccessor(normals,3,5126,34962)},indices:addAccessor(idx,1,5123,34963),material:mat,mode:4});triangles+=idx.length/3;vertices+=positions.length/3;remap=new Map();positions=[];normals=[];idx=[];};
 for(let i=0;i<g.index.count;i+=3){const ids=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)],v=ids.map(j=>new T.Vector3().fromBufferAttribute(p,j));if(new T.Vector3().crossVectors(v[1].clone().sub(v[0]),v[2].clone().sub(v[0])).lengthSq()<1e-16){degenerateDiscarded++;continue;}if(remap.size+ids.filter(id=>!remap.has(id)).length>3000)flush();
  for(const id of ids){if(!remap.has(id)){remap.set(id,remap.size);const q=[p.getX(id),p.getY(id),p.getZ(id)],normal=new T.Vector3().fromBufferAttribute(n,id).normalize();positions.push(...q);normals.push(...normal.toArray());for(let k=0;k<3;k++){bounds[k]=Math.min(bounds[k],q[k]);bounds[k+3]=Math.max(bounds[k+3],q[k]);}}idx.push(remap.get(id));}
 }flush();
}
if(degenerateDiscarded)throw new Error('Refuse deletion of tiny faces from a supposedly closed surface: '+degenerateDiscarded);
const assembly=[],fileInfo={},hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function save(name,data){const b=Buffer.isBuffer(data)?data:Buffer.from(JSON.stringify(data,null,2)+'\n');fs.writeFileSync(path.join(dir,name),b);fileInfo[name]={bytes:b.length,sha256:hash(b)};}
for(let partIndex=0;partIndex<5;partIndex++){const first=Math.floor(partIndex*gltf.meshes[0].primitives.length/5),last=Math.floor((partIndex+1)*gltf.meshes[0].primitives.length/5);const part=structuredClone(gltf);part.accessors=[];part.bufferViews=[];part.buffers=[];const copy=id=>{const a=structuredClone(gltf.accessors[id]),view=structuredClone(gltf.bufferViews[a.bufferView]),buffer=structuredClone(gltf.buffers[view.buffer]);view.buffer=part.buffers.push(buffer)-1;a.bufferView=part.bufferViews.push(view)-1;return part.accessors.push(a)-1;};part.meshes[0].primitives=gltf.meshes[0].primitives.slice(first,last).map(p=>({...p,indices:copy(p.indices),attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,id])=>[k,copy(id)]))}));const used=[...new Set(part.meshes[0].primitives.map(p=>p.material))];part.materials=used.map(i=>structuredClone(gltf.materials[i]));part.meshes[0].primitives.forEach(p=>p.material=used.indexOf(p.material));const name='part-guardian-'+String(partIndex+1).padStart(2,'0')+'.gltf';assembly.push(name);save(name,part);}
const binary=structuredClone(gltf),buffers=gltf.buffers.map(x=>Buffer.from(x.uri.split(',')[1],'base64')),chunks=[];let offset=0;const offsets=[];for(const b of buffers){offsets.push(offset);const padded=Buffer.alloc((b.length+3)&~3);b.copy(padded);chunks.push(padded);offset+=padded.length;}binary.bufferViews.forEach(v=>{v.byteOffset=(v.byteOffset||0)+offsets[v.buffer];v.buffer=0;});binary.buffers=[{byteLength:offset}];const j=Buffer.from(JSON.stringify(binary)),jp=Buffer.alloc((j.length+3)&~3,32);j.copy(jp);const head=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(12+8+jp.length+8+offset,8);jh.writeUInt32LE(jp.length);jh.write('JSON',4);bh.writeUInt32LE(offset);bh.write('BIN\0',4);save('guardian-study.glb',Buffer.concat([head,jh,jp,bh,...chunks]));
const report={schema:'original-guardian-form-study-v1',sculptPass:'04-orbital-correction-material-source',date:'2026-10-06',status:'shape_study_not_final_sculpture_not_map_integrated',authoring:'Project original SDF smooth unions / actual eye-mouth-toe cavities / curve relief; no external mesh, no copied reference image',triangles,vertices,primitives:gltf.meshes[0].primitives.length,materials:2,textures:0,bounds,authoredShells:{body:1,horns:0,fangs:0,tail:0,eyes:0,total:1,removedSeparateManeBeardWhiskerRidges:21},rootedImplicitFeatures:{horns:2,fangs:2,tail:1,eyes:2},topology,orbitalCorrection,microEdgeCollapses,maxCollapsedEdgeMeters,sliverEdgeFlips,surfaceGrooves:grooves.length,bodyConnectedComponents:topology.components,rawBodyTriangles:mc.count/3,bodyResolution:N,bodySimplifierErrorMeters:error,simplificationErrorLimitMeters:.0015,degenerateDiscarded,assembly,files:fileInfo,mountProposal:{baseWidth:1.22,baseDepth:1.22,baseTopY:.70,pairCenters:[[-7.6,.70,4.24],[7.6,.70,4.24]],status:'preview-only; evaluate fit, no host/map integration'},limitations:['Untextured clay/stone form study, not cinematic sculpture','One fused implicit surface including horns, fangs, tail and rooted eyes; checked for edge/vertex manifold closure, with a separate scoped nonadjacent-intersection screen; no complete intersection/thickness certificate or final production retopology','This clay asset has no UV/textures; see separate material-report.json for current UV/basecolor/roughness/AO scope. No high-poly normal bake / LOD / collision / hardware acceptance','One displayed sculpt; paired placement is a proposal checked at both seats, not installed; original gate model not modified']};report.assemblyCheck={status:'BLOCKED_at_original_reserved_seats',method:'AABB screen against explicit solid side-turret stone-body dimensions in original gate builder; not a whole-mesh boolean test',sideStoneBodies:[{min:[-9.875,.36,-4.45],max:[-6.525,5.26,4.45]},{min:[6.525,.36,-4.45],max:[9.875,5.26,4.45]}],reason:'At reserved seat centers the statue intersects the side-turret wall. Do not ship assembled. Recess/seat design must be revised and rechecked without assuming footprint expansion approved.'};save('asset-report.json',report);console.log(JSON.stringify(report,null,2));
