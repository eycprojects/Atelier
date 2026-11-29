function cloneProfile(profile){return JSON.parse(JSON.stringify(profile));}
function profileExecution(profile){const copy=cloneProfile(profile);delete copy.title;delete copy.notes;delete copy.author;return JSON.stringify(copy);}
function validateProfile(profile,dose){
 if(!profile.title?.trim())throw new Error('Enter a profile name.');
 if(!Number.isFinite(dose)||dose<0||dose>100)throw new Error('Set dose between 0 and 100 g.');
 if(!Number.isFinite(profile.target_weight)||profile.target_weight<0||profile.target_weight>2000)throw new Error('Set target yield between 0 and 2,000 g.');
 if(!profile.steps?.length)throw new Error('Add at least one brewing step.');
 for(const [i,step] of profile.steps.entries()){
  if(!step.name?.trim())throw new Error('Name step '+(i+1)+'.');
  for(const [key,min,max,label] of [['seconds',0,127,'duration'],['temperature',0,105,'temperature'],['volume',0,500,'volume']])if(!Number.isFinite(step[key])||step[key]<min||step[key]>max)throw new Error('Set step '+(i+1)+' '+label+' between '+min+' and '+max+'.');
  if(!['pressure','flow'].includes(step.pump))throw new Error('Select pressure or flow for step '+(i+1)+'.');
  const key=step.pump,max=key==='flow'?15:12;if(!Number.isFinite(step[key])||step[key]<0||step[key]>max)throw new Error('Set step '+(i+1)+' '+key+' between 0 and '+max+'.');
  if(step.weight!=null&&(!Number.isFinite(step.weight)||step.weight<0||step.weight>2000))throw new Error('Set a valid weight limit for step '+(i+1)+'.');
  if(step.exit&&(!['pressure','flow'].includes(step.exit.type)||!['over','under'].includes(step.exit.condition)||!Number.isFinite(step.exit.value)||step.exit.value<0||step.exit.value>(step.exit.type==='flow'?8:12)))throw new Error('Set a valid exit threshold for step '+(i+1)+'.');
  if(step.limiter&&(!Number.isFinite(step.limiter.value)||!Number.isFinite(step.limiter.range)||step.limiter.value<0||step.limiter.value>12||step.limiter.range<0||step.limiter.range>12))throw new Error('Set limiter value and range between 0 and 12 for step '+(i+1)+'.');
 }
 if(profile.target_volume!=null&&(!Number.isFinite(profile.target_volume)||profile.target_volume<0||profile.target_volume>500))throw new Error('Set target volume between 0 and 500 ml.');
 if(profile.tank_temperature!=null&&(!Number.isFinite(profile.tank_temperature)||profile.tank_temperature<0||profile.tank_temperature>110))throw new Error('Set tank temperature between 0 and 110 °C.');
 if(profile.target_volume_count_start!=null&&(!Number.isInteger(profile.target_volume_count_start)||profile.target_volume_count_start<0||profile.target_volume_count_start>profile.steps.length))throw new Error('Select a valid pre-infusion end step.');
 return profile;
}
function reorderProfileStep(profile,from,to){if(from<0||to<0||from>=profile.steps.length||to>=profile.steps.length||from===to)return false;const marked=profile.target_volume_count_start?profile.steps[profile.target_volume_count_start-1]:null;const [step]=profile.steps.splice(from,1);profile.steps.splice(to,0,step);if(marked)profile.target_volume_count_start=profile.steps.indexOf(marked)+1;return true;}
function insertProfileStep(profile,after,duplicate=false){const step=cloneProfile(profile.steps[after]);step.name=duplicate?step.name+' copy':'New step';profile.steps.splice(after+1,0,step);if(profile.target_volume_count_start>after+1)profile.target_volume_count_start++;return after+1;}
function removeProfileStep(profile,index){if(profile.steps.length<=1)return false;profile.steps.splice(index,1);if(profile.target_volume_count_start>=index+1)profile.target_volume_count_start--;return true;}
if(typeof module!=='undefined')module.exports={cloneProfile,profileExecution,validateProfile,reorderProfileStep,insertProfileStep,removeProfileStep};
