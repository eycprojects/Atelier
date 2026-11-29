import * as THREE from 'three';
import { cloneCupMaterial, createCupFade } from './cup-fade.js';
import { createCustomCupModel } from './custom-cup-model.js';
import {createCuratedCupLoader} from './curated-cup-loader.js';

const ORIGIN = new THREE.Vector3(-.27, .93, 3);
export function createCupRig({scene, originalModel, initialId=window.decaidDefaultCup, reducedMotion, images={},onModelReady=()=>{}}) {
  const groups = new Map(), customModels = new Map(), profiles = {};
  const coverage = createCupFade();
  let requested = initialId, selected = null, transition = null, lastNow = null, disposed = false;
  const reduced = () => typeof reducedMotion === 'function' ? Boolean(reducedMotion()) : typeof reducedMotion === 'boolean' ? reducedMotion : Boolean(reducedMotion?.matches);
  const group = id => {
    const object=new THREE.Group();object.name='Cup:'+id;object.position.copy(ORIGIN);object.visible=false;object.userData.cupId=id;object.userData.fade=0;
    groups.set(id,object);scene.add(object);return object;
  };
  // The machine CAD includes a display cup. Remove it while the selected GLB is on the tray.
  let disposeBuiltinGeometry;
  if(typeof makeAtelierStudioCups === 'function'){
    disposeBuiltinGeometry=makeAtelierStudioCups({group,originalModel,images,profiles});
  }else{
    const displayPieces=[];
    originalModel.traverse(object=>{
      const materials=Array.isArray(object.material)?object.material:[object.material];
      if(object.isMesh&&materials.some(material=>material?.name==='Porcelain')){
        displayPieces.push({object,visible:object.visible});
        object.visible=false;
      }
    });
    disposeBuiltinGeometry=()=>{for(const {object,visible} of displayPieces)object.visible=visible;};
  }

  // Size the geometry under the animated cup group. The swap and arrival
  // animations control the outer transform, while coffee uses the sized profile.
  const visuals=new Map(),previewIds=new Map(),importedIds=new Set();
  function visualFor(id,object){
    if(visuals.has(id))return visuals.get(id);
    const visual=new THREE.Group();
    for(const child of [...object.children])visual.add(child);
    object.add(visual);visuals.set(id,visual);
    return visual;
  }
  function sizeRatio(id,heightMm=window.decaidCupSizes?.get(id)){
    return Number.isFinite(heightMm)?heightMm/(profiles[id].height*100):1;
  }
  function syncSize(id){const visual=visuals.get(id);if(visual)visual.scale.setScalar(sizeRatio(id));}
  function sizedProfile(id){
    const base=profiles[id],host=groups.get(id),ratio=sizeRatio(id);
    const profile={...base,id,interior:host.userData.liquidInterior,squircle:host.userData.liquidSquircle||0};
    if(ratio===1)return profile;
    for(const key of ['height','innerBottom','innerRadiusBottom','innerRadiusTop'])if(Number.isFinite(profile[key]))profile[key]*=ratio;
    for(const key of ['capacity','recommendedFill'])if(Number.isFinite(profile[key]))profile[key]*=ratio**3;
    if(profile.interior)profile.interior=profile.interior.map(([radius,y])=>[radius*ratio,y*ratio]);
    profile.revision=(profile.revision||'')+':'+ratio;
    return profile;
  }
  const detailedRoots=new Map();
  const detailed=createCuratedCupLoader({
    protectedIds:()=>[selected,requested,transition?.from,transition?.to,...previewIds.keys()],
    getImported:id=>window.decaidCupMeshes?.get(id),
    async mount(id,root,profile){
      const object=groups.get(id)||group(id);
      // Only replace the cup's geometry; the attached live coffee belongs to the rig.
      const visual=visualFor(id,object);
      visual.clear();visual.add(root);detailedRoots.set(id,root);
      if(profile){profiles[id]={...profile};object.userData.liquidInterior=profile.interior;object.userData.liquidSquircle=0;}
      profiles[id].revision='mesh-v1';syncSize(id);
      fade(root,object.userData.fade);await onModelReady(root);
    },
    unmount(id,root){root.traverse(o=>{for(const material of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])coverage.release(material);});root.removeFromParent();if(detailedRoots.get(id)===root)detailedRoots.delete(id);},
    onState(){if(!disposed)window.dispatchEvent(new CustomEvent('ateliercupmodelstate',{detail:detailed.getState()}));}
  });
  for(const [id,spec]of Object.entries(detailed.catalogue)){if(spec.profile)profiles[id]={...spec.profile};if(!groups.has(id))group(id);}
  const fallbackId=groups.has(window.decaidDefaultCup)?window.decaidDefaultCup:groups.keys().next().value;
  for(const [id,object] of groups){visualFor(id,object);syncSize(id);}
  function select(id,options={}){
    if(disposed||!groups.has(id))return false;
    requested=id;
    if(detailed.hasSpec(id)&&!detailed.has(id)){
      detailed.ensure(id).then(ok=>{if(disposed||requested!==id)return;if(ok){selectReady(id,options);detailed.trim();}else window.notify?.('Could not load this cup. Please select it again to retry.');});
      // Retain the previous cup during loading, including rapid repeated choices.
      return true;
    }
    const changed=selectReady(id,options);detailed.trim();return changed;
  }
  function fade(object,value){
    object.userData.fade=value;
    object.traverse(child=>{if(!child.isMesh)return;for(const material of Array.isArray(child.material)?child.material:[child.material]){
      coverage.set(material,value);
    }});
  }
  function neutral(object){object.position.copy(ORIGIN);object.scale.setScalar(1);}
  function pose(object){return {position:object.position.clone(),scale:object.scale.x,fade:object.userData.fade};}
  function settle(id){
    transition=null;
    for(const [key,object] of groups){neutral(object);object.visible=key===id;fade(object,key===id?1:0);}
  }
  function update(now){
    if(disposed)return;
    if(Number.isFinite(now))lastNow=now;
    if(!transition)return;
    if(reduced()){settle(selected);return;}
    const t=Math.min(1,Math.max(0,((lastNow??transition.started)-transition.started)/450));
    const eased=t*t*(3-2*t),incoming=groups.get(transition.to),from=transition.from?groups.get(transition.from):null;
    incoming.position.lerpVectors(transition.toPose.position,ORIGIN,eased);incoming.position.y+=Math.sin(t*Math.PI)*.024;
    incoming.scale.setScalar(THREE.MathUtils.lerp(transition.toPose.scale,1,eased));fade(incoming,THREE.MathUtils.lerp(transition.toPose.fade,1,eased));
    if(from){from.position.copy(transition.fromPose.position);from.position.x-=.13*eased;from.position.y+=.035*Math.sin(t*Math.PI/2);from.scale.setScalar(transition.fromPose.scale*(1-.04*eased));fade(from,transition.fromPose.fade*(1-eased));}
    if(t===1)settle(selected);
  }
  function selectReady(id,{animate=true}={}){
    if(disposed||!groups.has(id))return false;
    if(id===selected){if(!animate||reduced())settle(id);return false;}
    const previous=Array.from(groups.entries()).filter(([key,object])=>key!==id&&object.visible&&object.userData.fade>.001).sort((a,b)=>b[1].userData.fade-a[1].userData.fade)[0];
    const incoming=groups.get(id),alreadyVisible=incoming.visible&&incoming.userData.fade>.001;
    selected=id;
    if(!animate||reduced()||!previous){settle(id);return true;}
    const [from,fromObject]=previous,fromPose=pose(fromObject);
    for(const [key,object]of groups)if(key!==from&&key!==id){object.visible=false;neutral(object);fade(object,0);}
    if(!alreadyVisible){neutral(incoming);incoming.position.x+=.16;incoming.position.y+=.025;incoming.scale.setScalar(.95);fade(incoming,0);}
    incoming.visible=true;
    transition={started:lastNow??(typeof performance!=='undefined'?performance.now():0),from,to:id,fromPose,toPose:pose(incoming)};
    return true;
  }
  function restoreAfterRemoval(id){
    const current=window.decaidAppearance?.cup;
    const target=current!==id&&groups.has(current)?current:fallbackId;
    selectReady(target,{animate:false});
    select(target,{animate:false});
  }
  function syncCustomCups(){
    const definitions=window.decaidCustomCups?.list()||[],wanted=new Map(definitions.map(d=>['custom-'+d.id,d]));
    if(transition)settle(selected);
    for(const[id,record]of customModels){if(wanted.has(id)&&record.signature===JSON.stringify(wanted.get(id)))continue;if(selected===id&&!wanted.has(id))restoreAfterRemoval(id);for(const material of record.model.materials)coverage.release(material);record.model.dispose();groups.delete(id);delete profiles[id];customModels.delete(id);visuals.delete(id);}
    for(const[id,definition]of wanted){if(customModels.has(id))continue;const model=createCustomCupModel(definition),object=model.root;object.position.copy(ORIGIN);object.visible=false;object.userData.cupId=id;object.userData.fade=0;groups.set(id,object);profiles[id]={...model.profile,revision:JSON.stringify(definition)};scene.add(object);visualFor(id,object);syncSize(id);customModels.set(id,{model,signature:JSON.stringify(definition)});}
    if(groups.has(selected))settle(selected);
  }
  function syncImportedCups(){
    const wanted=new Set(window.decaidCupMeshes?.catalogue().map(cup=>cup.id)||[]);
    for(const id of importedIds){
      if(wanted.has(id))continue;
      if(selected===id||requested===id)restoreAfterRemoval(id);
      if(transition?.from===id||transition?.to===id)settle(selected);
      detailed.remove(id);groups.get(id)?.removeFromParent();groups.delete(id);
      visuals.delete(id);delete profiles[id];importedIds.delete(id);
    }
    for(const id of wanted){
      if(importedIds.has(id))continue;
      const height=window.decaidCupMeshes.get(id).heightMm/100;
      profiles[id]={height,innerBottom:height*.1,fillable:false};
      visualFor(id,group(id));importedIds.add(id);syncSize(id);
    }
  }
  const syncLibrary=()=>{
    syncCustomCups();syncImportedCups();
    // IndexedDB may deliver the saved GLB after the machine has rendered its first cup.
    const restored=window.decaidAppearance?.cup;
    if(selected&&restored!==requested&&groups.has(restored))select(restored,{animate:false});
  };
  const onSize=event=>{if(groups.has(event.detail.id))syncSize(event.detail.id);};
  syncLibrary();
  window.addEventListener('customcupchange',syncLibrary);window.addEventListener('cupsizechange',onSize);
  const startId=groups.has(initialId)?initialId:fallbackId;
  // Establish a valid profile immediately; an empty GLB host fills when its model is ready.
  selectReady(startId,{animate:false});
  select(startId,{animate:false});
  async function previewModel(id){
    if(!groups.has(id)||disposed)throw Error('This cup is unavailable.');
    previewIds.set(id,(previewIds.get(id)||0)+1);
    const materials=new Map();
    let released=false;
    const release=()=>{
      if(released)return;released=true;
      for(const material of materials.values())material.dispose();
      const remaining=previewIds.get(id)-1;
      if(remaining)previewIds.set(id,remaining);else previewIds.delete(id);
      detailed.trim();
    };
    try{
      if(detailed.hasSpec(id)&&!await detailed.ensure(id))throw Error('The cup model could not be loaded.');
      if(disposed||!visuals.has(id))throw Error('This cup is unavailable.');
      const root=visuals.get(id).clone(true);
      root.scale.setScalar(1);
      const copy=material=>{
        if(!materials.has(material))materials.set(material,cloneCupMaterial(material));
        return materials.get(material);
      };
      root.traverse(node=>{if(node.isMesh)node.material=Array.isArray(node.material)?node.material.map(copy):copy(node.material);});
      return {root,profile:{...profiles[id],id,fillable:false},dispose(){root.removeFromParent();release();}};
    }catch(error){release();throw error;}
  }
  return {
    select,update,previewModel,baseHeight:id=>profiles[id]?.height*100,
    preload:id=>detailed.hasSpec(id)?detailed.ensure(id):Promise.resolve(groups.has(id)),
    getProfile:()=>sizedProfile(selected),
    getLiquidHost:()=>groups.get(selected),
    attachLiquid(root){const host=groups.get(selected);if(root.parent!==host){host.add(root);fade(root,host.userData.fade);}return host;},
    getState:()=>({selected,requested,...detailed.getState(),swapping:Boolean(transition),visibleIds:Array.from(groups.entries()).filter(([,object])=>object.visible&&object.userData.fade>.001).map(([id])=>id)}),
    dispose(){
      if(disposed)return;disposed=true;transition=null;detailed.dispose();window.removeEventListener('customcupchange',syncLibrary);window.removeEventListener('cupsizechange',onSize);coverage.dispose();customModels.forEach(record=>record.model.dispose());customModels.clear();
      disposeBuiltinGeometry();
      groups.forEach(object=>scene.remove(object));
      groups.clear();
    }
  };
}
