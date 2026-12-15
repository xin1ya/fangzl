import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import refinedReport from '../assets/qy-gate-v02/asset-report.json';
import oldReport from '../assets/qy-gate-v01/asset-report.json';
let assetReport=refinedReport;
const assetURL=new URL('../assets/qy-gate-v01/original-gate.gltf',import.meta.url).href;
const partURLs=[new URL('../assets/qy-gate-v02/part-stone.gltf',import.meta.url).href,new URL('../assets/qy-gate-v02/part-wood.gltf',import.meta.url).href,new URL('../assets/qy-gate-v02/part-roof.gltf',import.meta.url).href,new URL('../assets/qy-gate-v02/part-metal.gltf',import.meta.url).href,new URL('../assets/qy-gate-v02/part-endgrain.gltf',import.meta.url).href];
const scene=new THREE.Scene();scene.background=new THREE.Color('#374740');scene.fog=new THREE.Fog('#374740',55,120);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.08,160);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;document.querySelector('#view').appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=.8;controls.maxDistance=60;controls.maxPolarAngle=Math.PI*.53;
const environment=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(renderer);const env=pmrem.fromScene(environment,.05);scene.environment=env.texture;scene.environmentIntensity=.38;environment.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xdce9e6,0x6e6354,2));
const sun=new THREE.DirectionalLight(0xffe1ac,4);sun.position.set(-14,24,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:75});sun.shadow.bias=-.00012;sun.shadow.normalBias=.025;scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:'#73786c',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(50,25,0x7c887e,0x7c887e);grid.position.y=-.018;grid.material.transparent=true;grid.material.opacity=.17;scene.add(grid);
const views={hero:{p:[23,14,29],t:[0,4,0]},front:{p:[0,7,35],t:[0,4,0]},eaves:{p:[10,10,12],t:[5.4,7.65,3.8]},timber:{p:[8,5.1,9],t:[5.2,4.2,4]},portal:{p:[0,2.1,11],t:[0,2.6,-1]}};
function view(name){const v=views[name]||views.hero;camera.position.fromArray(v.p);controls.target.fromArray(v.t);controls.update();document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));}
view('hero');document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));document.querySelector('#reset').onclick=()=>view('hero');
document.querySelector('#triangles').textContent=assetReport.triangles.toLocaleString('en-US');document.querySelector('#primitives').textContent=assetReport.primitives;
let gate;
document.querySelector('#wireframe').onchange=e=>gate?.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))m.wireframe=e.target.checked;});
const qaMode=import.meta.env.DEV&&new URLSearchParams(location.search).has('qa');
async function loadGate(revision='v02'){
document.querySelectorAll('[data-revision]').forEach(b=>b.disabled=true);document.querySelector('#status').textContent='正在导入样板…';if(qaMode)window.__gateQA=undefined;
try{
 const requested=new URLSearchParams(location.search).get('format'),format=qaMode&&['glb','combined'].includes(requested)?requested:'gltf';
 const loader=new GLTFLoader();let next;
 if(revision==='v01')next=(await loader.loadAsync(assetURL)).scene;
 else if(format==='glb')next=(await loader.loadAsync('/assets/qy-gate-v02/original-gate.glb')).scene;
 else if(qaMode&&new URLSearchParams(location.search).get('format')==='combined')next=(await loader.loadAsync('/assets/qy-gate-v02/original-gate.gltf')).scene;
 else{next=new THREE.Group();for(const g of await Promise.all(partURLs.map(url=>loader.loadAsync(url))))next.add(g.scene);}
 if(gate){scene.remove(gate);const geometries=new Set(),materials=new Set(),textures=new Set();gate.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:[o.material])){materials.add(m);for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(m[k])textures.add(m[k]);}}});for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();}
 gate=next;assetReport=revision==='v01'?oldReport:refinedReport;gate.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material.wireframe=document.querySelector('#wireframe').checked;}});scene.add(gate);dirty=true;
 document.querySelector('#triangles').textContent=assetReport.triangles.toLocaleString('en-US');document.querySelector('#primitives').textContent=assetReport.primitives;document.querySelector('#materials').textContent=assetReport.materials;document.querySelector('#maps').textContent=assetReport.textureImages;
 document.querySelectorAll('[data-revision]').forEach(b=>b.classList.toggle('active',b.dataset.revision===revision));
 document.querySelector('#status').textContent='';document.querySelector('#runtime').textContent=`${revision==='v01'?'第一版':'细化版'} · ${format.toUpperCase()} 实际导入完成`;
 if(qaMode){
  const box=new THREE.Box3().setFromObject(gate);let triangles=0,vertices=0,meshes=0,invalid=0,degenerate=0,maxNormalError=0,maxTangentError=0,maxNTDot=0,missingTangents=0;const materials=new Set(),maps=new Set();
  gate.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,t=g.attributes.tangent;if(o.material.normalMap&&!t)missingTangents++;vertices+=p.count;triangles+=(g.index?.count||p.count)/3;
   for(const m of (Array.isArray(o.material)?o.material:[o.material])){materials.add(m);for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(m[k])maps.add(m[k].image);}
   for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),(uv?uv.getX(i):0),(uv?uv.getY(i):0)];if(!v.every(Number.isFinite))invalid++;maxNormalError=Math.max(maxNormalError,Math.abs(Math.hypot(...v.slice(3,6))-1));if(t){const tangent=[t.getX(i),t.getY(i),t.getZ(i),t.getW(i)];if(!tangent.every(Number.isFinite)||Math.abs(tangent[3])!==1)invalid++;maxTangentError=Math.max(maxTangentError,Math.abs(Math.hypot(...tangent.slice(0,3))-1));maxNTDot=Math.max(maxNTDot,Math.abs(v[3]*tangent[0]+v[4]*tangent[1]+v[5]*tangent[2]));}}
   for(let i=0;i<(g.index?.count||p.count);i+=3){const ids=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j),vs=ids.map(j=>new THREE.Vector3().fromBufferAttribute(p,j));if(new THREE.Vector3().crossVectors(vs[1].sub(vs[0]),vs[2].sub(vs[0])).lengthSq()<1e-16)degenerate++;}
  });
  window.__gateQA={ready:true,revision,format,lighting:{exposure:1.2,sun:4,hemi:2,environment:.38},maxTangentError,maxNTDot,missingTangents,triangles,vertices,meshes,materials:materials.size,textureImages:maps.size,invalid,maxNormalError,degenerate,bounds:[...box.min.toArray(),...box.max.toArray()],report:assetReport,view:name=>view(name),getCamera:()=>({position:camera.position.toArray(),target:controls.target.toArray()}),raycast:(origin,direction)=>{const r=new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...direction).normalize(),0,30);return r.intersectObject(gate,true).map(h=>h.distance);}};
 }
}catch(e){document.querySelector('#status').textContent='模型加载失败。请查看控制台与构建资源路径。';console.error(e);}
finally{document.querySelectorAll('[data-revision]').forEach(b=>b.disabled=false);}
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
let dirty=true;controls.addEventListener('change',()=>dirty=true);addEventListener('resize',()=>dirty=true);document.querySelector('#wireframe').addEventListener('change',()=>dirty=true);
renderer.setAnimationLoop(()=>{controls.update();camera.position.y=Math.max(.12,camera.position.y);if(dirty){renderer.render(scene,camera);dirty=false;}});

document.querySelectorAll('[data-revision]').forEach(b=>b.onclick=()=>loadGate(b.dataset.revision));
loadGate();
