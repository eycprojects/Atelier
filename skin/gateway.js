(() => {
 const api=new DecaidClient(window.DECAID_API_BASE||'http://'+(location.hostname||'127.0.0.1')+':8080');
 const core=window.decaidNativeCore,controller=window.decaidConcepts[0],screen=controller.screen;
 let inventory=[],records=[],workflow=null,snapshot=null,scaleConnected=false,scaleName='',battery=null,online=false,mutation=Promise.resolve(),pending=0,targetPending=0,targetVersion=0,awaitingTarget=false,targetTimer=null,wantedTarget=null,lastTarget=36,serviceStarted=0,lastService=null,disposed=false,requestedState=null,requestTimer=null,requestVersion=0,actionError=null,machineInfo=null,infoDeviceId=null,waterLevels=null;
 const sockets=new Set(),retries=new Set(),activeModes=new Set(['espresso','flush','steam','hotWater','steamRinse']);
 let profileYieldAnchor=null,deviceRevision=0,waterGeneration=0,waterRevision=0;
 async function seedWater(){const id=machineDevice()?.id,generation=waterGeneration,revision=waterRevision;if(!id||firmwareTransfer())return;try{const value=await api.request("/api/v1/machine/waterLevels");if(id===machineDevice()?.id&&generation===waterGeneration&&revision===waterRevision){waterLevels=value;window.dispatchEvent(new Event("decaidgatewaychange"));}}catch{}}
 function cancelRequest(){requestVersion++;requestedState=null;awaitingTarget=false;clearTimeout(requestTimer);requestTimer=null;window.decaidGroupHead?.close();}
 const text=(value)=>String(value??'');
 function error(message){actionError=(message instanceof Error?message.message:String(message))+'. Check Devices and the machine, then try again.';notify(actionError);clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),6500);render();}
 function machineDevice(){return inventory.find(d=>d.type==='machine'&&d.state==='connected');}
 // The DE1 can report Steam for an explicitly requested SteamRinse cycle.
 function operationState(reported=snapshot?.state?.state){return reported==='steam'&&(requestedState==='steamRinse'||lastService==='steamRinse')?'steamRinse':reported;}
 function maintenance(){return !!window.decaidMaintenance?.getState().active;}
 function firmwareTransfer(){const state=window.decaidMaintenance?.getState();return state?.active&&state.kind==='firmware';}
 function busy(){return maintenance()||['espresso','flush','steam','hotWater','cleaning','descaling','steamRinse'].includes(snapshot?.state?.state);}
 function ready(){return !maintenance()&&online&&!!machineDevice()&&snapshot?.state?.state==='idle'&&snapshot.state.substate==='idle';}
 function serialize(task,{quiet=false}={}){if(quiet)targetPending++;else pending++;render();const run=mutation.catch(()=>{}).then(task);mutation=run;run.finally(()=>{if(quiet)targetPending--;else pending--;if(mutation===run)mutation=Promise.resolve();render();}).catch(()=>{});return run;}
 function profileInfo(record,active=false){const p=record.profile,declared=Number(p.target_weight),key=record.id==='current-workflow'?JSON.stringify({...p,target_weight:undefined,target_volume:undefined}):record.id,hasDefault=Number.isFinite(declared)&&declared>0,fallback=Number.isFinite(lastTarget)&&lastTarget>0?lastTarget:36;if(active&&(!profileYieldAnchor||profileYieldAnchor.key!==key||hasDefault))profileYieldAnchor={key,value:hasDefault?declared:fallback};const baseline=hasDefault?declared:profileYieldAnchor?.key===key?profileYieldAnchor.value:fallback;return{id:record.id,name:text(p.title),short:text(p.title),note:text(p.author||p.notes||'Decaid profile').slice(0,110),dose:Number(workflow?.context?.targetDoseWeight)||0,yield:baseline,temperature:Number(p.steps?.[0]?.temperature)||Number(snapshot?.targetGroupTemperature)||93};}
 function profileSignature(value){return JSON.stringify(value,(_,entry)=>entry&&typeof entry==='object'&&!Array.isArray(entry)?Object.fromEntries(Object.keys(entry).sort().map(key=>[key,entry[key]])):entry);}
 // Match against a library index rather than re-serialising every recipe on
 // every telemetry event. Rebuild after any library refresh, including deletes.
 let indexedRecords=null,exactProfiles=new Map(),yieldProfiles=new Map();
 const withoutYield=value=>{const copy={...value};delete copy.target_weight;return profileSignature(copy);};
 function workflowRecord(profile){
  if(indexedRecords!==records){
   exactProfiles=new Map();yieldProfiles=new Map();
   for(const record of records){
    const exact=profileSignature(record.profile),shape=withoutYield(record.profile);
    if(!exactProfiles.has(exact))exactProfiles.set(exact,record);
    yieldProfiles.set(shape,yieldProfiles.has(shape)?null:record);
   }
   indexedRecords=records;
  }
  // Exact matches retain their original precedence; a yield-only match must
  // still be unique. Unmatched workflows stay editable as new recipes.
  return exactProfiles.get(profileSignature(profile))||yieldProfiles.get(withoutYield(profile))||null;
 }
 function profileTarget(record){const value=Number(record.profile.target_weight);return Number.isFinite(value)&&value>=0?value:0;}
 function applyWorkflow(value,resetYield=false,selectedRecord=null){workflow=value;lastTarget=Number.isFinite(value.context?.targetYield)?value.context.targetYield:Number(value.profile?.target_weight)||0;core.commitTarget(lastTarget);const record=selectedRecord||workflowRecord(value.profile)||{id:'current-workflow',profile:value.profile};if(record.profile){if(resetYield)profileYieldAnchor=null;core.commitProfile(profileInfo(record,true));}}
 async function loadProfiles(){records=(await api.profiles()).filter(r=>r.visibility!=='deleted'&&r.profile?.steps?.length);profiles.splice(0,profiles.length,...records.map(record=>profileInfo(record)));let saved=[];try{saved=JSON.parse(localStorage.getItem('decaidplus:favourites:v1'))||[];}catch{}favourites=saved.filter(id=>profiles.some(p=>p.id===id)).slice(0,5);if(!favourites.length)favourites=profiles.slice(0,5).map(p=>p.id);saveFavourites();renderProfileList();}
 async function refreshWorkflow(){const value=await api.workflow();applyWorkflow(value);return value;}
 function devices(value){const list=Array.isArray(value)?value:value?.devices;if(!Array.isArray(list))return;if(typeof value.scanning==='boolean')deviceScanning=value.scanning;deviceRevision++;const previousDevice=machineDevice()?.id,previousStates=new Map(inventory.map(device=>[device.id,device.state]));inventory=list;for(const device of list){const visibleHere=connectionDialog.open&&(!deviceType||device.type===deviceType),previous=previousStates.get(device.id);if(device.state==='connected'&&(deviceConnectionAttempts.has(device.id)||visibleHere&&previous!=='connected'))finishDeviceConnection(device.id,'success');else if(visibleHere&&previous==='connecting'&&!['connecting','connected'].includes(device.state))finishDeviceConnection(device.id,'error');}if(previousDevice!==machineDevice()?.id){waterGeneration++;cancelRequest();machineInfo=null;infoDeviceId=null;waterLevels=null;snapshot=null;core.snapshot(null,machineDevice()?.id);if(machineDevice()){refreshMachineInfo().catch(()=>{});seedWater();}}const scale=inventory.find(d=>d.type==='scale'&&d.state==='connected'&&d.connectionRole!=='auxiliary');scaleConnected=!!scale;core.scaleStatus(scaleConnected);scaleName=scale?.name||'';if(!machineDevice()){snapshot=null;waterLevels=null;lastService=null;core.snapshot(null,machineDevice()?.id);window.decaidService?.reflect(null,0);}render();if(connectionDialog.open)paintDevices();}
 function ingest(value){snapshot=value;online=true;const mode=operationState(value.state?.state);if(requestedState===mode||(activeModes.has(requestedState)&&activeModes.has(mode))){requestedState=null;clearTimeout(requestTimer);requestTimer=null;}else if(['error','needsWater','fatalError'].includes(mode)){cancelRequest();}
  hardware.temperature=Number(value.groupTemperature??value.mixTemperature)||0;hardware.target=Number(value.targetGroupTemperature)||Number(workflow?.profile?.steps?.[0]?.temperature)||93;
  hardware.machine=mode==='sleeping'?'sleeping':mode==='idle'?(value.state.substate==='idle'?'ready':'heating'):['flush','steam','hotWater','steamRinse','espresso'].includes(mode)?'ready':['heating','preheating'].includes(mode)?'heating':'busy';
  const service=['steam','flush','hotWater','steamRinse'].includes(mode)?mode:null;if(service!==lastService){serviceStarted=performance.now();lastService=service;}window.decaidService?.reflect(service,(performance.now()-serviceStarted)/1000);
  core.snapshot(value,machineDevice()?.id);window.decaidGroupHead?.snapshot(mode);window.dispatchEvent(new Event('decaidpowerchange'));render();
 }
 async function refreshMachineInfo(){if(firmwareTransfer())return;const id=machineDevice()?.id;if(!id){machineInfo=null;infoDeviceId=null;return;}if(infoDeviceId===id&&machineInfo)return;const info=await api.machineInfo();if(machineDevice()?.id===id){machineInfo=info;infoDeviceId=id;render();}}
 async function refreshState(stillCurrent){if(!machineDevice()||firmwareTransfer())return;const value=await api.state();if(!stillCurrent||stillCurrent())ingest(value);}
 const write=(el,key,value)=>{if(el[key]!==value)el[key]=value;};
 const attribute=(el,key,value)=>{value=String(value);if(el.getAttribute(key)!==value)el.setAttribute(key,value);};
 const css=(el,key,value)=>{if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value);};
 function render(){
  window.dispatchEvent(new Event('decaidgatewaychange'));
  const mode=operationState(),hasMachine=online&&!!machineDevice()&&!!snapshot,state=controller.getState(),health=screen.querySelector('.machine-health'),scale=screen.querySelector('.scale-health'),brew=screen.querySelector('[data-brew]');
  const simulated=machineDevice()?.id==='MockDe1'||machineDevice()?.id==='MockBengle',needsWater=mode==='needsWater'||['idle','heating','preheating','refill'].includes(mode)&&window.decaidWaterAlert?.getState().low;
  attribute(health,'data-state',!hasMachine?'offline':mode==='sleeping'?'sleeping':['error','fatalError'].includes(mode)?'error':needsWater?'water':ready()?'ready':'heating');
  write(health.querySelector('strong'),'textContent',!online?'Connecting to Decaid':!hasMachine?'Connect machine':mode==='sleeping'?'Machine sleeping':needsWater?'Add Water':ready()?(simulated?'Simulator ready':'Machine ready'):mode==='espresso'?'Brewing':mode==='flush'?'Flushing':mode==='steam'?'Steaming':mode==='hotWater'?'Dispensing hot water':mode==='steamRinse'?'Purging steam wand':['error','fatalError'].includes(mode)?'Machine needs attention':hardware.machine==='heating'?'Heating up':'Machine busy');
  write(health.querySelector('small'),'textContent',hasMachine?(window.decaidPreferences?decaidPreferences.toDisplayTemperature(hardware.temperature).toFixed(1)+' / '+decaidPreferences.formatTargetTemperature(hardware.target):hardware.temperature.toFixed(1)+' / '+hardware.target.toFixed(0)+' °C'):'Decaid device connection');css(health,'--heat-progress',Math.min(100,Math.max(0,hardware.temperature/hardware.target*100))+'%');
  hardware.scale=scaleConnected?'connected':'disconnected';attribute(scale,'data-state',hardware.scale);write(scale.querySelector('strong'),'textContent',scaleConnected?'Scale connected':'Connect scale');write(scale.querySelector('small'),'textContent',scaleConnected?scaleName+(Number.isFinite(battery)?' · '+battery+'%':''):'Tap to connect');
  screen.querySelectorAll('.profile-trigger,.favourite-heading button,.favourite-profile,.target-range,[data-adjust]').forEach(el=>write(el,'disabled',!online||busy()||pending>0||!!requestedState));
  if(!window.decaidService?.isActive()){
   write(brew,'disabled',!online||(!state.running&&(pending>0||!ready())));write(brew.querySelector('span'),'textContent',state.running?'Stop brewing':pending?'Applying…':!hasMachine?'Connect machine':mode==='sleeping'?'Sleeping':!ready()?'Heating up…':!workflow?'Choose profile':'Start brewing');
   write(screen.querySelector('.recipe [data-state]'),'textContent',state.running?text(snapshot.state.substate):ready()?'Ready to brew':health.querySelector('strong').textContent);
   write(screen.querySelector('[data-status]'),'textContent',!online?'Decaid connection unavailable':!hasMachine?'Choose a machine in Devices':(simulated?'Decaid simulator':'Decaid · '+text(machineDevice().name))+(state.running?' · '+text(snapshot.state.substate):scaleConnected?(state.target>0?' · Stop at '+state.target+' g':' · Automatic stop off'):' · No scale · Weight-based stop unavailable'));
  }
  window.decaidService?.render();
  const yieldNote=screen.querySelector('.yield-note');if(yieldNote)write(yieldNote,'textContent',(scaleConnected?(state.target>0?'Stops at target weight.':'Automatic weight stop is off.'):'No scale connected. Weight-based stop is unavailable.'));
  attribute(brew,'aria-label',brew.querySelector('span').textContent);attribute(brew,'aria-busy',String(pending>0||!!requestedState));
  if(requestedState){write(brew.querySelector('span'),'textContent',({espresso:'Starting brew…',steam:'Starting steam…',flush:'Starting flush…',steamRinse:'Starting purge…',hotWater:'Starting hot water…',idle:'Stopping…',sleeping:'Putting machine to sleep…'})[requestedState]);attribute(brew,'aria-label',brew.querySelector('span').textContent);write(screen.querySelector('[data-status]'),'textContent',awaitingTarget?'Saving target before starting…':'Request sent · Waiting for the machine');}
  if(actionError)write(screen.querySelector('[data-status]'),'textContent',actionError);write(screen.querySelector('[data-status]'),'hidden',!requestedState&&!actionError&&online&&hasMachine);const editorTrigger=screen.querySelector('.profile-edit-button');if(editorTrigger)write(editorTrigger,'disabled',busy()||!!requestedState||pending>0||!profileRecord());
  write(screen.querySelector('.sleep-button'),'disabled',!hasMachine||pending>0||maintenance());write(screen.querySelector('.cup-switch-button'),'disabled',busy()||!!requestedState);window.decaidGroupHead?.render(machineInfo);
  if(connectionDialog.open)connectionDialog.querySelectorAll('.device-row').forEach(row=>{write(row.querySelector('button'),'disabled',deviceActions.has(row.dataset.deviceId)||['connecting','disconnecting'].includes(row.dataset.state)||busy()||!!requestedState);});
 }
 async function command(state){
  if(maintenance())throw new Error('Finish or cancel maintenance before using machine controls');
  if(!online||!machineDevice())throw new Error('Connect a machine first');
  if(requestedState&&state!=='idle')return false;
  cancelRequest();const token=requestVersion,deviceId=machineDevice().id;actionError=null;toast.classList.remove('visible');requestedState=state;awaitingTarget=state!=='idle'&&(wantedTarget!==null||targetPending>0);pending++;render();
  const current=()=>token===requestVersion&&online&&machineDevice()?.id===deviceId&&!maintenance(),queued=mutation;
  try{
   if(state!=='idle'){await Promise.all([queued,flushTarget()]);await mutation;if(!current())return false;if(activeModes.has(state)&&activeModes.has(operationState())){requestedState=null;return true;}if(activeModes.has(state)&&!ready())throw new Error('The machine is not ready');}awaitingTarget=false;render();
   await api.command(state);if(!current())return false;
   const guideNeeded=()=>requestedState===state&&activeModes.has(state)&&machineInfo?.GHC===true;
   if(state!=='steam'&&guideNeeded())window.decaidGroupHead?.show(state,token);
   if(requestedState===state)await refreshState(()=>current()&&requestedState===state);if(!current())return false;
   if(state==='steam'&&guideNeeded())window.decaidGroupHead?.show(state,token);
   if(requestedState===state)requestTimer=setTimeout(()=>{
    if(!current()||requestedState!==state)return;
    requestedState=null;requestTimer=null;
    if(machineInfo?.GHC===true&&['espresso','flush','steam','hotWater'].includes(state)){actionError=null;render();}
    else{window.decaidGroupHead?.close();error('The machine has not confirmed the request');}
   },10000);
   return true;
  }catch(e){if(token!==requestVersion)return false;if(activeModes.has(state)&&!requestedState&&activeModes.has(operationState()))return true;cancelRequest();error(e);throw e;}finally{pending--;render();}
 }
 async function flushTarget(){
  if(targetTimer){clearTimeout(targetTimer);targetTimer=null;}if(wantedTarget===null)return;const value=wantedTarget,version=targetVersion;wantedTarget=null;
  return serialize(async()=>{try{
   if(busy()||!online||!machineDevice())throw new Error('The machine is busy or disconnected');
   const reply=await api.setWorkflow({context:{targetYield:value}});workflow=reply;lastTarget=Number.isFinite(reply.context?.targetYield)?reply.context.targetYield:Number(reply.profile?.target_weight)||0;
   if(version===targetVersion&&wantedTarget===null&&controller.getState().target!==lastTarget)core.commitTarget(lastTarget);
  }catch(e){if(version===targetVersion&&wantedTarget===null)core.commitTarget(lastTarget);error(e);throw e;}},{quiet:true});
 }
 function setTarget(value,{unbounded=false}={}){if(!Number.isFinite(Number(value))||Number(value)<0)return;if(busy()||pending>0||requestedState||!online)return;targetVersion++;wantedTarget=unbounded?Number(value):Math.max(0,Math.min(Number(screen.querySelector('.target-range').max),Math.round(value)));core.commitTarget(wantedTarget);clearTimeout(targetTimer);targetTimer=setTimeout(()=>flushTarget()?.catch(()=>{}),180);}
 async function selectProfile(id){const record=records.find(p=>p.id===id);if(!record||busy()||requestedState)return;try{const targetSaved=flushTarget();await serialize(async()=>{await targetSaved;const target=profileTarget(record);applyWorkflow(await api.setWorkflow({profile:record.profile,context:{targetYield:target,...(window.decaidDye?.profileContextPatch(workflow?.context)||{})}}),true,record);});}catch(e){error(e);}}
 async function brewOrStop(){try{if(controller.getState().running||window.decaidService?.isActive()){await command('idle');return;}if(!ready()){error('The machine is not ready');return;}if(!workflow)return;await command('espresso');}catch(e){error(e);}}
 const connectionDialog=makeDialog('Devices','Connect through Decaid. Your saved device preferences are preserved.');connectionDialog.classList.add('device-sheet');
 let deviceType=null,deviceScanning=false;const deviceActions=new Map(),deviceConnectionAttempts=new Map(),deviceFeedback=new Map();let deviceMessage='';
 function finishDeviceConnection(id,result){const timer=deviceConnectionAttempts.get(id);if(timer)clearTimeout(timer);deviceConnectionAttempts.delete(id);const previous=deviceFeedback.get(id);if(previous)clearTimeout(previous.timer);const feedback={result,started:performance.now(),timer:setTimeout(()=>{deviceFeedback.delete(id);if(connectionDialog.open)paintDevices();},result==='success'?1400:1800)};deviceFeedback.set(id,feedback);}
 function awaitDeviceConnection(id){const prior=deviceFeedback.get(id);if(prior)clearTimeout(prior.timer);deviceFeedback.delete(id);deviceConnectionAttempts.set(id,setTimeout(()=>{finishDeviceConnection(id,'error');deviceMessage='Connection was not confirmed. Check the device and try again.';if(connectionDialog.open)paintDevices();},20000));}

 function paintDevices(message=''){
  const box=connectionDialog.querySelector('.sheet-body');box.replaceChildren();const status=document.createElement('p');status.className='sheet-empty';status.setAttribute('role','status');status.textContent=message||deviceMessage||(deviceScanning?'Searching… Devices appear here as they are found.':busy()?'Stop the current operation before disconnecting a device.':'Manage your machine and scale connections.');box.append(status);
  const matches=inventory.filter(d=>!deviceType||d.type===deviceType);
  for(const device of matches){
   const row=document.createElement('div');row.className='device-row';row.dataset.deviceId=device.id;row.dataset.state=device.state;
   const detail=document.createElement('div'),name=document.createElement('strong'),state=document.createElement('small');name.textContent=device.name;state.textContent=(device.type==='machine'?'Machine':device.type==='scale'?'Scale':'Device')+' · '+device.state;detail.append(name,state);
   const button=document.createElement('button'),connected=device.state==='connected',action=deviceActions.get(device.id);button.className='device-choice';button.dataset.deviceAction=connected?'disconnect':'connect';button.textContent=action||(deviceConnectionAttempts.has(device.id)?'Connecting…':null)||(device.state==='connecting'?'Connecting…':device.state==='disconnecting'?'Disconnecting…':connected?'Disconnect':'Connect');button.setAttribute('aria-label',(connected?'Disconnect ':'Connect ')+device.name);button.disabled=!!action||deviceConnectionAttempts.has(device.id)||['connecting','disconnecting'].includes(device.state)||busy()||!!requestedState;
   const feedback=deviceFeedback.get(device.id);if(feedback){button.dataset.connectionFeedback=feedback.result;button.style.setProperty('--connection-feedback-elapsed',-(performance.now()-feedback.started)+'ms');if(feedback.result==='success'&&connected){button.innerHTML='<svg class="device-connected-tick" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg><span>Connected</span>';button.setAttribute('aria-label',device.name+' connected');button.disabled=true;}}

   button.onclick=async()=>{if(deviceActions.has(device.id)||deviceConnectionAttempts.has(device.id)||busy()||requestedState)return;deviceMessage='';if(!connected)awaitDeviceConnection(device.id);deviceActions.set(device.id,connected?'Disconnecting…':'Connecting…');paintDevices();try{if(connected)await api.disconnect(device.id);else await api.connect(device.id);await refreshDevices();}catch(e){if(!connected)finishDeviceConnection(device.id,'error');deviceMessage=e.message+'. Try again.';}finally{deviceActions.delete(device.id);paintDevices();}refreshState().catch(()=>{});};row.append(detail,button);box.append(row);
  }
  if(!matches.length&&!deviceScanning&&!message&&!deviceMessage)status.textContent='No devices found. Turn the device on, then scan again.';
  const scanButton=document.createElement('button');scanButton.className='sheet-action';scanButton.textContent=deviceScanning?'Searching…':'Scan again';scanButton.disabled=deviceScanning;scanButton.onclick=()=>renderDevices(true);box.append(scanButton);
 }
 async function refreshDevices(){const revision=deviceRevision,value=await api.devices();if(revision===deviceRevision)devices(value);}
 async function renderDevices(scan=false){if(scan){if(deviceScanning)return;deviceScanning=true;deviceMessage='';}paintDevices();try{if(scan)await api.scan();await refreshDevices();}catch(e){deviceScanning=false;deviceMessage=e.message+'. Try again.';paintDevices();}}
 function openDevices(type=null){deviceType=type;deviceMessage='';actionError=null;render();connectionDialog.querySelector('h3').textContent=type==='scale'?'Your scale':'Devices';connectionDialog.showModal();renderDevices();}
 function subscribe(path,onData,onDisconnect,onConnect){let socket,retry=500;const open=()=>{if(disposed)return;socket=new WebSocket(api.base.replace(/^http/,'ws')+path);sockets.add(socket);socket.onopen=()=>{retry=500;onConnect?.();};socket.onmessage=event=>{try{onData(JSON.parse(event.data));}catch(e){console.warn('Decaid stream:',e.message);}};socket.onclose=()=>{sockets.delete(socket);onDisconnect?.();if(!disposed){const timer=setTimeout(()=>{retries.delete(timer);open();},retry);retries.add(timer);retry=Math.min(10000,retry*2);}};};open();}
 function profileRecord(){const state=controller.getState(),record=records.find(r=>r.id===state.profile.id)|| (workflow?.profile?workflowRecord(workflow.profile):null);return record?{...structuredClone(record),profile:structuredClone(workflow?.profile||record.profile)}:workflow?.profile?{id:null,profile:structuredClone(workflow.profile),isDefault:false,workflowOnly:true}:null;}
 async function saveProfile(profile,mode,sourceRecord){if(busy())throw new Error('Stop the current operation before saving a profile.');const original=sourceRecord||profileRecord();if(!original?.profile)throw new Error('Select a profile before editing.');if(mode==='update'&&!original.id)throw new Error('Save a new version of this workflow recipe.');if(mode==='update'&&original.isDefault)throw new Error('Save a new version of this bundled profile.');const saved=await serialize(()=>mode==='update'?api.updateProfile(original.id,profile):api.createProfile(profile,original.id||undefined));if(mode==='copy'&&saved.profile.title!==profile.title)throw new Error('These brewing settings already exist as '+saved.profile.title+'. Change a setting or select that profile.');if(mode==='update'&&saved.id!==original.id){favourites=favourites.map(id=>id===original.id?saved.id:id);localStorage.setItem('decaidplus:favourites:v1',JSON.stringify(favourites));}await loadProfiles();return saved;}
 async function manageRecipeLibrary(task){if(busy()||pending||requestedState||!online)throw Error('Wait until Decaid is connected and idle.');let result;await serialize(async()=>{if(busy()||requestedState||!online)throw Error('Wait until Decaid is connected and idle.');result=await task(api);await loadProfiles();renderFavourites();});window.dispatchEvent(new Event('atelierrecipelibrarychange'));return result;}
 async function applyEditedProfile(record,dose){if(busy())throw new Error('Stop the current operation before selecting the saved profile.');const targetSaved=flushTarget();await serialize(async()=>{await targetSaved;applyWorkflow(await api.setWorkflow({profile:record.profile,context:{targetYield:Number(record.profile.target_weight)||0,targetDoseWeight:dose,...(window.decaidDye?.profileContextPatch(workflow?.context)||{})}}));});renderFavourites();}
 async function applyWakeProfile(id,mark,stillCurrent){const targetSaved=flushTarget();return serialize(async()=>{await targetSaved;if(!stillCurrent()||maintenance()||snapshot?.state?.state!=='idle')return;const current=await api.workflow();const copy=structuredClone(current.profile);delete copy.target_weight;delete copy.target_volume;if(mark&&JSON.stringify(copy)!==mark)return;const record=records.find(r=>r.id===id&&r.visibility!=='deleted');if(!record)throw Error('The wake recipe is no longer in your library. Choose it again in Settings.');if(!stillCurrent()||maintenance()||snapshot?.state?.state!=='idle')return;applyWorkflow(await api.setWorkflow({profile:record.profile,context:{targetYield:Number(record.profile.target_weight)||0,...(window.decaidDye?.profileContextPatch(current?.context)||{})}}));renderFavourites();});}
 async function setGrinderContext(value){if(busy())throw Error('Finish the current operation first.');const targetSaved=flushTarget();return serialize(async()=>{await targetSaved;if(maintenance())throw Error('Finish maintenance first.');applyWorkflow(await api.setWorkflow({context:{grinderSetting:value}}));});}
 async function applyWorkflowPatch(buildPatch,profileId){const device=machineDevice()?.id;if(busy()||requestedState||!online||!machineDevice())throw Error('Connect the machine and finish the current operation first.');const targetSaved=flushTarget();return serialize(async()=>{await targetSaved;if(busy()||requestedState||!online||machineDevice()?.id!==device)throw Error('The machine is busy or disconnected.');const current=await api.workflow();const patch=await buildPatch(structuredClone(current));if(!patch||typeof patch!=='object')throw Error('The recipe could not be applied.');if(busy()||requestedState||!online||machineDevice()?.id!==device)throw Error('The machine changed state. Try again when ready.');const value=await api.setWorkflow(patch);applyWorkflow(value,false,profileId?{id:profileId,profile:value.profile}:null);renderFavourites();return value;});}
 function setBrewTemperature(target,source,device){
  return applyWorkflowPatch(current=>{
   if(device!==machineDevice()?.id||!['idle','heating','preheating'].includes(operationState()))throw Error('The machine changed state. Reopen temperature when ready.');
   if(!current.profile||withoutYield(current.profile)!==withoutYield(source.profile))throw Error('The active recipe changed. Reopen temperature to adjust it.');
   window.AtelierDyeModel.shiftTemperature(current.profile,target,105);
   return {profile:current.profile};
  },source.id);
 }
 window.decaidGateway={manageRecipeLibrary,applyDyeWorkflow:applyWorkflowPatch,setBrewTemperature,setGrinderContext,applyWakeProfile,profileRecord,saveProfile,applyEditedProfile,setTarget,selectProfile,brewOrStop,openDevices,renderHardware:render,command:state=>command(state).catch(()=>false),servicePhase:()=>snapshot?.state?.substate==='preparingForShot'?'Preparing steam':'Steaming',getState:()=>({online,ready:ready(),machineId:machineDevice()?.id,machine:machineDevice()?.name,mode:operationState(),reportedMode:snapshot?.state?.state,substate:snapshot?.state?.substate,steamTemperature:snapshot?.steamTemperature,machineInfo:machineInfo?{...machineInfo}:null,machineModel:machineInfo?.model,snapshotTimestamp:snapshot?.timestamp,waterLevels:waterLevels?{...waterLevels}:null,grinderDeviceId:inventory.find(d=>d.type==='grinder'&&d.state==='connected')?.id,scaleConnected,pending,targetPending,requestPending:!!requestedState,groupHeadActive:machineInfo?.GHC===true})};
 window.decaidHardware.canBrew=()=>ready()&&!!workflow&&pending===0;window.decaidHardware.sleep=()=>command('sleeping');window.decaidHardware.wake=()=>command('idle');
 screen.querySelector('.profile-title').textContent='Loading profile';screen.querySelector('.recipe .meta').textContent='Reading your Decaid workflow…';
 screen.querySelector('.simulator-control').textContent='Devices';screen.querySelector('.simulator-control').setAttribute('aria-label','Devices');screen.querySelector('.simulator-control').onclick=()=>openDevices();
 profileDialog.querySelector('.sheet-footnote').textContent='Profiles from your Decaid library. Favourites are saved on this tablet.';
 const motionPanel=document.querySelector('.motion-lab');if(motionPanel)appearanceDialog.querySelector('.sheet-body').append(motionPanel);
 const style=document.createElement('style');style.textContent='html,body{background:#000}#board{width:100%;max-width:none}.direction{margin:0}.screen.atelier{min-height:calc(100dvh - 16px);border-color:#1c2425}.device-choice{margin-bottom:10px}.sheet-body>.motion-lab{margin-top:26px}.machine-health{cursor:pointer}.selection-sheet .favourite-profile{font-size:12px}';document.head.append(style);
 screen.querySelector('.machine-health').onclick=()=>{if(!machineDevice())openDevices('machine');};
 async function boot(){try{await refreshDevices();online=true;await loadProfiles();await refreshWorkflow();await refreshMachineInfo().catch(()=>{});await refreshState();if(scaleConnected)try{const info=await api.scaleInfo();battery=info.batteryLevel??null;}catch{}render();}catch(e){online=false;render();error('Decaid: '+e.message);}}
 subscribe('/ws/v1/devices',value=>{online=true;devices(value);if(machineDevice())refreshState().catch(()=>{});},()=>{cancelRequest();online=false;snapshot=null;lastService=null;core.snapshot(null,machineDevice()?.id);window.decaidService?.reflect(null,0);render();},seedWater);
 subscribe('/ws/v1/machine/snapshot',ingest,()=>{waterGeneration++;waterLevels=null;cancelRequest();snapshot=null;lastService=null;core.snapshot(null,machineDevice()?.id);window.decaidService?.reflect(null,0);render();},seedWater);
 subscribe('/ws/v1/scale/snapshot',value=>{if(value.status){scaleConnected=value.status==='connected';core.scaleStatus(scaleConnected);}else{scaleConnected=true;battery=value.battery??battery;core.scale(value);}render();},()=>{scaleConnected=false;core.scaleStatus(false);render();});
 subscribe('/ws/v1/machine/waterLevels',value=>{waterRevision++;waterLevels=value;window.dispatchEvent(new Event('decaidgatewaychange'));},()=>{waterGeneration++;waterLevels=null;window.dispatchEvent(new Event('decaidgatewaychange'));},seedWater);
 window.addEventListener('decaidmaintenancechange',()=>{if(maintenance())cancelRequest();render();});window.addEventListener('decaidpreferenceschange',render);
 const poll=setInterval(async()=>{if(document.hidden||firmwareTransfer())return;try{await refreshDevices();online=true;await refreshState();render();}catch{cancelRequest();online=false;render();}},20000);boot();
 window.addEventListener('pagehide',()=>{disposed=true;cancelRequest();clearInterval(poll);deviceConnectionAttempts.forEach(clearTimeout);deviceFeedback.forEach(value=>clearTimeout(value.timer));clearTimeout(targetTimer);clearTimeout(requestTimer);retries.forEach(clearTimeout);sockets.forEach(socket=>socket.close());});
})();
