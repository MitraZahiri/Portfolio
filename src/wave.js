import { Vector3 } from 'three';

const SPEED = 5.5;
const REACH = 26;

/**
 * The room is built in full colour. Until the wave has passed a point, that
 * point is drawn without its colour.
 */
export function createWave(origin) {
  const uniforms = {
    uOrigin: { value: new Vector3().copy(origin) },
    uRadius: { value: -2 },
    uFade: { value: 0 },
  };
  let mode = 'still';

  return {
    uniforms,

    patch(material) {
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vWavePos;')
          .replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nvWavePos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec3 vWavePos;\nuniform vec3 uOrigin;\nuniform float uRadius;\nuniform float uFade;',
          )
          .replace(
            '#include <opaque_fragment>',
            /* glsl */ `#include <opaque_fragment>
            {
              // A ragged edge, like paint soaking through paper
              float rag = sin(vWavePos.x * 3.1 + vWavePos.y * 2.3) * 0.22 + sin(vWavePos.z * 4.7 - vWavePos.y * 3.9) * 0.16;
              float edge = uRadius - distance(vWavePos, uOrigin) + rag;
              float colour = max(smoothstep(0.0, 0.7, edge), uFade);
              vec3 grey = vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)));
              gl_FragColor.rgb = mix(grey, gl_FragColor.rgb, colour);
              float band = smoothstep(0.0, 0.25, edge) * (1.0 - smoothstep(0.25, 1.5, edge)) * (1.0 - uFade);
              vec3 paint = edge < 0.55 ? vec3(0.95, 0.62, 0.03) : edge < 0.95 ? vec3(0.8, 0.05, 0.03) : vec3(0.03, 0.12, 0.75);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, paint, band * 0.75);
            }`,
          );
      };
      material.customProgramCacheKey = () => 'wave';
      return material;
    },

    /** Can be started again: the room goes grey and the colour comes back. */
    start(reducedMotion) {
      mode = reducedMotion ? 'fade' : 'spread';
      uniforms.uRadius.value = -2;
      uniforms.uFade.value = 0;
    },

    update(dt) {
      if (mode === 'spread') {
        uniforms.uRadius.value += SPEED * dt;
        if (uniforms.uRadius.value > REACH) mode = 'done';
      } else if (mode === 'fade') {
        uniforms.uFade.value = Math.min(1, uniforms.uFade.value + dt / 1.5);
        if (uniforms.uFade.value === 1) mode = 'done';
      }
    },

    get running() { return mode === 'spread' || mode === 'fade'; },
    get done() { return mode === 'done'; },
  };
}
