// A cup occupies a few hundred screen pixels. Decode its large source maps into
// bounded GPU textures before mounting it, preserving the complete mesh relief.
export async function prepareCupTextures(root,{maxSize=1536,resize=globalThis.createImageBitmap?.bind(globalThis)}={}){
 if(!resize)return;
 const images=new Map();root.traverse(object=>{for(const material of object.material?(Array.isArray(object.material)?object.material:[object.material]):[])for(const value of Object.values(material))if(value?.isTexture&&value.image){const image=value.image,width=image.width||image.naturalWidth,height=image.height||image.naturalHeight;if(Math.max(width,height)>maxSize){if(!images.has(image))images.set(image,[]);images.get(image).push(value);}}});
 for(const [image,textures]of images){const factor=maxSize/Math.max(image.width||image.naturalWidth,image.height||image.naturalHeight);let replacement;try{replacement=await resize(image,{resizeWidth:Math.max(1,Math.round((image.width||image.naturalWidth)*factor)),resizeHeight:Math.max(1,Math.round((image.height||image.naturalHeight)*factor)),resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'});}catch{continue;}
  for(const texture of new Set(textures)){texture.image=replacement;texture.needsUpdate=true;}image.close?.();
 }
}
