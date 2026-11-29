(() => {
 const key='decaidplus:reduce-motion:v1',nativeMatchMedia=window.matchMedia.bind(window),system=nativeMatchMedia('(prefers-reduced-motion: reduce)');
 let local=false;try{local=localStorage.getItem(key)==='true';}catch{}
 const query=new EventTarget();query.media=system.media;query.onchange=null;
 Object.defineProperty(query,'matches',{get:()=>local||system.matches});
 query.addListener=callback=>query.addEventListener('change',callback);query.removeListener=callback=>query.removeEventListener('change',callback);
 let last=query.matches;
 function sync(){
  document.documentElement.dataset.atelierReducedMotion=String(query.matches);
  if(query.matches!==last){last=query.matches;const event=new Event('change');Object.defineProperties(event,{matches:{value:last},media:{value:query.media}});query.dispatchEvent(event);query.onchange?.(event);if(last)document.getAnimations().forEach(a=>a.cancel());}
  window.dispatchEvent(new Event('ateliermotionpreferencechange'));
 }
 // Preserve every unrelated media query. Existing animation modules share this
 // live query, so changing the preference does not require reloading the skin.
 window.matchMedia=function(value){return /^\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)$/.test(String(value).trim())?query:nativeMatchMedia(value);};
 system.addEventListener('change',sync);
 window.decaidMotionAccessibility={getState:()=>({enabled:local,system:system.matches,reduced:query.matches}),setEnabled(value){local=value===true;try{localStorage.setItem(key,String(local));}catch{}sync();}};
 sync();
})();
