// Original parametric architecture study. Units metres, Y up, origin at portal floor.
import * as T from 'three';
import * as MikkTSpace from 'three/addons/libs/mikktspace.module.js';
await MikkTSpace.ready;
import { mergeGeometries, mergeVertices, computeMikkTSpaceTangents } from 'three/addons/utils/BufferGeometryUtils.js';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import crypto from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url)),assetDir=path.join(root,'assets/qy-gate-v03');fs.mkdirSync(assetDir,{recursive:true});
const mats=['stone','wood','roof','metal','endgrain','jade'],buckets=mats.map(()=>[]),parts=[];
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
 const composite=/room|plinth|frieze|lattice-panel|door-leaf/.test(name);if(mat===1&&!composite)g.userData.endgrainAxis=long;
 for(let i=0;i<p.count;i++){
  const normal=[n.getX(i),n.getY(i),n.getZ(i)],position=[p.getX(i),p.getY(i),p.getZ(i)],axis=normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs))),others=[0,1,2].filter(v=>v!==axis);
  const va=mat===1&&axis!==long?long:others[1],ua=others.find(v=>v!==va);
  // Nondegenerate face projection, metre-based grain, deterministic per-piece phase.
  const end=mat===1&&axis===long&&!composite;
  uv.setXY(i,end?position[ua]/dimensions[ua]+.5:position[ua]/(mat===1?.85:1.7)+offsetU,end?position[va]/dimensions[va]+.5:position[va]/(mat===1?3.6:1.7)+offsetV);
 }
 add(g,mat,name,[x,y,z],rotation);
}
// D-019 architecture rebuild. Dimensions below are a standalone proposal, not a layout edit.
const roofs=[],lowerRoofChecks=[];
function strip(name,points,mat=3,r=.045){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));add(new T.TubeGeometry(curve,Math.max(12,points.length*5),r,6,false),mat,name);
}
function cloud(cx,cy,z,scale=1,mat=0){
 // Original three-lobed relief, not a borrowed motif or a decal.
 const curves=[[[.72,-.23],[.42,-.43],[-.10,-.43],[-.58,-.18],[-.52,.11],[-.27,.17],[-.11,.01],[-.28,-.16]],[[.47,-.28],[.70,-.09],[.48,.17],[.26,.11],[.15,.35],[-.05,.49],[-.32,.32],[-.18,.16],[.02,.22]],[[.41,-.42],[.1,-.55],[-.45,-.44],[-.73,-.17]]];
 for(const c of curves)strip('carved-cloud-relief',c.map(([x,y])=>[cx+x*scale,cy+y*scale,z]),mat,.043*scale);
}
function post(name,x,z,bottom,top,r=.25){add(new T.CylinderGeometry(r*.91,r,top-bottom,24),1,name,[x,(bottom+top)/2,z]);for(const yy of [bottom+.14,top-.16])add(new T.CylinderGeometry(r*1.07,r*1.07,.18,24),3,'bronze-column-collar',[x,yy,z]);}
function rail(cx,width,z,y){
 box('gallery-bottom-rail',width,.11,.14,cx,y+.15,z,1,0);box('gallery-top-rail',width,.11,.15,cx,y+1.02,z,1,0);
 const count=Math.ceil(width/.85);for(let i=0;i<=count;i++){const x=cx-width/2+width*i/count;box('gallery-baluster',.095,.99,.10,x,y+.53,z,1,0);if(i%3===0)add(new T.SphereGeometry(.085,8,6),3,'rail-finial',[x,y+1.10,z]);}
}
// Full-height piers, backed stonework and open door leaves. Ground stays flat.
for(const s of [-1,1]){
 box('pier-ground-plinth',2.32,.42,9.8,s*5.2,.21,0,0,.035);
 box('solid-stone-pier-core',2.14,8.23,8.8,s*5.2,4.48,0,0,.022);
 for(const z of [-4.43,4.43]){
  for(let row=0;row<8;row++)box('pier-stone-course',2.14,1.005,.25,s*5.2,.965+row*1.02,z,0,.012);
  box('pier-capital',2.4,.34,.5,s*5.2,8.67,z,0,.022);
  cloud(s*5.2,1.65,z+Math.sign(z)*.17,.86,0);cloud(s*5.2,7.0,z+Math.sign(z)*.17,.73,0);
 }
 for(const z of [-4.18,4.18])post('wood-column',s*4.48,z,.42,10.78,.30);
 box('open-door-leaf',.16,7.45,3.75,s*4.2,3.92,.1,1,.02);
 for(const z of [-1.70,1.90])box('open-door-bronze-edge',.022,7.35,.08,s*4.305,3.92,z,3,0);
 for(const yy of [.45,7.36])box('open-door-bronze-band',.025,.09,3.6,s*4.305,yy,.1,3,0);
 // Lower side turret stays inside the design footprint at ground level.
 box('side-turret-plinth',3.45,.36,9.4,s*8.2,.18,0,0,.025);
 box('side-turret-stone-body',3.35,4.9,8.9,s*8.2,2.81,0,0,.024);
 box('side-turret-coping',3.48,.28,9.02,s*8.2,5.34,0,0,.025);
 box('side-turret-timber-room',3.05,2.36,7.4,s*8.2,6.6,0,1,.035);
 for(const z of [-3.78,3.78]){
  for(let i=0;i<5;i++)box('side-turret-window-bar',.075,1.85,.065,s*8.2-1.2+i*.6,6.62,z,3,0);
  for(const x of [s*8.2-1.4,s*8.2+1.4])post('side-turret-column',x,z,5.4,8.13,.15);
 }
 box('linking-stone-return',.45,5.2,8.6,s*6.48,2.78,0,0,.015);
 // Reserved bases only. No primitive animal is passed off as a finished guardian sculpture.
 box('guardian-mounting-base',1.16,.58,1.16,s*7.6,.29,4.24,0,.032);
 box('guardian-mounting-cap',1.22,.12,1.22,s*7.6,.64,4.24,0,.018);
}
for(const z of [-4.18,4.18]){
 box('main-portal-lintel',12.2,.60,.76,0,8.35,z,1,.03);
 box('lower-gallery-floor-edge',12.4,.3,.92,0,9.08,z,1,.03);
 box('lower-gallery-frieze',12.1,.62,.3,0,9.47,z,1,.02);
 rail(0,12.1,z+Math.sign(z)*.18,9.15);
 for(const x of [-5.7,-4.4,-2.4,0,2.4,4.4,5.7])for(let level=0;level<3;level++){
  box('lower-roof-bearing-block',.46+level*.25,.15,.4+level*.18,x,10.51+level*.15,z,1,.012);
 }
}
for(const x of [-5.7,5.7])box('lower-gallery-side-beam',.36,.48,8.4,x,9.02,0,1,.022);
// A raised upper tower with an actual opening cut from the surrounding lower roof.
box('upper-tower-plinth',10.30,1.28,6.8,0,11.97,0,1,.02);
box('upper-gallery-deck',10.42,.24,6.94,0,12.68,0,1,.025);
box('upper-tower-room',8.70,2.14,4.9,0,13.73,0,1,.025);
for(const z of [-2.53,2.53]){
 for(let i=0;i<7;i++){
  const cx=-3.65+i*1.22;box('upper-lattice-panel',1.08,1.72,.08,cx,13.8,z,1,.012);
  for(let j=0;j<4;j++)box('upper-window-upright',.033,1.52,.035,cx-.38+j*.25,13.8,z+Math.sign(z)*.057,3,0);
  for(const yy of [13.18,13.58,13.98,14.45])box('upper-window-crossbar',.95,.025,.035,cx,yy,z+Math.sign(z)*.057,3,0);
 }
 for(const x of [-4.5,-2.3,0,2.3,4.5])post('upper-gallery-column',x,z,12.8,15.04,.16);
}
for(const z of [-3.3,3.3])rail(0,10.14,z,12.8);
for(const x of [-4.9,4.9]){
 box('upper-side-handrail',.14,.11,6.5,x,13.82,0,1,0);
 for(let i=0;i<8;i++)box('upper-side-baluster',.095,.99,.095,x,13.33,-3.17+i*.905,1,0);
 for(const z of [-3,0,3])post('tower-bearing-column',x,z,9.2,15.02,.20);
}
for(const z of [-3.0,0,3.0])box('upper-tower-tie',10.0,.34,.32,0,14.90,z,1,.022);
for(const x of [-4.8,-2.4,0,2.4,4.8])for(const z of [-3.05,3.05])for(let i=0;i<3;i++)box('upper-bracket',.42+i*.24,.14,.42+i*.23,x,14.91+i*.16,z,1,.01);
// Front and rear original jade/bronze emblem, kept above the visible opening.
for(const s of [-1,1]){
 const z=s*4.78;
 box('bronze-plaque-frame',2.25,2.46,.13,0,9.38,z,3,.025);
 box('jade-sect-plaque',1.94,2.16,.075,0,9.38,z+s*.095,5,.023);
 const glyph=[[-.64,-.26],[-.34,-.05],[-.13,.50],[.05,.64],[.28,.12],[.68,-.12],[.27,-.48],[-.09,-.61],[-.39,-.34],[-.07,-.12],[.25,-.21]];
 strip('original-cloud-mountain-seal',glyph.map(([x,y])=>[x,9.36+y,z+s*.17]),3,.053);
 cloud(-1.42,9.53,z,.56,3);cloud(1.42,9.53,z,.56,3);
}
function grid(points,nu,nv){const p=[],uv=[],idx=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...points(i/nu,j/nv));uv.push(i/nu,j/nv);}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1;idx.push(a,c,b,b,c,c+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
function flip(g){const idx=g.index;for(let i=0;i<idx.count;i+=3){const a=idx.getX(i);idx.setX(i,idx.getX(i+2));idx.setX(i+2,a);}g.computeVertexNormals();return g;}
function hipRoof(name,cx,hx,hz,base,rise,ridge,cut=null){
 const height=(x,z)=>{const tz=Math.abs(z)/hz,tx=Math.max(0,(Math.abs(x)-ridge)/(hx-ridge)),t=Math.max(tz,tx);return base+rise*Math.max(0,1-t)**1.35+.28*t**7+.35*(Math.abs(x)/hx)**10*(Math.abs(z)/hz)**8;};
 function fascia(x0,z0,x1,z1,label){
  const g=new T.BoxGeometry(1,1,1),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,L=Math.hypot(x1-x0,z1-z0),px=-(z1-z0)/L,pz=(x1-x0)/L;
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)+.5,v=p.getY(i),w=p.getZ(i),x=x0+(x1-x0)*u+px*w*.17,z=z0+(z1-z0)*u+pz*w*.17;
   if(Math.abs(n.getX(i))>.5)uv.setXY(i,w*.17/.85,v*.19/3.6);else if(Math.abs(n.getY(i))>.5)uv.setXY(i,w*.17/.85,u*L/3.6);else uv.setXY(i,v*.19/.85,u*L/3.6);
   p.setXYZ(i,x+cx,height(x,z)-.032-(.5-v)*.19,z);
  }
  g.computeVertexNormals();add(g,1,name+label);
 }
 const xs=[...Array.from({length:33},(_,i)=>-hx+i*hx*2/32),...(cut?[-cut.x,cut.x]:[])].sort((a,b)=>a-b),zs=[...Array.from({length:25},(_,i)=>-hz+i*hz*2/24),...(cut?[-cut.z,cut.z]:[])].sort((a,b)=>a-b);
 const pos=[],uv=[],idx=[];
 for(const z of zs)for(const x of xs){pos.push(x+cx,height(x,z),z);uv.push(x/1.8,z/1.8);}
 let omitted=0;
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
  if(cut&&Math.abs((xs[i]+xs[i+1])/2)<cut.x&&Math.abs((zs[j]+zs[j+1])/2)<cut.z){omitted++;continue;}
  const a=j*xs.length+i,b=a+1,c=a+xs.length;idx.push(a,c,b,b,c,c+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 if(cut){let crossings=0;for(let i=0;i<idx.length;i+=3){const p=idx.slice(i,i+3).map(k=>[pos[k*3]-cx,pos[k*3+2]]);if(p.every(v=>Math.abs(v[0])<cut.x-1e-5&&Math.abs(v[1])<cut.z-1e-5))crossings++;}lowerRoofChecks.push({name,cut,omittedCells:omitted,trianglesWhollyInsideCutout:crossings});}
 add(g,2,name+'-roof-surface');
 // Main slopes meet hip faces; rows stop at the upper tower opening rather than crossing it.
 const rows=Math.floor((2*hx-.26)/.34);
 for(const side of [-1,1])for(let row=0;row<=rows;row++){
  const center=-hx+.13+row*(2*hx-.26)/rows;
  let start=Math.max(.11,hz*Math.max(0,(Math.abs(center)-ridge)/(hx-ridge))+.055),end=hz-.035;
  if(cut&&Math.abs(center)<cut.x+.08)start=Math.max(start,cut.z+.055);
  const count=Math.ceil((end-start)/.58);if(count<=0)continue;
  for(let piece=0;piece<count;piece++){
   const z0=start+piece*(end-start)/count,z1=start+(piece+1)*(end-start)/count-.014;
   let tile=grid((u,v)=>{const a=u*Math.PI,x=center+Math.cos(a)*.063,z=side*(z0+(z1-z0)*v);return[x+cx,height(x,z)+Math.sin(a)*.064+.025+.006*v,z];},4,1);if(side>0)tile=flip(tile);add(tile,2,name+'-cover-tile');
  }
  // The visible mouth has a physical rim, not a paper-thin sheet.
  const shape=new T.Shape();shape.absarc(0,0,.065,0,Math.PI,false);shape.lineTo(-.045,0);shape.absarc(0,0,.045,Math.PI,0,true);shape.closePath();
  add(new T.ExtrudeGeometry(shape,{depth:.022,bevelEnabled:false,curveSegments:3}),2,name+'-tile-mouth',[center+cx,height(center,side*end)+.031,side*end],[0,side<0?Math.PI:0,0]);
 }
 // Hip-side covering follows the side fall-line, not the front slope direction.
 const sideRows=Math.floor((2*hz-.25)/.34);
 for(const side of [-1,1])for(let row=0;row<=sideRows;row++){
  const center=-hz+.125+row*(2*hz-.25)/sideRows;let start=ridge+Math.abs(center)/hz*(hx-ridge)+.055,end=hx-.02;
  if(cut&&Math.abs(center)<cut.z+.08)start=Math.max(start,cut.x+.07);
  const count=Math.ceil((end-start)/.56);if(count<=0)continue;
  for(let k=0;k<count;k++){
   const x0=start+k*(end-start)/count,x1=start+(k+1)*(end-start)/count-.014;
   let tile=grid((u,v)=>{const a=u*Math.PI,z=center+Math.cos(a)*.063,x=side*(x0+(x1-x0)*v);return[x+cx,height(x,z)+Math.sin(a)*.064+.025,z];},4,1);if(side<0)tile=flip(tile);add(tile,2,name+'-hip-tile');
  }
 }
 for(const side of [-1,1]){
  for(let i=0;i<32;i++){
   const x0=-hx+i*2*hx/32,x1=x0+2*hx/32,z=side*hz,y0=height(x0,z)-.12,y1=height(x1,z)-.12;
   fascia(x0,z,x1,z,'-eave-fascia');
  }
  for(let i=0;i<24;i++){
   const z0=-hz+i*2*hz/24,z1=z0+2*hz/24,x=side*hx,y0=height(x,z0)-.12,y1=height(x,z1)-.12;
   fascia(x,z0,x,z1,'-hip-fascia');
  }
  const shoulder=[],u0=cut?Math.min((cut.x-ridge)/(hx-ridge),cut.z/hz)+.022:0;for(let i=0;i<=16;i++){const u=u0+(1-u0)*i/16,x=side*(ridge+(hx-ridge)*u),z=hz*u;shoulder.push([x+cx,height(x,z)+.095,z]);}strip(name+'-hip-ridge',shoulder,2,.085);strip(name+'-hip-ridge',shoulder.map(([x,y,z])=>[x,y,-z]),2,.085);
 }
 if(!cut)box(name+'-central-ridge',ridge*2+.2,.16,.23,cx,base+rise+.09,0,2,.025);
 // Corner crests rise from the actual corner members, not floating ornaments.
 for(const sx of [-1,1])for(const sz of [-1,1]){const y=height(sx*hx,sz*hz);strip(name+'-eave-scroll',[[cx+sx*(hx-.28),y+.06,sz*(hz-.15)],[cx+sx*hx,y+.16,sz*hz],[cx+sx*(hx+.26),y+.52,sz*(hz+.16)],[cx+sx*(hx+.24),y+.71,sz*(hz+.18)]],3,.044);}
 roofs.push({name,centerX:cx,halfWidth:hx,halfDepth:hz,eaveBase:base,rise,ridgeHalfLength:ridge,opening:cut});
}
hipRoof('central-lower',0,8.30,5.8,10.85,3.0,2.8,{x:5.15,z:3.40});
hipRoof('central-upper',0,6.38,4.15,15.10,3.12,2.35);
for(const side of [-1,1])hipRoof('side-turret-'+(side<0?'west':'east'),side*8.2,1.98,4.65,8.15,1.15,.70);
// Upper roof framing provides support between the tower columns and roof bed.
for(const z of [-3.05,0,3.05]){
 const y=15.1+3.12*Math.max(0,1-Math.abs(z)/4.15)**1.35,halfSpan=2.35+Math.abs(z)/4.15*(6.38-2.35)-.10;
 box('upper-roof-purlin',halfSpan*2,.25,.25,0,y-.27,z,1,0);
 for(const x of [-1,1].map(s=>s*Math.min(4.5,halfSpan-.16)))box('upper-roof-support-post',.24,Math.max(.25,y-.34-14.96),.24,x,(y-.34+14.96)/2,z,1,0);
}
// Restrained jade finial and original bronze mountain crest, no emissive magic.
add(new T.TorusGeometry(.55,.07,8,40),3,'crest-bronze-ring',[0,18.67,0]);
add(new T.CylinderGeometry(.48,.48,.15,32),5,'crest-jade-medallion',[0,18.67,0],[Math.PI/2,0,0]);
cloud(-.85,18.55,.08,.62,3);cloud(.85,18.55,.08,.62,3);
add(new T.CylinderGeometry(.10,.24,.32,16),3,'crest-neck',[0,19.22,0]);
add(new T.CylinderGeometry(.025,.15,.38,16),3,'crest-tip',[0,19.55,0]);

// Standards-based glTF writer; small buffers keep every text line below MCP read limits.
const gltf={asset:{version:'2.0',generator:'Arena original parametric gate study v0.3'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],scene:0,scenes:[{nodes:[0]}],nodes:[{name:'qy_gate_original_v03',mesh:0,scale:[1/1024,1/1024,1/1024],extras:{designFootprint:[20,10],portalClearance:[8,5],origin:'portal floor centre',role:'standalone original study, not final asset acceptance'}}],meshes:[{name:'gate-study',primitives:[]}],materials:[],textures:[],images:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],buffers:[],bufferViews:[],accessors:[]};
function texture(filename){const bytes=fs.readFileSync(path.join(root,'art-source/qy-gate-v03/textures',filename));const image=gltf.images.push({uri:'data:image/png;base64,'+bytes.toString('base64')})-1;return gltf.textures.push({sampler:0,source:image})-1;}
for(const name of mats){
 if(name==='jade'){gltf.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[.12,.36,.28,1],metallicFactor:.12,roughnessFactor:.32}});continue;}
 if(name==='metal'){gltf.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[.26,.22,.14,1],metallicFactor:.75,roughnessFactor:.6}});continue;}
 const color=texture(name+'-color.png'),normal=texture(name+'-normal.png'),rough=texture(name+'-rough.png');
 gltf.materials.push({name,pbrMetallicRoughness:{baseColorTexture:{index:color},metallicRoughnessTexture:{index:rough},metallicFactor:0,roughnessFactor:1},normalTexture:{index:normal,scale:.65},doubleSided:name==='roof'});
}
function accessor(values,components,type,isIndex=false,semantic=null){
 const quantized=semantic==='POSITION'||semantic==='NORMAL'||semantic==='TANGENT',packedComponents=quantized&&components===3?4:components;
 const encoded=quantized?values.map(v=>Math.round(v*(semantic==='POSITION'?1024:32767))):values;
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
 const flush=()=>{if(!indices.length)return;gltf.meshes[0].primitives.push({attributes:{POSITION:accessor(p,3,'VEC3',false,'POSITION'),NORMAL:accessor(n,3,'VEC3',false,'NORMAL'),...((material===3||material===5)?{}:{TEXCOORD_0:accessor(uv,2,'VEC2'),TANGENT:accessor(t,4,'VEC4',false,'TANGENT')})},indices:accessor(indices,1,'SCALAR',true),material,mode:4});map=new Map();p=[];n=[];uv=[];t=[];indices=[];};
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
 const materialPrimitives=gltf.meshes[0].primitives.filter(p=>p.material===mi);
 for(let batch=0;batch<materialPrimitives.length;batch+=3){
 const component=structuredClone(gltf),selected=materialPrimitives.slice(batch,batch+3),accessorMap=new Map(),bufferViewMap=new Map(),bufferMap=new Map();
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
 component.nodes[0].name+='_'+mats[mi];const filename='part-'+mats[mi]+'-'+String(1+batch/3).padStart(2,'0')+'.gltf';componentNames.push(filename);fs.writeFileSync(path.join(assetDir,filename),JSON.stringify(component,null,2)+'\n');
}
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
const report={revision:'original-gate-v0.3',status:'D019_new_gate_tower_structure_study_not_final_visual_or_layout_acceptance',provenance:'Original equations/geometry and seeded procedural maps; no external model/photo/reference texture downloaded',triangles:triangleCount,primitives:gltf.meshes[0].primitives.length,materials:gltf.materials.length,textureImages:gltf.images.length,tangentBasis:'explicit MikkTSpace, signed normalized SHORT',quantization:{extension:'KHR_mesh_quantization',positionStepM:1/1024,maxPositionRoundingErrorM:Math.sqrt(3)/2048},degenerateUvTriangles,bounds:[...bounds.min.toArray(),...bounds.max.toArray()].map(v=>Math.round(v*1024)/1024),designFootprint:[20,10],portal:[8,5],proposedVisibleOpeningHeight:8,roofDesign:roofs,lowerRoofOpeningChecks:lowerRoofChecks,guardianSculptures:'not modelled; mounting bases only',portalIntrusions:belowClearance,parts:parts.length,assembly:componentNames,files:Object.fromEntries(['original-gate.gltf','original-gate.glb',...componentNames].map(name=>{const b=fs.readFileSync(path.join(assetDir,name));return [name,{bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}];}))};
fs.writeFileSync(path.join(assetDir,'asset-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
