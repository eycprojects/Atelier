(() => {
 'use strict';
 if(window.decaidSettingsFeedback)return;
 const scope='.selection-sheet,.font-picker-menu,.atelier-colour-wheel',reduced=matchMedia('(prefers-reduced-motion:reduce)'),animations=new Map(),pointers=new Map(),recent=new WeakMap(),changedValues=new WeakMap(),baselines=new WeakMap();
 let disposed=false;
 function usable(element){return !!element?.isConnected&&!element.matches(':disabled,[aria-disabled="true"]')&&!element.closest('[inert]')&&!!element.getClientRects().length;}
 function control(target){
  if(!target?.closest)return null;
  let element=target.closest('button,[role="button"],summary');
  if(!element&&target.closest(scope)){
   element=target.closest('select,input[type="checkbox"],input[type="radio"],input[type="range"],input[type="color"]');
   if(!element){const label=target.closest('label');element=label?.querySelector('input[type="checkbox"],input[type="radio"]');}
  }
  if(element?.matches('.view-sliding-tabs button,.cup-slide'))return null;
  if(!usable(element)||element.closest('.service-order-row.dragging,.cup-collection-card.is-dragging,.favourites-section.sorting .favourite-profile,.sort-ghost,.sort-placeholder'))return null;
  if(element.matches('input[type="checkbox"],input[type="radio"]'))return element.closest('label')||element;
  if(element.matches('input[type="range"]'))return element.closest('.settings-field,.motion-slider,.quote-setting-field')||element;
  return element;
 }
 function cancel(element){const animation=animations.get(element);animations.delete(element);animation?.cancel();element?.removeAttribute('data-atelier-pressing');}
 function animate(element,frames,options,held=false){
  if(!element?.isConnected||disposed||reduced.matches||document.hidden)return;
  cancel(element);const animation=element.animate(frames,options);animation.id='atelier-settings-feedback';animations.set(element,animation);
  const finish=()=>{if(animations.get(element)===animation){animations.delete(element);element.removeAttribute('data-atelier-pressing');baselines.delete(element);}};
  animation.onfinish=held?null:finish;animation.oncancel=finish;
 }
 function baseline(element){
  if(!baselines.has(element)){const style=getComputedStyle(element),rect=element.getBoundingClientRect();baselines.set(element,{scale:style.scale==='none'?'1':style.scale,filter:style.filter,boxShadow:style.boxShadow,compact:rect.width<=100&&rect.height<=100});}
  return baselines.get(element);
 }
 function frame(element){const style=getComputedStyle(element);return {scale:style.scale==='none'?'1':style.scale,filter:style.filter};}
 function press(element){
  if(!element)return;recent.set(element,performance.now());const base=baseline(element),from=frame(element);
  if(reduced.matches){element.setAttribute('data-atelier-pressing','');return;}
  animate(element,[from,{scale:base.compact?.97:.984,filter:base.filter}],{duration:90,easing:'cubic-bezier(.2,.7,.2,1)',fill:'forwards'},true);element.setAttribute('data-atelier-pressing','');
 }
 function release(element,{commit=false}={}){
  if(!element)return;const base=baseline(element),from=frame(element);cancel(element);
  if(reduced.matches||!element.isConnected){baselines.delete(element);return;}
  const rest={scale:base.scale,filter:base.filter},lit=(base.filter==='none'?'':base.filter+' ')+'brightness('+(base.compact?1.18:1.09)+')';
  if(commit&&element.matches('.touch-slider [data-adjust]')){
   const colour=getComputedStyle(element).color,glow='0 0 16px color-mix(in srgb,'+colour+' 48%,transparent), inset 0 0 0 28px color-mix(in srgb,'+colour+' 25%,transparent)';
   animate(element,[{...from,boxShadow:base.boxShadow},{scale:1.07,filter:lit,boxShadow:glow,offset:.3},{...rest,boxShadow:base.boxShadow}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
  }else animate(element,commit?[{...from,filter:lit},{scale:base.compact?1.025:1.006,filter:lit,offset:.42},rest]:[from,rest],{duration:commit?260:140,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
 function down(event){if(!event.isTrusted||event.defaultPrevented||event.button!==0||event.isPrimary===false)return;const element=control(event.target);if(!element)return;pointers.set(event.pointerId,{element,x:event.clientX,y:event.clientY});press(element);}
 function move(event){const held=pointers.get(event.pointerId);if(!held)return;if(Math.hypot(event.clientX-held.x,event.clientY-held.y)>12){release(held.element);pointers.delete(event.pointerId);}}
 function up(event){const held=pointers.get(event.pointerId);if(!held)return;release(held.element);pointers.delete(event.pointerId);}
 function click(event){if(!event.isTrusted||event.defaultPrevented)return;const element=control(event.target);if(!element)return;recent.set(element,performance.now());release(element,{commit:true});}
 function keydown(event){if(!event.isTrusted||event.defaultPrevented||event.repeat||!['Enter',' '].includes(event.key))return;press(control(event.target));}
 function keyup(event){if(!event.isTrusted||!['Enter',' '].includes(event.key))return;release(control(event.target));}
 function change(event){
  if(!event.isTrusted||event.defaultPrevented)return;const element=control(event.target);if(!element)return;
  const value=event.target.matches?.('input[type="checkbox"],input[type="radio"]')?event.target.checked:event.target.value;
  if(changedValues.get(event.target)===value)return;changedValues.set(event.target,value);
  const now=performance.now();if(now-(recent.get(element)||-Infinity)<90)return;recent.set(element,now);release(element,{commit:true});
 }
 function clear(){pointers.clear();for(const element of [...animations.keys()]){cancel(element);baselines.delete(element);}document.querySelectorAll('[data-atelier-pressing]').forEach(element=>{element.removeAttribute('data-atelier-pressing');baselines.delete(element);});}
 const bindings=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['click',click],['keydown',keydown],['keyup',keyup],['input',change],['change',change],['close',clear]];
 bindings.forEach(([name,handler])=>document.addEventListener(name,handler,true));document.addEventListener('visibilitychange',clear);window.addEventListener('blur',clear);reduced.addEventListener('change',clear);
 function dispose(){if(disposed)return;disposed=true;clear();bindings.forEach(([name,handler])=>document.removeEventListener(name,handler,true));document.removeEventListener('visibilitychange',clear);window.removeEventListener('blur',clear);reduced.removeEventListener('change',clear);}
 window.addEventListener('pagehide',dispose,{once:true});window.decaidSettingsFeedback={getState:()=>({active:animations.size,pressed:pointers.size,reduced:reduced.matches}),dispose};
})();
