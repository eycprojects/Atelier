(() => {
 const picker=window.decaidCupPicker;if(!picker)return;
 const gallery=document.querySelector('.cup-picker'),edit=document.createElement('button');
 edit.className='cup-edit-button';edit.textContent='Edit cups';gallery.querySelector('.sheet-close').before(edit);
 const dialog=makeDialog('Edit cups','Rename or resize your cups. Hold a handle, then drag to rearrange.');dialog.classList.add('cup-editor');
 dialog.querySelector('h3').id='cup-editor-title';dialog.setAttribute('aria-labelledby','cup-editor-title');
 dialog.querySelector('.sheet-body').innerHTML='<div class="cup-editor-list" aria-label="Cup order"></div><p class="cup-editor-status" role="status"></p><div class="cup-editor-footer"><button class="cup-editor-cancel">Cancel</button><button class="cup-editor-save">Save changes <span>↗</span></button></div>';
 const list=dialog.querySelector('.cup-editor-list'),status=dialog.querySelector('.cup-editor-status');
 let draft=[],pointer=null,drag=null,scrollFrame=0,sortMode=false;
 const rows=()=>[...list.children];
 function announce(message){status.textContent=message;}
 function jiggle(){if(sortMode)return;sortMode=true;dialog.classList.add('sorting');rows().forEach(row=>{row.style.setProperty('--sort-rock-angle',(.2+Math.random()*.08)+'deg');row.style.setProperty('--sort-rock-duration',(235+Math.random()*42)+'ms');row.style.setProperty('--sort-rock-phase',(-Math.random()*500)+'ms');row.style.setProperty('--sort-bob-distance',(.2+Math.random()*.2)+'px');row.style.setProperty('--sort-bob-phase',(-Math.random()*500)+'ms');});}
 function updateButtons(){rows().forEach((row,i)=>{const cup=draft[i];row.querySelector('[data-cup-move="-1"]').disabled=i===0;row.querySelector('[data-cup-move="1"]').disabled=i===draft.length-1;row.querySelector('.cup-drag-handle').setAttribute('aria-label','Move '+cup.name+', position '+(i+1)+' of '+draft.length);});}
 function arrange(next){
  const before=new Map(rows().map(row=>[row,row.getBoundingClientRect()]));
  draft=next;
  const byId=new Map(rows().map(row=>[row.dataset.cupId,row]));
  draft.forEach(cup=>{const row=byId.get(cup.id);if(list.moveBefore)list.moveBefore(row,null);else list.append(row);});
  rows().forEach(row=>{row.getAnimations().filter(a=>a.id==='cup-order').forEach(a=>a.cancel());if(row===drag?.row||reducedMotion.matches)return;const old=before.get(row),rect=row.getBoundingClientRect();if(Math.abs(old.y-rect.y)<1)return;const a=row.animate([{transform:'translateY('+(old.y-rect.y)+'px)'},{transform:'translateY(0)'}],{duration:210,easing:'cubic-bezier(.2,.8,.2,1)'});a.id='cup-order';});
  updateButtons();
 }
 function move(id,delta){const from=draft.findIndex(c=>c.id===id),to=Math.max(0,Math.min(draft.length-1,from+delta));if(from===to)return;jiggle();const next=draft.slice(),[cup]=next.splice(from,1);next.splice(to,0,cup);arrange(next);announce(cup.name+' moved to position '+(to+1));}
 function paint(){
  list.replaceChildren();
  draft.forEach(cup=>{
   const row=document.createElement('div');row.className='cup-editor-row';row.dataset.cupId=cup.id;
   row.innerHTML='<button class="cup-drag-handle" title="Hold and drag. Arrow keys move."><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="8" cy="6" r="1.5"/><circle cx="16" cy="6" r="1.5"/><circle cx="8" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/><circle cx="8" cy="18" r="1.5"/><circle cx="16" cy="18" r="1.5"/></svg></button><div class="cup-editor-image"></div><div class="cup-editor-fields"><label>Title<input data-cup-field="maker" maxlength="60" required autocomplete="off"></label><label>Name<input data-cup-field="name" maxlength="60" required autocomplete="off"></label></div><div class="cup-editor-moves"><button data-cup-move="-1" aria-label="Move up">↑</button><button data-cup-move="1" aria-label="Move down">↓</button></div>';
   const image=document.querySelector('#cup-assets img[data-cup-id="'+cup.id+'"]')?.cloneNode();if(image){image.removeAttribute('data-cup-id');image.alt='';image.draggable=false;row.querySelector('.cup-editor-image').append(image);}
   row.querySelectorAll('input').forEach(input=>{input.value=cup[input.dataset.cupField];input.oninput=()=>{cup[input.dataset.cupField]=input.value;announce('');};});
   const resize=document.createElement('button');resize.type='button';resize.className='cup-mesh-resize';resize.textContent='Size';
   resize.setAttribute('aria-label','Resize '+cup.name);resize.onclick=()=>window.decaidCupMeshEditor.resize(cup.id,resize);
   row.querySelector('.cup-editor-moves').prepend(resize);
   row.querySelectorAll('[data-cup-move]').forEach(button=>button.onclick=()=>move(cup.id,Number(button.dataset.cupMove)));
   row.querySelector('.cup-drag-handle').onkeydown=event=>{if(['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();move(cup.id,event.key==='ArrowUp'?-1:1);}};
   list.append(row);
  });updateButtons();
 }
 function clearPointer(){if(pointer)clearTimeout(pointer.timer);pointer=null;}
 function updateDrag(){
  if(!drag)return;const bounds=list.getBoundingClientRect();drag.ghost.style.top=(drag.y-drag.offsetY)+'px';
  const centre=drag.y-drag.offsetY+drag.height/2,others=draft.filter(c=>c.id!==drag.id);let at=0;
  for(const cup of others){const row=rows().find(r=>r.dataset.cupId===cup.id);const middle=bounds.top+row.offsetTop-list.scrollTop+row.offsetHeight/2;if(centre>middle)at++;}
  const next=others.slice(),cup=draft.find(c=>c.id===drag.id);next.splice(at,0,cup);if(next.some((c,i)=>c.id!==draft[i].id))arrange(next);
 }
 function autoScroll(){if(!drag)return;const rect=list.getBoundingClientRect(),edge=46;let speed=0;if(drag.y<rect.top+edge)speed=-Math.min(10,(rect.top+edge-drag.y)/edge*10);else if(drag.y>rect.bottom-edge)speed=Math.min(10,(drag.y-rect.bottom+edge)/edge*10);if(speed){list.scrollTop+=speed;updateDrag();}scrollFrame=requestAnimationFrame(autoScroll);}
 function beginDrag(){
  if(!pointer||drag)return;jiggle();const row=pointer.row,rect=row.getBoundingClientRect(),ghost=row.cloneNode(true);ghost.classList.add('cup-editor-ghost');ghost.setAttribute('aria-hidden','true');ghost.inert=true;ghost.style.cssText='left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px';dialog.append(ghost);row.classList.add('cup-order-placeholder');
  drag={row,ghost,id:row.dataset.cupId,pointerId:pointer.id,y:pointer.y,offsetY:pointer.y-rect.top,height:rect.height,original:draft.slice()};list.setPointerCapture(pointer.id);announce('Drag to rearrange. Save changes when you are done.');scrollFrame=requestAnimationFrame(autoScroll);
 }
 function finishDrag(cancel=false){
  clearPointer();cancelAnimationFrame(scrollFrame);if(!drag)return;const finished=drag;drag=null;if(list.hasPointerCapture(finished.pointerId))list.releasePointerCapture(finished.pointerId);if(cancel)arrange(finished.original);finished.row.classList.remove('cup-order-placeholder');finished.ghost.remove();
  if(!cancel){announce(draft.find(c=>c.id===finished.id).name+' moved to position '+(draft.findIndex(c=>c.id===finished.id)+1));if(!reducedMotion.matches)finished.row.animate([{background:'#51432e'},{background:'#171714'}],{duration:380});}
 }
 list.addEventListener('pointerdown',event=>{const handle=event.target.closest('.cup-drag-handle');if(!handle||event.button!==0)return;event.preventDefault();clearPointer();pointer={id:event.pointerId,row:handle.closest('.cup-editor-row'),x:event.clientX,y:event.clientY,startY:event.clientY};pointer.timer=setTimeout(beginDrag,380);list.setPointerCapture(event.pointerId);});
 list.addEventListener('pointermove',event=>{if(!pointer||event.pointerId!==pointer.id)return;pointer.y=event.clientY;if(!drag&&Math.abs(event.clientY-pointer.startY)>6)beginDrag();if(drag){event.preventDefault();drag.y=event.clientY;updateDrag();}});
 list.addEventListener('pointerup',()=>finishDrag());list.addEventListener('pointercancel',()=>finishDrag(true));list.addEventListener('lostpointercapture',()=>{if(pointer||drag)finishDrag(true);});
 function open(){if(window.decaidService?.isActive()||window.decaidConcepts.some(c=>c.getState().running))return;draft=picker.getCups();sortMode=false;dialog.classList.remove('sorting');announce('Changes are saved on this tablet.');paint();dialog.showModal();list.scrollTop=0;dialog.querySelector('.sheet-close').focus({preventScroll:true});}
 edit.onclick=open;
 dialog.querySelector('.cup-editor-cancel').onclick=()=>dialog.close();
 dialog.querySelector('.cup-editor-save').onclick=()=>{finishDrag();const invalid=rows().flatMap(row=>[...row.querySelectorAll('input')]).find(input=>!input.value.trim());if(invalid){announce('Give every cup a title and name.');invalid.focus();return;}try{picker.saveLibrary(draft);dialog.close();}catch(e){announce('Could not save your cups. '+e.message);}};
 dialog.addEventListener('close',()=>{finishDrag(true);edit.focus({preventScroll:true});});
 window.addEventListener('pagehide',()=>finishDrag(true));
})();
