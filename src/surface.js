import {
  Color, EquirectangularReflectionMapping, MeshStandardMaterial, PMREMGenerator, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3,
} from 'three';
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
    ...['brick', 'paintwall', 'concrete', 'paint', 'iron', 'steel', 'wood', 'sack', 'canvas', 'plaster'].map(loadTile),
  ]);
  around.flipY = true;
  around.mapping = EquirectangularReflectionMapping;
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(around);
  pmrem.dispose();

  /**
   * kind 'points': light stored on the corners; 'picture': light stored in a
   * picture; 'live': lit by the lamps that follow the visitor.
   */
  function make(name, kind = 'points', hide = wave, picture = light) {
    const [tile, tint] = name.split('.');
    const m = new MeshStandardMaterial({ envMap: environment.texture, roughness: 1, metalness: 0 });
    m.name = name;
    const colour = { value: new Color(TINTS[tint] ?? '#ffffff') };
    const glow = { value: 0 };
    m.userData.glow = glow;
    const set = tiles.get(tile);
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
      if (kind === 'points') {
        head += 'varying vec3 vLight;\n';
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec4 light;\nvarying vec3 vLight;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLight = light.rgb;');
      } else if (kind === 'picture') {
        head += 'varying vec2 vLightAt;\nuniform sampler2D uLight;\n';
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 lightAt;\nvarying vec2 vLightAt;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLightAt = lightAt;');
      }
      let f = shader.fragmentShader.replace('#include <common>', `#include <common>\n${head}`);
      if (set) {
        // The first channel of the mask says where paint can take a colour
        f = f.replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb *= mix(vec3(1.0), uTint, texture2D(roughnessMap, vRoughnessMapUv).r);`);
      }
      f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;');
      if (kind !== 'live') {
        f = f.replace('#include <lights_fragment_maps>', /* glsl */ `
          vec3 stored = ${kind === 'points' ? 'vLight' : 'texture2D(uLight, vLightAt).rgb'};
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
    m.customProgramCacheKey = () => `${kind}${set ? 'tile' : ''}${hide.key}`;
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
