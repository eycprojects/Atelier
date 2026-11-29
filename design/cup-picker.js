(() => {
 const catalogue=window.decaidCups;let N=catalogue?.length;if(!N)return;
 let cups=catalogue;
 const libraryKey='decaidplus:cup-library:v1',original=cups.map(c=>({...c}));
 try{const saved=JSON.parse(localStorage.getItem(libraryKey)||'null');if(saved){const ids=[...new Set((saved.order||[]).filter(id=>original.some(c=>c.id===id)))];original.forEach(c=>{if(!ids.includes(c.id))ids.push(c.id);});cups.splice(0,N,...ids.map(id=>{const base=original.find(c=>c.id===id),edit=saved.names?.[id];return {...base,maker:typeof edit?.maker==='string'&&edit.maker.trim()?edit.maker.slice(0,60):base.maker,hidden:Array.isArray(saved.hidden)&&saved.hidden.includes(id),name:typeof edit?.name==='string'&&edit.name.trim()&&!base.previousNames?.includes(edit.name)?edit.name.slice(0,60):base.name};}));}}catch{}
 const brandOrderKey='atelier:cup-brand-order:2026-11';
 try{if(localStorage.getItem(brandOrderKey)!=='1'){
  catalogue.sort((a,b)=>a.maker.localeCompare(b.maker,undefined,{sensitivity:'base'})||a.name.localeCompare(b.name,undefined,{sensitivity:'base'}));
  const saved=JSON.parse(localStorage.getItem(libraryKey)||'null');if(saved){saved.order=[...catalogue.map(c=>c.id),...(saved.order||[]).filter(id=>id.startsWith('mesh-cup-'))];localStorage.setItem(libraryKey,JSON.stringify(saved));}localStorage.setItem(brandOrderKey,'1');
 }}catch{}
 if(!catalogue.some(c=>!c.hidden))catalogue[0].hidden=false;
 cups=catalogue.filter(c=>!c.hidden);N=cups.length;
 const motionKey='decaidplus:cup-picker-motion:v1',motionStyles=['silk','glide','studio','instant'];
 const selectionStyles=['bloom','draw','glimmer','still','off'];
 let motion={style:'silk',speed:100,visible:3,selectionStyle:'bloom',selectionSize:102,selectionVersion:2,tapMode:'direct'};
 try{const saved=JSON.parse(localStorage.getItem(motionKey)||'null');if(saved){if(['center','direct'].includes(saved.tapMode))motion.tapMode=saved.tapMode;if(motionStyles.includes(saved.style))motion.style=saved.style;if(Number.isFinite(saved.speed))motion.speed=Math.max(50,Math.min(200,saved.speed));if(saved.visible===5)motion.visible=5;if(selectionStyles.includes(saved.selectionStyle))motion.selectionStyle=saved.selectionStyle;if(Number.isFinite(saved.selectionSize))motion.selectionSize=Math.max(60,Math.min(160,saved.selectionVersion!==2&&saved.selectionSize===120?102:saved.selectionSize));}}catch{}
 const current=()=>catalogue.find(c=>c.id===window.decaidAppearance.cup)||cups[0];
 const imageFor=id=>document.querySelector('#cup-assets img[data-cup-id="'+id+'"]');
 for(const cup of catalogue){
  const image=cup.previewBlend==='screen'&&imageFor(cup.id);
  if(image)image.dataset.previewBlend='screen';
 }
 const cupIcon='<svg width="18" height="18" viewBox="0 2.5 24 24" fill="none" aria-hidden="true"><path d="M4 7h13v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V7ZM17 8h1a3 3 0 0 1 0 6h-1M3 22h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
 const trigger=document.createElement('button');trigger.className='cup-switch-button';trigger.setAttribute('aria-haspopup','dialog');trigger.innerHTML=cupIcon+'<span>Change cup</span><i>↗</i>';document.querySelector('.machine-tools').append(trigger);
 const settings=document.createElement('section');settings.className='cup-setting';settings.innerHTML='<div><span class="label">Your cup</span><strong data-current-cup></strong><small data-current-cup-detail></small></div><button>Change cup</button>';appearanceDialog.querySelector('.sheet-body').prepend(settings);
 const dialog=makeDialog('Choose your cup','Swipe to browse. Tap the centred cup to use it.');dialog.classList.add('cup-picker');dialog.querySelector('h3').id='cup-picker-title';dialog.setAttribute('aria-labelledby','cup-picker-title');
 dialog.querySelector('.sheet-body').innerHTML='<div class="cup-picker-top"><div class="cup-details"><span class="cup-maker"></span><h4 class="cup-name"></h4><p class="cup-description"></p><div class="cup-info-links"><span class="cup-current-state"></span><a class="cup-reference" target="_blank" rel="noreferrer">Design reference ↗</a></div></div></div><div class="cup-gallery"><div class="cup-carousel" tabindex="0" role="region" aria-label="Cup designs. Swipe or use arrow keys to browse. Press Enter or Space to use the displayed cup." aria-roledescription="carousel" aria-keyshortcuts="ArrowLeft ArrowRight Home End Enter Space"></div><span class="cup-selection-status" role="status" aria-live="polite"></span><div class="cup-gallery-nav"><button data-cup-prev aria-label="Previous cup">←</button><span data-cup-position aria-live="polite"></span><button data-cup-next aria-label="Next cup">→</button></div></div><div class="cup-thumbnails" role="group" aria-label="Preview a cup"></div><p class="cup-locked-note" hidden>Stop the current operation before changing cups.</p>';
 const carousel=dialog.querySelector('.cup-carousel'),thumbs=dialog.querySelector('.cup-thumbnails');
 let index=0,slot=N,desiredSlot=null,scrollFrame=0,settleTimer=0,motionFrame=0,selectionTimer=0,feedbackGeneration=0,shownSlot=null,returnToSettings=false,applied=false,drag=null,suppressClick=false;
 const wrap=i=>((i%N)+N)%N;
 const slides=[];
 function buildSlides(){slides.length=0;carousel.replaceChildren();thumbs.replaceChildren();for(let s=0;s<N*3;s++){
  const i=wrap(s),cup=cups[i],slide=document.createElement('button');slide.className='cup-slide';slide.type='button';slide.tabIndex=-1;slide.dataset.cupId=cup.id;slide.setAttribute('aria-roledescription','slide');slide.setAttribute('aria-label','Use '+cup.maker+' '+cup.name+', cup '+(i+1)+' of '+N);
  const image=imageFor(cup.id)?.cloneNode(true);if(image){image.removeAttribute('data-cup-id');image.alt=cup.maker+' '+cup.name;image.draggable=false;slide.append(image);}const check=document.createElement('span');check.className='cup-selection-check';check.setAttribute('aria-hidden','true');check.innerHTML='<svg viewBox="0 0 16 16" fill="none"><path d="m4 8 2.5 2.5L12 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';slide.append(check);slide.onclick=()=>requestCup(cup,slide);carousel.append(slide);slides.push(slide);
  if(s<N){const thumb=document.createElement('button');thumb.className='cup-thumbnail';thumb.type='button';thumb.dataset.cupId=cup.id;thumb.setAttribute('aria-label','Preview '+cup.maker+' '+cup.name);if(image){const small=image.cloneNode(true);small.alt='';thumb.append(small);}const label=document.createElement('span');label.textContent=cup.name;thumb.append(label);thumb.onclick=()=>go(i);thumbs.append(thumb);}
 }
 }
 buildSlides();
 function locked(){const state=window.decaidGateway?.getState();return !!(window.decaidService?.isActive()||window.decaidConcepts.some(c=>c.getState().running)||state?.pending>0||state?.requestPending||['espresso','flush','steam','hotWater','steamRinse','cleaning','descaling'].includes(state?.mode)||window.decaidMaintenance?.getState().active);}
 function refreshSelection(){const cup=current();trigger.querySelector('span').textContent='Cup · '+cup.name;trigger.setAttribute('aria-label','Change cup, currently '+cup.maker+' '+cup.name);settings.querySelector('[data-current-cup]').textContent=cup.maker+' · '+cup.name;settings.querySelector('[data-current-cup-detail]').textContent=cup.detail;trigger.disabled=locked();settings.querySelector('button').disabled=locked();thumbs.querySelectorAll('button').forEach((button,i)=>button.classList.toggle('on-machine',cups[i].id===cup.id));dialog.querySelector('.cup-locked-note').hidden=!locked();if(locked()){cancelCupFlight();if(dialog.open){applied=true;dialog.close();}}}
 let galleryWidth=0,slideStart=0,slideStride=1,slideWidth=0,paintedSlides=new Set(),slideCentres=[];
 const depthLayouts=new Map();
 const slideCentre=i=>slideCentres[i]??slideStart+i*slideStride;
 function measureGallery(){galleryWidth=carousel.clientWidth;slideWidth=slides[0]?.offsetWidth||1;slideStart=(slides[0]?.offsetLeft||0)+slideWidth/2;slideStride=slides.length>1?slides[1].offsetLeft-slides[0].offsetLeft:slideWidth;slideCentres=slides.map(slide=>slide.offsetLeft+slide.offsetWidth/2);depthLayouts.clear();paintedSlides=new Set();slides.forEach(slide=>{slide.style.visibility='hidden';slide.style.willChange='auto';slide.classList.remove('is-preview','is-left-neighbour','is-right-neighbour');});}
 function scrollPosition(left=carousel.scrollLeft){const centre=left+galleryWidth/2;let low=0,high=slides.length-2;while(low<high){const middle=Math.ceil((low+high)/2);if(slideCentre(middle)<=centre)low=middle;else high=middle-1;}return low+(centre-slideCentre(low))/(slideCentre(low+1)-slideCentre(low)||1);}
 const depthScale=distance=>Math.max(.42,1.16-Math.min(2.5,Math.abs(distance))*.29);
 let cupMetrics=[];
 function measureCups(){
  cupMetrics=cups.map((cup,i)=>{
   const image=slides[i].querySelector('img'),bounds=cup.previewBounds||[0,1];
   const ratio=image?.naturalWidth&&image.naturalHeight?image.naturalWidth/image.naturalHeight:1;
   const size=image?Math.min(image.clientWidth,image.clientHeight*ratio)*(cup.imageScale||1):slides[i].offsetWidth;
   return {width:size*(bounds[1]-bounds[0]),offset:size*((bounds[0]+bounds[1])/2-.5)};
  });
  slides.forEach((slide,i)=>slide.querySelector('.cup-selection-check').style.left='calc(50% + '+cupMetrics[wrap(i)].offset+'px)');
 }
 function fiveCupLayout(anchor){
  if(depthLayouts.has(anchor))return depthLayouts.get(anchor);
  const widths=slides.map((_,j)=>cupMetrics[wrap(j)].width*depthScale(j-anchor));
  const left=widths[anchor]/2+cupMetrics[wrap(anchor-1)].width*depthScale(1)+cupMetrics[wrap(anchor-2)].width*depthScale(2);
  const right=widths[anchor]/2+cupMetrics[wrap(anchor+1)].width*depthScale(1)+cupMetrics[wrap(anchor+2)].width*depthScale(2);
  const extent=Math.max(left,right),half=galleryWidth*.46,minGap=Math.max(12,galleryWidth*.025);
  const fit=Math.min(1,(half-2*minGap)/extent),gap=(half-extent*fit)/2;
  const centres=Array(slides.length);centres[anchor]=0;
  for(let j=anchor+1;j<slides.length;j++)centres[j]=centres[j-1]+(widths[j-1]+widths[j])*fit/2+gap;
  for(let j=anchor-1;j>=0;j--)centres[j]=centres[j+1]-(widths[j+1]+widths[j])*fit/2-gap;
  const result={centres,scales:widths.map((_,j)=>depthScale(j-anchor)*fit)};if(depthLayouts.size>8)depthLayouts.clear();depthLayouts.set(anchor,result);return result;
 }
 function renderDepth(){
  if(!slides.length)return;
  const centre=carousel.scrollLeft+galleryWidth/2;if(!galleryWidth)return;
  let position=scrollPosition();
  if(!drag&&!motionFrame&&desiredSlot===null&&Math.abs(position-Math.round(position))<.01)position=Math.round(position);
  const five=motion.visible===5&&N>=5,studio=motion.style==='studio';
  const anchor=Math.max(0,Math.min(slides.length-1,Math.floor(position))),next=Math.min(slides.length-1,anchor+1),blend=Math.max(0,Math.min(1,position-anchor));
  const a=five?fiveCupLayout(anchor):null,b=five?fiveCupLayout(next):null;
  const active=new Set(),first=Math.max(0,Math.floor(position)-4),last=Math.min(slides.length-1,Math.ceil(position)+4);
  for(let j=first;j<=last;j++){
   // Keep the nearest copy of each cup when the library is smaller than the viewport.
   if(N<=5&&(j-position<=-N/2||j-position>N/2))continue;
   active.add(j);
  }
  for(const j of paintedSlides)if(!active.has(j)){slides[j].style.visibility='hidden';slides[j].style.willChange='auto';}
  for(const j of active){
   const slide=slides[j],distance=j-position,depth=Math.min(2.5,Math.abs(distance));
   const scale=five?a.scales[j]+(b.scales[j]-a.scales[j])*blend:1-depth*(studio?.15:.10);
   const shift=five?a.centres[j]+(b.centres[j]-a.centres[j])*blend-(slideCentre(j)-centre)-cupMetrics[wrap(j)].offset*scale:-Math.max(-1,Math.min(1,distance))*Math.min(64,galleryWidth*.065);
   slide.style.visibility='visible';slide.style.willChange='transform,opacity';
   slide.style.setProperty('--cup-depth-scale',String(scale));
   slide.style.setProperty('--cup-depth-shift',shift+'px');
   slide.style.setProperty('--cup-depth-opacity',String(five?Math.max(0,1-depth*.22)*Math.max(0,Math.min(1,(2.65-Math.abs(distance))/.3)):Math.max(.12,1-depth*.34)));
   slide.style.setProperty('--cup-depth-blur',(five?(depth*1.2+depth*depth*.6)*(studio?1.15:1):depth*(studio?1.8:1.1))+'px');
   slide.style.zIndex=String(Math.round(100-depth*20));slide.style.pointerEvents=five&&Math.abs(distance)>=2.65?'none':'';
  }
  paintedSlides=active;
 }
 function show(s,animate=true){
  if(!Number.isFinite(s))return;s=Math.max(0,Math.min(N*3-1,Math.round(s)));
  if(shownSlot===s){renderDepth();return;}const previousSlot=shownSlot;shownSlot=s;
  const next=wrap(s),changed=next!==index,direction=s>=slot?1:-1;slot=s;index=next;const cup=cups[index];
  const changedSlides=new Set([previousSlot,previousSlot==null?null:previousSlot-1,previousSlot==null?null:previousSlot+1,slot,slot-1,slot+1]);for(const j of changedSlides){const slide=slides[j];if(!slide)continue;slide.classList.toggle('is-preview',j===slot);slide.classList.toggle('is-left-neighbour',j===slot-1);slide.classList.toggle('is-right-neighbour',j===slot+1);slide.setAttribute('aria-current',String(j===slot));}
  thumbs.querySelectorAll('button').forEach((button,j)=>{button.setAttribute('aria-pressed',String(j===index));button.tabIndex=j===index?0:-1;});
  dialog.querySelector('.cup-maker').textContent=cup.maker;dialog.querySelector('.cup-name').textContent=cup.name;dialog.querySelector('.cup-description').textContent=cup.detail;dialog.querySelector('[data-cup-position]').textContent=(index+1)+' / '+N;
  dialog.querySelector('.cup-current-state').textContent=cup.id===current().id?'On your machine':'Preview';
  preloadCup(cup.id);
  const reference=dialog.querySelector('.cup-reference');reference.hidden=!cup.source;reference.href=cup.source||'#';
  if(changed&&animate&&!reducedMotion.matches){dialog.querySelector('.cup-details').getAnimations().forEach(a=>a.cancel());dialog.querySelector('.cup-details').animate([{opacity:.35,transform:'translateX('+direction*7+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:150,easing:'ease-out'});}
  const active=thumbs.children[index];if(active)thumbs.scrollTo({left:Math.max(0,active.offsetLeft-thumbs.offsetLeft-thumbs.clientWidth/2+active.offsetWidth/2),behavior:animate&&!drag&&!motionFrame&&!reducedMotion.matches?'smooth':'instant'});
  renderDepth();
 }
 const leftFor=s=>slideCentre(s)-galleryWidth/2;
 function nearest(){if(!carousel.clientWidth)return Number.isFinite(slot)?slot:N;return Math.max(0,Math.min(N*3-1,Math.round(scrollPosition())));}
 function stopMotion(){cancelAnimationFrame(motionFrame);motionFrame=0;desiredSlot=null;clearTimeout(settleTimer);}
 function recentre(){if(drag||motionFrame)return;const middle=N+index;if(slot!==middle){carousel.classList.add('is-recentring');show(middle,false);carousel.scrollLeft=leftFor(middle);renderDepth();requestAnimationFrame(()=>carousel.classList.remove('is-recentring'));}}
 function layout(){if(!dialog.open||applied)return;stopMotion();drag=null;carousel.classList.remove('is-dragging');dialog.dataset.cupMotion=motion.style;const five=motion.visible===5&&N>=5;dialog.dataset.visibleCups=five?'5':'3';const width=carousel.clientWidth,card=five?Math.min(310,width*.28):Math.min(340,width*.50);carousel.style.setProperty('--cup-carousel-gap',five?'0px':'26px');carousel.style.setProperty('--cup-card-width',card+'px');carousel.style.setProperty('--cup-overlap',five?(-card*.28)+'px':'0px');carousel.style.setProperty('--cup-carousel-padding',(width-card)/2+'px');measureGallery();measureCups();shownSlot=null;show(N+index,false);carousel.scrollLeft=leftFor(slot);renderDepth();}
 function goSlot(s){
  if(!Number.isFinite(s)||!dialog.open)return;s=Math.max(0,Math.min(N*3-1,Math.round(s)));if(applied||desiredSlot===s)return;stopMotion();
  const from=carousel.scrollLeft,to=leftFor(s),distance=to-from;desiredSlot=s;
  if(reducedMotion.matches||motion.style==='instant'||Math.abs(distance)<1){carousel.scrollLeft=to;desiredSlot=null;show(s,false);recentre();return;}
  const started=performance.now(),duration=Math.max(100,Math.min(840,Math.min(420,240+Math.abs(distance)*.08)*100/motion.speed));
  function step(now){const t=Math.min(1,(now-started)/duration),ease=motion.style==='glide'?(t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2):motion.style==='studio'?1-Math.pow(1-t,4):t*t*t*(t*(t*6-15)+10);carousel.scrollLeft=from+distance*ease;show(nearest(),false);if(t<1)motionFrame=requestAnimationFrame(step);else{motionFrame=0;desiredSlot=null;show(s,false);recentre();}}
  motionFrame=requestAnimationFrame(step);
 }
 function go(i){const base=nearest(),delta=wrap(i)-wrap(base);const shortest=delta>N/2?delta-N:delta<-N/2?delta+N:delta;goSlot(base+shortest);}
 function finishScroll(){if(!dialog.open||drag||motionFrame)return;goSlot(nearest());}
 carousel.addEventListener('scroll',()=>{if(!dialog.open||applied||scrollFrame||motionFrame||drag)return;scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;if(!dialog.open)return;show(nearest(),false);if(!drag&&!motionFrame){clearTimeout(settleTimer);settleTimer=setTimeout(finishScroll,100);}});},{passive:true});
 carousel.addEventListener('pointerdown',event=>{if(applied||event.button!==0)return;stopMotion();show(nearest(),false);suppressClick=false;drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:carousel.scrollLeft,slot:nearest(),samples:[{x:event.clientX,t:performance.now()}],active:false};});
 carousel.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(!drag.active){if(Math.hypot(dx,dy)<6)return;suppressClick=true;if(Math.abs(dy)>Math.abs(dx)){drag=null;return;}drag.active=true;carousel.setPointerCapture(event.pointerId);carousel.classList.add('is-dragging');}event.preventDefault();const now=performance.now();drag.samples.push({x:event.clientX,t:now});while(drag.samples.length>2&&now-drag.samples[0].t>85)drag.samples.shift();carousel.scrollLeft=drag.left-dx;show(nearest(),false);});
 function endDrag(event,cancelled=false){if(!drag||event.pointerId!==drag.id)return;const ended=drag;drag=null;carousel.classList.remove('is-dragging');if(carousel.hasPointerCapture(event.pointerId))carousel.releasePointerCapture(event.pointerId);if(cancelled)suppressClick=true;if(!ended.active)return;suppressClick=true;const samples=ended.samples,first=samples[0],last=samples.at(-1),velocity=!cancelled&&performance.now()-last.t<100&&(last.t-first.t)>0?(last.x-first.x)/(last.t-first.t):0;const stride=slideStride,coast=Math.max(-stride*3,Math.min(stride*3,velocity*150)),projected=carousel.scrollLeft-coast;goSlot(Math.round(scrollPosition(projected)));}
 carousel.addEventListener('pointerup',event=>endDrag(event));carousel.addEventListener('pointercancel',event=>endDrag(event,true));carousel.addEventListener('lostpointercapture',event=>{if(event.target===carousel&&drag?.id===event.pointerId&&!carousel.hasPointerCapture(event.pointerId))endDrag(event,true);});
 carousel.addEventListener('wheel',()=>{stopMotion();suppressClick=true;},{passive:true});
 dialog.querySelector('[data-cup-prev]').onclick=()=>goSlot(slot-1);dialog.querySelector('[data-cup-next]').onclick=()=>goSlot(slot+1);
 dialog.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();goSlot(slot+(event.key==='ArrowLeft'?-1:1));}else if(event.key==='Home'||event.key==='End'){event.preventDefault();go(event.key==='Home'?0:N-1);}else if((event.key==='Enter'||event.key===' ')&&(event.target===carousel||event.target.closest('.cup-slide'))){event.preventDefault();const slide=event.target===carousel?slides[nearest()]:event.target.closest('.cup-slide');requestCup(cups.find(c=>c.id===slide.dataset.cupId),slide,{keyboard:true});}});
 function clearSelectionFeedback(){feedbackGeneration++;clearTimeout(selectionTimer);selectionTimer=0;dialog.classList.remove('is-selecting');slides.forEach(slide=>slide.classList.remove('is-selected'));dialog.querySelector('.cup-selection-status').textContent='';}
 function clearSelectionAfterExit(){const generation=feedbackGeneration;requestAnimationFrame(()=>{if(dialog.open||generation!==feedbackGeneration)return;Promise.allSettled(dialog.getAnimations().map(animation=>animation.finished)).then(()=>{if(!dialog.open&&generation===feedbackGeneration)clearSelectionFeedback();});});}
 function syncMenuMotion(){dialog.querySelector('.sheet-header p').textContent=motion.tapMode==='center'?'Swipe to browse. Side cups move to centre; tap the centred cup to use it.':'Swipe to browse. Tap any cup to use it.';dialog.dataset.cupSelection=motion.selectionStyle;dialog.style.setProperty('--cup-check-size',motion.selectionSize+'px');dialog.dataset.cupMotion=motion.style;const speed=100/motion.speed;dialog.style.setProperty('--cup-menu-enter',Math.round(400*speed)+'ms');dialog.style.setProperty('--cup-menu-exit',Math.round(260*speed)+'ms');}
 function open(fromSettings=false){if(locked())return;cancelCupFlight();slides.forEach(slide=>slide.classList.remove('is-departing'));clearSelectionFeedback();stopMotion();shownSlot=null;returnToSettings=fromSettings;applied=false;suppressClick=false;if(fromSettings)appearanceDialog.close();index=Math.max(0,cups.findIndex(c=>c.id===current().id));syncMenuMotion();dialog.showModal();window.dispatchEvent(new Event('cuppickervisibilitychange'));layout();dialog.scrollTop=0;dialog.querySelector('.sheet-close').focus({preventScroll:true});}
 trigger.onclick=()=>open();settings.querySelector('button').onclick=()=>open(true);
 function selectCup(id,{announce=false}={}){const cup=catalogue.find(item=>item.id===id);if(!cup||locked())return false;const previous=appearance.cup,changed=previous!==cup.id;if(changed){appearance.cup=cup.id;try{saveAppearance();}catch(error){appearance.cup=previous;throw error;}}refreshSelection();if(changed){window.dispatchEvent(new CustomEvent('cupchange',{detail:{id:cup.id}}));if(announce)notify(cup.name+' is on your machine');if(!reducedMotion.matches&&trigger.animate)trigger.animate([{transform:'scale(.94)'},{transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:320,easing:'ease-out'});}return true;}
 let cupFlight=null,preloadTimer=0;
 function preloadCup(id){clearTimeout(preloadTimer);preloadTimer=setTimeout(()=>{if(dialog.open&&!applied){if(drag||motionFrame){preloadCup(id);return;}window.decaidMachine?.cupRig?.preload?.(id);}},500);}
 function cancelCupFlight(){if(!cupFlight)return;const flight=cupFlight;cupFlight=null;cancelAnimationFrame(flight.frame);flight.animation?.cancel();flight.arrival.cancel();flight.element.remove();}
 function flyCupToMachine(cup,slide){
  const api=window.decaidMachine?.cupArrival,image=slide.querySelector('img');
  if(reducedMotion.matches||motion.style==='instant'||!api||!image?.complete||!image.naturalWidth)return false;
  let element,flight;
  const hidePhoto=()=>{if(cupFlight===flight&&element){flight.photoOwned=false;element.style.opacity='0';}};
  const arrival=api.begin(cup.id,{onTravelRendered:hidePhoto,onCancel:()=>{if(cupFlight===flight)cancelCupFlight();}});if(!arrival)return false;
  try{
   const rect=image.getBoundingClientRect(),ratio=image.naturalWidth/image.naturalHeight,w=Math.min(rect.width,rect.height*ratio),h=w/ratio;
   if(w<2||h<2){arrival.cancel();return false;}
   const left=rect.left+(rect.width-w)/2,top=rect.top+(rect.height-h)/2;
   const imageFilter=getComputedStyle(image).filter,slideFilter=getComputedStyle(slide).filter,sourceBlur=Number(slideFilter.match(/blur\(([\d.]+)px\)/)?.[1])||0;
   let sourceOpacity=1;for(let node=image;node&&node!==document.body;node=node.parentElement)sourceOpacity*=Number(getComputedStyle(node).opacity);
   const photoFilter=blur=>[imageFilter==='none'?'':imageFilter,blur>.001?'blur('+blur+'px)':''].filter(Boolean).join(' ')||'none';
   element=document.createElement('div');element.className='cup-to-machine';element.setAttribute('aria-hidden','true');element.setAttribute('popover','manual');
   // The clear-glass preview is photographed against opaque black. Screen
   // removes that backing during the photo portion of the journey.
   if(cup.previewBlend==='screen')element.style.mixBlendMode='screen';
   const ghost=image.cloneNode();ghost.removeAttribute('style');ghost.alt='';ghost.style.filter=photoFilter(sourceBlur);element.append(ghost);
   Object.assign(element.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px',opacity:String(sourceOpacity)});document.body.append(element);
   if(element.showPopover)element.showPopover();else element.removeAttribute('popover');
   // Fit to visible photo pixels, including vertical padding. Glass previews
   // have a black backing removed with screen blending, so measure luminance too.
   let photoTop=0,photoBottom=1;
   try{const sample=document.createElement('canvas');sample.width=96;sample.height=Math.min(256,Math.max(1,Math.round(96/ratio)));const ctx=sample.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,sample.width,sample.height);const pixels=ctx.getImageData(0,0,sample.width,sample.height).data;let min=sample.height,max=-1;for(let y=0;y<sample.height;y++)for(let x=0;x<sample.width;x++){const i=(y*sample.width+x)*4;if(pixels[i+3]>32&&(cup.previewBlend!=='screen'||Math.max(pixels[i],pixels[i+1],pixels[i+2])>28)){min=Math.min(min,y);max=Math.max(max,y);}}if(max>min){photoTop=min/sample.height;photoBottom=(max+1)/sample.height;}}catch{}
   flight=cupFlight={element,arrival,frame:0,animation:null,committing:false,photoOwned:true};const waitingSince=performance.now(),duration=Math.max(680,Math.min(1500,980/(motion.speed/100))),edges=cup.previewBounds||[0,1];
   const opaqueWidth=Math.max(.2,edges[1]-edges[0]),centre=(edges[0]+edges[1])/2,centreY=(photoTop+photoBottom)/2,opaqueHeight=Math.max(.2,photoBottom-photoTop),smooth=t=>t*t*t*(t*(t*6-15)+10);
   let started=null,lastClock=null,clockElapsed=0,finalScale=1,endX=0,endY=0,lift=0;
   function pose(t){
    const ease=smooth(Math.min(1,t/.75)),arc=-4*lift*ease*(1-ease),scale=Math.exp(Math.log(finalScale)*ease),x=endX*ease,y=endY*ease+arc;
    return {transform:'translate3d('+x+'px,'+y+'px,0) scale('+scale+')',x:left+x+w*centre*scale,y:top+y+h*centreY*scale,scale:scale/finalScale,progress:t};
   }
   function start(now){
    const target=arrival.bounds();if(!target)return false;
    finalScale=Math.min(target.width/(w*opaqueWidth),target.height/(h*opaqueHeight));
    endX=target.left+target.width/2-w*centre*finalScale-left;endY=target.top+target.height/2-h*centreY*finalScale-top;lift=Math.min(56,Math.abs(endY)*.16+22);started=now;
    if(element.animate){
      flight.animation=element.animate(Array.from({length:49},(_,i)=>({offset:i/48,transform:pose(i/48).transform})),{duration,easing:'linear',fill:'both'});
      // Scrub one shared frame clock. An independently running compositor
      // animation races ahead if a first 3D draw takes longer than a frame.
      flight.animation.playbackRate=0;flight.animation.currentTime=0;
    }
    lastClock=Number(document.timeline?.currentTime??now);
    return true;
   }
   function samplePose(now){
    if(started===null)return null;
    const clock=Number(document.timeline?.currentTime??now);
    if(flight.animation?.playState==='paused')clockElapsed=Number(flight.animation.currentTime||0);
    else if(clock!==lastClock){clockElapsed=Math.min(duration,clockElapsed+Math.max(0,Math.min(48,clock-lastClock)));if(flight.animation)flight.animation.currentTime=clockElapsed;}
    lastClock=clock;
    const t=Math.min(1,clockElapsed/duration),p=pose(t);
    if(!flight.animation)element.style.transform=p.transform;
    if(flight.photoOwned){const clarity=smooth(Math.min(1,t/.15));element.style.opacity=String(sourceOpacity+(1-sourceOpacity)*clarity);ghost.style.filter=photoFilter(sourceBlur*(1-clarity));}
    return p;
   }
   arrival.track?.(now=>{const p=samplePose(now);return p?.progress>=.18?p:null;});
   slide.classList.add('is-departing');
   function frame(now){
    if(cupFlight!==flight)return;
    if(document.hidden||locked()||reducedMotion.matches||document.querySelector('dialog[open]')){cancelCupFlight();return;}
    if(arrival.cancelled?.()||arrival.failed?.()||now-waitingSince>12000){cancelCupFlight();return;}
    const ready=arrival.isReady?arrival.isReady():api.isReady(cup.id);
    // A cold model waits at the source, not as a photograph parked on the tray.
    if(started===null){if(!ready){flight.frame=requestAnimationFrame(frame);return;}if(!start(now)){cancelCupFlight();return;}}
    const p=samplePose(now),t=p.progress;
    // The renderer hides the photo synchronously after its first moving cup
    // frame, before browser paint. No crossfade: glass/photo overlap ghosts.
    if(!arrival.track&&t>=.18&&arrival.move?.(p))hidePhoto();
    if(t>=1&&ready&&!flight.committing){
      flight.committing=true;
      const finish=()=>{if(cupFlight!==flight)return;cupFlight=null;cancelAnimationFrame(flight.frame);element.remove();flight.animation?.cancel();};
      if(arrival.commit)arrival.commit().then(finish,()=>cancelCupFlight());else{arrival.reveal?.(0);finish();}
    }
    if(cupFlight===flight)flight.frame=requestAnimationFrame(frame);
   }
   flight.frame=requestAnimationFrame(frame);return true;
  }catch{element?.remove();arrival.cancel();return false;}
 }
 function requestCup(cup,slide,{keyboard=false}={}){
  if(!dialog.open||applied||locked()||suppressClick&&!keyboard)return;
  const pressedSlot=slides.indexOf(slide);
  if(motion.tapMode==='center'&&(Math.abs(scrollPosition()-pressedSlot)>.01||motionFrame||drag?.active)){goSlot(pressedSlot);carousel.focus({preventScroll:true});return;}
  applyCup(cup,slide);
 }
 function applyCup(cup,slide){
  if(!dialog.open||applied||locked())return;
  cancelCupFlight();stopMotion();cancelAnimationFrame(scrollFrame);scrollFrame=0;const changed=current().id!==cup.id;
  if(!selectCup(cup.id,{announce:true}))return;
  applied=true;stopMotion();cancelAnimationFrame(scrollFrame);scrollFrame=0;drag=null;dialog.classList.add('is-selecting');slide.classList.add('is-selected');dialog.querySelector('.cup-selection-status').textContent=cup.name+' selected';
  function depart(){
   selectionTimer=0;if(!dialog.open||!applied||locked())return;
   const animate=changed&&!reducedMotion.matches&&motion.style!=='instant';
   if(animate)flyCupToMachine(cup,slide);
   dialog.close();
  }
  // Acknowledge immediately; model loading no longer holds the modal open.
  selectionTimer=setTimeout(depart,reducedMotion.matches||motion.selectionStyle==='off'||motion.selectionStyle==='still'?200:360);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelCupFlight();});window.addEventListener('pagehide',cancelCupFlight);window.addEventListener('resize',cancelCupFlight);document.addEventListener('pointerdown',event=>{if(cupFlight&&event.target.closest?.('[data-machine-stage]'))cancelCupFlight();},true);
 dialog.addEventListener('close',()=>{if(dialog.open)return;window.dispatchEvent(new Event('cuppickervisibilitychange'));clearTimeout(preloadTimer);clearTimeout(selectionTimer);selectionTimer=0;clearSelectionAfterExit();stopMotion();carousel.classList.remove('is-dragging');cancelAnimationFrame(scrollFrame);clearTimeout(settleTimer);scrollFrame=0;drag=null;if(returnToSettings&&!applied){appearanceDialog.showModal();settings.querySelector('button').focus({preventScroll:true});}else trigger.focus({preventScroll:true});});
 let observedWidth=0;const observer=new ResizeObserver(()=>{const width=carousel.clientWidth;if(width&&width!==observedWidth){observedWidth=width;layout();}});observer.observe(carousel);
 window.decaidConcepts.forEach(c=>c.screen.addEventListener('telemetry',refreshSelection));window.addEventListener('servicechange',refreshSelection);window.addEventListener('appearancechange',refreshSelection);window.addEventListener('pagehide',()=>{observer.disconnect();clearSelectionFeedback();stopMotion();cancelAnimationFrame(scrollFrame);});refreshSelection();
 function setMotionPreferences(patch={}){if(['center','direct'].includes(patch.tapMode))motion.tapMode=patch.tapMode;if(motionStyles.includes(patch.style))motion.style=patch.style;if(Number.isFinite(patch.speed))motion.speed=Math.max(50,Math.min(200,patch.speed));if([3,5].includes(patch.visible))motion.visible=patch.visible;if(selectionStyles.includes(patch.selectionStyle))motion.selectionStyle=patch.selectionStyle;if(Number.isFinite(patch.selectionSize))motion.selectionSize=Math.max(60,Math.min(160,patch.selectionSize));try{localStorage.setItem(motionKey,JSON.stringify(motion));}catch{}syncMenuMotion();if(dialog.open)layout();window.dispatchEvent(new Event('cupmotionchange'));return {...motion};}
 function saveLibrary(edited){
  if(locked())throw Error('Finish the current operation before editing cups.');
  if(edited.length!==catalogue.length||new Set(edited.map(c=>c.id)).size!==catalogue.length||edited.some(c=>!original.some(o=>o.id===c.id)||!c.name.trim()||!c.maker.trim()))throw Error('Give every cup a title and name.');
  if(edited.every(c=>c.hidden))throw Error('Keep at least one cup visible in the switcher.');
  const preview=cups[index]?.id,next=edited.map(c=>({...original.find(o=>o.id===c.id),maker:c.maker.trim().slice(0,60),name:c.name.trim().slice(0,60),hidden:c.hidden===true}));
  localStorage.setItem(libraryKey,JSON.stringify({order:next.map(c=>c.id),names:Object.fromEntries(next.map(c=>[c.id,{maker:c.maker,name:c.name}])),hidden:next.filter(c=>c.hidden).map(c=>c.id)}));
  stopMotion();clearSelectionFeedback();drag=null;catalogue.splice(0,catalogue.length,...next);cups=catalogue.filter(c=>!c.hidden);N=cups.length;index=Math.max(0,cups.findIndex(c=>c.id===preview));shownSlot=null;buildSlides();refreshSelection();if(dialog.open)layout();window.dispatchEvent(new Event('cuplibrarychange'));
 }
 function refreshCatalogue(){
  const previous=cups[index]?.id;stopMotion();clearSelectionFeedback();drag=null;const builtins=original.filter(c=>!c.custom),custom=[...(window.decaidCustomCups?.getCatalogue()||[]),...(window.decaidCupMeshes?.catalogue()||[])];original.splice(0,original.length,...builtins,...custom);let saved={};try{saved=JSON.parse(localStorage.getItem(libraryKey)||'{}')||{};}catch{}
  const ids=[...new Set([...(saved.order||[]),...original.map(c=>c.id)])].filter(id=>original.some(c=>c.id===id));catalogue.splice(0,catalogue.length,...ids.map(id=>{const base=original.find(c=>c.id===id),edit=saved.names?.[id];return{...base,maker:edit?.maker||base.maker,name:edit?.name||base.name,hidden:Array.isArray(saved.hidden)&&saved.hidden.includes(id)};}));
  if(!catalogue.some(c=>!c.hidden))catalogue[0].hidden=false;
  cups=catalogue.filter(c=>!c.hidden);N=cups.length;index=Math.max(0,cups.findIndex(c=>c.id===previous));shownSlot=null;buildSlides();if(!catalogue.some(c=>c.id===appearance.cup))selectCup(cups[0].id);refreshSelection();if(dialog.open)layout();window.dispatchEvent(new Event('cuplibrarychange'));
 }
 window.addEventListener('customcupchange',refreshCatalogue);window.addEventListener('pagehide',()=>window.removeEventListener('customcupchange',refreshCatalogue),{once:true});
 window.decaidCupPicker={refreshCatalogue,getMotionPreferences:()=>({...motion}),setMotionPreferences,open,select:selectCup,isLocked:locked,close:()=>dialog.close(),getCups:()=>catalogue.map(c=>({...c})),saveLibrary,getState:()=>({open:dialog.open,preview:(cups[index]||current()).id,selected:current().id})};
})();
