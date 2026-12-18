import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import catalogue from '#atelier-cup-models';
import {disposeCupRoot,loadImportedCup} from './imported-cup.js';


import {prepareCupTextures} from './cup-textures.js';

export {prepareCupTextures} from './cup-textures.js';

// Bundled and imported assets load on demand. Keep at most four detailed cups
// in GPU memory, never evicting a cup currently used by the transition.
export function createCuratedCupLoader({mount,unmount,protectedIds,getImported=()=>undefined,onState=()=>{}}){
 const loaded=new Map(),pending=new Map(),errors=new Map(),loader=new GLTFLoader();let disposed=false;
 const specFor=id=>catalogue[id]||getImported(id);
 function remove(id){
  const root=loaded.get(id);
  if(root){loaded.delete(id);unmount(id,root);disposeCupRoot(root);}
  pending.delete(id);errors.delete(id);
 }
 function trim(){for(const [id,root]of loaded){if(loaded.size<=4)break;if(protectedIds().includes(id))continue;unmount(id,root);loaded.delete(id);disposeCupRoot(root);}}
 function ensure(id){
  const spec=specFor(id);if(disposed||!spec)return Promise.resolve(false);
  if(loaded.has(id)){const root=loaded.get(id);loaded.delete(id);loaded.set(id,root);return Promise.resolve(true);}
  if(pending.has(id))return pending.get(id);
  errors.delete(id);
  let root, mounted=false, committed=false;
  const current=()=>!disposed&&pending.get(id)===task&&specFor(id)===spec;
  const task=(async()=>{
   try{
    let profile=spec.profile;
    if(spec.file){
     const cup=await loadImportedCup(spec.file,spec.heightMm);
     root=cup.root;profile=cup.profile;
    }else{
     const {scene:model}=await loader.loadAsync(spec.url);
     root=new THREE.Group();root.add(model);
     await prepareCupTextures(model);
     const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
     if(!Number.isFinite(size.y)||size.y<=0)throw new Error('Invalid cup geometry');
     const scale=spec.height?spec.height/size.y:spec.scale;root.scale.setScalar(scale);model.position.y-=bounds.min.y;
     if(spec.center){model.position.x-=center.x;model.position.z-=center.z;}
    }
    root.name='Detailed cup: '+id;
    root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    if(!current())return false;
    mounted=true;await mount(id,root,profile);
    if(!current())return false;
    loaded.set(id,root);committed=true;trim();return true;
   }catch(error){
    if(current())errors.set(id,String(error.message||error));
    return false;
   }finally{
    if(root&&!committed){if(mounted)unmount(id,root);disposeCupRoot(root);}
    if(pending.get(id)===task)pending.delete(id);
    if(!disposed)onState();
   }
  })();
  pending.set(id,task);onState();return task;
 }
 return{catalogue,ensure,remove,hasSpec:id=>!!specFor(id),has:id=>loaded.has(id),trim,
  getState:()=>({loadedIds:[...loaded.keys()],loadingIds:[...pending.keys()],errors:Object.fromEntries(errors)}),
  dispose(){disposed=true;for(const id of [...loaded.keys()])remove(id);}
 };
}
