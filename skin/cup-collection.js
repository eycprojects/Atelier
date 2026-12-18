(() => {
 'use strict';
 const extensions=window.decaidSettingsExtensions||(window.decaidSettingsExtensions={});
 extensions.cups=(panel,h)=>{
  const picker=window.decaidCupPicker;
  if(!picker?.select||!picker?.saveLibrary){h.note(panel,'The cup collection is still loading. Reopen Settings when your cups appear.');return;}
  const old=panel.querySelector('.cup-setting'),oldHidden=old?.hidden;if(old){old.hidden=true;old.dataset.galleryReplaced='true';}
  const host=h.node('div','cup-collection'),intro=h.node('p','settings-explanation','Tap a cup to make it your default. Edit names and sizes, sort your collection, or choose which cups appear in the switcher.'),toolbar=h.node('div','cup-collection-toolbar'),count=h.node('span','cup-collection-count'),actions=h.node('div','cup-collection-actions'),grid=h.node('div','cup-collection-grid'),result=h.node('p','cup-collection-status'),lockNote=h.node('p','cup-collection-lock');
  grid.setAttribute('role','group');grid.setAttribute('aria-label','Cup collection');result.setAttribute('role','status');lockNote.setAttribute('role','status');
  const edit=h.button('Edit names',()=>begin('edit'),'cup-collection-action'),sort=h.button('Sort cups',()=>begin('sort'),'cup-collection-action'),save=h.button('Save changes',commit,'cup-collection-action is-primary'),cancel=h.button('Cancel',cancelChanges,'cup-collection-action');const visibilityButton=h.button('Hide/show cups',()=>begin('visibility'),'cup-collection-action');actions.append(edit,sort,visibilityButton,cancel,save);toolbar.append(count,actions);host.append(intro,toolbar,lockNote,grid,result);panel.append(host);
  const motionPanel=h.node('details','cup-motion-settings'),motionTitle=h.node('summary','','Cup switcher · motion & visible cups'),visibleChoices=h.node('div','cup-motion-choices'),styleChoices=h.node('div','cup-motion-choices'),speedLabel=h.node('label','cup-motion-speed'),speed=h.node('input'),speedValue=h.node('span');
  motionPanel.append(motionTitle,h.node('p','settings-explanation','Choose how many cups you see and how the gallery settles after a swipe. Swipes always stay directly under your finger.'));
  visibleChoices.setAttribute('role','group');visibleChoices.setAttribute('aria-label','Visible cups');
  for(const amount of [3,5]){const button=h.button('',()=>picker.setMotionPreferences({visible:amount}),'cup-motion-choice');button.dataset.cupVisible=amount;button.setAttribute('aria-label',amount+' cups visible');const sample=h.node('span','cup-motion-count');sample.setAttribute('aria-hidden','true');for(let i=0;i<amount;i++)sample.append(h.node('i'));button.append(sample,h.node('strong','',amount+' cups'));visibleChoices.append(button);}
  styleChoices.setAttribute('role','group');styleChoices.setAttribute('aria-label','Cup motion style');
  for(const [id,title,description] of [['silk','Silk','Soft, responsive settling'],['glide','Glide','Even motion, clear neighbours'],['studio','Studio depth','A stronger sense of focus'],['instant','Instant','Settle without an animation']]){const button=h.button('',()=>picker.setMotionPreferences({style:id}),'cup-motion-choice');button.dataset.cupMotionChoice=id;const sample=h.node('span','cup-motion-sample');sample.setAttribute('aria-hidden','true');sample.append(h.node('i'),h.node('i'),h.node('i'));button.append(sample,h.node('strong','',title),h.node('small','',description));styleChoices.append(button);}
  speed.type='range';speed.min='50';speed.max='200';speed.step='5';speed.setAttribute('aria-label','Cup switcher motion speed');speed.oninput=()=>picker.setMotionPreferences({speed:Number(speed.value)});speedLabel.append(h.node('span','','Motion speed'),speed,speedValue);motionPanel.append(visibleChoices,styleChoices,speedLabel);intro.after(motionPanel);
  const confirmationTitle=h.node('h4','','Cup selected confirmation'),confirmationChoices=h.node('div','cup-motion-choices'),confirmationSize=h.node('input'),confirmationValue=h.node('span'),confirmationLabel=h.node('label','cup-motion-speed');
  confirmationChoices.setAttribute('role','group');confirmationChoices.setAttribute('aria-label','Cup confirmation animation');
  for(const [id,title,description] of [['bloom','Soft bloom','A large tick with a gentle bounce'],['draw','Draw the tick','The check strokes into place'],['glimmer','Gold glimmer','A quick light sweep across the tick'],['still','Still tick','A clear, quiet confirmation'],['off','No tick','Keep only the cup movement']]){
   const button=h.button('',()=>{picker.setMotionPreferences({selectionStyle:id});button.classList.remove('is-previewing');void button.offsetWidth;button.classList.add('is-previewing');},'cup-motion-choice cup-confirmation-choice');button.dataset.cupConfirmation=id;
   const sample=h.node('span','cup-confirmation-sample');sample.setAttribute('aria-hidden','true');sample.innerHTML='<svg viewBox="0 0 16 16" fill="none"><path d="m4 8 2.5 2.5L12 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';button.append(sample,h.node('strong','',title),h.node('small','',description));confirmationChoices.append(button);
  }
  confirmationSize.type='range';confirmationSize.min='60';confirmationSize.max='160';confirmationSize.step='1';confirmationSize.setAttribute('aria-label','Cup confirmation size');confirmationSize.oninput=()=>picker.setMotionPreferences({selectionSize:Number(confirmationSize.value)});confirmationLabel.append(h.node('span','','Tick size'),confirmationSize,confirmationValue);motionPanel.append(confirmationTitle,h.node('p','settings-explanation','Centred over the cup you tap. Large (102px) is the default; the cup starts moving as soon as the confirmation finishes.'),confirmationChoices,confirmationLabel);
  const tapChoices=h.node('div','cup-motion-choices');motionPanel.append(h.node('h4','','Tapping side cups'),tapChoices);
  for(const[id,title,note]of [['direct','Select immediately','Any visible cup can be selected with one tap.'],['center','Centre first','Tap a side cup to centre it, then tap again to use it.']]){const button=h.button('',()=>picker.setMotionPreferences({tapMode:id}),'cup-motion-choice');button.dataset.cupTapMode=id;button.append(h.node('strong','',title),h.node('small','',note));tapChoices.append(button);}
  function renderMotion(){const state=picker.getMotionPreferences?.()||{visible:3,style:'silk',speed:100};tapChoices.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.cupTapMode===(state.tapMode||'direct'))));visibleChoices.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.cupVisible)===state.visible)));styleChoices.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.cupMotionChoice===state.style)));confirmationChoices.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.cupConfirmation===(state.selectionStyle||'bloom'))));confirmationSize.value=state.selectionSize||102;confirmationSize.disabled=state.selectionStyle==='off';confirmationValue.textContent=((state.selectionSize||102)/30).toFixed(1).replace('.0','')+'×';speed.value=state.speed;speed.disabled=state.style==='instant';speedValue.textContent=(state.speed/100).toFixed(2).replace(/0$/,'')+'×';}
  motionPanel.addEventListener('toggle',()=>{speed.hidden=!motionPanel.open;});speed.hidden=true;window.addEventListener('cupmotionchange',renderMotion);renderMotion();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),dialog=panel.closest('dialog'),scrollBox=panel.closest('.settings-content')||document.scrollingElement,images=new Map([...document.querySelectorAll('#cup-assets img[data-cup-id]')].map(image=>[image.dataset.cupId,image]));
  let mode='view',draft=null,baseline='',conflict=false,saving=false,disposed=false,pointer=null,drag=null,settling=null,scrollFrame=0,ignoreClickUntil=0,hidden=false;
  const cards=()=>[...grid.children],cups=()=>draft||picker.getCups(),librarySignature=value=>JSON.stringify(value.map(({id,maker,name,hidden})=>({id,maker,name,hidden:!!hidden}))),locked=()=>picker.isLocked();
  function announce(text,error=false){result.textContent=text;result.classList.toggle('is-error',error);}
  function jiggle(card,index){const travel=1.2+index%3*.12,angle=Math.max(.3,Math.min(.8,Math.atan(travel*2/(card.offsetWidth||230))*180/Math.PI));card.style.setProperty('--collection-rock',angle+'deg');card.style.setProperty('--collection-rock-speed',(245+index%5*9)+'ms');card.style.setProperty('--collection-rock-phase',(-index*137)+'ms');card.style.setProperty('--collection-bob-phase',(-index*223)+'ms');}
  function updateControls(){
   if(disposed)return;const busy=locked(),selected=picker.getState().selected,list=cups(),rendered=cards();if(rendered.length!==list.length||rendered.some((card,index)=>card.dataset.collectionCup!==list[index].id)){paint();return;}count.textContent=list.filter(c=>!c.hidden).length+' shown · '+list.filter(c=>c.hidden).length+' hidden';host.dataset.mode=mode;host.dataset.active=String(!hidden&&!document.hidden);host.classList.toggle('is-locked',busy);
   edit.hidden=sort.hidden=visibilityButton.hidden=mode!=='view';save.hidden=cancel.hidden=mode==='view';edit.disabled=sort.disabled=visibilityButton.disabled=busy;save.disabled=busy||conflict;save.textContent=mode==='sort'?'Save order':'Save changes';cancel.disabled=false;lockNote.hidden=!busy;lockNote.textContent=busy?'Finish the current machine operation before selecting or editing cups.':'';
   cards().forEach((card,index)=>{const cup=list[index],button=card.querySelector('.cup-collection-select');card.classList.toggle('is-selected',cup.id===selected);card.classList.toggle('is-hidden-cup',!!cup.hidden);const visibility=card.querySelector('[data-collection-visibility]');if(visibility){visibility.disabled=busy;visibility.setAttribute('aria-pressed',String(!cup.hidden));visibility.setAttribute('aria-label',(cup.hidden?'Show ':'Hide ')+cup.name+' in cup switcher');visibility.querySelector('span').textContent=cup.hidden?'Hidden':'Shown';}button.disabled=busy;button.setAttribute('aria-pressed',String(cup.id===selected));button.setAttribute('aria-label',mode==='sort'?'Move '+cup.name+', position '+(index+1)+' of '+list.length:'Use '+cup.maker+' '+cup.name);button.setAttribute('aria-keyshortcuts',mode==='sort'?'ArrowLeft ArrowRight ArrowUp ArrowDown Home End Enter Escape':'F2');button.title=mode==='sort'?'Drag to reorder. Arrow keys move; Enter saves.':'Use this cup. Press and hold to sort.';card.querySelector('.cup-collection-check').textContent=[cup.id===selected?'Selected':'',cup.hidden?'Hidden in switcher':''].filter(Boolean).join(' · ');card.querySelectorAll('input').forEach(input=>input.disabled=busy);card.querySelectorAll('[data-collection-move]').forEach(move=>move.disabled=busy||(move.dataset.collectionMove==='-1'?index===0:index===list.length-1));});
  }
  function selectCup(id,button){
   if(mode!=='view'||locked()||performance.now()<ignoreClickUntil)return;
   try{if(!picker.select(id))return;updateControls();const cup=cups().find(item=>item.id===id);announce(cup.name+' selected');const picture=button.querySelector('.cup-collection-image');picture.getAnimations().forEach(animation=>animation.cancel());if(!reduced.matches)picture.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-4px) scale(1.035)'},{transform:'translateY(0) scale(1)'}],{duration:360,easing:'cubic-bezier(.2,.8,.3,1)'});}catch(error){announce(error.message||'Could not select this cup.',true);}
  }
  function paint(){
   images.clear();document.querySelectorAll('#cup-assets img[data-cup-id]').forEach(image=>images.set(image.dataset.cupId,image));
   clearSettlement();grid.replaceChildren();
   cups().forEach((cup,index)=>{
    const card=h.node('article','cup-collection-card');card.dataset.collectionCup=cup.id;
    const button=h.button('',()=>selectCup(cup.id,button),'cup-collection-select'),picture=h.node('span','cup-collection-image'),image=images.get(cup.id)?.cloneNode(true),check=h.node('span','cup-collection-check');check.setAttribute('aria-hidden','true');
    if(image){image.removeAttribute('data-cup-id');image.alt='';image.draggable=false;picture.append(image);}else picture.append(h.node('span','cup-collection-fallback','Cup'));
    button.append(picture,h.node('span','cup-collection-maker',cup.maker),h.node('strong','cup-collection-name',cup.name),check);card.append(button);
    if(mode==='edit'){
     const fields=h.node('div','cup-collection-fields');
     for(const [name,label]of [['maker','Title'],['name','Name']]){const row=h.node('label'),input=h.node('input');input.type='text';input.maxLength=60;input.required=true;input.autocomplete='off';input.value=cup[name];input.dataset.collectionField=name;input.setAttribute('aria-label',label+' for '+cup.name);input.oninput=()=>{cup[name]=input.value;input.removeAttribute('aria-invalid');announce('Names are ready to save.');};row.append(h.node('span','',label),input);fields.append(row);}card.append(fields);
    }
    if(mode==='visibility'){
     const toggle=h.button('',()=>{if(locked())return;if(!cup.hidden&&cups().filter(c=>!c.hidden).length===1){announce('Keep at least one cup visible in the switcher.',true);return;}cup.hidden=!cup.hidden;updateControls();announce(cup.name+(cup.hidden?' will be hidden from the switcher.':' will appear in the switcher.')+' Save changes to apply.');},'cup-collection-visibility');toggle.dataset.collectionVisibility=cup.id;toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="visibility-slash" d="m3 3 18 18"/></svg><span></span>';card.append(toggle);
    }
    if(mode==='sort'){
     const moves=h.node('div','cup-collection-moves');for(const [delta,symbol,label]of [[-1,'←','Move earlier'],[1,'→','Move later']]){const move=h.button(symbol,()=>moveCup(cup.id,delta),'cup-collection-move');move.dataset.collectionMove=delta;move.setAttribute('aria-label',label+' · '+cup.name);moves.append(move);}card.append(moves);
    }
    if(mode==='view'||mode==='edit'){
     const tools=h.node('div','cup-collection-moves'),resize=h.button('Size',()=>window.decaidCupMeshEditor.resize(cup.id,resize),'cup-collection-action cup-mesh-resize');
     resize.setAttribute('aria-label','Resize '+cup.name);tools.append(resize);
     if(cup.custom&&mode==='view'&&window.decaidCupWorkshop){
      if(!cup.mesh)tools.append(h.button('Export',()=>window.decaidCupWorkshop.exportCup(cup.id),'cup-collection-action'));
      tools.append(h.button('Remove',()=>window.decaidCupWorkshop.removeCup(cup.id),'cup-collection-action'));
     }
     card.append(tools);
    }
    grid.append(card);jiggle(card,index);
   });updateControls();
  }
  function begin(next){
   if(locked()||disposed)return false;if(mode===next)return true;if(mode!=='view')return false;
   draft=picker.getCups();baseline=librarySignature(draft);conflict=false;mode=next;paint();announce(next==='sort'?'Drag cups into order, then save. Arrow keys work too.':next==='visibility'?'Choose Shown or Hidden, then save. Your current cup stays on the machine.':'Edit titles and names, then save your changes.');return true;
  }
  function commit(){
   if(mode==='view'||locked()||conflict)return;endDrag();clearPointer();
   const invalid=[...grid.querySelectorAll('input')].find(input=>!input.value.trim());if(invalid){invalid.setAttribute('aria-invalid','true');announce('Give every cup a title and name.',true);invalid.focus();return;}
   if(baseline!==librarySignature(picker.getCups())){conflict=true;announce('The collection changed elsewhere. Cancel to reload it before editing.',true);updateControls();return;}
   try{saving=true;picker.saveLibrary(draft);mode='view';draft=null;baseline='';paint();announce('Cup collection saved');}catch(error){announce(error.message||'Could not save your cup collection.',true);}finally{saving=false;}
  }
  function cancelChanges(){endDrag(true);clearPointer();mode='view';draft=null;conflict=false;paint();announce('Changes cancelled');}
  function arrange(next){
   const before=new Map(cards().map(card=>[card,card.getBoundingClientRect()]));cards().forEach(card=>card.getAnimations().filter(animation=>animation.id==='cup-collection-order').forEach(animation=>animation.cancel()));draft=next;const byId=new Map(cards().map(card=>[card.dataset.collectionCup,card]));
   for(const cup of next){const card=byId.get(cup.id);if(grid.moveBefore)grid.moveBefore(card,null);else grid.append(card);}
   if(!reduced.matches)cards().forEach(card=>{if(card===drag?.card)return;const old=before.get(card),rect=card.getBoundingClientRect(),dx=old.x-rect.x,dy=old.y-rect.y;if(Math.abs(dx)+Math.abs(dy)<1)return;const animation=card.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration:220,easing:'cubic-bezier(.2,.85,.25,1.06)'});animation.id='cup-collection-order';});updateControls();
  }
  function moveCup(id,delta,target){
   if(mode!=='sort'||locked())return;clearSettlement();const from=draft.findIndex(cup=>cup.id===id),to=Math.max(0,Math.min(draft.length-1,target??from+delta));if(from===to)return;const next=draft.slice(),[cup]=next.splice(from,1);next.splice(to,0,cup);arrange(next);announce(cup.name+' · position '+(to+1)+' of '+next.length);
  }
  function clearPointer(){if(pointer)clearTimeout(pointer.timer);pointer=null;}
  function clearSettlement(){if(!settling)return;settling.animation?.cancel();settling.ghost.remove();settling.card.classList.remove('is-placeholder');settling=null;}
  function updateDrag(){
   if(!drag)return;drag.ghost.style.transform='translate('+(drag.x-drag.startX)+'px,'+(drag.y-drag.startY)+'px) scale(1.025)';
   const bounds=grid.getBoundingClientRect();let nearest=0,distance=Infinity;
   cards().forEach((card,index)=>{const x=bounds.left+card.offsetLeft+card.offsetWidth/2,y=bounds.top+card.offsetTop+card.offsetHeight/2,next=Math.hypot(drag.x-x,drag.y-y);if(next<distance){distance=next;nearest=index;}});
   moveCup(drag.id,0,nearest);
  }
  function autoScroll(){
   if(!drag)return;const rootScroll=scrollBox===document.scrollingElement,rect=rootScroll?{top:0,bottom:innerHeight,left:0,right:innerWidth}:scrollBox.getBoundingClientRect(),edge=56;let speed=0;
   if(drag.x>=rect.left&&drag.x<=rect.right){if(drag.y<rect.top+edge)speed=-Math.min(13,(rect.top+edge-drag.y)/edge*13);else if(drag.y>rect.bottom-edge)speed=Math.min(13,(drag.y-rect.bottom+edge)/edge*13);}
   if(speed){const before=scrollBox.scrollTop;scrollBox.scrollTop+=speed;if(scrollBox.scrollTop!==before)updateDrag();}scrollFrame=requestAnimationFrame(autoScroll);
  }
  function startDrag(){
   if(!pointer||locked()||disposed)return;if(mode==='view'&&!begin('sort'))return;if(mode!=='sort')return;clearTimeout(pointer.timer);clearSettlement();
   const card=cards().find(item=>item.dataset.collectionCup===pointer.cupId);if(!card)return;
   const rect=card.getBoundingClientRect(),ghost=card.cloneNode(true);ghost.classList.add('cup-collection-ghost');ghost.setAttribute('aria-hidden','true');ghost.inert=true;ghost.style.cssText='left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px';(dialog||document.body).append(ghost);card.classList.add('is-placeholder');drag={card,ghost,id:pointer.cupId,pointerId:pointer.id,x:pointer.x,y:pointer.y,startX:pointer.x,startY:pointer.y,left:rect.left,top:rect.top,before:draft.slice()};ignoreClickUntil=performance.now()+1000;try{grid.setPointerCapture(pointer.id);}catch{}scrollFrame=requestAnimationFrame(autoScroll);announce('Move the cup, then release.');
  }
  function endDrag(cancelled=false){
   cancelAnimationFrame(scrollFrame);scrollFrame=0;if(!drag)return;const ended=drag;drag=null;ignoreClickUntil=performance.now()+650;
   try{if(grid.hasPointerCapture(ended.pointerId))grid.releasePointerCapture(ended.pointerId);}catch{}
   if(cancelled)arrange(ended.before);
   const cleanup=()=>{ended.ghost.remove();ended.card.classList.remove('is-placeholder');if(settling?.ghost===ended.ghost)settling=null;};
   if(reduced.matches||hidden||document.hidden||cancelled){cleanup();return;}
   const rect=ended.card.getBoundingClientRect(),animation=ended.ghost.animate([{transform:ended.ghost.style.transform||'translate(0,0) scale(1.025)'},{transform:'translate('+(rect.left-ended.left)+'px,'+(rect.top-ended.top)+'px) scale(1)'}],{duration:190,easing:'cubic-bezier(.2,.85,.25,1.06)',fill:'forwards'});settling={...ended,animation};animation.onfinish=cleanup;announce(draft.find(cup=>cup.id===ended.id).name+' · position '+(draft.findIndex(cup=>cup.id===ended.id)+1)+' of '+draft.length);
  }
  function down(event){
   const button=event.target.closest('.cup-collection-select');if(!button||!grid.contains(button)||locked()||(mode==='edit'||mode==='visibility')||event.button!==0||event.isPrimary===false)return;
   clearPointer();ignoreClickUntil=0;pointer={id:event.pointerId,cupId:button.closest('[data-collection-cup]').dataset.collectionCup,x:event.clientX,y:event.clientY};
   if(mode==='sort'){event.preventDefault();startDrag();}else pointer.timer=setTimeout(startDrag,480);
  }
  function moving(event){
   if(!pointer||event.pointerId!==pointer.id)return;if(drag){event.preventDefault();drag.x=event.clientX;drag.y=event.clientY;updateDrag();return;}if(Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>8){ignoreClickUntil=performance.now()+650;clearPointer();}
  }
  function released(event){if(!pointer||event.pointerId!==pointer.id)return;endDrag(event.type!=='pointerup');clearPointer();}
  function touchMove(event){if(drag)event.preventDefault();}
  function captureClick(event){if(event.target.closest('.cup-collection-select')&&(mode!=='view'||performance.now()<ignoreClickUntil)){event.preventDefault();event.stopPropagation();}}
  function contextMenu(event){if(event.target.closest('.cup-collection-select'))event.preventDefault();}
  function keydown(event){
   if(mode!=='view'&&event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelChanges();return;}
   const button=event.target.closest('.cup-collection-select');if(!button||locked())return;
   if(mode==='view'&&event.key==='F2'){event.preventDefault();const id=button.closest('[data-collection-cup]').dataset.collectionCup;if(begin('sort'))cards().find(card=>card.dataset.collectionCup===id).querySelector('button').focus({preventScroll:true});return;}
   if(mode!=='sort')return;const id=button.closest('[data-collection-cup]').dataset.collectionCup;
   if(event.key==='Enter'){event.preventDefault();event.stopPropagation();commit();return;}
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)){event.preventDefault();event.stopPropagation();const rows=cards(),columns=rows.filter(card=>card.offsetTop===rows[0].offsetTop).length,delta=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:event.key==='ArrowUp'?-columns:columns;moveCup(id,delta,event.key==='Home'?0:event.key==='End'?draft.length-1:undefined);button.focus({preventScroll:true});button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});}
  }
  function changedLibrary(){if(saving||disposed)return;if(mode==='view')paint();else if(baseline!==librarySignature(picker.getCups())){conflict=true;endDrag(true);clearPointer();announce('The collection changed elsewhere. Cancel to reload it before editing.',true);updateControls();}}
  function refresh(){if(locked()){endDrag(true);clearPointer();}updateControls();}
  function visibility(){hidden=panel.hidden||(!!dialog&&!dialog.open);if(hidden||document.hidden){endDrag(true);clearPointer();clearSettlement();}updateControls();}
  const observer=new MutationObserver(visibility);observer.observe(panel,{attributes:true,attributeFilter:['hidden']});if(dialog)observer.observe(dialog,{attributes:true,attributeFilter:['open']});
  grid.addEventListener('pointerdown',down);document.addEventListener('pointermove',moving,{passive:false});document.addEventListener('pointerup',released);document.addEventListener('pointercancel',released);grid.addEventListener('lostpointercapture',released);document.addEventListener('touchmove',touchMove,{passive:false});grid.addEventListener('click',captureClick,true);grid.addEventListener('contextmenu',contextMenu);host.addEventListener('keydown',keydown);
  const events=['cupchange','appearancechange','servicechange','decaidgatewaychange','decaidmaintenancechange'];events.forEach(name=>window.addEventListener(name,refresh));window.addEventListener('cuplibrarychange',changedLibrary);document.addEventListener('visibilitychange',visibility);window.decaidConcepts?.forEach(controller=>controller.screen.addEventListener('telemetry',refresh));reduced.addEventListener('change',visibility);
  function dispose(){if(disposed)return;endDrag(true);clearPointer();clearSettlement();disposed=true;observer.disconnect();grid.removeEventListener('pointerdown',down);document.removeEventListener('pointermove',moving);document.removeEventListener('pointerup',released);document.removeEventListener('pointercancel',released);grid.removeEventListener('lostpointercapture',released);document.removeEventListener('touchmove',touchMove);grid.removeEventListener('click',captureClick,true);grid.removeEventListener('contextmenu',contextMenu);host.removeEventListener('keydown',keydown);events.forEach(name=>window.removeEventListener(name,refresh));window.removeEventListener('cuplibrarychange',changedLibrary);document.removeEventListener('visibilitychange',visibility);window.decaidConcepts?.forEach(controller=>controller.screen.removeEventListener('telemetry',refresh));reduced.removeEventListener('change',visibility);window.removeEventListener('pagehide',dispose);window.removeEventListener('cupmotionchange',renderMotion);if(old){old.hidden=oldHidden;delete old.dataset.galleryReplaced;}host.remove();}
  window.addEventListener('pagehide',dispose,{once:true});paint();visibility();return dispose;
 };
})();
