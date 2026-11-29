(() => {
 'use strict';
 const dialog=document.querySelector('.atelier-settings'),content=dialog?.querySelector('.settings-content');if(!content)return;
 const entries=new Map();let disposed=false;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e;};
 function add(element,panel){if(!element||entries.has(element))return;element.classList.add('settings-live-preview');entries.set(element,{element,panel});}
 function wrapSample(sample,button,panel){if(!sample)return null;if(sample.parentElement.classList.contains('settings-preview-group'))return sample.parentElement;const group=make('section','settings-card settings-preview-group');sample.before(group);group.append(sample);if(button)group.append(button);return group;}
 function scan(){
  if(disposed)return;
  for(const panel of dialog.querySelectorAll('.settings-panel')){
   const id=panel.dataset.settingsPanel;
   if(id==='completion-glow'){const sample=panel.querySelector('.completion-inline-preview');if(sample&&!sample.parentElement.classList.contains('settings-preview-group')){const next=sample.nextElementSibling,group=wrapSample(sample,next?.tagName==='BUTTON'?next:null,panel),intro=group.closest('.completion-settings-card');if(intro)intro.before(group);}}
   if(id==='recipe-buttons'){const demo=panel.querySelector('.recipe-demo-wrap');if(demo&&!demo.dataset.previewMoved){const heading=panel.querySelector('.settings-panel-heading');heading?.after(demo);demo.dataset.previewMoved='true';}}
   if(id==='shot-summary'){const sample=panel.querySelector('.profile-confirmation-preview');if(sample&&!sample.parentElement.classList.contains('settings-preview-group')){const owner=sample.closest('.profile-confirmation-settings'),replay=[...owner.querySelectorAll('button')].find(b=>b.textContent==='Replay selected-profile animation');wrapSample(sample,replay,panel);}}
   const selectors=['.graph-style-demo','.shot-visual-preview-card','.view-switcher-card:has(.view-switcher-preview)','.shot-summary-preview','.yield-number-preview','.recipe-demo-wrap','.settings-preview-group','.quote-sample','.sleep-settings-heading','.startup-status-preview'];
   for(const selector of selectors)for(const element of panel.querySelectorAll(selector))add(element,panel);
   if(id==='yield-bar')add(panel.querySelector('.yield-live-preview')?.closest('.settings-card'),panel);
   if(id==='completion-messages')add(panel.querySelector('.completion-message-sample')?.closest('.settings-card'),panel);
  }
 }
 // Previews stay in document flow. Docking changed their size and scroll
 // clearance mid-scroll, allowing controls to slide underneath the preview.
 const observer=new MutationObserver(records=>{if(records.some(record=>record.type==='childList'&&record.target.matches?.('.settings-panel,.settings-content,.settings-card,.graph-appearance-workspace')))scan();});observer.observe(dialog,{subtree:true,childList:true});scan();
 window.decaidSettingsPreviewLayout={refresh:scan,getState:()=>({previews:entries.size,pinned:[]})};
 window.addEventListener('pagehide',()=>{disposed=true;observer.disconnect();entries.clear();},{once:true});
})();
