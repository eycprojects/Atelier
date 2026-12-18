(function(root){
 const finite=v=>typeof v==='number'&&Number.isFinite(v),at=v=>typeof v==='string'?Date.parse(v):finite(v)?v:NaN;
 function graph(shot){
  if(!shot||typeof shot.id!=='string'||!Array.isArray(shot.measurements))throw Error('This shot has no recorded graph.');
  const rows=shot.measurements.slice(0,24000),times=rows.map(r=>at(r.machine?.timestamp)).filter(Number.isFinite),start=times.length?Math.min(...times):NaN,samples=[];
  for(const row of rows){const m=row.machine,t=at(m?.timestamp);if(!Number.isFinite(t)||!Number.isFinite(start))continue;const time=(t-start)/1000;samples.push({time,source:'machine',pressure:finite(m.pressure)?m.pressure:null,flow:finite(m.flow)?m.flow:null,temperature:finite(m.groupTemperature)?m.groupTemperature:finite(m.mixTemperature)?m.mixTemperature:null});const w=row.scale,st=at(w?.timestamp);samples.push({time:Number.isFinite(st)?Math.max(0,(st-start)/1000):time,source:'scale',weight:finite(w?.weight)?w.weight:null});}
  samples.sort((a,b)=>a.time-b.time);return{shotId:'history:'+shot.id,revision:1,running:false,recording:false,connected:true,hasScale:samples.some(s=>finite(s.weight)),profileName:shot.workflow?.profile?.title||'Saved shot',profileTemperature:null,samples};
 }
 function summary(shot){const g=graph(shot),m=g.samples.filter(s=>s.source==='machine').at(-1),w=g.samples.filter(s=>s.source==='scale'&&finite(s.weight)).at(-1);return{recipe:g.profileName,completedAt:at(shot.timestamp),time:m?.time||0,weight:w?.weight??null,dose:shot.workflow?.context?.targetDoseWeight??null,targetYield:finite(shot.workflow?.context?.targetYield)?shot.workflow.context.targetYield:finite(shot.workflow?.profile?.target_weight)?shot.workflow.profile.target_weight:null,historyId:shot.id};}
 function browser({request,isIdle=()=>true,current=()=>null}){
  let offset=0,rows=[],total=Infinity,position=-1,selected=null,epoch=0,busy=false,anchored=false;
  const reset=()=>{epoch++;offset=0;rows=[];total=Infinity;position=-1;selected=null;anchored=false;};
  async function browse(delta){
   if(busy||!isIdle())return null;busy=true;const token=epoch;
   const valid=()=>token===epoch&&isIdle();
   async function more(){const data=await request('/api/v1/shots?limit=30&offset='+offset);if(!valid())return false;const items=Array.isArray(data.items)?data.items:[];offset+=items.length;rows.push(...items);total=Number.isFinite(data.total)?data.total-offset+rows.length:rows.length;if(!items.length)total=rows.length;return true;}
   try{
    if(!anchored){if(!await more())return null;const latest=current(),start=at(latest?.startedAt),end=at(latest?.completedAt);if(latest?.historyId||Number.isFinite(start)&&Number.isFinite(end)){const match=rows.findIndex(r=>{if(latest.historyId)return r.id===latest.historyId;const t=at(r.timestamp);return t>=start-5000&&t<=end+2000&&r.workflow?.profile?.title===latest.recipe;});if(match>=0)rows=rows.slice(match+1),total=Math.max(0,total-match-1);}
     anchored=true;
    }
    let next=Math.max(-1,position+Math.sign(delta));
    if(next>=rows.length&&rows.length<total){if(!await more())return null;}
    next=Math.min(next,rows.length-1);if(!valid())return null;
    if(next===-1){selected=null;position=-1;return{latest:true};}
    if(next===position)return{summary:summary(selected),position:position+1,total};
    const shot=await request('/api/v1/shots/'+encodeURIComponent(rows[next].id));if(!valid())return null;graph(shot);selected=shot;position=next;return{summary:summary(shot),position:position+1,total};
   }finally{busy=false;}
  }
  return{browse,reset,setKnownOlderCount(count){if(!anchored&&Number.isFinite(count))total=Math.max(0,count);},getSelected:()=>selected,getState:()=>({id:selected?.id||null,position,canOlder:position+1<total,canNewer:position>=0})};
 }
 const api={graph,summary,browser};if(typeof module!=='undefined')module.exports=api;else root.AtelierShotHistoryData=api;
})(globalThis);
