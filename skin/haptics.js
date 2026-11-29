(() => {
 'use strict';
 if(window.decaidHaptics)return;
 const key='decaidplus:haptics:v1';
 const strengths=[['light','Light',8,'A tiny tap'],['medium','Medium',16,'A clear tap'],['firm','Firm',28,'A longer tap']];
 const areas=[['yield','Yield adjustments','The target bar and its − / + buttons.',true],['services','Service buttons','Flush, Steam, Hot water, Purge, and their Stop button.',true],['favourites','Favourite recipes','Selecting one of your favourite recipe buttons.',true],['brew','Start / stop brewing','The main button when making espresso.',false],['cups','Cup collection','Cup choices, navigation and editing.',false],['settings','Settings controls','Options, switches, sliders and Save buttons.',false],['general','Other buttons','Navigation, profiles, sleep and 3D controls.',false]];
 const defaults={enabled:true,strength:'light',areas:Object.fromEntries(areas.map(([id,,,enabled])=>[id,enabled]))};
 const listeners=new Set(),rangeValues=new WeakMap();let disposed=false,lastPulse=-Infinity,lastResult='untested';
 function normalize(value={}){return{enabled:typeof value?.enabled==='boolean'?value.enabled:defaults.enabled,strength:strengths.some(([id])=>id===value?.strength)?value.strength:defaults.strength,areas:Object.fromEntries(areas.map(([id])=>[id,typeof value?.areas?.[id]==='boolean'?value.areas[id]:defaults.areas[id]]))};}
 let preferences;try{preferences=normalize(JSON.parse(localStorage.getItem(key)||'{}'));}catch{preferences=normalize();}
 const copy=()=>({...preferences,areas:{...preferences.areas}}),available=()=>typeof navigator.vibrate==='function';
 const nativeAndroid=()=>/Android/i.test(navigator.userAgent)&&(/\bwv\b/.test(navigator.userAgent)||!!window.flutter_inappwebview);
 function emit(){listeners.forEach(fn=>fn());window.dispatchEvent(new CustomEvent('decaidhapticschange',{detail:getState()}));}
 function update(patch={}){const next=normalize({...preferences,...patch,areas:{...preferences.areas,...patch.areas}});localStorage.setItem(key,JSON.stringify(next));preferences=next;emit();return getState();}
 function getState(){return{preferences:copy(),capability:{apiAvailable:available(),amplitudeControl:false,nativeAndroid:nativeAndroid()},lastResult};}
 function usable(element){return !!element?.isConnected&&!document.hidden&&!element.matches(':disabled,[aria-disabled="true"]')&&!element.closest('[inert],[aria-disabled="true"]')&&!!element.getClientRects().length;}
 function real(event){return event instanceof Event&&event.isTrusted&&!event.defaultPrevented;}
 function pulse(area,event,{test=false,strength=preferences.strength}={}){
  if(disposed||!real(event)||document.hidden||(!test&&(!preferences.enabled||!preferences.areas[area])))return false;
  if(!available()){if(test){lastResult='unavailable';emit();}return false;}
  const now=performance.now();if(now-lastPulse<55)return false;
  lastPulse=now;
  try{const accepted=navigator.vibrate(strengths.find(([id])=>id===strength)?.[2]||8);lastResult=accepted?'accepted':'blocked';}
  catch{lastResult='blocked';}
  if(test)emit();return lastResult==='accepted';
 }
 function classify(element){
  if(element.closest('.cup-picker,.cup-editor,.cup-collection-grid'))return'cups';
  if(element.closest('.atelier-settings,.profile-editor,.font-picker-menu,.atelier-colour-wheel'))return'settings';
  if(element.matches('.target-range,[data-adjust]'))return'yield';
  if(element.matches('[data-service]'))return'services';
  if(element.matches('[data-brew]'))return window.decaidService?.isActive?.()||['flush','steam','hotWater','steamRinse'].includes(window.decaidGateway?.getState?.().mode)?'services':'brew';
  if(element.matches('.favourite-profile'))return'favourites';
  return'general';
 }
 function click(event){
  if(!real(event))return;
  const element=event.target.closest?.('button,[role="button"],summary,a[href]');
  if(!usable(element)||element.closest('[data-haptic-test],.haptics-strengths')||element.querySelector('input[type="checkbox"],input[type="radio"]'))return;
  if(element.matches('.favourite-profile')&&document.documentElement.classList.contains('favourites-sort-active'))return;
  if(element.matches('[data-adjust]')){const range=element.closest('.screen')?.querySelector('.target-range');if(range&&((Number(element.dataset.adjust)>0&&Number(range.value)>=Number(range.max))||(Number(element.dataset.adjust)<0&&Number(range.value)<=Number(range.min))))return;}
  pulse(classify(element),event);
 }
 function input(event){
  const element=event.target;if(!real(event)||!usable(element)||!element.matches('input[type="range"]'))return;
  const value=element.matches('.target-range')?Math.round(Number(element.value)):element.value;
  if(rangeValues.get(element)===value)return;rangeValues.set(element,value);pulse(classify(element),event);
 }
 function change(event){const element=event.target;if(real(event)&&usable(element)&&element.matches('select,input[type="checkbox"],input[type="radio"],input[type="color"]'))pulse(classify(element),event);}
 function startRange(event){const element=event.target;if(real(event)&&element.matches?.('input[type="range"]'))rangeValues.set(element,element.matches('.target-range')?Math.round(Number(element.value)):element.value);}
 const extensions=window.decaidSettingsExtensions||(window.decaidSettingsExtensions={});
 extensions.haptics=(panel,h)=>{
  h.note(panel,'A little tactile feedback where it helps. Visual press feedback works independently, including when haptics are off.');
  const result=h.node('p','settings-result haptics-result');result.setAttribute('role','status');result.setAttribute('aria-live','polite');
  const card=title=>{const box=h.node('section','settings-card haptics-card');box.append(h.node('h4','',title));panel.append(box);return box;};
  const main=card('Touch feedback'),master=h.node('label','haptics-toggle'),masterCopy=h.node('span','haptics-copy'),masterInput=h.node('input');masterInput.type='checkbox';masterInput.dataset.hapticsEnabled='';masterCopy.append(h.node('strong','','Enable haptics'),h.node('small','','Turn all tactile feedback on or off.'));master.append(masterCopy,masterInput);main.append(master);
  const capability=h.node('p','haptics-capability');main.append(capability);
  const hostNote=h.node('p','haptics-host-note','Decaid 0.9.1 on your tablet does not include Android vibration permission. A skin cannot add that permission. These preferences are ready for a supporting browser or a host update; visual feedback already works.');main.append(hostNote);
  const feel=card('Strength'),strengthRow=h.node('div','haptics-strengths');feel.append(strengthRow);h.note(feel,'Tap a strength to select it and try a pulse. Light, Medium and Firm change pulse length, not motor amplitude. The browser does not expose amplitude control; the feel also depends on the tablet.');
  const buttons=[];
  for(const [id,label,duration,description]of strengths){const button=h.button('',event=>{save({strength:id},label+' selected');if(real(event)&&usable(button))pulse('settings',event,{test:true,strength:id});},'haptics-strength');button.dataset.hapticsStrength=id;button.setAttribute('aria-label',label+' haptics');const sample=h.node('span','haptics-strength-sample');sample.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)sample.append(h.node('i'));button.append(sample,h.node('strong','',label),h.node('span','',description),h.node('small','',duration+' ms'));strengthRow.append(button);buttons.push(button);}
  const test=h.button('Test haptics',event=>{if(!preferences.enabled){result.textContent='Turn on haptics to test a pulse.';return;}pulse('settings',event,{test:true});showResult();},'settings-action haptics-test');test.dataset.hapticTest='';feel.append(test,result);
  const choices=card('Where to feel it'),actions=h.node('div','haptics-area-actions'),recommended=h.button('Recommended',()=>save({areas:defaults.areas},'Yield, service buttons and favourite recipes enabled'),'settings-action'),all=h.button('All areas',()=>save({areas:Object.fromEntries(areas.map(([id])=>[id,true]))},'All areas enabled'),'settings-action');actions.append(recommended,all);choices.append(actions);
  const grid=h.node('div','haptics-areas');choices.append(grid);const toggles=[];
  for(const [id,label,description]of areas){const row=h.node('label','haptics-toggle'),text=h.node('span','haptics-copy'),checkbox=h.node('input');checkbox.type='checkbox';checkbox.dataset.hapticsArea=id;text.append(h.node('strong','',label),h.node('small','',description));row.append(text,checkbox);grid.append(row);checkbox.onchange=()=>save({areas:{[id]:checkbox.checked}},label+(checkbox.checked?' enabled':' disabled'));toggles.push(checkbox);}
  h.note(choices,'Only deliberate taps and adjustments trigger a pulse. Loading screens, telemetry updates and animation previews stay silent. Reduced Motion changes visual animation independently.');
  function save(patch,message){try{update(patch);result.classList.remove('is-error');result.textContent=message;}catch{result.classList.add('is-error');result.textContent='Could not save haptics on this tablet. Try again.';render();}}
  function showResult(){result.classList.toggle('is-error',lastResult==='blocked');result.textContent=lastResult==='accepted'?(nativeAndroid()?'Pulse request accepted by the WebView. This does not confirm vibration; Decaid 0.9.1 lacks the required permission.':'Pulse request accepted. If you did not feel it, the device or browser may not permit vibration.'):lastResult==='blocked'?'This device or browser did not allow the pulse. Visual feedback is still available.':'Vibration is unavailable in this browser. Visual feedback is still available.';}
  function render(){masterInput.checked=preferences.enabled;capability.textContent=available()?'Vibration API detected · physical support is unconfirmed':'Vibration API unavailable in this browser';buttons.forEach(button=>{button.setAttribute('aria-pressed',String(button.dataset.hapticsStrength===preferences.strength));button.disabled=!preferences.enabled;});test.disabled=!preferences.enabled;toggles.forEach(input=>{input.checked=preferences.areas[input.dataset.hapticsArea];input.disabled=!preferences.enabled;});}
  masterInput.onchange=()=>save({enabled:masterInput.checked},masterInput.checked?'Haptics enabled':'Haptics off');listeners.add(render);render();return()=>listeners.delete(render);
 };
 document.addEventListener('click',click,true);document.addEventListener('input',input,true);document.addEventListener('change',change,true);document.addEventListener('pointerdown',startRange,true);document.addEventListener('keydown',startRange,true);
 function dispose(){if(disposed)return;disposed=true;document.removeEventListener('click',click,true);document.removeEventListener('input',input,true);document.removeEventListener('change',change,true);document.removeEventListener('pointerdown',startRange,true);document.removeEventListener('keydown',startRange,true);listeners.clear();}
 window.addEventListener('pagehide',dispose,{once:true});window.decaidHaptics={getState,setPreferences:update,dispose};
})();
