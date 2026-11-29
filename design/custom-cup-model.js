import * as THREE from 'three';
import { createSceneLighting } from './scene-lighting.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCoffeeLiquid } from './coffee-liquid.js';
import { shapePoint, shapeProfile } from './cup-shape.js';

export function createCustomCupModel(definition){
 const root=new THREE.Group(),geometries=new Set(),materials=new Set(),textures=new Set(),d=definition,g=d.geometry,m=d.material,scale=.01;
 root.name='Cup:custom-'+d.id;
 const mat=options=>{const material=new THREE.MeshPhysicalMaterial(options);materials.add(material);return material;};
 function glazeTexture(){if(m.glaze.type==='none'||m.glaze.amount===0)return null;const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const c=canvas.getContext('2d');c.fillStyle=m.color;c.fillRect(0,0,512,512);c.fillStyle=m.glaze.color;const a=m.glaze.amount;let seed=12345;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  if(m.glaze.type==='speckle')for(let i=0;i<Math.round(a*1000);i++){c.globalAlpha=.2+random()*.65;c.beginPath();c.arc(random()*512,random()*512,.5+random()*2.6,0,Math.PI*2);c.fill();}
  if(m.glaze.type==='bands')for(let y=0;y<512;y+=64){c.globalAlpha=.8;c.fillRect(0,y,512,8+a*24);}
  if(m.glaze.type==='drip'){c.globalAlpha=.9;c.beginPath();c.moveTo(0,0);c.lineTo(512,0);for(let x=512;x>=0;x-=4){const y=120+a*240+Math.sin(x/24)*30+Math.cos(x/43)*18;c.lineTo(x,y);}c.closePath();c.fill();}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);return texture;
 }
 const outer=mat({name:d.name+' exterior',color:0xffffff,map:glazeTexture(),roughness:m.roughness,metalness:0,clearcoat:.65,clearcoatRoughness:.15});if(!outer.map)outer.color.set(m.color);
 const inner=mat({name:d.name+' interior',color:m.interiorColor,roughness:m.roughness,metalness:0,clearcoat:.5});
 if(m.type==='glass')for(const material of[outer,inner]){material.color.set(m.color);material.map=null;material.transmission=.95;material.thickness=.12;material.ior=1.45;material.roughness=Math.min(.2,m.roughness);const statement='material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );';const corrected=THREE.ShaderChunk.transmission_fragment.replace(statement,'transmitted.rgb = max( vec3( 0.0 ), transmitted.rgb - vec3( 2.0 * ( 1.0 - transmitted.a ) ) );\ntransmitted.a = clamp( 2.0 * transmitted.a - 1.0, 0.0, 1.0 );\n'+statement);material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_fragment>',corrected);};material.customProgramCacheKey=()=> 'custom-cup-clear-glass-v1';}
 const exteriorProfile=shapeProfile(g.outerProfile,g.shape);
 const points=[[0,0],...exteriorProfile,...g.innerProfile.slice().reverse(),[0,g.innerProfile[0][1]]].map(([r,y])=>new THREE.Vector2(r*scale,y*scale));
 const radial=g.shape&&['faceted','rounded-polygon'].includes(g.shape.type)?g.shape.sides*16:96,geometry=new THREE.LatheGeometry(points,radial),exterior=[],interior=[],edges=points.length-1,index=geometry.index.array;const uv=geometry.attributes.uv;for(let i=0;i<geometry.attributes.position.count;i++)uv.setY(i,geometry.attributes.position.getY(i)/(g.outerProfile.at(-1)[1]*scale));uv.needsUpdate=true;
 for(let i=0;i<radial;i++)for(let j=0;j<edges;j++){const into=j<=exteriorProfile.length?exterior:interior,offset=(i*edges+j)*6;for(let k=0;k<6;k++)into.push(index[offset+k]);}geometry.setIndex([...exterior,...interior]);geometry.clearGroups();geometry.addGroup(0,exterior.length,0);geometry.addGroup(exterior.length,interior.length,1);geometries.add(geometry);
 if(g.shape&&g.shape.type!=='round'){
  const positions=geometry.attributes.position,totalHeight=g.outerProfile.at(-1)[1];
  for(let ring=0;ring<=radial;ring++)for(let j=0;j<=exteriorProfile.length;j++){
   const index=ring*points.length+j,x=positions.getX(index),z=positions.getZ(index),y=positions.getY(index)/scale,[nx,nz]=shapePoint(g.shape,x,z,y,totalHeight);positions.setXYZ(index,nx,positions.getY(index),nz);
  }
  positions.needsUpdate=true;geometry.computeVertexNormals();
  // Match normals on the duplicated wrap seam.
  const normals=geometry.attributes.normal;
  for(let j=0;j<points.length;j++){const end=radial*points.length+j,n=new THREE.Vector3().fromBufferAttribute(normals,j).add(new THREE.Vector3().fromBufferAttribute(normals,end)).normalize();normals.setXYZ(j,n.x,n.y,n.z);normals.setXYZ(end,n.x,n.y,n.z);}normals.needsUpdate=true;
 }
 const body=new THREE.Mesh(geometry,[outer,inner]);body.name='Imported hollow vessel';root.add(body);
 if(g.handle.enabled){const h=g.handle,bodyRadius=Math.max(...g.outerProfile.map(p=>p[0]))*scale,ry=h.heightMm*scale/2;const path=[];for(let i=0;i<=48;i++){const a=-Math.PI/2+Math.PI*i/48;path.push(new THREE.Vector3(bodyRadius-.004+Math.cos(a)*h.widthMm*scale,h.centerHeightMm*scale+Math.sin(a)*ry,0));}const shape=new THREE.CatmullRomCurve3(path),tube=new THREE.TubeGeometry(shape,64,h.tubeRadiusMm*scale,12,false);geometries.add(tube);const handle=new THREE.Mesh(tube,outer);handle.name='Imported rounded handle';root.add(handle);}
 const height=g.outerProfile.at(-1)[1]*scale,interiorPoints=g.innerProfile.map(([r,y])=>[r*scale,y*scale]),profile={id:'custom-'+d.id,height,innerBottom:interiorPoints[0][1],innerRadiusBottom:interiorPoints[0][0],innerRadiusTop:interiorPoints.at(-1)[0],capacity:d.capacityMl,recommendedFill:d.recommendedFillMl,interior:interiorPoints,squircle:0};root.userData.liquidInterior=interiorPoints;root.userData.liquidDepth=height-profile.innerBottom;root.userData.liquidSquircle=0;
 return{root,profile,materials,dispose(){root.removeFromParent();geometries.forEach(v=>v.dispose());materials.forEach(v=>v.dispose());textures.forEach(v=>v.dispose());}};
}

export function createCupStudio(host){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;host.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Cup preview. Drag or use the joystick to rotate and tilt.');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.01,50),holder=new THREE.Group();scene.add(holder);const environment=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer),map=pmrem.fromScene(environment,.04);scene.environment=map.texture;scene.environmentIntensity=.9;environment.dispose();pmrem.dispose();const sceneLighting=createSceneLighting({scene,renderer,target:[0,0,0],span:3,onChange:()=>queueMicrotask(()=>{if(!disposed)draw();})});
 const focus=new THREE.Vector3(),cupCentre=new THREE.Vector3(),machineFocus=new THREE.Vector3(-.02,2.05,2.15),shotFocus=new THREE.Vector3(-.27,1.65,3),origin=new THREE.Vector3(-.27,.93,3);
 let cup=null,liquid=null,stream=null,machine=null,turn=.1,tilt=.4,distance=3,cupDistance=3,active=false,started=null,disposed=false,pointer=null,previewBounds=[.04,.96],mode='inspect',auto=false,lastFrame=null,stick={x:0,y:0},manualCamera=false,phase='idle',progress=0,lastPercent=-1;
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 function signal(force=false){const percent=Math.round(progress*100);if(force||percent!==lastPercent){lastPercent=percent;host.dispatchEvent(new CustomEvent('cuppreviewchange',{detail:{mode,phase,progress,auto,simulation:mode==='shot'}}));}}
 function orbit(){camera.position.set(focus.x+Math.sin(turn)*Math.cos(tilt)*distance,focus.y+Math.sin(tilt)*distance,focus.z+Math.cos(turn)*Math.cos(tilt)*distance);camera.lookAt(focus);}
 function schedule(){renderer.setAnimationLoop(active&&!disposed&&(started!==null||(!reduced()&&auto)||stick.x||stick.y)?draw:null);}
 function draw(now=performance.now()){
  if(!cup||disposed)return;
  const dt=Math.min(.05,Math.max(0,(now-(lastFrame??now))/1000));lastFrame=now;
  if(active){turn+=(stick.x*1.5+(!reduced()&&auto?.24:0))*dt;tilt=THREE.MathUtils.clamp(tilt-stick.y*1.1*dt,.08,1.25);}
  if(started!==null){
   const duration=mode==='shot'?5600:3400,elapsed=now-started;progress=Math.min(1,elapsed/duration);const pouring=progress<1;
   if(!manualCamera){const blend=THREE.MathUtils.smoothstep(Math.min(1,elapsed/1100),0,1);tilt=THREE.MathUtils.lerp(.4,mode==='shot'?.25:.78,blend);if(mode==='shot'){focus.lerpVectors(machineFocus,shotFocus,blend);distance=THREE.MathUtils.lerp(8,5.0,blend);}}
   liquid.update({now,weight:(cup.profile.recommendedFill??cup.profile.capacity*.85)/1.1*progress,running:pouring,pouring,flow:2,reducedMotion:reduced()});
   const bottom=liquid.getState().height,top=mode==='shot'?1.46:cup.profile.height+.2;
   stream.visible=pouring;stream.scale.set(.009*(1+.06*Math.sin(now/80)),Math.max(.001,top-bottom),.009);stream.position.set(0,(top+bottom)/2,0);
   phase=pouring?'pouring':'settling';
   if(elapsed>=duration+1100){liquid.update({now,weight:(cup.profile.recommendedFill??cup.profile.capacity*.85)/1.1,running:false,pouring:false,reducedMotion:true});started=null;stream.visible=false;phase='complete';signal(true);schedule();}
   signal();
  }
  orbit();sceneLighting.tick();renderer.render(scene,camera);
 }
 function resize(){const r=host.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();draw();}
 function stop(){started=null;stick={x:0,y:0};pointer=null;auto=false;if(stream)stream.visible=false;lastFrame=null;schedule();}
 function clear(){stop();liquid?.dispose();liquid=null;if(stream){stream.geometry.dispose();stream.material.dispose();stream.removeFromParent();stream=null;}cup?.dispose();cup=null;machine?.removeFromParent();machine=null;}
 function resetView(){manualCamera=false;turn=mode==='shot'?-.5:.1;tilt=.4;focus.copy(mode==='shot'?machineFocus:new THREE.Vector3());distance=mode==='shot'?8:cupDistance;draw();}
 function setMode(next){
  if(!cup||!['inspect','auto','shot'].includes(next))return false;
  if(next==='shot'&&!machine){const source=window.decaidMachine?.model;if(!source)return false;machine=source.clone(true);machine.name='Read-only machine preview';scene.add(machine);sceneLighting.prepare(machine);}
  stop();mode=next;auto=next==='auto';machine&&(machine.visible=next==='shot');cup.root.position.copy(next==='shot'?origin:cupCentre.clone().negate());sceneLighting.ground(next==='shot'?new THREE.Box3().setFromObject(machine).min.y-.008:-cupCentre.y-.003);phase='idle';progress=0;liquid?.update({now:performance.now(),weight:0,reducedMotion:true});resetView();signal(true);schedule();return true;
 }
 let initialScale=1,baseHeightMm=0;
 function frameCup(){
  cup.root.position.set(0,0,0);
  const bounds=new THREE.Box3().setFromObject(cup.root),size=bounds.getSize(new THREE.Vector3());
  bounds.getCenter(cupCentre);
  cupDistance=Math.max(size.x,size.y*1.25,size.z)/Math.tan(THREE.MathUtils.degToRad(17))*.83;
  cup.root.position.copy(mode==='shot'?origin:cupCentre.clone().negate());
 }
 function setModel(model){
  clear();cup=model;holder.add(cup.root);sceneLighting.prepare(cup.root);
  initialScale=cup.root.scale.x;baseHeightMm=cup.profile.height*100;
  if(cup.profile.fillable!==false){
   liquid=createCoffeeLiquid({parent:holder,cupRig:{getProfile:()=>cup.profile,attachLiquid(root){if(root.parent!==cup.root)cup.root.add(root);}}});
   liquid.update({now:performance.now(),weight:0,reducedMotion:true});
   stream=new THREE.Mesh(new THREE.CylinderGeometry(1,.8,1,10),new THREE.MeshStandardMaterial({color:0x8b471f,roughness:.25}));
   stream.visible=false;cup.root.add(stream);
  }
  frameCup();active=true;setMode('inspect');resize();return cup.profile;
 }
 function setHeightMm(value){
  if(!cup||liquid||!Number.isFinite(value)||value<=0)return;
  cup.root.scale.setScalar(initialScale*value/baseHeightMm);
  frameCup();
  if(mode!=='shot'){distance=cupDistance;sceneLighting.ground(-cupCentre.y-.003);}
  draw();
 }
 function setDefinition(definition){return setModel(createCustomCupModel(definition));}
 function previewCoffee(){if(!cup||!active||!liquid)return;liquid.update({now:performance.now(),weight:0,reducedMotion:true});started=performance.now();phase='pouring';progress=0;manualCamera=false;resetView();if(reduced()){tilt=mode==='shot'?.25:.78;if(mode==='shot'){focus.copy(shotFocus);distance=5.0;}liquid.update({now:started,weight:(cup.profile.recommendedFill??cup.profile.capacity*.85)/1.1,reducedMotion:true});started=null;stream.visible=false;phase='complete';progress=1;}signal(true);draw();schedule();}
 function nudge(x,y){manualCamera=true;turn+=x*.18;tilt=THREE.MathUtils.clamp(tilt-y*.12,.08,1.25);draw();}
 const down=e=>{if(e.button===0){manualCamera=true;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,turn,tilt};host.setPointerCapture(e.pointerId);}},move=e=>{if(pointer?.id===e.pointerId){turn=pointer.turn+(e.clientX-pointer.x)*.012;tilt=THREE.MathUtils.clamp(pointer.tilt+(e.clientY-pointer.y)*.008,.08,1.25);draw();}},up=e=>{if(pointer?.id===e.pointerId)pointer=null;};host.addEventListener('pointerdown',down);host.addEventListener('pointermove',move);host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);host.addEventListener('lostpointercapture',up);
 const observer=new ResizeObserver(resize);observer.observe(host);
 return{setDefinition,setModel,setHeightMm,setMode,resetView,nudge,setJoystick(x,y){manualCamera=true;stick={x:THREE.MathUtils.clamp(x,-1,1),y:THREE.MathUtils.clamp(y,-1,1)};lastFrame=null;schedule();},setAuto(value){auto=!!value;signal(true);schedule();},snapshot({compact=false}={}){
  const saved={turn,tilt,distance,focus:focus.clone(),position:cup.root.position.clone(),machine:machine?.visible,stream:stream?.visible,weight:liquid?.getState().weight,started,auto,phase,progress};renderer.setAnimationLoop(null);
  try{sceneLighting.setGroundVisible(false);started=null;auto=false;if(stream)stream.visible=false;if(machine)machine.visible=false;cup.root.position.copy(cupCentre).negate();turn=.1;tilt=.4;distance=cupDistance;focus.set(0,0,0);liquid?.update({now:performance.now(),weight:0,reducedMotion:true});orbit();sceneLighting.tick();renderer.render(scene,camera);
   const canvas=renderer.domElement,probe=document.createElement('canvas');
   let scale=compact?Math.min(1,360/Math.max(canvas.width,canvas.height)):1;
   probe.width=Math.max(1,Math.round(canvas.width*scale));probe.height=Math.max(1,Math.round(canvas.height*scale));
   const ctx=probe.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,0,0,probe.width,probe.height);
   const pixels=ctx.getImageData(0,0,probe.width,probe.height).data;
   let left=probe.width,right=-1,top=probe.height,bottom=-1;
   for(let y=0;y<probe.height;y++)for(let x=0;x<probe.width;x++)if(pixels[(y*probe.width+x)*4+3]>4){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   }
   if(compact&&left<=right){
    const width=right-left+1,height=bottom-top+1,result=document.createElement('canvas');
    result.width=result.height=320;scale=296/Math.max(width,height);
    const targetWidth=width*scale,targetHeight=height*scale,x=(320-targetWidth)/2;
    result.getContext('2d').drawImage(probe,left,top,width,height,x,(320-targetHeight)/2,targetWidth,targetHeight);
    previewBounds=[x/320,(x+targetWidth)/320];return result.toDataURL('image/webp',.84);
   }
   previewBounds=left<right?[left/probe.width,(right+1)/probe.width]:[.04,.96];
   return canvas.toDataURL('image/webp',.82);

  }finally{sceneLighting.setGroundVisible(true);({turn,tilt,distance,started,auto,phase,progress}=saved);focus.copy(saved.focus);cup.root.position.copy(saved.position);if(machine)machine.visible=saved.machine;if(stream)stream.visible=saved.stream;liquid?.update({now:performance.now(),weight:saved.weight,reducedMotion:true});orbit();sceneLighting.tick();renderer.render(scene,camera);schedule();}
 },getPreviewBounds:()=>previewBounds.slice(),previewCoffee,setActive(value){active=value;if(!value){stop();phase='idle';signal(true);}else{auto=mode==='auto';signal(true);draw();schedule();}},getState:()=>({lighting:sceneLighting.getState(),id:cup?.profile.id,profile:cup?.profile,liquid:liquid?.getState(),active,mode,auto,phase,progress,turn,tilt,streamVisible:!!stream?.visible,machineVisible:!!machine?.visible}),dispose(){disposed=true;clear();observer.disconnect();host.removeEventListener('pointerdown',down);host.removeEventListener('pointermove',move);host.removeEventListener('pointerup',up);host.removeEventListener('pointercancel',up);host.removeEventListener('lostpointercapture',up);map.dispose();sceneLighting.dispose();renderer.dispose();renderer.domElement.remove();}};
}
