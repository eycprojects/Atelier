import * as THREE from 'three';

// Three-hole tip, as fitted to the user's machine. Distances are scene units.
export function createSteamPlume(parent) {
 const group=new THREE.Group();group.name='Three-hole steam plume';parent.add(group);
 const tip=new THREE.Vector3(.835,1.478,3.185),axis=new THREE.Vector3(0,-.98,.20).normalize();
 const side=new THREE.Vector3(1,0,0),across=new THREE.Vector3(0,.20,.98).normalize();
 const outlets=[],directions=[];
 const holeGeometry=new THREE.CircleGeometry(.008,12),holeMaterial=new THREE.MeshBasicMaterial({color:0x101317,side:THREE.DoubleSide});
 for(let j=0;j<3;j++){
  const angle=j*Math.PI*2/3+Math.PI/6,radial=side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(across,Math.sin(angle));
  const origin=tip.clone().addScaledVector(radial,.025);
  const hole=new THREE.Mesh(holeGeometry,holeMaterial);hole.position.copy(origin);hole.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),axis);group.add(hole);
  outlets.push(origin);directions.push(axis.clone().multiplyScalar(.92).addScaledVector(radial,.40).normalize());
 }
 const count=144,geometry=new THREE.PlaneGeometry(1,1),seeds=new Float32Array(count),opacities=new Float32Array(count);
 for(let i=0;i<count;i++)seeds[i]=(i*.61803398875)%1;
 geometry.setAttribute('plumeSeed',new THREE.InstancedBufferAttribute(seeds,1));
 const alphaAttribute=new THREE.InstancedBufferAttribute(opacities,1);alphaAttribute.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('plumeAlpha',alphaAttribute);
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
  uniforms:{plumeTime:{value:0},vapourColour:{value:new THREE.Color('#dbe5e9')}},
  vertexShader:`
   attribute float plumeSeed;attribute float plumeAlpha;
   varying vec2 vUv;varying float vSeed;varying float vAlpha;
   uniform float plumeTime;
   void main(){
    vUv=uv;vSeed=plumeSeed;vAlpha=plumeAlpha;
    vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
    float angle=plumeSeed*6.283185+plumeTime*.18;
    vec2 local=position.xy*size;
    centre.xy+=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*local;
    gl_Position=projectionMatrix*centre;
   }`,
  fragmentShader:`
   uniform float plumeTime;uniform vec3 vapourColour;
   varying vec2 vUv;varying float vSeed;varying float vAlpha;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
   float fbm(vec2 p){return noise(p)*.57+noise(p*2.07+3.1)*.28+noise(p*4.13+1.7)*.15;}
   void main(){
    vec2 q=vUv-.5,drift=vec2(plumeTime*.42,-plumeTime*.65)+vSeed*13.;
    vec2 warped=q+vec2(fbm(q*5.+drift),fbm(q*5.-drift+7.))*.32-.16;
    float edge=1.-smoothstep(.12,.51,length(warped*vec2(1.,1.13)));
    float folds=fbm(q*8.+vec2(0.,-plumeTime*1.1)+vSeed*19.);
    float torn=smoothstep(.24,.78,folds);
    float alpha=edge*torn*vAlpha;
    if(alpha<.002)discard;
    gl_FragColor=vec4(vapourColour,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const coreGeometry=new THREE.CylinderGeometry(.026,.004,.36,10,8,true);
 const coreMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:material.uniforms,
  vertexShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vView;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vView=normalize(-p.xyz);vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform float plumeTime;uniform vec3 vapourColour;varying vec2 vUv;varying vec3 vN;varying vec3 vView;void main(){float edge=pow(abs(dot(normalize(vN),normalize(vView))),.75);float fade=smoothstep(0.,.06,vUv.y)*(1.-smoothstep(.35,1.,vUv.y));float flutter=.8+.2*sin(vUv.y*46.-plumeTime*34.);gl_FragColor=vec4(vapourColour,edge*fade*flutter*.22);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const cores=outlets.map((origin,j)=>{const mesh=new THREE.Mesh(coreGeometry,coreMaterial);mesh.position.copy(origin).addScaledVector(directions[j],.18);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),directions[j]);mesh.visible=false;group.add(mesh);return mesh;});
 const mist=new THREE.InstancedMesh(geometry,material,count);mist.name='Turbulent three-jet vapour';mist.frustumCulled=false;mist.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mist);
 const dummy=new THREE.Object3D();let active=false;
 function update(now,{mode=null,elapsed=0}={},reduced=false){
  active=mode==='steam'&&elapsed>=1.5;mist.visible=active;cores.forEach(core=>core.visible=active);
  if(!active)return;
  const time=reduced?2.4:Math.max(0,elapsed-1.5),strength=reduced?1:THREE.MathUtils.smoothstep(time,0,.3);
  material.uniforms.plumeTime.value=time;
  for(let i=0;i<count;i++){
   const j=i%3,seed=seeds[i],near=i<36,life=near?.28:1.25+seed*.95;
   const age=reduced?seed:((time/life+seed)%1),t=age;
   const origin=outlets[j],direction=directions[j];
   const travel=near?t*.40:.10+.95*(1-Math.exp(-t*3.6));
   const curl=near?0:t*t,phase=time*1.7+seed*21.;
   dummy.position.copy(origin).addScaledVector(direction,travel);
   // Momentum first carries the three jets down/out. Ambient air then spreads,
   // slows and lifts their merged vapour into long irregular translucent veils.
   const spread=near?0:Math.pow(t,.8)*(.13+seed*.28),eddy=phase+t*7.;
   dummy.position.addScaledVector(side,Math.sin(eddy)*spread+curl*.24);
   dummy.position.addScaledVector(across,Math.cos(eddy*.83)*spread+curl*.75);
   dummy.position.y+=curl*1.17;
   const size=near?.032+t*.15:.12+Math.pow(t,.72)*.83;
   dummy.scale.set(size,size*(near?1.8:1.45+seed*.6),1);dummy.updateMatrix();mist.setMatrixAt(i,dummy.matrix);
   const envelope=Math.sin(Math.PI*age);
   opacities[i]=strength*envelope*(near?.22:.115)*(1-t*.58);
  }
  alphaAttribute.needsUpdate=true;mist.instanceMatrix.needsUpdate=true;
 }
 function dispose(){parent.remove(group);holeGeometry.dispose();holeMaterial.dispose();geometry.dispose();material.dispose();coreGeometry.dispose();coreMaterial.dispose();}
 return{update,dispose,getState:()=>({active,outlets:outlets.map(v=>v.toArray()),jetCount:3})};
}
