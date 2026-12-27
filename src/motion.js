/** Walking and pushing, as plain numbers on the floor (x, z). */

/** A tab that slept for a minute must not become one giant step. */
export const clampDt = (seconds) => Math.min(Math.max(seconds, 0), 0.05);

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

export function move(pos, delta, radius, boxes, bounds) {
  const p = {
    x: clamp(pos.x + delta.x, bounds.minX + radius, bounds.maxX - radius),
    z: clamp(pos.z + delta.z, bounds.minZ + radius, bounds.maxZ - radius),
  };
  for (const b of boxes) {
    const dx = p.x - b.x;
    const dz = p.z - b.z;
    const overX = b.hw + radius - Math.abs(dx);
    const overZ = b.hd + radius - Math.abs(dz);
    if (overX <= 0 || overZ <= 0) continue;
    // Leave by the nearest side, which also makes the visitor slide along it
    if (overX < overZ) p.x += Math.sign(dx || 1) * overX;
    else p.z += Math.sign(dz || 1) * overZ;
  }
  return p;
}

/** Where the crate ends up when someone leans on it from its side. */
export function pushCrate(crate, pos, dirX, radius, step) {
  const dx = crate.x - pos.x;
  const touching = Math.abs(dx) <= crate.hw + radius + 0.05 && Math.abs(crate.z - pos.z) < crate.hd;
  if (!touching || Math.sign(dirX) !== Math.sign(dx) || !dirX) return crate.x;
  return clamp(crate.x + Math.sign(dirX) * step, crate.min, crate.max);
}
