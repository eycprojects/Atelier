import * as THREE from 'three';
import {createSuppliedTablet} from './tablet-model.js';

// Visual accessories referenced to Decent's v3 double-spout and V2 tea-head photos.
// Scene units are 100 mm. No equipment choice sends a command to Decaid.
export function createMachineEquipment({model,tabletTexture,onModelReady=()=>{}}){
 const root=new THREE.Group();root.name='Atelier machine equipment';model.add(root);const handles=[],tablets=[];let display=null;
 model.traverse(o=>{if(!o.isMesh||o.parent===root)return;const list=Array.isArray(o.material)?o.material:[o.material];if(list.some(m=>m.name==='Olive wood'))handles.push({object:o,role:/70056/.test(o.parent?.name||'')?'groupHandle':'portafilterHandle',original:o.material});if(list.some(m=>m.map===tabletTexture))display=o;if(list.some(m=>/Tablet bezel|Tablet display/.test(m.name)||m.map===tabletTexture))tablets.push(o);});
 const materials=new Map(),textures=new Set(),ownedMaterials=new Set(),geometries=new Set();
 function own(m){ownedMaterials.add(m);return m;}
 function mesh(name,geometry,material,parent=root){geometries.add(geometry);const o=new THREE.Mesh(geometry,material);o.name=name;o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function grain(id,colour){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=colour;ctx.fillRect(0,0,512,128);for(let i=0;i<90;i++){ctx.beginPath();ctx.strokeStyle=id==='black-wood'?(i%3?'#08080850':'#90847620'):(i%3?'#51300d45':'#ffe4a945');ctx.lineWidth=.3+i%4*.25;for(let x=0;x<=512;x+=8){const y=i*1.53+Math.sin(x/75+i*.7)*1.5+Math.sin(x/29+i)*.35;x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;textures.add(t);return t;}
 const specs=window.decaidMachineEquipment.handles;for(const[id,name,colour]of specs){const resin=id.includes('resin'),map=resin?null:grain(id,colour),bump=map?.clone();if(bump){bump.colorSpace=THREE.NoColorSpace;bump.needsUpdate=true;textures.add(bump);}materials.set(id,own(new THREE.MeshPhysicalMaterial({name, color:resin?colour:0xffffff,map,bumpMap:bump||null,bumpScale:.003,roughness:resin?.23:.44,metalness:0,clearcoat:resin?.48:.12,clearcoatRoughness:.2})));}
 const steel=own(new THREE.MeshStandardMaterial({name:'Accessory polished stainless',color:0xc4c8ca,metalness:1,roughness:.19,envMapIntensity:1.1})),dark=own(new THREE.MeshStandardMaterial({name:'Accessory dark outlet',color:0x101115,roughness:.58,metalness:.2}));
 const double=new THREE.Group();double.name='Decent double-spouted v3';root.add(double);const tea=new THREE.Group();tea.name='Decent tea portafilter V2';root.add(tea);
 function lathe(name,points,parent,material=steel){const o=mesh(name,new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),64),material,parent);o.position.set(-.27,0,3);return o;}
 lathe('Double closed bowl',[[0,2.245],[.12,2.245],[.235,2.27],[.29,2.31],[.298,2.48],[.282,2.50]],double);
 for(const side of [-1,1]){
  const path=new THREE.CatmullRomCurve3([new THREE.Vector3(-.27,2.25,3),new THREE.Vector3(-.27+side*.055,2.17,3),new THREE.Vector3(-.27+side*.13,2.10,3),new THREE.Vector3(-.27+side*.14,2.025,3)]);
  const spout=mesh('Curved '+(side<0?'left':'right')+' spout',new THREE.TubeGeometry(path,24,.034,12,false),steel,double);spout.scale.z=1.6;spout.position.z=3*(1-1.6);
  const outlet=mesh('Double spout dark opening',new THREE.CircleGeometry(.026,24),dark,double);outlet.rotation.x=Math.PI/2;outlet.position.set(-.27+side*.14,2.023,3);outlet.scale.y=1.5;
 }
 lathe('Tea closed infusion chamber',[[0,2.22],[.15,2.22],[.25,2.24],[.29,2.30],[.298,2.48],[.282,2.50]],tea);
 const valve=mesh('Tea valve hex shoulder',new THREE.CylinderGeometry(.065,.065,.065,6),steel,tea);valve.position.set(-.27,2.19,3);
 lathe('Tea tapered pressure valve',[[.035,2.025],[.048,2.04],[.06,2.15],[.065,2.17]],tea);
 const opening=mesh('Tea valve dark opening',new THREE.CircleGeometry(.023,24),dark,tea);opening.rotation.x=Math.PI/2;opening.position.set(-.27,2.024,3);
 // The A11+ body uses Samsung's published 257.1 × 168.7 × 6.9 mm envelope.
 const tablet=new THREE.Group();tablet.name='Samsung Galaxy Tab A11+';tablet.userData.tareArea='tablet';root.add(tablet);model.updateMatrixWorld(true);
 if(display){display.geometry.computeBoundingBox();const box=display.geometry.boundingBox.clone().applyMatrix4(display.matrixWorld),centre=box.getCenter(new THREE.Vector3()),normal=new THREE.Vector3().fromBufferAttribute(display.geometry.attributes.normal,0).transformDirection(display.matrixWorld);if(normal.z<0)normal.negate();const up=new THREE.Vector3(0,normal.z,-normal.y).normalize(),right=new THREE.Vector3().crossVectors(up,normal).normalize();tablet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,up,normal));tablet.position.copy(centre).addScaledVector(up,.22);}
 const suppliedTablet=createSuppliedTablet({parent:tablet,texture:tabletTexture,onReady(asset){if(asset)onModelReady(asset);apply();}});
 function apply(){const p=window.decaidMachineEquipment.getState();suppliedTablet.setFinish(p.tabletFinish);for(const h of handles)h.object.material=materials.get(p[h.role]);double.visible=p.portafilter==='double';tea.visible=p.portafilter==='tea';const wantsTablet=p.tablet==='a11-plus',ready=suppliedTablet.getState().ready;tablets.forEach(o=>o.visible=!wantsTablet||!ready);tablet.visible=wantsTablet&&ready;if(wantsTablet&&!ready&&!suppliedTablet.getState().error)suppliedTablet.ensure();}
 function outlets(){const p=window.decaidMachineEquipment.getState();return p.portafilter==='double'?[-1,1].map(side=>({x:-.27+side*.14,y:2.02,z:3})):[{x:-.27,y:p.portafilter==='tea'?2.02:2.39,z:3}];}
 apply();window.addEventListener('decaidmachineequipmentchange',apply);window.addEventListener('appearancechange',apply);
 return {root,getPourOutlets:outlets,getState:()=>({...window.decaidMachineEquipment.getState(),handles:handles.length,tabletVisible:tablet.visible,tabletAsset:suppliedTablet.getState()}),dispose(){window.removeEventListener('decaidmachineequipmentchange',apply);window.removeEventListener('appearancechange',apply);for(const h of handles)h.object.material=h.original;tablets.forEach(o=>o.visible=true);suppliedTablet.dispose();root.removeFromParent();geometries.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
