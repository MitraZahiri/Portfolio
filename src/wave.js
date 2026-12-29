import { Vector3 } from 'three';

/**
 * The room is built in full colour. Until the wave has passed a point, that
 * point is drawn without its colour. speed and reach are in metres; wide makes
 * the front broader, so it can still be seen from far away, and rich above 1.2
 * makes the colours stronger than they are, for the daylight.
 */
export function createWave(origin, { speed = 5.5, reach = 26, wide = 1, rich = 1.2 } = {}) {
  const uniforms = {
    uOrigin: { value: new Vector3().copy(origin) },
    uRadius: { value: -2 },
    uFade: { value: 0 },
    uWide: { value: wide },
    uRich: { value: rich },
  };
  let mode = 'still';

  const self = {
    uniforms,

    key: 'wave',

    /** Adds the grey and the wave to a shader that is about to be compiled. */
    apply(shader) {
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
          '#include <common>\nvarying vec3 vWavePos;\nuniform vec3 uOrigin;\nuniform float uRadius;\nuniform float uFade;\nuniform float uWide;\nuniform float uRich;',
        )
        .replace(
          '#include <opaque_fragment>',
          /* glsl */ `#include <opaque_fragment>
          {
            // A ragged edge, like powder settling
            float rag = sin(vWavePos.x * 3.1 + vWavePos.y * 2.3) * 0.22 + sin(vWavePos.z * 4.7 - vWavePos.y * 3.9) * 0.16
              + sin(vWavePos.x * 17.0 + vWavePos.z * 13.0) * sin(vWavePos.y * 19.0 - vWavePos.z * 11.0) * 0.12;
            float edge = (uRadius - distance(vWavePos, uOrigin)) / uWide + rag;
            float colour = max(smoothstep(0.0, 0.7, edge), uFade);
            float grey = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            gl_FragColor.rgb = mix(vec3(0.96, 0.99, 1.04) * grey, max(mix(vec3(grey), gl_FragColor.rgb, uRich / 1.2) * 1.2, 0.0), colour);
            float band = smoothstep(0.0, 0.25, edge) * (1.0 - smoothstep(1.7, 2.7, edge)) * (1.0 - uFade);
            // The front carries all seven, red first
            float n = floor(clamp((2.45 - edge) / 0.33, 0.0, 6.0));
            vec3 paint = n > 5.5 ? vec3(0.6, 0.03, 0.02) : n > 4.5 ? vec3(0.8, 0.17, 0.01) : n > 3.5 ? vec3(0.85, 0.52, 0.02)
              : n > 2.5 ? vec3(0.03, 0.35, 0.06) : n > 1.5 ? vec3(0.02, 0.14, 0.6) : n > 0.5 ? vec3(0.04, 0.02, 0.33) : vec3(0.32, 0.03, 0.5);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, paint, band * 0.7);
          }`,
        );
    },

    /** For loose powder: it never lost its colour. */
    free: {
      key: 'free',
      apply(shader) {
        self.apply(shader);
        shader.uniforms.uFade = { value: 1 };
      },
    },

    /** The same wave over things that are only ever seen from close by. */
    mild: {
      key: 'wave',
      apply(shader) {
        self.apply(shader);
        shader.uniforms.uRich = { value: 1.25 };
      },
    },

    /** Can be started again: the room goes grey and the colour comes back. */
    start(reducedMotion) {
      mode = reducedMotion ? 'fade' : 'spread';
      uniforms.uRadius.value = -2;
      uniforms.uFade.value = 0;
    },

    /** As far as this and no further: for colour that comes back bit by bit. */
    reach(metres) { uniforms.uRadius.value = metres; },

    update(dt) {
      if (mode === 'spread') {
        uniforms.uRadius.value += speed * dt;
        if (uniforms.uRadius.value > reach) { mode = 'done'; uniforms.uRadius.value = 1e4; } // no front is left standing
      } else if (mode === 'fade') {
        uniforms.uFade.value = Math.min(1, uniforms.uFade.value + dt / 1.5);
        if (uniforms.uFade.value === 1) mode = 'done';
      }
    },

    /** How much of the way is coloured, 0 to 1. */
    get share() { return Math.max(uniforms.uFade.value, Math.min(1, Math.max(0, uniforms.uRadius.value / reach))); },
    get running() { return mode === 'spread' || mode === 'fade'; },
    get done() { return mode === 'done'; },
  };
  return self;
}

/** The same idea for one piece of clothing: grey until `worn` goes to 1. */
export function createWorn() {
  const worn = { value: 0 };
  return {
    key: 'worn',
    worn,
    apply(shader) {
      shader.uniforms.uWorn = worn;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uWorn;')
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, uWorn);`);
    },
  };
}
