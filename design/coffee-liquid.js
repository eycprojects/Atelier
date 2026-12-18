import * as THREE from 'three';
import {createLiquidVessel} from './liquid-volume.js';

export function createCoffeeLiquid({parent,cupRig}) {
  const root=new THREE.Group();root.name='Coffee volume inside selected cup';parent.add(root);
  const radial=64,vertical=24,positions=new Float32Array((radial+1)*(vertical+1)*3),normals=new Float32Array(positions.length),indices=[];
  for(let row=0;row<vertical;row++)for(let j=0;j<radial;j++){const a=row*(radial+1)+j,b=a+radial+1;indices.push(a,a+1,b,a+1,b+1,b);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));geometry.setIndex(indices);
  const bodyMaterial=new THREE.MeshPhysicalMaterial({name:'Espresso liquid volume',color:0xffffff,roughness:.24,metalness:0,ior:1.33,clearcoat:.35,clearcoatRoughness:.15});
  const uniforms={coffeeTime:{value:0},coffeeMotion:{value:0},coffeePour:{value:0},coffeeRadius:{value:.25},coffeeBottom:{value:0},coffeeLevel:{value:.1}};
  bodyMaterial.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);shader.vertexShader='varying float coffeeY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoffeeY=position.y;');
    shader.fragmentShader='varying float coffeeY;uniform float coffeeBottom;uniform float coffeeLevel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float coffeeDepth=clamp((coffeeY-coffeeBottom)/max(.002,coffeeLevel-coffeeBottom),0.0,1.0);
      diffuseColor.rgb*=mix(vec3(.012,.004,.001),vec3(.08,.021,.004),pow(coffeeDepth,2.5));`);
  };
  bodyMaterial.customProgramCacheKey=()=> 'espresso-volume-v1';
  const body=new THREE.Mesh(geometry,bodyMaterial);body.name='Cup-shaped dark espresso body';root.add(body);
  const surfacePositions=[],surfaceNormals=[],surfaceIndices=[];const rings=14;
  for(let row=0;row<=rings;row++)for(let j=0;j<=radial;j++){const r=row/rings,a=j/radial*Math.PI*2;surfacePositions.push(Math.sin(a)*r,0,Math.cos(a)*r);surfaceNormals.push(0,1,0);}
  for(let row=0;row<rings;row++)for(let j=0;j<radial;j++){const a=row*(radial+1)+j,b=a+radial+1;surfaceIndices.push(a,b,a+1,a+1,b,b+1);}
  const surfaceGeometry=new THREE.BufferGeometry();surfaceGeometry.setAttribute('position',new THREE.Float32BufferAttribute(surfacePositions,3));surfaceGeometry.setAttribute('normal',new THREE.Float32BufferAttribute(surfaceNormals,3));surfaceGeometry.setIndex(surfaceIndices);
  const surfaceMaterial=new THREE.MeshPhysicalMaterial({name:'Moving espresso crema',color:0xffffff,roughness:.36,metalness:0,ior:1.33,clearcoat:.35,clearcoatRoughness:.2,side:THREE.DoubleSide});
  const wave=`uniform float coffeeTime;uniform float coffeeMotion;uniform float coffeePour;uniform float coffeeRadius;
    varying vec2 coffeePoint;
    float coffeeWave(vec2 p){float r=length(p);float edge=1.0-smoothstep(.72,1.0,r);
      return coffeeMotion*(sin(r*34.0-coffeeTime*8.0)*exp(-r*3.0)*.0035+sin(p.x*9.0+coffeeTime*2.1)*sin(p.y*7.0-coffeeTime*1.7)*.0015)*edge
        -coffeePour*exp(-r*r*110.0)*.003+.0018*pow(clamp(r,0.0,1.0),16.0);}
  `;
  surfaceMaterial.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=wave+shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec2 p=position.xz;float e=.002;float dx=(coffeeWave(p+vec2(e,0.0))-coffeeWave(p-vec2(e,0.0)))/(2.0*e*coffeeRadius);
      float dz=(coffeeWave(p+vec2(0.0,e))-coffeeWave(p-vec2(0.0,e)))/(2.0*e*coffeeRadius);objectNormal=normalize(vec3(-dx,1.0,-dz));`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncoffeePoint=position.xz;transformed.y+=coffeeWave(position.xz);');
    shader.fragmentShader=`uniform float coffeeTime;uniform float coffeeMotion;uniform float coffeePour;varying vec2 coffeePoint;
      float coffeeHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float coffeeNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(coffeeHash(i),coffeeHash(i+vec2(1,0)),f.x),mix(coffeeHash(i+vec2(0,1)),coffeeHash(i+1.0),f.x),f.y);}
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=coffeePoint;float r=length(p),angle=atan(p.y,p.x)+coffeeTime*.13;
      vec2 swirl=vec2(cos(angle+r*2.8),sin(angle+r*2.8))*r;
      float grain=coffeeNoise(swirl*12.0)+.4*coffeeNoise(swirl*29.0);
      vec3 crema=mix(vec3(.07,.018,.003),vec3(.24,.10,.025),smoothstep(.25,1.05,grain));
      float landing=exp(-r*r*75.0)*coffeePour;crema=mix(crema,vec3(.072,.019,.004),landing*.82);
      vec2 cells=p*43.0,cell=floor(cells),uv=fract(cells)-.5;float seed=coffeeHash(cell);
      float bubble=step(.88,seed)*(1.0-smoothstep(.12,.19,length(uv)));
      crema=mix(crema,vec3(.10,.033,.008),bubble*.6);crema=mix(crema,vec3(.35,.18,.055),smoothstep(.94,1.0,r)*.3);
      diffuseColor.rgb*=crema;`);
  };
  surfaceMaterial.customProgramCacheKey=()=> 'espresso-crema-v1';
  const surface=new THREE.Mesh(surfaceGeometry,surfaceMaterial);surface.name='Crema with landing ripples and meniscus';root.add(surface);
  let vessel=null,cupId=null,lastNow=null,displayed=0,estimated=0,wasRunning=false,motion=0,phase=0,lastHeight=-1,lastSpread=-1,lastFill=null,lastFillWeight=-1,state={weight:0,height:0,radius:0,estimated:false};
  function update({now,weight,flow=0,running=false,pouring=false,reducedMotion=false}) {
    const profile=cupRig.getProfile();cupRig.attachLiquid(root);
    if(profile.fillable===false){
      root.visible=false;cupId=null;lastNow=null;estimated=0;displayed=0;wasRunning=false;
      return state={weight:0,height:profile.innerBottom,radius:0,surfaceY:.93+profile.innerBottom,estimated:false};
    }
    const identity=profile.id+':'+(profile.revision||''),changed=cupId!==identity;if(changed){vessel=createLiquidVessel(profile);cupId=identity;}
    const dt=lastNow==null?0:Math.max(0,Math.min(.1,(now-lastNow)/1000));lastNow=now;
    const measured=Number.isFinite(weight);if(running&&!wasRunning)estimated=0;wasRunning=running;
    if(measured)estimated=Math.max(0,weight);else if(pouring)estimated+=Math.max(0,flow)*dt;
    const target=measured?Math.max(0,weight):estimated;
    displayed=changed||reducedMotion?target:THREE.MathUtils.lerp(displayed,target,1-Math.exp(-dt*11));if(target===0&&displayed<.02)displayed=0;
    if(changed||!lastFill||Math.abs(displayed-lastFillWeight)>.0001){lastFill=vessel.sample(displayed*1.1);lastFillWeight=displayed;}
    const fill=lastFill;root.visible=displayed>.025;
    motion=reducedMotion?0:THREE.MathUtils.lerp(motion,pouring?Math.min(1.4,.45+Math.max(0,flow)*.22):0,1-Math.exp(-dt*(pouring?7:2.6)));
    if(motion<.0001)motion=0;phase+=dt*motion;uniforms.coffeeTime.value=reducedMotion?0:phase;uniforms.coffeeMotion.value=motion;uniforms.coffeePour.value=pouring&&!reducedMotion?1:0;uniforms.coffeeRadius.value=Math.max(.01,fill.radius);uniforms.coffeeBottom.value=vessel.bottom;uniforms.coffeeLevel.value=fill.height;
    const spread=reducedMotion?1:THREE.MathUtils.smoothstep(displayed,0,.65);
    const reshape=changed||Math.abs(fill.height-lastHeight)>.00001||Math.abs(spread-lastSpread)>.0001;
    if(reshape){
    for(let row=0;row<=vertical;row++){
      const y=THREE.MathUtils.lerp(vessel.bottom,fill.height,row/vertical),radius=Math.max(0,vessel.radiusAt(y)-.001)*spread;
      const slope=(vessel.radiusAt(Math.min(vessel.rim,y+.0005))-vessel.radiusAt(Math.max(vessel.bottom,y-.0005)))/.001;
      for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,k=(row*(radial+1)+j)*3,shape=vessel.shapeAt(y,a),inverse=1/Math.sqrt(1+slope*slope);positions[k]=Math.sin(a)*radius*shape+(profile.lean||0)*Math.sin(Math.min(1,y/profile.height)*Math.PI/2);positions[k+1]=y;positions[k+2]=Math.cos(a)*radius*shape;normals[k]=Math.sin(a)*inverse;normals[k+1]=-slope*inverse;normals[k+2]=Math.cos(a)*inverse;}
    }
    geometry.attributes.position.needsUpdate=true;geometry.attributes.normal.needsUpdate=true;geometry.computeBoundingSphere();lastHeight=fill.height;lastSpread=spread;
    }
    surface.position.x=(profile.lean||0)*Math.sin(Math.min(1,fill.height/profile.height)*Math.PI/2);surface.position.y=fill.height;surface.scale.set(fill.radius*spread,1,fill.radius*spread);
    if(profile.squircle&&reshape){const p=surfaceGeometry.attributes.position;for(let row=0;row<=rings;row++)for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,r=row/rings,shape=vessel.shapeAt(fill.height,a);p.setXYZ(row*(radial+1)+j,Math.sin(a)*r*shape,0,Math.cos(a)*r*shape);}p.needsUpdate=true;}else if(changed){surfaceGeometry.attributes.position.array.set(surfacePositions);surfaceGeometry.attributes.position.needsUpdate=true;}
    state={weight:displayed,height:fill.height,radius:fill.radius,surfaceY:.93+fill.height,estimated:!measured,motion,pouring,volumeFraction:fill.fraction};return state;
  }
  return{root,body,surface,update,getState:()=>({...state}),dispose(){root.removeFromParent();geometry.dispose();surfaceGeometry.dispose();bodyMaterial.dispose();surfaceMaterial.dispose();}};
}
