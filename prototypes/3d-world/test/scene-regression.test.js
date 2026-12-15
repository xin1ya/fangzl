// Real Three.js scene/geometry/materials with a stub renderer and DOM.
// This proves source integration, not WebGL rendering or user-device performance.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import { dragLook, lookDirection, orbitOffset, groundMove } from '../src/camera-controls.js';
import { WorldCollision } from '../src/collision.js';
import { FrameMetrics } from '../src/frame-metrics.js';
import { collectCameraObstacles, resolveCameraPosition, isCameraPointBlocked } from '../src/camera-collision.js';

function loadScene() {
  const elements=new Map(),listeners=new Map();let raf;
  const document={hidden:false,getElementById(id){return this.querySelector(`#${id}`);},querySelector(selector){
    if(!elements.has(selector))elements.set(selector,{textContent:'',innerHTML:'',title:'',style:{},
      classList:{add(){},remove(){},toggle(){}},appendChild(){},addEventListener(){},setPointerCapture(){},releasePointerCapture(){},
      getBoundingClientRect(){return {left:0,top:0,width:120,height:120};}});
    return elements.get(selector);
  },addEventListener(name,handler){listeners.set(name,handler);}};
  const window={innerWidth:1280,innerHeight:720,devicePixelRatio:1,addEventListener(){}};
  class Renderer {constructor(){this.shadowMap={};this.domElement={addEventListener(){},setAttribute(){}};this.info={render:{calls:0}};}
    setPixelRatio(){}setSize(){}render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);}}
  const source=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
    .replace(/^import .*?;\r?\n/gm,'').replaceAll('import.meta.env.DEV','true');
  const context=vm.createContext({THREE:{...THREE,WebGLRenderer:Renderer},WorldCollision,FrameMetrics,
    collectCameraObstacles,resolveCameraPosition,dragLook,lookDirection,orbitOffset,groundMove,document,window,performance:{now:()=>0},console,
    requestAnimationFrame:callback=>{raf=callback;}});
  vm.runInContext(source+ '\nglobalThis.probe={scene,player,camera,cameraObstacles,collision,terrainY,frameMetrics,addBox,updateCamera,keys,update};',context);
  return {context,document,window,elements,listeners,probe:context.probe,step:time=>raf(time)};
}

test('real scene has 130 valid path meshes; every static mesh matrix is finite', () => {
  const {probe}=loadScene();let roads=0,meshes=0;
  probe.scene.updateMatrixWorld(true);
  probe.scene.traverse(object=>{
    if(!object.isMesh)return;meshes++;
    assert.ok(object.matrixWorld.elements.every(Number.isFinite),object.name);
    const materials=Array.isArray(object.material)?object.material:[object.material];
    assert.ok(materials.every(material=>material.isMaterial),object.name);
    if(object.name==='山道石板')roads++;
  });
  assert.equal(roads,130);assert.ok(meshes>130);
  assert.throws(()=>probe.addBox('bad',[1,1,1],new THREE.MeshStandardMaterial(),[0,0,0]),/position/);
});

test('spawn camera starts near player, and historical hall target no longer puts it inside a static proxy',(t)=>{
  const {probe}=loadScene();
  assert.ok(probe.camera.position.distanceTo(probe.player.position)<12);
  assert.equal(isCameraPointBlocked(probe.camera.position,probe.cameraObstacles),false);
  // Exact historical audit location: legal player (-11,-63), old camera inside wooden-hall.
  assert.equal(probe.collision.isBlocked(-11,-63),false);
  probe.player.position.set(-11,probe.terrainY(-11,-63),-63);
  probe.camera.position.set(-11,6.155474589280364,-71.5);
  assert.equal(isCameraPointBlocked(probe.camera.position,probe.cameraObstacles),true);
  for(let i=0;i<120;i++){
    probe.updateCamera(1/60);
    assert.equal(isCameraPointBlocked(probe.camera.position,probe.cameraObstacles),false);
  }
  t.diagnostic(JSON.stringify({playerXZ:[-11,-63],camera:probe.camera.position.toArray(),blocked:false}));
});

test('main RAF measures raw 10 FPS but keeps simulation clamped; hidden time is excluded',()=>{
  const {step,window,document,listeners,elements}=loadScene();
  step(0);for(let i=1;i<=7;i++)step(i*100);
  const state=window.__qingyunDebug.getState();
  assert.ok(Math.abs(state.frameMetrics.fps-10)<1e-8);
  assert.ok(Math.abs(state.elapsed-.35)<1e-8);
  assert.equal(elements.get('#fps').textContent,'10 FPS');
  document.hidden=true;listeners.get('visibilitychange')();step(60000);
  assert.equal(window.__qingyunDebug.getState().frameMetrics,null);
  assert.equal(window.__qingyunDebug.getState().elapsed,state.elapsed);
  document.hidden=false;listeners.get('visibilitychange')();step(70000);
  assert.equal(window.__qingyunDebug.getState().frameMetrics,null);
  for(let i=1;i<=7;i++)step(70000+i*100);
  assert.ok(Math.abs(window.__qingyunDebug.getState().frameMetrics.fps-10)<1e-8);
});

test('legacy keyboard D/A project to screen right/left at spawn',()=>{
 const {probe}=loadScene();const forward=probe.camera.getWorldDirection(new THREE.Vector3());
 const right=forward.clone().cross(new THREE.Vector3(0,1,0)).normalize();
 for(const [key,sign] of [['KeyD',1],['KeyA',-1]]){
  const before=probe.player.position.clone();probe.keys.add(key);probe.update(.05);probe.keys.delete(key);
  assert.ok(probe.player.position.clone().sub(before).dot(right)*sign>0);
 }
});
