(() => {
  const root = document.getElementById('board');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let idleTimer;
  const effectStyles=['dust','trail','twinkle','fireflies','embers','constellation','comet','ripple','edge-shimmer','fine-glint','warm-pulse','light-sweep','pixel-shimmer'];
  const finishStyles={champagne:'fine-glint',copper:'warm-pulse',glacier:'light-sweep'};
  let effectStyle=finishStyles[window.decaidAppearance?.recipeTheme]||'dust';
  try{const saved=localStorage.getItem('decaidplus:recipe-animation:v1');if(effectStyles.includes(saved))effectStyle=saved;}catch{}
  let particleSize='medium';
  try{const saved=localStorage.getItem('decaidplus:particle-size:v1');if(['small','medium','large'].includes(saved))particleSize=saved;}catch{}
  const layers=new Map();
  const sizeScale=()=>({small:1,medium:2,large:3.25})[particleSize];
  let lastActivity = performance.now();
  let organicGlow,organicAnimation;
  let glowColour=null;
  root.classList.add('motion-page');
  root.dataset.glow = 'cool';
  try{const saved=localStorage.getItem('decaidplus:glow-mode:v1');if(['cool','warm','studio','orbit','current','rising','amoeba','spotlight','morning'].includes(saved))root.dataset.glow=saved;}catch{}
  const settings = {brightness:200, movement:200, speed:1};
  try {
    const saved=JSON.parse(localStorage.getItem('decaidplus:glow-preview:v1'));
    if(saved) for(const [key,min,max] of [['brightness',0,1000],['movement',0,800],['speed',.1,5]]) if(Number.isFinite(saved[key]))settings[key]=Math.min(max,Math.max(min,saved[key]));
  } catch {}
  function updateSettings(){
    root.style.setProperty('--glow-brightness',settings.brightness/100);
    root.style.setProperty('--glow-motion',settings.movement/100);
    root.style.setProperty('--glow-speed',settings.speed);
    syncLighting();updateOrganic();
    document.querySelectorAll('[data-glow-setting]').forEach(input=>{const key=input.dataset.glowSetting,value=key==='speed'?settings[key]:settings[key]/2;input.value=value;const label=key==='speed'?Number(value).toFixed(2).replace(/\.?0+$/,'')+'×':Number(value.toFixed(1))+'%';input.closest('label').querySelector('output').textContent=label;input.setAttribute('aria-valuetext',label);});
  }
  document.querySelectorAll('[data-glow-setting]').forEach(input=>input.addEventListener('input',()=>{settings[input.dataset.glowSetting]=Number(input.value)*(input.dataset.glowSetting==='speed'?1:2);updateSettings();try{localStorage.setItem('decaidplus:glow-preview:v1',JSON.stringify(settings));}catch{}}));
  updateSettings();
  const originalTints={cool:'#5ea9c7',warm:'#d5a267',studio:'#b0c9d3',orbit:'#659fb7',current:'#78b9c9',rising:'#c99c63',amoeba:'#a7b8d3',spotlight:'#d5e8ef',morning:'#f5cb89'};
  try{const saved=localStorage.getItem('decaidplus:glow-colour:v1');if(/^#[0-9a-f]{6}$/i.test(saved||''))glowColour=saved.toLowerCase();}catch{}
  const glowPicker=document.querySelector('[data-glow-colour]');
  function syncLighting(){window.decaidGlow={variant:root.dataset.glow,...settings,colour:glowColour};}
  function setGlowColour(colour){
    glowColour=/^#[0-9a-f]{6}$/i.test(colour||'')?colour.toLowerCase():null;
    if(glowColour)root.style.setProperty('--glow-colour',glowColour);else root.style.removeProperty('--glow-colour');
    glowPicker.value=glowColour||originalTints[root.dataset.glow];
    syncLighting();
    document.querySelectorAll('[data-glow-preset]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.glowPreset===glowColour)));
    document.querySelector('[data-glow-original]').setAttribute('aria-pressed',String(!glowColour));
    try{if(glowColour)localStorage.setItem('decaidplus:glow-colour:v1',glowColour);else localStorage.removeItem('decaidplus:glow-colour:v1');}catch{}
  }
  glowPicker.addEventListener('input',()=>setGlowColour(glowPicker.value));
  document.querySelectorAll('[data-glow-preset]').forEach(button=>button.addEventListener('click',()=>setGlowColour(button.dataset.glowPreset)));
  document.querySelector('[data-glow-original]').addEventListener('click',()=>setGlowColour(null));
  setGlowColour(glowColour);
  const organicEnvelope=document.createElement('div');organicEnvelope.className='organic-glow-envelope';organicEnvelope.setAttribute('aria-hidden','true');organicGlow=document.createElement('div');organicGlow.className='organic-glow';organicEnvelope.append(organicGlow);root.querySelector('.machine-stage').prepend(organicEnvelope);
  function updateOrganic(){
    if(!organicGlow)return;
    const current={borderRadius:getComputedStyle(organicGlow).borderRadius,transform:getComputedStyle(organicGlow).transform};
    organicAnimation?.cancel();organicAnimation=null;
    if(root.dataset.glow!=='amoeba'||preference.matches||document.hidden||window.decaidHardware?.getState().machine==='sleeping')return;
    const radius=()=>Array.from({length:4},()=>Math.round(30+Math.random()*40)+'%').join(' ')+' / '+Array.from({length:4},()=>Math.round(30+Math.random()*40)+'%').join(' ');
    const width=organicEnvelope.clientWidth,height=organicEnvelope.clientHeight;
    const driftX=Math.min(width*.1,4*settings.movement/100),driftY=Math.min(height*.08,3*settings.movement/100);
    const frame=()=>({borderRadius:radius(),transform:'translate('+((Math.random()-.5)*2*driftX).toFixed(1)+'px,'+((Math.random()-.5)*2*driftY).toFixed(1)+'px) rotate('+((Math.random()-.5)*14).toFixed(1)+'deg) scale('+(0.96+Math.random()*.1).toFixed(2)+')'});
    const start=current;
    organicAnimation=organicGlow.animate([start,frame(),frame(),frame()],{duration:18000/settings.speed,easing:'ease-in-out',fill:'forwards'});
    organicAnimation.onfinish=updateOrganic;
  }
  updateOrganic();
  document.querySelectorAll('[data-glow-choice]').forEach(choice=>choice.setAttribute('aria-pressed',String(choice.dataset.glowChoice===root.dataset.glow)));

  let particleAmount=3;
  try{const saved=Number(localStorage.getItem('decaidplus:particle-amount:v1'));if([1,3,6].includes(saved))particleAmount=saved;}catch{}
  function setParticleAmount(amount,replay=false){
    particleAmount=amount;
    document.querySelectorAll('[data-particle-amount]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.particleAmount)===amount)));
    try{localStorage.setItem('decaidplus:particle-amount:v1',String(amount));}catch{}
    if(replay)preview();
  }
  document.querySelectorAll('[data-particle-amount]').forEach(button=>button.addEventListener('click',()=>setParticleAmount(Number(button.dataset.particleAmount),true)));
  setParticleAmount(particleAmount);
  function setParticleSize(size,replay=false){
    if(!['small','medium','large'].includes(size))return;
    particleSize=size;
    document.querySelectorAll('[data-particle-size]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.particleSize===size)));
    if(replay){try{localStorage.setItem('decaidplus:particle-size:v1',size);}catch{}preview();}
  }
  document.querySelectorAll('[data-particle-size]').forEach(button=>button.addEventListener('click',()=>setParticleSize(button.dataset.particleSize,true)));
  setParticleSize(particleSize);
  let particleColour='#f0d39a';
  try{const saved=localStorage.getItem('decaidplus:particle-colour:v1');if(/^#[0-9a-f]{6}$/i.test(saved||''))particleColour=saved;}catch{}
  const colourPicker=document.querySelector('[data-particle-colour]');
  function setParticleColour(colour,replay=false){
    if(!/^#[0-9a-f]{6}$/i.test(colour))return;
    particleColour=colour.toLowerCase();colourPicker.value=particleColour;
    document.querySelectorAll('[data-particle-preset]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.particlePreset===particleColour)));
    document.querySelectorAll('.recipe-particle').forEach(sprite=>sprite.style.setProperty('--particle-color',particleColour));
    try{localStorage.setItem('decaidplus:particle-colour:v1',particleColour);}catch{}
    if(replay)preview();
  }
  document.querySelectorAll('[data-particle-preset]').forEach(button=>button.addEventListener('click',()=>setParticleColour(button.dataset.particlePreset,true)));
  colourPicker.addEventListener('input',()=>setParticleColour(colourPicker.value));
  colourPicker.addEventListener('change',()=>setParticleColour(colourPicker.value,true));
  setParticleColour(particleColour);

  function selected() {
    const controller = window.decaidConcepts.find(c => c.screen.offsetWidth && c.screen.offsetHeight);
    return controller && {controller, button: controller.screen.querySelector('.favourite-profile[aria-pressed="true"]')};
  }

  function removeLayer(layer){
    clearTimeout(layers.get(layer));layers.delete(layer);
    layer.getAnimations({subtree:true}).forEach(animation=>animation.cancel());layer.remove();
  }
  function clearEffects(){Array.from(layers.keys()).forEach(removeLayer);}
  function particle(layer,x,y,delay,idle,driftX,driftY,style=effectStyle){
    const sprite=document.createElement('i');sprite.className='recipe-particle';
    const size=(idle?.7+Math.random()*.55:.8+Math.random()*.9)*sizeScale();
    sprite.style.cssText='left:'+x+'%;top:'+y+'%;width:'+size+'px;height:'+size+'px;--particle-color:'+particleColour;
    layer.append(sprite);
    const peak=idle?.18+Math.random()*.16:.28+Math.random()*.25;
    const transform=(x,y,scale)=>'translate('+x+'px,'+y+'px) scale('+scale+')';
    let frames=style==='twinkle'||style==='constellation'?[
      {opacity:0,transform:transform(0,0,.3)},
      {opacity:peak,transform:transform(driftX*.3,driftY*.3,1),offset:.28},
      {opacity:peak*.18,transform:transform(driftX*.5,driftY*.5,.6),offset:.48},
      {opacity:peak*.7,transform:transform(driftX*.7,driftY*.7,.9),offset:.66},
      {opacity:0,transform:transform(driftX,driftY,.2)}
    ]:[
      {opacity:0,transform:transform(0,0,.3)},
      {opacity:peak,transform:transform(driftX*.25,driftY*.25,1),offset:.3},
      {opacity:peak*.65,transform:transform(driftX*.7,driftY*.7,.8),offset:.65},
      {opacity:0,transform:transform(driftX,driftY,.2)}
    ];
    if(style==='fireflies')frames=[
      {opacity:0,transform:transform(0,0,.6)},
      {opacity:peak,transform:transform(driftX*.15,-7,1),offset:.22},
      {opacity:peak*.2,transform:transform(driftX*.55,driftY,.75),offset:.5},
      {opacity:peak*.8,transform:transform(driftX*.85,driftY-6,1),offset:.72},
      {opacity:0,transform:transform(driftX,driftY-3,.6)}
    ];
    sprite.animate(frames,{duration:style==='fireflies'?1550:idle?1050+Math.random()*400:800+Math.random()*450,delay,easing:'ease-in-out',fill:'both'});
  }
  function surface(layer,idle){
    const surface=document.createElement('i');surface.className='recipe-surface-fx '+effectStyle;layer.append(surface);
    const peak=idle?.24:.62;
    const frames=effectStyle==='warm-pulse'?[
      {opacity:0,transform:'scale(.94)'},{opacity:peak,transform:'scale(1.06)',offset:.5},{opacity:0,transform:'scale(.98)'}
    ]:[
      {opacity:0,transform:'translateX(-115%)'},{opacity:peak,transform:'translateX(-45%)',offset:.25},{opacity:peak,transform:'translateX(45%)',offset:.75},{opacity:0,transform:'translateX(115%)'}
    ];
    surface.animate(frames,{duration:effectStyle==='warm-pulse'?(idle?3200:2600):effectStyle==='light-sweep'?1350:1150,easing:'ease-in-out',fill:'both'});
  }
  function pixelShimmer(layer,button,idle){
    const width=button.clientWidth,height=button.clientHeight,size={small:1.5,medium:2.8,large:4}[particleSize],step=size*2.4,paths=['','','',''];
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('recipe-pixel-field');svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('preserveAspectRatio','none');
    for(let y=step/2,row=0;y<height-size;y+=step,row++)for(let x=step/2,col=0;x<width-size;x+=step,col++){
      const hash=((Math.imul(col+17,73856093)^Math.imul(row+31,19349663))>>>0),density=(.2+.65*Math.pow(x/width,.8))*({1:.4,3:.75,6:1}[particleAmount]);
      if((hash%997)/997<density)paths[hash%4]+='M'+x.toFixed(1)+' '+y.toFixed(1)+'h'+size+'v'+size+'h-'+size+'z';
    }
    paths.forEach((d,i)=>{const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);svg.append(path);path.animate([{opacity:.2},{opacity:.9},{opacity:.2}],{duration:650+i*150,delay:-i*160,iterations:3,easing:'ease-in-out'});});layer.append(svg);
    svg.animate([{opacity:0,transform:'translateX(-5px)'},{opacity:idle?.16:.34,transform:'translateX(0)',offset:.25},{opacity:idle?.12:.28,offset:.7},{opacity:0,transform:'translateX(3px)'}],{duration:2100,easing:'ease-in-out',fill:'both'});
  }
  function shootingStar(layer,button,idle){
    const width=button.clientWidth,tail=20+sizeScale()*13,star=document.createElement('i');star.className='recipe-shooting-star';star.style.cssText='width:'+tail+'px;height:'+(1+sizeScale()*.5)+'px;--star-head:'+(2+sizeScale())+'px';layer.append(star);
    star.animate([{opacity:0,transform:'translateX('+(-tail)+'px)'},{opacity:idle?.45:.85,transform:'translateX('+(-tail*.3)+'px)',offset:.12},{opacity:idle?.45:.85,transform:'translateX('+(width-tail*.4)+'px)',offset:.88},{opacity:0,transform:'translateX('+(width+8)+'px)'}],{duration:idle?1800:1300,easing:'linear',fill:'both'});
    const count=particleAmount*(idle?3:6);for(let i=0;i<count;i++){const across=(i+.5)/count;particle(layer,8+across*84,50+(Math.random()-.5)*12,across*(idle?1300:950),idle,-3,-2,'twinkle');}
  }
  function edgeGlint(layer,button,idle){
    const width=button.clientWidth,height=button.clientHeight,inset=1.5,radius=Math.max(2,parseFloat(getComputedStyle(button).borderTopLeftRadius)-inset),svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),duration=idle?2400:1750;svg.classList.add('recipe-edge-glint');svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('preserveAspectRatio','none');
    for(const halo of [true,false]){const rim=document.createElementNS(svg.namespaceURI,'rect');for(const [key,value]of Object.entries({x:inset,y:inset,width:width-inset*2,height:height-inset*2,rx:radius,pathLength:100,fill:'none','stroke-width':halo?3:.8+sizeScale()*.25,'stroke-dasharray':'8 92'}))rim.setAttribute(key,value);rim.classList.add(halo?'edge-glint-halo':'edge-glint-line');svg.append(rim);rim.animate([{strokeDashoffset:'100'},{strokeDashoffset:'0'}],{duration,easing:'linear',fill:'both'});}
    layer.append(svg);svg.animate([{opacity:0},{opacity:idle?.4:.8,offset:.2},{opacity:idle?.3:.6,offset:.76},{opacity:0}],{duration,easing:'ease-in-out',fill:'both'});
  }
  function makeEffect(button,kind){
    button.querySelectorAll('.recipe-fx').forEach(removeLayer);
    const layer=document.createElement('span');layer.className='recipe-fx';layer.setAttribute('aria-hidden','true');layer.dataset.effect=effectStyle;layer.dataset.kind=kind;layer.dataset.particleSize=particleSize;layer.style.setProperty('--particle-color',particleColour);button.append(layer);
    const idle=kind==='idle';
    if(effectStyle==='pixel-shimmer')pixelShimmer(layer,button,idle);
    else if(effectStyle==='trail')shootingStar(layer,button,idle);
    else if(effectStyle==='edge-shimmer')edgeGlint(layer,button,idle);
    else if(['fine-glint','warm-pulse','light-sweep'].includes(effectStyle))surface(layer,idle);
    else if(effectStyle==='comet'){
      const count=idle?1:Math.ceil(particleAmount/2),width=button.clientWidth;
      for(let i=0;i<count;i++){
        const comet=document.createElement('i');comet.className='recipe-comet';comet.style.cssText='top:'+(35+i*13)+'%;width:'+(16*sizeScale())+'px;height:'+(1.2*sizeScale())+'px';layer.append(comet);
        comet.animate([{opacity:0,transform:'translate(0,6px)'},{opacity:idle?.3:.65,transform:'translate('+width*.35+'px,-2px)',offset:.45},{opacity:0,transform:'translate('+width*.86+'px,-8px)'}],{duration:idle?1450:1100,delay:i*150,easing:'cubic-bezier(.25,.1,.25,1)',fill:'both'});
      }
    }else{
      const count=particleAmount*(idle?(effectStyle==='trail'?8:5):(effectStyle==='trail'?22:effectStyle==='dust'?18:14));
      const points=[[14,57],[30,32],[47,55],[64,25],[83,43]];
      if(effectStyle==='constellation'){
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.classList.add('recipe-constellation');
        const line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('points',points.map(point=>point.join(',')).join(' '));svg.append(line);layer.append(svg);
        svg.animate([{opacity:0},{opacity:idle?.12:.25,offset:.45},{opacity:0}],{duration:1550,easing:'ease-in-out',fill:'both'});
      }
      if(effectStyle==='ripple'){
        const ring=document.createElement('i');ring.className='recipe-ripple';layer.append(ring);ring.animate([{opacity:0,transform:'scale(.2)'},{opacity:idle?.16:.32,transform:'scale(.5)',offset:.25},{opacity:0,transform:'scale(1.5)'}],{duration:1300,easing:'ease-out',fill:'both'});
      }
      for(let i=0;i<count;i++){
        let x=10+Math.random()*78,y=20+Math.random()*56,delay=Math.random()*(idle?160:260),dx=(Math.random()-.35)*7,dy=-2-Math.random()*7;
        if(effectStyle==='trail'){x=9+i/(count-1)*79;y=62-Math.sin(i/count*Math.PI)*27+(Math.random()-.5)*12;delay=i/(count-1)*(idle?160:300);dx=5+Math.random()*8;dy=-3-Math.random()*5;}
        else if(effectStyle==='fireflies'){dx=(Math.random()-.5)*28;dy=(Math.random()-.5)*15;delay=i/count*250;}
        else if(effectStyle==='embers'){y=70+Math.random()*18;dx=(Math.random()-.5)*12;dy=-18-Math.random()*24;delay=i/count*350;}
        else if(effectStyle==='constellation'){const point=points[i%points.length];x=point[0]+(Math.random()-.5)*7;y=point[1]+(Math.random()-.5)*11;dx=(Math.random()-.5)*3;dy=-2;delay=(i%points.length)*95+Math.random()*60;}
        else if(effectStyle==='ripple'){const angle=i/count*Math.PI*2;x=50+Math.cos(angle)*6;y=50+Math.sin(angle)*8;dx=Math.cos(angle)*(button.clientWidth*.28);dy=Math.sin(angle)*(button.clientHeight*.32);delay=i/count*150;}
        particle(layer,x,y,delay,idle,dx,dy);
      }
    }
    layers.set(layer,setTimeout(()=>removeLayer(layer),effectStyle==='warm-pulse'?(idle?3500:2900):effectStyle==='trail'?3200:effectStyle==='edge-shimmer'?2700:2300));
  }
  function preview(kind='selection'){
    if(preference.matches||document.hidden||window.decaidHardware?.getState().machine==='sleeping')return;
    const current=selected();
    if(kind==='idle'&&(current?.controller.getState().running||window.decaidService?.isActive()||document.querySelector('dialog[open],.favourites-section.sorting')))return;
    const demos=[...document.querySelectorAll('[data-recipe-demo]')].filter(node=>node.offsetWidth&&node.offsetHeight);
    demos.forEach(node=>{node.querySelector('span').textContent=current?.button?.querySelector('span')?.textContent||'Selected recipe';});
    const targets=demos.length&&document.querySelector('dialog[open]')?demos:[current?.button,...demos].filter(Boolean);
    targets.forEach(button=>makeEffect(button,kind));
  }
  function setEffectStyle(style,persist=false){
    if(!effectStyles.includes(style))return;
    effectStyle=style;root.dataset.recipeEffect=style;
    document.querySelectorAll('[data-recipe-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.recipeChoice===style)));
    if(persist){try{localStorage.setItem('decaidplus:recipe-animation:v1',style);}catch{}preview();lastActivity=performance.now();scheduleIdle();}
  }
  setEffectStyle(effectStyle);

  function scheduleIdle() {
    clearTimeout(idleTimer);
    if(document.hidden||window.decaidHardware?.getState().machine==='sleeping')return;
    if(preference.matches || document.hidden || window.decaidHardware?.getState().machine==='sleeping') return;
    idleTimer = setTimeout(() => {
      if(performance.now()-lastActivity>=7500) preview('idle');
      scheduleIdle();
    }, 8500 + Math.random()*3500);
  }

  document.querySelectorAll('[data-glow-choice]').forEach(button => {
    button.addEventListener('click', () => {
      root.dataset.glow = button.dataset.glowChoice;
      glowPicker.value=glowColour||originalTints[root.dataset.glow];
      syncLighting();updateOrganic();
      try{localStorage.setItem('decaidplus:glow-mode:v1',root.dataset.glow);}catch{}
      document.querySelectorAll('[data-glow-choice]').forEach(choice => choice.setAttribute('aria-pressed',String(choice===button)));
    });
  });
  document.querySelectorAll('[data-recipe-choice]').forEach(button=>button.addEventListener('click',()=>setEffectStyle(button.dataset.recipeChoice,true)));
  window.addEventListener('recipefinishchange',event=>{if(event.detail?.colour)setParticleColour(event.detail.colour);setEffectStyle(event.detail?.style,true);});
  window.decaidConcepts.forEach(controller => controller.screen.addEventListener('profilechange',()=>{
    if(controller.screen.offsetWidth) preview();
    lastActivity=performance.now();
    scheduleIdle();
  }));
  document.addEventListener('pointerdown',()=>{lastActivity=performance.now();},{passive:true});
  document.addEventListener('keydown',()=>{lastActivity=performance.now();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearEffects();scheduleIdle();updateOrganic();});
  preference.addEventListener('change',()=>{updateOrganic();if(preference.matches)clearEffects();scheduleIdle();});
  window.addEventListener('pagehide',()=>{clearTimeout(idleTimer);organicAnimation?.cancel();clearEffects();},{once:true});
  let sleeping=null;window.addEventListener('decaidpowerchange',()=>{const next=window.decaidHardware?.getState().machine==='sleeping';if(next===sleeping)return;sleeping=next;updateOrganic();scheduleIdle();if(next)clearEffects();});
  window.decaidMotion={getState:()=>({effectStyle,particleAmount,particleSize,particleColour,glow:{...settings,variant:root.dataset.glow,colour:glowColour,displayBrightness:settings.brightness/2,displayMovement:settings.movement/2}}),setColours({particle,glow}={}){if(/^#[0-9a-f]{6}$/i.test(particle||''))setParticleColour(particle);if(glow===null||/^#[0-9a-f]{6}$/i.test(glow||''))setGlowColour(glow);return this.getState();},setPreferences(patch={}){
   this.setColours(patch);
   if(effectStyles.includes(patch.effectStyle)){setEffectStyle(patch.effectStyle);localStorage.setItem('decaidplus:recipe-animation:v1',effectStyle);clearEffects();}
   if([1,3,6].includes(patch.particleAmount))setParticleAmount(patch.particleAmount);
   if(['small','medium','large'].includes(patch.particleSize)){setParticleSize(patch.particleSize);localStorage.setItem('decaidplus:particle-size:v1',particleSize);}
   if(Object.hasOwn(originalTints,patch.glowVariant)){root.dataset.glow=patch.glowVariant;localStorage.setItem('decaidplus:glow-mode:v1',patch.glowVariant);document.querySelectorAll('[data-glow-choice]').forEach(choice=>choice.setAttribute('aria-pressed',String(choice.dataset.glowChoice===patch.glowVariant)));}
   for(const [name,min,max]of [['brightness',0,1000],['movement',0,800],['speed',.1,5]])if(Number.isFinite(patch['glow'+name[0].toUpperCase()+name.slice(1)]))settings[name]=Math.max(min,Math.min(max,patch['glow'+name[0].toUpperCase()+name.slice(1)]));
   updateSettings();localStorage.setItem('decaidplus:glow-preview:v1',JSON.stringify(settings));glowPicker.value=glowColour||originalTints[root.dataset.glow];return this.getState();
  }};
  scheduleIdle();
})();
