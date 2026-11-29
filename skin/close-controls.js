(() => {
 'use strict';
 if(window.decaidCloseControls)return;
 const iconSelectors='.sheet-close,.colour-wheel-close,.completion-message-dismiss,.shot-summary-dismiss';
 const textSelectors='.wake-button,.completion-preview-controls>button,.completion-message-ok,[data-ghc-dismiss],[data-wheel-cancel],.cup-editor-cancel,[data-maintenance-cancel]';
 const cross='<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
 let disposed=false;
 function enhance(button){
  if(!(button instanceof HTMLButtonElement))return;
  const label=button.textContent.trim(),icon=button.matches(iconSelectors)&&(!label||/^[×✕✖xX]$/.test(label));
  button.dataset.atelierClose=icon?'icon':'label';button.classList.toggle('atelier-close-icon',icon);button.classList.toggle('atelier-close-label',!icon);
  if(icon){button.type='button';if(!button.getAttribute('aria-label')&&!button.getAttribute('aria-labelledby'))button.setAttribute('aria-label','Close');if(button.querySelector('svg[data-close-cross]')===null){button.innerHTML=cross;button.firstElementChild.dataset.closeCross='';}}
 }
 function scan(root=document){if(disposed)return;if(root.matches?.(iconSelectors+','+textSelectors))enhance(root);root.querySelectorAll?.(iconSelectors+','+textSelectors).forEach(enhance);}
 const observer=new MutationObserver(records=>{for(const record of records){if(record.type==='characterData'){const button=record.target.parentElement?.closest('button');if(button?.matches(iconSelectors+','+textSelectors))enhance(button);}else{if(record.target instanceof HTMLButtonElement&&record.target.matches(iconSelectors+','+textSelectors))enhance(record.target);for(const node of record.addedNodes)if(node.nodeType===Node.ELEMENT_NODE)scan(node);}}});
 observer.observe(document.body,{subtree:true,childList:true,characterData:true});scan();
 function dispose(){if(disposed)return;disposed=true;observer.disconnect();}
 window.addEventListener('pagehide',dispose,{once:true});window.decaidCloseControls={refresh:scan,dispose};
})();
