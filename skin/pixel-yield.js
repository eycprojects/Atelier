(() => {
 const api=window.decaidYieldAppearance,engine=window.decaidPixelYieldRenderer;
 if(!api||!engine)return;
 const choices=[['classic','Classic bar','Your existing colours, shimmer and touch effects.'],['morning','Morning Ritual','A sunny window, coffee preparation and the first sip.'],['workshop','Afternoon Brew','A leafy garden, tiled kitchen and a denim apron.'],['evening','Rainy Evening','City rain, a white Decent and a cosy reading lamp.'],['time','Time of day','Morning before noon · Afternoon Brew noon–6 pm · Evening after 6 pm. Uses this tablet’s clock.']];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),items=new Set();
 const sceneFor=(choice,hour=new Date().getHours())=>choice==='time'?(hour<12?0:hour<18?1:2):({morning:0,workshop:1,evening:2}[choice]??0);
 // Resting glass width in CSS px; equals the native range thumb in pixel-yield.css and LENS in the renderer.
 const LENS=84;
 let frame=0,last=0,disposed=false;
 const mainControl=document.querySelector('.screen.atelier .yield-control'),range=mainControl?.querySelector('.target-range');
 const mainTrack=mainControl?.querySelector('.slider-track');
 // Keep the floating value clear of the left-hand caption and scale-connect pill.
 // Measure once at the start of a gesture, not on every animation frame.
 function placeValueBubble(){
  if(!mainTrack||api.getState().scene==='classic')return;
  const bubble=mainTrack.querySelector('.slider-bubble');if(!bubble)return;
  const track=mainTrack.getBoundingClientRect(),half=bubble.offsetWidth/2+4;
  const obstacles=[mainControl.querySelector('.slider-caption>span'),mainControl.closest('.screen')?.querySelector('.weight-connect-prompt')];
  const edge=Math.max(track.left,...obstacles.filter(Boolean).map(e=>e.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0).map(r=>r.right));
  mainControl.style.setProperty('--pixel-bubble-min',Math.min(track.width*.6,edge-track.left+half+12)+'px');
 }
 range?.addEventListener('pointerdown',placeValueBubble);
 range?.addEventListener('keydown',placeValueBubble);
 function attach(track,thumb,{main=false,choice=null,input=null,glassStyle=null}={}){
  const canvas=document.createElement('canvas');canvas.className='pixel-yield-canvas';canvas.setAttribute('aria-hidden','true');track.prepend(canvas);
  const item={track,thumb,canvas,main,choice,input,glassStyle,visible:false,active:false,engine:engine.create(track,thumb,canvas),play:false,elapsed:0};items.add(item);intersection.observe(track);resize.observe(track);return item;
 }
 function remove(item){intersection.unobserve(item.track);resize.unobserve(item.track);items.delete(item);item.canvas.remove();}
 function enabled(item,p){return item.choice?item.choice!=='classic':p.scene!=='classic'}
 function value(item){const input=item.main?range:item.input;return input?Math.max(0,Math.min(1,(Number(input.value)-Number(input.min||0))/(Number(input.max||72)-Number(input.min||0)||1))):.5;}
 function draw(item,dt=0,time=performance.now()/1000){
  const input=item.main?range:item.input,baseline=item.main?Number(window.decaidConcepts?.[0]?.getState().profile.yield):36;
  const anchor=input&&baseline>0?(baseline-Number(input.min||0))/(Number(input.max||72)-Number(input.min||0)||1):.5;
  const p=api.getState();item.engine.setOutsideFocus(p.sceneOutside);item.engine.scene(sceneFor(item.choice||p.scene));
  if(item.play&&!reduced.matches){item.elapsed+=dt;if(item.elapsed>=30)item.play=false;item.engine.set(Math.min(1,item.elapsed/30),anchor);}
  else if(!item.elapsed)item.engine.set(value(item),anchor);
  item.engine.render(dt,time);const progress=item.engine.getState().progress;
  const width=item.width??item.track.clientWidth,centre=LENS/2+(width-LENS)*progress;
  if(item.thumb.style.left)item.thumb.style.removeProperty('left');for(const[name,value]of [['--lens-c',centre+'px'],['--lens-e',(width-centre)+'px']])if(item.thumb.style.getPropertyValue(name)!==value)item.thumb.style.setProperty(name,value);
 }
 function schedule(){if(!frame&&!disposed&&[...items].some(i=>i.active)&&!reduced.matches)frame=requestAnimationFrame(tick);}
 function tick(now){frame=0;const dt=last?Math.min(.05,(now-last)/1000):0;if(last&&now-last<32){schedule();return;}last=now;for(const item of items)if(item.active)draw(item,dt,now/1000);schedule();}
 function sync(){
  if(disposed)return;const p=api.getState(),top=[...document.querySelectorAll('dialog[open]')].at(-1),sleep=window.decaidHardware?.getState().machine==='sleeping'||!!window.decaidPower?.isSleeping?.()||document.documentElement.classList.contains('machine-sleeping');
  for(const item of items){
   item.track.dataset.pixelGlass=item.glassStyle||p.glassStyle;item.track.dataset.pixelRim=String(item.glassStyle==='bubble'&&p.glassStyle!=='bubble'?true:p.glassRim);const on=enabled(item,p),dialog=item.track.closest('dialog');item.track.classList.toggle('pixel-yield-track',on);if(item.canvas.hidden===on)item.canvas.hidden=!on;if(!on){item.thumb.style.removeProperty('--lens-c');item.thumb.style.removeProperty('--lens-e');if(item.main)item.thumb.style.removeProperty('left');else if(item.input)item.thumb.style.left=value(item)*100+'%';}
   const visible=on&&item.visible&&!document.hidden&&!sleep&&!item.track.closest('[hidden]');
   const foreground=item.main?!top&&mainControl.closest('.screen').dataset.activeView!=='graph':(!dialog||dialog===top);
   item.active=visible&&foreground&&(!item.choice||item.choice===p.scene||item.play);
   if(visible&&foreground)draw(item);
  }
  if(![...items].some(i=>i.active)){cancelAnimationFrame(frame);frame=0;last=0;}else schedule();
 }
 const intersection=new IntersectionObserver(entries=>{for(const e of entries){const item=[...items].find(i=>i.track===e.target);if(item)item.visible=e.isIntersecting;}sync();});
 const resize=new ResizeObserver(entries=>{for(const entry of entries){const item=[...items].find(i=>i.track===entry.target);if(!item)continue;const style=getComputedStyle(entry.target),width=Math.round(entry.contentRect.width+(parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0)),height=Math.round(entry.contentRect.height+(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0));item.width=width;item.engine.resize(width,height);}sync();});
 if(mainTrack){attach(mainTrack,mainTrack.querySelector('.slider-thumb'),{main:true});range.addEventListener('input',()=>{const item=[...items].find(i=>i.main);if(item){item.elapsed=0;draw(item);}schedule();});mainControl.closest('.screen').addEventListener('targetchange',sync);}
 function appearance(){const p=api.getState();mainControl?.classList.toggle('pixel-yield-control',p.scene!=='classic');document.documentElement.style.setProperty('--pixel-yield-height',p.sceneHeight+'px');sync();}
 const extensions=window.decaidSettingsExtensions,original=extensions['yield-bar'];
 extensions['yield-bar']=(panel,h)=>{
  const cleanup=original(panel,h),section=h.node('section','settings-card pixel-yield-settings');section.append(h.node('h4','','Pixel coffee rituals'));h.note(section,'Drag the yield bar to move through looking outside, preparing, brewing and sipping. Pixel scenes use a taller bar without − / +; tap the target weight for the keypad.');
  const grid=h.node('div','pixel-yield-options');section.append(grid);const owned=[],buttons=[];
  for(const [id,title,note]of choices){
   if(id==='classic')continue;
   const button=h.button('',()=>{api.setPreferences({scene:id});const item=owned.find(i=>i.choice===id);if(item){item.play=!reduced.matches;item.elapsed=0;item.engine.set(reduced.matches?.5:0);}sync();},'pixel-yield-choice');button.dataset.pixelScene=id;button.append(h.node('strong','',title),h.node('small','',note));
   if(id!=='classic'){const track=h.node('span','pixel-yield-sample'),thumb=h.node('span','pixel-yield-sample-lens');track.append(thumb);button.append(track);owned.push(attach(track,thumb,{choice:id}));}
   grid.append(button);buttons.push(button);
  }
  const heights=h.node('div','pixel-yield-heights');heights.setAttribute('role','group');heights.setAttribute('aria-label','Pixel scene height');section.append(h.node('h4','','Scene height'),heights);
  for(const height of [96,112,128]){const button=h.button(height+' px'+(height===112?' · Recommended':''),()=>api.setPreferences({sceneHeight:height}),'settings-revert');button.dataset.pixelHeight=height;heights.append(button);}
  const focusGrid=h.node('div','pixel-yield-focus-options');focusGrid.setAttribute('role','group');focusGrid.setAttribute('aria-label','Outside the glass');section.append(h.node('h4','','Outside the glass'),focusGrid);
  for(const [id,label]of [['clear','Clear · Default'],['blur','Soft blur']]){const button=h.button(label,()=>api.setPreferences({sceneOutside:id}),'settings-revert');button.dataset.pixelFocus=id;focusGrid.append(button);}
  h.note(section,'Keep the whole room crisp, or soften the scenery outside the lens. The view inside the glass always stays clear.');
  const glass=h.node('div','pixel-glass-choices');section.append(h.node('h4','','Glass bubble'),h.node('p','settings-explanation','Three shapes and glass treatments. The scene inside stays clear; the frame follows your Atelier theme.'),glass);
  for(const[id,title,note]of [['clear','Clear Lens','Original contour · a fine rim and quiet reflection.'],['bubble','Rounded Bubble + rim','Fuller curved glass · selecting this option turns the gold rim on.'],['pane','Soft Glass Pane','Wider window · gentle corners and a restrained gleam.']]){const button=h.button('',()=>api.setPreferences({glassStyle:id,...(id==='bubble'?{glassRim:true}:{})}),'pixel-yield-choice');button.dataset.pixelGlassChoice=id;const track=h.node('span','pixel-yield-sample'),thumb=h.node('span','pixel-yield-sample-lens');track.append(thumb);button.append(h.node('strong','',title),h.node('small','',note),track);glass.append(button);owned.push(attach(track,thumb,{choice:'workshop',glassStyle:id}));}
  const rimRow=h.node('label','settings-field pixel-glass-rim-toggle'),rimInput=h.node('input'),rimCopy=h.node('span');rimInput.type='checkbox';rimInput.setAttribute('aria-label','Gold magnifying-glass rim');rimCopy.append(h.node('strong','','Gold magnifying-glass rim'),h.node('small','','Available on all three glass styles. Follows your Atelier theme colour.'));rimRow.append(rimInput,rimCopy);section.append(rimRow);rimInput.onchange=()=>api.setPreferences({glassRim:rimInput.checked});
  section.append(h.button('Replay selected scene',()=>{const selected=owned.find(i=>i.choice===api.getState().scene);if(selected){selected.elapsed=0;selected.play=!reduced.matches;selected.engine.set(reduced.matches?.5:0);selected.track.scrollIntoView({block:'nearest',behavior:'instant'});sync();}},'settings-revert'));
  panel.append(section);
  const mode=h.node('section','settings-card pixel-yield-mode'),modeGrid=h.node('div','pixel-yield-mode-options');mode.append(h.node('h4','','Bar style'),modeGrid);
  for(const [id,title,note]of [['classic','Classic bar','Colours, shimmer and touch effects.'],['pixel','Pixel art bar','Three coffee rituals · Open scene settings']]){
   const button=h.button('',()=>{api.setPreferences({scene:id==='classic'?'classic':api.getState().pixelScene});if(id==='pixel')requestAnimationFrame(()=>{section.scrollIntoView({block:'start',behavior:'instant'});if(!reduced.matches)section.animate([{opacity:.55,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});});},'pixel-yield-choice');button.dataset.pixelMode=id;button.append(h.node('strong','',title),h.node('small','',note));modeGrid.append(button);
  }
  const heading=panel.querySelector('.settings-panel-heading');if(heading)heading.after(mode);else panel.prepend(mode);
  const live=panel.querySelector('.yield-live-preview'),track=live?.querySelector('.yield-finish-track');if(track)owned.push(attach(track,track.querySelector('.yield-finish-thumb'),{input:track.querySelector('input')}));
  const render=()=>{const p=api.getState();rimInput.checked=p.glassRim;glass.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pixelGlassChoice===p.glassStyle)));focusGrid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pixelFocus===p.sceneOutside)));modeGrid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pixelMode===(p.scene==='classic'?'classic':'pixel'))));buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pixelScene===p.scene)));heights.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.pixelHeight)===p.sceneHeight)));sync();};
  const input=track?.querySelector('input');const onInput=()=>{const item=owned.find(i=>i.input===input);if(item){item.elapsed=0;draw(item);}sync();};input?.addEventListener('input',onInput);
  window.addEventListener('decaidyieldappearancechange',render);render();
  return()=>{cleanup?.();window.removeEventListener('decaidyieldappearancechange',render);input?.removeEventListener('input',onInput);owned.forEach(remove);sync();};
 };
 const observer=new MutationObserver(sync);observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden','data-active-view']});observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 window.addEventListener('decaidyieldappearancechange',appearance);window.addEventListener('decaidpowerchange',sync);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
 // Re-evaluate at time boundaries and when returning from sleep; no reload required.
 const clock=setInterval(sync,30000);
 window.addEventListener('pagehide',()=>{disposed=true;cancelAnimationFrame(frame);clearInterval(clock);observer.disconnect();intersection.disconnect();resize.disconnect();items.clear();},{once:true});
 window.decaidPixelYield={sceneFor,refresh:sync,getState:()=>({choice:api.getState().scene,resolved:sceneFor(api.getState().scene),items:[...items].map(i=>({main:i.main,active:i.active,...i.engine.getState()}))})};appearance();
})();
