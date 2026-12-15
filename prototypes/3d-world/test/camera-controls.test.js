import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { dragLook, lookDirection, orbitOffset, groundMove, LOOK_LIMITS } from '../src/camera-controls.js';
import { resolveCameraPosition } from '../src/camera-collision.js';
const vector=v=>new THREE.Vector3(v.x,v.y,v.z);
test('upward drag crosses the horizon; downward drag looks down',()=>{
 const up=dragLook(0,-.32,0,-200);assert.ok(up.pitch>0);assert.ok(lookDirection(up.yaw,up.pitch).y>0);
 const down=dragLook(up.yaw,up.pitch,0,300);assert.ok(down.pitch<0);assert.ok(lookDirection(down.yaw,down.pitch).y<0);
});
test('pitch limits allow 75 degrees up and 70 down without flipping',()=>{
 assert.equal(dragLook(0,0,0,-1e5).pitch,LOOK_LIMITS.maxPitch);
 assert.equal(dragLook(0,0,0,1e5).pitch,LOOK_LIMITS.minPitch);
 assert.ok(Math.cos(LOOK_LIMITS.maxPitch)>0);assert.ok(Math.cos(LOOK_LIMITS.minPitch)>0);
});
test('upward view does not put follow camera underground or force it against player',()=>{
 const target=new THREE.Vector3(0,1.2,0);
 for(const pitch of [0,.4,LOOK_LIMITS.maxPitch]){
  const desired=target.clone().add(vector(orbitOffset(0,pitch)));
  const actual=resolveCameraPosition(target,desired,[],{groundHeight:()=>0});
  assert.ok(actual.distanceTo(target)>4.6);assert.ok(actual.y>=1.2-1e-8);
  const camera=new THREE.PerspectiveCamera();camera.position.copy(actual);camera.lookAt(actual.clone().add(vector(lookDirection(0,pitch))));
  assert.ok(camera.getWorldDirection(new THREE.Vector3()).y>=-1e-8);
 }
});
test('A/D are screen-left/right against actual Three camera axes at 24 headings and 5 pitches',()=>{
 for(let i=0;i<24;i++)for(const pitch of [-1.2,-.32,0,.8,LOOK_LIMITS.maxPitch]){
  const yaw=i*Math.PI/12,camera=new THREE.PerspectiveCamera();camera.lookAt(vector(lookDirection(yaw,pitch)));camera.updateMatrixWorld(true);
  const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0).normalize();
  assert.ok(vector(groundMove(1,0,yaw)).dot(right)>.999999);
  assert.ok(vector(groundMove(-1,0,yaw)).dot(right)<-.999999);
 }
});
test('forward stays on the horizontal camera heading at all rotations',()=>{
 for(let i=0;i<24;i++){
  const yaw=i*Math.PI/12,forward=vector(lookDirection(yaw,.8));forward.y=0;forward.normalize();
  assert.ok(vector(groundMove(0,1,yaw)).dot(forward)>.999999);
  assert.ok(vector(groundMove(0,-1,yaw)).dot(forward)<-.999999);
 }
});
test('diagonal movement is normalized and analog stick magnitude retained',()=>{
 assert.ok(Math.abs(vector(groundMove(1,1,1)).length()-1)<1e-9);
 assert.ok(Math.abs(vector(groundMove(.2,0,1)).length()-.2)<1e-9);
 assert.equal(vector(groundMove(0,0,0)).length(),0);
});
test('horizontal dragging turns toward that screen side',()=>{
 const before=vector(lookDirection(0,0)),right=before.clone().cross(new THREE.Vector3(0,1,0));
 const after=dragLook(0,0,100,0);assert.ok(vector(lookDirection(after.yaw,0)).dot(right)>0);
});
test('invalid controls are rejected rather than poisoning camera matrices',()=>{
 assert.throws(()=>dragLook(0,0,NaN,0));assert.throws(()=>groundMove(0,1,Infinity));assert.throws(()=>orbitOffset(0,0,0));
});
