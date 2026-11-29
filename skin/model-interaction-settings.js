(() => {
 const screen=window.decaidConcepts?.[0]?.screen,workspace=screen?.querySelector('.atelier-workspace');
 const cup=workspace?.querySelector('.cup-switch-button');
 if(!workspace||!cup)return;

 const key='decaidplus:model-interaction:v1',defaults={mode:'orbit',allowBack:false,allowBottom:false,rotationSensitivity:1,zoomSensitivity:1,minZoom:.65,maxZoom:2.2,defaultZoom:1.15,damping:.1,placement:'left'};
 const listeners=new Set(),toolbar=cup.closest('.workspace-toolbar')||document.createElement('div');
 toolbar.classList.add('workspace-toolbar','model-toolbar');
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','3D machine controls');
 if(!toolbar.parentNode)workspace.prepend(toolbar);
 toolbar.append(cup);cup.type='button';cup.classList.add('model-toolbar-icon');
 const recenter=document.createElement('button');recenter.type='button';recenter.className='model-toolbar-icon model-recenter';
 recenter.setAttribute('aria-label','Recenter 3D machine');recenter.title='Recenter 3D machine';recenter.dataset.tooltip='Recenter 3D machine';
 recenter.innerHTML='<svg class="model-recenter-symbol" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 3H3v4M17 3h4v4M21 17v4h-4M7 21H3v-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.6"/><path d="M12 6v2m0 8v2M6 12h2m8 0h2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><svg class="model-recenter-check" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 12 4 4 8-8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const live=document.createElement('span');live.className='model-toolbar-live';live.setAttribute('role','status');live.setAttribute('aria-live','polite');
 toolbar.append(recenter,live);
 let feedbackTimer=0,disposed=false;

 const controller=()=>window.decaidMachine?.interaction;
 function stored(){try{const value=JSON.parse(localStorage.getItem(key)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return {};}}
 function state(){return controller()?.getState?.()||{preferences:{...defaults,...stored()},paused:false};}
 function preferences(){return{...defaults,...state().preferences};}
 function render(){
  if(disposed)return;
  const current=state(),placement=current.preferences?.placement==='right'?'right':'left';
  toolbar.dataset.placement=placement;workspace.dataset.modelTools=placement;
  recenter.disabled=!controller()||!!current.paused;
  recenter.title=recenter.disabled?(controller()?'3D view is paused':'3D view is loading'):'Recenter 3D machine';
  if(!recenter.classList.contains('is-confirmed'))recenter.dataset.tooltip=recenter.title;
  listeners.forEach(listener=>listener());
 }
 function update(patch){
  const api=controller();
  if(api)api.setPreferences(patch);
  else if(Object.keys(patch).every(name=>name==='placement')){
   const value={...stored(),placement:patch.placement==='right'?'right':'left'};
   try{localStorage.setItem(key,JSON.stringify(value));}catch{throw Error('Could not save the shortcut position on this tablet.');}
  }else throw Error('The 3D view is still loading. Try again when the machine appears.');
  render();
 }
 // Keep the accessible label without hover/focus tooltips on the cup shortcut.
 cup.removeAttribute('title');delete cup.dataset.tooltip;
 function recenterView(){
  if(recenter.disabled||disposed)return;
  try{
   controller().recenter();clearTimeout(feedbackTimer);
   recenter.classList.remove('is-confirmed');void recenter.offsetWidth;recenter.classList.add('is-confirmed');
   live.textContent='';
   feedbackTimer=setTimeout(()=>{recenter.classList.remove('is-confirmed');recenter.dataset.tooltip=recenter.title;live.textContent='';},1600);
  }catch(error){live.textContent=error.message||'The 3D view could not be centred. Try again.';}
 }
 recenter.addEventListener('click',recenterView);

 const extensions=window.decaidSettingsExtensions||(window.decaidSettingsExtensions={});
 extensions['model-interaction']=(panel,h)=>{
  h.note(panel,'Drag the machine to look around. Pinch, scroll, or use the + and − keys while the 3D view is focused to zoom. Changes save on this tablet.');
  const result=h.node('p','settings-result model-interaction-result');result.setAttribute('role','status');panel.append(result);
  const controls=[],choices=[],cameraOnly=[];
  const card=title=>{const element=h.node('section','settings-card model-interaction-card');element.append(h.node('h4','',title));panel.append(element);return element;};
  const apply=patch=>{try{update(patch);result.classList.remove('is-error');result.textContent='Saved';}catch(error){result.classList.add('is-error');result.textContent=error.message;}};
  function choice(parent,id,label,description,kind,patch){
   const button=h.button('',()=>apply(patch),'model-interaction-choice');button.dataset[kind]=id;button.append(h.node('strong','',label),h.node('span','',description));parent.append(button);choices.push({button,id,kind});if(kind==='interactionMode')cameraOnly.push(button);return button;
  }
  h.note(panel,'Default machine size is now in Machine appearance, alongside the live preview.');
  const placement=card('Shortcut position'),placementGrid=h.node('div','model-placement-options');placement.append(placementGrid);
  for(const [id,label,description]of [['left','Left','Below the left favourite'],['right','Right','Below the right favourite']]){
   const button=choice(placementGrid,id,label,description,'toolPlacement',{placement:id}),preview=h.node('span','model-placement-preview '+id);preview.setAttribute('aria-hidden','true');preview.innerHTML='<span class="placement-favourites"><i></i><i></i><i></i><i></i><i></i></span><span class="placement-icons"><i></i><i></i></span>';button.prepend(preview);
  }
  h.note(placement,'Cup on top, Recenter directly below. Both move together.');

  const rotation=card('Rotation'),modeGrid=h.node('div','model-mode-options');rotation.append(modeGrid);
  choice(modeGrid,'side-to-side','Side to side','Rotate horizontally. Keep the camera at the same height.','interactionMode',{mode:'side-to-side',allowBack:false});
  choice(modeGrid,'orbit','Orbit','Explore the top and sides. The back and bottom start hidden.','interactionMode',{mode:'orbit',allowBack:false});
  choice(modeGrid,'free','Free orbit','Circle the whole machine. Includes the back; bottom stays optional.','interactionMode',{mode:'free',allowBack:true});
  const bounds=h.node('div','model-interaction-grid');rotation.append(bounds);
  function toggle(parent,name,label,description){
   const row=h.node('label','settings-field is-toggle'),input=h.node('input');input.type='checkbox';input.dataset.interactionField=name;input.setAttribute('aria-label',label);row.append(h.node('span','',label),input,h.node('small','',description));parent.append(row);controls.push({input,name});cameraOnly.push(input);
   input.onchange=()=>{const patch={[name]:input.checked};if(name==='allowBack'&&!input.checked&&preferences().mode==='free')patch.mode='orbit';apply(patch);};return input;
  }
  toggle(bounds,'allowBack','Allow back view','Continue around the rear of the machine. Free orbit turns this on.');
  toggle(bounds,'allowBottom','Allow bottom view','Look underneath the machine in Orbit or Free orbit.');
  const tuning=card('Feel & zoom'),rangeGrid=h.node('div','model-interaction-grid');tuning.append(rangeGrid);
  function range(name,label,min,max,step,description,format,parent=rangeGrid){
   const row=h.node('label','model-interaction-range'),heading=h.node('span','model-range-heading'),input=h.node('input'),output=h.node('output');
   heading.append(h.node('span','',label),output);input.type='range';input.min=min;input.max=max;input.step=step;input.dataset.interactionField=name;input.setAttribute('aria-label',label);row.append(heading,input,h.node('small','',description));parent.append(row);controls.push({input,name,output,format});cameraOnly.push(input);input.oninput=()=>apply({[name]:Number(input.value)});
  }
  const multiplier=value=>Number(value).toFixed(2).replace(/0$/,'')+'×';
  range('rotationSensitivity','Rotation sensitivity',.25,3,.05,'Lower for precise movement; higher to travel further with each swipe.',multiplier);
  range('zoomSensitivity','Zoom sensitivity',.25,3,.05,'Adjust the response to pinch, mouse wheel and zoom controls.',multiplier);
  range('minZoom','Furthest view',.45,1,.05,'The smallest manual zoom. 1× is the original view.',multiplier);
  range('maxZoom','Closest view',1,3,.05,'The largest allowed zoom, including the animated shot view.',multiplier);
  range('damping','Motion smoothing',0,.25,.01,'Higher adds a softer glide. Reduced Motion uses an immediate response.',value=>value===0?'Off':Math.round(value*100)+'%');
  const reset=h.button('Reset camera controls',()=>apply(Object.fromEntries(Object.entries(defaults).filter(([name])=>!['placement','defaultZoom'].includes(name)))),'settings-revert');cameraOnly.push(reset);tuning.append(reset);
  const availability=h.node('p','settings-explanation model-interaction-availability');panel.append(availability);
  const refresh=()=>{
   const api=controller(),current=state(),prefs=preferences();
   for(const {button,id,kind}of choices)button.setAttribute('aria-pressed',String(id===prefs[kind==='toolPlacement'?'placement':'mode']));
   for(const {input,name,output,format}of controls){
    if(input.type==='checkbox')input.checked=!!prefs[name];
    else {input.value=prefs[name];output.value=format(Number(prefs[name]));input.setAttribute('aria-valuetext',output.value);const progress=(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min))*100;input.style.setProperty('--model-range-progress',progress+'%');}
   }
   for(const input of cameraOnly)input.disabled=!api;
   const bottom=controls.find(item=>item.name==='allowBottom').input;bottom.disabled=!api||prefs.mode==='side-to-side';
   availability.textContent=!api?'3D controls become available when the machine model has loaded. Shortcut position can be changed now.':current.paused?'The 3D view is paused. Your preferences are saved for when it resumes.':'Recenter returns to the three-quarter view at your saved default size.';
  };
  listeners.add(refresh);refresh();return()=>listeners.delete(refresh);
 };
 window.decaidModelInteractionSettings={getState:()=>({preferences:preferences(),ready:!!controller()}),setPlacement:placement=>update({placement}),setDefaultSize:value=>update({defaultZoom:value})};
 window.addEventListener('decaidmachineinteractionready',render);window.addEventListener('decaidmachineinteractionchange',render);
 window.addEventListener('pagehide',()=>{disposed=true;clearTimeout(feedbackTimer);listeners.clear();window.removeEventListener('decaidmachineinteractionready',render);window.removeEventListener('decaidmachineinteractionchange',render);});
 render();
})();
