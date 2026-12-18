(() => {
 const key='decaidplus:yield-appearance:v1';
 const presets={
  blue:{name:'Original blue',note:'The original bright blue gradient.',fill:'#277fff',end:'#52d1ed',track:'#20262b',thumb:'#f4fcff'},
  champagne:{name:'Champagne',note:'Soft gold on warm charcoal.',fill:'#a88b55',end:'#e4cfa2',track:'#242018',thumb:'#f2e5c9'},
  copper:{name:'Copper',note:'Burnished copper and peach.',fill:'#a96540',end:'#e5af81',track:'#2b1c17',thumb:'#f7e5cc'},
  glacier:{name:'Glacier',note:'Cool, pale glass-like blue.',fill:'#427d91',end:'#a5deeb',track:'#15252b',thumb:'#effbff'},
  rose:{name:'Rose',note:'Muted rose with a porcelain thumb.',fill:'#a36a7d',end:'#edb8bf',track:'#2a1d23',thumb:'#fff0ed'},
  pearl:{name:'Pearl',note:'Quiet silver and warm white.',fill:'#9c9da5',end:'#eeece7',track:'#222228',thumb:'#fffaf0'}
 };
 const fields=['fill','end','track','thumb'],motions=['adjust','glint','breathe','sweep','reverse','pulse','scanner','off'];
 const textures=[['smooth','Smooth gradient','The original clean colour fade.'],['pixels','Pixel shimmer','Tiny squares twinkle independently.'],['organic','Organic shimmer','Soft, scattered droplets with a gentle glow.'],['sparkles','Tiny sparkles','Small stars appear across the fill.'],['silk','Silk sweep','Wide satin reflections slide across.'],['ripple','Liquid ripple','Soft waves move through the colour.'],['rays','Light trails','Fine streaks glide along the bar.'],['contour','Contour lines','Layered curves drift like flowing grain.'],['pearlescent','Pearl glow','Rounded pools of light breathe softly.'],['caustics','Champagne bubbles','Fine golden bubbles rise through the fill.'],['comet','Comet stream','A bright head leaves a long falling tail.'],['capillary','Capillary flow','Light fans through branching channels.'],['orbit','Orbital glass','Tilted rings drift through the liquid.'],['prism','Prism facets','Slender facets catch and release the light.'],['embers','Floating embers','Fine luminous motes rise through the bar.'],['braid','Braided current','Two ribbons weave in opposite phases.'],['moire','Interference','Fine waves meet in a moving moiré.'],['tide','Tidal light','Broad liquid shelves roll across the fill.']];
 const palette=id=>Object.fromEntries(fields.map(field=>[field,presets[id][field]]));
 const defaults={glassRim:false,glassStyle:'clear',sceneOutside:'clear',scene:'classic',pixelScene:'morning',sceneHeight:112,preset:'blue',...palette('blue'),gradient:true,animation:'adjust',texture:'smooth',pixelSize:'medium',thumbGrowth:20,dragMotion:'smooth',dragStep:1,dynamic:'wake',intensity:'gentle',motionSpeed:100,dynamicIdle:false,dynamicTouch:true};
 const validColour=value=>typeof value==='string'&&/^#[a-f\d]{6}$/i.test(value);
 const numberInRange=(value,fallback,min,max)=>typeof value==='number'&&Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
 function quantize(value,min,max,preferences=defaults){
  const bounded=Math.max(min,Math.min(max,value));
  if(preferences.dragMotion!=='stepped'||bounded===min||bounded===max)return bounded;
  return Math.max(min,Math.min(max,min+Math.round((bounded-min)/preferences.dragStep)*preferences.dragStep));
 }
 function normalize(value={}){
  value=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const preset=Object.hasOwn(presets,value.preset)||value.preset==='custom'?value.preset:'blue',fallback=palette(preset==='custom'?'blue':preset);
  const next={glassRim:typeof value.glassRim==='boolean'?value.glassRim:value.glassStyle==='bubble',glassStyle:['clear','bubble','pane'].includes(value.glassStyle)?value.glassStyle:'clear',sceneOutside:value.sceneOutside==='blur'?'blur':'clear',pixelScene:['morning','workshop','evening','time'].includes(value.scene)?value.scene:['morning','workshop','evening','time'].includes(value.pixelScene)?value.pixelScene:'morning',scene:['classic','morning','workshop','evening','time'].includes(value.scene)?value.scene:'classic',sceneHeight:[96,112,128].includes(value.sceneHeight)?value.sceneHeight:112,preset,...Object.fromEntries(fields.map(field=>[field,validColour(value[field])?value[field].toLowerCase():fallback[field]])),gradient:typeof value.gradient==='boolean'?value.gradient:true,animation:motions.includes(value.animation)?value.animation:'adjust',texture:textures.some(([id])=>id===value.texture)?value.texture:'smooth',pixelSize:['small','medium','large'].includes(value.pixelSize)?value.pixelSize:'medium',thumbGrowth:numberInRange(value.thumbGrowth,20,0,60),dragMotion:value.dragMotion==='stepped'?'stepped':'smooth',dragStep:[1,2,5].includes(value.dragStep)?value.dragStep:1,dynamic:['off','wake','elastic','tide','comet','rings','sparkle'].includes(value.dynamic)?value.dynamic:'wake',intensity:['gentle','balanced','expressive'].includes(value.intensity)?value.intensity:'gentle',motionSpeed:numberInRange(value.motionSpeed,100,25,300),dynamicIdle:typeof value.dynamicIdle==='boolean'?value.dynamicIdle:false,dynamicTouch:typeof value.dynamicTouch==='boolean'?value.dynamicTouch:true};
  if(preset!=='custom'&&(!next.gradient||fields.some(field=>next[field]!==presets[preset][field])))next.preset='custom';
  return next;
 }
 function withPatch(current,patch={}){
  patch=patch&&typeof patch==='object'?patch:{};
  const next={...current,...patch};
  if(Object.hasOwn(presets,patch.preset)){Object.assign(next,palette(patch.preset),{gradient:true});}
  else if(fields.some(field=>Object.hasOwn(patch,field))||Object.hasOwn(patch,'gradient'))next.preset='custom';
  return normalize(next);
 }
 function contrastInk(colour){
  if(!validColour(colour))return '#171410';
  const values=[1,3,5].map(index=>parseInt(colour.slice(index,index+2),16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4),luminance=values[0]*.2126+values[1]*.7152+values[2]*.0722;
  return(luminance+.05)/(.007+.05)>=(.936+.05)/(luminance+.05)?'#171410':'#fff7e9';
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={key,presets,textures,defaults,normalize,withPatch,contrastInk,quantize};
 if(typeof window==='undefined'||typeof document==='undefined')return;
 const root=document.documentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)'),listeners=new Set();let disposed=false,preferences={...defaults};
 try{preferences=normalize(JSON.parse(localStorage.getItem(key)));}catch{}
 const motionAllowed=()=>!disposed&&!document.hidden&&!reduced.matches&&window.decaidHardware?.getState().machine!=='sleeping'&&!window.decaidPower?.isSleeping?.()&&!document.documentElement.classList.contains('machine-sleeping');
 const pixelFields=new Map(),svgNS='http://www.w3.org/2000/svg';
 const svgNode=(tag,attributes={})=>{const element=document.createElementNS(svgNS,tag);for(const [name,value]of Object.entries(attributes))element.setAttribute(name,String(value));return element;};
 function syncMotion(){const allowed=motionAllowed();root.dataset.yieldMotion=allowed?preferences.animation:'off';root.dataset.yieldPixelsMoving=String(allowed&&preferences.animation!=='off');for(const [svg,item]of pixelFields){const parent=svg.parentElement,dialog=svg.closest('dialog'),choice=svg.closest('.yield-design-choice,.yield-motion-choice'),screen=svg.closest('.screen'),visible=svg.isConnected&&item.inViewport!==false&&!svg.closest('[hidden]');const moving=allowed&&preferences.animation!=='off'&&visible&&(dialog?dialog.open&&(!choice||choice.getAttribute('aria-pressed')==='true')&&[...document.querySelectorAll('dialog[open]')].at(-1)===dialog:screen?.dataset.activeView!=='graph'&&!document.querySelector('dialog[open]'));if(!moving&&item.replay){item.replay.cancel();item.replay=null;delete parent.dataset.yieldReplay;}{const value=String(String(moving));if(svg.dataset.yieldMoving!==value)svg.dataset.yieldMoving=value;}{const value=String(item.light||preferences.animation);if(parent.dataset.yieldLight!==value)parent.dataset.yieldLight=value;}{const value=String(String(moving));if(parent.dataset.yieldLightMoving!==value)parent.dataset.yieldLightMoving=value;}}}
 function drawPixels(svg){
  const item=pixelFields.get(svg);if(!item)return;const texture=item.texture||preferences.texture;svg.parentElement.dataset.yieldDesign=texture;
  const rect=svg.parentElement.getBoundingClientRect(),width=Math.min(1200,Math.round(rect.width)),height=Math.round(rect.height);if(!width||!height)return;
  const size={small:1.8,medium:3,large:4.5}[preferences.pixelSize],signature=[width,height,size,texture].join(':');if(item.signature===signature)return;item.signature=signature;svg.dataset.yieldTexture=texture;svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.replaceChildren();if(texture==='smooth')return;
  const groups=Array.from({length:4},(_,i)=>svgNode('g',{class:'yield-design-group group-'+i+(texture==='pixels'?' yield-pixel-group pixel-group-'+i:'')}));svg.append(...groups);
  if(['pixels','organic','sparkles'].includes(texture)){
   const step=size*(texture==='sparkles'?4.8:texture==='organic'?3.3:2.3),paths=['','','',''];
   for(let y=texture==='organic'?-step/2:step/2,row=0;y<(texture==='organic'?height+step:height-size);y+=step,row++)for(let x=texture==='organic'?-step/2:step/2,col=0;x<(texture==='organic'?width+step:width-size);x+=step,col++){
    const hash=((Math.imul(col+17,73856093)^Math.imul(row+31,19349663))>>>0),density=texture==='organic'?.76:.22+.7*Math.pow(Math.max(0,x/width),.8);if((hash%997)/997>=density)continue;
    const px=texture==='pixels'?x:x+((hash%29)/29-.5)*step*.65,py=texture==='pixels'?y:y+((hash%41)/41-.5)*step*.65;
    if(texture==='pixels')paths[hash%4]+='M'+px.toFixed(1)+' '+py.toFixed(1)+'h'+size+'v'+size+'h-'+size+'z';
    else if(texture==='organic'){const r=size*(.55+(hash%17)/17*.65);paths[hash%4]+='M'+(px-r).toFixed(1)+' '+py.toFixed(1)+'a'+r.toFixed(1)+' '+(r*.8).toFixed(1)+' 0 1 0 '+(r*2).toFixed(1)+' 0a'+r.toFixed(1)+' '+(r*.8).toFixed(1)+' 0 1 0 '+(-r*2).toFixed(1)+' 0';}
    else{const r=size*.9;paths[hash%4]+='M'+px.toFixed(1)+' '+(py-r).toFixed(1)+'q'+(r*.2).toFixed(1)+' '+(r*.8).toFixed(1)+' '+r.toFixed(1)+' '+r.toFixed(1)+'q'+(-r*.8).toFixed(1)+' '+(r*.2).toFixed(1)+' '+(-r).toFixed(1)+' '+r.toFixed(1)+'q'+(-r*.2).toFixed(1)+' '+(-r*.8).toFixed(1)+' '+(-r).toFixed(1)+' '+(-r).toFixed(1)+'q'+(r*.8).toFixed(1)+' '+(-r*.2).toFixed(1)+' '+r.toFixed(1)+' '+(-r).toFixed(1)+'z';}
   }paths.forEach((d,i)=>groups[i].append(svgNode('path',{d})));
  }else if(texture==='silk')for(let i=0;i<4;i++)groups[i].append(svgNode('path',{d:'M'+(width*(i-.5)/3)+' 0h'+(width*.18)+'l'+(-height*.8)+' '+height+'h'+(-width*.18)+'Z',class:'yield-silk-band'}));
  else if(texture==='ripple')for(let i=0;i<7;i++){const y=height*(i-.5)/5;groups[i%4].append(svgNode('path',{d:'M-20 '+y+'Q'+(width*.2)+' '+(y-12)+' '+(width*.48)+' '+y+'T'+(width+20)+' '+y,class:'yield-ripple-line'}));}
  else if(texture==='rays')for(let i=0;i<10;i++){const x=(i*.381966%1)*width,y=(i+.5)/10*height;groups[i%4].append(svgNode('path',{d:'M'+x+' '+y+'h'+(width*(.1+(i%3)*.06)),class:'yield-light-ray'}));}
  else if(texture==='contour')for(let i=0;i<9;i++){const x=width*(i-1)/7;groups[i%4].append(svgNode('path',{d:'M'+x+' -10C'+(x+height*.8)+' '+height*.25+' '+(x-height*.3)+' '+height*.7+' '+(x+height*.35)+' '+(height+10),class:'yield-contour-line'}));}
  else if(texture==='pearlescent')for(let i=0;i<4;i++)groups[i].append(svgNode('ellipse',{cx:width*(i+.25)/3,cy:i%2?height*.82:height*.18,rx:width*.25,ry:height*.62,class:'yield-pearl-light'}));
  else if(texture==='caustics')for(let i=0;i<34;i++){
   const x=((i*.61803398875)%1)*width,y=((i*.381966)%1)*height,r=size*(.35+(i%5)*.17),pace=.7+(i%7)*.14;
   const bubble=svgNode('g',{class:'yield-champagne-bubble',style:'--bubble-start:'+(height+2*r-y)+'px;--bubble-end:'+(-y-2*r)+'px;--bubble-pace:'+pace+';--bubble-delay:'+(-i*.43)+'s'});
   bubble.append(svgNode('circle',{cx:x,cy:y,r,class:'yield-champagne-outline'}));
   if(i%3===0)bubble.append(svgNode('circle',{cx:x-r*.28,cy:y-r*.35,r:Math.max(.4,r*.18),class:'yield-champagne-glint'}));
   groups[i%4].append(bubble);
  }
  else if(texture==='comet')for(let i=0;i<4;i++){const x=width*(i+.2)/4,y=height*(.2+i*.19);groups[i].append(svgNode('path',{d:'M'+(x-width*.28)+' '+(y+height*.12)+'Q'+(x-width*.12)+' '+(y-height*.05)+' '+x+' '+y+'Q'+(x-width*.14)+' '+(y+height*.14)+' '+(x-width*.28)+' '+(y+height*.12),class:'yield-comet-tail'}),svgNode('ellipse',{cx:x,cy:y,rx:3,ry:2,class:'yield-comet-head'}));}
  else if(texture==='capillary')for(let i=0;i<8;i++){const y=height*(i+.5)/8;groups[i%4].append(svgNode('path',{d:'M-10 '+height/2+'C'+width*.25+' '+height/2+' '+width*.45+' '+y+' '+(width+10)+' '+y,class:'yield-capillary'}));}
  else if(texture==='orbit')for(let i=0;i<7;i++){const x=width*(i+.15)/6;groups[i%4].append(svgNode('ellipse',{cx:x,cy:height/2,rx:width*.13,ry:height*.8,transform:'rotate(-28 '+x+' '+height/2+')',class:'yield-orbit'}));}
  else if(texture==='prism')for(let i=0;i<12;i++){const x=width*(i-1)/10;groups[i%4].append(svgNode('path',{d:'M'+x+' 0L'+(x+width*.15)+' '+height+'L'+(x+width*.22)+' '+height+'L'+(x+width*.06)+' 0Z',class:'yield-prism'}));}
  else if(texture==='embers')for(let i=0;i<45;i++){const x=((i*.61803398875)%1)*width,y=((i*.381966)%1)*(height+16)-8,r=size*(.2+(i%5)*.12);groups[i%4].append(svgNode('ellipse',{cx:x,cy:y,rx:r,ry:r,class:'yield-ember'}));}
  else if(texture==='braid')for(let i=0;i<4;i++){let d='';for(let x=-20;x<=width+20;x+=5){const y=height/2+Math.sin(x/width*Math.PI*4+i*Math.PI/2)*height*.36;d+=(x===-20?'M':'L')+x+' '+y.toFixed(2);}groups[i].append(svgNode('path',{d,class:'yield-braid'}));}
  else if(texture==='moire')for(let i=0;i<18;i++){let d='';for(let x=-12;x<=width+12;x+=6){const y=(i-2)*height/13+Math.sin(x/width*Math.PI*2+i*.12)*height*.18;d+=(x===-12?'M':'L')+x+' '+y.toFixed(2);}groups[i%4].append(svgNode('path',{d,class:'yield-moire'}));}
  else if(texture==='tide')for(let i=0;i<4;i++){const y=height*(i-.4)/3;groups[i].append(svgNode('path',{d:'M-20 '+y+'C'+width*.2+' '+(y-height*.45)+' '+width*.55+' '+(y+height*.65)+' '+(width+20)+' '+y+'V'+(height+20)+'H-20Z',class:'yield-tide'}));}

 }
 const pixelViewport=new IntersectionObserver(entries=>{for(const entry of entries){const svg=entry.target.querySelector(':scope>.yield-pixels'),item=pixelFields.get(svg);if(item)item.inViewport=entry.isIntersecting;}syncMotion();});
 const pixelObserver=new ResizeObserver(entries=>{for(const entry of entries){const svg=entry.target.querySelector(':scope>.yield-pixels');if(svg)drawPixels(svg);}syncMotion();});
 function attachPixels(fill,texture=null,light=null){const svg=svgNode('svg',{class:'yield-pixels yield-design-layer',preserveAspectRatio:'none','aria-hidden':'true'});fill.append(svg);pixelFields.set(svg,{signature:'',texture,light});pixelObserver.observe(fill);pixelViewport.observe(fill);drawPixels(svg);return svg;}
 function removePixels(svg){svg.parentElement?.getAnimations({subtree:true}).forEach(animation=>animation.cancel());pixelObserver.unobserve(svg.parentElement);pixelViewport.unobserve(svg.parentElement);pixelFields.delete(svg);}
 const mainFill=document.querySelector('.screen.atelier .slider-fill');if(mainFill)attachPixels(mainFill);
 function getState(){return{...preferences,motionAllowed:motionAllowed()};}
 function paintBubbleInk(){
  const accent=getComputedStyle(root).getPropertyValue('--atelier-accent').trim()||'#dfc695';
  root.style.setProperty('--yield-bubble-ink',contrastInk(accent));
 }
 function apply(){
  root.dataset.yieldPreset=preferences.preset;
  root.dataset.yieldDrag=preferences.dragMotion;
  root.style.setProperty('--yield-thumb-scale',String(1+preferences.thumbGrowth/100));
  root.dataset.yieldTexture=preferences.texture;
  root.style.setProperty('--yield-fill-start',preferences.fill);root.style.setProperty('--yield-fill-end',preferences.end);
  root.style.setProperty('--yield-fill-image',preferences.gradient?'linear-gradient(95deg,'+preferences.fill+','+preferences.end+')':'linear-gradient('+preferences.fill+','+preferences.fill+')');
  root.style.setProperty('--yield-track',preferences.track);root.style.setProperty('--yield-thumb',preferences.thumb);
  root.style.setProperty('--yield-accent',preferences.gradient?preferences.end:preferences.fill);paintBubbleInk();
  pixelFields.forEach((_,svg)=>{if(svg.isConnected)drawPixels(svg);});listeners.forEach(render=>render());syncMotion();window.dispatchEvent(new CustomEvent('decaidyieldappearancechange',{detail:getState()}));
 }
 function update(patch){
  const next=withPatch(preferences,patch);if(JSON.stringify(next)===JSON.stringify(preferences))return getState();
  localStorage.setItem(key,JSON.stringify(next));preferences=next;apply();return getState();
 }
 const extensions=window.decaidSettingsExtensions||(window.decaidSettingsExtensions={});
 extensions['yield-bar']=(panel,h)=>{
  h.note(panel,'Original blue is the default. Choose a finish or make your own; colours update the bar immediately.');
  const result=h.node('p','settings-result yield-appearance-result');result.setAttribute('role','status');panel.append(result);
  const change=patch=>{try{update(patch);result.textContent='Yield bar appearance saved';result.classList.remove('is-error');}catch{result.textContent='Could not save these colours. Try again.';result.classList.add('is-error');}};
  const card=title=>{const box=h.node('section','settings-card yield-appearance-card');box.append(h.node('h4','',title));panel.append(box);return box;};
  const sample=()=>{const track=h.node('span','yield-finish-track'),fill=h.node('span','yield-finish-fill'),thumb=h.node('span','yield-finish-thumb');track.setAttribute('aria-hidden','true');track.append(fill,thumb);return track;};
  const preview=card('Your yield bar'),live=h.node('div','yield-live-preview'),caption=h.node('div','yield-live-caption');caption.append(h.node('span','','Target yield'),h.node('strong','','36 g'));live.append(caption,sample());preview.append(live);const previewPixels=attachPixels(live.querySelector('.yield-finish-fill'));
  const touch=card('Touch & movement'),growthLabel=h.node('label','settings-field yield-growth-field'),growth=h.node('input'),growthValue=h.node('output');growth.type='range';growth.min='0';growth.max='60';growth.step='5';growth.setAttribute('aria-label','Thumb growth');growthLabel.append(h.node('span','','Thumb growth while held'),growth,growthValue);touch.append(growthLabel);growth.oninput=()=>change({thumbGrowth:Number(growth.value)});
  const dragGrid=h.node('div','yield-drag-options');dragGrid.setAttribute('role','group');dragGrid.setAttribute('aria-label','Yield dragging motion');touch.append(dragGrid);
  for(const [id,title,note]of [['smooth','Smooth','Continuous tracking under your finger.'],['stepped','Stepped','Distinct weight increments for a tactile feel.']]){const button=h.button('',()=>change({dragMotion:id}),'yield-drag-choice');button.dataset.yieldDragChoice=id;button.append(h.node('strong','',title),h.node('small','',note));dragGrid.append(button);}
  const steps=h.node('div','yield-step-options');steps.setAttribute('role','group');steps.setAttribute('aria-label','Yield step size');touch.append(steps);for(const grams of [1,2,5]){const button=h.button(grams+' g',()=>change({dragStep:grams}),'settings-revert');button.dataset.yieldStep=grams;steps.append(button);}
  h.note(touch,'20% growth is the default; 0% keeps the thumb still. Steps affect dragging only. The keypad accepts any target, and − / + still change it by 1 g.');
  preview.append(h.button('Preview thumb touch',()=>{const thumb=live.querySelector('.yield-finish-thumb');if(reduced.matches)return;thumb.animate([{transform:'translate(-50%,-50%) scale(1)'},{transform:'translate(-50%,-50%) scale('+ (1+preferences.thumbGrowth/100) +')',offset:.3},{transform:'translate(-50%,-50%) scale('+ (1+preferences.thumbGrowth/100) +')',offset:.7},{transform:'translate(-50%,-50%) scale(1)'}],{duration:850,easing:'ease-in-out'});},'settings-revert'));
  const finish=card('Finish'),grid=h.node('div','yield-finish-options');grid.setAttribute('role','group');grid.setAttribute('aria-label','Yield bar finishes');finish.append(grid);
  for(const [id,preset]of Object.entries(presets)){
   const button=h.button('',()=>change({preset:id}),'yield-finish-choice');button.dataset.yieldPreset=id;button.setAttribute('aria-label',preset.name);
   button.style.setProperty('--yield-fill-image','linear-gradient(95deg,'+preset.fill+','+preset.end+')');button.style.setProperty('--yield-track',preset.track);button.style.setProperty('--yield-thumb',preset.thumb);
   button.append(sample(),h.node('strong','',preset.name),h.node('span','yield-finish-note',preset.note));grid.append(button);
  }
  const custom=card('Custom colours'),colourGrid=h.node('div','yield-colour-grid'),inputs=new Map();custom.append(colourGrid);
  for(const [field,label]of [['fill','Fill colour'],['end','Gradient end'],['track','Track colour'],['thumb','Thumb colour']]){
   const row=h.node('label','yield-colour-field'),input=h.node('input'),output=h.node('output');input.type='color';input.dataset.yieldColour=field;input.setAttribute('aria-label','Yield '+label.toLowerCase());row.append(h.node('span','',label),input,output);colourGrid.append(row);inputs.set(field,{input,output,row});input.addEventListener('input',()=>change({[field]:input.value}));
  }
  const gradientLabel=h.node('label','yield-gradient-option'),gradient=h.node('input');gradient.type='checkbox';gradient.setAttribute('aria-label','Gradient fill');gradientLabel.append(gradient,h.node('span','','Gradient fill'),h.node('small','','Turn off for a single fill colour.'));custom.append(gradientLabel);gradient.onchange=()=>change({gradient:gradient.checked});
  const textureCard=card('Fill design'),textureGrid=h.node('div','yield-design-options'),sizeLabel=h.node('label','settings-field'),pixelSize=h.node('select'),designLayers=[];textureGrid.setAttribute('role','group');textureGrid.setAttribute('aria-label','Yield fill designs');textureCard.append(textureGrid);pixelSize.setAttribute('aria-label','Yield particle size');
  for(const [id,label,note]of textures){const button=h.button('',()=>change({texture:id}),'yield-design-choice');button.dataset.yieldStyle=id;button.setAttribute('aria-label',label);const track=sample();button.append(track,h.node('strong','',label),h.node('span','yield-finish-note',note));textureGrid.append(button);designLayers.push(attachPixels(track.querySelector('.yield-finish-fill'),id));}
  for(const [id,label]of [['small','Small'],['medium','Medium'],['large','Large']]){const option=h.node('option','',label);option.value=id;pixelSize.append(option);}sizeLabel.append(h.node('span','','Particle size'),pixelSize);textureCard.append(sizeLabel);pixelSize.onchange=()=>change({pixelSize:pixelSize.value});
  const motion=card('Light on the bar'),motionGrid=h.node('div','yield-motion-options');motionGrid.setAttribute('role','group');motionGrid.setAttribute('aria-label','Yield bar animation');motion.append(motionGrid);
  const lightOptions=[['adjust','On adjustment','Reflects while you change the target.'],['glint','Occasional glint','One quiet pass, then a long pause.'],['breathe','Luminous breath','An even light swells and settles.'],['sweep','Satin sweep','A broad reflection travels left to right.'],['reverse','Return current','Light crosses, then flows back.'],['pulse','Ripple pulse','A light pulse opens from the centre.'],['scanner','Light scanner','A narrow beam tracks across the fill.'],['off','Still','No shimmer or texture movement.']];
  for(const [id,label,note]of lightOptions){const button=h.button('',()=>change({animation:id}),'yield-motion-choice');button.dataset.yieldAnimation=id;const track=sample();button.append(track,h.node('strong','',label),h.node('span','yield-finish-note',note));motionGrid.append(button);designLayers.push(attachPixels(track.querySelector('.yield-finish-fill'),'smooth',id));}
  h.note(motion,'The selected sample animates while visible. Light and fill design work together. Reduced Motion keeps both still.');
  preview.append(h.button('Replay light',()=>{if(!motionAllowed()||preferences.animation==='off')return;live.scrollIntoView({block:'center',behavior:'instant'});requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!live.isConnected||!motionAllowed()||panel.closest('[hidden]')||!panel.closest('dialog')?.open)return;syncMotion();const fill=live.querySelector('.yield-finish-fill');fill.getAnimations({subtree:true}).forEach(animation=>{animation.currentTime=0;});if(preferences.animation==='adjust'){const field=pixelFields.get(previewPixels);field.replay?.cancel();fill.dataset.yieldReplay='true';field.replay=fill.animate([{transform:'translateX(-120%)',opacity:0},{opacity:.3,offset:.25},{opacity:.3,offset:.75},{transform:'translateX(120%)',opacity:0}],{pseudoElement:'::after',duration:1100,easing:'ease-in-out'});const animation=field.replay;animation.finished.catch(()=>{}).finally(()=>{if(field.replay===animation){field.replay=null;delete fill.dataset.yieldReplay;}});}}));},'settings-revert'));
  const reset=h.button('Restore original blue',()=>change({...defaults}),'settings-revert');panel.append(reset);
  const render=()=>{growth.value=preferences.thumbGrowth;growthValue.value=preferences.thumbGrowth+'%';growth.setAttribute('aria-valuetext',preferences.thumbGrowth+'% growth');for(const button of dragGrid.children)button.setAttribute('aria-pressed',String(button.dataset.yieldDragChoice===preferences.dragMotion));steps.hidden=preferences.dragMotion!=='stepped';for(const button of steps.children)button.setAttribute('aria-pressed',String(Number(button.dataset.yieldStep)===preferences.dragStep));for(const button of grid.children)button.setAttribute('aria-pressed',String(button.dataset.yieldPreset===preferences.preset));for(const [field,{input,output,row}]of inputs){input.value=preferences[field];output.value=preferences[field].toUpperCase();input.disabled=field==='end'&&!preferences.gradient;row.classList.toggle('is-unavailable',input.disabled);}gradient.checked=preferences.gradient;for(const button of motionGrid.children)button.setAttribute('aria-pressed',String(button.dataset.yieldAnimation===preferences.animation));for(const button of textureGrid.children)button.setAttribute('aria-pressed',String(button.dataset.yieldStyle===preferences.texture));pixelSize.value=preferences.pixelSize;sizeLabel.hidden=!['pixels','organic','sparkles','embers'].includes(preferences.texture);live.dataset.finish=preferences.preset;};
  listeners.add(render);render();syncMotion();return()=>{listeners.delete(render);[previewPixels,...designLayers].forEach(removePixels);};
 };
 const visibilityObserver=new MutationObserver(entries=>{if(entries.some(entry=>entry.attributeName==='data-atelier-theme'))paintBubbleInk();syncMotion();});visibilityObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden','data-active-view']});visibilityObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-atelier-theme']});
 document.addEventListener('scroll',syncMotion,true);document.addEventListener('visibilitychange',syncMotion);window.addEventListener('decaidpowerchange',syncMotion);reduced.addEventListener('change',syncMotion);
  window.addEventListener('pagehide',()=>{disposed=true;syncMotion();listeners.clear();visibilityObserver.disconnect();pixelObserver.disconnect();pixelViewport.disconnect();pixelFields.clear();document.removeEventListener('scroll',syncMotion,true);document.removeEventListener('visibilitychange',syncMotion);window.removeEventListener('decaidpowerchange',syncMotion);reduced.removeEventListener('change',syncMotion);},{once:true});
 window.decaidYieldAppearance={getState,quantize:(value,min,max)=>quantize(value,min,max,preferences),setPreferences:update,setPreset:preset=>update({preset}),reset:()=>update({...defaults})};apply();
})();
