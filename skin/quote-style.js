(() => {
 const fonts={inherit:'Match clock',sans:'Modern sans',serif:'Classic serif',mono:'Technical mono',manrope:'Manrope',outfit:'Outfit',sora:'Sora',newsreader:'Newsreader',fraunces:'Fraunces',cormorant:'Cormorant Garamond',spacegrotesk:'Space Grotesk',atkinson:'Atkinson Hyperlegible',ibmplexmono:'IBM Plex Mono',bodoni:'Bodoni Moda',alegreya:'Alegreya',bebas:'Bebas Neue'};
 const families={sans:'system-ui, -apple-system, "Segoe UI", sans-serif',serif:'Georgia, "Noto Serif", serif',mono:'ui-monospace, "Roboto Mono", "Courier New", monospace',manrope:'"Manrope", system-ui, sans-serif',outfit:'"Outfit", system-ui, sans-serif',sora:'"Sora", system-ui, sans-serif',newsreader:'"Newsreader", Georgia, serif',fraunces:'"Fraunces", Georgia, serif',cormorant:'"Cormorant Garamond", Georgia, serif',spacegrotesk:'"Space Grotesk", system-ui, sans-serif',atkinson:'"Atkinson Hyperlegible", system-ui, sans-serif',ibmplexmono:'"IBM Plex Mono", monospace',bodoni:'"Bodoni Moda", Georgia, serif',alegreya:'"Alegreya", Georgia, serif',bebas:'"Bebas Neue", sans-serif'};
 window.decaidTypography={fonts:Object.fromEntries(Object.entries(fonts).filter(([id])=>id!=='inherit')),families:{...families}};
 const styles=[['fade','Fade','A quiet fade into view'],['rise','Rise','A gentle upward arrival'],['slide','Slide','A short sideways entrance'],['zoom','Zoom','A soft, close approach'],['blur','Blur reveal','Soft focus becomes clear'],['typewriter','Typewriter','Letters appear in sequence'],['words','Word reveal','One thought, word by word'],['lines','Line reveal','Lines arrive one at a time'],['unfold','Unfold','The quote opens from its centre'],['sparkles','Tiny sparkles','Small glints around the words'],['particles','Floating dust','Soft particles drift gently upward'],['fireflies','Fireflies','A few lights meander and fade'],['random','Random','A different entrance each time'],['off','Off','Keep every quote still']];
 const colours=[['Champagne','#c3b69d'],['Ivory','#eee7d7'],['Copper','#d5a586'],['Rose','#dab6be'],['Glacier','#b3d5e1'],['Sage','#bdd1b4']];
 const defaults={quoteFont:'serif',quoteColor:'#c3b69d',quoteAnimation:'rise',quoteAnimationSpeed:1,quoteMotion:'calm'};
 function normalize(saved={}){return{quoteFont:Object.hasOwn(fonts,saved?.quoteFont)?saved.quoteFont:defaults.quoteFont,quoteColor:/^#[0-9a-f]{6}$/i.test(saved?.quoteColor)?saved.quoteColor.toLowerCase():defaults.quoteColor,quoteAnimation:styles.some(([id])=>id===saved?.quoteAnimation)?saved.quoteAnimation:defaults.quoteAnimation,quoteAnimationSpeed:Number.isFinite(saved?.quoteAnimationSpeed)?Math.min(5,Math.max(.25,saved.quoteAnimationSpeed)):1,quoteMotion:saved?.quoteMotion==='busy'?'busy':'calm'};}
 function create({section,figure,getPreferences,getClockFont,save}){
  const sample=section.querySelector('.quote-sample'),clock=figure.closest('dialog'),dialog=section.closest('dialog'),targets={clock:figure.querySelector('blockquote'),sample:sample.querySelector('p')};
  const motion=window.reducedMotion||matchMedia('(prefers-reduced-motion:reduce)'),runs=new Map();let lastRandom=null,disposed=false;
  const node=(tag,className='',text)=>{const element=document.createElement(tag);if(className)element.className=className;if(text!==undefined)element.textContent=text;return element;};
  const controls=node('div','quote-style-settings');controls.innerHTML='<div class="quote-style-heading"><h4>Quote style</h4><p>Lettering and colour are independent of the clock.</p></div><div class="quote-style-options"><label class="sleep-select">Quote lettering<select data-quote-font aria-label="Quote lettering"></select></label><div class="quote-colour-field"><span>Quote colour</span><div class="quote-colour-row"><div class="quote-colour-presets" role="group" aria-label="Quote colour presets"></div><label class="quote-custom-colour"><input type="color" data-quote-colour aria-label="Custom quote colour"><span>Custom</span></label></div></div></div><div class="quote-animation-heading"><span>Entrance animation</span><small>Plays briefly when a quote changes.</small></div><div class="quote-animation-options" role="group" aria-label="Quote entrance animation"></div>';
  section.querySelector('.quote-settings-grid').after(controls);
  const motionControls=node('div','quote-motion-controls'),motionHeading=node('div','quote-motion-heading'),motionChoices=node('div','quote-motion-choices');motionHeading.append(node('span','','Motion mood'),node('small','','Calm keeps movement small. Busy adds more movement and particles.'));motionChoices.setAttribute('role','group');motionChoices.setAttribute('aria-label','Quote motion mood');for(const [id,label]of [['calm','Calm'],['busy','Busy']]){const button=node('button','quote-motion-choice',label);button.type='button';button.dataset.quoteMotion=id;button.onclick=()=>change({quoteMotion:id},label+' motion selected.');motionChoices.append(button);}const speedLabel=node('label','quote-animation-speed'),speedHeading=node('span'),speedOutput=node('output'),speedInput=node('input');speedInput.type='range';speedInput.min='.25';speedInput.max='5';speedInput.step='.05';speedInput.setAttribute('aria-label','Quote animation speed');speedInput.dataset.quoteAnimationSpeed='';speedHeading.append(node('span','','Animation speed'),speedOutput);speedLabel.append(speedHeading,speedInput);motionControls.append(motionHeading,motionChoices,speedLabel);controls.append(motionControls);
  const fontSelect=controls.querySelector('[data-quote-font]'),colourInput=controls.querySelector('[data-quote-colour]'),presetRow=controls.querySelector('.quote-colour-presets'),animationRow=controls.querySelector('.quote-animation-options');
  fontSelect.dataset.fontPicker='quote';fontSelect.dataset.fontSample='Make time for a quiet moment.';
  for(const [id,label]of Object.entries(fonts)){const option=node('option','',label);option.value=id;option.dataset.fontFamily=id==='inherit'?getClockFont()||families.serif:families[id];fontSelect.append(option);}
  for(const [label,hex]of colours){const button=node('button','quote-colour-preset');button.type='button';button.dataset.quotePreset=hex;button.title=label;button.setAttribute('aria-label',label+' quote colour');button.style.setProperty('--quote-swatch',hex);button.append(node('span','','✓'));presetRow.append(button);button.onclick=()=>change({quoteColor:hex},label+' colour selected.');}
  for(const [id,label,description]of styles){const button=node('button','quote-animation-choice'),mark=node('span','quote-animation-mark','Aa');button.type='button';button.dataset.quoteAnimation=id;button.title=description;button.setAttribute('aria-label',label+' · '+description);mark.setAttribute('aria-hidden','true');if(id==='random')mark.textContent='↝';if(id==='off')mark.textContent='—';if(id==='sparkles')mark.textContent='✧';if(id==='particles')mark.textContent='·⁙';if(id==='fireflies')mark.textContent='⋰';button.append(mark,node('strong','',label));animationRow.append(button);button.onclick=()=>change({quoteAnimation:id},label+' selected.');}
  const previewRow=node('div','quote-style-preview-row'),previewButton=node('button','quote-style-preview-button','Preview animation'),status=node('p','quote-style-preview-status');previewButton.type='button';previewButton.dataset.previewQuoteStyle='';status.setAttribute('role','status');status.setAttribute('aria-live','polite');previewRow.append(previewButton,status);sample.after(previewRow);
  function applyStyle(override={}){
   const prefs={...normalize(getPreferences()),...override},family=prefs.quoteFont==='inherit'?getClockFont()||families.serif:families[prefs.quoteFont];
   for(const container of [figure,sample]){container.style.setProperty('--quote-font',family);container.style.setProperty('--quote-colour',prefs.quoteColor);}
  }
  function cancel(targetName){
   const run=runs.get(targetName);if(!run)return;runs.delete(targetName);run.animations.forEach(animation=>animation.cancel());run.target.textContent=run.text;run.target.removeAttribute('data-quote-animating');
  }
  function cancelAll(){for(const id of [...runs.keys()])cancel(id);}
  function render(){
   const prefs=normalize(getPreferences());fontSelect.value=prefs.quoteFont;fontSelect.querySelector('[value=inherit]').dataset.fontFamily=getClockFont()||families.serif;window.decaidFontPicker?.refresh(fontSelect);colourInput.value=prefs.quoteColor;applyStyle();
   for(const button of presetRow.children)button.setAttribute('aria-pressed',String(button.dataset.quotePreset===prefs.quoteColor));
   for(const button of animationRow.children)button.setAttribute('aria-pressed',String(button.dataset.quoteAnimation===prefs.quoteAnimation));
   for(const button of motionChoices.children)button.setAttribute('aria-pressed',String(button.dataset.quoteMotion===prefs.quoteMotion));speedInput.value=prefs.quoteAnimationSpeed;speedOutput.value=Number(prefs.quoteAnimationSpeed.toFixed(2))+'×';speedInput.setAttribute('aria-valuetext',speedOutput.value);speedInput.disabled=prefs.quoteAnimation==='off';
  }
  function feedback(text){status.textContent=text;}
  function change(patch,message){
   try{save(patch);render();feedback(message);play('sample');}catch{feedback('Could not save this quote style. Try again.');}
  }
  function pieces(target,text,kind){
   target.replaceChildren();const result=[];
   const parts=kind==='typewriter'?(typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(item=>item.segment):Array.from(text)):text.match(/\s+|\S+/g)||[];
   for(const part of parts){if(/^\s+$/.test(part)){target.append(document.createTextNode(part));continue;}const span=node('span',kind==='typewriter'?'quote-letter':'quote-word',part);target.append(span);result.push(span);}return result;
  }
  function pickStyle(configured){if(configured!=='random')return configured;const available=styles.map(([id])=>id).filter(id=>!['random','off',lastRandom].includes(id));lastRandom=available[Math.floor(Math.random()*available.length)];return lastRandom;}
  function play(targetName='sample'){
   cancel(targetName);if(disposed)return false;
   const target=targets[targetName],prefs=normalize(getPreferences()),visible=targetName==='sample'?dialog?.open&&!section.closest('[hidden]'):clock?.open&&!dialog?.open&&!figure.hidden;
   applyStyle();if(!target||!visible||document.hidden)return false;
   const kind=pickStyle(prefs.quoteAnimation);target.dataset.quoteEntrance=kind;
   if(motion.matches||kind==='off'||typeof target.animate!=='function'){if(targetName==='sample')feedback(motion.matches?'Reduced Motion is on · quote shown without animation.':'Off · quote shown without animation.');return false;}
   const run={target,text:target.textContent,animations:[]};runs.set(targetName,run);target.dataset.quoteAnimating=kind;
   const easing='cubic-bezier(.18,.72,.22,1)';
   const busy=prefs.quoteMotion==='busy',distance=busy?1.6:1;
   const animate=(element,frames,options={})=>{const settings={duration:750,easing,fill:'backwards',...options};settings.duration/=prefs.quoteAnimationSpeed;if(settings.delay)settings.delay/=prefs.quoteAnimationSpeed;const animation=element.animate(frames,settings);run.animations.push(animation);};
   if(['sparkles','particles','fireflies'].includes(kind)){
    const dust=node('span','quote-particle-layer');dust.dataset.kind=kind;dust.setAttribute('aria-hidden','true');target.append(dust);const amount=busy?26:10;
    animate(target,[{opacity:.45},{opacity:1}],{duration:650});
    for(let i=0;i<amount;i++){const sprite=node('i'),seed=(i*.61803398875)%1,across=(i*37%101),travel=(busy?20:9)*(i%2?1:-1),size=kind==='sparkles'?(i%4===0?6:4):(i%3===0?3:2);sprite.style.left=(4+seed*92)+'%';sprite.style.top=(8+across*.8)+'%';sprite.style.width=sprite.style.height=size+'px';dust.append(sprite);const frames=kind==='sparkles'?[{opacity:0,transform:'scale(.25) rotate(-25deg)'},{opacity:busy?.78:.56,transform:'scale(1) rotate(0deg)',offset:.4},{opacity:0,transform:'translateY(-6px) scale(.3) rotate(35deg)'}]:kind==='particles'?[{opacity:0,transform:'translate(0,10px) scale(.6)'},{opacity:busy?.58:.38,offset:.35},{opacity:0,transform:'translate('+travel+'px,-'+(busy?28:14)+'px) scale(.8)'}]:[{opacity:0,transform:'translate(0,0)'},{opacity:busy?.72:.48,transform:'translate('+travel+'px,-9px)',offset:.35},{opacity:.2,transform:'translate('+(-travel*.5)+'px,-17px)',offset:.7},{opacity:0,transform:'translate('+travel*.3+'px,-24px)'}];animate(sprite,frames,{duration:kind==='fireflies'?2200:1700,delay:i%6*95,easing:'ease-in-out'});}
   }else if(['typewriter','words','lines'].includes(kind)){
    const spans=pieces(target,run.text,kind);
    if(kind==='typewriter'){const interval=Math.min(24,1800/Math.max(1,spans.length));spans.forEach((span,i)=>animate(span,[{opacity:0},{opacity:1}],{duration:1,delay:i*interval,easing:'steps(1,end)'}));}
    else if(kind==='words'){const interval=Math.min(85,1100/Math.max(1,spans.length));spans.forEach((span,i)=>animate(span,[{opacity:0,transform:'translateY(.28em)',filter:'blur(2px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],{duration:520,delay:i*interval}));}
    else{const tops=[];for(const span of spans){const y=span.getBoundingClientRect().top;let line=tops.findIndex(top=>Math.abs(top-y)<2);if(line<0){line=tops.length;tops.push(y);}animate(span,[{opacity:0,transform:'translateY(.35em)',clipPath:'inset(0 0 100% 0)'},{opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0 0)'}],{duration:650,delay:line*180});}}
   }else{
    const frames={fade:[{opacity:0},{opacity:1}],rise:[{opacity:0,transform:'translateY('+(14*distance)+'px)'},{opacity:1,transform:'translateY(0)'}],slide:[{opacity:0,transform:'translateX('+(-22*distance)+'px)'},{opacity:1,transform:'translateX(0)'}],zoom:[{opacity:0,transform:'scale('+(busy?.9:.94)+')'},{opacity:1,transform:'scale(1)'}],blur:[{opacity:0,filter:'blur('+(9*distance)+'px)'},{opacity:1,filter:'blur(0)'}],unfold:[{opacity:0,clipPath:'inset(48% 0 48% 0)',transform:'perspective(800px) rotateX('+(-18*distance)+'deg) scaleY(.96)'},{opacity:1,clipPath:'inset(0 0 0 0)',transform:'perspective(800px) rotateX(0deg) scaleY(1)'}]};
    animate(target,frames[kind],{duration:kind==='blur'||kind==='unfold'?950:750});
   }
   if(targetName==='sample')feedback('Previewing '+styles.find(([id])=>id===kind)[1].toLowerCase()+'…');
   Promise.allSettled(run.animations.map(animation=>animation.finished)).then(()=>{if(runs.get(targetName)!==run)return;runs.delete(targetName);target.textContent=run.text;target.removeAttribute('data-quote-animating');if(targetName==='sample')feedback(styles.find(([id])=>id===kind)[1]+' preview complete.');});
   return true;
  }
  fontSelect.onchange=()=>change({quoteFont:fontSelect.value},fonts[fontSelect.value]+' selected.');
  speedInput.oninput=()=>change({quoteAnimationSpeed:Number(speedInput.value)},'Animation speed saved.');
  colourInput.oninput=()=>applyStyle({quoteColor:colourInput.value});colourInput.onchange=()=>change({quoteColor:colourInput.value},'Custom quote colour selected.');
  previewButton.onclick=()=>play('sample');
  const visibility=()=>{if(document.hidden)cancelAll();},motionChange=()=>{if(motion.matches){cancelAll();feedback('Reduced Motion is on · quote shown without animation.');}},clockClose=()=>cancel('clock'),settingsClose=()=>cancel('sample');
  const observer=new MutationObserver(()=>{if(dialog?.open)cancel('clock');if(!dialog?.open||section.closest('[hidden]'))cancel('sample');});observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
  document.addEventListener('visibilitychange',visibility);motion.addEventListener?.('change',motionChange);clock?.addEventListener('close',clockClose);dialog?.addEventListener('close',settingsClose);
  function destroy(){disposed=true;cancelAll();observer.disconnect();document.removeEventListener('visibilitychange',visibility);motion.removeEventListener?.('change',motionChange);clock?.removeEventListener('close',clockClose);dialog?.removeEventListener('close',settingsClose);}
  render();return{render,play,cancelAll,destroy,getState:()=>({active:[...runs.keys()],preferences:normalize(getPreferences())})};
 }
 window.decaidQuoteStyle={defaults,normalize,create};
})();
