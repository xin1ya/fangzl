import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldCollision } from '../src/collision.js';

const makeWorld = (overrides = {}) => new WorldCollision({
  bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  playerRadius: 0.5,
  ...overrides,
});

test('open ground supports diagonal movement and keeps the player inside bounds', () => {
  const world = makeWorld();
  assert.deepEqual(world.move(0, 0, 3, -2), { x: 3, z: -2 });
  assert.equal(world.isBlocked(9.6, 0), true);
  assert.deepEqual(world.move(9.4, 0, 2, 0), { x: 9.5, z: 0 });
});

test('building boxes stop movement and allow sliding along the footprint', () => {
  const world = makeWorld();
  world.addBox(0, 0, 1, 1, 'hall');
  assert.equal(world.isBlocked(0, 0), true);
  assert.deepEqual(world.move(-2, 0, 1.2, 0), { x: -2, z: 0 });
  assert.deepEqual(world.move(-1.5, -0.1, 0.7, 1), { x: -1.5, z: 0.9 });
});

test('tree and rock circles keep a player-sized clearance', () => {
  const world = makeWorld();
  world.addCircle(0, 0, 1, 'tree');
  assert.equal(world.isBlocked(1.2, 0), true);
  assert.equal(world.isBlocked(1.6, 0), false);
});

test('the stream is impassable except within the bridge corridor', () => {
  const world = makeWorld({
    bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 20 },
    water: { minZ: 5, maxZ: 15 },
    bridge: { minX: -2, maxX: 2, minZ: 5, maxZ: 15 },
  });
  assert.equal(world.isBlocked(4, 10), true);
  assert.equal(world.isBlocked(0, 10), false);
  assert.deepEqual(world.move(0, 4.9, 0, 0.3), { x: 0, z: 5.2 });
  assert.deepEqual(world.move(4, 4.9, 0, 0.3), { x: 4, z: 4.9 });
});
