import * as THREE from 'three';
import { createSteamPlume } from './steam-plume.js';

// Presentation effects only: no shot weight, profile or hardware state changes.
export function createServiceEffects(scene) {
 const group=new THREE.Group();group.name='Service water and steam';scene.add(group);
 const water=new THREE.Group();water.name='Flush water';group.add(water);
 const waterMaterial=new THREE.MeshPhysicalMaterial({color:0xb9e7f7,transparent:true,opacity:.58,roughness:.12,metalness:0,clearcoat:1,depthWrite:false});
 const strands=[],outlets=[{x:0,z:0}];
 for(let ring=0;ring<2;ring++)for(let i=0;i<6;i++){
  const angle=(i+ring*.5)*Math.PI/3,radius=ring?.25:.145;
  outlets.push({x:Math.cos(angle)*radius,z:Math.sin(angle)*radius});
 }
 const strandGeometry=new THREE.CylinderGeometry(.007,.005,1,6);
 for(const outlet of outlets){const mesh=new THREE.Mesh(strandGeometry,waterMaterial);mesh.userData.outlet=outlet;water.add(mesh);strands.push(mesh);}
 const beadMaterial=new THREE.MeshBasicMaterial({color:0xc4ecff,transparent:true,opacity:.72,depthWrite:false});
 const beadCount=52,beads=new THREE.InstancedMesh(new THREE.SphereGeometry(.011,6,6),beadMaterial,beadCount);beads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);water.add(beads);
 const rippleMaterial=new THREE.MeshBasicMaterial({color:0xb4e8f7,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
 const ripples=Array.from({length:2},()=>{const mesh=new THREE.Mesh(new THREE.RingGeometry(.045,.050,32),rippleMaterial.clone());mesh.rotation.x=-Math.PI/2;water.add(mesh);return mesh;});
 const steamPlume=createSteamPlume(group);
 const dummy=new THREE.Object3D(),start=new THREE.Vector3(),end=new THREE.Vector3(),direction=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);let shownMode=null;
 function update(now,{mode=null,elapsed=0}={},cup,reduced=false){
  shownMode=mode;water.visible=mode==='flush'||mode==='hotWater';steamPlume.update(now,{mode:mode==='steamRinse'?'steam':mode,elapsed:elapsed+(mode==='steamRinse'?1.5:0)},reduced);
  const time=reduced?0:now/1000;
  if(water.visible){
   const top=2.39,bottom=.93+cup.innerBottom+.025,height=top-bottom;
   // A broad shower covers the group head, then converges inside even the
   // narrowest selected cup. The outer landing stays within its inner base.
   const landingRadius=Math.min(cup.innerRadiusBottom*.78,cup.innerRadiusTop*.65),convergence=landingRadius/.25;
   strands.forEach((mesh,i)=>{
    const outlet=mesh.userData.outlet;
    start.set(-.27+outlet.x,top,3+outlet.z);
    end.set(-.27+outlet.x*convergence,bottom,3+outlet.z*convergence);
    direction.subVectors(start,end);mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,direction.normalize());
    mesh.scale.set(.9+Math.sin(time*13+i)*.13,start.distanceTo(end),1);
   });
   beads.visible=!reduced;
   for(let i=0;i<beadCount;i++){const phase=(time*1.8+i/beadCount)%1,outlet=outlets[i%outlets.length],spread=THREE.MathUtils.lerp(1,convergence,phase);dummy.position.set(-.27+outlet.x*spread,top-phase*height,3+outlet.z*spread);dummy.scale.set(.65,1.6,.65);dummy.updateMatrix();beads.setMatrixAt(i,dummy.matrix);}beads.instanceMatrix.needsUpdate=true;
   ripples.forEach((mesh,i)=>{const phase=reduced?.45:(time*1.2+i*.5)%1;mesh.position.set(-.27,bottom,3);mesh.scale.setScalar((.4+phase*3.7)*cup.innerRadiusBottom/.22);mesh.material.opacity=(1-phase)*.42;});
  }

 }
 function getState(){return{mode:shownMode,waterVisible:water.visible,steamVisible:steamPlume.getState().active,steamJets:steamPlume.getState().jetCount};}
 function dispose(){steamPlume.dispose();scene.remove(group);const geometries=new Set(),materials=new Set();group.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());rippleMaterial.dispose();}
 water.visible=false;
 return{update,getState,dispose};
}
