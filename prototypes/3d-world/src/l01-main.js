import * as THREE from 'three';
import { dragLook, lookDirection, orbitOffset, groundMove } from './camera-controls.js';
import layout from '../../../docs/m1-layout/layout.json';
import { createLayoutModel, createJourney } from './l01-model.js';
import { buildLayoutScene } from './l01-scene.js';
import { FrameMetrics } from './frame-metrics.js';
import { resolveCameraPosition, isCameraPointBlocked } from './camera-collision.js';
const $=id=>document.getElementById(id),view=$('view');
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(error){view.textContent='当前浏览器无法启动 WebGL，请使用支持 WebGL 2 的浏览器。';throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.domElement.setAttribute('aria-label','L0.1大型宗门核心灰盒');renderer.domElement.tabIndex=0;view.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0xc4d3d1);scene.fog=new THREE.Fog(0xc4d3d1,180,550);
scene.add(new THREE.HemisphereLight(0xeaf1f0,0x526854,2.5));
const sun=new THREE.DirectionalLight(0xffe8c2,2.6);sun.position.set(-80,140,70);scene.add(sun);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,650);
const model=createLayoutModel(layout),journey=createJourney(model),world=buildLayoutScene(model);scene.add(world.root);
const player=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.28,layout.assumptions.player_height_m-.56,4,8),new THREE.MeshStandardMaterial({color:0x304944}));body.position.y=layout.assumptions.player_height_m/2;player.add(body);
const face=new THREE.Mesh(new THREE.BoxGeometry(.18,.13,.05),new THREE.MeshStandardMaterial({color:0xd8c59f}));face.position.set(0,1.35,.3);player.add(face);scene.add(player);
const herbMeshes=journey.herbs.map(h=>{
  const mesh=new THREE.Mesh(new THREE.OctahedronGeometry(.65),new THREE.MeshStandardMaterial({color:0x5dac83,emissive:0x20522e,emissiveIntensity:.6}));mesh.position.set(h.x,h.y+1,h.z);scene.add(mesh);return mesh;
});
const meter=new FrameMetrics(),keys=new Set();let yaw=0,pitch=-.32,last=null,drag=null,stickId=null,stick={x:0,y:0};
let cameraFailures=0,groundFailures=0,frames=0;
function cameraStep(dt,initial=false){
  const p=journey.state.position,target=new THREE.Vector3(p.x,p.y+1.2,p.z);
  const boom=orbitOffset(yaw,pitch);
  const offset=new THREE.Vector3(boom.x,boom.y,boom.z);
  const desired=initial?target.clone().add(offset):camera.position.clone().lerp(target.clone().add(offset),1-Math.exp(-10*dt));
  const nearHeight=camera.near*Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  const padding=Math.max(.3,Math.hypot(nearHeight,nearHeight*camera.aspect,camera.near)+.1);
  camera.position.copy(resolveCameraPosition(target,desired,world.cameraBoxes,{padding,groundHeight:world.groundHeight}));
  const direction=lookDirection(yaw,pitch);
  camera.lookAt(camera.position.clone().add(new THREE.Vector3(direction.x,direction.y,direction.z)));
  if(isCameraPointBlocked(camera.position,world.cameraBoxes,padding))cameraFailures++;
  if(camera.position.y<world.groundHeight(camera.position.x,camera.position.z)+padding-1e-6)groundFailures++;
}
function interact(){journey.interact();$('message').textContent=journey.state.lastMessage;}
function clearInput(){keys.clear();stick={x:0,y:0};stickId=null;drag=null;$('stick').style.transform='';}
window.addEventListener('keydown',e=>{
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)interact();
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',clearInput);
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;renderer.domElement.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;({yaw,pitch}=dragLook(yaw,pitch,e.clientX-drag.x,e.clientY-drag.y));drag.x=e.clientX;drag.y=e.clientY;});
for(const type of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(type,()=>drag=null);
const pad=$('joystick');
function updateStick(e){const r=pad.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const d=Math.max(36,Math.hypot(x,y));stick={x:x/d,y:-y/d};$('stick').style.transform=`translate(${stick.x*36}px,${-stick.y*36}px)`;}
pad.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;pad.setPointerCapture(e.pointerId);updateStick(e);});
pad.addEventListener('pointermove',e=>{if(e.pointerId===stickId)updateStick(e);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,e=>{if(e.pointerId===stickId){stickId=null;stick={x:0,y:0};$('stick').style.transform='';}});
$('interact').addEventListener('click',interact);
// Plan is read-only: no teleport, automatic route following or game reward edits.
const svg=$('map'),ns='http://www.w3.org/2000/svg';
function draw(tag,attributes){const el=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attributes))el.setAttribute(key,value);svg.appendChild(el);return el;}
const mx=x=>(x+200)*.65,mz=z=>(z+200)*.65;
for(const b of layout.buildings)draw('rect',{x:mx(b.x-b.w/2),y:mz(b.z-b.d/2),width:b.w*.65,height:b.d*.65,fill:b.tier==='A'?'#96a9a2':'#455c58'});
for(const e of model.edges)draw('line',{x1:mx(e.a.x),y1:mz(e.a.z),x2:mx(e.b.x),y2:mz(e.b.z),stroke:e.kind==='stairs'?'#d2b77b':'#829d94','stroke-width':2});
for(const h of journey.herbs)draw('circle',{cx:mx(h.x),cy:mz(h.z),r:3,fill:'#6ee0a2'});
const marker=draw('circle',{cx:mx(journey.state.position.x),cy:mz(journey.state.position.z),r:4,fill:'#ffe4a2',stroke:'#111','stroke-width':1});
function frame(now){
  requestAnimationFrame(frame);if(document.hidden){last=null;return;}
  const raw=last===null?0:Math.max(0,(now-last)/1000);last=now;const dt=Math.min(.05,raw),report=meter.sample(raw);
  let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+stick.x;
  let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))+stick.y;
  const movement=groundMove(x,forward,yaw);
  const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?7.2:4.4;
  const dx=movement.x*speed*dt,dz=movement.z*speed*dt;
  journey.tick(dt,dx,dz);const s=journey.state;player.position.set(s.position.x,s.position.y,s.position.z);
  if(Math.hypot(dx,dz)>.001)player.rotation.y=Math.atan2(dx,dz);
  for(let i=0;i<herbMeshes.length;i++)herbMeshes[i].visible=!journey.herbs[i].harvested;
  cameraStep(dt);frames++;renderer.render(scene,camera);
  $('journey').textContent=s.away?`探索中 · 携带 ${s.carried} 株`:`广场 · 累计带回 ${s.returned} 株`;
  $('position').textContent=`${s.position.x.toFixed(1)}, ${s.position.y.toFixed(2)}, ${s.position.z.toFixed(1)}`;
  $('message').textContent=s.lastMessage;
  if(report){$('fps').textContent=`${Math.round(report.fps)} FPS`;$('fps').title=`前台短窗口 · P95 ${report.p95Ms.toFixed(1)}ms · 非设备验收`;}
  marker.setAttribute('cx',mx(s.position.x));marker.setAttribute('cy',mz(s.position.z));
}
document.addEventListener('visibilitychange',()=>{clearInput();last=null;meter.reset();$('fps').textContent='—';$('fps').title='';});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.setSize(innerWidth,innerHeight);});
player.position.copy(new THREE.Vector3(journey.state.position.x,journey.state.position.y,journey.state.position.z));cameraStep(0,true);
if(import.meta.env.DEV)Object.defineProperty(window,'__l01Debug',{value:Object.freeze({
  getState:()=>JSON.parse(JSON.stringify({...journey.state,herbs:journey.herbs,camera:camera.position.toArray(),yaw,pitch,viewDirection:camera.getWorldDirection(new THREE.Vector3()),cameraFailures,groundFailures,frames,metrics:meter.lastReport,stats:world.stats,drawCalls:renderer.info.render.calls})),
  routeTo:id=>model.route('N10',id),
  canStand:(x,z)=>model.canStand(x,z),
}),configurable:false});
requestAnimationFrame(frame);
