const bindings = new WeakMap();

export function cloneCupMaterial(material) {
  const copy = material.clone();
  const binding = bindings.get(material);
  copy.onBeforeCompile = binding?.compile || material.onBeforeCompile;
  copy.customProgramCacheKey = binding?.cacheKey || material.customProgramCacheKey;
  return copy;
}

function bind(material) {
  let binding = bindings.get(material);
  if (binding) return binding;
  const compile = material.onBeforeCompile;
  const cacheKey = material.customProgramCacheKey;
  const programKey = cacheKey.call(material);
  const uniform = {value: 1};
  binding = {compile, cacheKey, uniform, channels: new Map()};
  bindings.set(material, binding);
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.uniforms.decaidCupCoverage = uniform;
    shader.fragmentShader = 'uniform float decaidCupCoverage;\n' + shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
      if (decaidCupCoverage < 1.0) {
        vec2 cupPixel = floor(gl_FragCoord.xy);
        float cupNoise = fract(52.9829189 * fract(dot(cupPixel, vec2(0.06711056, 0.00583715))));
        if (cupNoise >= decaidCupCoverage) discard;
      }`
    );
  };
  material.customProgramCacheKey = () => programKey + '|cup-coverage-v1';
  material.needsUpdate = true;
  return binding;
}

function update(binding) {
  let coverage = 1;
  for (const value of binding.channels.values()) coverage *= value;
  binding.uniform.value = coverage;
}

// Every layer discards the same pixels, so coloured glaze never reveals a white
// backing. Swaps and service fades compose without changing the glass shader.
export function createCupFade() {
  const channel = Symbol('cup fade'), materials = new Set();
  let disposed = false;
  return {
    set(material, coverage) {
      if (disposed || !material) return;
      const binding = bind(material);
      materials.add(material);
      binding.channels.set(channel, Math.max(0, Math.min(1, coverage)));
      update(binding);
    },
    reset() {
      if (disposed) return;
      for (const material of materials) {
        const binding = bindings.get(material);
        binding.channels.set(channel, 1);
        update(binding);
      }
    },
    release(material) {
      if(!materials.delete(material))return;
      const binding=bindings.get(material);if(!binding)return;
      binding.channels.delete(channel);
      if(binding.channels.size)update(binding);else{material.onBeforeCompile=binding.compile;material.customProgramCacheKey=binding.cacheKey;material.needsUpdate=true;bindings.delete(material);}
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const material of materials) {
        const binding = bindings.get(material);
        binding.channels.delete(channel);
        if (binding.channels.size) update(binding);
        else {
          material.onBeforeCompile = binding.compile;
          material.customProgramCacheKey = binding.cacheKey;
          material.needsUpdate = true;
          bindings.delete(material);
        }
      }
      materials.clear();
    }
  };
}
