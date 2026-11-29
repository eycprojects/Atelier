import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// The supplied product model is converted once to metres and six static meshes.
// Load it only when selected; retain the CAD tablet while it is decoding.
export function createSuppliedTablet({parent,texture,onReady=()=>{}}){
 let asset=null,pending=null,error=null,disposed=false,finish='black';const surfaces=new Map();
 const geometries=new Set(),materials=new Set(),textures=new Set();
 function release(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());geometries.clear();materials.clear();textures.clear();}
 function ensure(){
  if(disposed||asset)return Promise.resolve(!!asset);
  if(pending)return pending;
  error=null;
  pending=new GLTFLoader().loadAsync('assets/tablets/samsung-tab-a11-plus.glb').then(gltf=>{
   const root=gltf.scene;root.name='Samsung A11+ supplied asset';root.scale.setScalar(10);
   root.traverse(o=>{if(!o.isMesh)return;geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}
    o.castShadow=true;o.receiveShadow=true;o.userData.tareArea='tablet';
    if(o.userData.tabletRole==='glass'){const original=o.material;o.material=new THREE.MeshPhysicalMaterial({name:original.name,color:original.color.clone(),roughness:original.roughness,metalness:original.metalness,side:original.side,specularIntensity:1});materials.add(o.material);}
    if(['body','frame','glass'].includes(o.userData.tabletRole))for(const m of Array.isArray(o.material)?o.material:[o.material])surfaces.set(m,{role:o.userData.tabletRole,color:m.color.clone(),roughness:m.roughness,metalness:m.metalness,envMapIntensity:m.envMapIntensity,specularIntensity:m.specularIntensity});
    if(o.userData.tabletRole==='screen'){o.material=new THREE.MeshBasicMaterial({name:'Samsung A11+ Atelier live display',map:texture,toneMapped:false});materials.add(o.material);o.castShadow=false;o.receiveShadow=false;}
   });
   if(disposed){release();return false;}
   asset=root;parent.add(root);setFinish(finish);onReady(root);return true;
  }).catch(e=>{if(!disposed){error=String(e.message||e);onReady(null);}return false;}).finally(()=>{pending=null;});
  return pending;
 }
 function setFinish(value){finish=value==='graphite'?'graphite':'black';for(const [m,base]of surfaces){m.color.copy(base.color);m.roughness=base.roughness;m.metalness=base.metalness;m.envMapIntensity=base.envMapIntensity;if(m.isMeshPhysicalMaterial)m.specularIntensity=base.specularIntensity;if(finish==='black'){m.color.set(base.role==='glass'?'#08090b':base.role==='body'?'#17191c':'#101215');m.roughness=base.role==='glass'?.6:.52;m.metalness=base.role==='glass'?0:.2;m.envMapIntensity=base.role==='glass'?.2:.65;if(m.isMeshPhysicalMaterial)m.specularIntensity=.08;}}}

 return{ensure,setFinish,getState:()=>({ready:!!asset,loading:!!pending,error,source:'supplied-fbx',finish}),dispose(){disposed=true;asset?.removeFromParent();asset=null;release();surfaces.clear();}};
}
