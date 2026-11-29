import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

import {prepareCupTextures} from './cup-textures.js';

const supportedExtensions=new Set([
 'EXT_meshopt_compression','KHR_mesh_quantization','KHR_texture_transform','KHR_materials_unlit',
 'KHR_materials_clearcoat','KHR_materials_ior','KHR_materials_specular','KHR_materials_transmission',
 'KHR_materials_volume','KHR_materials_sheen','KHR_materials_emissive_strength',
 'KHR_materials_iridescence','KHR_materials_anisotropy','KHR_materials_dispersion'
]);

function imageSize(bytes,mime){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(mime==='image/png'&&view.byteLength>=24&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a){
  return [view.getUint32(16),view.getUint32(20)];
 }
 if(mime==='image/jpeg'&&bytes[0]===0xff&&bytes[1]===0xd8){
  for(let i=2;i+8<bytes.length;){
   if(bytes[i++]!==0xff)break;
   while(bytes[i]===0xff)i++;
   const marker=bytes[i++],length=view.getUint16(i);
   if(length<2||i+length>bytes.length||marker===0xda)break;
   if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker))return [view.getUint16(i+5),view.getUint16(i+3)];
   i+=length;
  }
 }
 throw Error('Use embedded PNG or JPEG textures. In Blender, export as glTF Binary (.glb).');
}

export function inspectCupGlb(bytes){
 const view=new DataView(bytes),end=view.byteLength;
 if(end<28||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==end){
  throw Error('Choose a valid glTF 2.0 binary (.glb) file.');
 }
 const jsonEnd=20+view.getUint32(12,true);
 if(jsonEnd+8>end||jsonEnd%4!==0||view.getUint32(16,true)!==0x4e4f534a||
   view.getUint32(jsonEnd+4,true)!==0x004e4942||jsonEnd+8+view.getUint32(jsonEnd,true)!==end){
  throw Error('Export a single GLB with the model and textures embedded.');
 }
 let spec;
 try{spec=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonEnd-20)));}
 catch{throw Error('The GLB model description is unreadable. Export it again.');}
 if(spec?.asset?.version!=='2.0'||spec.buffers?.length!==1||Object.hasOwn(spec.buffers[0]||{},'uri')||
    spec.buffers[0].byteLength>view.getUint32(jsonEnd,true)||spec.images?.some(image=>Object.hasOwn(image,'uri'))){
  throw Error('The GLB must contain its own geometry and textures.');
 }
 if(spec.extensionsRequired?.some(extension=>!supportedExtensions.has(extension))){
  throw Error('This GLB uses an unsupported extension. Re-export it from Blender with Draco and texture compression disabled.');
 }
 if(spec.animations?.length||spec.skins?.length||spec.cameras?.length||spec.extensions?.KHR_lights_punctual||
    spec.nodes?.some(node=>node.extensions?.EXT_mesh_gpu_instancing)||spec.meshes?.some(mesh=>mesh.primitives.some(primitive=>primitive.targets?.length))){
  throw Error('Export only the upright, static cup, with no cameras, lights or animation.');
 }
 const meshes=spec.meshes||[],nodes=spec.nodes||[],accessors=spec.accessors||[],bufferViews=spec.bufferViews||[];
 if(!meshes.length||nodes.length>128||meshes.length>48||accessors.length>300||bufferViews.length>300||
    spec.materials?.length>32||spec.textures?.length>16||spec.images?.length>8)throw Error('This model is too complex for the tablet. Export just the cup with fewer parts and textures.');
 let elements=0,triangles=0;
 for(const accessor of accessors){
  if(!Number.isSafeInteger(accessor.count)||accessor.count<1||accessor.count>300000)throw Error('Reduce the model’s polygon count, then export again.');
  elements+=accessor.count*({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16}[accessor.type]||16);
 }
 const binaryLength=view.getUint32(jsonEnd,true);
 let decodedBytes=0;
 for(const part of bufferViews){
  const offset=part.byteOffset??0,compression=part.extensions?.EXT_meshopt_compression;
  const length=compression?compression.byteLength:part.byteLength;
  const start=compression?(compression.byteOffset??0):offset;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(length)||start<0||length<0||start+length>binaryLength||
     (compression?compression.buffer:part.buffer)!==0)throw Error('The GLB has an invalid data range.');
  if(compression){
   const bytes=compression.count*compression.byteStride;
   if(!Number.isSafeInteger(bytes)||bytes<0||bytes!==part.byteLength)throw Error('The GLB has invalid mesh compression.');
   decodedBytes+=bytes;
  }
 }
 for(const node of nodes){
  if(node.mesh===undefined)continue;
  for(const primitive of meshes[node.mesh]?.primitives||[]){
   if(![undefined,4].includes(primitive.mode)||primitive.extensions?.KHR_draco_mesh_compression)throw Error('Export the cup as a triangle mesh with Draco compression disabled.');
   const count=accessors[primitive.indices??primitive.attributes.POSITION]?.count;
   if(!count)throw Error('The GLB is missing cup geometry.');
   triangles+=count/3;
  }
 }
 if(!triangles||triangles>200000||elements>3500000||decodedBytes>24*1024*1024)throw Error('Export a cup below 200,000 triangles.');
 let pixels=0;
 for(const image of spec.images||[]){
  const data=bufferViews[image.bufferView];
  if(!data||data.extensions?.EXT_meshopt_compression)throw Error('The GLB is missing embedded image data.');
  const encoded=new Uint8Array(bytes,jsonEnd+8+(data.byteOffset??0),data.byteLength);
  const [width,height]=imageSize(encoded,image.mimeType);
  pixels+=width*height;
  if(!width||!height||Math.max(width,height)>4096||pixels>20000000)throw Error('Reduce texture sizes before exporting. Use 2048 px or smaller for the tablet.');
 }
 // Reject cycles, missing nodes and shared children before the loader walks the scene.
 const visited=new Set();
 function walk(index){
  if(visited.has(index)||!nodes[index])throw Error('The GLB contains an invalid scene hierarchy.');
  visited.add(index);
  for(const child of nodes[index].children||[])walk(child);
 }
 const scenes=spec.scenes||[];
 if(scenes.length!==1||!scenes[0].nodes?.length)throw Error('Export the cup in a single scene.');
 for(const root of scenes[0].nodes)walk(root);
}

export function disposeCupRoot(root){
 const geometries=new Set(),materials=new Set(),textures=new Set(),images=new Set();
 root.traverse(node=>{
  if(node.geometry)geometries.add(node.geometry);
  for(const material of node.material?(Array.isArray(node.material)?node.material:[node.material]):[]){
   materials.add(material);
   for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
  }
 });
 geometries.forEach(geometry=>geometry.dispose());
 materials.forEach(material=>material.dispose());
 textures.forEach(texture=>{images.add(texture.source?.data);texture.dispose();});
 images.forEach(image=>image?.close?.());
 root.removeFromParent();
}

export async function loadImportedCup(file,heightMm){
 if(!file?.size||file.size>window.decaidCupMeshes.maxBytes)throw Error('Choose a GLB file up to 12 MB.');
 const bytes=await file.arrayBuffer();
 inspectCupGlb(bytes);
 const manager=new THREE.LoadingManager();
 manager.setURLModifier(url=>{
  if(!url.startsWith('blob:'))throw Error('External model resources are unavailable.');
  return url;
 });
 const loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
 const {scene:model}=await loader.parseAsync(bytes,'');
 try{
  const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
  if(size.toArray().some(value=>!Number.isFinite(value)||value<=0))throw Error('The GLB has no usable 3D cup geometry.');
  const centre=bounds.getCenter(new THREE.Vector3());
  model.position.x-=centre.x;model.position.y-=bounds.min.y;model.position.z-=centre.z;
  const sourceHeightMm=size.y*1000,baseHeightMm=heightMm??(window.decaidCupSizes.valid(sourceHeightMm)?Math.round(sourceHeightMm*10)/10:60);
  const root=new THREE.Group();root.add(model);root.scale.setScalar(baseHeightMm/(100*size.y));
  root.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
  await prepareCupTextures(root,{maxSize:1024});
  const height=baseHeightMm/100;
  return {
   root,sourceHeightMm,baseHeightMm,
   profile:{id:'imported-mesh',height,innerBottom:height*.1,fillable:false},
   dispose(){disposeCupRoot(root);}
  };
 }catch(error){disposeCupRoot(model);throw error;}
}
