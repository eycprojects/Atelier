(() => {
 if(!document.body||window.decaidFontPicker)return;
 const items=new Map(),pendingSync=new Set();let active=null,sequence=0,disposed=false,syncScheduled=false;
 const fontControl=select=>select.hasAttribute('data-font-picker');
 function scheduleSync(select){pendingSync.add(select);if(syncScheduled)return;syncScheduled=true;queueMicrotask(()=>{syncScheduled=false;for(const source of pendingSync)if(source.isConnected)sync(source);pendingSync.clear();});}
 const node=(tag,className,text)=>{const element=document.createElement(tag);if(className)element.className=className;if(text!=null)element.textContent=text;return element;};
 const choices=select=>[...select.options].filter(option=>!option.hidden);
 const enabled=option=>!option.disabled&&!option.closest('optgroup[disabled]');
 const family=(select,option)=>option?.dataset.fontFamily||getComputedStyle(select).fontFamily||'system-ui, sans-serif';
 function visible(state){const source=state.select;return source.isConnected&&!source.disabled&&!state.wrapper.closest('[hidden]')&&!!state.button.getClientRects().length&&(!state.owner||state.owner.open);}
 function close({focus=false}={}){
  if(!active)return;const state=active;active=null;state.button.setAttribute('aria-expanded','false');state.button.removeAttribute('aria-activedescendant');state.menu.hidden=true;state.wrapper.classList.remove('is-open');
  if(focus&&visible(state))state.button.focus({preventScroll:true});
 }
 function position(){
  if(!active)return;const state=active;if(!visible(state)){close();return;}const rect=state.button.getBoundingClientRect();
  if(rect.bottom<12||rect.top>innerHeight-12){close();return;}
  const gutter=12,width=Math.min(Math.max(rect.width,300),innerWidth-gutter*2),left=Math.max(gutter,Math.min(rect.left,innerWidth-width-gutter));
  const below=Math.max(0,innerHeight-rect.bottom-gutter-8),above=Math.max(0,rect.top-gutter-8),up=below<Math.min(300,state.menu.scrollHeight)&&above>below;
  const available=up?above:below,maxHeight=Math.max(48,Math.min(380,available));state.menu.style.width=width+'px';state.menu.style.maxHeight=maxHeight+'px';state.menu.style.left=left+'px';
  const height=Math.min(state.menu.scrollHeight,maxHeight);state.menu.style.top=(up?rect.top-height-8:rect.bottom+8)+'px';state.menu.dataset.direction=up?'up':'down';
 }
 function reveal(state){const row=state.rows[state.activeIndex];if(!row)return;const top=row.offsetTop,bottom=top+row.offsetHeight;if(top<state.menu.scrollTop)state.menu.scrollTop=top;else if(bottom>state.menu.scrollTop+state.menu.clientHeight)state.menu.scrollTop=bottom-state.menu.clientHeight;}
 function highlight(state,index){
  if(index<0||index>=state.options.length||!enabled(state.options[index]))return;state.activeIndex=index;state.rows.forEach((row,i)=>row.classList.toggle('is-active',i===index));state.button.setAttribute('aria-activedescendant',state.rows[index].id);reveal(state);
 }
 function sync(select){
  const state=items.get(select);if(!state)return;const oldValue=state.options?.[state.activeIndex]?.value;state.options=choices(select);state.rows=[];state.menu.replaceChildren();
  const selected=state.options.find(option=>option.selected)||state.options[0],label=selected?.label||selected?.textContent||'Choose an option',stack=fontControl(select)?family(select,selected):'';
  state.value.textContent=label;state.value.title=label;state.value.style.fontFamily=stack;state.sample.style.fontFamily=stack;state.button.disabled=select.disabled;state.button.title=select.title||label;state.label=select.getAttribute('aria-label')||state.label;state.button.setAttribute('aria-label',state.label+': '+label);state.wrapper.dataset.fontKind=select.dataset.fontPicker||'choice';state.menu.dataset.fontKind=select.dataset.fontPicker||'choice';
  state.sample.hidden=!fontControl(select);
  state.sample.textContent=select.dataset.fontPicker==='clock'?'08:42':'Aa';
  for(const [index,option]of state.options.entries()){
   const row=node('div','font-picker-option'),title=node('span','font-picker-option-label',option.label||option.textContent),sample=node('span','font-picker-option-sample',select.dataset.fontSample||(select.dataset.fontPicker==='clock'?'08:42':'Make time for a quiet moment.')),mark=node('span','font-picker-option-check','✓');
   row.id=state.id+'-option-'+index;row.dataset.value=option.value;row.setAttribute('role','option');row.setAttribute('aria-selected',String(option.selected));row.setAttribute('aria-disabled',String(!enabled(option)));row.setAttribute('aria-label',option.label||option.textContent);sample.setAttribute('aria-hidden','true');sample.hidden=!fontControl(select);mark.setAttribute('aria-hidden','true');title.style.fontFamily=sample.style.fontFamily=fontControl(select)?family(select,option):'';row.append(title,sample,mark);state.menu.append(row);state.rows.push(row);
   row.addEventListener('pointerdown',event=>event.preventDefault());row.addEventListener('pointermove',()=>{if(active===state&&enabled(option))highlight(state,index);});row.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();commit(state,index);});
  }
  const selectedIndex=state.options.indexOf(selected),oldIndex=state.options.findIndex(option=>option.value===oldValue&&enabled(option));state.activeIndex=active===state&&oldIndex>=0?oldIndex:Math.max(0,selectedIndex);
  if(active===state){if(!visible(state)){close();return;}position();highlight(state,state.activeIndex);}
 }
 function open(select){
  if(disposed)return false;enhance(select);const state=items.get(select);if(!state||!visible(state)||!state.options.some(enabled))return false;if(active===state)return true;close();active=state;
  const destination=select.closest('dialog')||document.body;state.owner=select.closest('dialog');if(state.menu.parentElement!==destination)destination.append(state.menu);state.menu.hidden=false;state.wrapper.classList.add('is-open');state.button.setAttribute('aria-expanded','true');sync(select);position();
  const selected=state.options.findIndex(option=>option.selected&&enabled(option));highlight(state,selected>=0?selected:state.options.findIndex(enabled));state.button.focus({preventScroll:true});return true;
 }
 function commit(state,index){
  const option=state.options[index];if(active!==state||!visible(state)||!option||!enabled(option))return;const changed=state.select.value!==option.value;state.select.value=option.value;
  if(changed){state.select.dispatchEvent(new Event('input',{bubbles:true}));state.select.dispatchEvent(new Event('change',{bubbles:true}));}
  sync(state.select);close({focus:true});
 }
 function move(state,step){const available=state.options.map((option,index)=>enabled(option)?index:-1).filter(index=>index>=0),position=available.indexOf(state.activeIndex),next=Math.max(0,Math.min(available.length-1,position+step));highlight(state,available[next]);}
 function keydown(state,event){
  const key=event.key;if(key==='Escape'&&active!==state)return;if(['ArrowDown','ArrowUp','Home','End','Enter',' ','Escape'].includes(key)){event.preventDefault();event.stopPropagation();}
  if(key==='Escape'){if(active===state)close({focus:true});return;}
  if(key==='Tab'){if(active===state)close();return;}
  if(!['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(key)){
   if(key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){event.preventDefault();if(active!==state&&!open(state.select))return;const now=performance.now();state.search=now-(state.searchAt||0)>700?key:(state.search||'')+key;state.searchAt=now;const query=state.search.toLocaleLowerCase(),start=state.activeIndex+1;for(let n=0;n<state.options.length;n++){const index=(start+n)%state.options.length,option=state.options[index];if(enabled(option)&&(option.label||option.textContent).toLocaleLowerCase().startsWith(query)){highlight(state,index);break;}}}
   return;
  }
  if(active!==state){if(!open(state.select))return;if(key==='Home')highlight(state,state.options.findIndex(enabled));else if(key==='End')highlight(state,state.options.findLastIndex(enabled));return;}
  if(key==='ArrowDown')move(state,1);else if(key==='ArrowUp')move(state,-1);else if(key==='Home')highlight(state,state.options.findIndex(enabled));else if(key==='End')highlight(state,state.options.findLastIndex(enabled));else commit(state,state.activeIndex);
 }
 function enhance(select){
  if(!(select instanceof HTMLSelectElement)||items.has(select)||disposed)return;
  const id='atelier-font-picker-'+(++sequence),wrapper=node('div','font-picker'),button=node('button','font-picker-trigger'),value=node('span','font-picker-value'),sample=node('span','font-picker-trigger-sample'),arrow=node('span','font-picker-chevron','⌄'),menu=node('div','font-picker-menu');
  const label=select.getAttribute('aria-label')||select.labels?.[0]?.childNodes[0]?.textContent.trim()||'Choose an option';button.type='button';button.setAttribute('role','combobox');button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',id+'-list');sample.setAttribute('aria-hidden','true');arrow.setAttribute('aria-hidden','true');button.append(value,sample,arrow);wrapper.append(button);menu.id=id+'-list';menu.setAttribute('role','listbox');menu.setAttribute('aria-label',label+(fontControl(select)?' fonts':' options'));menu.hidden=true;
  const previous={hidden:select.hidden,tabindex:select.getAttribute('tabindex'),ariaHidden:select.getAttribute('aria-hidden')};select.after(wrapper);(select.closest('dialog')||document.body).append(menu);select.hidden=true;select.tabIndex=-1;select.setAttribute('aria-hidden','true');select.classList.add('font-picker-source');
  const state={id,select,wrapper,button,value,sample,menu,label,previous,options:[],rows:[],activeIndex:0,owner:select.closest('dialog')};items.set(select,state);button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(active===state)close({focus:true});else open(select);});button.addEventListener('keydown',event=>keydown(state,event));
  state.onChange=()=>sync(select);select.addEventListener('input',state.onChange);select.addEventListener('change',state.onChange);state.labelElement=select.closest('label');state.onLabel=event=>{if(event.target!==button&&!event.target.closest('button,input,a')&&!state.menu.contains(event.target)){event.preventDefault();open(select);}};state.labelElement?.addEventListener('click',state.onLabel);
  state.descriptors=new Map();for(const property of ['value','selectedIndex']){const original=Object.getOwnPropertyDescriptor(select,property),native=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,property);if(original||!native?.set)continue;state.descriptors.set(property,original);Object.defineProperty(select,property,{configurable:true,get(){return native.get.call(this);},set(value){native.set.call(this,value);scheduleSync(this);}});}
  sync(select);
 }
 function remove(state){if(active===state)close();state.select.removeEventListener('input',state.onChange);state.select.removeEventListener('change',state.onChange);state.labelElement?.removeEventListener('click',state.onLabel);for(const property of state.descriptors?.keys()||[])delete state.select[property];state.wrapper.remove();state.menu.remove();state.select.hidden=state.previous.hidden;for(const [attribute,value]of [['tabindex',state.previous.tabindex],['aria-hidden',state.previous.ariaHidden]]){if(value==null)state.select.removeAttribute(attribute);else state.select.setAttribute(attribute,value);}state.select.classList.remove('font-picker-source');items.delete(state.select);pendingSync.delete(state.select);}
 function scan(root){if(root instanceof HTMLSelectElement)enhance(root);root.querySelectorAll?.('select').forEach(enhance);}
 const observer=new MutationObserver(records=>{const dirty=new Set();for(const record of records){const select=record.target instanceof HTMLSelectElement?record.target:record.target.parentElement?.closest('select');if(select){enhance(select);dirty.add(select);}if(record.type==='childList')for(const added of record.addedNodes)if(added.nodeType===Node.ELEMENT_NODE)scan(added);}for(const state of items.values())if(!state.select.isConnected)remove(state);for(const select of dirty)sync(select);if(active&&!visible(active))close();});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-font-picker','data-font-family','data-font-sample','disabled','selected','label','aria-label','hidden','open']});
 const outside=event=>{if(active&&!active.wrapper.contains(event.target)&&!active.menu.contains(event.target))close();},closed=event=>{if(active&&event.target===active.owner&&!active.owner.open)close();},visibility=()=>{if(document.hidden)close();};
 document.addEventListener('pointerdown',outside,true);document.addEventListener('close',closed,true);document.addEventListener('visibilitychange',visibility);document.addEventListener('scroll',position,true);window.addEventListener('resize',position);
 function destroy(){if(disposed)return;disposed=true;close();observer.disconnect();document.removeEventListener('pointerdown',outside,true);document.removeEventListener('close',closed,true);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('scroll',position,true);window.removeEventListener('resize',position);for(const state of [...items.values()])remove(state);}
 window.addEventListener('pagehide',destroy,{once:true});window.decaidFontPicker={refresh:select=>{if(select){enhance(select);sync(select);}else{scan(document.body);items.forEach(state=>sync(state.select));}},open,close:()=>close({focus:true}),destroy,getState:()=>({open:!!active,label:active?.label||null,value:active?.select.value||null,count:items.size})};scan(document.body);
})();
