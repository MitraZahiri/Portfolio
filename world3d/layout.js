/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · TOWN PLAN (metres, Y up)
 * ==============================================================================
 *
 *            sea  (z < −78)
 *   ───────── sea wall · promenade (z −78 … −50) ─────────
 *                 [ THE SUNLIT HALL ]  (z −76 … −58, faces the street)
 *   Quiet Garden │      main street     │ Margin Café
 *   Night Wkshop │   (x −6 … 6)         │ Memory Archive
 *   Curiosity Tw │                      │ Noise Studio
 *   ───────────── plaza (z 28 … 60) — you start here ─────────────
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

export const START = { x: 0, z: 54, yaw: 0 };

export const STREET = { halfWidth: 6, sidewalk: 2.5, zMin: -50, zMax: 28 };
export const PLAZA = { minX: -26, maxX: 26, minZ: 28, maxZ: 62 };
export const PROMENADE = { minX: -62, maxX: 62, minZ: -78, maxZ: -50 };
export const COAST_Z = -78;

export const BOUNDS = { minX: -58, maxX: 58, minZ: COAST_Z + 0.6, maxZ: 64 };

/** The hall at the end of the street, its back arches open onto the sea. */
export const HALL = {
  minX: -9,
  maxX: 9,
  minZ: -76,
  maxZ: -58,
  height: 9,
  wall: 0.5,
  door: { halfWidth: 1.8, height: 4.2 },
  arches: [-5.5, 0, 5.5],
  archHalfWidth: 1.8,
  archHeight: 5.6,
};

/**
 * Book-buildings. `front` is the side facing the street; `anchor` is the
 * centre of the front edge at ground level; W along the street, D deep, H tall.
 * `mind` links to world/data/mind.js; buildings without it are just town.
 */
export const BOOKS = [
  { id: 'curiosity-tower', mind: true, front: '+x', anchor: { x: -8.5, z: 14 }, W: 12, D: 10, H: 24, color: '#7fbf4d', spine: '#5a9a35' },
  { id: 'night-workshop', mind: true, front: '+x', anchor: { x: -8.5, z: -10 }, W: 12, D: 9, H: 11, color: '#e8553e', spine: '#b93a26' },
  { id: 'quiet-garden', mind: true, front: '+x', anchor: { x: -8.5, z: -35 }, W: 18, D: 10.5, H: 7, color: '#4fae5b', spine: '#2f7d3b' },
  { id: 'noise-studio', mind: true, front: '-x', anchor: { x: 8.5, z: 14 }, W: 12, D: 10, H: 15, color: '#4f8be6', spine: '#2f63b5' },
  { id: 'memory-archive', mind: true, front: '-x', anchor: { x: 8.5, z: -11 }, W: 18, D: 11, H: 17, color: '#f28fb5', spine: '#d9719b' },
  { id: 'margin-cafe', name: 'Margin Café', part: 'closed for thinking', sign: 'CAFÉ', front: '-x', anchor: { x: 8.5, z: -37 }, W: 14, D: 9, H: 8, color: '#2ec4b6', spine: '#1a8f9f' },
  { id: 'post-office', name: 'Post Office', part: 'letters I never sent', sign: 'POST', front: '+z', anchor: { x: -17, z: 28 }, W: 14, D: 7.5, H: 10, color: '#f4b02a', spine: '#c98b14' },
  { id: 'paper-house', name: 'Paper House', part: 'drafts live here', sign: 'DRAFTS', front: '+z', anchor: { x: 17, z: 28 }, W: 14, D: 7.5, H: 12, color: '#9b8cf7', spine: '#7262d9' },
];

/** World-space footprint of a book from its anchor/orientation. */
export function footprint(b) {
  if (b.front === '+x') return { minX: b.anchor.x - b.D, maxX: b.anchor.x, minZ: b.anchor.z - b.W / 2, maxZ: b.anchor.z + b.W / 2 };
  if (b.front === '-x') return { minX: b.anchor.x, maxX: b.anchor.x + b.D, minZ: b.anchor.z - b.W / 2, maxZ: b.anchor.z + b.W / 2 };
  return { minX: b.anchor.x - b.W / 2, maxX: b.anchor.x + b.W / 2, minZ: b.anchor.z - b.D, maxZ: b.anchor.z };
}

/** Rotation that turns a book's local +Z (its cover) toward the street. */
export function facingYaw(front) {
  return { '+x': Math.PI / 2, '-x': -Math.PI / 2, '+z': 0 }[front];
}

/** Collision rectangles for the hall's walls, leaving the door open. */
export function hallColliders() {
  const { minX, maxX, minZ, maxZ, wall, door } = HALL;
  return [
    { minX, maxX: -door.halfWidth, minZ: maxZ - wall, maxZ }, // front, left of door
    { minX: door.halfWidth, maxX, minZ: maxZ - wall, maxZ }, // front, right of door
    { minX, maxX, minZ, maxZ: minZ + wall + 0.3 }, // back wall + balustrades
    { minX, maxX: minX + wall, minZ, maxZ }, // left wall
    { minX: maxX - wall, maxX, minZ, maxZ }, // right wall
  ];
}
