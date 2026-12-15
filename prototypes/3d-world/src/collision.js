const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Lightweight X/Z collision for the first playable slice.
 * Uses circles for trunks/rocks and axis-aligned boxes for buildings; it is
 * intentionally not a replacement for a navmesh or a full physics engine.
 */
export class WorldCollision {
  constructor({ bounds, playerRadius = 0.45, water = null, bridge = null }) {
    this.bounds = bounds;
    this.playerRadius = playerRadius;
    this.water = water;
    this.bridge = bridge;
    this.solids = [];
  }

  addCircle(x, z, radius, label = 'circle') {
    this.solids.push({ type: 'circle', x, z, radius, label });
  }

  addBox(x, z, halfX, halfZ, label = 'box') {
    this.solids.push({ type: 'box', x, z, halfX, halfZ, label });
  }

  isOnBridge(x, z) {
    if (!this.bridge) return false;
    return x >= this.bridge.minX && x <= this.bridge.maxX
      && z >= this.bridge.minZ && z <= this.bridge.maxZ;
  }

  isBlocked(x, z) {
    const r = this.playerRadius;
    if (x < this.bounds.minX + r || x > this.bounds.maxX - r
      || z < this.bounds.minZ + r || z > this.bounds.maxZ - r) return true;

    if (this.water && z > this.water.minZ && z < this.water.maxZ && !this.isOnBridge(x, z)) {
      return true;
    }

    for (const solid of this.solids) {
      if (solid.type === 'circle') {
        const reach = r + solid.radius;
        if ((x - solid.x) ** 2 + (z - solid.z) ** 2 < reach ** 2) return true;
      } else {
        const closestX = clamp(x, solid.x - solid.halfX, solid.x + solid.halfX);
        const closestZ = clamp(z, solid.z - solid.halfZ, solid.z + solid.halfZ);
        if ((x - closestX) ** 2 + (z - closestZ) ** 2 < r ** 2) return true;
      }
    }
    return false;
  }

  move(x, z, dx, dz) {
    const { minX, maxX, minZ, maxZ } = this.bounds;
    const targetX = clamp(x + dx, minX + this.playerRadius, maxX - this.playerRadius);
    const targetZ = clamp(z + dz, minZ + this.playerRadius, maxZ - this.playerRadius);
    if (!this.isBlocked(targetX, targetZ)) return { x: targetX, z: targetZ };

    // Resolve axes separately so a wall stops forward movement but still
    // permits the player to slide along it instead of sticking in place.
    let resolvedX = x, resolvedZ = z;
    if (!this.isBlocked(targetX, resolvedZ)) resolvedX = targetX;
    if (!this.isBlocked(resolvedX, targetZ)) resolvedZ = targetZ;
    return { x: resolvedX, z: resolvedZ };
  }
}
