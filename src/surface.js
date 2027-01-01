import {
  Color, EquirectangularReflectionMapping, MeshStandardMaterial, PMREMGenerator, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3, Vector4,
} from 'three';
import { CELLAR, GATEWAY } from './layout.js';
import TINTS from './tints.json' with { type: 'json' };

const RANGE = '3.0'; // the same number as in tools/blender: light is stored as a square root
const ALIKE = ['around.webp', 'light.webp', 'meadow.webp']; // the same for everybody; see tools/phone.py
const here = (file) => `${import.meta.env.BASE_URL}room/${file}`;

/**
 * Materials for everything that comes out of Blender. A material is called
 * "tile.tint" there, and is rebuilt here from a shared tile and a colour.
 */
export async function createSurfaces(renderer, wave, { small = false, sharpness = 8 } = {}) {
  const loader = new TextureLoader();
  const fine = Math.min(sharpness, renderer.capabilities.getMaxAnisotropy());
  const textures = [];
  const materials = [];
  const tiles = new Map();
  const guide = { value: new Vector3() }; // x, z and strength of the light that shows the way
  const day = { value: new Vector3(1, 1, 1) }; // what is left of the daylight outside
  const power = { value: 0 }; // metres the electricity has come from the main switch
  const cellar = { uLit: { value: 0 }, uLamp: { value: new Vector4(0, 0, 0, 0) } }; // the same down there, and the light that Pofi carries

  const load = async (file, colour) => {
    const t = await loader.loadAsync(here(small && !ALIKE.includes(file) ? `small/${file}` : file));
    if (colour) t.colorSpace = SRGBColorSpace;
    t.flipY = false;
    textures.push(t);
    return t;
  };
  const loadTile = async (name) => {
    const set = await Promise.all([load(`${name}.webp`, true), load(`${name}_n.webp`), load(`${name}_m.webp`)]);
    for (const t of set) {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = fine;
    }
    tiles.set(name, set);
  };
  const [light, around, traces] = await Promise.all([
    load('light.webp'), load('around.webp', true), load('traces.webp', true),
    ...['brick', 'paintwall', 'concrete', 'paint', 'iron', 'steel', 'wood', 'sack', 'canvas', 'plaster', 'ground', 'earth', 'soil', 'bark', 'hedge', 'roof', 'redbrick', 'stone'].map(loadTile),
  ]);
  let gallery = null;
  traces.anisotropy = fine;
  around.flipY = true;
  around.mapping = EquirectangularReflectionMapping;
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(around);
  pmrem.dispose();

  /**
   * kind 'points': light stored on the corners; 'picture': light stored in a
   * picture; 'live': lit by the lamps that follow the visitor.
   * cut: the walls of the hall, which let through the gate in front.
   * 'cellar': like points, but with the light of the lamps in the colour and the light without them in the alpha.
   * frost: { value } how far, along x, the cold has come through this pipe.
   */
  function make(name, kind = 'points', hide = wave, picture = light, cut = false, frost = null) {
    const [tile, tint] = name.split('.');
    const m = new MeshStandardMaterial({ envMap: environment.texture, roughness: 1, metalness: 0 });
    m.name = name;
    const colour = { value: new Color(TINTS[tint] ?? '#ffffff') };
    const glow = { value: 0 };
    m.userData.glow = glow;
    const set = tiles.get(tile);
    const deep = kind === 'cellar';
    const panes = !deep && kind !== 'live' && (tile === 'lens' || name === 'paint.cream'); // the windows of the factory, and its name
    const soft = tile === 'earth'; // a trodden way, that ends in the grass
    if (soft) { m.transparent = true; m.depthWrite = false; }
    if (set) {
      [m.map, m.normalMap, m.roughnessMap] = set;
      m.metalnessMap = set[2];
      m.metalness = 1;
      m.normalScale.set(1, -1).multiplyScalar(tile === 'canvas' ? 0.55 : 1);
    } else if (tile === 'art' || tile === 'gallery') { // pictures on walls, floor and stones
      m.map = tile === 'art' ? traces : gallery;
      m.transparent = true;
      m.depthWrite = false;
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = -2;
      m.roughness = 0.62;
    } else if (tile === 'wet') { // paint that has not dried
      m.color.copy(colour.value);
      m.roughness = 0.16;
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
      Object.assign(shader.uniforms, { uTint: colour, uGlow: glow, uGuide: guide, uLight: { value: picture }, uDay: day, uPower: power, ...(deep && cellar), ...(frost && { uFrost: frost }) });
      hide.apply(shader);
      let head = 'uniform vec3 uTint;\nuniform float uGlow;\nuniform vec3 uGuide;\nuniform vec3 uDay;\nuniform float uPower;\nuniform float uLit;\nuniform vec4 uLamp;\nuniform float uFrost;\n';
      const wide = ['ground', 'redbrick', 'roof', 'stone', 'hedge'].includes(tile);
      if (kind === 'points' || deep) {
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
      if (tile === 'art') {
        // Whatever is yellow and not pale is gold leaf
        f = f.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          float leaf = smoothstep(0.12, 0.4, (diffuseColor.r - diffuseColor.b) / max(diffuseColor.r, 0.01)) * smoothstep(0.55, 0.8, diffuseColor.g / max(diffuseColor.r, 0.01)) * smoothstep(0.15, 0.4, diffuseColor.r);
          roughnessFactor = mix(roughnessFactor, 0.34, leaf);
          metalnessFactor = leaf * 0.45;`);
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
      f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow${tile === 'glow' ? '' : ' * uDay'};`);
      if (panes) {
        // Every window has its own moment; some of their panes are dirtier than others
        f = f.replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          if (uPower > 0.0 && max(abs(vWavePos.x) - 10.2, abs(vWavePos.z) - 9.3) > 0.0) {
            vec3 room = floor(vec3(vWavePos.x + vWavePos.z, vWavePos.y * 1.4, 0.0) / 3.1);
            vec3 pane = floor(vec3(vWavePos.x + vWavePos.z, vWavePos.y, 0.0) / 0.55);
            float late = fract(sin(dot(room, vec3(12.9898, 78.233, 0.0))) * 43758.5453);
            float dirt = fract(sin(dot(pane, vec3(39.346, 11.135, 0.0))) * 43758.5453);
            ${tile === 'lens' ? `float on = smoothstep(0.0, 1.2, uPower - distance(vWavePos.xz, vec2(2.0, -13.0)) - late * 14.0);
            totalEmissiveRadiance += vec3(1.0, 0.45, 0.11) * on * (0.4 + 0.75 * dirt);` : `float on = vWavePos.y > 6.5 ? smoothstep(66.0, 68.0, uPower) : 0.0; // the name comes last
            totalEmissiveRadiance += vec3(1.0, 0.78, 0.45) * on * 1.5;`}
          }`);
      }
      if (frost) {
        f = f.replace('#include <metalnessmap_fragment>', /* glsl */ `#include <metalnessmap_fragment>
          float rime = smoothstep(0.0, 0.9, uFrost - vWavePos.x + 1.4 * (texture2D(map, vMapUv * 1.7).g - 0.5)) * (0.72 + 0.5 * texture2D(roughnessMap, vRoughnessMapUv * 2.3).g);
          rime = clamp(rime, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.9, 1.0), rime * 0.9);
          metalnessFactor *= 1.0 - rime;
          roughnessFactor = mix(roughnessFactor, 0.75, rime);`);
      }
      if (kind !== 'live') {
        f = f.replace('#include <lights_fragment_maps>', /* glsl */ `
          ${deep ? `float dim = vLight.a * vLight.a * ${RANGE};
          vec3 stored = vec3(0.74, 0.88, 1.1) * dim * 3.6 / (1.0 + dim * 6.5); // eyes get used to the dark
          stored += vLight.rgb * vLight.rgb * ${RANGE} * smoothstep(0.0, 2.6, uLit - distance(vWavePos.xz, vec2(${CELLAR.main[0].toFixed(1)}, ${CELLAR.main[2].toFixed(1)})));
          vec3 toLamp = uLamp.xyz - vWavePos;
          float facing = max(dot(inverseTransformDirection(geometryNormal, viewMatrix), normalize(toLamp)), 0.0);
          stored += vec3(0.8, 0.92, 1.0) * uLamp.w * (0.18 + 0.82 * facing) / (0.55 + dot(toLamp, toLamp));
          stored += vec3(1.0, 0.8, 0.5) * uGuide.z * 0.05 * smoothstep(2.6, 0.2, distance(vWavePos.xz, uGuide.xy));
          stored = max(stored, vec3(0.006, 0.007, 0.009));` : `vec3 stored = ${kind === 'points' ? 'vLight.rgb' : 'texture2D(uLight, vLightAt).rgb'};
          stored = max(stored * stored * ${RANGE}, vec3(0.018, 0.02, 0.023)) * uDay; // a corner the lamps never reach is dark, not a hole`}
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
    m.customProgramCacheKey = () => `${kind}${set ? 'tile' : ''}${cut ? 'cut' : ''}${soft ? 'soft' : ''}${frost ? 'frost' : ''}${tile === 'glow' ? 'glow' : ''}${tile === 'art' ? 'art' : ''}${panes ? `panes${tile}` : ''}${['ground', 'redbrick', 'roof', 'stone', 'hedge'].includes(tile) ? (tile === 'ground' ? 'ground' : 'wide') : ''}${hide.key}`;
    materials.push(m);
    return m;
  }

  return {
    make,
    /** The pictures of the great hall; only fetched when somebody is on the way there. */
    async hang() { gallery = await load('gallery.webp', true); gallery.anisotropy = traces.anisotropy; },
    loadLight: load,
    guide, day, power, cellar,
    environment: environment.texture,
    dispose() {
      [...textures, ...materials, environment].forEach((x) => x.dispose());
    },
  };
}
