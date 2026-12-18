(() => {
 const holdDelay=480;
 let session=null,pointer=null,drag=null,settling=null,scrollFrame=0,ignoreFavouriteClickUntil=0,outsideClick=null;
 const buttonAt=target=>target instanceof Element?target.closest('.favourite-profile[data-profile-id]'):null;
 const controllerFor=button=>window.decaidConcepts.find(c=>c.screen===button.closest('[data-option]'));
 const orderChanged=(a,b)=>a.some((id,index)=>id!==b[index]);
 function clearHold(){if(pointer)clearTimeout(pointer.timer);}
 function setJiggle(button){
  const edgeTravel=1.35+Math.random()*.3;
  const angle=Math.max(.55,Math.min(1.45,Math.atan(edgeTravel*2/button.offsetWidth)*180/Math.PI));
  button.style.setProperty('--sort-rock-angle',angle.toFixed(3)+'deg');
  button.style.setProperty('--sort-rock-duration',(235+Math.random()*42).toFixed(1)+'ms');
  button.style.setProperty('--sort-rock-phase',(-Math.random()*500).toFixed(1)+'ms');
  button.style.setProperty('--sort-bob-distance',(.2+Math.random()*.2).toFixed(3)+'px');
  button.style.setProperty('--sort-bob-duration',(305+Math.random()*65).toFixed(1)+'ms');
  button.style.setProperty('--sort-bob-phase',(-Math.random()*500).toFixed(1)+'ms');
 }
 function appendInPlace(box,button){if(box.moveBefore)box.moveBefore(button,null);else box.append(button);}
 function layoutAnimation(button,dx,dy){
  button.getAnimations().filter(a=>a.id==='favourite-sort-layout').forEach(a=>a.cancel());
  if(reducedMotion.matches||(!dx&&!dy))return;
  const animation=button.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration:220,easing:'cubic-bezier(.2,.85,.25,1.06)'});animation.id='favourite-sort-layout';
 }
 function arrange(order){
  if(!session)return;
  const {box}=session;
  const buttons=Array.from(box.children),before=new Map(buttons.map(b=>[b,b.getBoundingClientRect()]));
  buttons.forEach(button=>button.getAnimations().filter(a=>a.id==='favourite-sort-layout').forEach(a=>a.cancel()));
  session.order=order;
  order.forEach(id=>appendInPlace(box,buttons.find(b=>b.dataset.profileId===id)));
  buttons.filter(b=>!b.dataset.profileId).forEach(b=>appendInPlace(box,b));
  buttons.forEach(button=>{if(button===drag?.button)return;const old=before.get(button),rect=button.getBoundingClientRect();layoutAnimation(button,old.x-rect.x,old.y-rect.y);});
 }
 function beginSort(button){
  const controller=controllerFor(button);if(!controller||(controller.getState().running||window.decaidService?.isActive()))return false;
  if(session)return session.controller===controller;
  const section=button.closest('.favourites-section'),box=button.parentElement,action=section.querySelector('.favourite-heading button');
  session={controller,section,box,order:favourites.slice(),original:favourites.slice(),action,actionNodes:[...action.childNodes],actionAttributes:['aria-label','aria-haspopup','title'].map(name=>[name,action.getAttribute(name)])};
  section.classList.add('sorting');document.documentElement.classList.add('favourites-sort-active');
  section.querySelector('.favourite-heading>span').textContent='Drag to reorder · Tap outside to save';
  if(action.querySelector('svg'))action.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="m5 12 4 4L19 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  else action.textContent='Done';
  action.setAttribute('aria-label','Finish sorting favourites');action.removeAttribute('aria-haspopup');action.title='Finish sorting';
  box.querySelectorAll('.recipe-fx').forEach(fx=>fx.remove());
  box.querySelectorAll('.favourite-profile').forEach(b=>{setJiggle(b);b.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Enter Escape');b.title='Drag to reorder. Arrow keys move; Enter saves.';});
  button.focus({preventScroll:true});
  notify('Sort mode · Drag recipes, then tap outside to save');
  return true;
 }
 function clearSettlement(){
  if(!settling)return;
  settling.animation?.cancel();settling.ghost.remove();settling.button.classList.remove('sort-placeholder');settling=null;
 }
 function beginDrag(button,event){
  if(!session||drag)return;
  clearSettlement();
  const rect=button.getBoundingClientRect(),ghost=button.cloneNode(true);
  ghost.classList.add('sort-ghost');ghost.removeAttribute('title');ghost.removeAttribute('aria-keyshortcuts');ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;ghost.querySelectorAll('.recipe-fx').forEach(fx=>fx.remove());
  ghost.style.cssText='left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px';
  document.body.append(ghost);button.classList.add('sort-placeholder');
  drag={button,ghost,id:button.dataset.profileId,pointerId:event.pointerId,before:session.order.slice(),originX:rect.left,originY:rect.top,offsetX:event.clientX-rect.left,offsetY:event.clientY-rect.top,width:rect.width,x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};
  try{session.box.setPointerCapture(event.pointerId);}catch{}
  updateDrag();scrollFrame=requestAnimationFrame(autoScroll);
 }
 function updateDrag(){
  if(!drag||!session)return;
  drag.left=drag.x-drag.offsetX;drag.top=drag.originY+Math.max(-16,Math.min(16,drag.y-drag.offsetY-drag.originY));
  drag.ghost.style.transform='translate('+(drag.left-drag.originX)+'px,'+(drag.top-drag.originY)+'px) scale(1.045)';
  const rect=session.box.getBoundingClientRect(),centre=drag.left+drag.width/2;
  const others=session.order.filter(id=>id!==drag.id);
  let target=0;
  for(const id of others){const button=session.box.querySelector('[data-profile-id="'+id+'"]');if(centre>rect.left+button.offsetLeft-session.box.scrollLeft+button.offsetWidth/2)target++;}
  const next=others.slice();next.splice(target,0,drag.id);
  if(orderChanged(next,session.order)){arrange(next);const profile=profiles.find(p=>p.id===drag.id);session.box.setAttribute('aria-label','Favourite order: '+next.map(id=>profiles.find(p=>p.id===id).short).join(', '));if(profile)drag.ghost.setAttribute('data-position',String(target+1));}
 }
 function autoScroll(){
  if(!drag||!session)return;
  const {box}=session,rect=box.getBoundingClientRect(),edge=36;
  if(drag.y>rect.top-60&&drag.y<rect.bottom+60){
   const speed=drag.x<rect.left+edge?-Math.min(8,(rect.left+edge-drag.x)/edge*8):drag.x>rect.right-edge?Math.min(8,(drag.x-rect.right+edge)/edge*8):0;
   const before=box.scrollLeft;box.scrollLeft+=speed;if(box.scrollLeft!==before)updateDrag();
  }
  scrollFrame=requestAnimationFrame(autoScroll);
 }
 function endDrag(cancelled=false){
  if(!drag)return;
  cancelAnimationFrame(scrollFrame);scrollFrame=0;
  const current=drag;
  if(cancelled)arrange(current.before);
  drag=null;
  try{if(session?.box.hasPointerCapture(current.pointerId))session.box.releasePointerCapture(current.pointerId);}catch{}
  const rect=current.button.getBoundingClientRect();
  const cleanup=()=>{current.ghost.remove();current.button.classList.remove('sort-placeholder');if(settling?.ghost===current.ghost)settling=null;};
  if(reducedMotion.matches){cleanup();return;}
  const animation=current.ghost.animate([{transform:current.ghost.style.transform},{transform:'translate('+(rect.left-current.originX)+'px,'+(rect.top-current.originY)+'px) scale(1)'}],{duration:220,easing:'cubic-bezier(.2,.85,.25,1.06)',fill:'forwards'});
  settling={...current,animation};animation.onfinish=cleanup;
 }
 function finishSort(){
  clearHold();pointer=null;if(!session)return;
  if(drag)endDrag(true);
  clearSettlement();
  const current=session;session=null;
  current.section.classList.remove('sorting');document.documentElement.classList.remove('favourites-sort-active');
  current.section.querySelector('.favourite-heading>span').textContent='Favourites';current.action.replaceChildren(...current.actionNodes);
  for(const [name,value] of current.actionAttributes){if(value===null)current.action.removeAttribute(name);else current.action.setAttribute(name,value);}
  const changed=orderChanged(current.order,current.original);favourites=current.order.slice();saveFavourites();
  notify(changed?'Favourite order saved':'Sorting finished');
 }
 document.addEventListener('pointerdown',event=>{
  if(session&&!session.box.contains(event.target)){
   const target=event.target;finishSort();outsideClick={target,until:performance.now()+800};event.preventDefault();event.stopImmediatePropagation();return;
  }
  if(!event.isPrimary||event.button!==0||pointer)return;
  const button=buttonAt(event.target);if(!button||button.disabled)return;
  const controller=controllerFor(button);if(!controller||(controller.getState().running||window.decaidService?.isActive()))return;
  ignoreFavouriteClickUntil=0;
  pointer={button,pointerId:event.pointerId,pointerType:event.pointerType,x:event.clientX,y:event.clientY,lastX:event.clientX,scroll:button.parentElement.scrollLeft,mode:'pending'};
  if(session){event.preventDefault();pointer.mode='sort';beginDrag(button,event);return;}
  pointer.timer=setTimeout(()=>{if(!pointer||pointer.mode!=='pending')return;if(beginSort(button)){pointer.mode='sort';ignoreFavouriteClickUntil=performance.now()+900;beginDrag(button,{pointerId:pointer.pointerId,clientX:pointer.x,clientY:pointer.y});}},holdDelay);
 },true);
 document.addEventListener('pointermove',event=>{
  if(!pointer||event.pointerId!==pointer.pointerId)return;
  if(drag){event.preventDefault();drag.x=event.clientX;drag.y=event.clientY;updateDrag();return;}
  const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
  if(pointer.mode==='pending'&&Math.hypot(dx,dy)>8){clearHold();pointer.mode=Math.abs(dx)>Math.abs(dy)&&pointer.pointerType!=='mouse'?'scroll':'cancelled';}
  if(pointer.mode==='scroll'){event.preventDefault();pointer.button.parentElement.scrollLeft=pointer.scroll-dx;}
  pointer.lastX=event.clientX;
 },{capture:true,passive:false});
 document.addEventListener('touchmove',event=>{if(drag||pointer?.mode==='scroll')event.preventDefault();},{capture:true,passive:false});
 function release(event,cancelled=false){
  if(!pointer||event.pointerId!==pointer.pointerId)return;
  clearHold();if(pointer.mode!=='pending')ignoreFavouriteClickUntil=performance.now()+600;
  if(drag)endDrag(cancelled);
  pointer=null;
 }
 document.addEventListener('pointerup',event=>release(event),true);
 document.addEventListener('pointercancel',event=>release(event,true),true);
 document.addEventListener('lostpointercapture',event=>{if(drag&&event.pointerId===drag.pointerId)release(event,true);},true);
 document.addEventListener('click',event=>{
  if(outsideClick){const pending=outsideClick;outsideClick=null;if(performance.now()<pending.until&&(pending.target===event.target||pending.target.contains?.(event.target)||event.target.contains?.(pending.target))){event.preventDefault();event.stopImmediatePropagation();return;}}
  const button=buttonAt(event.target);
  if(session){event.preventDefault();event.stopImmediatePropagation();if(!session.box.contains(event.target))finishSort();return;}
  if(button&&performance.now()<ignoreFavouriteClickUntil){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 document.addEventListener('contextmenu',event=>{if(buttonAt(event.target))event.preventDefault();},true);
 document.addEventListener('keydown',event=>{
  const button=buttonAt(event.target);
  if(!session){if(event.key==='F2'&&button&&!button.disabled){event.preventDefault();beginSort(button);}return;}
  if(event.key==='Escape'||event.key==='Enter'){event.preventDefault();event.stopImmediatePropagation();finishSort();return;}
  if(!button||!session.box.contains(button))return;
  if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
   event.preventDefault();event.stopImmediatePropagation();clearSettlement();
   const id=button.dataset.profileId,index=session.order.indexOf(id),next=event.key==='Home'?0:event.key==='End'?session.order.length-1:Math.max(0,Math.min(session.order.length-1,index+(event.key==='ArrowLeft'?-1:1)));
   const order=session.order.filter(item=>item!==id);order.splice(next,0,id);arrange(order);button.focus({preventScroll:true});button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});notify(profiles.find(p=>p.id===id).short+' · Position '+(next+1)+' of '+order.length);
  }else if(event.key===' '){event.preventDefault();}
 },true);
 document.addEventListener('focusin',event=>{if(session&&!session.section.contains(event.target)&&!drag)finishSort();});
 document.addEventListener('scroll',()=>{if(pointer?.mode==='pending'){clearHold();pointer.mode='cancelled';}},{capture:true,passive:true});
 window.addEventListener('blur',()=>{clearHold();if(session)finishSort();else pointer=null;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearHold();if(session)finishSort();else pointer=null;}});
 window.addEventListener('pagehide',()=>{if(session)finishSort();});
 window.decaidConcepts.forEach(controller=>{
  const box=controller.screen.querySelector('.favourite-profiles');box.title='Press and hold a recipe to sort. Keyboard: F2.';
  controller.screen.addEventListener('telemetry',event=>{if(event.detail.running&&session?.controller===controller)finishSort();});
 });
})();
