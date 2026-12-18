import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {FXAAPass} from 'three/addons/postprocessing/FXAAPass.js';
import {createStableTransmission} from './stable-transmission.js';

export function createMachineRendering({renderer,scene,camera}) {
  const composer=new EffectComposer(renderer),scenePass=new RenderPass(scene,camera),output=new OutputPass(),antialias=new FXAAPass();
  composer.addPass(scenePass);composer.addPass(output);composer.addPass(antialias);
  const transmission=createStableTransmission(renderer,scene);
  let size={width:1,height:1},frames=0,cpuMs=0,beforeFrame=null,afterFrame=null,warming=false;const timings=[];
  return {
    // ResizeObserver can draw between an asynchronous model selection and the
    // next animation-loop tick. Apply cup ownership at every actual draw, not
    // only in that loop, and acknowledge handoff only after a successful draw.
    render(view=camera){const began=performance.now();beforeFrame?.(began,view);scenePass.camera=view;transmission.beforeRender();try{composer.render();}finally{transmission.afterRender();frames++;cpuMs=performance.now()-began;timings.push(cpuMs);if(timings.length>60)timings.shift();}afterFrame?.();},
    setFrameHooks({before,after}={}){beforeFrame=typeof before==='function'?before:null;afterFrame=typeof after==='function'?after:null;},
    warm(view=camera){
      const screen=composer.renderToScreen,previousCamera=scenePass.camera,target=renderer.getRenderTarget();
      warming=true;composer.renderToScreen=false;scenePass.camera=view;
      try{transmission.beforeRender();composer.render();}
      finally{transmission.afterRender();composer.renderToScreen=screen;scenePass.camera=previousCamera;renderer.setRenderTarget(target);warming=false;}
    },
    setSize(width,height){size={width,height};composer.setSize(width,height);},
    getState:()=>({antialias:'fxaa',frames,warming,lastCpuMs:Math.round(cpuMs*10)/10,meanCpuMs:timings.length?Math.round(timings.reduce((a,b)=>a+b,0)/timings.length*10)/10:0,hardwareMultisampling:renderer.getContext().getContextAttributes().antialias,...size,...transmission.getState()}),
    dispose(){beforeFrame=afterFrame=null;transmission.dispose();for(const pass of [scenePass,output,antialias])pass.dispose();composer.dispose();}
  };
}
