(() => {
 'use strict';
 const additions=window.decaidSettingsAdditions||(window.decaidSettingsAdditions={});
 const render=(panel,h)=>{
  const settings=window.AtelierSceneLighting;if(!settings)return;
  const section=h.node('section','settings-card scene-lighting-settings'),choices=h.node('div','scene-lighting-choices');
  section.append(h.node('h4','','Lighting & realism'),h.node('p','machine-finish-description','Shared by the machine and 3D cup previews. Changes appear in the live preview above.'),choices);
  for(const preset of settings.presets){const button=h.button('',()=>settings.set({preset:preset.id}),'scene-lighting-choice');button.dataset.sceneLighting=preset.id;const sphere=h.node('span','lighting-sphere');sphere.setAttribute('aria-hidden','true');button.append(sphere,h.node('strong','',preset.name),h.node('small','',preset.description));choices.append(button);}
  const ranges=[];
  for(const [key,title,note]of [['brightness','Brightness','Adjust exposure without changing the material colours.'],['reflections','Reflections','Control the reflected studio light on steel and glaze.']]){
   const row=h.node('label','scene-lighting-range'),heading=h.node('span'),value=h.node('output'),input=h.node('input');heading.append(h.node('strong','',title),value);input.type='range';input.min='50';input.max='150';input.step='5';input.dataset.sceneLightingRange=key;input.setAttribute('aria-label','3D '+title.toLowerCase());input.oninput=()=>settings.set({[key]:Number(input.value)/100});row.append(heading,input,h.node('small','',note));section.append(row);ranges.push({key,input,value});
  }
  const label=h.node('label','machine-logo-toggle'),checkbox=h.node('input'),copy=h.node('span');checkbox.type='checkbox';checkbox.dataset.sceneLightingShadows='';checkbox.onchange=()=>settings.set({shadows:checkbox.checked});copy.append(h.node('strong','','Soft shadows'),h.node('small','','Depth around the cup, group head and machine. Turn off for lower GPU usage.'));label.append(checkbox,copy);section.append(label,h.button('Reset natural lighting',()=>settings.reset(),'settings-revert'));
  (panel.querySelector('.machine-finish-controls')||panel).append(section);
  const sync=()=>{const state=settings.getState();choices.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sceneLighting===state.preset)));for(const {key,input,value}of ranges){input.value=Math.round(state[key]*100);value.value=input.value+'%';input.setAttribute('aria-valuetext',value.value);}checkbox.checked=state.shadows;};
  window.addEventListener('atelierscenelightingchange',sync);sync();return()=>window.removeEventListener('atelierscenelightingchange',sync);
 };
 additions.appearance=[...(Array.isArray(additions.appearance)?additions.appearance:additions.appearance?[additions.appearance]:[]),render];
})();
