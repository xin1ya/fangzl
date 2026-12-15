import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Vector3 } from 'three';
import { createLayoutModel,createJourney } from '../src/l01-model.js';
import { buildLayoutScene } from '../src/l01-scene.js';
import { orbitOffset,LOOK_LIMITS } from '../src/camera-controls.js';
import { resolveCameraPosition,isCameraPointBlocked } from '../src/camera-collision.js';
const layout=JSON.parse(fs.readFileSync(new URL('../../../docs/m1-layout/layout.json',import.meta.url),'utf8'));
const model=createLayoutModel(layout),world=buildLayoutScene(model,{labels:false});
for(const destination of ['N17','H01','H02','H03'])test(`${destination}: continuous walking, rotating/pitching smoothed camera, out and back`,t=>{
 const journey=createJourney(model),route=model.route('N10',destination);let frames=0,maxHeightChange=0;
 let camera=new Vector3(0,25,-24);
 for(const n of [...route,...route.slice(0,-1).reverse()]){
  let budget=5000;
  while(Math.hypot(n.x-journey.state.position.x,n.z-journey.state.position.z)>1e-6){
   assert.ok(--budget>0,`stuck ${n.id}`);
   const p=journey.state.position,dx=n.x-p.x,dz=n.z-p.z,d=Math.hypot(dx,dz),step=Math.min(d,.36);
   journey.tick(.05,dx/d*step,dz/d*step);const next=journey.state.position;
   assert.ok(model.canStand(next.x,next.z));maxHeightChange=Math.max(maxHeightChange,Math.abs(next.y-p.y));
   const target=new Vector3(next.x,next.y+1.2,next.z),yaw=frames*.071;
   const pitch=(LOOK_LIMITS.minPitch+LOOK_LIMITS.maxPitch)/2+Math.sin(frames*.039)*(LOOK_LIMITS.maxPitch-LOOK_LIMITS.minPitch)/2;
   const boom=orbitOffset(yaw,pitch),desired=camera.clone().lerp(target.clone().add(new Vector3(boom.x,boom.y,boom.z)),1-Math.exp(-10*.05));
   camera=resolveCameraPosition(target,desired,world.cameraBoxes,{groundHeight:world.groundHeight});
   assert.ok(camera.toArray().every(Number.isFinite));
   assert.equal(isCameraPointBlocked(camera,world.cameraBoxes),false,`${destination} frame ${frames}`);
   assert.ok(camera.y>=world.groundHeight(camera.x,camera.z)+.3-1e-7,`${destination} ground ${frames}`);
   frames++;
  }
 }
 assert.equal(journey.state.away,false);assert.ok(maxHeightChange<.21);
 t.diagnostic(JSON.stringify({destination,frames,distance:journey.state.distance,maxHeightChange}));
});
test('edge-side attempts remain on supported space and cannot cut through closed buildings',t=>{
 let samples=0,bridgeWaterAssertions=0,closedBuildingAssertions=0;
 assert.ok([layout.water.minZ,layout.water.maxZ,layout.bridge.center_x,layout.bridge.clear_width_m,layout.assumptions.player_radius_m].every(Number.isFinite));
 assert.ok(layout.buildings.some(b=>b.portal===true));
 for(const edge of model.edges){
  for(let d=2;d<edge.length-2;d+=2)for(const side of [-1,1]){
   const start={x:edge.a.x+edge.ux*d,z:edge.a.z+edge.uz*d};start.y=model.heightAt(start.x,start.z);
   assert.ok(model.canStand(start.x,start.z));
   const end=model.move(start,edge.uz*side*12,-edge.ux*side*12);
   assert.ok(model.canStand(end.x,end.z));assert.ok(Number.isFinite(end.y));
   for(const b of layout.buildings.filter(b=>!b.portal)){assert.ok(!(Math.abs(end.x-b.x)<b.w/2&&Math.abs(end.z-b.z)<b.d/2));closedBuildingAssertions++;}
   // Side motion may join a genuinely adjacent plaza/branch, not an invisible wall.
   if(edge.kind==='bridge'&&end.z>layout.water.minZ&&end.z<layout.water.maxZ){assert.ok(Math.abs(end.x-layout.bridge.center_x)<=layout.bridge.clear_width_m/2-layout.assumptions.player_radius_m+1e-7);bridgeWaterAssertions++;}
   samples++;
  }
 }
 assert.ok(bridgeWaterAssertions>0);assert.ok(closedBuildingAssertions>0);
 t.diagnostic(JSON.stringify({sideAttemptSamples:samples,bridgeWaterAssertions,closedBuildingAssertions}));
});
test('both bridgeheads and stair joins can be crossed bidirectionally with small lateral offsets',()=>{
 for(const e of model.edges.filter(e=>['stairs','bridge'].includes(e.kind))){
  for(const offset of [-1,0,1])for(const reverse of [false,true]){
   const a=reverse?e.b:e.a,b=reverse?e.a:e.b;
   let p={x:a.x+e.uz*offset,y:a.y,z:a.z-e.ux*offset};
   const goal={x:b.x+e.uz*offset,z:b.z-e.ux*offset};let guard=0;
   while(Math.hypot(goal.x-p.x,goal.z-p.z)>.001){
    const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz),step=Math.min(d,.18),next=model.move(p,dx/d*step,dz/d*step);
    assert.ok(Math.hypot(next.x-p.x,next.z-p.z)>.0001,`${e.id}/${offset}/${reverse}`);p=next;assert.ok(++guard<1000);
   }
   assert.ok(Math.abs(p.y-b.y)<1e-6);
  }
 }
});
