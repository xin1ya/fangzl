import { Vector3 } from 'three';

// Static world-space mesh boxes. This is a conservative greybox camera proxy,
// not final-art collision. Dynamic people/animals/herbs and terrain are excluded.
export function collectCameraObstacles(root, ignoredRoots = []) {
  const ignore = new Set(ignoredRoots);
  const boxes = [];
  root.updateMatrixWorld(true);
  root.traverse(object => {
    if (!object.isMesh || !object.visible || object.userData.cameraOccluder === false) return;
    for (let ancestor = object; ancestor; ancestor = ancestor.parent) if (ignore.has(ancestor)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (materials.every(material => material.transparent)) return;
    object.geometry.computeBoundingBox();
    const box = object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld);
    if (![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)) {
      throw new TypeError(`Non-finite camera obstacle: ${object.name}`);
    }
    boxes.push(box);
  });
  return boxes;
}

function entryFraction(origin, delta, box, padding) {
  let enter = 0, exit = 1;
  for (const axis of ['x', 'y', 'z']) {
    const min = box.min[axis] - padding, max = box.max[axis] + padding;
    if (Math.abs(delta[axis]) < 1e-10) {
      if (origin[axis] < min || origin[axis] > max) return null;
    } else {
      let a = (min - origin[axis]) / delta[axis], b = (max - origin[axis]) / delta[axis];
      if (a > b) [a, b] = [b, a];
      enter = Math.max(enter, a); exit = Math.min(exit, b);
      if (enter > exit) return null;
    }
  }
  return enter;
}

export function isCameraPointBlocked(point, boxes, padding = 0.3) {
  return boxes.some(box => point.x >= box.min.x - padding && point.x <= box.max.x + padding
    && point.y >= box.min.y - padding && point.y <= box.max.y + padding
    && point.z >= box.min.z - padding && point.z <= box.max.z + padding);
}

export function resolveCameraPosition(target, desired, boxes, { padding = 0.3, groundHeight = null } = {}) {
  if (![...target.toArray(), ...desired.toArray(), padding].every(Number.isFinite) || padding < 0) {
    throw new TypeError('Camera input must be finite');
  }
  const safe = point => !isCameraPointBlocked(point, boxes, padding)
    && (!groundHeight || point.y >= groundHeight(point.x, point.z) + padding);
  const delta = desired.clone().sub(target), length = delta.length();
  // A target enclosed by a conservative proxy has no clear boom. Prefer a safe
  // near/overhead fallback; visibility is NOT guaranteed in this degenerate case.
  if (!safe(target)) {
    for (let height = 0.5; height <= 12; height += 0.5) {
      const candidate = target.clone().add(new Vector3(0, height, 0));
      if (safe(candidate)) return candidate;
    }
    if (safe(desired)) return desired.clone();
    return target.clone(); // Invalid/enclosed anchors need scene-level correction.
  }
  if (length < 1e-9) return target.clone();
  let fraction = 1;
  for (const box of boxes) {
    const hit = entryFraction(target, delta, box, padding);
    if (hit !== null) fraction = Math.min(fraction, Math.max(0, hit - 0.05 / length));
  }
  if (groundHeight) {
    // Heightfield sampling clips the boom before a hillside; final terrain should
    // use its collision representation. No terrain-wide AABB is used.
    const count = Math.max(1, Math.ceil(length / 0.2));
    for (let i = 1; i <= count; i++) {
      const t = Math.min(i / count, fraction);
      const point = target.clone().addScaledVector(delta, t);
      if (point.y < groundHeight(point.x, point.z) + padding) {
        fraction = Math.max(0, (i - 1) / count - 0.05 / length);
        break;
      }
      if (t >= fraction) break;
    }
  }
  return target.clone().addScaledVector(delta, fraction);
}
