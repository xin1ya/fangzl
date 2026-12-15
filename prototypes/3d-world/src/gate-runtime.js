import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import refinedReport from '../assets/qy-gate-v03/asset-report.json';
import runtimeReport from '../assets/qy-gate-runtime/runtime-report.json';
import proxy from '../assets/qy-gate-runtime/player-proxy.json';
import {selectLOD,sweepAgent} from './gate-runtime-policy.js';
let assetReport=refinedReport;
const partSources=import.meta.glob('../assets/qy-gate-v03/part-*.gltf',{query:'?url',import:'default',eager:true});
const partURLs=refinedReport.assembly.map(name=>partSources['../assets/qy-gate-v03/'+name]);
const lodSources=import.meta.glob('../assets/qy-gate-runtime/*.gltf',{query:'?url',import:'default',eager:true});
const lodCenter=new THREE.Vector3(0,refinedReport.bounds[4]/2,0);
let currentLevel='L0',chosenMode='L0',busy=false,probeMotion=null;
const scene=new THREE.Scene();scene.background=new THREE.Color('#374740');scene.fog=new THREE.Fog('#374740',90,180);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.08,220);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;document.querySelector('#view').appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=.8;controls.maxDistance=85;controls.maxPolarAngle=Math.PI*.53;
const environment=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(renderer);const env=pmrem.fromScene(environment,.05);scene.environment=env.texture;scene.environmentIntensity=.38;environment.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xdce9e6,0x6e6354,2));
const sun=new THREE.DirectionalLight(0xffe1ac,4);sun.position.set(-18,32,20);sun.target.position.set(0,7,0);scene.add(sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:100});sun.shadow.bias=-.00012;sun.shadow.normalBias=.025;scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:'#73786c',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(50,25,0x7c887e,0x7c887e);grid.position.y=-.018;grid.material.transparent=true;grid.material.opacity=.17;scene.add(grid);
const views={hero:{p:[28,17,41],t:[0,9.7,0]},front:{p:[0,10,46],t:[0,9.7,0]},eaves:{p:[13,20,21],t:[0,14.2,0]},timber:{p:[6,10.5,16],t:[0,9.2,4.5]},portal:{p:[0,1.78,13],t:[0,3.5,-6]},player:{p:[0,1.78,36],t:[0,8.4,0]},back:{p:[-24,14,-34],t:[0,9.1,0]}};
function view(name){const v=views[name]||views.hero;camera.position.fromArray(v.p);controls.target.fromArray(v.t);controls.update();document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));}
// Fixed-height scale reference, not a finished character or part of the exported asset.
const human=new THREE.Group(),cloth=new THREE.MeshStandardMaterial({color:0x343d3b,roughness:.95}),skin=new THREE.MeshStandardMaterial({color:0xb0a387,roughness:1});
const robe=new THREE.Mesh(new THREE.CylinderGeometry(.17,.29,1.4,12),cloth);robe.position.y=.86;human.add(robe);
const head=new THREE.Mesh(new THREE.SphereGeometry(.13,16,10),skin);head.position.y=1.65;human.add(head);
for(const x of [-.10,.10]){const foot=new THREE.Mesh(new THREE.BoxGeometry(.14,.11,.25),cloth);foot.position.set(x,.055,.04);human.add(foot);}
human.position.set(-2.0,0,6.7);human.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(human);
view('hero');document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));document.querySelector('#reset').onclick=()=>view('hero');
document.querySelector('#triangles').textContent=assetReport.triangles.toLocaleString('en-US');document.querySelector('#primitives').textContent=assetReport.primitives;
let gate;
document.querySelector('#wireframe').onchange=e=>gate?.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))m.wireframe=e.target.checked;});
const qaMode=import.meta.env.DEV&&new URLSearchParams(location.search).has('qa');
async function loadGate(revision='L0'){
if(busy)return;busy=true;
document.querySelectorAll('[data-revision]').forEach(b=>b.disabled=true);document.querySelector('#status').textContent='正在导入样板…';if(qaMode)window.__gateQA=undefined;
try{
 const format='components';const loader=new GLTFLoader(),next=new THREE.Group();const urls=revision==='L0'?partURLs:runtimeReport.levels[revision].assembly.map(n=>lodSources['../assets/qy-gate-runtime/'+n]);for(const g of await Promise.all(urls.map(url=>loader.loadAsync(url))))next.add(g.scene);
 // Separate glTF components reuse identical materials by name before GPU upload.
 const materialCache=new Map(),discarded=new Set(),discardedMaps=new Set();next.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(materialCache.has(m.name)){if(m!==materialCache.get(m.name)){discarded.add(m);for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(m[k])discardedMaps.add(m[k]);o.material=materialCache.get(m.name);}}else materialCache.set(m.name,m);});for(const t of discardedMaps)t.dispose();for(const m of discarded)m.dispose();
 if(gate){scene.remove(gate);const geometries=new Set(),materials=new Set(),textures=new Set();gate.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:[o.material])){materials.add(m);for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(m[k])textures.add(m[k]);}}});for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();}
 gate=next;currentLevel=revision;assetReport={...refinedReport,...runtimeReport.levels[revision]};gate.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material.wireframe=document.querySelector('#wireframe').checked;}});scene.add(gate);renderer.shadowMap.needsUpdate=true;dirty=true;
 document.querySelector('#triangles').textContent=assetReport.triangles.toLocaleString('en-US');document.querySelector('#primitives').textContent=assetReport.primitives;document.querySelector('#materials').textContent=assetReport.materials;document.querySelector('#maps').textContent=assetReport.textureImages;document.querySelector('#height').textContent=(assetReport.bounds[4]-assetReport.bounds[1]).toFixed(2);
 document.querySelectorAll('[data-revision]').forEach(b=>b.classList.toggle('active',b.dataset.revision===chosenMode));
 document.querySelector('#status').textContent='';document.querySelector('#runtime').textContent=`${revision} · ${(assetReport.triangles/95064*100).toFixed(1)}%原始面数 · ${format.toUpperCase()} 实际导入完成`;
 if(qaMode){
  const box=new THREE.Box3().setFromObject(gate);let triangles=0,vertices=0,meshes=0,invalid=0,degenerate=0,maxNormalError=0,maxTangentError=0,maxNTDot=0,missingTangents=0;const materials=new Set(),maps=new Set();
  gate.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,t=g.attributes.tangent;if(o.material.normalMap&&!t)missingTangents++;vertices+=p.count;triangles+=(g.index?.count||p.count)/3;
   for(const m of (Array.isArray(o.material)?o.material:[o.material])){materials.add(m);for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(m[k])maps.add(m[k].image);}
   for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),(uv?uv.getX(i):0),(uv?uv.getY(i):0)];if(!v.every(Number.isFinite))invalid++;maxNormalError=Math.max(maxNormalError,Math.abs(Math.hypot(...v.slice(3,6))-1));if(t){const tangent=[t.getX(i),t.getY(i),t.getZ(i),t.getW(i)];if(!tangent.every(Number.isFinite)||Math.abs(tangent[3])!==1)invalid++;maxTangentError=Math.max(maxTangentError,Math.abs(Math.hypot(...tangent.slice(0,3))-1));maxNTDot=Math.max(maxNTDot,Math.abs(v[3]*tangent[0]+v[4]*tangent[1]+v[5]*tangent[2]));}}
   for(let i=0;i<(g.index?.count||p.count);i+=3){const ids=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j),vs=ids.map(j=>new THREE.Vector3().fromBufferAttribute(p,j));if(new THREE.Vector3().crossVectors(vs[1].sub(vs[0]),vs[2].sub(vs[0])).lengthSq()<1e-16)degenerate++;}
  });
  window.__gateQA={ready:true,revision,format,referenceHumanHeight:new THREE.Box3().setFromObject(human).getSize(new THREE.Vector3()).y,lighting:{exposure:1.2,sun:4,hemi:2,environment:.38},maxTangentError,maxNTDot,missingTangents,triangles,vertices,meshes,materials:materials.size,textureImages:maps.size,invalid,maxNormalError,degenerate,bounds:[...box.min.toArray(),...box.max.toArray()],report:assetReport,setMask:on=>{if(on){scene.background=new THREE.Color(0x000000);scene.fog=null;floor.visible=grid.visible=human.visible=false;gate.traverse(o=>{if(o.isMesh){o.userData.maskMaterial=o.material;o.material=new THREE.MeshBasicMaterial({color:0xffffff,side:o.material.side});}});}else{scene.background=new THREE.Color('#374740');scene.fog=new THREE.Fog('#374740',90,180);floor.visible=grid.visible=human.visible=true;gate.traverse(o=>{if(o.isMesh&&o.userData.maskMaterial){o.material.dispose();o.material=o.userData.maskMaterial;delete o.userData.maskMaterial;}});}dirty=true;},proxyCount:proxy.boxes.length,sweep:(a,b)=>sweepAgent(a,b,proxy.boxes),getLevel:()=>currentLevel,getMode:()=>chosenMode,getProbe:()=>probeMotion?{...probeMotion,position:probe.position.toArray()}:null,setDistance:d=>{camera.position.set(0,lodCenter.y,d);controls.target.copy(lodCenter);controls.update();},view:name=>view(name),getCamera:()=>({position:camera.position.toArray(),target:controls.target.toArray()}),raycast:(origin,direction)=>{const r=new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...direction).normalize(),0,30);return r.intersectObject(gate,true).map(h=>h.distance);}};
 }
}catch(e){document.querySelector('#status').textContent='模型加载失败。请查看控制台与构建资源路径。';console.error(e);}
finally{busy=false;document.querySelectorAll('[data-revision]').forEach(b=>b.disabled=false);}
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
let dirty=true;controls.addEventListener('change',()=>dirty=true);addEventListener('resize',()=>dirty=true);document.querySelector('#wireframe').addEventListener('change',()=>dirty=true);

const proxyGroup=new THREE.Group();for(const b of proxy.boxes){const size=b.max.map((v,k)=>v-b.min[k]),geo=new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)),wire=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x9ef0be,depthTest:false,transparent:true,opacity:.8}));wire.position.fromArray(b.min.map((v,k)=>(v+b.max[k])/2));wire.renderOrder=9;proxyGroup.add(wire);}proxyGroup.visible=false;scene.add(proxyGroup);
const probe=new THREE.Mesh(new THREE.CapsuleGeometry(.45,.88,6,12),new THREE.MeshStandardMaterial({color:0x87ddc2,transparent:true,opacity:.6}));probe.visible=false;scene.add(probe);
document.querySelector('#proxy').onchange=e=>{proxyGroup.visible=e.target.checked;dirty=true;};
for(const b of document.querySelectorAll('[data-probe]'))b.onclick=()=>{const x=b.dataset.probe==='clear'?0:5.2;probe.position.set(x,.89,10);probe.visible=true;probeMotion={x,z:10,status:'moving',hit:null};document.querySelector('#probe-status').textContent='移动中…';dirty=true;};
let last=performance.now();renderer.setAnimationLoop(now=>{const dt=Math.min(.5,Math.max(0,(now-last)/1000));last=now;controls.update();camera.position.y=Math.max(.12,camera.position.y);if(chosenMode==='auto'&&!busy){const wanted=selectLOD(camera.position.distanceTo(lodCenter),currentLevel);if(wanted!==currentLevel)loadGate(wanted);}
 if(probeMotion?.status==='moving'){const a=[probeMotion.x,0,probeMotion.z],next=Math.max(-10,probeMotion.z-dt*4),b=[probeMotion.x,0,next],hit=sweepAgent(a,b,proxy.boxes);probeMotion.z=a[2]+(next-a[2])*Math.max(0,hit.fraction-.0001);probe.position.z=probeMotion.z;if(hit.blocked){probeMotion.status='blocked';probeMotion.hit=hit.hit;document.querySelector('#probe-status').textContent='被门墩代理阻挡（阳性对照）';}else if(next<=-10){probeMotion.status='clear';document.querySelector('#probe-status').textContent='净口穿行完成（独立代理）';}dirty=true;}
 if(dirty){renderer.render(scene,camera);dirty=false;}});
document.querySelectorAll('[data-revision]').forEach(b=>b.onclick=()=>{chosenMode=b.dataset.revision;document.querySelectorAll('[data-revision]').forEach(x=>x.classList.toggle('active',x===b));if(chosenMode!=='auto')loadGate(chosenMode);});
loadGate();
