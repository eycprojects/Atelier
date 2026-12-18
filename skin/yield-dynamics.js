(() => {
 const api=window.decaidYieldAppearance;if(!api)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const styles=[['wake','Liquid wake','A soft current follows your direction.'],['elastic','Elastic ribbons','Light stretches, rebounds and settles.'],['tide','Rolling tide','Broad waves rise through the fill.'],['comet','Comet trail','A bright streak leaves a flowing tail.'],['rings','Ripple rings','Rounded ripples spread from the thumb.'],['sparkle','Sparkle scatter','Tiny sprites brighten as you adjust.'],['off','No added motion','Keep only your chosen light and fill design.']];
 const energies=[['gentle','Gentle','Slow, subtle movement.',6,.55,.16],['balanced','Balanced','A clear, flowing response.',3.8,1,.3],['expressive','Expressive','Faster, broader movement.',2,1.6,.48]];
 const fields=new Map(),listeners=new Set();let disposed=false;
 const viewport=new IntersectionObserver(entries=>{for(const entry of entries){const item=fields.get(entry.target);if(item)item.inViewport=entry.isIntersecting;}sync();});
 function attach(fill,mode=null){
  const layer=document.createElement('span');layer.className='yield-dynamic-layer';layer.setAttribute('aria-hidden','true');
  for(let i=0;i<18;i++){const mote=document.createElement('i');mote.style.setProperty('--mote',i);mote.style.setProperty('--mote-x',((i*.618034)%1*94+3)+'%');mote.style.setProperty('--mote-y',((i*.381966)%1*76+12)+'%');layer.append(mote);}
  fill.append(layer);fields.set(fill,{layer,mode});viewport.observe(fill);return fill;
 }
 const main=document.querySelector('.screen.atelier .slider-fill'),range=document.querySelector('.screen.atelier .target-range');
 if(main)attach(main);let lastValue=Number(range?.value);
 function sync(){
  const p=api.getState(),energy=energies.find(([id])=>id===p.intensity)||energies[0];
  const root=document.documentElement;root.style.setProperty('--yield-dynamic-duration',energy[3]*100/p.motionSpeed+'s');root.style.setProperty('--yield-dynamic-travel',energy[4]*9+'px');root.style.setProperty('--yield-dynamic-strength',energy[5]);root.style.setProperty('--yield-dynamic-size',energy[4]);root.style.setProperty('--yield-sprite-size',({small:4,medium:6,large:9}[p.pixelSize]||6)+'px');
  const top=[...document.querySelectorAll('dialog[open]')].at(-1);
  for(const [fill,item]of fields){
   const dialog=fill.closest('dialog'),choice=fill.closest('.yield-dynamic-choice');
   const visible=fill.isConnected&&item.inViewport!==false&&!fill.closest('[hidden]');
   const active=dialog?dialog.open&&dialog===top&&(!choice||choice.getAttribute('aria-pressed')==='true'):!top&&fill.closest('.screen')?.dataset.activeView!=='graph';
   const touching=!!fill.closest('.yield-control')?.matches('.engaged,.settling');
   {const value=String(item.mode||p.dynamic);if(fill.dataset.yieldDynamic!==value)fill.dataset.yieldDynamic=value;}
   {const value=String(String(!disposed&&p.motionAllowed&&p.animation!=='off'&&visible&&active&&(!!dialog||p.dynamicIdle||(p.dynamicTouch&&touching))));if(fill.dataset.yieldDynamicMoving!==value)fill.dataset.yieldDynamicMoving=value;}
  }
  listeners.forEach(render=>render(p));
 }
 function direction(){const value=Number(range.value);if(main&&value!==lastValue)main.dataset.yieldDirection=value<lastValue?'backward':'forward';lastValue=value;sync();}
 range?.addEventListener('input',direction);
 const observer=new MutationObserver(sync);observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden','data-active-view']});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});reduced.addEventListener('change',sync);
 const control=main?.closest('.yield-control');if(control)observer.observe(control,{attributes:true,attributeFilter:['class']});
 const extensions=window.decaidSettingsExtensions,original=extensions['yield-bar'];
 extensions['yield-bar']=(panel,h)=>{
  const cleanup=original(panel,h),owned=[];
  const section=h.node('section','settings-card yield-dynamics-card');section.append(h.node('h4','','Dynamic interaction'));
  h.note(section,'These highlights respond to your hand without moving the selected weight. Drag the preview above to try them.');
  const result=h.node('p','settings-result');result.setAttribute('role','status');section.append(result);
  const change=patch=>{try{api.setPreferences(patch);result.textContent='Yield motion saved';result.classList.remove('is-error');}catch{result.textContent='Could not save motion. Try again.';result.classList.add('is-error');}};
  const sample=()=>{const track=h.node('span','yield-finish-track'),fill=h.node('span','yield-finish-fill'),thumb=h.node('span','yield-finish-thumb');track.setAttribute('aria-hidden','true');track.append(fill,thumb);return track;};
  const grid=h.node('div','yield-dynamic-options');grid.setAttribute('role','group');grid.setAttribute('aria-label','Dynamic yield styles');
  for(const [id,label,note]of styles){const button=h.button('',()=>{change({dynamic:id,...(api.getState().animation==='off'&&id!=='off'?{animation:'adjust'}:{})});replay();},'yield-dynamic-choice');button.dataset.yieldDynamicChoice=id;const track=sample();owned.push(attach(track.querySelector('.yield-finish-fill'),id));button.append(track,h.node('strong','',label),h.node('small','',note));grid.append(button);}
  section.append(grid);
  const intensity=h.node('div','yield-energy-options');intensity.setAttribute('role','group');intensity.setAttribute('aria-label','Yield motion intensity');
  for(const [id,label,note]of energies){const button=h.button('',()=>{change({intensity:id});replay();},'yield-energy-choice');button.dataset.yieldEnergy=id;button.append(h.node('strong','',label),h.node('small','',note));intensity.append(button);}
  section.append(h.node('h5','','Movement intensity'),intensity);
  const speedLabel=h.node('label','settings-field yield-dynamic-speed'),speed=h.node('input'),speedValue=h.node('output');speed.type='range';speed.min='25';speed.max='300';speed.step='5';speed.setAttribute('aria-label','Yield motion speed');speedLabel.append(h.node('span','','Animation speed'),speedValue,speed);speed.oninput=()=>change({motionSpeed:Number(speed.value)});section.append(speedLabel);
  const toggles=[];
  for(const [key,label,note]of [['dynamicIdle','Animate at rest','Keep a moving current while the bar is idle.'],['dynamicTouch','Respond to touch','Animate while dragging and briefly after adjustment.']]){const row=h.node('label','yield-gradient-option'),input=h.node('input');input.type='checkbox';input.setAttribute('aria-label',label);row.append(input,h.node('span','',label),h.node('small','',note));input.onchange=()=>change({[key]:input.checked});toggles.push([key,input]);section.append(row);}
  section.append(h.button('Replay interaction',()=>replay(),'settings-revert'));h.note(section,'Gentle + touch response is the default. Settings previews stay animated. Reduced Motion and sleep keep the effects still.');
  panel.querySelector('.yield-appearance-card').after(section);
  const live=panel.querySelector('.yield-live-preview'),track=live.querySelector('.yield-finish-track'),fill=track.querySelector('.yield-finish-fill'),thumb=track.querySelector('.yield-finish-thumb'),caption=live.querySelector('.yield-live-caption strong');owned.push(attach(fill));
  track.removeAttribute('aria-hidden');const input=h.node('input','yield-preview-range');input.type='range';input.min='0';input.max='72';input.value='36';input.setAttribute('aria-label','Preview yield interaction');track.append(input);
  input.oninput=()=>{const value=Number(input.value),previous=Number(input.dataset.previous||36);fill.dataset.yieldDirection=value<previous?'backward':'forward';input.dataset.previous=String(value);fill.style.width=value/72*100+'%';thumb.style.left=value/72*100+'%';caption.textContent=value+' g';input.setAttribute('aria-valuetext',value+' grams, preview only');sync();};
  const replay=()=>{sync();for(const [parent,item]of fields)if(parent.closest('.yield-live-preview,.yield-dynamic-choice[aria-pressed=true]'))item.layer.getAnimations({subtree:true}).forEach(animation=>animation.currentTime=0);};
  const render=p=>{for(const button of grid.children)button.setAttribute('aria-pressed',String(button.dataset.yieldDynamicChoice===p.dynamic));for(const button of intensity.children)button.setAttribute('aria-pressed',String(button.dataset.yieldEnergy===p.intensity));speed.value=p.motionSpeed;speedValue.value=(p.motionSpeed/100).toFixed(2).replace(/0$/,'')+'×';for(const [key,input]of toggles)input.checked=p[key];};
  listeners.add(render);render(api.getState());sync();
  return()=>{listeners.delete(render);for(const parent of owned){fields.get(parent)?.layer.remove();viewport.unobserve(parent);fields.delete(parent);}cleanup?.();};
 };
 window.addEventListener('decaidyieldappearancechange',sync);window.addEventListener('decaidpowerchange',sync);document.addEventListener('scroll',sync,{capture:true,passive:true});document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',()=>{disposed=true;sync();observer.disconnect();viewport.disconnect();reduced.removeEventListener('change',sync);range?.removeEventListener('input',direction);window.removeEventListener('decaidyieldappearancechange',sync);window.removeEventListener('decaidpowerchange',sync);document.removeEventListener('scroll',sync,true);document.removeEventListener('visibilitychange',sync);fields.clear();listeners.clear();},{once:true});sync();
})();
