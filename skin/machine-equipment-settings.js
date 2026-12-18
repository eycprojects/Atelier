(() => {
 'use strict';
 const key='decaidplus:machine-equipment:v1',defaults={portafilter:'bottomless',portafilterHandle:'olive',groupHandle:'olive',tablet:'cad',tabletFinish:'black',mirrorScreen:false};
 const alternate=window.atelierStudioTablet||{
  id:'modern',name:'Modern Tablet',description:'Slim frame · rounded display',
  finishLabel:'Tablet frame finish',graphite:'Graphite frame',graphiteNote:'Satin graphite housing'
 };
 const handles=[['olive','Olive wood','#a7733c'],['black-wood','Black wood','#262321'],['black-resin','Black resin','#16181b'],['natural','Light natural wood','#d8bd83'],['oak','American oak','#b68b55'],['purple-resin','Purple resin','#4d2c63']];
 const heads=[['bottomless','Bottomless','Open basket · original CAD'],['double','Double-spouted v3','Closed head · two curved outlets'],['tea','Tea portafilter V2','Closed chamber · central valve']];
 function clean(p){return {portafilter:heads.some(([id])=>id===p.portafilter)?p.portafilter:'bottomless',portafilterHandle:handles.some(([id])=>id===p.portafilterHandle)?p.portafilterHandle:'olive',groupHandle:handles.some(([id])=>id===p.groupHandle)?p.groupHandle:'olive',tablet:p.tablet==='a11-plus'||p.tablet==='modern'?alternate.id:'cad',tabletFinish:p.tabletFinish==='graphite'?'graphite':'black',mirrorScreen:p.mirrorScreen===true};}
 let prefs={...defaults};try{prefs=clean({...prefs,...JSON.parse(localStorage.getItem(key))});}catch{}
 function set(patch){prefs=clean({...prefs,...patch});localStorage.setItem(key,JSON.stringify(prefs));window.dispatchEvent(new CustomEvent('decaidmachineequipmentchange',{detail:{...prefs}}));return {...prefs};}
 window.decaidMachineEquipment={getState:()=>({...prefs}),setPreferences:set,handles,heads};
 const additions=window.decaidSettingsAdditions||(window.decaidSettingsAdditions={});const render=(panel,h)=>{
  const box=h.node('section','settings-card machine-equipment-settings');box.append(h.node('h4','','Portafilter, handles & tablet'),h.node('p','settings-explanation','Personalise the 3D machine. These are visual choices; your active recipe and machine settings stay as they are.'));
  const choices=[];
  function choice(field,id,title,note,container){const button=h.button('',()=>set({[field]:id}),'machine-equipment-choice');button.dataset.equipmentField=field;button.dataset.equipmentValue=id;button.append(h.node('strong','',title),h.node('small','',note));container.append(button);choices.push(button);return button;}
  const headGrid=h.node('div','machine-equipment-grid');box.append(h.node('h5','','Portafilter head'),headGrid);for(const[id,title,note]of heads){const b=choice('portafilter',id,title,note,headGrid),icon=h.node('span','equipment-head-icon');icon.innerHTML='<svg viewBox="0 0 72 56" aria-hidden="true"><path d="M21 15h30l-2 17H24Z M22 20 7 32"/>'+(id==='double'?'<path d="M36 32v6m0-1q-12 0-12 12m12-12q12 0 12 12"/>':id==='tea'?'<path d="M26 32q10 5 20 0M36 35v13m-4-5h8"/>':'<ellipse cx="36" cy="32" rx="12" ry="4"/>')+'</svg>';b.prepend(icon);}
  for(const[field,title]of [['portafilterHandle','Portafilter handle'],['groupHandle','Group-head handle']]){const grid=h.node('div','machine-handle-grid');box.append(h.node('h5','',title),grid);for(const[id,name,colour]of handles){const b=choice(field,id,name,id.includes('resin')?'Smooth resin':'Visible wood grain',grid),swatch=h.node('span','equipment-handle-swatch');swatch.dataset.finish=id;swatch.style.setProperty('--handle-colour',colour);b.prepend(swatch);}}
  const tablet=h.node('div','machine-equipment-grid');box.append(h.node('h5','','Tablet model'),tablet);choice('tablet','cad','Original Tablet','Original tablet casing and dimensions',tablet);choice('tablet',alternate.id,alternate.name,alternate.description,tablet);
  const mirrorLabel=h.node('label','machine-logo-toggle'),mirror=h.node('input'),copy=h.node('span'),title='Mirror Atelier screen';
  mirror.type='checkbox';mirror.dataset.mirrorScreen='';mirror.setAttribute('aria-label',title);mirror.onchange=()=>set({mirrorScreen:mirror.checked});
  copy.append(h.node('strong','',title),h.node('small','','Show the live Atelier dashboard on the 3D tablet. Menus and popups stay private.'));mirrorLabel.append(mirror,copy);box.append(mirrorLabel);
  const finishSection=h.node('section','machine-tablet-finish'),finishGrid=h.node('div','machine-equipment-grid');finishSection.append(h.node('h5','',alternate.finishLabel),finishGrid);box.append(finishSection);choice('tabletFinish','black','Black frame','Matte black housing · clear live screen',finishGrid);choice('tabletFinish','graphite',alternate.graphite,alternate.graphiteNote,finishGrid);
  (panel.querySelector('.machine-finish-controls')||panel).append(box);
  const sync=()=>{mirror.checked=prefs.mirrorScreen;finishSection.hidden=prefs.tablet!==alternate.id;for(const b of choices)b.setAttribute('aria-pressed',String(prefs[b.dataset.equipmentField]===b.dataset.equipmentValue));};sync();window.addEventListener('decaidmachineequipmentchange',sync);return()=>window.removeEventListener('decaidmachineequipmentchange',sync);
 };
 additions.appearance=[...(Array.isArray(additions.appearance)?additions.appearance:additions.appearance?[additions.appearance]:[]),render];
})();
