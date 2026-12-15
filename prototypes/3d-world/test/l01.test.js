import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { orbitOffset } from '../src/camera-controls.js';
import { createLayoutModel,createJourney,profileHeight } from '../src/l01-model.js';
import { buildLayoutScene } from '../src/l01-scene.js';
import { resolveCameraPosition,isCameraPointBlocked } from '../src/camera-collision.js';
const layout=JSON.parse(fs.readFileSync(new URL('../../../docs/m1-layout/layout.json',import.meta.url),'utf8'));
const model=createLayoutModel(layout);
function walk(journey,points,onFrame=()=>{}){
  for(const target of points){
    let guard=0;
    while(Math.hypot(target.x-journey.state.position.x,target.z-journey.state.position.z)>1e-6){
      const p=journey.state.position,dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),step=Math.min(d,7.2*.05),before={...p};
      journey.tick(.05,dx/d*step,dz/d*step);
      assert.ok(Math.hypot(journey.state.position.x-before.x,journey.state.position.z-before.z)>.00001,`stuck approaching ${target.id} at ${JSON.stringify(before)}`);
      assert.ok(model.canStand(journey.state.position.x,journey.state.position.z));onFrame(journey.state.position);
      assert.ok(++guard<5000,'route guard');
    }
  }
}
test('accepted data creates 25 nodes, 24 edges, 36 placeholders; no mutation',()=>{
 const before=JSON.stringify(layout);const m=createLayoutModel(layout);assert.equal(m.nodes.size,25);assert.equal(m.edges.length,24);assert.equal(layout.buildings.length,36);assert.equal(JSON.stringify(layout),before);
 assert.deepEqual(createJourney(m).state.position,{x:0,y:23.36,z:-20});
});
test('all stair flight/landing profiles honor designed endpoints, risers and minimum landing length',()=>{
 for(const e of model.edges.filter(e=>e.kind==='stairs')){
  assert.ok(Math.abs(profileHeight(e.profile,0)-e.a.y)<1e-8);assert.ok(Math.abs(profileHeight(e.profile,e.length)-e.b.y)<1e-8);
  assert.equal(e.profile.filter(p=>p.kind==='flight').reduce((n,p)=>n+p.risers,0),e.risers);
  for(const p of e.profile.filter(p=>p.kind==='flat'&&p.start>1&&p.end<e.length-1))assert.ok(p.end-p.start>=2-1e-8);
  let previous=profileHeight(e.profile,0);for(let d=.1;d<e.length;d+=.1){const h=profileHeight(e.profile,d);assert.ok(Math.abs(h-previous)<.06);previous=h;}
 }
});
test('water, closed courts and building interiors blocked; portal/bridgeheads open',()=>{
 assert.equal(model.canStand(0,78),false);assert.equal(model.canStand(24,78),true);assert.equal(model.canStand(26.8,78),false);
 assert.equal(model.canStand(24,22),true);assert.equal(model.canStand(31,22),false);
 assert.equal(model.canStand(0,-76),false);assert.equal(model.canStand(-96,-38),false);assert.equal(model.canStand(140,120),false);
 for(const z of [58,62,66,69,87,90,94,98])assert.equal(model.canStand(24,z),true,`${z}`);
});
test('movement substeps cannot tunnel from walkable land across unbridged water',()=>{
 const p={x:-30,y:8,z:114},next=model.move(p,0,-80);assert.ok(next.z>87);assert.ok(model.canStand(next.x,next.z));
 assert.throws(()=>model.move(p,NaN,0));
});
for(const id of ['H01','H02','H03'])test(`${id}: actual model walking, harvesting, return, no duplicate reward, regeneration`,t=>{
 const j=createJourney(model),points=model.route('N10',id),visited=[];
 walk(j,points,p=>{if(p.z>69&&p.z<87){assert.ok(Math.abs(p.x-24)<2.55);visited.push(p.z);}});
 assert.ok(visited.length>10);j.interact();assert.equal(j.state.total,1);assert.equal(j.state.carried,1);j.interact();assert.equal(j.state.total,1);
 walk(j,[...points].reverse());assert.equal(j.state.returned,1);assert.equal(j.state.carried,0);assert.equal(j.state.away,false);
 const returned=j.state.returned;j.tick(.05);assert.equal(j.state.returned,returned);
 assert.equal(j.herbs.find(h=>h.id===id).harvested,false);
 assert.ok(j.state.distance>409&&j.state.distance<491);t.diagnostic(JSON.stringify({id,distance:j.state.distance,simulationSeconds:j.state.elapsed,returned:j.state.returned}));
});
test('upper hall is reachable optional branch, not required for harvest or plaza return',()=>{
 const j=createJourney(model);walk(j,model.route('N10','N17'));assert.ok(Math.abs(j.state.position.y-54.08)<1e-7);walk(j,model.route('N10','N17').reverse());assert.equal(j.state.away,false);
 for(const id of ['H01','H02','H03'])assert.equal(model.route('N10',id).some(n=>n.id==='N17'),false);
});
test('real merged Three geometry finite, 36 building masses, 288 visual risers, two landing platforms',()=>{
 const scene=buildLayoutScene(model,{labels:false});assert.deepEqual(scene.stats,{buildings:36,visualRisers:288,bridgeLandings:2});scene.root.updateMatrixWorld(true);
 scene.root.traverse(o=>{if(!o.isMesh)return;assert.ok(o.matrixWorld.elements.every(Number.isFinite));assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));assert.ok(o.material.isMaterial);});
});
test('camera near-plane clearance at every node and 24 yaw × 5 pitch samples, using built scene proxies',()=>{
 const world=buildLayoutScene(model,{labels:false});
 for(const n of model.nodes.values())for(let i=0;i<24;i++)for(const pitch of [-1.2,-.32,0,.8,1.3]){
  const target=new THREE.Vector3(n.x,n.y+1.2,n.z),yaw=i*Math.PI/12;
  const boom=orbitOffset(yaw,pitch);
  const desired=target.clone().add(new THREE.Vector3(boom.x,boom.y,boom.z));
  const actual=resolveCameraPosition(target,desired,world.cameraBoxes,{groundHeight:world.groundHeight});
  assert.equal(isCameraPointBlocked(actual,world.cameraBoxes),false,`${n.id}/${i}`);
  assert.ok(actual.y>=world.groundHeight(actual.x,actual.z)+.3-1e-7,`${n.id}/${i} ground`);
 }
});
