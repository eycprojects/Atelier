import {DoubleSide} from 'three';

// Android's live CanvasTexture uploads destabilise the multisampled transmission
// buffer too, even when context MSAA is off. Keep thin, single-sided glass on
// the same non-MSAA + final FXAA path as the machine. No Three.js files change.
export function createStableTransmission(renderer,scene) {
  const original=renderer.setRenderTarget,targets=new Map();
  let active=false,enabled=false,disposed=false;
  function setRenderTarget(target,...args){
    // Signature of the bundled Three.js transmission buffer. Composer and PMREM
    // targets do not match. Re-test this signature when upgrading Three.js.
    if(active&&target?.texture?.generateMipmaps&&target.resolveDepthBuffer===false&&target.resolveStencilBuffer===false&&(target.samples>0||targets.has(target))){
      if(!targets.has(target))targets.set(target,target.samples);
      const samples=enabled?0:targets.get(target);
      if(target.samples!==samples){target.dispose();target.samples=samples;}
    }
    return original.call(renderer,target,...args);
  }
  renderer.setRenderTarget=setRenderTarget;
  return {
    beforeRender(){
      let glass=false,doubleSided=false;
      scene.traverseVisible(object=>{if(!object.isMesh)return;for(const material of Array.isArray(object.material)?object.material:[object.material]){
        if(material?.visible&&material.transmission>0){glass=true;if(material.side===DoubleSide)doubleSided=true;}
      }});
      // Three.js can sample its own transmission texture in the DoubleSide
      // back-face pass; retain its resolve buffer in that case (feedback safety).
      enabled=glass&&!doubleSided;active=true;
    },
    afterRender(){active=false;},
    getState:()=>({stableTransmission:enabled,transmissionSamples:[...targets.keys()].map(target=>target.samples)}),
    dispose(){if(disposed)return;disposed=true;active=false;if(renderer.setRenderTarget===setRenderTarget)renderer.setRenderTarget=original;for(const [target,samples]of targets){target.dispose();target.samples=samples;}targets.clear();}
  };
}
