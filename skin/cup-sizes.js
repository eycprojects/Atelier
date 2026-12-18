(() => {
 'use strict';
 const key='decaidplus:cup-sizes:v1',min=10,max=250;
 const valid=value=>Number.isFinite(value)&&value>=min&&value<=max;
 let sizes={};
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  sizes=Object.fromEntries(Object.entries(saved).filter(([id,value])=>/^[a-z\d-]+$/.test(id)&&valid(value)));
 }catch{}
 window.decaidCupSizes={
  min,max,valid,get:id=>Object.hasOwn(sizes,id)?sizes[id]:undefined,
  set(id,value){
   if(!window.decaidCupPicker?.getCups().some(cup=>cup.id===id))throw Error('This cup is no longer in your collection.');
   if(window.decaidCupPicker.isLocked())throw Error('Finish the current machine operation before resizing cups.');
   if(value!==null&&!valid(value))throw Error('Enter a height from '+min+' to '+max+' mm.');
   const next={...sizes};
   if(value===null)delete next[id];else next[id]=value;
   localStorage.setItem(key,JSON.stringify(next));sizes=next;
   window.dispatchEvent(new CustomEvent('cupsizechange',{detail:{id}}));
  }
 };
})();
