class DecaidClient {
 constructor(base,fetcher=globalThis.fetch.bind(globalThis)){this.base=base.replace(/\/$/,'');this.fetcher=fetcher;}
 async request(path,method='GET',body,options={}){
  if(globalThis.decaidHostManagement?.requiresNative(path,method,body)){globalThis.decaidHostManagement.open();throw Error('Use Decaid settings to authorize this management action.');}
  const maintenance=globalThis.decaidMaintenance?.getState();if(maintenance?.active&&maintenance.kind==='firmware'&&method==='GET'&&path.startsWith('/api/v1/machine/')&&!/^\/api\/v1\/machine\/firmware(?:[/?]|$)/.test(path))throw new Error('Machine readings pause during the firmware update.');
  const abort=new AbortController(),timeoutMs=Math.max(1000,Math.min(180000,Number(options.timeoutMs)||15000)),timeout=setTimeout(()=>abort.abort(),timeoutMs);
  try{const response=await this.fetcher(this.base+path,{method,signal:abort.signal,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});const raw=await response.text();let value;try{value=raw?JSON.parse(raw):null;}catch{value=raw;}if(!response.ok)throw new Error(value&&typeof value==='object'?(value.message||value.details||value.error||'Decaid request failed ('+response.status+')'):'Decaid request failed ('+response.status+')');return value;}catch(e){if(abort.signal.aborted)throw new Error('Decaid did not respond within '+Math.round(timeoutMs/1000)+' seconds');throw e;}finally{clearTimeout(timeout);}
 }
 devices(){return this.request('/api/v1/devices');}
 createProfile(profile,parentId){return this.request('/api/v1/profiles','POST',{profile,parentId});}
 updateProfile(id,profile){return this.request('/api/v1/profiles/'+encodeURIComponent(id),'PUT',{profile});}
 deleteProfile(id){return this.request('/api/v1/profiles/'+encodeURIComponent(id),'DELETE');}
 setProfileVisibility(id,visibility){return this.request('/api/v1/profiles/'+encodeURIComponent(id)+'/visibility','PUT',{visibility});}
 exportProfiles(){return this.request('/api/v1/profiles/export?includeHidden=true&includeDeleted=true');}
 importProfiles(records){return this.request('/api/v1/profiles/import','POST',records);}
 display(){return this.request('/api/v1/display');}
 brightness(value){return this.request('/api/v1/display/brightness','PUT',{brightness:value});}
 settings(){return this.request('/api/v1/settings');}
 setSettings(body){return this.request('/api/v1/settings','POST',body);}
 profiles(){return this.request('/api/v1/profiles');}
 workflow(){return this.request('/api/v1/workflow');}
 setWorkflow(body){return this.request('/api/v1/workflow','PUT',body);}
 machineInfo(){return this.request('/api/v1/machine/info');}
 state(){return this.request('/api/v1/machine/state');}
 command(state){if(!['espresso','idle','steam','flush','steamRinse','hotWater','sleeping'].includes(state))throw new Error('Unsupported machine command');return this.request('/api/v1/machine/state/'+state,'PUT');}
 scan(){return this.request('/api/v1/devices/scan?connect=false&quick=true');}
 connect(id){return this.request('/api/v1/devices/connect','PUT',{deviceId:id});}
 disconnect(id){return this.request('/api/v1/devices/disconnect','PUT',{deviceId:id});}
 tareScale(){return this.request('/api/v1/scale/tare','PUT');}
 scaleInfo(){return this.request('/api/v1/scale/info');}
}
if(typeof module!=='undefined')module.exports={DecaidClient};
