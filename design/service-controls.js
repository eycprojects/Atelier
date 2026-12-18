(() => {
 const controllers=window.decaidConcepts||[];
 if(!controllers.length||window.decaidService)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const operationNames={flush:'Flushing group',steam:'Steaming',steamRinse:'Purging steam wand',hotWater:'Dispensing hot water'};
 const startLabels={flush:'Start flushing',steam:'Start steam',steamRinse:'Start steam purge',hotWater:'Start hot water'};
 const stopLabels={flush:'Stop flushing',steam:'Stop steam',steamRinse:'Stop purge',hotWater:'Stop hot water'};
 const shortNames={flush:'flush',steam:'steam',steamRinse:'steam purge',hotWater:'hot water'};
 let mode=null,owner=null,started=0,timer=null,lastPhase=null;
 const snapshots=new Map();
 const style=document.createElement('style');
 style.textContent=`
 .screen .controls.has-service-actions{--service-main-width:205px;grid-template-columns:minmax(0,1fr) calc(var(--service-main-width) + 212px)}
 .brew-actions{display:grid;--service-count:3;grid-template-columns:repeat(var(--service-count),56px) 12px minmax(0,1fr);gap:8px;align-items:center;min-width:0}
 .brew-actions>.primary{grid-column:calc(var(--service-count) + 2);width:100%;justify-self:stretch}
 html[data-brew-style=round] .screen .controls.has-service-actions{--service-main-width:96px}
 html[data-brew-style=compact] .screen .controls.has-service-actions{--service-main-width:150px}
 .service-button{display:grid;place-items:center;width:56px;height:60px;min-width:56px;border:1px solid #3b4142;border-radius:17px;background:#111718;color:#bccbd0;cursor:pointer;position:relative;transition:background .16s,border-color .16s,transform .16s}
 .service-button svg{width:29px;height:29px;pointer-events:none;overflow:visible}
 .service-button.purge-button{display:flex;flex-direction:column;justify-content:center;gap:1px}
 .service-button.purge-button svg{width:26px;height:26px}
 .service-button.purge-button small{font-size:11px;line-height:1.1;letter-spacing:.2px;pointer-events:none}
 .service-button[aria-pressed=true] .purge-jet{animation:purge-jet .8s ease-out infinite;transform-box:fill-box;transform-origin:top}
 .service-button[aria-pressed=true] .purge-jet:nth-of-type(2){animation-delay:-.27s}.service-button[aria-pressed=true] .purge-jet:nth-of-type(3){animation-delay:-.54s}
 .service-button:hover:enabled{background:#24251f;border-color:#b9a681;color:#f0dfc0}
 .service-button[aria-pressed=true]{background:#2a251b;border-color:#d9bf8c;color:#f3dba9;box-shadow:inset 0 1px 0 #fff1}
 .service-button[aria-pressed=true] .flush-drop{animation:flush-drop 1.15s cubic-bezier(.35,0,.5,1) infinite;transform-box:fill-box;transform-origin:center}
 .service-button[aria-pressed=true] .flush-head{animation:flush-head 2.3s ease-in-out infinite}
 .service-button[aria-pressed=true] .steam-jet{animation:steam-jet 1.6s ease-in-out infinite;transform-box:fill-box;transform-origin:bottom}
 .service-button[aria-pressed=true] .steam-jet:nth-child(2){animation-delay:-.45s}.service-button[aria-pressed=true] .steam-jet:nth-child(3){animation-delay:-.9s}
 .service-button[aria-pressed=true] .steam-cloud{animation:steam-cloud 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
 .service-button[hidden]{display:none!important}
 .service-button[aria-pressed=true] .water-drop{animation:steam-cloud 1.7s ease-in-out infinite;transform-origin:center}
 .service-button[aria-pressed=true] .water-wave{animation:flush-head 1.4s ease-in-out infinite}
 .service-button:disabled{opacity:.3;cursor:default}
 .screen .primary.service-active{border-color:#d9bf8c;background:#27251f;color:#f8edda}
 .screen .primary.service-active:before{width:0!important}
 .service-announcement{position:absolute;width:1px;height:1px;padding:0;margin:-1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap;border:0}
 @keyframes flush-drop{0%{opacity:0;transform:translateY(-2px) scale(.8)}25%{opacity:1;transform:translateY(-.5px) scale(1)}75%{opacity:1}100%{opacity:0;transform:translateY(3px) scale(.85)}}
 @keyframes flush-head{0%,100%{opacity:.7}50%{opacity:1}}
 @keyframes steam-jet{0%,100%{opacity:.55;transform:translateY(1px) scaleY(.8)}50%{opacity:1;transform:translateY(-1px) scaleY(1)}}
 @keyframes steam-cloud{0%,100%{opacity:.7;transform:scale(.96)}50%{opacity:1;transform:scale(1.025)}}
 @keyframes purge-jet{0%{opacity:.2;transform:translateY(-1px) scaleY(.6)}35%{opacity:1}100%{opacity:.15;transform:translateY(3px) scaleY(1.1)}}
 @media(max-width:520px){html[data-brew-style] .screen .controls.has-service-actions,.screen .controls.has-service-actions{grid-template-columns:1fr}.brew-actions{width:100%;grid-template-columns:repeat(var(--service-count),minmax(0,1fr))}.brew-actions>.primary{grid-column:1/-1}.brew-actions>.service-button{width:100%}}
 @media(prefers-reduced-motion:reduce){.service-button[aria-pressed=true] svg *{animation:none!important}}
 `;
 document.head.append(style);
 const live=document.createElement('div');live.className='service-announcement';live.setAttribute('role','status');document.body.append(live);
 const elapsed=()=>mode?Math.max(0,(performance.now()-started)/1000):0;
 const phase=()=>mode==='steam'&&elapsed()<1.5?'Preparing steam':operationNames[mode]||'Idle';
 const getState=()=>({mode,screenOption:owner?.screen.dataset.option||null,elapsed:elapsed(),phase:phase()});
 const machineReady=()=>window.decaidHardware?.getState().machine==='ready';
 const brewing=()=>controllers.some(c=>c.getState().running);
 const clock=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
 function announce(message){live.textContent=message;}
 function emit(reason){const detail={...getState(),reason};document.dispatchEvent(new CustomEvent('servicechange',{detail}));window.dispatchEvent(new CustomEvent('servicechange',{detail}));}
 function press(button){if(reduced.matches)return;button.animate([{transform:'scale(.94)'},{transform:'scale(1.035)'},{transform:'scale(1)'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});}
 function render(){
  if(mode&&(!machineReady()||brewing())){stop(!machineReady()?'machine-not-ready':'brew-started');return;}
  const active=Boolean(mode),ready=machineReady(),isBrewing=brewing(),native=window.decaidGateway?.getState(),commandPending=native&&(native.pending>0||native.requestPending),maintenance=!!window.decaidMaintenance?.getState().active,nativeLocked=!!native&&(!native.online||commandPending||maintenance||!['idle','sleeping',undefined].includes(native.mode));
  const available=native?native.online&&native.machineId&&(active?native.mode===mode:native.ready):ready;
  controllers.forEach(controller=>{
   const screen=controller.screen,button=screen.querySelector('[data-brew]'),state=controller.getState();
   screen.querySelectorAll('[data-service]').forEach(aux=>{
    const selected=mode===aux.dataset.service;
    // A live Steam snapshot can beat the HTTP response. Let the same icon
    // send Stop immediately, while still blocking duplicate starts and stops.
    const stopSteam=selected&&mode==='steam'&&!native?.requestPending;
    const disabled=maintenance||!available||isBrewing||(active&&!selected)||(!!commandPending&&!stopSteam);if(aux.disabled!==disabled)aux.disabled=disabled;
    if(aux.getAttribute('aria-pressed')!==String(selected))aux.setAttribute('aria-pressed',String(selected));
    const label=selected?stopLabels[mode]:startLabels[aux.dataset.service];if(aux.getAttribute('aria-label')!==label)aux.setAttribute('aria-label',label);if(aux.title!==label)aux.title=label;
   });
   screen.querySelectorAll('.favourite-profile,.profile-trigger,.favourite-heading button,.target-range,[data-adjust]').forEach(control=>{const disabled=active||state.running||nativeLocked;if(control.disabled!==disabled)control.disabled=disabled;});
   screen.querySelector('.yield-control')?.classList.toggle('locked',active||state.running);
   screen.classList.toggle('service-running',active);
   if(!active)return;
   screen.dataset.serviceMode=mode;
   button.disabled=maintenance;button.classList.add('running','service-active');
   button.querySelector('span').textContent=stopLabels[mode];button.setAttribute('aria-label',stopLabels[mode]);
   const status=screen.querySelector('[data-status]');status.setAttribute('aria-live','off');status.textContent='Simulated '+shortNames[mode]+' · '+phase()+' · '+clock(elapsed())+' elapsed';
   const stateLabel=screen.querySelector('.recipe [data-state]');if(stateLabel)stateLabel.textContent=phase();
  });
 }
 function start(next,screenOption){
  if(!['flush','steam','hotWater','steamRinse'].includes(next)||!machineReady()||brewing()||(mode&&mode!==next))return false;
  const controller=typeof screenOption==='string'?controllers.find(c=>c.screen.dataset.option===screenOption):screenOption?.screen?screenOption:controllers.find(c=>c.screen.offsetWidth&&c.screen.offsetHeight)||controllers[0];
  if(!controller)return false;
  if(mode===next){stop('manual');return true;}
  if(!mode)controllers.forEach(c=>{
   const button=c.screen.querySelector('[data-brew]'),status=c.screen.querySelector('[data-status]');
   snapshots.set(c.screen,{label:button.querySelector('span').textContent,ariaLabel:button.getAttribute('aria-label'),status:status.textContent,statusLive:status.getAttribute('aria-live')});
  });
  clearInterval(timer);mode=next;owner=controller;started=performance.now();lastPhase=phase();
  render();emit('start');announce('Simulated '+shortNames[mode]+' started');
  timer=setInterval(()=>{render();if(mode&&phase()!==lastPhase){lastPhase=phase();announce(lastPhase);}},250);
  return true;
 }
 function stop(reason='manual'){
  if(!mode)return false;
  const previous={mode,elapsed:elapsed()};clearInterval(timer);timer=null;mode=null;owner=null;started=0;lastPhase=null;
  controllers.forEach(c=>{
   const screen=c.screen,button=screen.querySelector('[data-brew]'),status=screen.querySelector('[data-status]'),saved=snapshots.get(screen);
   screen.classList.remove('service-running');delete screen.dataset.serviceMode;button.classList.remove('service-active');
   if(!c.getState().running)button.classList.remove('running');
   if(saved){button.querySelector('span').textContent=saved.label;status.textContent=saved.status;if(saved.ariaLabel===null)button.removeAttribute('aria-label');else button.setAttribute('aria-label',saved.ariaLabel);if(saved.statusLive===null)status.removeAttribute('aria-live');else status.setAttribute('aria-live',saved.statusLive);}
  });
  snapshots.clear();
  if(typeof renderHardware==='function')renderHardware();
  render();emit(reason);
  if(reason!=='pagehide')announce(operationNames[previous.mode]+' stopped after '+clock(previous.elapsed));
  return true;
 }
 const icons={
  flush:'<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><g class="flush-head" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.5 6.7 7.2C7.2 4.5 20.8 4.5 21.3 7.2L22 12.5Q22 14 20.5 14H7.5Q6 14 6 12.5Z"/><path d="M8 17h12"/></g><path class="flush-drop" d="M14 19c-1.2 1.9-2.8 3.6-2.8 5.1a2.8 2.8 0 0 0 5.6 0C16.8 22.6 15.2 20.9 14 19Z" fill="currentColor"/></svg>',
  steam:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="steam-jet" d="m9.5 5-2 9"/><path class="steam-jet" d="M14 4.5v12"/><path class="steam-jet" d="m18.5 5 2 9"/><path class="steam-cloud" d="M4.2 14.2C1.8 18.4 5.5 22.2 9.5 20.2 10 25.4 18 25.4 18.5 20.2 22.5 22.2 26.2 18.4 23.8 14.2"/></svg>',
  hotWater:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="water-drop" d="M14 3C11 7 7 10 7 14a7 7 0 0 0 14 0c0-4-4-7-7-11Z"/><path class="water-wave" d="M4 23q2.5-3 5 0t5 0 5 0 5 0M10 14a4 4 0 0 0 4 4"/></svg>',
  steamRinse:'<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 3v5a4 4 0 0 1-4 4h-5v3M8 15h6"/><path class="purge-jet" d="m7 19-2 4"/><path class="purge-jet" d="M11 19v6"/><path class="purge-jet" d="m15 19 2 4"/></svg><small aria-hidden="true">Purge</small>'
 };
 controllers.forEach(controller=>{
  const screen=controller.screen,primary=screen.querySelector('[data-brew]'),controls=primary.parentElement;
  const actions=document.createElement('div');actions.className='brew-actions';actions.setAttribute('role','group');actions.setAttribute('aria-label','Machine actions');primary.before(actions);controls.classList.add('has-service-actions');
  for(const name of ['flush','steam','hotWater','steamRinse']){const button=document.createElement('button');button.type='button';button.className='service-button'+(name==='steamRinse'?' purge-button':'');button.dataset.service=name;button.hidden=name==='steamRinse';button.setAttribute('aria-pressed','false');button.innerHTML=icons[name];button.addEventListener('click',()=>{if(start(name,controller))press(button);});actions.append(button);}
  actions.append(primary);
  primary.addEventListener('click',event=>{if(!mode)return;event.preventDefault();event.stopImmediatePropagation();stop('manual');press(primary);},{capture:true});
  screen.addEventListener('telemetry',render);
 });
 window.decaidService={isActive:()=>Boolean(mode),getState,render,start,stop};
 window.addEventListener('pagehide',()=>stop('pagehide'));
 render();
})();
