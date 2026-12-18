(() => {
 'use strict';
 const key='decaidplus:services:v1',ids=['flush','steam','hotWater','steamRinse'];
 const names={flush:'Flush',steam:'Steam',hotWater:'Hot water',steamRinse:'Purge'};
 const legacyBase={fill:'#111718',outline:'#524a3b',icon:'#e4d0ac',active:'#2a251b'};
 const base={fill:'#18140f',outline:'#74654a',icon:'#e4d0ac',active:'#2a251b'};
 const presets={champagne:{fill:'#1e1b15',outline:'#a58d65',icon:'#eed9b2',active:'#443722'},copper:{fill:'#241a16',outline:'#b67e5f',icon:'#edb794',active:'#513326'},glacier:{fill:'#152024',outline:'#6f9ea9',icon:'#c4e5ed',active:'#25434b'}};
 const prefs={showPurge:false,order:[...ids],colours:Object.fromEntries(ids.map(id=>[id,{...base}]))};
 const valid=value=>/^#[0-9a-f]{6}$/i.test(value||''),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){prefs.showPurge=saved.showPurge===true;const order=[...new Set((saved.order||[]).filter(id=>ids.includes(id)))];prefs.order=[...order,...ids.filter(id=>!order.includes(id))];for(const id of ids)for(const field of Object.keys(base))if(valid(saved.colours?.[id]?.[field]))prefs.colours[id][field]=saved.colours[id][field];}}catch{}
 for(const id of ids)if(Object.entries(legacyBase).every(([field,value])=>prefs.colours[id][field].toLowerCase()===value))prefs.colours[id]={...base};
 const section=document.createElement('section');section.className='service-settings';section.dataset.settingsSection='services';
 section.innerHTML='<h4>Machine buttons</h4><p id="service-order-help">The icons below match your machine controls. Hold a handle to drag, use the arrows, or focus a handle and press ↑ / ↓. These choices change appearance only.</p><label class="service-purge-option"><input type="checkbox" data-show-purge>Show Purge beside the other controls</label><div class="service-order-list" role="list" aria-label="Machine button order"></div><p class="service-order-status" role="status" aria-live="polite"></p>';
 appearanceDialog.querySelector('.sheet-body').append(section);
 const list=section.querySelector('.service-order-list'),toggle=section.querySelector('[data-show-purge]'),status=section.querySelector('.service-order-status');let drag=null,lastApplied='',scrollFrame=0,disposed=false;
 const locked=()=>!!decaidService.isActive()||decaidConcepts.some(c=>c.getState().running)||!!window.decaidGateway?.getState()?.pending||!!window.decaidGateway?.getState()?.requestPending||!!window.decaidMaintenance?.getState()?.active;
 function syncRows(){
  const blocked=locked(),sorting=!!drag?.active;toggle.checked=prefs.showPurge;toggle.disabled=blocked||sorting;
  for(const row of list.children){const id=row.dataset.serviceId,index=prefs.order.indexOf(id);row.setAttribute('aria-posinset',index+1);row.setAttribute('aria-setsize',ids.length);for(const [field,value]of Object.entries(prefs.colours[id]))row.style.setProperty('--service-'+field,value);row.querySelectorAll('button,input').forEach(element=>element.disabled=blocked||(sorting&&element!==drag.handle)||(element.dataset.move==='-1'&&index===0)||(element.dataset.move==='1'&&index===ids.length-1));row.querySelectorAll('[data-service-preset]').forEach(button=>button.setAttribute('aria-pressed',String(Object.entries(presets[button.dataset.servicePreset]).every(([field,value])=>prefs.colours[id][field].toLowerCase()===value))));}
 }
 function apply(){
  if(disposed)return;if(locked()&&drag)finishDrag(false);
  const signature=JSON.stringify(prefs)+'|'+decaidService.getState().mode+'|'+locked();if(signature===lastApplied){syncRows();return;}lastApplied=signature;
  for(const screen of document.querySelectorAll('.screen')){const actions=screen.querySelector('.brew-actions');if(!actions)continue;for(const id of prefs.order){const button=actions.querySelector('[data-service="'+id+'"]');if(!button)continue;button.hidden=id==='steamRinse'&&!prefs.showPurge&&decaidService.getState().mode!=='steamRinse';for(const [name,value]of Object.entries(prefs.colours[id]))button.style.setProperty('--service-'+name,value);actions.append(button);}actions.append(actions.querySelector('[data-brew]'));const four=prefs.showPurge||decaidService.getState().mode==='steamRinse';actions.style.setProperty('--service-count',four?4:3);actions.classList.toggle('has-purge',four);}
  syncRows();
 }
 function save(message){try{localStorage.setItem(key,JSON.stringify(prefs));if(message)status.textContent=message;status.classList.remove('is-error');apply();return true;}catch{status.textContent='Could not save the button settings on this tablet. Try again.';status.classList.add('is-error');apply();return false;}}
 const positions=()=>new Map([...list.children].map(row=>[row.dataset.serviceId,row.getBoundingClientRect().top]));
 function animateRows(before){
  for(const row of list.children){row.getAnimations().filter(animation=>animation.id==='service-order-layout').forEach(animation=>animation.cancel());const dy=before.get(row.dataset.serviceId)-row.getBoundingClientRect().top;if(!reduced.matches&&dy&&row.animate){const animation=row.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],{duration:260,easing:'cubic-bezier(.2,.82,.24,1)'});animation.id='service-order-layout';}}
 }
 function settle(row){if(!row||reduced.matches)return;row.getAnimations().filter(animation=>animation.id==='service-order-confirm').forEach(animation=>animation.cancel());const animation=row.animate([{boxShadow:'0 0 0 2px #dfc59566'},{boxShadow:'0 0 0 0 #dfc59500'}],{duration:420,easing:'ease-out'});animation.id='service-order-confirm';}
 function move(id,to,{preview=false}={}){
  if(locked())return false;const from=prefs.order.indexOf(id);to=Math.max(0,Math.min(ids.length-1,to));if(from<0||from===to)return false;
  const before=positions(),row=list.querySelector('[data-service-id="'+id+'"]');prefs.order.splice(from,1);prefs.order.splice(to,0,id);
  const other=[...list.children].filter(item=>item!==row);list.insertBefore(row,other[to]||null);apply();animateRows(before);
  if(preview)status.textContent=names[id]+' · position '+(to+1)+' of '+ids.length+'. Release to save.';else{save(names[id]+' moved '+(to<from?'earlier':'later')+' · order saved');settle(row);}
  return true;
 }
 function reorderAt(y){if(!drag?.active||locked())return;const rows=[...list.children].filter(row=>row.dataset.serviceId!==drag.id);let to=0;for(const row of rows){const bounds=row.getBoundingClientRect();if(y>bounds.top+bounds.height/2)to++;}move(drag.id,to,{preview:true});}
 function scrollDrag(){
  scrollFrame=0;if(!drag?.active)return;const scroller=list.closest('.settings-content')||section.closest('dialog'),bounds=scroller.getBoundingClientRect(),edge=64;let delta=0;if(drag.lastY<bounds.top+edge)delta=-Math.min(17,(bounds.top+edge-drag.lastY)/4);else if(drag.lastY>bounds.bottom-edge)delta=Math.min(17,(drag.lastY-bounds.bottom+edge)/4);if(delta){scroller.scrollBy(0,delta);reorderAt(drag.lastY);}scrollFrame=requestAnimationFrame(scrollDrag);
 }
 function activateDrag(){if(!drag||drag.active||locked())return;drag.active=true;clearTimeout(drag.timer);drag.row.classList.add('dragging');drag.handle.setAttribute('aria-pressed','true');syncRows();status.textContent='Moving '+names[drag.id]+'. Release to save; Escape to cancel.';scrollFrame=requestAnimationFrame(scrollDrag);}
 function finishDrag(commit=true){
  if(!drag)return;const current=drag;drag=null;clearTimeout(current.timer);cancelAnimationFrame(scrollFrame);scrollFrame=0;current.row.classList.remove('dragging');current.handle.removeAttribute('aria-pressed');
  if(current.handle.hasPointerCapture?.(current.pointer))current.handle.releasePointerCapture(current.pointer);
  syncRows();if(!current.active)return;
  if(!commit){const before=positions();prefs.order=[...current.original];for(const id of prefs.order)list.append(list.querySelector('[data-service-id="'+id+'"]'));lastApplied='';apply();animateRows(before);status.textContent='Reorder cancelled';return;}
  const changed=current.original.some((id,index)=>prefs.order[index]!==id);if(changed)save(names[current.id]+' moved to position '+(prefs.order.indexOf(current.id)+1)+' · order saved');else status.textContent=names[current.id]+' kept in place';settle(current.row);
 }
 function render(){
  finishDrag(false);lastApplied='';list.replaceChildren();
  for(const id of prefs.order){
   const row=document.createElement('div');row.className='service-order-row';row.dataset.serviceId=id;row.setAttribute('role','listitem');
   row.innerHTML='<div class="service-order-heading"><button type="button" class="service-drag-handle" aria-label="Hold to move '+names[id]+'" aria-describedby="service-order-help">⠿</button><div class="service-setting-preview" aria-hidden="true"></div><div class="service-order-name"><strong>'+names[id]+'</strong><small>'+(id==='steamRinse'?'Optional control':'')+'</small></div><div class="service-order-moves"><button type="button" data-move="-1" aria-label="Move '+names[id]+' earlier">↑</button><button type="button" data-move="1" aria-label="Move '+names[id]+' later">↓</button></div></div><div class="service-colour-presets">'+Object.keys(presets).map(p=>'<button type="button" data-service-preset="'+p+'">'+p[0].toUpperCase()+p.slice(1)+'</button>').join('')+'</div><div class="service-colours">'+[['fill','Background'],['outline','Outline'],['icon','Icon'],['active','Active fill']].map(([field,label])=>'<label>'+label+'<input type="color" data-service-colour="'+field+'" value="'+prefs.colours[id][field]+'" aria-label="'+names[id]+' '+label.toLowerCase()+'"></label>').join('')+'</div>';
   const icon=document.querySelector('.screen [data-service="'+id+'"] svg');if(icon)row.querySelector('.service-setting-preview').append(icon.cloneNode(true));list.append(row);
   row.querySelectorAll('[data-move]').forEach(button=>button.onclick=()=>move(id,prefs.order.indexOf(id)+Number(button.dataset.move)));
   row.querySelectorAll('[data-service-colour]').forEach(input=>input.oninput=()=>{if(locked()||!valid(input.value))return;prefs.colours[id][input.dataset.serviceColour]=input.value;save();});
   row.querySelectorAll('[data-service-preset]').forEach(button=>button.onclick=()=>{if(locked())return;prefs.colours[id]={...presets[button.dataset.servicePreset]};row.querySelectorAll('[data-service-colour]').forEach(input=>input.value=prefs.colours[id][input.dataset.serviceColour]);save(names[id]+' · '+button.textContent+' saved');settle(row.querySelector('.service-setting-preview'));});
   const handle=row.querySelector('.service-drag-handle');
   handle.addEventListener('keydown',event=>{if(['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();move(id,prefs.order.indexOf(id)+(event.key==='ArrowUp'?-1:1));}else if(event.key==='Escape'&&drag){event.preventDefault();event.stopPropagation();finishDrag(false);}});
   handle.addEventListener('pointerdown',event=>{if(locked()||event.button!==0||event.isPrimary===false||drag)return;event.preventDefault();handle.setPointerCapture(event.pointerId);drag={id,row,handle,pointer:event.pointerId,y:event.clientY,lastY:event.clientY,active:false,original:[...prefs.order],timer:setTimeout(activateDrag,240)};});
   handle.addEventListener('pointermove',event=>{if(!drag||drag.pointer!==event.pointerId)return;drag.lastY=event.clientY;if(!drag.active&&Math.abs(event.clientY-drag.y)>9)activateDrag();if(!drag.active)return;event.preventDefault();reorderAt(event.clientY);if(drag&&!handle.hasPointerCapture(event.pointerId))handle.setPointerCapture(event.pointerId);});
   handle.addEventListener('pointerup',()=>finishDrag(true));handle.addEventListener('pointercancel',()=>finishDrag(false));handle.addEventListener('lostpointercapture',()=>{if(drag?.handle===handle)finishDrag(false);});
  }
  apply();
 }
 toggle.onchange=()=>{if(locked())return;const enabling=toggle.checked;prefs.showPurge=enabling;if(enabling){prefs.order=prefs.order.filter(id=>id!=='steamRinse');prefs.order.splice(prefs.order.indexOf('steam')+1,0,'steamRinse');}save(enabling?'Purge added beside Steam':'Purge hidden');render();};
 function cancelDrag(){finishDrag(false);}window.addEventListener('decaidgatewaychange',apply);window.addEventListener('servicechange',apply);window.addEventListener('decaidpowerchange',apply);window.addEventListener('decaidmaintenancechange',apply);decaidConcepts.forEach(c=>c.screen.addEventListener('telemetry',apply));appearanceDialog.addEventListener('close',cancelDrag);document.addEventListener('visibilitychange',cancelDrag);
 window.addEventListener('pagehide',()=>{cancelDrag();disposed=true;window.removeEventListener('decaidgatewaychange',apply);window.removeEventListener('servicechange',apply);window.removeEventListener('decaidpowerchange',apply);window.removeEventListener('decaidmaintenancechange',apply);decaidConcepts.forEach(c=>c.screen.removeEventListener('telemetry',apply));appearanceDialog.removeEventListener('close',cancelDrag);document.removeEventListener('visibilitychange',cancelDrag);});render();
 window.decaidServiceSettings={getState:()=>JSON.parse(JSON.stringify(prefs)),setColours(colours={}){for(const id of ids)for(const field of Object.keys(base))if(valid(colours[id]?.[field]))prefs.colours[id][field]=colours[id][field].toLowerCase();if(!save())throw Error('Could not save service button colours.');render();return this.getState();},move,setPurge(value){toggle.checked=!!value;toggle.onchange();}};
})();
