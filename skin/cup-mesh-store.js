(() => {
 'use strict';
 const prefix='mesh-cup-', maxBytes=12*1024*1024, maxCups=12;
 const records=new Map();
 let database;
 function open(){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open('atelier-cup-models',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('cups',{keyPath:'id'});
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(new Error('Cup storage is busy. Reopen Atelier and try again.'));
  });
 }
 async function operate(mode,action){
  const db=await database;
  return new Promise((resolve,reject)=>{
   const transaction=db.transaction('cups',mode);
   const request=action(transaction.objectStore('cups'));
   transaction.oncomplete=()=>resolve(request.result);
   transaction.onabort=()=>reject(transaction.error||new Error('Cup storage was interrupted.'));
  });
 }
 function changed(){
  const host=document.querySelector('#cup-assets');
  if(host){
   host.querySelectorAll('[data-mesh-cup]').forEach(image=>image.remove());
   for(const record of records.values()){
    const image=document.createElement('img');
    image.dataset.cupId=record.id;image.dataset.meshCup='';image.alt='';image.src=record.thumbnail;
    host.append(image);
   }
  }
  window.dispatchEvent(new Event('customcupchange'));
 }
 database=open();
 const ready=operate('readonly',store=>store.getAll()).then(saved=>{
  for(const record of saved)records.set(record.id,record);
  if(records.size||window.decaidAppearance?.cup.startsWith(prefix))changed();
  return true;
 }).catch(()=>false);
 let writing=false;
 async function write(action){
  if(writing)throw Error('A cup is already being saved.');
  if(!await ready)throw Error('3D cup storage is unavailable on this device.');
  if(window.decaidCupPicker?.isLocked())throw Error('Finish the current machine operation before editing cups.');
  if(writing)throw Error('A cup is already being saved.');
  writing=true;
  try{return await action();}finally{writing=false;}
 }
 window.decaidCupMeshes={
  prefix,maxBytes,ready,get:id=>records.get(id),
  catalogue:()=>Array.from(records.values(),record=>({
   id:record.id,name:record.name,maker:record.maker,detail:'Imported 3D cup',source:'',
   custom:true,mesh:true,previewBounds:record.bounds
  })),
  add({name,maker,heightMm,file,thumbnail,bounds}){
   return write(async()=>{
    if(records.size>=maxCups)throw Error('You can save up to '+maxCups+' imported 3D cups.');
    if(!(file instanceof Blob)||file.size>maxBytes||!file.size||!name.trim()||!maker.trim()||
     !window.decaidCupSizes.valid(heightMm)||!/^data:image\/(webp|png);base64,/.test(thumbnail))throw Error('Check the model, name, height and preview.');
    const id=prefix+crypto.getRandomValues(new Uint32Array(4)).join('-');
    const record={id,name:name.trim().slice(0,60),maker:maker.trim().slice(0,60),heightMm,file,thumbnail,bounds};
    await operate('readwrite',store=>store.add(record));
    records.set(id,record);changed();return id;
   });
  },
  remove(id){return write(async()=>{
   if(!records.has(id))return false;
   await operate('readwrite',store=>store.delete(id));
   records.delete(id);changed();return true;
  });}
 };
})();
