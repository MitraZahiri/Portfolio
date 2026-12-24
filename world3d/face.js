/**
 * ==============================================================================
 * MITRA ZAHIRI — A CITY INSIDE MY HEAD · GIANT HEADS
 * ==============================================================================
 * The tower is built out of Mitra's own head, again and again. The head is a
 * real model, sculpted in Blender to the proportions of her portrait, with
 * skin, eyes, lashes and hair (see tools/head/ for how it is made).
 *
 * A head is built at unit size (chin −1.05, crown +1.05) facing +Z; scale it up.
 * Geometry, textures and materials are shared by every head.
 *
 * Copyright © 2026 Mitra Zahiri. All Rights Reserved.
 * ==============================================================================
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const BASE = `${import.meta.env.BASE_URL}mitra/`;

/** Alpha 0 tells the ink pass (engine.js) to leave these pixels alone: no pen lines on skin. */
function uninked(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = 0.0;');
  };
  material.customProgramCacheKey = () => 'uninked';
  return material;
}

/** Both sides of a lock are lit the same, so the hair shades as one soft shape. */
function softHair(material) {
  uninked(material);
  const base = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    base(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
  };
  material.customProgramCacheKey = () => 'uninked-hair';
  return material;
}

let shared = null;

/** Load the head once, before any makeFace(). Without it the tower simply has no heads. */
export async function loadFace() {
  const textures = new THREE.TextureLoader();
  const load = async (name, colour = false) => {
    const t = await textures.loadAsync(`${BASE}${name}.webp`);
    t.flipY = false; // glTF texture coordinates
    t.anisotropy = 8;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  try {
    const [gltf, skin, skinClosed, normal, rough, eye, hair] = await Promise.all([
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${BASE}mitra.glb`),
      load('skin', true), load('skin-closed', true), load('normal'), load('rough'), load('eye', true), load('hair', true),
    ]);
    const skinMaterial = (map) => uninked(new THREE.MeshStandardMaterial({
      map, color: '#dfe6f2', normalMap: normal, normalScale: new THREE.Vector2(0.3, 0.3), roughnessMap: rough, roughness: 1,
      // A little light from within, so the shadows on skin stay warm
      emissive: '#ffe3dc', emissiveMap: map, emissiveIntensity: 0.3,
    }));
    const meshes = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (o.isMesh) meshes[o.name] = o;
    });
    shared = {
      meshes,
      skin: skinMaterial(skin),
      skinClosed: skinMaterial(skinClosed),
      eye: uninked(new THREE.MeshStandardMaterial({ map: eye, roughness: 0.3, emissive: '#ffffff', emissiveMap: eye, emissiveIntensity: 0.3 })),
      lash: uninked(new THREE.MeshStandardMaterial({ color: '#120b0b', roughness: 0.7, side: THREE.DoubleSide })),
      mouth: uninked(new THREE.MeshStandardMaterial({ color: '#4a0f12', roughness: 0.9, side: THREE.DoubleSide })),
      hair: softHair(new THREE.MeshStandardMaterial({ map: hair, alphaTest: 0.45, roughness: 0.55, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: hair, emissiveIntensity: 0.28 })),
    };
  } catch (error) {
    console.warn('The heads could not be loaded', error);
  }
}

/**
 * One giant head of Mitra.
 * @param {object} o
 * @param {boolean} [o.closed]  eyes closed, dreaming
 * @param {boolean} [o.long]    her full-length hair; otherwise it stops at the neck
 * @param {THREE.Plane[]} [o.cut]  planes that together slice a corner out of the head
 */
export function makeFace({ closed = false, long = false, cut = null } = {}) {
  const face = new THREE.Group();
  if (!shared) return face;
  const add = (name, material, shadow = true) => {
    const source = shared.meshes[name];
    if (!source) return;
    let m = material;
    if (cut) {
      m = (material === shared.hair ? softHair : uninked)(material.clone());
      m.clippingPlanes = cut;
      m.clipIntersection = true;
      m.clipShadows = true;
      m.side = THREE.DoubleSide;
    }
    const mesh = new THREE.Mesh(source.geometry, m);
    source.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale); // undoes the compression
    mesh.name = name;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    face.add(mesh);
  };
  add(closed ? 'headClosed' : 'head', closed ? shared.skinClosed : shared.skin);
  if (!closed) add('eyes', shared.eye, false);
  add(closed ? 'lashesClosed' : 'lashes', shared.lash, false);
  add('mouth', shared.mouth, false);
  // Thousands of see-through strands are slow to draw into a shadow map; the head's own shadow is enough
  add(long ? 'hairLong' : 'hairShort', shared.hair, false);
  return face;
}
