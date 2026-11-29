(() => {
 const dialog=typeof appearanceDialog!=='undefined'?appearanceDialog:null;if(!dialog)return;
 const key='decaidplus:sidebar:v1',defaults={look:'outline',finish:'champagne',color:'#d9bf8c',animation:'fine-glint'};
 const looks=[['outline','Outline','Fine colour around a dark centre.'],['fill','Soft fill','A warm wash across the selected row.'],['pill','Quiet pill','A rounded shape with a restrained tint.']];
 const finishes={champagne:{name:'Champagne',color:'#d9bf8c'},copper:{name:'Copper',color:'#c88d6b'},glacier:{name:'Glacier',color:'#9cc9d7'}};
 const motions=[['fine-glint','Fine glint','A fine reflection passes once.'],['warm-pulse','Warm pulse','A soft glow rises and settles.'],['light-sweep','Light sweep','A broad, faint wash of light.'],['off','Off','A still, highlighted category.']];
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),listeners=new Set();let disposed=false;
 function normalize(value={}){
  const look=looks.some(([id])=>id===value?.look)?value.look:defaults.look,animation=motions.some(([id])=>id===value?.animation)?value.animation:defaults.animation;
  const finish=Object.hasOwn(finishes,value?.finish)||value?.finish==='custom'?value.finish:defaults.finish;
  return{look,animation,finish,color:finish==='custom'&&/^#[0-9a-f]{6}$/i.test(value?.color)?value.color.toLowerCase():finishes[finish]?.color||defaults.color};
 }
 let preferences={...defaults};try{preferences=normalize(JSON.parse(localStorage.getItem(key)));}catch{}
 function motionAllowed(){return dialog.open&&!document.hidden&&!reduced.matches&&!disposed;}
 function syncMotion(){dialog.dataset.sidebarMotion=motionAllowed()?preferences.animation:'off';}
 function apply(){dialog.dataset.sidebarLook=preferences.look;dialog.dataset.sidebarFinish=preferences.finish;dialog.style.setProperty('--sidebar-accent',preferences.color);syncMotion();listeners.forEach(render=>render());}
 function update(patch){const next=normalize({...preferences,...patch});localStorage.setItem(key,JSON.stringify(next));preferences=next;apply();return{...preferences};}
 const extensions=window.decaidSettingsExtensions||(window.decaidSettingsExtensions={});
 extensions['sidebar-appearance']=(panel,h)=>{
  h.note(panel,'Choose how the selected settings category looks. Changes appear in the sidebar as you make them.');
  const result=h.node('p','settings-result sidebar-appearance-result');result.setAttribute('role','status');panel.append(result);
  const change=(patch,label)=>{try{update(patch);result.textContent=label+' saved';result.classList.remove('is-error');}catch{result.textContent='Could not save this appearance. Try again.';result.classList.add('is-error');}};
  const card=title=>{const box=h.node('section','settings-card sidebar-appearance-card');box.append(h.node('h4','',title));panel.append(box);return box;};
  const lookCard=card('Selected category'),lookGrid=h.node('div','sidebar-look-options');lookCard.append(lookGrid);
  for(const [id,title,description]of looks){
   const choice=h.button('',()=>change({look:id},title),'sidebar-look-choice');choice.dataset.sidebarChoice=id;choice.setAttribute('aria-label',title);
   const sample=h.node('span','sidebar-look-sample');sample.dataset.look=id;sample.setAttribute('aria-hidden','true');sample.append(h.node('span','sidebar-sample-caption','ATELIER'),h.node('span','sidebar-preview-row','Machine appearance'),h.node('span','sidebar-preview-row is-selected','Recipe buttons'),h.node('span','sidebar-preview-row','Machine glow'));
   choice.append(sample,h.node('strong','',title),h.node('span','sidebar-choice-note',description));lookGrid.append(choice);
  }
  const finishCard=card('Colour'),finishGrid=h.node('div','sidebar-finish-options');finishCard.append(finishGrid);
  for(const [id,{name,color}]of Object.entries(finishes)){
   const choice=h.button('',()=>change({finish:id},name),'sidebar-finish-choice');choice.dataset.sidebarFinishChoice=id;choice.setAttribute('aria-label',name);const swatch=h.node('span','sidebar-finish-swatch '+id,'Aa');swatch.setAttribute('aria-hidden','true');choice.style.setProperty('--finish-swatch',color);choice.append(swatch,h.node('span','',name));finishGrid.append(choice);
  }
  const custom=h.node('label','sidebar-custom-colour'),color=h.node('input'),hex=h.node('output');color.type='color';color.setAttribute('aria-label','Custom sidebar colour');custom.append(color,h.node('span','','Custom colour'),hex);finishCard.append(custom);color.onchange=()=>change({finish:'custom',color:color.value},'Custom colour');
  const motionCard=card('Selected category animation'),motionGrid=h.node('div','sidebar-motion-options');motionCard.append(motionGrid);
  for(const [id,title,description]of motions){
   const choice=h.button('',()=>change({animation:id},title),'sidebar-motion-choice');choice.dataset.sidebarAnimationChoice=id;const sample=h.node('span','sidebar-motion-sample','Selected category');sample.setAttribute('aria-hidden','true');sample.dataset.motion=id;choice.append(sample,h.node('strong','',title),h.node('span','sidebar-choice-note',description));motionGrid.append(choice);
  }
  h.note(motionCard,'A short entrance, then a quiet repeat about every 18 seconds. Reduced Motion keeps the selection still.');
  const render=()=>{for(const button of lookGrid.children)button.setAttribute('aria-pressed',String(button.dataset.sidebarChoice===preferences.look));for(const button of finishGrid.children)button.setAttribute('aria-pressed',String(button.dataset.sidebarFinishChoice===preferences.finish));for(const button of motionGrid.children)button.setAttribute('aria-pressed',String(button.dataset.sidebarAnimationChoice===preferences.animation));color.value=preferences.color;hex.value=preferences.color.toUpperCase();custom.classList.toggle('is-selected',preferences.finish==='custom');};
  listeners.add(render);render();return()=>listeners.delete(render);
 };
 const observer=new MutationObserver(syncMotion);observer.observe(dialog,{attributes:true,attributeFilter:['open']});document.addEventListener('visibilitychange',syncMotion);reduced.addEventListener('change',syncMotion);
 window.addEventListener('pagehide',()=>{disposed=true;syncMotion();observer.disconnect();document.removeEventListener('visibilitychange',syncMotion);reduced.removeEventListener('change',syncMotion);listeners.clear();});
 window.decaidSidebarAppearance={getState:()=>({...preferences,motionAllowed:motionAllowed()}),setPreferences:update};apply();
})();
