(() => {
 'use strict';
 if (!window.DECAID_NATIVE || window.decaidMaintenance) return;
 const definitions = {
  clean: {title:'Clean the group head', action:'Start cleaning', state:'cleaning', description:'Backflush the group head using the machine’s cleaning cycle.', preparation:['Fit a blind basket in the portafilter.','Prepare the cleaner and rinse steps for your machine, then lock the portafilter in place.','Check the water tank and drip tray before starting.'], labels:['Starting','Filling','Soak','Flush']},
  descale: {title:'Descale the machine', action:'Start descaling', state:'descaling', description:'A guided descaling cycle with steam-boiler cooldown.', preparation:['Prepare the machine and descaling solution using Decent’s instructions.','Position containers under the group head and steam wand.','Atelier will turn off steam heating and wait for the boiler to reach 60°C before starting.'], labels:['Starting','Descaling','Steam']},
  transport: {title:'Prepare for transport', action:'Start transport mode', state:'airPurge', description:'Remove remaining water before packing the machine.', preparation:['Prepare your machine for transport and place containers under the outlets.','Let the machine remove the remaining water.','Turn the machine off once it is out of water, then pack it for transport.'], labels:['Starting','Removing water','Ready to pack']}
 };
 const activePhases = new Set(['waking','preparing','cooling','waiting','running','stopping','restoring']);
  const recoveryKey = 'decaidplus:maintenance-steam:v1',screenLockKey='decaidplus:firmware-screen-lock:v1';
 const views = new Set();
 let api = null, disposed = false, timer = null, lastTick = performance.now(), emitting = false, preparationTask = Promise.resolve(), restoreTask = null, firmwarePoll = null, pollInFlight = false, wakeLock = null, streamAbort = null;
 let recovery = null,deferredFinish=null,hostWakeOwned=false,displayTransition=Promise.resolve();
 try {hostWakeOwned=localStorage.getItem(screenLockKey)==='true';}catch{}
 try { const saved=JSON.parse(localStorage.getItem(recoveryKey)); if(saved && Number.isFinite(saved.targetTemperature) && Number.isFinite(saved.duration)) recovery=saved; } catch {}
 const procedure = {id:null,phase:'idle',milestone:-1,entered:false,stale:false,waited:0,message:'',token:0,deadline:0,heaterOwned:false,cancelled:false};
 const firmware = {active:false,phase:'idle',percent:null,message:'',stage:null,cause:null,catalog:null,loading:false,external:false,source:null,cancelRequested:false,startedAt:0,lastEvent:0,terminal:false};
 const machine = () => window.decaidGateway?.getState() || {};
 const mode = () => { const s=machine(); return s.online && s.machine ? s.reportedMode || s.mode || null : null; };
 const identity = () => machine().machineId || machine().machine || null;
 function bindAPI(shared){if(!api)api=new DecaidClient(shared.base,shared.fetcher);}
 const procedureActive = () => activePhases.has(procedure.phase);
 const state = () => ({active:firmware.active || procedureActive(),kind:firmware.active?'firmware':procedureActive()?procedure.id:null,phase:firmware.active?firmware.phase:procedure.phase,procedure:{...procedure},firmware:{active:firmware.active,phase:firmware.phase,percent:firmware.percent,external:firmware.external},steamRecovery:!!recovery});
 function saveRecovery(value) { recovery=value; try { if(value)localStorage.setItem(recoveryKey,JSON.stringify(value));else localStorage.removeItem(recoveryKey); } catch {} }
 function paint() { for(const render of views) render(); }
 function emit() { if(disposed)return;paint();if(emitting)return;emitting=true;window.dispatchEvent(new CustomEvent('decaidmaintenancechange',{detail:state()}));emitting=false; }
 function startReason(id) {
  const s=machine(),current=mode();
  if(!s.online || !s.machine || !current)return 'Connect a machine and wait for its current status.';
  if(firmware.active)return 'Wait for the firmware update to finish.';
  if(procedureActive())return 'Finish the current maintenance cycle first.';
  if(recovery && id==='descale')return 'Restore the previous steam settings before another descaling cycle.';
  if(current==='needsWater')return 'The machine needs water. Resolve its water warning before starting.';
  if(s.pending || s.requestPending)return 'Wait for the machine to confirm its current request.';
  if(!['idle','sleeping'].includes(current) || current==='idle' && s.substate && s.substate!=='idle')return 'Wait until the machine is ready or sleeping.';
  return '';
 }
 async function requestState(value) { return api.request('/api/v1/machine/state/'+value,'PUT'); }
 async function waitFor(test,token,deadline,message) {
  while(!disposed && token===procedure.token) {
   if(test())return;
   if(Date.now()>deadline)throw Error(message);
   await new Promise(resolve=>setTimeout(resolve,200));
  }
 }
 async function restoreSteam() {
  if(!recovery)return;
  if(restoreTask)return restoreTask;
  restoreTask=(async()=>{
   if(!machine().online || !identity() || recovery.machine!==identity())throw Error('Reconnect the same machine to restore its previous steam settings.');
   if(!['idle','sleeping'].includes(mode()))throw Error('Wait until the machine cycle has stopped before restoring steam settings.');
   const current=(await api.request('/api/v1/workflow'))?.steamSettings;
   if(!current || !Number.isFinite(current.targetTemperature) || !Number.isFinite(current.duration))throw Error('Could not read the current steam settings. Use Restore steam settings to try again.');
   // Restore only the fields this procedure changed; do not undo a later user change.
   if(!['idle','sleeping'].includes(mode())||recovery.machine!==identity())throw Error('The machine state changed. Wait until it is ready to restore steam settings.');
   if(current.targetTemperature===0 && current.duration===0)await api.request('/api/v1/workflow','PUT',{steamSettings:{targetTemperature:recovery.targetTemperature,duration:recovery.duration}});
   saveRecovery(null);procedure.heaterOwned=false;
  })();
  try { await restoreTask; } finally { restoreTask=null; }
 }
 async function finishProcedure(phase,message) {
  if(procedure.phase==='restoring')return;
  if(procedure.heaterOwned || recovery && recovery.machine===identity() && procedure.id==='descale') {
   if(!['idle','sleeping'].includes(mode())){deferredFinish={phase,message};procedure.phase='stopping';procedure.stale=!mode();procedure.message=message+' Steam settings will be restored after the machine confirms it has stopped.';emit();return;}
   procedure.phase='restoring';procedure.message='Restoring the previous steam settings…';emit();
   try { await restoreSteam(); } catch(error) { procedure.phase='error';procedure.message=message+' '+error.message;emit();return; }
  }
  procedure.phase=phase;procedure.message=message;procedure.stale=false;emit();
 }
 function milestone(substate) {
  const p=procedure,previous=Math.max(0,p.milestone);
  if(p.id==='clean')return substate==='cleaningStart'?0:substate==='cleanSoaking'?2:['cleaningGroup','cleaingGroup'].includes(substate)?previous>=2?3:1:previous;
  if(p.id==='descale')return substate==='cleaningStart'?0:['cleaningGroup','cleaingGroup'].includes(substate)?1:substate==='cleaningSteam'?2:previous;
  return 1;
 }
 function watch(tickMs=0) {
  if(disposed)return;
  const current=mode(),s=machine();
  if(!firmware.active && !procedureActive()) {
   const found=Object.entries(definitions).find(([,value])=>value.state===current || value.state==='airPurge' && current==='transportMode');
   if(found){Object.assign(procedure,{id:found[0],machine:identity(),phase:'running',milestone:0,entered:true,stale:false,waited:0,message:'',cancelled:false});emit();}
  }
  if(procedureActive()) {
   if(procedure.machine&&identity()!==procedure.machine){if(!procedure.stale){procedure.stale=true;procedure.message='Reconnect the machine that started this maintenance cycle.';emit();}return;}
   if(!current) { if(!procedure.stale){procedure.stale=true;emit();}return; }
   const wasStale=procedure.stale;procedure.stale=false;
   if(['waking','preparing','cooling','restoring'].includes(procedure.phase)){paint();return;}
   const expected=definitions[procedure.id]?.state;
   if(current===expected || expected==='airPurge' && current==='transportMode') {
    const next=Math.max(Math.max(0,procedure.milestone),milestone(s.substate));
    if(procedure.phase!=='stopping' && (procedure.phase!=='running' || next!==procedure.milestone || wasStale)){procedure.phase='running';procedure.entered=true;procedure.milestone=next;procedure.message='';emit();}
    else if(procedure.phase==='stopping'){procedure.waited+=tickMs;if(procedure.waited>=20000){procedure.message='The machine has not confirmed Stop. You can try Stop again.';emit();}}
   } else if(procedure.phase==='running' || procedure.phase==='stopping') {
    if(['idle','sleeping'].includes(current) && (procedure.phase!=='stopping' || !procedure.stopSnapshot || s.snapshotTimestamp!==procedure.stopSnapshot)){const deferred=deferredFinish;deferredFinish=null;finishProcedure(deferred?.phase||(procedure.cancelled?'stopped':'done'),deferred?.message||(procedure.cancelled?'Cycle stopped.':procedure.id==='transport'?'Water removal finished. Turn the machine off once it is out of water before packing.':'Cycle complete. Follow the remaining rinse steps for your machine.'));return;}
    if(['error','needsWater'].includes(current)){procedure.message=current==='needsWater'?'The machine needs water. Follow its instructions or stop the cycle.':'The machine reported an error. Stop the cycle and check the machine.';emit();}
   } else if(procedure.phase==='waiting') {
    procedure.waited+=tickMs;
    if(procedure.waited>=20000){finishProcedure('error','The machine did not confirm the start. Check that it is awake and connected.');return;}
    if(wasStale)emit();
   }
  }
  paint();
 }
 async function startProcedure(id) {
  const reason=startReason(id);if(reason)throw Error(reason);
  const token=++procedure.token,targetMachine=identity();deferredFinish=null;
  Object.assign(procedure,{id,machine:targetMachine,phase:'preparing',milestone:-1,entered:false,stale:false,waited:0,message:'Preparing the cycle…',cancelled:false,heaterOwned:false});emit();
  preparationTask=(async()=>{
   try {
    if(mode()==='sleeping') {
     procedure.phase='waking';procedure.message='Waking the machine…';emit();await requestState('idle');
     await waitFor(()=>mode()==='idle' && (!machine().substate || machine().substate==='idle'),token,Date.now()+15000,'The machine did not become ready. Wake it, then try again.');
    }
    if(token!==procedure.token || disposed)return;
    if(identity()!==targetMachine)throw Error('The connected machine changed. Review the new machine before starting.');
    if(mode()!=='idle')throw Error('The machine is no longer ready. Check its status before starting.');
    if(id==='descale') {
     procedure.phase='preparing';procedure.message='Turning off steam heating…';emit();
     const steam=(await api.request('/api/v1/workflow'))?.steamSettings;
     if(token!==procedure.token || disposed)return;
     if(identity()!==targetMachine)throw Error('The connected machine changed. Descaling has not started.');
     if(!steam || !Number.isFinite(steam.targetTemperature) || !Number.isFinite(steam.duration))throw Error('Could not read the steam settings. Descaling has not started.');
     if(steam.targetTemperature!==0 || steam.duration!==0) {
      saveRecovery({machine:identity(),targetTemperature:steam.targetTemperature,duration:steam.duration});procedure.heaterOwned=true;
      await api.request('/api/v1/workflow','PUT',{steamSettings:{targetTemperature:0,duration:0}});
     }
     if(token!==procedure.token || disposed)return;
     const temperature=()=>machine().steamTemperature;
     procedure.phase='cooling';procedure.deadline=Date.now()+20*60*1000;procedure.message='Cooling the steam boiler…';emit();
     // A missing steam reading is explicitly permitted by Streamline: some models omit it.
     await waitFor(()=>{const value=temperature();return mode()==='idle' && (typeof value!=='number' || !Number.isFinite(value) || value<=60);},token,procedure.deadline,'The steam boiler did not cool to 60°C. Try again once it is cold.');
    }
    if(token!==procedure.token || disposed)return;
    if(identity()!==targetMachine)throw Error('The connected machine changed. The cycle was not started.');
    if(mode()!=='idle')throw Error('The machine is no longer ready. The cycle was not started.');
    procedure.phase='waiting';procedure.waited=0;procedure.message='Request sent. Waiting for the machine…';emit();
    await requestState(definitions[id].state);
   } catch(error) {
    if(token!==procedure.token || disposed)return;
    await finishProcedure('error','Could not start the cycle. '+error.message);
   }
  })();
  await preparationTask;
 }
 async function stopProcedure() {
  if(!procedureActive() || firmware.active)return;
  if(procedure.machine&&identity()!==procedure.machine){procedure.message='Reconnect the machine that started this cycle before sending Stop.';emit();return;}
  const startingPhase=procedure.phase;procedure.stopSnapshot=machine().snapshotTimestamp;const stopToken=++procedure.token;procedure.cancelled=true;procedure.phase='stopping';procedure.waited=0;procedure.message='Stopping…';emit();
  try {
   await preparationTask;
   if(disposed || stopToken!==procedure.token)return;
   if(['waking','preparing','cooling'].includes(startingPhase) && ['idle','sleeping'].includes(mode())) {await finishProcedure('stopped','Preparation cancelled.');return;}
   if(!machine().online || !mode() || identity()!==procedure.machine)throw Error('Reconnect to the machine that started the cycle to send Stop.');
   await requestState('idle');if(stopToken===procedure.token)watch();
  } catch(error) {if(stopToken!==procedure.token)return;procedure.message='Could not confirm Stop. '+error.message;emit();}
 }
 function ensureWatch() {
  if(timer)return;lastTick=performance.now();
  timer=setInterval(()=>{const now=performance.now(),elapsed=Math.min(1500,Math.max(0,now-lastTick));lastTick=now;watch(elapsed);if(firmware.active)paint();},1000);
 }
 function notice(h,container,text) { const p=h.node('p','maintenance-note',text);container.append(p);return p; }
 function createConfirm(h,title,description,label,onConfirm) {
  const dialog=h.node('dialog','maintenance-confirm');dialog.setAttribute('aria-label',title);
  const heading=h.node('h3','',title),copy=h.node('p','',description),status=h.node('p','maintenance-error'),actions=h.node('div','maintenance-actions');status.setAttribute('role','alert');
  const cancel=h.button('Cancel',()=>dialog.close(),'settings-revert'),confirm=h.button(label,async()=>{confirm.disabled=true;status.textContent='';try{dialog.close();await onConfirm();}catch(error){status.textContent=error.message;if(!dialog.open)dialog.showModal();}finally{confirm.disabled=false;}},'settings-save');confirm.dataset.maintenanceConfirm='';cancel.dataset.maintenanceCancel='';actions.append(cancel,confirm);dialog.append(heading,copy,status,actions);document.body.append(dialog);
  return {dialog,confirm,open(){status.textContent='';dialog.showModal();},remove(){if(dialog.open)dialog.close();dialog.remove();}};
 }
 function stepStrip(h,container,labels) {
  const list=h.node('ol','maintenance-steps');list.setAttribute('aria-label','Procedure progress');
  for(const [index,label] of labels.entries()){const item=h.node('li'),number=h.node('span','maintenance-step-number',String(index+1)),text=h.node('span','',label);item.append(number,text);list.append(item);}container.append(list);
  return index=>[...list.children].forEach((item,i)=>{item.classList.toggle('is-complete',i<index);item.classList.toggle('is-current',i===index);item.querySelector('.maintenance-step-number').textContent=i<index?'✓':String(i+1);if(i===index)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');});
 }
 async function mountProcedure(panel,h,id) {
  bindAPI(h.api);ensureWatch();const definition=definitions[id],card=h.node('section','settings-card maintenance-card');card.dataset.maintenance=id;
  card.append(h.node('h4','',definition.title));notice(h,card,definition.description);
  const list=h.node('ol','maintenance-preparation');definition.preparation.forEach(text=>list.append(h.node('li','',text)));card.append(list);
  if(id==='descale'){const link=h.node('a','maintenance-guide','Read Decent’s descaling instructions');link.href='https://decentespresso.com/docs/de1_descaling_instructions';link.target='_blank';link.rel='noreferrer';card.append(link);}
  const progress=h.node('div','maintenance-progress');const setStep=stepStrip(h,progress,definition.labels),caption=h.node('p','maintenance-caption');caption.setAttribute('role','status');caption.setAttribute('aria-live','polite');progress.append(caption);card.append(progress);
  const actions=h.node('div','maintenance-actions'),start=h.button(definition.action,()=>procedure.id===id&&procedureActive()?stopProcedure():confirm.open(),'settings-save'),reason=h.node('p','maintenance-note');start.dataset.maintenanceStart=id;actions.append(start);card.append(actions,reason);
  const restore=h.button('Restore previous steam settings',async()=>{if(startReason('clean'))return;++procedure.token;procedure.id='descale';procedure.machine=identity();procedure.phase='restoring';procedure.message='Restoring the previous steam settings…';emit();try{await restoreSteam();procedure.phase='stopped';procedure.message='Previous steam settings restored.';}catch(error){procedure.phase='error';procedure.message=error.message;}finally{emit();}},'settings-action');restore.dataset.restoreSteam='';card.append(restore);
  panel.append(card);
  const confirm=createConfirm(h,definition.title,definition.preparation.join(' '),definition.action,()=>startProcedure(id));
  function render() {
   const current=procedure.id===id,active=current&&procedureActive(),s=machine();
   start.textContent=active?(procedure.phase==='restoring'?'Restoring steam…':procedure.phase==='stopping'?'Try Stop again':'Stop'):(procedure.phase==='error'&&current?'Try again':definition.action);
   const lock=startReason(id);start.disabled=active?(procedure.phase==='restoring'||!s.online||!s.machine):!!lock;start.classList.toggle('is-stop',active);start.setAttribute('aria-busy',String(active));confirm.confirm.disabled=!!lock;
   reason.textContent=active?'The cycle is controlled by the machine. You can leave this settings section and return to its progress.':lock;
   progress.hidden=!current || procedure.phase==='idle';setStep(current?procedure.phase==='done'?definition.labels.length:procedure.milestone:-1);
   caption.classList.toggle('is-error',procedure.phase==='error'||procedure.stale);
   caption.textContent=procedure.stale?'Lost contact with the machine. Its cycle may still be running.':procedure.phase==='cooling'?(Number.isFinite(s.steamTemperature)?'Cooling steam boiler · '+Math.round(s.steamTemperature)+'°C → 60°C':'Steam temperature is not reported by this machine.'):procedure.message || definition.labels[procedure.milestone] || '';
   restore.hidden=id!=='descale'||!recovery||active;
   restore.disabled=!!startReason('clean')||recovery?.machine!==identity()||!!restoreTask;
   if(id==='descale'&&recovery&&!active)reason.textContent='A previous descaling preparation saved your steam settings. Restore them when this machine is ready.';
  }
  views.add(render);watch();render();return()=>{views.delete(render);confirm.remove();card.remove();};
 }
 const reasonLabels={machine_not_connected:'No machine connected',machine_model_unknown:'Machine model unknown',installed_build_unknown:'Installed build unknown',model_incompatible:'Not compatible with this machine',artifact_invalid:'Artifact failed validation',not_newer:'Already installed or an older build'};
 function firmwareReason(manual=false) {
  const s=machine();if(firmware.active)return 'A firmware update is already in progress.';
  if(procedureActive())return 'Finish the maintenance cycle first.';
  if(!s.online || !s.machine || !mode())return 'Connect a machine and wait for its current status.';
  if(s.pending || s.requestPending || !['idle','sleeping'].includes(mode()))return 'Wait until the machine is idle or sleeping.';
  const model=firmware.catalog?.machine?.model||s.machineModel||s.model;
  if(manual && !/^de1/i.test(model||''))return 'Manual firmware files are supported for DE1 machines only.';
  return '';
 }
 function firmwareArtifact() {return firmware.catalog?.artifacts?.find(a=>a.id===firmware.catalog.recommendedArtifactId && a.eligibility?.status==='applicable') || null;}
 function firmwareSummary() {
  const catalog=firmware.catalog;if(!catalog)return 'Firmware availability could not be checked.';
  if(catalog.updateAvailable===true)return firmwareArtifact()?'An update is available.':'No compatible update is available for this machine.';
  const artifacts=Array.isArray(catalog.artifacts)?catalog.artifacts:[],latest=artifacts.filter(a=>Number.isFinite(a.build)).sort((a,b)=>b.build-a.build)[0],why=latest?.eligibility?.reasons||[];
  if(why.includes('model_incompatible'))return 'The bundled firmware does not support this machine model.';
  if(catalog.updateAvailable===false){if(Number.isFinite(catalog.machine?.build)&&latest?.build<catalog.machine.build)return 'The installed build is newer than the bundled firmware.';return 'The installed firmware is up to date with Decaid’s bundled catalog.';}
  return 'Could not determine update availability. '+(reasonLabels[why[0]]||'Reconnect the machine and check again.');
 }
 function beforeUnload(event) {if(!firmware.active)return;event.preventDefault();event.returnValue='';}
 async function acquireWakeLock() {try{const acquired=await navigator.wakeLock?.request('screen');if(firmware.active)wakeLock=acquired;else await acquired?.release();}catch{}}
 function rememberHostWake(value){hostWakeOwned=value;try{if(value)localStorage.setItem(screenLockKey,'true');else localStorage.removeItem(screenLockKey);}catch{}}
 function prepareHostWake(){displayTransition=displayTransition.catch(()=>{}).then(async()=>{const display=await api.request('/api/v1/display');if(display?.wakeLockEnabled===false&&display.wakeLockOverride!==true){await api.request('/api/v1/display/wakelock','POST');rememberHostWake(true);}});return displayTransition;}
 function releaseHostWake(){displayTransition=displayTransition.catch(()=>{}).then(async()=>{if(!hostWakeOwned||firmware.active||disposed)return;const display=await api.request('/api/v1/display');if(firmware.active||disposed)return;if(display?.wakeLockOverride===true)await api.request('/api/v1/display/wakelock','DELETE');else if(display?.wakeLockOverride!==false)throw Error('The screen-lock state is unknown.');rememberHostWake(false);});return displayTransition;}
 async function releaseWakeLock() {try{await wakeLock?.release();}catch{}wakeLock=null;if(!disposed)try{await releaseHostWake();emit();}catch(error){firmware.message+=' The update screen lock could not be released. '+error.message;emit();}}

 function setFirmwareActive(value) {const changed=firmware.active!==value;firmware.active=value;if(value){window.addEventListener('beforeunload',beforeUnload);if(changed)acquireWakeLock();ensureFirmwarePoll();}else{window.removeEventListener('beforeunload',beforeUnload);if(firmwarePoll){clearInterval(firmwarePoll);firmwarePoll=null;}releaseWakeLock();}emit();}
 async function refreshFirmware({monitor=false}={}) {
  if(!api || pollInFlight)return;pollInFlight=true;if(!monitor)firmware.loading=true;paint();
  try {
   const catalog=await api.request('/api/v1/machine/firmware');if(disposed)return;
   if(!catalog || typeof catalog!=='object' || !Array.isArray(catalog.artifacts))throw Error('The app did not return a firmware catalog.');
   firmware.catalog=catalog;
   const operation=catalog.operation?.state;
   if(operation && operation!=='idle') {
    if(!firmware.active){firmware.external=true;firmware.startedAt=Date.now();firmware.message='Monitoring an update already running in Decaid.';}
    if(['erasing','uploading','verifying','cancelling'].includes(operation))firmware.phase=operation;
    setFirmwareActive(true);
   } else if(operation==='idle' && firmware.external && firmware.active) {
    firmware.phase=firmware.cancelRequested?'cancelled':'unconfirmed';firmware.message=firmware.cancelRequested?'The update has stopped.':'The earlier update has ended. Its completion was not confirmed by this page; check the installed build before trying again.';setFirmwareActive(false);
   }
  } catch(error) {if(!disposed){firmware.message=firmware.active?'Unable to refresh status. The update may still be running. '+error.message:error.message;if(!firmware.active)firmware.catalog=null;}}
  finally{pollInFlight=false;firmware.loading=false;if(!disposed)emit();}
 }
 function ensureFirmwarePoll() {if(firmwarePoll)return;firmwarePoll=setInterval(()=>{if(!disposed&&firmware.active)refreshFirmware({monitor:true});},3000);}
 async function streamFirmware(path,body,onEvent) {
  streamAbort=new AbortController();
  const response=await api.fetcher(api.base+path,{method:'POST',signal:streamAbort.signal,headers:{'Content-Type':body instanceof Blob?'application/octet-stream':'application/json'},body:body instanceof Blob?body:JSON.stringify(body)});
  if(!response.ok){let message='Firmware request failed ('+response.status+').';try{const value=await response.json();message=value.message||value.error||message;}catch{}throw Object.assign(Error(message),{rejected:true,status:response.status});}
  if(!response.body?.getReader)throw Error('The firmware response did not contain a progress stream.');
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',terminal=false;
  try {
   for(;;){const chunk=await reader.read();buffer+=chunk.done?decoder.decode():decoder.decode(chunk.value,{stream:true});if(buffer.length>262144)throw Error('The firmware progress response was invalid.');const lines=buffer.split('\n');buffer=chunk.done?'':lines.pop();for(const line of lines){if(!line.trim())continue;let event;try{event=JSON.parse(line);}catch{continue;}const phase=[event.status,event.phase,event.event,event.state].find(value=>['erasing','uploading','verifying','done','error'].includes(value));if(!phase)continue;onEvent({...event,phase});if(phase==='error')throw Object.assign(Error((event.stage?'Stage: '+event.stage+'. ':'')+(event.error||event.message||'Firmware update failed.')+(event.cause?' · '+(typeof event.cause==='string'?event.cause:JSON.stringify(event.cause)) :'')),{terminal:true});if(phase==='done'){terminal=true;return;}}if(chunk.done)break;}
   throw Error('The firmware stream ended without verification being confirmed.');
  } finally {if(terminal)await reader.cancel().catch(()=>{});reader.releaseLock();}
 }
 async function runFirmware(source,file) {
  const reason=firmwareReason(source==='manual'),targetMachine=identity();if(reason)throw Error(reason);
  if(source==='manual'&&(!file||file.size===0||file.size>2*1024*1024))throw Error('Choose a non-empty DE1 firmware file smaller than 2 MB.');
  await refreshFirmware();
  if(identity()!==targetMachine)throw Error('The connected machine changed. Review its firmware before installing.');
  if(firmwareReason(source==='manual'))throw Error(firmwareReason(source==='manual'));
  const artifact=firmwareArtifact();if(source==='catalog'&&!artifact)throw Error('A compatible newer firmware artifact is no longer available.');
  Object.assign(firmware,{phase:'starting',percent:null,stage:null,cause:null,message:'Starting the update…',external:false,source,cancelRequested:false,startedAt:Date.now(),lastEvent:0,terminal:false});setFirmwareActive(true);
  try {
   try{await prepareHostWake();}catch{firmware.message='Keep this tablet awake: its screen lock could not be enabled.';emit();}
   if(identity()!==targetMachine || !machine().online || !['idle','sleeping'].includes(mode()) || machine().pending || machine().requestPending)throw Object.assign(Error('The machine changed or is no longer ready. No firmware was sent.'),{rejected:true});
   if(firmware.cancelRequested){firmware.phase='cancelled';firmware.message='Update cancelled before the transfer started.';setFirmwareActive(false);return;}
   await streamFirmware(source==='manual'?'/api/v1/machine/firmware':'/api/v1/machine/firmware/apply',source==='manual'?file:{artifactId:artifact.id,force:false},event=>{
    firmware.lastEvent=Date.now();firmware.phase=event.phase;firmware.message='';
    if(event.phase==='uploading'&&Number.isFinite(event.progress))firmware.percent=Math.max(firmware.percent||0,Math.min(100,Math.round(event.progress*100)));
    if(event.phase==='uploading'&&firmware.percent>=100)firmware.phase='verifying';
    if(event.phase==='done'){firmware.terminal=true;firmware.percent=100;firmware.message='Firmware verified successfully. Restart the machine when Decaid instructs you to.';}
    if(event.phase==='error'){firmware.terminal=true;firmware.stage=event.stage||null;firmware.cause=event.cause||null;}emit();
   });
   firmware.phase='done';setFirmwareActive(false);await refreshFirmware();
  } catch(error) {
   if(disposed)return;
   if(error.terminal || error.rejected){firmware.phase=firmware.cancelRequested||/FirmwareUpdateCancelledException/.test(error.message)?'cancelled':'error';firmware.message=firmware.phase==='cancelled'?'Firmware update cancelled.':'Update failed: '+error.message;setFirmwareActive(false);if(error.status===409)await refreshFirmware();}
   else {firmware.phase='unconfirmed';firmware.external=true;firmware.message='Connection to the update stream was lost. Completion is not confirmed. '+error.message;await refreshFirmware({monitor:true});if(firmware.active)ensureFirmwarePoll();}
  } finally {streamAbort=null;emit();}
 }
 async function cancelFirmware() {
  if(!firmware.active || firmware.cancelRequested)return;firmware.cancelRequested=true;firmware.message='Requesting cancellation…';emit();
  try {const result=await api.request('/api/v1/machine/firmware','DELETE');if(!firmware.active)return;firmware.phase=result?.operation?.state==='idle'&&firmware.external?'cancelled':'cancelling';firmware.message='Waiting for Decaid to confirm cancellation…';if(firmware.phase==='cancelled'){firmware.message='Firmware update cancelled.';setFirmwareActive(false);}else emit();}
  catch(error){firmware.cancelRequested=false;firmware.message='Could not cancel the update. '+error.message;emit();}
 }
 async function mountFirmware(panel,h) {
  bindAPI(h.api);ensureWatch();
  const card=h.node('section','settings-card maintenance-card');card.dataset.firmwareSettings='';card.append(h.node('h4','','Machine firmware'));
  const version=h.node('p','firmware-version'),summary=h.node('p','maintenance-note'),catalogDetails=h.node('div','firmware-catalog');
  const refresh=h.button('Check for updates',()=>refreshFirmware(),'settings-action'),install=h.button('Install available update',()=>installConfirm.open(),'settings-save');install.dataset.firmwareInstall='';refresh.dataset.firmwareRefresh='';const actions=h.node('div','maintenance-actions');actions.append(refresh,install);
  notice(h,card,'Allow at least 50 minutes. Keep the machine powered and this page open until verification finishes.');card.append(version,summary,catalogDetails,actions);
  const manual=h.node('details','firmware-manual'),manualTitle=h.node('summary','','Advanced · DE1 firmware file'),manualCopy=h.node('p','maintenance-note','Choose a firmware file supplied by Decent. The managed update above checks model compatibility and file integrity.'),file=h.node('input'),fileLabel=h.node('label','settings-action','Select firmware file'),filename=h.node('p','maintenance-note','No file selected'),upload=h.button('Upload selected file',()=>uploadConfirm.open(),'settings-save');file.type='file';file.dataset.firmwareFile='';file.setAttribute('aria-label','Select DE1 firmware file');fileLabel.append(file);upload.dataset.firmwareUpload='';manual.append(manualTitle,manualCopy,fileLabel,filename,upload);card.append(manual);
  let selectedFile=null,fileError='';file.onchange=()=>{selectedFile=file.files?.[0]||null;fileError=selectedFile?.size===0?'The selected file is empty.':selectedFile?.size>2*1024*1024?'This file is too large for a DE1 firmware image. Choose a file smaller than 2 MB.':'';render();};
  const progress=h.node('div','maintenance-progress firmware-progress'),setStep=stepStrip(h,progress,['Erase','Upload','Verify','Done']),caption=h.node('p','maintenance-caption'),bar=h.node('progress','firmware-progress-bar'),elapsed=h.node('p','maintenance-note'),cancel=h.button('Cancel update',()=>cancelFirmware(),'settings-revert');bar.max=100;bar.setAttribute('aria-label','Firmware bytes uploaded');caption.setAttribute('role','status');caption.setAttribute('aria-live','polite');cancel.dataset.firmwareCancel='';progress.append(caption,bar,elapsed,cancel);card.append(progress);
  const diagnostic=h.node('details','firmware-diagnostics'),diagnosticTitle=h.node('summary','','Failure details'),diagnosticBody=h.node('pre');diagnostic.append(diagnosticTitle,diagnosticBody);card.append(diagnostic);
  const lock=h.node('p','maintenance-note'),release=h.button('Release update screen lock',async()=>{release.disabled=true;try{await releaseHostWake();firmware.message='The update screen lock has been released.';}catch(error){firmware.message=error.message;}finally{emit();}},'settings-action');release.dataset.firmwareReleaseWake='';card.append(lock,release);panel.append(card);
  const installConfirm=createConfirm(h,'Install firmware update','Allow at least 50 minutes. Keep the machine powered and the tablet connected until verification finishes. Start the managed firmware update?','Install firmware',()=>runFirmware('catalog'));
  const uploadConfirm=createConfirm(h,'Upload DE1 firmware','Install the selected firmware file? Keep the machine powered and the tablet connected until verification finishes.','Upload firmware',()=>runFirmware('manual',selectedFile));
  let catalogRendered=null;
  function render() {
   const catalog=firmware.catalog,artifact=firmwareArtifact(),reason=firmwareReason(),manualReason=firmwareReason(true);
   version.textContent=(catalog?.machine?.model||machine().machineModel||'Machine')+' · Installed build '+(catalog?.machine?.build??'unknown');summary.textContent=firmware.loading?'Checking the firmware catalog…':firmwareSummary();
   if(catalogRendered!==catalog){catalogRendered=catalog;catalogDetails.replaceChildren();for(const entry of catalog?.artifacts||[]){const row=h.node('article','firmware-artifact'),name=h.node('strong','','Build '+(entry.versionLabel||entry.build||entry.id)),detail=h.node('p','maintenance-note',[entry.channel,Number.isFinite(entry.byteLength)?Math.round(entry.byteLength/1024)+' KB':null,(entry.eligibility?.reasons||[]).map(key=>reasonLabels[key]||key).join(', ')].filter(Boolean).join(' · '));row.append(name,detail);if(entry.releaseNotes)row.append(h.node('p','maintenance-note',entry.releaseNotes));catalogDetails.append(row);}}
   install.hidden=!artifact;install.disabled=!!reason||firmware.loading;installConfirm.confirm.disabled=install.disabled;refresh.disabled=firmware.loading;refresh.textContent=firmware.active?'Refresh update status':'Check for updates';
   manual.hidden=firmware.active&&firmware.source==='catalog';file.disabled=!!manualReason||firmware.loading;upload.disabled=!!manualReason||firmware.loading||!selectedFile||!!fileError;uploadConfirm.confirm.disabled=upload.disabled;
   filename.textContent=fileError||(selectedFile?selectedFile.name+' · '+Math.round(selectedFile.size/1024)+' KB':'No file selected');filename.classList.toggle('is-error',!!fileError);
   lock.textContent=firmware.active?'The update continues if you move to another settings section.':reason||manualReason;
   progress.hidden=firmware.phase==='idle';const phase=firmware.phase,index=phase==='done'?4:phase==='verifying'?2:phase==='uploading'?1:phase==='starting'||phase==='erasing'?0:Math.max(0,firmware.percent?1:0);setStep(index);
   const labels={starting:'Starting the update…',erasing:'Erasing the firmware area…',uploading:'Uploading firmware'+(firmware.percent===null?'':' · '+firmware.percent+'%'),verifying:'Verifying the firmware. Uploading all bytes is not completion.',cancelling:'Cancelling the update…'};
   diagnostic.hidden=!firmware.stage&&!firmware.cause;diagnosticBody.textContent=[firmware.stage?'Stage: '+firmware.stage:'',firmware.cause?(typeof firmware.cause==='string'?firmware.cause:JSON.stringify(firmware.cause,null,2)):''].filter(Boolean).join('\n');caption.textContent=firmware.message||labels[phase]||'';caption.classList.toggle('is-error',['error','unconfirmed'].includes(phase));bar.hidden=phase!=='uploading'||firmware.percent===null;bar.value=firmware.percent||0;
   const seconds=Math.max(0,Math.floor((Date.now()-firmware.startedAt)/1000));elapsed.textContent=firmware.active?'Elapsed '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+(firmware.external?' · Rejoined Decaid’s operation':''):'';
   release.hidden=!hostWakeOwned||firmware.active;release.disabled=firmware.active||firmware.catalog?.operation?.state!=='idle';
   cancel.hidden=!firmware.active;cancel.disabled=firmware.cancelRequested;cancel.textContent=firmware.cancelRequested?'Cancelling…':'Cancel update';
  }
  views.add(render);render();refreshFirmware();return()=>{views.delete(render);installConfirm.remove();uploadConfirm.remove();card.remove();};
 }
 window.decaidMaintenance={getState:state};
 const extensions={clean:(panel,h)=>mountProcedure(panel,h,'clean'),descale:(panel,h)=>mountProcedure(panel,h,'descale'),transport:(panel,h)=>mountProcedure(panel,h,'transport'),firmware:mountFirmware};
 window.decaidSettingsExtensions=Object.assign(window.decaidSettingsExtensions||{},extensions);
 if(window.decaidSettings?.register)for(const [id,renderer] of Object.entries(extensions))window.decaidSettings.register(id,renderer);
 const gatewayChanged=()=>watch();window.addEventListener('decaidgatewaychange',gatewayChanged);
 window.addEventListener('pagehide',()=>{disposed=true;procedure.token++;clearInterval(timer);clearInterval(firmwarePoll);window.removeEventListener('decaidgatewaychange',gatewayChanged);window.removeEventListener('beforeunload',beforeUnload);views.clear();streamAbort?.abort();releaseWakeLock();});
})();
