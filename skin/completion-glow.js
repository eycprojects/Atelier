(() => {
 const key='decaidplus:completion-glow:v1';
 const colours={champagne:{label:'Champagne',value:'#dfc695'},cyan:{label:'Original cyan',value:'#8de4ee'},copper:{label:'Copper',value:'#d99264'},rose:{label:'Rose',value:'#e4a5b4'},pearl:{label:'Pearl',value:'#efe9df'}};
 const styles={pulse:{label:'Soft pulse',note:'A calm, even glow.'},travelling:{label:'Travelling glow',note:'One light follows the edge.'},loop:{label:'Full loop',note:'A long ribbon circles the screen.'},twin:{label:'Twin orbit',note:'Two lights move in balance.'},sparkle:{label:'Sparkle trail',note:'Tiny points follow the light.'},corners:{label:'Corner bloom',note:'Light softly opens at the corners.'},aperture:{label:'Aperture reveal',note:'Four strokes open and meet around the frame.'},echo:{label:'Contour echoes',note:'Three fine outlines recede in sequence.'},aurora:{label:'Edge aurora',note:'Soft curtains of light drift along the edges.'},burst:{label:'Corner sparks',note:'Four small showers scatter along the border.'},relay:{label:'Light relay',note:'Short illuminated segments chase in a rhythm.'},rising:{label:'Horizon lift',note:'Light climbs both sides and gathers above.'}};
 const defaults={enabled:true,style:'pulse',colourMode:'solid',colourPreset:'champagne',colour:'#dfc695',brightness:100,thickness:2.5,speed:1,duration:6,repeat:false,previewTarget:'settings'};
 const validColour=value=>typeof value==='string'&&/^#[a-f\d]{6}$/i.test(value),clamp=(value,min,max,fallback)=>Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback;
 function normalize(value={}){
  value=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const preset=Object.hasOwn(colours,value.colourPreset)||value.colourPreset==='custom'?value.colourPreset:'champagne';
  const colour=validColour(value.colour)?value.colour.toLowerCase():colours[preset]?.value||defaults.colour;
  return{enabled:typeof value.enabled==='boolean'?value.enabled:true,style:Object.hasOwn(styles,value.style)?value.style:'pulse',colourMode:value.colourMode==='rainbow'?'rainbow':'solid',colourPreset:preset!=='custom'&&colour!==colours[preset].value?'custom':preset,colour,brightness:clamp(value.brightness,10,200,100),thickness:clamp(value.thickness,1,12,2.5),speed:clamp(value.speed,.25,5,1),duration:clamp(value.duration,2,30,6),repeat:value.repeat===true,previewTarget:value.previewTarget==='screen'?'screen':'settings'};
 }
 function withPatch(current,patch={}){
  patch=patch&&typeof patch==='object'?patch:{};const next={...current,...patch};
  if(Object.hasOwn(colours,patch.colourPreset)){next.colour=colours[patch.colourPreset].value;next.colourMode='solid';}
  else if(Object.hasOwn(patch,'colour')){next.colourPreset='custom';next.colourMode='solid';}
  return normalize(next);
 }
 function createTracker(){
  let previous=null,armed=null;
  const reset=()=>{previous=null;armed=null;};
  function observe(frame){
   if(!frame||!frame.online||!frame.connected||!frame.machineId||!frame.mode||!Number.isFinite(frame.shotId)){reset();return 'reset';}
   const sameMachine=previous?.machineId===frame.machineId;
   if(!previous||!sameMachine){previous={...frame};armed=null;return 'baseline';}
   if(Number.isFinite(frame.at)&&Number.isFinite(previous.at)&&frame.at<previous.at)return 'stale';
   const prior=previous;previous={...frame};
   if(frame.mode==='espresso'&&frame.running&&frame.recording){
    if(prior.mode!=='espresso'&&frame.shotId!==prior.shotId)armed={machineId:frame.machineId,shotId:frame.shotId,extracted:false};
    if(armed&&(armed.machineId!==frame.machineId||armed.shotId!==frame.shotId))armed=null;
    if(armed&&(['preinfusion','pouring','pouringDone'].includes(frame.substate)||(frame.time>.05&&(frame.flow>.1||frame.pressure>.25))))armed.extracted=true;
    return prior.mode!=='espresso'?(armed?'start':'unarmed'):'running';
   }
   const complete=frame.mode==='idle'&&!frame.running&&!frame.recording&&prior.mode==='espresso'&&armed?.machineId===frame.machineId&&armed?.shotId===frame.shotId&&armed.extracted;
   armed=null;return complete?'complete':'idle';
  }
  return{observe,reset};
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={key,colours,styles,defaults,normalize,withPatch,createTracker};
 if(typeof window==='undefined'||typeof document==='undefined')return;
 const screen=document.querySelector('.screen.atelier'),core=window.decaidNativeCore;if(!screen||!core||!window.DECAID_NATIVE)return;
 const NS='http://www.w3.org/2000/svg',reduced=matchMedia('(prefers-reduced-motion:reduce)'),tracker=createTracker(),listeners=new Set();
 let preferences={...defaults},active=false,previewing=false,disposed=false,timer=null,fadeTimer=null,entrance=null,previewReturn=false,previewOwner=null,previewHost=null,previewDestination=null,completed=0,lastReason='';
 try{preferences=normalize(JSON.parse(localStorage.getItem(key)));}catch{}
 const node=(tag,className,text)=>{const item=document.createElement(tag);if(className)item.className=className;if(text!=null)item.textContent=text;return item;};
 const svgNode=(tag,attrs)=>{const item=document.createElementNS(NS,tag);for(const [name,value]of Object.entries(attrs||{}))item.setAttribute(name,String(value));return item;};
 const layer=node('div','completion-glow');layer.hidden=true;layer.setAttribute('aria-hidden','true');
 const svg=svgNode('svg',{'aria-hidden':'true'}),defs=svgNode('defs'),gradient=svgNode('linearGradient',{id:'atelier-completion-rainbow',x1:'0%',y1:'0%',x2:'100%',y2:'100%'});
 for(const [index,colour]of ['#f7cf75','#ed9b75','#ee97be','#b9a1ed','#93bafa','#88d9df','#b5dfa3','#f7cf75'].entries())gradient.append(svgNode('stop',{offset:index/7,'stop-color':colour}));defs.append(gradient);svg.append(defs);
 const rims=['base','halo','line','echo-a','echo-b','echo-c'].map(kind=>{const rect=svgNode('rect',{class:'completion-rim completion-'+kind,pathLength:100,fill:'none'});svg.append(rect);return rect;});layer.append(svg);
 const sparkles=node('div','completion-sparkles');for(let i=0;i<16;i++){const sprite=node('i');sprite.style.setProperty('--sprite-index',i);sprite.style.setProperty('--burst-start',(i%4)*25+'%');sprite.style.setProperty('--burst-travel',(5+Math.floor(i/4)*2)+'%');sprite.style.setProperty('--sprite-size',(i%4===0?3:2)+'px');sprite.style.setProperty('--sprite-opacity',String(.25+(15-i)/22));sprite.style.setProperty('--sprite-colour',['#f7cf75','#ed9b75','#ee97be','#b9a1ed','#93bafa','#88d9df','#b5dfa3'][i%7]);sparkles.append(sprite);}layer.append(sparkles);for(const edge of ['top','right','bottom','left']){const curtain=node('span','completion-curtain');curtain.dataset.edge=edge;layer.append(curtain);}
 for(const corner of ['tl','tr','bl','br']){const bloom=node('span','completion-corner');bloom.dataset.corner=corner;layer.append(bloom);}document.body.append(layer);
 const announcement=node('p','completion-announcement');announcement.setAttribute('role','status');announcement.setAttribute('aria-live','polite');document.body.append(announcement);
 const previewDialog=node('dialog','completion-preview');previewDialog.setAttribute('aria-label','Completion glow preview');
 const previewControls=node('div','completion-preview-controls');previewControls.append(node('span','','Preview only'));const previewClose=node('button','','Close preview');previewClose.type='button';previewControls.append(previewClose);previewDialog.append(previewControls);document.body.append(previewDialog);
 const gatewayState=()=>window.decaidGateway?.getState()||{};
 const previewBlocked=()=>disposed||document.hidden||window.decaidMaintenance?.getState().active||['espresso','sleeping','flush','steam','hotWater','steamRinse','cleaning','descaling','calibration','fwUpgrade'].includes(gatewayState().mode);
 function getState(){return{...preferences,active,preview:previewing,previewDestination,completed,reason:lastReason,reducedMotion:reduced.matches};}
 function changed(){listeners.forEach(render=>render());window.dispatchEvent(new CustomEvent('decaidcompletionglowchange',{detail:getState()}));}
 function geometry(){
  if(!active)return;const width=previewHost?.clientWidth||innerWidth,height=previewHost?.clientHeight||innerHeight,inset=Math.max(8,preferences.thickness/2+4),x=inset,y=inset,w=Math.max(1,width-inset*2),h=Math.max(1,height-inset*2),r=Math.min(24,w/4,h/4);svg.setAttribute('viewBox','0 0 '+width+' '+height);
  rims.forEach((rect,index)=>{const offset=index>2?(index-2)*Math.max(5,preferences.thickness*2):0;for(const [name,value]of Object.entries({x:x+offset,y:y+offset,width:Math.max(1,w-offset*2),height:Math.max(1,h-offset*2),rx:Math.max(4,r-offset*.5)}))rect.setAttribute(name,String(value));});
  const path='M '+(x+r)+' '+y+' H '+(x+w-r)+' Q '+(x+w)+' '+y+' '+(x+w)+' '+(y+r)+' V '+(y+h-r)+' Q '+(x+w)+' '+(y+h)+' '+(x+w-r)+' '+(y+h)+' H '+(x+r)+' Q '+x+' '+(y+h)+' '+x+' '+(y+h-r)+' V '+(y+r)+' Q '+x+' '+y+' '+(x+r)+' '+y+' Z';
  layer.style.setProperty('--completion-path','path("'+path+'")');
 }
 function paint(){
  layer.dataset.style=preferences.style;layer.dataset.colourMode=preferences.colourMode;layer.dataset.reduced=String(reduced.matches);
  layer.style.setProperty('--completion-colour',preferences.colour);layer.style.setProperty('--completion-brightness',String(preferences.brightness/100));layer.style.setProperty('--completion-thickness',preferences.thickness+'px');layer.style.setProperty('--completion-halo-width',Math.max(8,preferences.thickness*5.6)+'px');layer.style.setProperty('--completion-sprite-scale',Math.sqrt(preferences.thickness/2.5));layer.style.setProperty('--completion-cycle',String(5/preferences.speed)+'s');layer.style.setProperty('--completion-breath',String(2.8/preferences.speed)+'s');
 }
 function cancelTimers(){clearTimeout(timer);clearTimeout(fadeTimer);timer=null;fadeTimer=null;entrance?.cancel();entrance=null;}
 function finish(reason,{restore=true}={}){
  cancelTimers();const returnToSettings=previewing&&previewReturn&&restore&&!disposed;active=false;previewing=false;previewReturn=false;previewOwner=null;previewHost=null;previewDestination=null;lastReason=reason;layer.hidden=true;layer.classList.remove('is-ending');delete layer.dataset.previewTarget;document.body.append(layer);if(previewDialog.open)previewDialog.close();changed();
  if(returnToSettings)window.decaidSettings?.open('completion-glow');
 }
 function stop(reason='dismissed',{fade=false,restore=true}={}){
  if(!active&&!previewing)return;cancelTimers();lastReason=reason;
  if(!fade||reduced.matches){finish(reason,{restore});return;}
  layer.classList.add('is-ending');fadeTimer=setTimeout(()=>finish(reason,{restore}),450);
 }
 function start({preview=false,owner=null,host=null,destination='screen'}={}){
  if(disposed||document.hidden||(!preview&&!preferences.enabled)||previewBlocked())return false;
  if(preview&&destination==='settings'&&(!host?.isConnected||host.closest('[hidden]')||!host.closest('dialog')?.open))return false;
  if(active||previewing)finish('replaced',{restore:false});cancelTimers();previewing=preview;previewOwner=owner;previewDestination=preview?destination:null;active=true;lastReason=preview?'preview':'completed';
  if(preview&&destination==='settings'){previewHost=host;layer.dataset.previewTarget='settings';host.append(layer);}
  else if(preview){const settings=document.querySelector('.atelier-settings');previewReturn=!!settings?.open;if(settings?.open)settings.close();previewDialog.insertBefore(layer,previewControls);try{previewDialog.showModal();}catch{finish('preview-unavailable',{restore:true});return false;}previewClose.focus({preventScroll:true});}
  else{completed++;announcement.textContent='Espresso finished.';}
  paint();geometry();layer.classList.remove('is-ending');layer.hidden=false;
  if(!reduced.matches&&layer.animate)entrance=layer.animate([{opacity:0},{opacity:1}],{duration:380,easing:'ease-out'});
  const duration=preview?Math.min(10,preferences.duration):preferences.duration;
  if(preview||!preferences.repeat)timer=setTimeout(()=>stop('finished',{fade:true}),Math.max(300,duration*1000-450));
  changed();return true;
 }
 function update(patch){const next=withPatch(preferences,patch);if(JSON.stringify(next)===JSON.stringify(preferences))return getState();localStorage.setItem(key,JSON.stringify(next));preferences=next;paint();geometry();if(!preferences.enabled&&!previewing)stop('disabled');changed();return getState();}
 function observe(){
  if(disposed||document.hidden){tracker.reset();stop('hidden',{restore:false});return;}
  const state=gatewayState(),graph=core.getGraphData({metadataOnly:true}),readings=window.decaidConcepts?.[0]?.getState().readings||{},at=typeof state.snapshotTimestamp==='string'?Date.parse(state.snapshotTimestamp):Number.isFinite(state.snapshotTimestamp)?state.snapshotTimestamp:null;
  const frame={online:state.online,connected:graph.connected,machineId:state.machineId,mode:state.mode,substate:state.substate,shotId:graph.shotId,running:graph.running,recording:graph.recording,time:readings.time,flow:readings.flow,pressure:readings.pressure,at};
  const result=tracker.observe(frame);
  if(!state.online||!graph.connected||!state.machineId){if(!previewing)stop('disconnected');return;}
  if(result==='start'||result==='complete')window.dispatchEvent(new CustomEvent(result==='start'?'decaidshotstarted':'decaidshotcompleted',{detail:{machineId:frame.machineId,shotId:frame.shotId,at:frame.at}}));
  if(state.mode!=='idle'){if(active)stop(state.mode==='sleeping'?'sleeping':'operation',{restore:false});}
  if(result==='complete'&&!previewing)start();
  listeners.forEach(render=>render());
 }
 function visibility(){if(document.hidden){tracker.reset();stop('hidden',{restore:false});}else observe();}
 function dismiss(event){if(!active||previewing||!event.isTrusted)return;stop('dismissed');}
 function close(event){if(event.target===previewDialog&&previewing&&!previewDialog.open)finish('preview-closed');else if(previewing&&previewDestination==='settings'&&event.target===previewHost?.closest('dialog')&&!event.target.open)finish('preview-closed',{restore:false});}
 previewClose.onclick=()=>stop('preview-closed');previewDialog.addEventListener('cancel',event=>{event.preventDefault();stop('preview-closed');});
 const extensions=window.decaidSettingsExtensions||(window.decaidSettingsExtensions={});
 extensions['completion-glow']=(panel,h)=>{
  h.note(panel,'A finishing light around the edge of the screen. It appears after a confirmed espresso finishes. Preview is only visual.');
  const result=h.node('p','settings-result completion-settings-result');result.setAttribute('role','status');panel.append(result);
  const change=patch=>{try{update(patch);result.textContent='Completion glow saved';result.classList.remove('is-error');}catch{result.textContent='Could not save this appearance. Try again.';result.classList.add('is-error');}};
  const card=title=>{const item=h.node('section','settings-card completion-settings-card');item.append(h.node('h4','',title));panel.append(item);return item;};
  const intro=card('When your espresso finishes'),enabledLabel=h.node('label','completion-toggle'),enabled=h.node('input');enabled.type='checkbox';enabled.setAttribute('aria-label','Show completion glow');enabledLabel.append(enabled,h.node('span','','Show completion glow'));intro.append(enabledLabel);
  const current=h.node('p','completion-current-colour'),destinationLabel=h.node('label','settings-field'),destination=h.node('select');destination.setAttribute('aria-label','Completion glow preview location');for(const [id,label]of [['settings','Inside Settings'],['screen','Main screen']]){const option=h.node('option','',label);option.value=id;destination.append(option);}destinationLabel.append(h.node('span','','Preview location'),destination);destination.onchange=()=>{if(previewing)stop('preview-location-changed',{restore:false});change({previewTarget:destination.value});};
  const sample=h.node('div','completion-inline-preview');sample.setAttribute('aria-label','Local completion glow preview');sample.innerHTML='<div class="completion-inline-top"><i></i><i></i><i></i></div><strong>Your espresso is ready</strong><span>Preview only</span><div class="completion-inline-bar"></div>';
  const preview=h.button('Preview border glow',()=>{if(previewing&&previewOwner===panel){stop('preview-closed');return;}if(!start({preview:true,owner:panel,host:preferences.previewTarget==='settings'?sample:null,destination:preferences.previewTarget})){result.textContent='Preview is available when the machine is idle and awake.';result.classList.add('is-error');}},'settings-action');intro.append(current,destinationLabel,sample,preview);enabled.onchange=()=>change({enabled:enabled.checked});
  const motion=card('Movement'),styleGrid=h.node('div','completion-style-grid');motion.append(styleGrid);
  for(const [id,style]of Object.entries(styles)){const button=h.button('',()=>{change({style:id});if(!previewBlocked()&&preferences.previewTarget==='settings')start({preview:true,owner:panel,host:sample,destination:'settings'});},'completion-style-choice');button.dataset.completionStyle=id;button.setAttribute('aria-label',style.label);const mark=h.node('span','completion-style-mark');mark.dataset.style=id;mark.setAttribute('aria-hidden','true');mark.append(h.node('i'));button.append(mark,h.node('strong','',style.label),h.node('small','',style.note));styleGrid.append(button);}
  const colourCard=card('Colour'),colourGrid=h.node('div','completion-colour-grid');colourCard.append(colourGrid);
  for(const [id,colour]of Object.entries(colours)){const button=h.button('',()=>change({colourPreset:id}),'completion-colour-choice');button.dataset.completionColour=id;button.setAttribute('aria-label',colour.label);const dot=h.node('i');dot.style.backgroundColor=colour.value;dot.setAttribute('aria-hidden','true');button.append(dot,h.node('span','',colour.label));colourGrid.append(button);}
  const rainbow=h.button('',()=>change({colourMode:'rainbow'}),'completion-colour-choice');rainbow.dataset.completionColour='rainbow';rainbow.setAttribute('aria-label','Rainbow');const rainbowDot=h.node('i','completion-rainbow-swatch');rainbowDot.setAttribute('aria-hidden','true');rainbow.append(rainbowDot,h.node('span','','Rainbow'));colourGrid.append(rainbow);
  const customLabel=h.node('label','completion-custom-colour'),custom=h.node('input'),hex=h.node('output');custom.type='color';custom.setAttribute('aria-label','Custom completion glow colour');custom.dataset.completionCustom='';customLabel.append(h.node('span','','Custom colour'),custom,hex);colourCard.append(customLabel);custom.oninput=()=>change({colour:custom.value});
  h.note(colourCard,'The original design accent was pale cyan (#8DE4EE). Rainbow works with every movement style.');
  const timing=card('Light & timing'),rangeControls=new Map();
  for(const [field,label,min,max,step,format]of [['brightness','Brightness',10,200,5,value=>Math.round(value)+'%'],['thickness','Thickness',1,12,.5,value=>Number(value.toFixed(1))+' px'],['speed','Speed',.25,5,.05,value=>Number(value.toFixed(2))+'×'],['duration','Duration',2,30,1,value=>Math.round(value)+' seconds']]){const row=h.node('label','completion-range'),heading=h.node('span'),output=h.node('output'),input=h.node('input');input.type='range';input.min=min;input.max=max;input.step=step;input.setAttribute('aria-label','Completion glow '+label.toLowerCase());heading.append(h.node('span','',label),output);row.append(heading,input);timing.append(row);rangeControls.set(field,{input,output,format});input.oninput=()=>change({[field]:Number(input.value)});}
  const repeatLabel=h.node('label','completion-toggle'),repeat=h.node('input');repeat.type='checkbox';repeat.setAttribute('aria-label','Repeat until dismissed');repeatLabel.append(repeat,h.node('span','','Repeat until dismissed'),h.node('small','','Tap anywhere to dismiss. It also ends on the next operation, sleep, or leaving the app.'));timing.append(repeatLabel);repeat.onchange=()=>change({repeat:repeat.checked});
  h.note(timing,'Reduced Motion uses a still border. Previews always end within 10 seconds.');panel.append(h.button('Restore Champagne glow',()=>change({...defaults}),'settings-revert'));
  const render=()=>{enabled.checked=preferences.enabled;repeat.checked=preferences.repeat;preview.disabled=previewBlocked();preview.textContent=previewing&&previewOwner===panel?'Stop preview':'Preview border glow';destination.value=preferences.previewTarget;sample.hidden=preferences.previewTarget!=='settings';current.textContent=preferences.colourMode==='rainbow'?'Rainbow · '+styles[preferences.style].label:(colours[preferences.colourPreset]?.label||'Custom')+' · '+preferences.colour.toUpperCase()+' · '+styles[preferences.style].label;for(const button of styleGrid.children)button.setAttribute('aria-pressed',String(button.dataset.completionStyle===preferences.style));for(const button of colourGrid.children)button.setAttribute('aria-pressed',String(button.dataset.completionColour==='rainbow'?preferences.colourMode==='rainbow':preferences.colourMode==='solid'&&button.dataset.completionColour===preferences.colourPreset));custom.value=preferences.colour;hex.value=preferences.colour.toUpperCase();for(const [field,{input,output,format}]of rangeControls){input.value=preferences[field];output.value=format(preferences[field]);input.setAttribute('aria-valuetext',format(preferences[field]));input.disabled=field==='duration'&&preferences.repeat;}};
  listeners.add(render);render();return()=>{listeners.delete(render);if(previewOwner===panel)stop('settings-closed',{restore:false});};
 };
 const previewObserver=new MutationObserver(()=>{if(previewing&&previewDestination==='settings'&&(!previewHost?.isConnected||previewHost.closest('[hidden]')||!previewHost.closest('dialog')?.open))stop('preview-closed',{restore:false});});previewObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden','open']});
 screen.addEventListener('shotdata',observe);window.addEventListener('decaidgatewaychange',observe);window.addEventListener('decaidpowerchange',observe);document.addEventListener('visibilitychange',visibility);document.addEventListener('pointerdown',dismiss,true);document.addEventListener('close',close,true);window.addEventListener('resize',geometry);reduced.addEventListener('change',paint);
 window.addEventListener('pagehide',()=>{disposed=true;tracker.reset();stop('pagehide',{restore:false});cancelTimers();previewObserver.disconnect();listeners.clear();screen.removeEventListener('shotdata',observe);window.removeEventListener('decaidgatewaychange',observe);window.removeEventListener('decaidpowerchange',observe);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('pointerdown',dismiss,true);document.removeEventListener('close',close,true);window.removeEventListener('resize',geometry);reduced.removeEventListener('change',paint);layer.remove();previewDialog.remove();announcement.remove();},{once:true});
 window.decaidCompletionGlow={getState,setPreferences:update,preview:()=>start({preview:true}),stop:()=>stop('dismissed'),reset:()=>update({...defaults})};paint();observe();
})();
