import {
  Color, EquirectangularReflectionMapping, MeshStandardMaterial, PMREMGenerator, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3,
} from 'three';
import { GATEWAY } from './layout.js';
import TINTS from './tints.json' with { type: 'json' };

const RANGE = '3.0'; // the same number as in tools/blender: light is stored as a square root
const here = (file) => `${import.meta.env.BASE_URL}room/${file}`;

/**
 * Materials for everything that comes out of Blender. A material is called
 * "tile.tint" there, and is rebuilt here from a shared tile and a colour.
 */
export async function createSurfaces(renderer, wave) {
  const loader = new TextureLoader();
  const textures = [];
  const materials = [];
  const tiles = new Map();
  const guide = { value: new Vector3() }; // x, z and strength of the light that shows the way

  const load = async (file, colour) => {
    const t = await loader.loadAsync(here(file));
    if (colour) t.colorSpace = SRGBColorSpace;
    t.flipY = false;
    textures.push(t);
    return t;
  };
  const loadTile = async (name) => {
    const set = await Promise.all([load(`${name}.webp`, true), load(`${name}_n.webp`), load(`${name}_m.webp`)]);
    for (const t of set) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    tiles.set(name, set);
  };
  const [light, around] = await Promise.all([
    load('light.webp'), load('around.webp', true),
    ...['brick', 'paintwall', 'concrete', 'paint', 'iron', 'steel', 'wood', 'sack', 'canvas', 'plaster', 'ground', 'earth', 'soil', 'bark', 'hedge', 'roof', 'redbrick', 'stone'].map(loadTile),
  ]);
  around.flipY = true;
  around.mapping = EquirectangularReflectionMapping;
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(around);
  pmrem.dispose();

  /**
   * kind 'points': light stored on the corners; 'picture': light stored in a
   * picture; 'live': lit by the lamps that follow the visitor.
   * cut: the walls of the hall, which let through the gate in front.
   */
  function make(name, kind = 'points', hide = wave, picture = light, cut = false) {
    const [tile, tint] = name.split('.');
    const m = new MeshStandardMaterial({ envMap: environment.texture, roughness: 1, metalness: 0 });
    m.name = name;
    const colour = { value: new Color(TINTS[tint] ?? '#ffffff') };
    const glow = { value: 0 };
    m.userData.glow = glow;
    const set = tiles.get(tile);
    const soft = tile === 'earth'; // a trodden way, that ends in the grass
    if (soft) { m.transparent = true; m.depthWrite = false; }
    if (set) {
      [m.map, m.normalMap, m.roughnessMap] = set;
      m.metalnessMap = set[2];
      m.metalness = 1;
      m.normalScale.set(1, -1).multiplyScalar(tile === 'canvas' ? 0.55 : 1);
    } else if (tile === 'lens') {
      m.color.set('#10191b');
      m.roughness = 0.06;
    } else if (tile === 'glow') {
      m.color.set('#ffd9a0');
      glow.value = 5;
    } else {
      m.color.copy(colour.value);
    }
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uTint: colour, uGlow: glow, uGuide: guide, uLight: { value: picture } });
      hide.apply(shader);
      let head = 'uniform vec3 uTint;\nuniform float uGlow;\nuniform vec3 uGuide;\n';
      const wide = ['ground', 'redbrick', 'roof', 'stone', 'hedge'].includes(tile);
      if (kind === 'points') {
        head += 'varying vec4 vLight;\n';
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec4 light;\nvarying vec4 vLight;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLight = light;');
      } else if (kind === 'picture') {
        head += 'varying vec2 vLightAt;\nuniform sampler2D uLight;\n';
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 lightAt;\nvarying vec2 vLightAt;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLightAt = lightAt;');
      }
      let f = shader.fragmentShader.replace('#include <common>', `#include <common>\n${head}`);
      if (cut) {
        f = f.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (vWavePos.z > 8.93 && abs(vWavePos.x) < ${GATEWAY.toFixed(2)} && vWavePos.y < 4.1) discard;`);
      }
      if (set) {
        // The first channel of the mask says where paint can take a colour
        f = f.replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb *= mix(vec3(1.0), uTint, texture2D(roughnessMap, vRoughnessMapUv).r);${soft ? `
          diffuseColor.a = smoothstep(0.12, 0.5, vLight.a + (dot(diffuseColor.rgb, vec3(1.0)) - 0.5) * 0.35);` : ''}`);
      }
      if (wide) {
        // A tile that covers a whole wall must not be seen again and again
        f = f.replace('#include <map_fragment>', `#include <map_fragment>
          {
            float broad = texture2D(map, vMapUv * 0.073 + 0.31).g + texture2D(map, vMapUv.yx * 0.031 + 0.77).g;${tile === 'ground' ? `
            vec3 other = texture2D(map, mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.57 + 0.37).rgb;
            diffuseColor.rgb = mix(diffuseColor.rgb, other, smoothstep(0.42, 0.66, broad));
            diffuseColor.rgb *= mix(vec3(0.95, 1.0, 0.86), vec3(1.16, 1.06, 0.8), smoothstep(0.35, 0.8, broad));` : `
            diffuseColor.rgb *= 0.76 + 0.44 * smoothstep(0.1, 0.9, broad);`}
          }`);
      }
      f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;');
      if (kind !== 'live') {
        f = f.replace('#include <lights_fragment_maps>', /* glsl */ `
          vec3 stored = ${kind === 'points' ? 'vLight.rgb' : 'texture2D(uLight, vLightAt).rgb'};
          stored = max(stored * stored * ${RANGE}, vec3(0.018, 0.02, 0.023)); // a corner the lamps never reach is dark, not a hole
          stored *= 1.0 + uGuide.z * smoothstep(3.6, 0.4, distance(vWavePos.xz, uGuide.xy));
          reflectedLight.directDiffuse = vec3(0.0);
          reflectedLight.directSpecular = vec3(0.0);
          irradiance = stored * PI;
          // Shiny things only shine where light reaches them
          float reached = clamp(dot(stored, vec3(0.2126, 0.7152, 0.0722)) * 4.0, 0.05, 1.6);
          radiance = getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * reached;`);
      }
      shader.fragmentShader = f;
    };
    m.customProgramCacheKey = () => `${kind}${set ? 'tile' : ''}${cut ? 'cut' : ''}${soft ? 'soft' : ''}${['ground', 'redbrick', 'roof', 'stone', 'hedge'].includes(tile) ? (tile === 'ground' ? 'ground' : 'wide') : ''}${hide.key}`;
    materials.push(m);
    return m;
  }

  return {
    make,
    loadLight: load,
    guide,
    environment: environment.texture,
    dispose() {
      [...textures, ...materials, environment].forEach((x) => x.dispose());
    },
  };
}
