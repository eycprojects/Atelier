(() => {
 'use strict';
 function reading(state){
  const connected=!!(state?.online&&state.machineId&&state.mode),level=state?.waterLevels;
  const valid=Number.isFinite(level?.currentLevel)&&level.currentLevel>=0&&Number.isFinite(level?.refillLevel)&&level.refillLevel>=0;
  const automatic=state?.machineInfo?.extra?.refillKit===true;
  const required=state?.mode==='needsWater'||state?.substate==='refillStopped'||(!automatic&&state?.mode==='refill');
  return{connected,valid:connected&&valid,current:valid?level.currentLevel:null,threshold:valid?level.refillLevel:null,low:connected&&(required||!automatic&&valid&&level.currentLevel<=level.refillLevel),recovered:connected&&valid&&!required&&(automatic||level.currentLevel>level.refillLevel+2)};
 }
 const volumes=[0,16,43,70,97,124,151,179,206,233,261,288,316,343,371,398,426,453,481,509,537,564,592,620,648,676,704,732,760,788,816,844,872,900,929,957,985,1013,1042,1070,1104,1138,1172,1207,1242,1277,1312,1347,1382,1417,1453,1488,1523,1559,1594,1630,1665,1701,1736,1772,1808,1843,1879,1915,1951,1986,2022,2058];
 function formatLevel(mm,unit){
  return unit==='ml'?'≈'+volumes[Math.min(volumes.length-1,Math.max(0,Math.floor(mm)))]+' ml':Number(mm.toFixed(1))+' mm';
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={reading};return;}
 if(!window.DECAID_NATIVE||!window.decaidGateway)return;
 const key='decaidplus:water-alert:v1',preferences={automatic:true,animation:true,autoDismiss:true,style:'tank',gauge:'glass'};
 const gauges=[['glass','Sight glass','Beside the machine'],['strip','Tank strip','Lower left of Brew'],['status','Status line','Under machine status']];
 const styles=[{id:'droplet',title:'Little Drop',note:'A bouncy water drop with soft ripples.',icon:'drop'},{id:'pour',title:'Tiny Pour',note:'A little jug tips and pours into a vessel.',icon:'pour'},{id:'tank',title:'Tank Buddy',note:'A tiny tank rocks with wavy water and bubbles.',icon:'tank'},{id:'detailed',title:'Detailed guide',note:'The original step-by-step refill guide.',icon:'guide'}];
 try{const saved=JSON.parse(localStorage.getItem(key));for(const name of Object.keys(preferences))if(typeof preferences[name]==='boolean'&&typeof saved?.[name]==='boolean')preferences[name]=saved[name];}catch{}
 try{const saved=JSON.parse(localStorage.getItem(key));if(styles.some(s=>s.id===saved?.style))preferences.style=saved.style;if(gauges.some(([id])=>id===saved?.gauge))preferences.gauge=saved.gauge;}catch{}
 const allowed=new Set(['idle','heating','preheating','needsWater','refill']),screen=window.decaidConcepts[0].screen,health=screen.querySelector('.machine-health'),reduced=matchMedia('(prefers-reduced-motion:reduce)'),listeners=new Set();
 const reader=document.createElement('button'),unitKey='decaidplus:water-unit:v1';
 reader.className='tank-reader tank-gauge';reader.type='button';reader.setAttribute('aria-haspopup','dialog');
 reader.innerHTML='<svg viewBox="0 0 18 22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M9 1C8 4 2 10 2 14a7 7 0 1 0 14 0C16 10 10 4 9 1Z"/><path d="M5 14q0 3 3 3"/></svg><span class="tank-track" aria-hidden="true"></span><span class="tank-value"></span>';
 function placeReader(){
  reader.dataset.gauge=preferences.gauge;
  screen.querySelector(preferences.gauge==='status'?'.machine-connection-zone':'.machine-column').append(reader);
 }
 placeReader();
 let unit='mm',lastReading='';
 try{if(localStorage.getItem(unitKey)==='ml')unit='ml';}catch{}
 function setUnit(value){unit=value;try{localStorage.setItem(unitKey,value);}catch{}sync();}
 function paintReader(data,warning){
  const key=[data.valid,data.current,data.threshold,warning,unit].join('/');
  if(key===lastReading)return;
  lastReading=key;
  const value=data.valid?formatLevel(data.current,unit):'—';
  reader.querySelector('.tank-value').textContent=value;
  reader.dataset.low=String(warning);reader.dataset.valid=String(data.valid);
  reader.setAttribute('aria-label',(warning?'Add water. ':'')+(data.valid?'Water level '+value+', refill mark '+formatLevel(data.threshold,unit):'Water level unavailable'));
  const percent=mm=>Math.min(100,mm*100/(volumes.length-1))+'%';
  reader.style.setProperty('--tank-level',data.valid?percent(data.current):'0%');
  reader.style.setProperty('--tank-mark',data.valid?percent(data.threshold):'0%');
 }
 reader.onclick=event=>{event.stopPropagation();if(isWarning()&&allowed.has(gateway().mode))show();else window.decaidSettings?.open('tank');};
 const dialog=makeDialog('Add Water','Top up the water tank with fresh filtered water.');dialog.classList.add('refill-alert');dialog.setAttribute('aria-labelledby','atelier-refill-title');dialog.querySelector('h3').id='atelier-refill-title';dialog.querySelector('.sheet-close').setAttribute('aria-label','Close Add Water');
 dialog.querySelector('.sheet-body').innerHTML=`<div class="refill-layout"><figure class="refill-figure"><svg viewBox="0 0 420 300" aria-hidden="true" focusable="false">
  <defs><clipPath id="atelier-refill-water-clip"><path d="M128 221h168l-7 45H135Z"/></clipPath></defs>
  <ellipse cx="204" cy="278" rx="150" ry="10" fill="currentColor" opacity=".06"/>
  <g class="refill-machine"><path d="M150 84q0-15 15-15h126q17 0 17 17v149H150Z" class="refill-body"/><path d="M150 126h109v105H150Z" fill="#282c30" stroke="#707574" stroke-width="1.2"/><path d="M159 45h105l-10 61H149Z" class="refill-tablet"/><path d="M164 52h90l-7 43h-91Z" fill="#080b0d"/><path d="M175 72h46m-49 11h28" stroke="currentColor" stroke-width="3" opacity=".55"/><path d="M134 128h55v31h-55q-12 0-12-15t12-16Z" class="refill-body"/><path d="M131 159 81 176" stroke="#b8935a" stroke-width="10" stroke-linecap="round"/><path d="M246 133q20-8 20 10v62" stroke="#aab1b2" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M136 228h157l-8 13H122Z" fill="#777f80"/><path d="M140 232h136" stroke="#b6bcba" stroke-width="2"/>
  <path class="refill-lever" d="M307 155v-22" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
  <path d="M147 243v27m147-27v27" stroke="#6e7777" stroke-width="7" stroke-linecap="round"/></g>
  <g class="refill-tank"><path d="M120 216h184l-11 55H130Z" fill="#d5dbd5" stroke="#eff1e9" stroke-width="2"/><path d="M128 221h168l-7 45H135Z" fill="#283839"/><g clip-path="url(#atelier-refill-water-clip)"><g class="refill-water-fill"><path class="refill-wave" d="M84 236q22-8 44 0t44 0 44 0 44 0 44 0 44 0v48H84Z" fill="currentColor" opacity=".8"/></g></g><path d="M127 218h170m-105 55h40" fill="none" stroke="#eff1e9" stroke-width="3" stroke-linecap="round"/></g>
  <g class="refill-jug"><path d="m299 109 46-10 13 59q-2 19-23 23t-28-10l-12-50-17-7Z" fill="#182123" stroke="currentColor" stroke-width="2.5"/><path d="M345 112q34-6 31 19t-23 28" fill="none" stroke="currentColor" stroke-width="5"/><path d="m305 135 35-8 6 30q-12 13-32 8Z" fill="currentColor" opacity=".22"/></g>
  <path class="refill-stream" d="M277 123q-30 53-72 112" stroke="currentColor" stroke-width="5" stroke-linecap="round" fill="none"/><circle class="refill-drop" cx="201" cy="241" r="4" fill="currentColor"/>
  <g class="refill-success" fill="none" stroke="#9ce7b4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="335" cy="222" r="25"/><path d="m323 222 8 8 17-18"/></g>
 </svg><figcaption>Refill guide</figcaption></figure>
 <div class="refill-copy"><span class="refill-preview-label" hidden>Preview · example level</span><div class="refill-live" role="status" aria-live="polite"><span class="refill-live-label">Water level</span><div><strong data-refill-level>—</strong><span>mm</span></div><small data-refill-threshold></small></div><p class="refill-status" role="status" data-refill-status></p>
 <ol class="refill-steps"><li>Lift the rear lever and slide the water tank forward.</li><li>Add fresh filtered water.</li><li>Lift the lever again and slide the tank back into place.</li></ol>
 <p class="refill-sensor-note">The popup clears when your machine confirms the water level.</p></div></div>
 <div class="refill-actions"><button type="button" class="settings-action" data-refill-settings>Water tank settings</button><button type="button" class="sheet-action refill-primary" data-refill-dismiss>Got it</button></div>`;
 const simple=document.createElement('div');simple.className='refill-simple';simple.innerHTML='<div class="refill-art"><span class="refill-art-fallback" aria-hidden="true">💧</span></div><p class="refill-simple-status" role="status" aria-live="polite"></p><span class="refill-simple-preview" hidden>Preview only</span><div class="refill-simple-actions"><button type="button" class="settings-action" data-refill-guide>Refill guide</button><button type="button" class="refill-primary" data-refill-later>Later</button></div>';dialog.append(simple);
 const artHost=simple.querySelector('.refill-art');let art=null,previewStyle=null;
 const currentStyle=()=>previewStyle||preferences.style;
 function paintArt(){const active=dialog.open&&currentStyle()!=='detailed'&&!document.hidden;if(active&&!art&&window.decaidCreateRefillArt){try{art=window.decaidCreateRefillArt(artHost);artHost.dataset.ready='true';}catch{artHost.dataset.unavailable='true';}}art?.update({style:currentStyle(),active,motion:preferences.animation&&!reduced.matches,resolved:resolved&&!preview});}
 const levelText=dialog.querySelector('[data-refill-level]'),thresholdText=dialog.querySelector('[data-refill-threshold]'),status=dialog.querySelector('[data-refill-status]'),dismiss=dialog.querySelector('[data-refill-dismiss]');
 let episode=false,acknowledged=false,preview=false,resolved=false,device=null,disposed=false,queueTimer=null,recoveryTimer=null,closeTimer=null,lastWarning=false,closeReason='dismiss',episodeNumber=0,shownEpisode=null,previewReturn=false;
 const gateway=()=>window.decaidGateway.getState();
 function isWarning(){return episode&&reading(gateway()).connected;}
 function close(reason='dismiss'){closeReason=reason;clearTimeout(closeTimer);closeTimer=null;if(dialog.open)dialog.close();}
 function paint(){
  const data=preview?{valid:true,current:10,threshold:15,connected:true}:reading(gateway());
  dialog.dataset.style=currentStyle();simple.querySelector('.refill-simple-status').textContent=resolved&&!preview?'All topped up. Thank you!':preview?'A little nudge when the tank runs low.':"I’ll notice when it’s filled.";simple.querySelector('.refill-simple-preview').hidden=!preview;simple.querySelector('[data-refill-later]').textContent=currentStyle()==='tank'?'OK':preview?'Close preview':resolved?'Done':'Later';
  dialog.dataset.motion=String(preferences.animation&&!reduced.matches&&!document.hidden);dialog.dataset.resolved=String(resolved&&!preview);dialog.querySelector('.refill-preview-label').hidden=!preview;
  const edition=window.decaidMachineEditions?.find(item=>item.id===window.decaidAppearance?.machineFinish);dialog.style.setProperty('--refill-machine',edition?.body||'#20262a');dialog.style.setProperty('--refill-hardware',edition?.body?'#e7ece5':'#343b40');
  const value=data.valid?data.current.toFixed(1):'—';if(levelText.textContent!==value)levelText.textContent=value;
  const threshold=data.valid?'Refill level · '+data.threshold.toFixed(1)+' mm':'Waiting for a live water-level reading';if(thresholdText.textContent!==threshold)thresholdText.textContent=threshold;
  const message=preview?'A demonstration only. No machine action is sent.':!data.connected?'Machine disconnected. Waiting for a live reading.':resolved?'Water level restored.':gateway().substate==='refillStopped'?'Refilling stopped because the tank needs water. Add water to continue.':data.valid?'Your tank is running low.':'Your machine is asking for water.';if(status.textContent!==message)status.textContent=message;
  dismiss.textContent=preview?'Close preview':resolved?'Done':'Got it';dialog.querySelector('.refill-sensor-note').textContent=preview?'The animation illustrates refilling. It is separate from the live sensor.':resolved?'The machine has confirmed the refill.':preferences.autoDismiss?'The popup clears when your machine confirms the water level.':'The level updates automatically. Close this guide when you’re done.';
  paintArt();listeners.forEach(fn=>fn());
 }
 function show(example=false,style=null){
  if(disposed)return false;if(example){const settings=document.querySelector('.atelier-settings');previewReturn=!!settings?.open;if(settings?.open)settings.close();}previewStyle=example&&styles.some(s=>s.id===style)?style:null;preview=example;resolved=false;closeReason='dismiss';shownEpisode=example?null:episodeNumber;paint();if(!dialog.open)dialog.showModal();paintArt();return true;
 }
 function mayPresent(){const state=gateway();return reading(state).connected&&allowed.has(state.mode)&&!state.pending&&!state.requestPending&&!window.decaidMaintenance?.getState().active&&!document.hidden&&!document.querySelector('dialog[open]');}
 function queue(){if(queueTimer||disposed||!episode||acknowledged||!preferences.automatic||dialog.open)return;queueTimer=setTimeout(()=>{queueTimer=null;if(episode&&!acknowledged&&preferences.automatic&&mayPresent())show();},180);}
 function recover(){
  recoveryTimer=null;if(!episode||!reading(gateway()).recovered)return;episode=false;acknowledged=false;resolved=true;paint();
  if(dialog.open&&!preview&&preferences.autoDismiss)closeTimer=setTimeout(()=>close('recovered'),reduced.matches?500:1500);
  window.decaidGateway.renderHardware();
 }
 function sync(){
  if(disposed)return;const state=gateway(),data=reading(state);
  if(state.machineId&&device!==state.machineId){device=state.machineId;episode=false;acknowledged=false;resolved=false;clearTimeout(recoveryTimer);recoveryTimer=null;if(dialog.open&&!preview)close('device');}
  if(data.low&&!episode){clearTimeout(closeTimer);closeTimer=null;episode=true;episodeNumber++;acknowledged=false;resolved=false;}
  if(episode&&data.recovered){if(!recoveryTimer)recoveryTimer=setTimeout(recover,1000);}else{clearTimeout(recoveryTimer);recoveryTimer=null;}
  if(dialog.open&&!preview&&(!data.connected||!allowed.has(state.mode)||window.decaidMaintenance?.getState().active))close('deferred');
  paint();const warning=isWarning();paintReader(data,warning);if(warning!==lastWarning){lastWarning=warning;queueMicrotask(()=>{if(!disposed)window.decaidGateway.renderHardware();});}
  queue();
 }
 dialog.querySelector('.sheet-close').onclick=()=>close();dismiss.onclick=()=>close();dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 dialog.addEventListener('close',()=>{if(dialog.open)return;const returnToSettings=preview&&previewReturn;previewReturn=false;if(closeReason==='dismiss'&&!preview&&episode&&shownEpisode===episodeNumber&&!resolved)acknowledged=true;preview=false;previewStyle=null;paintArt();clearTimeout(closeTimer);closeTimer=null;if(returnToSettings&&!disposed)window.decaidSettings?.open('tank');queue();});
 dialog.querySelector('[data-refill-settings]').onclick=()=>{close();window.decaidSettings?.open('tank');};
 simple.querySelector('[data-refill-later]').onclick=()=>close();simple.querySelector('[data-refill-guide]').onclick=()=>{previewStyle='detailed';paint();};
 const openFromCard=event=>{if(!isWarning()||!allowed.has(gateway().mode))return;if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;event.preventDefault();event.stopImmediatePropagation();show();};health.addEventListener('click',openFromCard,true);health.addEventListener('keydown',openFromCard,true);
 function setPreferences(patch){
  if(gauges.some(([id])=>id===patch.gauge)){preferences.gauge=patch.gauge;placeReader();}
  if(styles.some(s=>s.id===patch.style))preferences.style=patch.style;for(const name of Object.keys(preferences))if(typeof preferences[name]==='boolean'&&typeof patch[name]==='boolean')preferences[name]=patch[name];localStorage.setItem(key,JSON.stringify(preferences));sync();return{...preferences};}
 const additions=window.decaidSettingsAdditions||(window.decaidSettingsAdditions={});additions.tank=[...(Array.isArray(additions.tank)?additions.tank:additions.tank?[additions.tank]:[]),(panel,h)=>{
  const gaugeCard=h.node('section','settings-card tank-gauge-settings'),gaugeChoices=h.node('div','tank-gauge-choices');
  gaugeCard.append(h.node('h4','','Water gauge'),gaugeChoices);
  h.note(gaugeCard,'The gold mark is your refill warning. Tap the gauge on Brew to return here.');
  for(const [id,label,detail] of gauges){
   const choice=h.button('',()=>setPreferences({gauge:id}),'tank-gauge-choice'),sample=h.node('span','tank-gauge');
   sample.dataset.gauge=id;sample.dataset.valid='true';sample.setAttribute('aria-hidden','true');sample.innerHTML=reader.innerHTML;
   sample.querySelector('.tank-value').textContent='52 mm';choice.dataset.tankChoice=id;
   const frame=h.node('span','tank-gauge-sample');frame.append(sample);
   choice.append(frame,h.node('strong','',label),h.node('small','',detail));gaugeChoices.append(choice);
  }
  panel.querySelector('.settings-card')?.before(gaugeCard);
  const card=h.node('section','settings-card refill-preferences'),inputs=new Map(),choices=new Map();card.append(h.node('h4','','Add Water popup'));h.note(card,'Uses the connected machine’s refill threshold. Dismissing the popup keeps the machine-card reminder visible.');
  const grid=h.node('div','refill-style-grid');
  const icons={drop:'<path d="M32 8C28 20 17 28 17 39a15 15 0 0 0 30 0C47 28 36 20 32 8Z"/><circle cx="27" cy="38" r="1.5"/><circle cx="37" cy="38" r="1.5"/><path d="M28 44q4 4 8 0"/>',pour:'<path d="m29 13 22 7-8 29-22-7 6-20-8-8Z"/><path d="M50 23q16 5 9 16l-12-3M21 33 10 48m-4 2h20v9H6"/>',tank:'<rect x="9" y="15" width="46" height="38" rx="7"/><path d="M10 35q11-7 22 0t22 0M25 44q7 6 14 0"/><circle cx="25" cy="29" r="1.5"/><circle cx="39" cy="29" r="1.5"/>',guide:'<rect x="12" y="9" width="40" height="47" rx="6"/><path d="M21 23h22M21 33h22M21 43h15"/>'};
  for(const item of styles){const tile=h.node('div','refill-style-tile'),choose=h.button('',()=>setPreferences({style:item.id}),'refill-style-choice');choose.dataset.refillStyle=item.id;choose.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+icons[item.icon]+'</svg><strong>'+item.title+'</strong><small>'+item.note+'</small>';choose.setAttribute('aria-label',item.title);tile.append(choose,h.button('Preview',()=>show(true,item.id),'settings-action refill-style-preview'));grid.append(tile);choices.set(item.id,choose);}card.append(grid);
  for(const [name,title,note]of [['automatic','Show automatically','Once per low-water episode, after any active operation or open dialog.'],['animation','Animate the refill guide','Playful 3D motion or the detailed refill guide.'],['autoDismiss','Close after the water level recovers','A brief confirmation appears before returning to the main screen.']]){const label=h.node('label','refill-setting'),input=h.node('input'),copy=h.node('span');input.type='checkbox';input.checked=preferences[name];input.setAttribute('aria-label',title);copy.append(h.node('strong','',title),h.node('small','',note));label.append(input,copy);input.onchange=()=>setPreferences({[name]:input.checked});inputs.set(name,input);card.append(label);}
  card.append(h.button('Preview Add Water',()=>show(true),'settings-action'));panel.append(card);const update=()=>{for(const button of gaugeChoices.children)button.setAttribute('aria-pressed',String(button.dataset.tankChoice===preferences.gauge));for(const[name,input]of inputs)input.checked=preferences[name];for(const[id,button]of choices)button.setAttribute('aria-pressed',String(preferences.style===id));};update();listeners.add(update);return()=>listeners.delete(update);
 }];
 const observer=new MutationObserver(()=>queue());observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 window.addEventListener('decaidrefillartready',paintArt);
 const visible=()=>{paint();if(!document.hidden)sync();};window.addEventListener('decaidgatewaychange',sync);window.addEventListener('decaidmaintenancechange',sync);window.addEventListener('appearancechange',paint);document.addEventListener('visibilitychange',visible);reduced.addEventListener('change',paint);
 window.decaidWaterAlert={reading,formatLevel,setUnit,getState:()=>({low:isWarning(),episode,acknowledged,open:dialog.open,preview,resolved,preferences:{...preferences}}),open:()=>isWarning()?show():false,preview:style=>show(true,style),close:()=>close(),setPreferences};sync();
 window.addEventListener('pagehide',()=>{disposed=true;for(const timer of [queueTimer,recoveryTimer,closeTimer])clearTimeout(timer);observer.disconnect();listeners.clear();health.removeEventListener('click',openFromCard,true);health.removeEventListener('keydown',openFromCard,true);window.removeEventListener('decaidgatewaychange',sync);window.removeEventListener('decaidmaintenancechange',sync);window.removeEventListener('appearancechange',paint);document.removeEventListener('visibilitychange',visible);reduced.removeEventListener('change',paint);window.removeEventListener('decaidrefillartready',paintArt);art?.dispose();dialog.remove();},{once:true});
})();
