(() => {
 if(!document.body||window.decaidColourWheel)return;
 const enhanced=new WeakMap(),id='atelier-colour-wheel',clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 let session=null,disposed=false,watchTimer=null,pointer=null,paintedSize=0;
 function normaliseHex(value){const raw=String(value||'').trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(raw))return'#'+[...raw].map(char=>char+char).join('').toLowerCase();return /^[0-9a-f]{6}$/i.test(raw)?'#'+raw.toLowerCase():null;}
 function toHSV(hex){const [r,g,b]=hex.slice(1).match(/../g).map(value=>parseInt(value,16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;let h=0;if(delta)h=max===r?((g-b)/delta)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;return{h:(h*60+360)%360,s:max?delta/max:0,v:max};}
 function rgb(h,s,v){const c=v*s,x=c*(1-Math.abs(((h%360+360)%360)/60%2-1)),m=v-c;let channels;const sector=Math.floor(((h%360+360)%360)/60);if(sector===0)channels=[c,x,0];else if(sector===1)channels=[x,c,0];else if(sector===2)channels=[0,c,x];else if(sector===3)channels=[0,x,c];else if(sector===4)channels=[x,0,c];else channels=[c,0,x];return channels.map(value=>Math.round((value+m)*255));}
 const toHex=({h,s,v})=>'#'+rgb(h,s,v).map(value=>value.toString(16).padStart(2,'0')).join('');
 const dialog=document.createElement('dialog');dialog.id=id;dialog.className='atelier-colour-wheel';dialog.setAttribute('aria-labelledby',id+'-title');dialog.setAttribute('aria-describedby',id+'-field');
 dialog.innerHTML='<div class="colour-wheel-header"><div><h2 id="'+id+'-title">Choose colour</h2><p id="'+id+'-field"></p></div><button type="button" class="colour-wheel-close" aria-label="Cancel colour selection">×</button></div><div class="colour-wheel-body"><div class="colour-wheel-visual"><div class="colour-wheel-disc"><canvas tabindex="0" role="slider" aria-label="Hue and saturation wheel" aria-valuemin="0" aria-valuemax="359" aria-describedby="'+id+'-help"></canvas><span class="colour-wheel-shade" aria-hidden="true"></span><span class="colour-wheel-marker" aria-hidden="true"></span></div><p id="'+id+'-help" class="colour-wheel-help">Drag to choose. Left/right keys change hue; up/down change saturation. Hold Shift for larger steps.</p></div><div class="colour-wheel-fields"><div class="colour-wheel-swatches"><div><span>Current</span><i data-wheel-current></i><output data-wheel-current-hex></output></div><div><span>New</span><i data-wheel-new></i><output data-wheel-new-hex></output></div></div><label class="colour-wheel-hex-label">HEX colour<input type="text" data-wheel-hex aria-label="HEX colour" autocomplete="off" spellcheck="false" maxlength="7" placeholder="#D9BF8C" aria-describedby="'+id+'-message"></label><label class="colour-wheel-range"><span>Hue <output data-wheel-hue-output></output></span><input type="range" min="0" max="359" step="1" data-wheel-hue aria-label="Hue"></label><label class="colour-wheel-range"><span>Saturation <output data-wheel-saturation-output></output></span><input type="range" min="0" max="100" step="1" data-wheel-saturation aria-label="Saturation"></label><label class="colour-wheel-range"><span>Brightness <output data-wheel-value-output></output></span><input type="range" min="0" max="100" step="1" data-wheel-value aria-label="Brightness"></label></div></div><div class="colour-wheel-footer"><p id="'+id+'-message" class="colour-wheel-message" role="status" aria-live="polite"></p><div><button type="button" data-wheel-cancel>Cancel</button><button type="button" data-wheel-apply>Apply colour</button></div></div>';
 document.body.append(dialog);
 const canvas=dialog.querySelector('canvas'),disc=dialog.querySelector('.colour-wheel-disc'),shade=dialog.querySelector('.colour-wheel-shade'),marker=dialog.querySelector('.colour-wheel-marker'),hexInput=dialog.querySelector('[data-wheel-hex]'),applyButton=dialog.querySelector('[data-wheel-apply]'),message=dialog.querySelector('.colour-wheel-message');
 const ranges={h:dialog.querySelector('[data-wheel-hue]'),s:dialog.querySelector('[data-wheel-saturation]'),v:dialog.querySelector('[data-wheel-value]')};
 function sourceReason(){
  if(!session)return 'Choose a colour field first.';const source=session.source;
  if(!source.isConnected||source.type!=='color'||source.closest('dialog')!==session.owner)return 'This colour field was replaced. Cancel and open its current picker.';
  if(session.owner&&!session.owner.open||source.closest('[hidden]')||!source.getClientRects().length)return 'The original colour field is no longer visible. Cancel and reopen its picker.';
  if(source.matches(':disabled')||source.readOnly||source.closest('[aria-disabled="true"]'))return 'This colour setting is unavailable right now. Cancel and try again when it is enabled.';
  if(!session.applying&&source.value.toLowerCase()!==session.original)session.stale=true;
  return session.stale?'The colour changed while this picker was open. Cancel and reopen it to use the latest value.':'';
 }
 function validity(){if(!session)return false;const reason=sourceReason(),invalidHex=!normaliseHex(hexInput.value),text=reason|| (invalidHex?'Enter a 3- or 6-digit HEX colour.':'Apply updates this colour field.');applyButton.disabled=!!reason||invalidHex;hexInput.setAttribute('aria-invalid',String(invalidHex));hexInput.setCustomValidity(invalidHex?'Enter a 3- or 6-digit HEX colour.':'');if(message.textContent!==text)message.textContent=text;message.classList.toggle('is-error',!!reason||invalidHex);return!applyButton.disabled;}
 function drawWheel(){
  if(!dialog.open||disposed)return;const size=Math.round(disc.clientWidth*Math.min(2,window.devicePixelRatio||1));if(size<1||size===paintedSize)return;paintedSize=size;canvas.width=size;canvas.height=size;
  const context=canvas.getContext('2d'),pixels=context.createImageData(size,size),centre=(size-1)/2,radius=size/2;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=x-centre,dy=y-centre,distance=Math.hypot(dx,dy);if(distance>radius)continue;const hue=(Math.atan2(dy,dx)*180/Math.PI+360)%360,channels=rgb(hue,Math.min(1,distance/radius),1),index=(y*size+x)*4;pixels.data[index]=channels[0];pixels.data[index+1]=channels[1];pixels.data[index+2]=channels[2];pixels.data[index+3]=Math.round(Math.min(1,radius-distance)*255);}
  context.putImageData(pixels,0,0);
 }
 function paint({keepHex=false}={}){
  if(!session)return;const {h,s,v}=session.hsv;session.draft=toHex(session.hsv);if(!keepHex)hexInput.value=session.draft.toUpperCase();
  dialog.querySelector('[data-wheel-new]').style.backgroundColor=session.draft;dialog.querySelector('[data-wheel-new-hex]').value=session.draft.toUpperCase();
  ranges.h.value=String(Math.round(h)%360);ranges.s.value=String(Math.round(s*100));ranges.v.value=String(Math.round(v*100));
  dialog.querySelector('[data-wheel-hue-output]').value=Math.round(h)%360+'°';dialog.querySelector('[data-wheel-saturation-output]').value=Math.round(s*100)+'%';dialog.querySelector('[data-wheel-value-output]').value=Math.round(v*100)+'%';
  canvas.setAttribute('aria-valuenow',String(Math.round(h)%360));canvas.setAttribute('aria-valuetext','Hue '+Math.round(h)%360+' degrees, saturation '+Math.round(s*100)+' percent, brightness '+Math.round(v*100)+' percent');
  const angle=h*Math.PI/180;marker.style.left=(50+Math.cos(angle)*s*50)+'%';marker.style.top=(50+Math.sin(angle)*s*50)+'%';marker.style.backgroundColor=session.draft;shade.style.opacity=String(1-v);
  ranges.s.style.setProperty('--wheel-range-end',toHex({h,s:1,v:1}));ranges.v.style.setProperty('--wheel-range-end',toHex({h,s,v:1}));validity();
 }
 function unenhance(input){const previous=enhanced.get(input);if(!previous)return;for(const [name,value]of Object.entries(previous)){if(value===null)input.removeAttribute(name);else input.setAttribute(name,value);}input.classList.remove('atelier-colour-input');enhanced.delete(input);}
 function enhance(input){if(input.type!=='color'){unenhance(input);return;}if(enhanced.has(input))return;enhanced.set(input,Object.fromEntries(['aria-haspopup','aria-controls','title'].map(name=>[name,input.getAttribute(name)])));input.classList.add('atelier-colour-input');input.setAttribute('aria-haspopup','dialog');input.setAttribute('aria-controls',id);if(!input.title)input.title='Open colour wheel';}
 function scan(root){if(root.nodeType!==Node.ELEMENT_NODE&&root!==document)return;if(root instanceof HTMLInputElement)enhance(root);root.querySelectorAll?.('input[type="color"]').forEach(enhance);}
 function stopWatch(){clearInterval(watchTimer);watchTimer=null;pointer=null;}
 function finish({restoreFocus=true}={}){
  const previous=session;session=null;stopWatch();if(dialog.open)dialog.close();if(!previous||!restoreFocus||disposed)return;
  if(previous.source.isConnected&&!previous.source.matches(':disabled')&&(!previous.owner||previous.owner.open))previous.source.focus({preventScroll:true});
 }
 function open(input){
  if(disposed||!(input instanceof HTMLInputElement)||input.type!=='color'||!input.isConnected||input.matches(':disabled')||input.readOnly||input.closest('[aria-disabled="true"]')||!input.getClientRects().length)return false;
  if(session){if(session.source===input)return true;finish({restoreFocus:false});}
  enhance(input);const original=normaliseHex(input.value);if(!original)return false;const owner=input.closest('dialog');if(owner&&!owner.open)return false;
  session={source:input,owner,original,draft:original,hsv:toHSV(original),stale:false,applying:false};
  const label=input.getAttribute('aria-label')||[...input.labels||[]].map(item=>item.textContent.trim()).join(' ')||input.title||'Colour';dialog.querySelector('#'+id+'-field').textContent=label.replace(/\s+/g,' ').slice(0,100);
  dialog.querySelector('[data-wheel-current]').style.backgroundColor=original;dialog.querySelector('[data-wheel-current-hex]').value=original.toUpperCase();
  try{dialog.showModal();}catch{session=null;return false;}paint();drawWheel();canvas.focus({preventScroll:true});watchTimer=setInterval(()=>{if(session)validity();},200);return true;
 }
 function apply(){
  if(!session||!validity())return false;const current=session,source=current.source;current.applying=true;source.value=current.draft;
  source.dispatchEvent(new Event('input',{bubbles:true}));source.dispatchEvent(new Event('change',{bubbles:true}));finish();return true;
 }
 function choosePoint(event,initial=false){const bounds=canvas.getBoundingClientRect(),dx=event.clientX-bounds.left-bounds.width/2,dy=event.clientY-bounds.top-bounds.height/2,radius=bounds.width/2,distance=Math.hypot(dx,dy);if(initial&&distance>radius+1)return false;session.hsv.h=(Math.atan2(dy,dx)*180/Math.PI+360)%360;session.hsv.s=clamp(distance/radius,0,1);paint();return true;}
 canvas.addEventListener('pointerdown',event=>{if(!session||event.button!==0||!choosePoint(event,true))return;event.preventDefault();event.stopPropagation();pointer=event.pointerId;canvas.setPointerCapture(pointer);canvas.focus({preventScroll:true});});
 canvas.addEventListener('pointermove',event=>{if(session&&pointer===event.pointerId){event.preventDefault();choosePoint(event);}});
 const endPointer=event=>{if(pointer!==event.pointerId)return;pointer=null;if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);};canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',()=>pointer=null);
 canvas.addEventListener('keydown',event=>{if(!session)return;const step=event.shiftKey?10:1;if(event.key==='ArrowLeft')session.hsv.h=(session.hsv.h-step+360)%360;else if(event.key==='ArrowRight')session.hsv.h=(session.hsv.h+step)%360;else if(event.key==='ArrowUp')session.hsv.s=clamp(session.hsv.s+step/100,0,1);else if(event.key==='ArrowDown')session.hsv.s=clamp(session.hsv.s-step/100,0,1);else if(event.key==='Home')session.hsv.h=0;else if(event.key==='End')session.hsv.h=359;else return;event.preventDefault();event.stopPropagation();paint();});
 for(const [component,input]of Object.entries(ranges))input.addEventListener('input',()=>{if(!session)return;session.hsv[component]=Number(input.value)/(component==='h'?1:100);paint();});
 hexInput.addEventListener('input',()=>{if(!session)return;const hex=normaliseHex(hexInput.value);if(hex){session.hsv=toHSV(hex);paint({keepHex:true});}else validity();});
 applyButton.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();apply();});dialog.querySelectorAll('[data-wheel-cancel],.colour-wheel-close').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();finish();}));
 dialog.addEventListener('cancel',event=>{event.preventDefault();event.stopPropagation();finish();});dialog.addEventListener('close',()=>{if(session&&!dialog.open)finish();});dialog.addEventListener('click',event=>{event.stopPropagation();if(event.target===dialog){const bounds=dialog.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)finish();}});
 function sourceClick(event){const input=event.target;if(!(input instanceof HTMLInputElement)||input.type!=='color'||dialog.contains(input))return;event.preventDefault();event.stopPropagation();open(input);}
 function sourceKey(event){if(!['Enter',' '].includes(event.key)||!(event.target instanceof HTMLInputElement)||event.target.type!=='color')return;event.preventDefault();event.stopPropagation();open(event.target);}
 function sourceChanged(event){if(session&&!session.applying&&event.target===session.source){session.stale=true;validity();}}
 document.addEventListener('click',sourceClick,true);document.addEventListener('keydown',sourceKey,true);document.addEventListener('input',sourceChanged,true);document.addEventListener('change',sourceChanged,true);
 const observer=new MutationObserver(records=>{let outside=false;for(const record of records){if(dialog.contains(record.target))continue;outside=true;if(record.type==='attributes'){if(record.target instanceof HTMLInputElement)enhance(record.target);}else for(const added of record.addedNodes)scan(added);}if(outside&&session)validity();});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['type','disabled','value','aria-disabled']});
 const resize=new ResizeObserver(drawWheel);resize.observe(disc);scan(document.body);
 function dispose(){if(disposed)return;disposed=true;finish({restoreFocus:false});observer.disconnect();resize.disconnect();document.removeEventListener('click',sourceClick,true);document.removeEventListener('keydown',sourceKey,true);document.removeEventListener('input',sourceChanged,true);document.removeEventListener('change',sourceChanged,true);document.querySelectorAll('.atelier-colour-input').forEach(unenhance);dialog.remove();}
 window.addEventListener('pagehide',dispose,{once:true});window.decaidColourWheel={open,apply,cancel:()=>finish(),refresh:()=>scan(document.body),dispose,getState:()=>({open:!!session&&dialog.open,original:session?.original||null,draft:session?.draft||null,valid:session?validity():false,stale:!!session?.stale})};
})();
