(() => {
 'use strict';
 const key='decaidplus:profile-confirmation:v1',defaults={style:'glint',strength:100};
 const styles=[['glint','Nudge & glint','A lifted nudge with a sweep of theme light.'],['pulse','Soft pulse','A warm, gently expanding glow.'],['sparkle','Sparkle burst','Tiny glimmers rise around the selected recipe.'],['trace','Outline trace','A travelling gleam follows the card edge.'],['spring','Spring settle','A buoyant lift with a soft return.'],['off','Off','Keep the selected profile still.']];
 const normalize=p=>({style:styles.some(([id])=>id===p.style)?p.style:defaults.style,strength:Math.max(50,Math.min(200,Number(p.strength)||100))});
 let prefs={...defaults};try{prefs=normalize({...prefs,...JSON.parse(localStorage.getItem(key))});}catch{}
 const reduced=matchMedia('(prefers-reduced-motion:reduce)'),listeners=new Set(),running=new Map();
 function cancel(target){const old=running.get(target);if(!old)return;running.delete(target);old.forEach(item=>{if(item.cancel)item.cancel();else item.remove();});}
 function play(target,style=prefs.style){
  if(!target)return;cancel(target);if(style==='off'||reduced.matches||document.hidden)return;
  const items=[],strength=prefs.strength/100,duration=style==='spring'?750:680,accent=getComputedStyle(document.documentElement).getPropertyValue('--atelier-accent').trim()||'#dfc695';running.set(target,items);target.classList.add('profile-confirmation-target');
  const frames=style==='pulse'?[{transform:'scale(1)',boxShadow:'0 0 0 transparent'},{transform:`scale(${1+.025*strength})`,boxShadow:`0 0 ${22*strength}px color-mix(in srgb,${accent} 40%,transparent)`,offset:.4},{transform:'scale(1)',boxShadow:'0 0 0 transparent'}]:style==='spring'?[{transform:'translateY(0) scale(1)'},{transform:`translateY(${-7*strength}px) scale(${1+.025*strength})`,offset:.32},{transform:`translateY(${2*strength}px) scale(.995)`,offset:.65},{transform:'translateY(0) scale(1)'}]:[{transform:'translateY(0)'},{transform:`translateY(${-5*strength}px)`,offset:.35},{transform:'translateY(0)'}];
  const motion=target.animate(frames,{duration,easing:'cubic-bezier(.2,.8,.2,1)'});items.push(motion);
  if(style==='glint'||style==='trace'){
   const light=document.createElement('i');light.className='profile-confirmation-light '+(style==='trace'?'is-trace':'is-sweep');light.setAttribute('aria-hidden','true');target.append(light);items.push(light);
   const a=light.animate(style==='trace'?[{opacity:0,clipPath:'inset(0 100% 0 0 round 17px)'},{opacity:1,offset:.2},{opacity:1,clipPath:'inset(0 0 0 0 round 17px)',offset:.8},{opacity:0}]:[{opacity:0,transform:'translateX(-110%)'},{opacity:.7,offset:.35},{opacity:0,transform:'translateX(110%)'}],{duration:duration+120,easing:'ease-out'});items.push(a);
  }
  if(style==='sparkle'||style==='glint')for(let i=0;i<(style==='sparkle'?10:5);i++){
   const star=document.createElement('i');star.className='profile-confirmation-spark';star.setAttribute('aria-hidden','true');star.style.left=(8+i*83/(style==='sparkle'?9:4))+'%';star.style.top=(28+i%3*22)+'%';target.append(star);items.push(star);
   const a=star.animate([{opacity:0,transform:'translateY(3px) scale(.2)'},{opacity:.85,offset:.3},{opacity:0,transform:`translate(${(i%2?1:-1)*8*strength}px,${-24*strength}px) scale(.1)`}],{duration:duration+100,delay:i*18,easing:'ease-out'});items.push(a);
  }
  Promise.all(items.filter(item=>item.finished).map(a=>a.finished.catch(()=>{}))).then(()=>{if(running.get(target)===items)cancel(target);});
 }
 function set(patch){prefs=normalize({...prefs,...patch});localStorage.setItem(key,JSON.stringify(prefs));listeners.forEach(fn=>fn());return {...prefs};}
 window.addEventListener('atelierprofileselectedfromhistory',()=>play(document.querySelector('.screen.atelier .tablet-header .recipe')));
 reduced.addEventListener('change',()=>{if(reduced.matches)for(const target of running.keys())cancel(target);});
 const original=window.decaidSettingsExtensions['shot-summary'];window.decaidSettingsExtensions['shot-summary']=(panel,h)=>{
  const cleanup=original?.(panel,h),box=h.node('section','settings-card profile-confirmation-settings'),sample=h.node('div','profile-confirmation-preview');sample.innerHTML='<span>SELECTED PROFILE</span><strong>Daily espresso</strong><small>18 g in · 36 g out · 93 °C</small>';
  box.append(h.node('h4','','Selected-profile confirmation'),h.node('p','settings-explanation','When a held shot-history card confirms its recipe, the selected profile at the top left celebrates too. These previews only change the animation.'),sample);
  const choices=h.node('div','profile-confirmation-choices');box.append(choices);for(const[id,title,note]of styles){const button=h.button('',()=>{set({style:id});play(sample);},'profile-confirmation-choice');button.dataset.profileConfirmation=id;button.append(h.node('strong','',title),h.node('small','',note));choices.append(button);}
  const row=h.node('label','settings-field'),input=h.node('input'),output=h.node('output');input.type='range';input.min=50;input.max=200;input.step=5;input.setAttribute('aria-label','Selected-profile animation intensity');input.oninput=()=>set({strength:Number(input.value)});input.onchange=()=>play(sample);row.append(h.node('span','','Animation intensity'),input,output);box.append(row,h.button('Replay selected-profile animation',()=>play(sample),'settings-revert'));panel.append(box);
  const sync=()=>{input.value=prefs.strength;output.value=prefs.strength+'%';for(const button of choices.children)button.setAttribute('aria-pressed',String(button.dataset.profileConfirmation===prefs.style));};listeners.add(sync);sync();return()=>{cleanup?.();listeners.delete(sync);cancel(sample);};
 };
 window.decaidProfileConfirmation={getState:()=>({...prefs}),setPreferences:set};
})();
