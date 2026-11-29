(() => {
 'use strict';
 const key='decaidplus:atelier-themes:v1';
 const definitions=[
  ['atelier','Atelier Theme','Signature champagne with the original blue shimmer.','#dfc695','#b49459','#241e15','#f3ecdf'],
  ['champagne','Champagne','Soft gold, warm charcoal.','#dfc695','#b49459','#241e15','#f3ecdf'],
  ['copper','Copper','Burnished metal and toasted rose.','#e5aa87','#a56343','#2a1b17','#fff0e5'],
  ['glacier','Glacier','Icy light on deep blue-black.','#a9dce9','#438ba1','#15242b','#eefbff'],
  ['pearl','Obsidian pearl','Silver light, quiet monochrome.','#e1e0dc','#94979e','#202126','#f6f5f1'],
  ['porcelain','Porcelain','Warm white, brushed silver and deep charcoal.','#f4f3ef','#a6aaa8','#232523','#faf9f5'],
  ['rose','Rose quartz','Porcelain pink on dark garnet.','#efb9c8','#b76b83','#2b1a22','#fff0f4'],
  ['sage','Botanical','Silver sage and forest shadows.','#bed4ae','#739666','#1d261b','#f0f5e9'],
  ['ember','Ember','Amber light and deep burnt sienna.','#f7bc76','#c27637','#2e1d12','#fff1de'],
  ['amethyst','Amethyst','Smoky lilac with a soft silver edge.','#d4bce9','#9975ba','#241c30','#f6efff'],
  ['midnight','Blue hour','Moonlit blue on inky black.','#afcafa','#638cc5','#172133','#edf3ff'],
  ['sea-glass','Jade','Jade green, ivory and dark jade.','#6eceb2','#478e7d','#152723','#eff9f4'],
  ['powder-blue','Sky','Sky blue with porcelain white.','#9bcbeb','#5988af','#18232e','#f1f7fc'],
  ['blush-pink','Puff','Puff pink, ivory and warm plum.','#f7ced7','#b27d8d','#2a1d24','#fff2f5'],
  ['butter-yellow','Butter','Butter yellow, cream and espresso shadows.','#f5e1a4','#b29c52','#292416','#fff9e6']
 ];
 const hex=value=>typeof value==='string'&&/^#[a-f\d]{6}$/i.test(value);
 const rgb=value=>value.slice(1).match(/../g).map(part=>parseInt(part,16));
 function mix(a,b,t){return '#'+rgb(a).map((n,i)=>Math.round(n*(1-t)+rgb(b)[i]*t).toString(16).padStart(2,'0')).join('');}
 const defaultChrome={accent:'#dfc695',surface:'#17140f',raised:'#241e15',border:'#74654a',text:'#f3ecdf',muted:'#b9ad98',focus:'#efd9ad'};
 const presets=definitions.map(([id,name,note,accent,deep,raised,text])=>({id,name,note,deep,chrome:{accent,raised,text,surface:mix(raised,'#000000',.38),border:mix(accent,raised,.48),muted:mix(text,accent,.24),focus:mix(accent,'#ffffff',.25)}}));
 const atelierYield={"preset":"blue","fill":"#277fff","end":"#52d1ed","track":"#20262b","thumb":"#f4fcff","gradient":true,"animation":"adjust","texture":"organic","pixelSize":"small","thumbGrowth":25,"dragMotion":"smooth","dragStep":1,"dynamic":"wake","intensity":"gentle","motionSpeed":55,"dynamicIdle":false,"dynamicTouch":true};
 const fields={
  status:['waveColour','waveStyle'],
  appearance:['recipeOutline','recipeFill','recipeText','brewFill','brewText','brewOutline','brewStyle','brewTheme','recipeTheme','animateBrew'],
  sidebar:['look','finish','color','animation'],
  yield:['preset','fill','end','track','thumb','gradient','animation','texture','pixelSize','thumbGrowth','dragMotion','dragStep','dynamic','intensity','motionSpeed','dynamicIdle','dynamicTouch'],
  shot:['style','colour','particleSize','particleAmount','speed','intensity'],
  completion:['enabled','style','colourMode','colourPreset','colour','brightness','thickness','speed','duration','repeat','previewTarget'],
  summary:['mode','entrance','arrival','arrivalDuration','effect','entry','transition','colour','strength','duration','briefSeconds'],
  messages:['mode','categories','rotation','interval','duration','speed','font','motion','text','background','outline'],
  tabs:['style','speed','intensity','viewStyle','viewSpeed'],
  clock:['style','font','clockColor','hour24','date','drift','clockSize','dateSize','quoteSize','size','quoteFont','quoteColor','quoteAnimation','quoteAnimationSpeed','quoteMotion']
 };
 const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
 function cleanParts(value){
  if(!plain(value))throw Error('This file has no Atelier appearance settings.');
  const parts={};for(const [area,names]of Object.entries(fields)){if(!plain(value[area]))continue;parts[area]={};for(const name of names){const item=value[area][name];if(typeof item==='string'&&item.length<=160||typeof item==='boolean'||typeof item==='number'&&Number.isFinite(item))parts[area][name]=item;else if(area==='messages'&&name==='categories'&&Array.isArray(item))parts[area][name]=item.filter(x=>typeof x==='string'&&x.length<30).slice(0,10);}}
  if(plain(value.motion)){parts.motion={};for(const name of ['particle','glow'])if(hex(value.motion[name])||name==='glow'&&value.motion[name]===null)parts.motion[name]=value.motion[name];for(const name of ['effectStyle','particleSize','glowVariant'])if(typeof value.motion[name]==='string'&&value.motion[name].length<50)parts.motion[name]=value.motion[name];for(const name of ['particleAmount','glowBrightness','glowMovement','glowSpeed'])if(Number.isFinite(value.motion[name]))parts.motion[name]=value.motion[name];}
  if(plain(value.services)){parts.services={};for(const id of ['flush','steam','hotWater','steamRinse'])if(plain(value.services[id])){parts.services[id]={};for(const field of ['fill','outline','icon','active'])if(hex(value.services[id][field]))parts.services[id][field]=value.services[id][field].toLowerCase();}}
  return parts;
 }
 function cleanLook(value){
  if(!plain(value)||!plain(value.chrome))throw Error('Choose an Atelier theme file.');
  const chrome={};for(const name of Object.keys(defaultChrome)){if(!hex(value.chrome[name]))throw Error('Theme colour “'+name+'” is invalid.');chrome[name]=value.chrome[name].toLowerCase();}
  return {chrome,parts:cleanParts(value.parts)};
 }
 function parseExport(value){if(!plain(value)||value.format!=='atelier-theme'||value.version!==1)throw Error('Choose an Atelier theme JSON exported by this app.');return {name:typeof value.name==='string'?value.name.trim().slice(0,60)||'Imported theme':'Imported theme',...cleanLook(value)};}
 if(typeof module!=='undefined'&&module.exports){module.exports={key,presets,defaultChrome,cleanLook,parseExport,atelierYield};return;}
 if(typeof window==='undefined'||!window.DECAID_NATIVE)return;
 const root=document.documentElement,listeners=new Set(),clone=value=>JSON.parse(JSON.stringify(value));let applying=false,disposed=false;
 let library={saved:[],active:null,chrome:null,reference:null};
 try{const stored=JSON.parse(localStorage.getItem(key)||'null');if(plain(stored)){library.saved=(Array.isArray(stored.saved)?stored.saved:[]).flatMap(item=>{try{return [{id:String(item.id).slice(0,100),name:String(item.name).slice(0,60),at:typeof item.at==='string'?item.at:'',automatic:item.automatic===true,...cleanLook(item)}];}catch{return [];}}).slice(0,100);if(stored.chrome){library.chrome=cleanLook({chrome:stored.chrome,parts:{}}).chrome;library.active=typeof stored.active==='string'?stored.active:null;}if(stored.reference)library.reference=cleanLook(stored.reference);}}catch{}
 const firstTheme=!library.chrome&&!localStorage.getItem('decaidplus:appearance:v1')&&!localStorage.getItem('decaidplus:yield-appearance:v1');
 const modules=()=>({
  status:window.decaidStatusLayout,appearance:window.decaidAppearanceSettings,sidebar:window.decaidSidebarAppearance,yield:window.decaidYieldAppearance,shot:window.decaidShotVisual,completion:window.decaidCompletionGlow,summary:window.decaidShotSummary,messages:window.decaidCompletionMessages,tabs:window.decaidViewSwitcher,clock:window.decaidSleepClock
 });
 function capture(){const parts={};for(const [name,api]of Object.entries(modules()))if(api?.getState){const state=api.getState();parts[name]=state.preferences||state;if(name==='appearance')parts[name]={...parts[name],recipeTheme:parts[name].recipeTheme||'custom'};}const motion=window.decaidMotion?.getState();if(motion)parts.motion={particle:motion.particleColour,glow:motion.glow.colour,effectStyle:motion.effectStyle,particleAmount:motion.particleAmount,particleSize:motion.particleSize,glowVariant:motion.glow.variant,glowBrightness:motion.glow.brightness,glowMovement:motion.glow.movement,glowSpeed:motion.glow.speed};parts.services=window.decaidServiceSettings?.getState().colours;return{chrome:{...(library.chrome||defaultChrome)},parts:cleanParts(parts)};}
 function paintChrome(chrome){for(const [name,value]of Object.entries(chrome))root.style.setProperty('--atelier-'+name,value);root.style.setProperty('--atelier-accent-rgb',rgb(chrome.accent).join(','));root.dataset.atelierTheme=library.active||'custom';}
 function persist(){localStorage.setItem(key,JSON.stringify(library));}
 function refresh(){listeners.forEach(render=>render());window.dispatchEvent(new Event('atelierthemechange'));window.decaidFontPicker?.refresh();}
 function saveLook(name,{automatic=false,look=capture()}={}){
  name=String(name||'').trim().slice(0,60);if(!name)throw Error('Give this look a name.');
  if(library.saved.length>=100)throw Error('Your theme library is full. Export and remove a saved look to make room.');
  const entry={id:'look-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),name,at:new Date().toISOString(),automatic,...cleanLook(look)};
  library.saved.unshift(entry);try{persist();}catch(error){library.saved.shift();throw Error('Could not save this look. Free some tablet storage and try again.');}refresh();return clone(entry);
 }
 function applyLook(look,id,name){
  look=cleanLook(look);const before=capture(),previous=clone(library);saveLook('Before '+name,{automatic:true,look:before});applying=true;
  try{const apis=modules();for(const [area,patch]of Object.entries(look.parts)){if(area==='motion')window.decaidMotion?.setPreferences(patch);else if(area==='services')window.decaidServiceSettings?.setColours(patch);else if(apis[area]?.setPreferences){apis[area].setPreferences(patch);if(area==='completion'&&patch.colourMode==='rainbow')apis[area].setPreferences({colourMode:'rainbow'});}}
   library.chrome=look.chrome;library.active=id;paintChrome(look.chrome);library.reference=capture();persist();
  }catch(error){for(const [area,patch]of Object.entries(before.parts)){try{if(area==='motion')window.decaidMotion?.setPreferences(patch);else if(area==='services')window.decaidServiceSettings?.setColours(patch);else modules()[area]?.setPreferences?.(patch);}catch{}}
   library.chrome=previous.chrome;library.active=previous.active;library.reference=previous.reference;paintChrome(previous.chrome||defaultChrome);try{persist();}catch{}throw Error('Theme could not be fully saved. Your previous look is available in Saved looks.');
  }finally{applying=false;refresh();}
  return capture();
 }
 function presetLook(preset){const c=preset.chrome,finish=preset.id==='atelier'?'champagne':['champagne','copper','glacier'].includes(preset.id)?preset.id:'custom';return {chrome:c,parts:{status:{waveColour:preset.id==='atelier'?'#58b8ff':c.accent},
  appearance:{recipeOutline:c.accent,recipeFill:c.raised,recipeText:c.text,brewFill:c.accent,brewText:'#13110e',brewOutline:c.focus,brewTheme:finish,recipeTheme:finish},
  motion:{particle:c.focus,glow:c.accent},sidebar:{finish:'custom',color:c.accent},
  services:Object.fromEntries(['flush','steam','hotWater','steamRinse'].map(id=>[id,{fill:c.surface,outline:c.border,icon:c.accent,active:c.raised}])),
  yield:preset.id==='atelier'?{...atelierYield}:{preset:'custom',fill:preset.deep,end:c.accent,thumb:c.focus,track:c.raised},shot:{colour:c.accent},completion:{colour:c.accent},summary:{colour:c.accent},messages:{text:c.text,background:c.surface,outline:c.border},clock:{clockColor:c.accent,quoteColor:c.muted}
 }};}
 function applyPreset(id){const preset=presets.find(item=>item.id===id);if(!preset)throw Error('Choose an available theme.');return applyLook(presetLook(preset),preset.id,preset.name);}
 function applySaved(id){const entry=library.saved.find(item=>item.id===id);if(!entry)throw Error('This saved look is no longer available.');return applyLook(entry,entry.id,entry.name);}
 function exportCurrent(name='My Atelier'){return {format:'atelier-theme',version:1,name:String(name).trim().slice(0,60)||'My Atelier',exportedAt:new Date().toISOString(),...capture()};}
 function removeSaved(id){const previous=library.saved;library.saved=previous.filter(item=>item.id!==id);try{persist();}catch{library.saved=previous;throw Error('Could not remove this saved look.');}refresh();}
 if(library.chrome)paintChrome(library.chrome);
 // Apply only on a fresh installation; existing individual choices remain intact.
 if(firstTheme){const initialize=()=>{if(disposed||library.chrome)return;const look=presetLook(presets[0]);applying=true;try{for(const[area,patch]of Object.entries(look.parts)){if(area==='motion')window.decaidMotion?.setPreferences(patch);else if(area==='services')window.decaidServiceSettings?.setColours(patch);else modules()[area]?.setPreferences?.(patch);}library.chrome=look.chrome;library.active='atelier';paintChrome(look.chrome);library.reference=capture();persist();}finally{applying=false;refresh();}};queueMicrotask(initialize);}
 const extension=(panel,h)=>{
  h.note(panel,'One palette for every part of Atelier. Your current look is saved automatically before a theme is applied.');
  const grid=h.node('div','atelier-theme-grid'),result=h.node('p','settings-result atelier-theme-result'),saved=h.node('div','atelier-saved-themes'),name=h.node('input'),current=h.node('p','atelier-theme-current');result.setAttribute('role','status');
  const run=action=>{try{action();result.classList.remove('is-error');}catch(error){result.textContent=error.message;result.classList.add('is-error');}};
  const buildSample=preset=>{const sample=h.node('span','atelier-theme-sample');sample.setAttribute('aria-hidden','true');sample.innerHTML='<span class="theme-sample-tabs"><i></i><i></i></span><img class="theme-sample-machine" src="assets/de1-poster.png" alt=""><span class="theme-sample-yield"><b>36.0</b><small>g</small><i></i></span><span class="theme-sample-favourites"><i></i><i></i><i></i></span><span class="theme-sample-action"></span>';for(const[key,value]of Object.entries(preset.chrome))sample.style.setProperty('--theme-'+key,value);if(preset.id==='atelier')sample.querySelector('.theme-sample-yield i').style.background='linear-gradient(90deg,#277fff,#52d1ed)';return sample;};
  for(const preset of presets){const button=h.button('',()=>run(()=>{applyPreset(preset.id);result.textContent=preset.name+' applied. Your previous look is saved below.';}),'atelier-theme-choice');button.dataset.atelierThemeChoice=preset.id;button.setAttribute('aria-label','Apply '+preset.name+' theme');button.append(buildSample(preset),h.node('strong','',preset.name),h.node('span','',preset.note));grid.append(button);}
  panel.append(current,grid,result);
  const tools=h.node('section','settings-card atelier-theme-tools'),field=h.node('label','settings-field'),actions=h.node('div','atelier-theme-actions');tools.append(h.node('h4','','Save & share your look'));name.type='text';name.maxLength=60;name.placeholder='e.g. Evening ritual';name.setAttribute('aria-label','Theme name');field.append(h.node('span','','Theme name'),name);tools.append(field,actions);
  actions.append(h.button('Save current look',()=>run(()=>{const item=saveLook(name.value);result.textContent='Saved “'+item.name+'” on this tablet.';name.value='';}),'settings-save'));
  const exportBox=h.node('section','atelier-theme-export'),exportText=h.node('textarea');exportBox.hidden=true;exportText.readOnly=true;exportText.setAttribute('aria-label','Exported Atelier theme JSON');exportBox.append(h.node('p','','Your theme is ready to save or copy.'),exportText);
  const download=h.button('Save JSON file',async()=>{const fileName=(name.value.trim()||'atelier-theme').replace(/[^a-z0-9_-]+/gi,'-')+'.json',file=new File([exportText.value],fileName,{type:'application/json'});try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Atelier theme'});result.textContent='Theme shared.';}else{const url=URL.createObjectURL(file),link=h.node('a');link.href=url;link.download=fileName;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);result.textContent='Theme file prepared. If no download opens, use Copy JSON below.';}}catch(error){if(error.name!=='AbortError')result.textContent='File sharing is unavailable. Copy the theme JSON below.';}},'settings-action');
  const copy=h.button('Copy JSON',async()=>{try{await navigator.clipboard.writeText(exportText.value);result.textContent='Theme JSON copied.';}catch{exportText.focus();exportText.select();result.textContent='Select and copy the theme JSON.';}},'settings-action');exportBox.append(download,copy,h.button('Hide export',()=>{exportBox.hidden=true;},'settings-revert'));
  actions.append(h.button('Export theme',()=>{exportText.value=JSON.stringify(exportCurrent(name.value),null,2);exportBox.hidden=false;exportBox.scrollIntoView({block:'nearest'});},'settings-action'));
  const importLabel=h.node('label','atelier-theme-import settings-action','Import theme'),file=h.node('input');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Import Atelier theme JSON');importLabel.append(file);actions.append(importLabel);
  file.onchange=async()=>{const selected=file.files[0];if(!selected)return;try{if(selected.size>100000)throw Error('Choose a theme JSON smaller than 100 KB.');const imported=parseExport(JSON.parse(await selected.text()));const item=saveLook(imported.name,{look:imported});result.textContent='Imported “'+item.name+'”. Select it below to apply.';result.classList.remove('is-error');}catch(error){result.textContent=error.message||'Could not read this theme file.';result.classList.add('is-error');}finally{file.value='';}};
  tools.append(exportBox);panel.append(tools,h.node('h4','atelier-saved-heading','Saved looks'),saved);
  const render=()=>{
   const customised=library.reference&&JSON.stringify(capture())!==JSON.stringify(library.reference),label=presets.find(p=>p.id===library.active)?.name||library.saved.find(p=>p.id===library.active)?.name||'Your current look';current.textContent=label+(customised?' · customised':'');
   grid.querySelectorAll('[data-atelier-theme-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.atelierThemeChoice===library.active&&!customised)));
   saved.replaceChildren();if(!library.saved.length)saved.append(h.node('p','settings-explanation','Save your current look, or choose a palette to create your first automatic backup.'));
   for(const entry of library.saved){const row=h.node('div','atelier-saved-theme'),swatch=h.node('i'),info=h.node('div'),use=h.button('Use look',()=>run(()=>{applySaved(entry.id);result.textContent='Applied “'+entry.name+'”.';}),'settings-action'),remove=h.button('Remove',()=>{confirmation.hidden=false;},'settings-revert'),confirmation=h.node('div','atelier-theme-delete');swatch.style.background=entry.chrome.accent;swatch.setAttribute('aria-hidden','true');info.append(h.node('strong','',entry.name),h.node('small','',entry.automatic?'Automatic backup':new Date(entry.at).toLocaleString()));use.setAttribute('aria-label','Use saved look '+entry.name);remove.setAttribute('aria-label','Remove saved look '+entry.name);confirmation.hidden=true;confirmation.append(h.node('span','','Remove this saved look?'),h.button('Remove',()=>run(()=>{removeSaved(entry.id);result.textContent='Saved look removed.';}),'settings-revert'),h.button('Keep',()=>{confirmation.hidden=true;},'settings-action'));row.append(swatch,info,use,remove,confirmation);saved.append(row);}
  };listeners.add(render);render();return()=>listeners.delete(render);
 };
 (window.decaidSettingsExtensions||(window.decaidSettingsExtensions={}))['atelier-theme']=extension;
 window.decaidThemes={getState:()=>({active:library.active,saved:clone(library.saved),current:capture(),applying}),applyPreset,save:saveLook,applySaved,removeSaved,exportCurrent,importTheme:value=>{const parsed=parseExport(value);return saveLook(parsed.name,{look:parsed});},refresh};
 window.addEventListener('pagehide',()=>{disposed=true;listeners.clear();},{once:true});
})();
