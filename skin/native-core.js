(() => {
 const screen=document.querySelector('[data-option="atelier"]');
 let profile={id:'',name:'Choose a profile',short:'Choose profile',dose:0,yield:36,temperature:93},target=36,running=false,view='brew',connected=false,hasScale=false,readings={time:0,weight:null,pressure:null,flow:null,temperature:null};
 let samples=[],shotStart=null,previousMode=null,shotId=0,revision=0,lastMachineAt=0,lastReceivedAt=0,currentMachineId=null;
 const known=value=>typeof value==='number'&&Number.isFinite(value)?value:null;
 const timestamp=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?Date.parse(value):typeof value==='number'&&Number.isFinite(value)?value:null;
 function elapsed(value){const exact=timestamp(value?.timestamp),received=Date.now(),at=exact??(lastMachineAt?lastMachineAt+Math.max(0,received-lastReceivedAt):received);return {time:Math.max(0,(at-shotStart)/1000),timing:exact===null?'received':'machine'};}
 function recordSample(sample){let low=0,high=samples.length;while(low<high){const middle=(low+high)>>1;if(samples[middle].time<sample.time)low=middle+1;else high=middle;}let same=low;while(same<samples.length&&samples[same].time===sample.time&&samples[same].source!==sample.source)same++;if(same<samples.length&&samples[same].time===sample.time&&samples[same].source===sample.source)samples[same]=sample;else samples.splice(low,0,sample);if(samples.length>24000)samples.splice(0,samples.length-24000);revision++;}
 const getSamples=()=>samples.map(sample=>({...sample}));
 const getGraphData=(options={})=>({shotId,revision,running,recording:previousMode==='espresso',connected,hasScale,profileName:profile.name,profileTemperature:profile.temperature,samples:options.metadataOnly?undefined:getSamples()});
 makeGraph(screen.querySelector('[data-panel="graph"]'),'atelier-native');
 const range=screen.querySelector('.target-range');
 const text=(element,value)=>{if(element&&element.textContent!==String(value))element.textContent=String(value);};
 function paint(){
  const unit=screen.querySelector('[data-read=temperature]')?.nextElementSibling;if(unit&&/°[CF]/.test(unit.textContent))text(unit,'°'+(window.decaidPreferences?.temperatureUnit()||'C'));
  screen.querySelectorAll('[data-read]').forEach(el=>{const key=el.dataset.read;text(el,(!connected||(key==='weight'&&!hasScale)||!Number.isFinite(readings[key]))?'—':key==='time'?Math.floor(readings.time/60)+':'+String(Math.floor(readings.time%60)).padStart(2,'0'):(key==='temperature'&&window.decaidPreferences?decaidPreferences.toDisplayTemperature(readings[key]):readings[key]).toFixed(1));});
  screen.querySelectorAll('[data-target]').forEach(el=>text(el,target));if(range.value!==String(target))range.value=target;const valueText=target>0?target+' grams':'Automatic weight stop off';if(range.getAttribute('aria-valuetext')!==valueText)range.setAttribute('aria-valuetext',valueText);text(screen.querySelector('[data-yield-max]'),range.max+' g');
  if(!window.decaidGraph)text(screen.querySelector('[data-graph-weight]'),hasScale&&Number.isFinite(readings.weight)?readings.weight.toFixed(1):'—');
  const progress=Math.min(100,Math.max(0,(target>0&&Number.isFinite(readings.weight)?readings.weight/target*100:0)))+'%';if(screen.style.getPropertyValue('--shot-progress')!==progress)screen.style.setProperty('--shot-progress',progress);
  screen.classList.toggle('brewing',running);screen.querySelector('[data-brew]').classList.toggle('running',running);
  if(range.disabled!==running)range.disabled=running;screen.querySelectorAll('[data-adjust]').forEach(el=>{if(el.disabled!==running)el.disabled=running;});
  if(window.decaidGraph)window.decaidGraph.update();
  screen.dispatchEvent(new CustomEvent('shotdata',{detail:{shotId,revision,running,connected}}));
  screen.dispatchEvent(new CustomEvent('telemetry',{detail:{...readings,running,target}}));
 }
 function commitTarget(value){target=Math.max(0,Number(value)||0);range.min=0;range.max=Math.max(Number(range.max),target);screen.querySelector('.recipe .meta').textContent=profile.dose+' g in · '+target+' g out · '+(window.decaidPreferences?decaidPreferences.formatTargetTemperature(profile.temperature):profile.temperature+' °C');paint();screen.dispatchEvent(new CustomEvent('targetchange',{detail:{target}}));}
 function setTarget(value,options){if(running||window.decaidService?.isActive())return;window.decaidGateway?.setTarget(value,options);}
 function setProfile(value){if(running||window.decaidService?.isActive())return false;window.decaidGateway?.selectProfile(value.id);return true;}
 function commitProfile(value){const changed=['id','name','short','dose','yield','temperature'].some(key=>profile[key]!==value[key]);profile=value;range.min=0;range.max=Math.max(1,Math.ceil(profile.yield*2),target);screen.querySelector('.recipe .meta').textContent=profile.dose+' g in · '+target+' g out · '+(window.decaidPreferences?decaidPreferences.formatTargetTemperature(profile.temperature):profile.temperature+' °C');if(changed)screen.dispatchEvent(new CustomEvent('profilechange',{detail:profile}));screen.dispatchEvent(new CustomEvent('targetchange',{detail:{target}}));paint();}
 function snapshot(value,machineId){
  if(typeof machineId==='string'&&machineId.trim()){
   if(currentMachineId&&machineId!==currentMachineId){samples=[];shotStart=null;previousMode=null;lastMachineAt=0;lastReceivedAt=0;shotId++;revision++;readings={time:0,weight:null,pressure:null,flow:null,temperature:null};screen.classList.remove('shot-complete');}
   currentMachineId=machineId;
  }
  const wasConnected=connected;connected=!!value;const mode=value?.state?.state;
  if(!value){if(wasConnected&&previousMode==='espresso'&&shotStart!==null)recordSample({...elapsed(),source:'machine',pressure:null,flow:null,temperature:null,available:false});running=false;readings.pressure=null;readings.flow=null;readings.temperature=null;paint();return;}
  const received=Date.now(),frameAt=timestamp(value.timestamp)??received;
  if(mode==='espresso'&&previousMode!=='espresso'){shotStart=frameAt;shotId++;revision++;samples=[];readings={...readings,time:0,weight:null};screen.classList.remove('shot-complete');}
  lastMachineAt=frameAt;lastReceivedAt=received;running=mode==='espresso';
  readings.pressure=known(value.pressure);readings.flow=known(value.flow);readings.temperature=known(value.groupTemperature)??known(value.mixTemperature);
  if(running){const point=elapsed(value);readings.time=Math.max(readings.time,point.time);recordSample({...point,source:'machine',pressure:readings.pressure,flow:readings.flow,temperature:readings.temperature,available:true});}
  else if(previousMode==='espresso'){screen.classList.add('shot-complete');revision++;}
  previousMode=mode;paint();
 }
 function scale(value){
  if(known(value?.weight)!==null){hasScale=true;readings.weight=value.weight;if(previousMode==='espresso'&&shotStart!==null)recordSample({...elapsed(value),source:'scale',weight:value.weight,available:true});}
  else if(value&&Object.prototype.hasOwnProperty.call(value,'weight')){readings.weight=null;if(previousMode==='espresso'&&shotStart!==null)recordSample({...elapsed(value),source:'scale',weight:null,available:false});}
  paint();
 }
 function scaleStatus(value){hasScale=value;if(!value){readings.weight=null;if(previousMode==='espresso'&&shotStart!==null)recordSample({...elapsed(),source:'scale',weight:null,available:false});}paint();}
 function switchView(next){view=next;if(screen.dataset.activeView!==view)screen.dataset.activeView=view;screen.querySelectorAll('[data-view]').forEach(el=>{const selected=String(el.dataset.view===view);if(el.getAttribute('aria-selected')!==selected)el.setAttribute('aria-selected',selected);});screen.querySelectorAll('[data-panel]').forEach(el=>{const hidden=el.dataset.panel!==view;if(el.hidden!==hidden)el.hidden=hidden;});window.decaidGraph?.update();}
 range.addEventListener('input',event=>{const raw=Number(event.target.value),value=window.decaidYieldAppearance?.quantize(raw,Number(range.min),Number(range.max))??raw;event.target.value=value;if(value!==target)setTarget(value);});screen.querySelectorAll('[data-adjust]').forEach(el=>el.onclick=()=>setTarget(target+Number(el.dataset.adjust)));
 screen.querySelector('[data-brew]').onclick=()=>window.decaidGateway?.brewOrStop();screen.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>switchView(el.dataset.view));
 const controller={screen,setTarget,setProfile,stop:()=>window.decaidGateway?.command('idle'),getState:()=>({profile,target,running,readings:{...readings},view})};window.decaidConcepts=[controller];window.addEventListener('decaidpreferenceschange',()=>{commitTarget(target);});window.decaidNativeCore={snapshot,scale,scaleStatus,commitTarget,commitProfile,paint,getSamples,getGraphData};screen.dataset.activeView=view;paint();
})();
