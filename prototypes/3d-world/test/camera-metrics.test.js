import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3, Scene, Mesh, BoxGeometry, MeshStandardMaterial } from 'three';
import { FrameMetrics } from '../src/frame-metrics.js';
import { collectCameraObstacles, resolveCameraPosition, isCameraPointBlocked } from '../src/camera-collision.js';
const vec = (x, y, z) => new Vector3(x, y, z);

test('100ms raw frames report 10 FPS, not the clamped simulation floor of 20', () => {
  const meter = new FrameMetrics(); let report;
  for (let i = 0; i < 7; i++) report = meter.sample(0.1);
  assert.ok(Math.abs(report.fps - 10) < 1e-9);
  assert.equal(report.meanMs, 100); assert.equal(report.p95Ms, 100); assert.equal(report.longFrames, 7);
});

test('60Hz, genuine foreground stalls and resets retain honest raw timing', () => {
  const meter = new FrameMetrics(1); let report;
  for (let i = 0; i < 60; i++) report = meter.sample(1 / 60);
  assert.ok(Math.abs(report.fps - 60) < 1e-8);
  meter.reset(); report = meter.sample(2);
  assert.equal(report.fps, .5); assert.equal(report.maxMs, 2000);
  meter.reset(); assert.equal(meter.lastReport, null); assert.equal(meter.sample(.1), null);
});

test('nonfinite or nonpositive frame intervals do not contaminate samples', () => {
  const meter = new FrameMetrics(.1);
  for (const value of [0, -1, NaN, Infinity]) assert.equal(meter.sample(value), null);
  assert.equal(meter.sample(.1).fps, 10);
});

test('unobstructed camera boom preserves desired position and inputs', () => {
  const target=vec(0,2,0), desired=vec(0,4,-8);
  assert.deepEqual(resolveCameraPosition(target,desired,[]),desired);
  assert.deepEqual(target,vec(0,2,0));assert.deepEqual(desired,vec(0,4,-8));
});

test('camera clips before expanded wall even if desired camera is inside it', () => {
  const boxes=[new Box3(vec(-2,0,-7),vec(2,8,-4))];
  const actual=resolveCameraPosition(vec(0,2,0),vec(0,4,-6),boxes);
  assert.ok(actual.z > -3.7);assert.equal(isCameraPointBlocked(actual,boxes),false);
});

test('smoothing through a wall is clamped again at the resulting candidate', () => {
  const boxes=[new Box3(vec(-2,0,-7),vec(2,8,-4))];
  let current=vec(0,3,-10); const target=vec(0,2,0);
  for(let i=0;i<100;i++) {
    current=resolveCameraPosition(target,current.clone().lerp(vec(0,4,-8),.1),boxes);
    assert.equal(isCameraPointBlocked(current,boxes),false);
  }
});

test('gate opening remains open between columns and under the lintel', () => {
  const boxes=[new Box3(vec(-9,0,-1),vec(-7,8,1)),new Box3(vec(7,0,-1),vec(9,8,1)),new Box3(vec(-9,8,-1),vec(9,9,1))];
  const desired=vec(0,5,-4);
  assert.deepEqual(resolveCameraPosition(vec(0,2,4),desired,boxes),desired);
});

test('terrain heightfield stops boom before a hill; enclosed anchor has safe overhead fallback', () => {
  const target=vec(0,2,0),desired=vec(8,2,0);
  const position=resolveCameraPosition(target,desired,[],{groundHeight:x=>x>=4?4:0});
  assert.ok(position.x<4);
  const box=new Box3(vec(-1,0,-1),vec(1,3,1));
  const fallback=resolveCameraPosition(vec(0,1,0),vec(0,1,-8),[box]);
  assert.equal(isCameraPointBlocked(fallback,[box]),false);
});

test('obstacle collection ignores marked terrain and dynamic actor roots', () => {
  const scene=new Scene(),material=new MeshStandardMaterial();
  const wall=new Mesh(new BoxGeometry(2,4,2),material);wall.position.set(3,2,0);scene.add(wall);
  const terrain=new Mesh(new BoxGeometry(100,20,100),material);terrain.userData.cameraOccluder=false;scene.add(terrain);
  const actor=new Mesh(new BoxGeometry(1,2,1),material);scene.add(actor);
  const boxes=collectCameraObstacles(scene,[actor]);assert.equal(boxes.length,1);
  assert.ok(boxes[0].containsPoint(vec(3,2,0)));
});
