(() => {
 'use strict';
 const gateway=window.decaidGateway,prefs=window.decaidPreferences;
 const trigger=document.querySelector('.tablet-header .machine-temperature');
 if(!gateway||!trigger)return;
 const dialog=makeDialog('Brew temperature','');
 dialog.classList.add('brew-temperature-dialog');
 dialog.setAttribute('aria-label','Brew temperature');
 dialog.querySelector('.sheet-body').innerHTML=`
  <label class="brew-temperature-entry">
   <input type="number" required step="any" inputmode="none" aria-label="Brew temperature">
   <span></span>
   <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m4 16 12-12 4 4-12 12H4Z M14 6l4 4"/></svg>
  </label>
  <input type="range" step="0.5" aria-label="Target brew temperature">
  <div class="brew-temperature-limits"><span></span><span></span></div>
  <p class="brew-temperature-note">Set the first step. All steps shift equally for upcoming shots. Select the recipe again on Brew to restore its saved settings.</p>
  <p role="alert"></p>
  <button type="button" class="sheet-action" data-apply-temperature>Apply temperature</button>`;
 const number=dialog.querySelector('[type=number]'),slider=dialog.querySelector('[type=range]'),unit=dialog.querySelector('label span');
 const [lower,upper]=dialog.querySelectorAll('.brew-temperature-limits span');
 const error=dialog.querySelector('[role=alert]'),apply=dialog.querySelector('[data-apply-temperature]');
 let source,device,first,min,max,target,saving=false;
 const display=value=>Number(prefs.toDisplayTemperature(value).toFixed(1));
 const editable=state=>state.online&&state.machineId&&!state.requestPending&&['idle','heating','preheating'].includes(state.mode)&&!window.decaidMaintenance?.getState().active;
 function update(value,resetRange=false){
  // Imported profiles can have finer steps than the DE1's half-degree grid.
  target=value===first?first:Math.max(min,Math.min(max,Math.round(value*2)/2));
  if(resetRange){
   slider.min=Math.max(min,Math.min(80,Math.floor(target)));slider.max=Math.min(max,Math.max(100,Math.ceil(target)));
   lower.textContent=prefs.formatTargetTemperature(+slider.min);upper.textContent=prefs.formatTargetTemperature(+slider.max);
  }
  slider.value=target;slider.setAttribute('aria-valuetext',prefs.formatTargetTemperature(target));
  slider.style.setProperty('--filled',100*(target-slider.min)/Math.max(.5,slider.max-slider.min)+'%');
  number.value=display(target);number.style.width=(number.value.length+.3)+'ch';
  error.textContent='';apply.disabled=target===first;
 }
 trigger.addEventListener('click',event=>{
  const state=gateway.getState();
  if(!state.machineId||!state.online||!state.mode)return;
  event.stopPropagation();
  if(saving)return;
  if(!editable(state)){notify('Adjust temperature when the machine is idle or heating.');return;}
  source=gateway.profileRecord();
  const temperatures=source?.profile.steps?.map(step=>step.temperature);
  if(!temperatures?.length||!temperatures.every(Number.isFinite)){notify('Select a recipe with brew temperatures first.');return;}
  device=state.machineId;first=temperatures[0];
  // Leave room for the hottest and coolest steps of a multi-temperature recipe.
  min=Math.ceil((first-Math.min(...temperatures))*2)/2;
  max=Math.floor((first+105-Math.max(...temperatures))*2)/2;
  if(max<=min){notify('Adjust the individual step temperatures in the recipe editor.');return;}
  dialog.querySelector('.sheet-header p').textContent=source.profile.title;
  number.min=display(min);number.max=display(max);unit.textContent='°'+prefs.temperatureUnit();
  update(first,true);dialog.showModal();
 });
 slider.oninput=()=>update(slider.valueAsNumber);
 number.oninput=()=>{if(number.validity.valid)update(prefs.fromDisplayTemperature(number.valueAsNumber),true);};
 apply.onclick=async()=>{
  if(saving||target===first)return;
  saving=true;apply.disabled=slider.disabled=number.disabled=true;apply.textContent='Applying…';error.textContent='';
  try{
   const result=await gateway.setBrewTemperature(target,source,device);
   if(result.profile?.steps?.[0]?.temperature!==target)throw Error('Decaid did not confirm the new temperature. Check the active recipe.');
   dialog.close();
  }catch(e){error.textContent=e.message;}
  finally{saving=false;apply.disabled=slider.disabled=number.disabled=false;apply.textContent='Apply temperature';}
 };
 window.addEventListener('decaidgatewaychange',()=>{
  if(!dialog.open)return;
  const state=gateway.getState();
  if(state.machineId!==device||!editable(state)){
   if(number===document.activeElement)number.blur();
   document.querySelector('.atelier-number-dialog[open]')?.close();
   dialog.close();
  }
 });
})();
