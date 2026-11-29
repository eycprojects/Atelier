(() => {
 'use strict';
 if(window.decaidCupBehaviour)return;
 const key='decaidplus:cup-behaviour:v1';
 const styles=[['shrink-fade','Shrink & fade','A small retreat, then a soft fade.','Recommended'],['fade','Fade only','Dissolve in place, keeping the glaze’s colour.',''],['slide','Slide outwards','Move forward off the tray as the cup fades.',''],['visible','Keep visible','Leave the cup on the tray.','']];
 const speeds=[['quick','Quick',280],['balanced','Balanced',480],['gentle','Gentle',760]];
 const services=[['flush','Flush'],['steam','Steam'],['hotWater','Hot water'],['steamRinse','Purge']];
 const defaults={style:'shrink-fade',speed:'balanced',services:{flush:true,steam:true,hotWater:false,steamRinse:true}};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),drivers=new Set(),listeners=new Set();
 let disposed=false;
 function normalize(value={}){
  return{style:styles.some(([id])=>id===value?.style)?value.style:defaults.style,speed:speeds.some(([id])=>id===value?.speed)?value.speed:defaults.speed,services:Object.fromEntries(services.map(([id])=>[id,typeof value?.services?.[id]==='boolean'?value.services[id]:defaults.services[id]]))};
 }
 let preferences;try{preferences=normalize(JSON.parse(localStorage.getItem(key)||'{}'));}catch{preferences=normalize();}
 const copyPreferences=()=>({...preferences,services:{...preferences.services}});
 function policy(){
  if(disposed||document.hidden||window.decaidHardware?.getState?.().machine==='sleeping')return{mode:null,hide:false,reset:true};
  const gateway=window.decaidGateway?.getState?.();
  if((gateway&&(!gateway.online||!gateway.machineId||typeof gateway.mode!=='string'||gateway.mode==='sleeping'))||(!gateway&&window.DECAID_NATIVE))return{mode:null,hide:false,reset:true};
  const reported=gateway?gateway.mode:window.decaidService?.getState?.().mode,mode=services.some(([id])=>id===reported)?reported:null;
  return{mode,hide:preferences.style!=='visible'&&!!mode&&!!preferences.services[mode],reset:false};
 }
 function setPreferences(patch={}){
  if(disposed)return copyPreferences();
  const next=normalize({...preferences,...patch,services:{...preferences.services,...patch.services}});
  localStorage.setItem(key,JSON.stringify(next));preferences=next;
  drivers.forEach(driver=>driver.sync());listeners.forEach(listener=>listener());
  window.dispatchEvent(new CustomEvent('decaidcupbehaviourchange',{detail:{preferences:copyPreferences()}}));
  return copyPreferences();
 }
 function attach({group,pivot={x:0,y:0,z:0},fade,now=()=>performance.now()}){
  if(!group?.traverse||disposed)return null;
  const base={position:{x:group.position.x,y:group.position.y,z:group.position.z},scale:{x:group.scale.x,y:group.scale.y,z:group.scale.z},visible:group.visible};
  const shadows=new Map(),visiblePose={opacity:1,scale:1,x:0,y:0,z:0};
  let pose={...visiblePose},tween=null,signature='',mode=null,hidden=false,destroyed=false;
  function restoreMaterials(){
   fade?.reset();for(const [object,value]of shadows)object.castShadow=value;shadows.clear();
  }
  function sample(time){
   if(!tween)return;
   const t=Math.max(0,Math.min(1,(time-tween.started)/tween.duration)),ease=t*t*(3-2*t);
   for(const name of Object.keys(visiblePose))pose[name]=tween.from[name]+(tween.to[name]-tween.from[name])*ease;
   if(t===1){pose={...tween.to};tween=null;}
  }
  function paint(){
   restoreMaterials();
   const scale=pose.scale,opacity=pose.opacity;
   group.scale.set(base.scale.x*scale,base.scale.y*scale,base.scale.z*scale);
   group.position.set(base.position.x+pivot.x*(1-scale)+pose.x,base.position.y+pivot.y*(1-scale)+pose.y,base.position.z+pivot.z*(1-scale)+pose.z);
   group.visible=base.visible&&opacity>0;
   if(opacity>=1||opacity<=0)return;
   group.traverse(object=>{
    if(!object.isMesh)return;
    if(object.castShadow){shadows.set(object,object.castShadow);object.castShadow=false;}
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
     fade?.set(material,opacity);
    }
   });
  }
  function sync({instant=false}={}){
   if(destroyed)return;
   const next=policy(),time=now(),nextSignature=[next.mode,next.hide,next.reset,preferences.style,preferences.speed,reduced.matches].join('|');
   if(signature===nextSignature&&!instant)return;
   sample(time);signature=nextSignature;mode=next.mode;hidden=next.hide;
   let target={...visiblePose};
   if(hidden){target.opacity=0;if(preferences.style==='shrink-fade'){target.scale=.72;target.y=.035;}else if(preferences.style==='slide'){target.z=.85;target.y=.045;}}
   if(instant||next.reset||reduced.matches){pose=target;tween=null;}
   else if(Object.keys(target).some(name=>target[name]!==pose[name]))tween={from:{...pose},to:target,started:time,duration:speeds.find(([id])=>id===preferences.speed)[2]};
   else tween=null;
   paint();
  }
  function beforeFrame(){if(!destroyed)restoreMaterials();}
  function afterFrame(time=now()){if(destroyed)return;sync();sample(time);paint();}
  function mutate(task){if(destroyed)return task();restoreMaterials();try{return task();}finally{paint();}}
  function getState(){return{mode,hidden,visible:group.visible,animating:!!tween,opacity:pose.opacity,scale:pose.scale,offset:{x:pose.x,y:pose.y,z:pose.z},style:preferences.style};}
  function dispose(){
   if(destroyed)return;destroyed=true;restoreMaterials();fade?.dispose();tween=null;
   group.position.set(base.position.x,base.position.y,base.position.z);group.scale.set(base.scale.x,base.scale.y,base.scale.z);group.visible=base.visible;
   pose={...visiblePose};mode=null;hidden=false;drivers.delete(driver);
  }
  const driver={beforeFrame,afterFrame,mutate,sync,getState,dispose};drivers.add(driver);sync({instant:true});return driver;
 }
 const sync=()=>drivers.forEach(driver=>driver.sync());
 const extensions=window.decaidSettingsExtensions||(window.decaidSettingsExtensions={});
 extensions['cup-behaviour']=(panel,h)=>{
  h.note(panel,'Let the 3D cup step aside during a machine service, then return when it finishes. Your selected cup stays the same. These settings only change the illustration.');
  const result=h.node('p','settings-result cup-behaviour-result');result.setAttribute('role','status');panel.append(result);
  const card=title=>{const box=h.node('section','settings-card cup-behaviour-card');box.append(h.node('h4','',title));panel.append(box);return box;};
  const choices=[],toggles=[],timings=[];
  const change=(patch,label)=>{try{setPreferences(patch);result.classList.remove('is-error');result.textContent=label+' saved';}catch{result.classList.add('is-error');result.textContent='Could not save this setting on the tablet. Try again.';}};
  const styleCard=card('Cup animation'),grid=h.node('div','cup-behaviour-options');styleCard.append(grid);
  for(const [id,label,description,recommendation]of styles){
   const button=h.button('',()=>{change({style:id},label);button.classList.remove('is-previewing');void button.offsetWidth;button.classList.add('is-previewing');},'cup-behaviour-choice');button.dataset.cupBehaviourStyle=id;button.setAttribute('aria-label',label);
   const preview=h.node('span','cup-behaviour-preview');preview.setAttribute('aria-hidden','true');preview.innerHTML='<svg viewBox="0 0 120 70" fill="none"><path class="cup-demo-tray" d="M17 60h86"/><g class="cup-demo-vessel"><path d="M37 18h40l-4 31c-.5 6-31.5 6-32 0Z"/><path d="M77 24h5a10 10 0 0 1 0 20h-7"/><path class="cup-demo-rim" d="M38 18c0-5 38-5 38 0s-38 5-38 0Z"/></g></svg>';
   button.append(preview,h.node('strong','',label),h.node('span','cup-behaviour-description',description));if(recommendation)button.append(h.node('span','cup-behaviour-recommended',recommendation));grid.append(button);choices.push(button);
  }
  const serviceCard=card('When to move the cup'),serviceList=h.node('div','cup-behaviour-services');serviceCard.append(serviceList);
  for(const [id,label]of services){
   const row=h.node('label','cup-behaviour-service'),text=h.node('span','cup-behaviour-service-copy'),input=h.node('input');input.type='checkbox';input.dataset.cupBehaviourService=id;input.setAttribute('aria-label','Hide cup during '+label.toLowerCase());text.append(h.node('strong','',label),h.node('small','',id==='hotWater'?'Keep visible by default, so the water pours into a cup.':'Move the cup out of the way while this service runs.'));row.append(text,input);serviceList.append(row);input.onchange=()=>change({services:{[id]:input.checked}},label+' cup behaviour');toggles.push(input);
  }
  h.note(serviceCard,'Checked means hide during that service. “Keep visible” overrides all four choices. The cup returns immediately if the machine disconnects or sleeps.');
  const timingCard=card('Animation pace'),timingGrid=h.node('div','cup-behaviour-speeds');timingCard.append(timingGrid);
  for(const [id,label]of speeds){const button=h.button(label,()=>change({speed:id},label+' animation'),'cup-behaviour-speed');button.dataset.cupBehaviourSpeed=id;timingGrid.append(button);timings.push(button);}
  h.note(timingCard,'Balanced is recommended. Reduced Motion hides and restores the cup instantly. The animation starts only when the machine confirms that a service is running.');
  const render=()=>{for(const button of choices)button.setAttribute('aria-pressed',String(button.dataset.cupBehaviourStyle===preferences.style));for(const input of toggles){input.checked=preferences.services[input.dataset.cupBehaviourService];input.disabled=preferences.style==='visible';}for(const button of timings){button.setAttribute('aria-pressed',String(button.dataset.cupBehaviourSpeed===preferences.speed));button.disabled=preferences.style==='visible';}};
  listeners.add(render);render();return()=>listeners.delete(render);
 };
 for(const event of ['servicechange','decaidgatewaychange','decaidpowerchange'])window.addEventListener(event,sync);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
 function dispose(){if(disposed)return;disposed=true;[...drivers].forEach(driver=>driver.dispose());listeners.clear();for(const event of ['servicechange','decaidgatewaychange','decaidpowerchange'])window.removeEventListener(event,sync);document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);}
 window.addEventListener('pagehide',dispose,{once:true});
 window.decaidCupBehaviour={attach,setPreferences,getState:()=>({preferences:copyPreferences(),cups:[...drivers].map(driver=>driver.getState())}),dispose};
})();
