import * as THREE from 'three';

export const LIGHTING_PRESETS = [
 {id:'natural',name:'Natural studio',description:'Neutral light · clear material detail',key:0xfff8ef,rim:0xe8efff,keyPower:2.05,rimPower:.35,ambient:.36,environment:.75,exposure:1.0},
 {id:'cafe',name:'Warm café',description:'Soft warmth · gentle morning light',key:0xffdfb3,rim:0xf6eee3,keyPower:1.7,rimPower:.3,ambient:.34,environment:.65,exposure:.98},
 {id:'dramatic',name:'Dramatic studio',description:'Deep shadows · defined edges',key:0xfff3df,rim:0xc9dbef,keyPower:2.2,rimPower:.85,ambient:.14,environment:.48,exposure:.94}
];
const storageKey='atelier:scene-lighting:v1',defaults={preset:'natural',brightness:1,reflections:1,shadows:true};
let preferences={...defaults};
function clean(value={}){const p={...preferences};if(LIGHTING_PRESETS.some(x=>x.id===value.preset))p.preset=value.preset;for(const key of ['brightness','reflections'])if(typeof value[key]==='number'&&Number.isFinite(value[key]))p[key]=THREE.MathUtils.clamp(value[key],.5,1.5);if(typeof value.shadows==='boolean')p.shadows=value.shadows;return p;}
try{preferences=clean(JSON.parse(localStorage.getItem(storageKey))||{});}catch{}
export const sceneLightingSettings={presets:LIGHTING_PRESETS,getState:()=>({...preferences}),set(patch){preferences=clean(patch);try{localStorage.setItem(storageKey,JSON.stringify(preferences));}catch{}window.dispatchEvent(new CustomEvent('atelierscenelightingchange',{detail:{...preferences}}));return{...preferences};},reset(){return this.set(defaults);}};
window.AtelierSceneLighting=sceneLightingSettings;

// A bounded single shadow map keeps the tablet cost predictable. No SSAO,
// screen-space reflections or hardware MSAA: the grille's FXAA path stays intact.
export function createSceneLighting({scene,renderer,target=[0,2,2],span=5,shadowInterval=150,onChange=()=>{}}){
 const key=new THREE.DirectionalLight(),rim=new THREE.DirectionalLight(),ambient=new THREE.HemisphereLight(0xfffaf3,0x363238);
 const focus=new THREE.Vector3(...target);key.position.copy(focus).add(new THREE.Vector3(-span,span*1.5,span*1.7));key.target.position.copy(focus);rim.position.copy(focus).add(new THREE.Vector3(span,span, -span));rim.target.position.copy(focus);scene.add(key,key.target,rim,rim.target,ambient);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.01,far:span*8});key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00015;key.shadow.normalBias=span*.0015;key.shadow.radius=5;
 renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(span*5,span*5),new THREE.ShadowMaterial({opacity:.2,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.material.onBeforeCompile=shader=>{shader.vertexShader='varying vec2 vGroundUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGroundUv=uv;');shader.fragmentShader='varying vec2 vGroundUv;\n'+shader.fragmentShader.replace('opacity * ( 1.0 - getShadowMask() )','opacity * (1.0-smoothstep(0.1,0.8,length((vGroundUv-.5)*5.0))) * ( 1.0 - getShadowMask() )');};floor.material.customProgramCacheKey=()=> 'atelier-feathered-ground-v1';floor.receiveShadow=true;floor.visible=false;floor.name='Soft contact shadow';scene.add(floor);let floorEnabled=false;
 let lastShadow=-Infinity;
 function apply(){const p=preferences,preset=LIGHTING_PRESETS.find(x=>x.id===p.preset);key.color.set(preset.key);key.intensity=preset.keyPower;rim.color.set(preset.rim);rim.intensity=preset.rimPower;ambient.intensity=preset.ambient;scene.environmentIntensity=preset.environment*p.reflections;renderer.toneMappingExposure=preset.exposure*p.brightness;renderer.shadowMap.enabled=p.shadows;floor.visible=floorEnabled&&p.shadows;renderer.shadowMap.needsUpdate=true;lastShadow=-Infinity;scene.traverse(object=>{for(const material of object.material?(Array.isArray(object.material)?object.material:[object.material]):[]){if(material.envMap){material.userData.atelierBaseReflection??=material.envMapIntensity;material.envMapIntensity=material.userData.atelierBaseReflection*p.reflections;}}});onChange();}
 function prepare(root){root.traverse(object=>{if(!object.isMesh)return;const mats=Array.isArray(object.material)?object.material:[object.material],solid=mats.every(m=>!(m.transmission>0)&&!m.transparent);object.castShadow=solid&&!mats.some(m=>/grille|printed controls|wordmark/i.test(m.name));object.receiveShadow=solid;});renderer.shadowMap.needsUpdate=true;}
 function tick(now=performance.now(),{dynamic=true}={}){if(preferences.shadows&&(lastShadow===-Infinity||dynamic&&now-lastShadow>=shadowInterval)){renderer.shadowMap.needsUpdate=true;lastShadow=now;}}
 window.addEventListener('atelierscenelightingchange',apply);apply();
 return{key,rim,ambient,prepare,tick,setGroundVisible(value){floorEnabled=!!value;floor.visible=floorEnabled&&preferences.shadows;},ground(y,x=0,z=0){floorEnabled=true;floor.position.set(x,y,z);floor.visible=preferences.shadows;renderer.shadowMap.needsUpdate=true;},refresh:apply,getState:()=>({...preferences,shadowMapSize:1024}),dispose(){window.removeEventListener('atelierscenelightingchange',apply);key.shadow.map?.dispose();floor.geometry.dispose();floor.material.dispose();floor.removeFromParent();for(const object of [key,key.target,rim,rim.target,ambient])object.removeFromParent();}};
}
