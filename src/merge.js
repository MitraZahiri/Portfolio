import { Matrix4, Mesh } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Joins every mesh under `root` that shares a material. The originals stay,
 * hidden, because the camera still tests against some of them.
 */
export function mergeByMaterial(root, alone, geometries, skip = new Set()) {
  root.updateWorldMatrix(true, true);
  const toRoot = new Matrix4().copy(root.matrixWorld).invert();
  const sets = new Map();

  const visit = (object) => {
    if (skip.has(object) || alone.has(object)) return;
    if (object.isMesh && object.visible) {
      const key = `${object.material.uuid}${object.castShadow}`;
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(object);
    }
    object.children.forEach(visit);
  };
  visit(root);

  for (const meshes of sets.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((m) => m.geometry.clone().applyMatrix4(new Matrix4().multiplyMatrices(toRoot, m.matrixWorld)));
    const merged = new Mesh(mergeGeometries(parts), meshes[0].material);
    parts.forEach((g) => g.dispose());
    geometries.add(merged.geometry);
    merged.castShadow = meshes[0].castShadow;
    merged.receiveShadow = true;
    meshes.forEach((m) => { m.visible = false; });
    root.add(merged);
  }
}
