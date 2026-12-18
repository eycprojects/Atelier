(() => {
 'use strict';
 const additions=window.decaidSettingsAdditions||(window.decaidSettingsAdditions={});
 const logoKey='decaidplus:machine-logo:v1';let logos={rear:true,front:true};try{const saved=JSON.parse(localStorage.getItem(logoKey));if(typeof saved==='boolean')logos.rear=saved;else if(saved&&typeof saved==='object')for(const side of ['rear','front'])if(typeof saved[side]==='boolean')logos[side]=saved[side];}catch{}
 function setLogos(patch={}){for(const side of ['rear','front'])if(typeof patch[side]==='boolean')logos[side]=patch[side];try{localStorage.setItem(logoKey,JSON.stringify(logos));}catch{}window.dispatchEvent(new CustomEvent('decaidmachinelogochange',{detail:{...logos,visible:logos.rear}}));return{...logos,visible:logos.rear};}
 window.decaidMachineLogo={getState:()=>({...logos,visible:logos.rear}),setVisible:(value,side='rear')=>setLogos({[side]:!!value}),setPreferences:setLogos};

 const render=(panel,h)=>{
  const finishes=[...panel.querySelectorAll('.finish-setting')];
  if(finishes.length!==2)return;
  const layout=h.node('div','machine-appearance-layout'),preview=h.node('section','machine-appearance-preview'),heading=h.node('div','machine-appearance-preview-heading'),stage=h.node('div','machine-appearance-stage'),status=h.node('p','machine-appearance-loading','Loading machine preview…'),controls=h.node('div','machine-finish-controls');
  heading.append(h.node('h4','','Machine preview'),h.node('span','','Live'));
  preview.append(heading,stage);stage.append(status);status.setAttribute('role','status');
  panel.insertBefore(layout,finishes[0]);layout.append(preview,controls);
  const edition=h.node('section','settings-card machine-edition'),editionChoices=h.node('div','machine-edition-choices');edition.append(h.node('h4','','Machine edition'),h.node('p','machine-finish-description','Choose the body and hardware together, then adjust the panel and grille below.'),editionChoices);controls.append(edition);
  for(const {id,name,swatch}of window.decaidMachineEditions){
   const coloured=id!=='black',note=coloured?'White tray and tablet · aluminium front and grille.':'Black body, tray and tablet.';
   const button=h.button('',()=>window.decaidAppearanceSettings.setPreferences({machineFinish:id,panel:coloured?'aluminium':'black',grille:coloured?'aluminium':'black'}),'machine-edition-choice');button.dataset.machineEdition=id;button.style.setProperty('--machine-edition-colour',swatch);button.style.setProperty('--machine-hardware-colour',coloured?'#edf1e9':'#273039');button.append(h.node('span','machine-edition-swatch'),h.node('strong','',name),h.node('small','',note));editionChoices.append(button);
  }
  const themeResult=h.node('p','settings-result'),matchTheme=h.button('Apply matching Atelier theme',()=>{try{const selected=window.decaidMachineEditions.find(item=>item.id===window.decaidAppearance.machineFinish)||window.decaidMachineEditions[0];window.decaidThemes.applyPreset(selected.theme);themeResult.textContent='Matching theme applied. Your previous look is saved in Atelier themes.';}catch(error){themeResult.textContent=error.message;}},'settings-action machine-match-theme');themeResult.setAttribute('role','status');edition.append(matchTheme,themeResult);
  function syncEdition(){const current=window.decaidAppearance.machineFinish||'black';editionChoices.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.machineEdition===current)));for(const input of panel.querySelectorAll('input[name=panel],input[name=grille]'))input.checked=input.value===window.decaidAppearance[input.name];}
  syncEdition();window.addEventListener('appearancechange',syncEdition);
  const cameraSetting=panel.querySelector('.camera-setting');
  const cameraInput=cameraSetting?.querySelector('input'),cameraLabel=cameraSetting?.querySelector('.camera-option');
  if(cameraLabel){for(const child of [...cameraLabel.childNodes])if(child.nodeType===Node.TEXT_NODE)child.remove();cameraLabel.append(h.node('span','camera-option-label','Animate shot camera'));}
  const cameraReplay=h.button('Replay camera preview',()=>api()?.playShot(),'settings-revert machine-camera-replay'),cameraHint=h.node('p','machine-camera-hint','Preview only · glides toward the cup, pauses, then returns.');
  if(cameraSetting){cameraSetting.append(cameraReplay,cameraHint);cameraSetting.classList.add('machine-camera-setting');}
  const sizeSection=h.node('section','settings-card machine-default-size'),sizeChoices=h.node('div','model-size-options'),sizeRange=h.node('label','model-interaction-range'),sizeHeading=h.node('span','model-range-heading'),sizeInput=h.node('input'),sizeOutput=h.node('output'),sizeResult=h.node('p','settings-result');sizeResult.setAttribute('role','status');
  sizeSection.append(h.node('h4','','Default machine size'),sizeChoices);sizeInput.type='range';sizeInput.min=.8;sizeInput.max=1.5;sizeInput.step=.05;sizeInput.dataset.interactionField='defaultZoom';sizeInput.setAttribute('aria-label','Default machine size');sizeHeading.append(h.node('span','','Size'),sizeOutput);sizeRange.append(sizeHeading,sizeInput);sizeSection.append(sizeRange);controls.append(sizeSection);
  const applySize=value=>{try{window.decaidMachine.interaction.setPreferences({defaultZoom:value});api()?.refreshSize();sizeResult.textContent='Default size saved';}catch(error){sizeResult.textContent=error.message||'The machine view is still loading.';}syncSize();};
  for(const [value,title,note]of [[1,'Original · 100%','More space around the machine.'],[1.15,'Balanced · 115%','Recommended for your tablet.'],[1.3,'Close · 130%','A closer view of the details.']]){const button=h.button('',()=>applySize(value),'model-interaction-choice');button.dataset.modelDefaultSize=value;button.append(h.node('strong','',title),h.node('span','',note));sizeChoices.append(button);}
  sizeInput.oninput=()=>applySize(Number(sizeInput.value));h.note(sizeSection,'Used on opening and recentering. Animated shots return to your starting view; pinching still gives you a temporary zoom.');sizeSection.append(h.button('View on main screen',()=>{panel.closest('dialog').close();document.querySelector('.screen.atelier [data-view=brew]')?.click();},'settings-action'),sizeResult);
  function syncSize(){const interaction=window.decaidMachine?.interaction,prefs=interaction?.getState().preferences;sizeChoices.querySelectorAll('button').forEach(button=>{button.disabled=!interaction;button.setAttribute('aria-pressed',String(prefs&&Math.abs(Number(button.dataset.modelDefaultSize)-prefs.defaultZoom)<.001));});sizeInput.disabled=!interaction;if(prefs){sizeInput.min=Math.max(.8,prefs.minZoom);sizeInput.max=Math.min(1.5,prefs.maxZoom);sizeInput.value=prefs.defaultZoom;sizeOutput.value=Math.round(prefs.defaultZoom*100)+'%';sizeInput.setAttribute('aria-valuetext',sizeOutput.value);sizeInput.style.setProperty('--model-range-progress',(prefs.defaultZoom-Number(sizeInput.min))/(Number(sizeInput.max)-Number(sizeInput.min))*100+'%');}}

  for(const finish of finishes){
   const key=finish.querySelector('input').name,panelFinish=key==='panel';
   finish.querySelector('strong').textContent=panelFinish?'Front panel':'Top cup grille';
   const description=h.node('p','machine-finish-description',panelFinish?'The vertical panel behind the group head and steam wand.':'The removable grille above the drip tray.');
   finish.querySelector('strong').after(description);
   const group=finish.querySelector('.finish-options');group.setAttribute('role','radiogroup');group.setAttribute('aria-label',panelFinish?'Front panel finish':'Top cup grille finish');
   controls.append(finish);
  }
  const logoSection=h.node('section','machine-logo-setting'),logoInputs=new Map();
  for(const [side,title,description]of [['front','Front Decent logo','The original mark at the lower right of the front panel.'],['rear','Rear Decent logo','The original mark on the rear exterior panel.']]){const label=h.node('label','machine-logo-toggle'),input=h.node('input'),copy=h.node('span');input.type='checkbox';input.checked=logos[side];input.dataset.machineLogo=side;input.setAttribute('aria-label',title);copy.append(h.node('strong','',title),h.node('small','',description));label.append(input,copy);logoSection.append(label);logoInputs.set(side,input);input.onchange=()=>window.decaidMachineLogo.setVisible(input.checked,side);}
  const logoPreview=h.button('View rear',()=>{const rear=api()?.getView()!=='rear';api()?.setView(rear?'rear':'front');logoPreview.textContent=rear?'View front':'View rear';logoPreview.setAttribute('aria-pressed',String(rear));},'settings-revert machine-logo-preview');logoPreview.setAttribute('aria-pressed','false');logoSection.append(logoPreview);controls.append(logoSection);
  const syncLogo=()=>{for(const[side,input]of logoInputs)input.checked=logos[side];logoPreview.disabled=!api();const rear=api()?.getView()==='rear';logoPreview.textContent=rear?'View front':'View rear';logoPreview.setAttribute('aria-pressed',String(rear));};window.addEventListener('decaidmachinelogochange',syncLogo);

  const note=panel.querySelector('.appearance-note');if(note)controls.append(note);
  const caption=h.node('p','machine-appearance-caption','Machine editions include the body, tray and tablet casing. Changes save automatically.');controls.append(caption);if(cameraSetting)controls.append(cameraSetting);
  const dialog=panel.closest('dialog'),reduced=matchMedia('(prefers-reduced-motion:reduce)');let disposed=false,failed=document.querySelector('[data-machine-stage]')?.dataset.modelUnavailable==='true';
  const api=()=>window.decaidMachine?.appearancePreview;
  function sync(){
   if(disposed)return;
   syncSize();
   const visible=dialog.open&&!panel.hidden;
   if(visible&&api()){status.hidden=true;api().mount(stage);preview.dataset.ready='true';}
   else{api()?.unmount();status.hidden=false;preview.dataset.ready='false';status.textContent=failed?'The 3D preview is unavailable on this device.':'Loading machine preview…';}
  }
  const previewState=()=>{syncLogo();const playing=api()?.getState().playing;cameraReplay.disabled=!api()||reduced.matches;cameraHint.textContent=reduced.matches?'Reduced Motion keeps the preview still.':playing?'Camera preview · returns to the starting view automatically.':'Preview only · glides toward the cup, pauses, then returns.';preview.dataset.playing=String(!!playing);};
  const cameraChange=()=>{if(cameraInput?.checked){sync();api()?.playShot();}else api()?.stopShot();previewState();};
  cameraInput?.addEventListener('change',cameraChange);window.addEventListener('decaidmachinepreviewchange',previewState);window.addEventListener('decaidmachineinteractionchange',syncSize);reduced.addEventListener('change',previewState);
  const changed=()=>{if(panel.hidden||!dialog.open||reduced.matches)return;stage.getAnimations().forEach(a=>a.cancel());stage.animate([{opacity:.78},{opacity:1}],{duration:240,easing:'ease-out'});};
  const unavailable=()=>{failed=true;sync();};
  const observer=new MutationObserver(sync);observer.observe(dialog,{attributes:true,attributeFilter:['open']});observer.observe(panel,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('decaidmachineinteractionready',sync);window.addEventListener('decaidmachineunavailable',unavailable);window.addEventListener('appearancechange',changed);sync();previewState();
  return()=>{disposed=true;window.removeEventListener('appearancechange',syncEdition);window.removeEventListener('decaidmachinelogochange',syncLogo);cameraInput?.removeEventListener('change',cameraChange);window.removeEventListener('decaidmachinepreviewchange',previewState);window.removeEventListener('decaidmachineinteractionchange',syncSize);reduced.removeEventListener('change',previewState);observer.disconnect();window.removeEventListener('decaidmachineinteractionready',sync);window.removeEventListener('decaidmachineunavailable',unavailable);window.removeEventListener('appearancechange',changed);api()?.unmount();};
 };
 additions.appearance=[...(Array.isArray(additions.appearance)?additions.appearance:additions.appearance?[additions.appearance]:[]),render];
})();
