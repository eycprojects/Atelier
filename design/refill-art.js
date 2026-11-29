import * as THREE from 'three';

export function createRefillArt(host) {
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,30);camera.position.set(0,1.05,7);camera.lookAt(0,.05,0);
 scene.add(new THREE.HemisphereLight(0xe8f7ff,0x2b2636,2.6));
 for(const [colour,intensity,position]of [[0xffffff,5,[-3,4,5]],[0x6abfff,3,[3,2,-2]],[0xffdfac,2,[-3,1,-1]]]){const light=new THREE.DirectionalLight(colour,intensity);light.position.set(...position);scene.add(light);}
 const blue=new THREE.MeshPhysicalMaterial({color:0x38a8ef,roughness:.19,metalness:.12,clearcoat:1,clearcoatRoughness:.12});
 const cream=new THREE.MeshStandardMaterial({color:0xe7d1a0,roughness:.27,metalness:.18});
 const dark=new THREE.MeshStandardMaterial({color:0x102b3f,roughness:.45});
 const white=new THREE.MeshStandardMaterial({color:0xf6f7f2,roughness:.3});
 const glass=new THREE.MeshPhysicalMaterial({color:0xc4e4e8,roughness:.2,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide});
 const actors=new Map(),transients=[],ripples=[];
 const mesh=(geometry,material,parent,x=0,y=0,z=0)=>{const object=new THREE.Mesh(geometry,material);object.position.set(x,y,z);parent.add(object);return object;};
 const sphere=(r,material,parent,x=0,y=0,z=0)=>mesh(new THREE.SphereGeometry(r,32,20),material,parent,x,y,z);
 function line(points,material,parent,r=.035){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return mesh(new THREE.TubeGeometry(curve,28,r,8,false),material,parent);}
 function face(parent,width,y,z){for(const x of [-width,width]){sphere(.075,white,parent,x,y,z);sphere(.038,dark,parent,x+.012,y-.005,z+.063);}line([[-.11,y-.17,z],[0,y-.21,z+.02],[.11,y-.17,z]],dark,parent,.019);}
 const floor=new THREE.Group();floor.position.y=-1.18;scene.add(floor);
 for(let i=0;i<3;i++){const material=new THREE.MeshBasicMaterial({color:0x54b4e7,transparent:true,opacity:.18-i*.04,depthWrite:false,side:THREE.DoubleSide});const ring=mesh(new THREE.RingGeometry(.66+i*.18,.675+i*.18,80),material,floor);ring.rotation.x=-Math.PI/2;ring.scale.y=.8;ripples.push(ring);}
 const shadow=mesh(new THREE.CircleGeometry(1.25,64),new THREE.MeshBasicMaterial({color:0x39738a,transparent:true,opacity:.065,depthWrite:false,side:THREE.DoubleSide}),floor);shadow.rotation.x=-Math.PI/2;shadow.position.y=-.01;
 // Smooth lathed silhouette, with a softly pointed top and a round belly.
 const drop=new THREE.Group();scene.add(drop);actors.set('droplet',drop);
 const profile=[[0,-.72],[.3,-.69],[.53,-.49],[.64,-.15],[.58,.2],[.4,.53],[.19,.86],[.02,1.14],[0,1.17]].map(([x,y])=>new THREE.Vector2(x,y));
 mesh(new THREE.LatheGeometry(profile,64),blue,drop);face(drop,.19,-.03,.585);
 const glint=sphere(.1,white,drop,-.31,.33,.47);glint.scale.set(.35,1.65,.2);
 // A rounded ceramic jug with a real open mouth, handle and little spout.
 const pour=new THREE.Group();scene.add(pour);actors.set('pour',pour);
 const jug=new THREE.Group();jug.position.set(.78,.65,0);pour.add(jug);
 const jugProfile=[[0,-.43],[.36,-.43],[.45,-.34],[.45,.38],[.42,.45],[.36,.45],[.36,-.27],[.3,-.33],[0,-.33]].map(([x,y])=>new THREE.Vector2(x,y));
 mesh(new THREE.LatheGeometry(jugProfile,48),cream,jug);line([[.39,.29,0],[.8,.28,0],[.84,-.17,0],[.42,-.25,0]],cream,jug,.065);
 const spout=mesh(new THREE.ConeGeometry(.16,.3,32),cream,jug,-.43,.29,0);spout.rotation.z=Math.PI/2;
 const vessel=new THREE.Group();vessel.position.set(-.48,-.73,.12);pour.add(vessel);
 mesh(new THREE.CylinderGeometry(.62,.53,.54,48,1,true),glass,vessel);mesh(new THREE.TorusGeometry(.62,.025,12,64),cream,vessel,0,.27).rotation.x=Math.PI/2;
 const pourWater=mesh(new THREE.CylinderGeometry(.55,.5,.17,48),blue,vessel,0,-.15);for(let i=0;i<7;i++){const particle=sphere(.045,blue,pour);transients.push({particle,kind:'stream',index:i});}
 // A tiny reservoir with a solid rim and a sculpted blue wave inside.
 const tank=new THREE.Group();scene.add(tank);actors.set('tank',tank);
 mesh(new THREE.BoxGeometry(1.72,1.18,.9),glass,tank,0,-.12);mesh(new THREE.BoxGeometry(1.84,.1,.98),cream,tank,0,-.73);
 for(const z of [-.48,.48])mesh(new THREE.CapsuleGeometry(.045,1.7,6,24),cream,tank,0,.49,z).rotation.z=Math.PI/2;
 for(const x of [-.88,.88])mesh(new THREE.CapsuleGeometry(.045,.88,6,24),cream,tank,x,.49).rotation.x=Math.PI/2;
 const tankWater=mesh(new THREE.BoxGeometry(1.66,.4,.84),blue,tank,0,-.48);
 const waveGeometry=new THREE.PlaneGeometry(1.66,.84,32,12);waveGeometry.rotateX(-Math.PI/2);const wave=mesh(waveGeometry,blue,tank,0,-.27);face(tank,.23,-.1,.49);
 for(let i=0;i<5;i++){const particle=sphere(.055+(i%2)*.025,blue,tank);transients.push({particle,kind:'bubble',index:i});}
 let style='droplet',active=false,motion=true,resolved=false,started=performance.now(),lastPaint=-1,disposed=false,nudgedAt=-10000;
 const baseWave=waveGeometry.attributes.position.array.slice();
 function draw(now=performance.now()){
  if(disposed)return;const t=motion?(now-started)/1000:1.5,celebrate=resolved?1:0,pop=motion?Math.max(0,1-(now-nudgedAt)/650):0;
  drop.position.y=motion?Math.max(0,Math.sin(t*2.1))*.25-.08:-.03;drop.rotation.z=motion?Math.sin(t*1.4)*.055:0;
  const squash=motion?Math.pow(Math.max(0,-Math.sin(t*2.1)),6)*.085+pop*Math.sin(pop*Math.PI*3)*.12:0;drop.scale.set(1+squash,1-squash,1+squash*.4);
  const phase=(t%6)/6;jug.rotation.z=motion?.14+Math.max(0,Math.sin(phase*Math.PI*2-.5))*.78:.68;
  pourWater.scale.y=resolved?2.3:1+Math.max(0,Math.sin(phase*Math.PI))*.65;pourWater.position.y=-.15+(pourWater.scale.y-1)*.08;
  tank.rotation.z=motion?Math.sin(t*1.65)*.035:0;tank.position.y=motion?Math.sin(t*1.65)*.055:0;tankWater.scale.y=resolved?2.3:1;tankWater.position.y=resolved?-.22:-.48;
  wave.position.y=resolved?.23:-.27;const positions=waveGeometry.attributes.position;for(let i=0;i<positions.count;i++){const offset=i*3;positions.array[offset+1]=baseWave[offset+1]+Math.sin(baseWave[offset]*5+t*2)*.035+Math.cos(baseWave[offset+2]*7+t)*.018;}positions.needsUpdate=true;waveGeometry.computeVertexNormals();
  for(const {particle,kind,index}of transients){if(kind==='stream'){const fall=(t*1.1+index/7)%1;particle.position.set(-.01-fall*.47,.75-fall*1.3,.06);particle.scale.set(.75,1.5,.75);particle.visible=resolved||!motion||Math.sin(phase*Math.PI*2-.5)>.3;}else{const cycle=(t*.35+index*.2)%1;particle.position.set(Math.sin(index*4.2)*.62,.45+Math.sin(cycle*Math.PI)*.6,Math.cos(index*2)*.26);particle.scale.setScalar(.5+Math.sin(cycle*Math.PI)*.6);particle.visible=motion||index<2;}}
  blue.color.set(resolved?0x6ccba4:0x38a8ef);for(let i=0;i<ripples.length;i++){const pulse=motion?(t*.42+i/3)%1:.45;const scale=.9+pulse*.7;ripples[i].scale.set(scale,scale*.8,scale);ripples[i].material.opacity=(1-pulse)*.2;}
  if(celebrate){drop.rotation.z=motion?Math.sin(t*3)*.08:0;}
  renderer.render(scene,camera);lastPaint=now;
 }
 function frame(now){if(now-lastPaint<32)return;draw(now);}
 function resize(){const r=host.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();draw();}
 const observer=new ResizeObserver(resize);observer.observe(host);
 function update(next={}){const wasActive=active,wasStyle=style;style=actors.has(next.style)?next.style:style;active=next.active??active;motion=next.motion??motion;resolved=next.resolved??resolved;for(const[id,actor]of actors)actor.visible=id===style;floor.visible=style!=='tank';camera.zoom=style==='tank'?1.7:1;camera.updateProjectionMatrix();if(active&&(!wasActive||style!==wasStyle)){started=performance.now();resize();}renderer.setAnimationLoop(active&&motion?frame:null);if(active)draw();host.dataset.refillArt=style;host.dataset.animating=String(active&&motion);}
 const nudge=()=>{nudgedAt=performance.now();if(active&&!motion)draw();};host.addEventListener('pointerdown',nudge);
 renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();host.dataset.unavailable='true';renderer.setAnimationLoop(null);});
 return{update,getState:()=>({style,active,motion,resolved}),dispose(){disposed=true;renderer.setAnimationLoop(null);observer.disconnect();host.removeEventListener('pointerdown',nudge);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();}};
}
