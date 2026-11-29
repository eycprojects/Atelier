(() => {
 'use strict';
 const meshes=window.decaidCupMeshes,sizes=window.decaidCupSizes;
 const dialog=makeDialog('Upload 3D cup','Preview the model and set its real height before adding it.');
 dialog.classList.add('cup-mesh-editor');
 dialog.querySelector('h3').id='cup-mesh-editor-title';
 dialog.setAttribute('aria-labelledby','cup-mesh-editor-title');
 const body=dialog.querySelector('.sheet-body');
 body.innerHTML=`
  <div class="cup-mesh-files" data-mesh-files>
   <div class="cup-mesh-upload">
    <label class="cup-mesh-file"><span>3D model</span><input type="file" accept=".glb,model/gltf-binary" aria-describedby="cup-mesh-upload-limits" data-mesh-model></label>
    <p class="cup-mesh-note" id="cup-mesh-upload-limits">GLB up to <strong>12 MB</strong>. Aim for <strong>50,000 triangles</strong> with 1K textures for smooth tablet previews. Most single-part exports can use up to 100,000 triangles. Models with multiple parts can use up to 200,000 in total.</p>
   </div>
   <details><summary>Prepare a GLB</summary>
    <h4>Tripo AI (recommended)</h4>
    <p>For a new cup, use <strong>Clean Topology → Triangle</strong> and set the polycount to 50,000 or less. For an existing HD model, use <strong>Retopo → Triangle</strong> and reapply the textures.</p>
    <p>Check the rim and handle, then export as <strong>GLB</strong> with <strong>1K (1024 px)</strong> textures. Texture resolution changes the images on the cup. Use the polycount setting to reduce the mesh itself.</p>
    <a href="https://www.tripo3d.ai/product-doc/model-generation/image-to-3d" target="_blank" rel="noreferrer">Tripo Image to 3D guide ↗</a>
    <h4>RealityScan Mobile</h4>
    <p>Scan an empty cup from several angles. On Android, save the GLB directly. On iPhone, open the exported OBJ and textures in Blender and export the selected cup as glTF Binary (.glb).</p>
    <a href="https://dev.epicgames.com/documentation/en-us/realityscan-mobile/realityscan-step-by-step-guide" target="_blank" rel="noreferrer">RealityScan guide ↗</a>
    <p>Use one upright cup with no saucer or background. Keep PNG or JPEG textures embedded and leave Draco compression off.</p>
   </details>
  </div>
  <div class="cup-mesh-layout" data-mesh-layout hidden>
   <div class="cup-mesh-visual">
    <div class="cup-workshop-stage" data-mesh-stage></div>
    <div class="cup-workshop-actions">
     <button type="button" data-mesh-orbit>Rotate</button>
     <button type="button" data-mesh-fit>View on machine</button>
    </div>
   </div>
   <div class="cup-mesh-fields">
    <label data-mesh-naming>Name<input type="text" maxlength="60" autocomplete="off" data-mesh-name></label>
    <label data-mesh-naming>Brand<input type="text" maxlength="60" autocomplete="off" data-mesh-maker></label>
    <label>Height from base to rim (mm)<input type="number" inputmode="none" step="0.1" required data-mesh-height></label>
    <p data-mesh-height-note class="cup-mesh-note"></p>
    <p data-mesh-clearance class="cup-mesh-note" hidden>The rim reaches the portafilter at this height.</p>
    <div class="cup-mesh-photo" data-mesh-photo-tools>
     <label class="cup-mesh-file"><span>Gallery image (optional)</span><input type="file" accept="image/png,image/webp,image/jpeg" data-mesh-photo></label>
     <label data-mesh-cutout-label hidden><input type="checkbox" data-mesh-cutout> Remove plain background</label>
     <div class="cup-mesh-photo-preview" data-mesh-photo-preview hidden><img alt="Gallery image preview"><button type="button" data-mesh-clear-photo>Use 3D preview</button></div>
    </div>
    <button type="button" data-mesh-reset hidden>Reset to original size</button>
   </div>
  </div>
  <p class="cup-workshop-result" role="status" data-mesh-status></p>
  <div class="cup-workshop-actions cup-mesh-footer">
   <button type="button" data-mesh-cancel>Cancel</button>
   <button type="button" class="cup-workshop-primary" data-mesh-save disabled>Add &amp; use cup</button>
  </div>`;
 const find=name=>body.querySelector('[data-mesh-'+name+']');
 const stage=find('stage'),layout=find('layout'),height=find('height'),status=find('status'),modelInput=find('model'),photoInput=find('photo');
 const name=find('name'),maker=find('maker'),cutout=find('cutout'),photoPreview=find('photo-preview'),save=find('save');
 height.min=String(sizes.min);height.max=String(sizes.max);
 let studio=null,file=null,id=null,baseHeight=0,run=0,photoRun=0,photoCanvas=null,preview=null,active=false,saving=false,reset=false,opener=null;
 const locked=()=>window.decaidCupPicker?.isLocked();
 function announce(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
 function refresh(){
  const value=height.valueAsNumber,state=studio?.getState(),isReady=!!state?.profile;
  save.disabled=saving||locked()||!isReady||!sizes.valid(value)||(!id&&(!file||!name.value.trim()||!maker.value.trim()));
  const machine=window.decaidMachine;
  const outlet=machine?.equipment?.getPourOutlets()[0];
  find('clearance').hidden=state?.mode!=='shot'||!outlet||!sizes.valid(value)||value/100<outlet.y-.93;
  find('fit').disabled=!machine?.model;
  find('fit').textContent=state?.mode==='shot'?'View cup':'View on machine';
  find('fit').setAttribute('aria-pressed',String(state?.mode==='shot'));
  find('orbit').textContent=state?.auto?'Pause rotation':'Rotate';
  find('orbit').setAttribute('aria-pressed',String(!!state?.auto));
 }
 function showModel(model){
  layout.hidden=false;
  try{
   if(!window.decaidCreateCupStudio)throw Error('3D preview is still loading.');
   studio=window.decaidCreateCupStudio(stage);
   studio.setModel(model);
  }catch(error){
   if(studio){studio.dispose();studio=null;}else model.dispose();
   layout.hidden=true;
   throw error;
  }
  refresh();
 }
 function disposeStudio(){studio?.dispose();studio=null;}
 function setHeight(){
  const value=height.valueAsNumber;
  if(sizes.valid(value))studio?.setHeightMm(value);
  refresh();
 }
 function start(editId,trigger){
  if(locked()||active||saving)return false;
  run++;photoRun++;disposeStudio();active=true;id=editId;opener=trigger;file=null;reset=false;baseHeight=0;
  height.value='';name.value='';maker.value='My collection';modelInput.value='';clearPhoto();
  find('files').hidden=!!id;find('photo-tools').hidden=!!id;find('reset').hidden=!id;
  body.querySelectorAll('[data-mesh-naming]').forEach(field=>field.hidden=!!id);
  layout.hidden=true;save.disabled=true;
  const cup=window.decaidCupPicker?.getCups().find(cup=>cup.id===id);
  dialog.querySelector('h3').textContent=id?'Resize '+(cup?.name||'cup'):'Upload 3D cup';
  dialog.querySelector('.sheet-header p').textContent=id?'Adjust the height in millimetres and check how the cup sits on the tray.':'Preview the model and set its real height before adding it.';
  save.textContent=id?'Save size':'Add & use cup';announce('');
  dialog.showModal();dialog.scrollTop=0;
  return true;
 }
 async function resizeCup(editId,trigger){
  if(!start(editId,trigger))return;
  const generation=run;
  announce('Preparing the cup preview…');
  try{
   const rig=window.decaidMachine?.cupRig;
   if(!rig)throw Error('The machine preview is still loading. Try again in a moment.');
   const model=await rig.previewModel(editId);
   if(run!==generation){model.dispose();return;}
   baseHeight=rig.baseHeight(editId);height.value=String(Math.round((sizes.get(editId)??baseHeight)*10)/10);
   find('height-note').textContent='Original height '+(Math.round(baseHeight*10)/10)+' mm. Width and depth scale with height.';
   showModel(model);setHeight();
   announce('');
  }catch(error){if(generation===run)announce(error.message,true);}
 }
 modelInput.onchange=async()=>{
  const next=modelInput.files[0];if(!next)return;
  const generation=++run;
  file=null;clearPhoto();disposeStudio();layout.hidden=true;refresh();announce('Preparing the 3D model…');
  try{
   if(!/\.glb$/i.test(next.name))throw Error('Choose a .glb file.');
   if(!await meshes.ready)throw Error('3D cup storage is unavailable on this device.');
   const model=await window.decaidLoadImportedCup(next);
   if(generation!==run){model.dispose();return;}
   file=next;baseHeight=model.baseHeightMm;
   const plausible=sizes.valid(model.sourceHeightMm);
   height.value=plausible?String(baseHeight):'';
   find('height-note').textContent=plausible
    ?'Prefilled from the model. Measure your cup to confirm before saving.'
    :'This model has an unusual scale. Enter the cup’s measured height before saving.';
   name.value=next.name.replace(/\.glb$/i,'').replace(/[-_]+/g,' ').trim().slice(0,60);
   showModel(model);announce('');
  }catch(error){if(generation===run){file=null;announce(error.message,true);refresh();}}
 };
 find('fit').onclick=()=>{const mode=studio?.getState().mode;studio?.setMode(mode==='shot'?'inspect':'shot');refresh();};
 find('orbit').onclick=()=>{studio?.setAuto(!studio.getState().auto);refresh();};
 find('reset').onclick=()=>{height.value=String(Math.round(baseHeight*10)/10);reset=true;setHeight();announce('Original size previewed. Save size to apply.');};
 height.oninput=()=>{reset=false;setHeight();};
 name.oninput=maker.oninput=refresh;
 find('cancel').onclick=()=>{if(!saving)dialog.close();};
 dialog.addEventListener('cancel',event=>{if(saving)event.preventDefault();});

 function clearPhoto(){
  photoRun++;photoCanvas=null;preview=null;photoInput.value='';cutout.checked=false;
  find('cutout-label').hidden=true;photoPreview.hidden=true;
  photoPreview.querySelector('img').removeAttribute('src');
 }
 function makePhotoPreview(){
  const work=document.createElement('canvas');work.width=photoCanvas.width;work.height=photoCanvas.height;
  const ctx=work.getContext('2d',{willReadFrequently:true});ctx.drawImage(photoCanvas,0,0);
  const pixels=ctx.getImageData(0,0,work.width,work.height),data=pixels.data,w=work.width,h=work.height;
  if(cutout.checked){
   // Remove the colour at the top-left edge where it connects to the outer
   // background, preserving matching colours isolated inside the cup.
   const colour=data.slice(0,3),queue=new Int32Array(w*h),seen=new Uint8Array(w*h);
   let read=0,write=0;
   const visit=index=>{
    if(seen[index])return;seen[index]=1;
    const at=index*4;
    if(data[at+3]&&Math.hypot(data[at]-colour[0],data[at+1]-colour[1],data[at+2]-colour[2])>64)return;
    data[at+3]=0;queue[write++]=index;
   };
   for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}
   for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
   while(read<write){
    const i=queue[read++],x=i%w;
    if(x>0)visit(i-1);if(x<w-1)visit(i+1);
    if(i>=w)visit(i-w);if(i+w<w*h)visit(i+w);
   }
   ctx.putImageData(pixels,0,0);
  }
  let left=w,right=-1,top=h,bottom=-1,transparent=false;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(data[(y*w+x)*4+3]>10){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
   else transparent=true;
  }
  if(right-left<5||bottom-top<5)throw Error('This background removal erased the cup. Try a transparent PNG instead.');
  if(!transparent)throw Error('Choose a transparent image or enable Remove plain background.');
  const width=right-left+1,length=bottom-top+1,scale=296/Math.max(width,length),x=(320-width*scale)/2;
  const result=document.createElement('canvas');result.width=result.height=320;
  result.getContext('2d').drawImage(work,left,top,width,length,x,(320-length*scale)/2,width*scale,length*scale);
  return {thumbnail:result.toDataURL('image/webp',.84),bounds:[x/320,(x+width*scale)/320]};
 }
 function updatePhoto(){
  try{
   preview=makePhotoPreview();photoPreview.querySelector('img').src=preview.thumbnail;
   photoPreview.hidden=false;announce('');
  }catch(error){preview=null;photoPreview.hidden=true;announce(error.message+' The 3D preview will be used until you choose another image.',true);}
 }
 photoInput.onchange=async()=>{
  const image=photoInput.files[0];if(!image)return;
  const generation=++photoRun;photoCanvas=null;preview=null;photoPreview.hidden=true;find('cutout-label').hidden=true;
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>8*1024*1024)throw Error('Choose a PNG, WebP or JPEG file up to 8 MB.');
   const url=URL.createObjectURL(image),photo=new Image();
   try{
    photo.src=url;await photo.decode();if(photoRun!==generation)return;
    const ratio=Math.min(1,440/Math.max(photo.naturalWidth,photo.naturalHeight));
    photoCanvas=document.createElement('canvas');photoCanvas.width=Math.max(1,Math.round(photo.naturalWidth*ratio));photoCanvas.height=Math.max(1,Math.round(photo.naturalHeight*ratio));
    photoCanvas.getContext('2d').drawImage(photo,0,0,photoCanvas.width,photoCanvas.height);
   }finally{URL.revokeObjectURL(url);}
   cutout.checked=image.type==='image/jpeg';find('cutout-label').hidden=false;updatePhoto();
  }catch(error){if(photoRun===generation)announce(error.message,true);}
 };
 cutout.onchange=updatePhoto;
 find('clear-photo').onclick=()=>{clearPhoto();announce('The gallery will use the 3D preview.');};
 save.onclick=async()=>{
  if(save.disabled||locked())return;
  saving=true;refresh();
  try{
   if(id){sizes.set(id,reset?null:height.valueAsNumber);notify('Cup size saved');}
   else{
    const artwork=preview||{thumbnail:studio.snapshot({compact:true}),bounds:studio.getPreviewBounds()};
    const savedId=await meshes.add({name:name.value,maker:maker.value,heightMm:height.valueAsNumber,file,...artwork});
    const selected=window.decaidCupPicker.select(savedId);
    notify(selected?'3D cup added and selected':'3D cup added to your collection');
   }
   dialog.close();
  }catch(error){announce(error.message||'Could not save the cup.',true);}
  finally{saving=false;refresh();}
 };
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  run++;clearPhoto();disposeStudio();active=false;file=null;
  if(opener?.isConnected)opener.focus({preventScroll:true});
 });
 function syncLock(){
  if(dialog.open&&locked()&&!saving)dialog.close();
 }
 window.addEventListener('decaidgatewaychange',syncLock);
 window.addEventListener('decaidmaintenancechange',syncLock);
 window.addEventListener('decaidmachineinteractionready',refresh);
 document.addEventListener('visibilitychange',()=>{if(dialog.open&&studio){studio.setActive(!document.hidden);refresh();}});
 window.addEventListener('pagehide',()=>{run++;photoRun++;disposeStudio();},{once:true});
 window.decaidCupMeshEditor={open:trigger=>start(null,trigger),resize:resizeCup,getState:()=>studio?.getState()||null};
})();
