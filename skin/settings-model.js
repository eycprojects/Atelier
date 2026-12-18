((root)=>{
 const number=(key,label,min,max,step=1,note='')=>({key,label,type:'number',min,max,step,note});
 const toggle=(key,label,note='')=>({key,label,type:'boolean',note});
 const choice=(key,label,options,note='')=>({key,label,type:'enum',options,note});
 const form=(id,title,path,fields,options={})=>({id,title,path,method:'POST',fields,...options});
 const forms={
  flow:form('flow','Stop-at-target calibration','/api/v1/settings',[number('weightFlowMultiplier','Weight flow lookahead',0,10,.1,'Higher values stop a shot earlier; default 1.0.'),number('volumeFlowMultiplier','Volume lookahead · seconds',0,10,.05,'Default 0.3 seconds.'),number('hotWaterFlowMultiplier','Hot water lookahead · seconds',0,10,.05)]),
  steam:form('steam','Steam','/api/v1/workflow',[{...number('targetTemperature','Steam temperature · °C',0,165,1,'0 turns the steam heater off; DE1 range 135–160 °C.'),zeroOrMin:135,de1Max:160},number('duration','Maximum duration · seconds',0,255,1,'Maximum operating time. Steam-heater preheating is controlled separately.'),number('flow','Steam flow · ml/s',.4,2.5,.05)],{method:'PUT',root:'steamSettings',machine:true}),
  hotwater:form('hotwater','Hot water','/api/v1/workflow',[number('targetTemperature','Water temperature · °C',0,100),number('volume','Target volume · ml',0,255),number('duration','Maximum duration · seconds',0,255),number('flow','Water flow · ml/s',1,10,.1)],{method:'PUT',root:'hotWaterData',machine:true}),
  flush:form('flush','Flush','/api/v1/workflow',[number('targetTemperature','Water temperature · °C',5,95),number('duration','Duration · seconds',0,255),number('flow','Flow · ml/s',1,8,.1)],{method:'PUT',root:'rinseData',machine:true}),
  tank:form('tank','Water tank','/api/v1/machine/settings',[number('tankTemp','Tank temperature · °C',0,40,1,'0 disables tank heating.')],{machine:true}),
  advanced:form('advanced','Before espresso starts','/api/v1/machine/settings/advanced',[number('heaterIdleTemp','Idle heater temperature · °C',0,99),number('heaterPh1Flow','Warm-up flow · ml/s',0,10,.1),number('heaterPh2Flow','Stabilisation flow · ml/s',0,10,.1),number('heaterPh2Timeout','Stabilisation timeout · seconds',0,60)],{machine:true}),
  refill:form('refill','Refill kit','/api/v1/machine/settings/advanced',[choice('refillKitSetting','Refill-kit override',[[2,'Automatic'],[1,'Force on'],[0,'Force off']],'Uses the connected machine’s retained setting.')],{machine:true}),
  voltage:form('voltage','Voltage','/api/v1/machine/settings/advanced',[choice('heaterVoltage','Mains voltage region',[[120,'110–120 V'],[230,'220–240 V']],'Choose the region matching the machine’s electrical rating. Restart the machine after saving.')],{machine:true}),
  fan:form('fan','Fan','/api/v1/machine/settings',[number('fan','Fan threshold · °C',0,50)],{machine:true}),
  flowcalibration:form('flowcalibration','Flow estimation','/api/v1/machine/calibration',[number('flowMultiplier','Flow estimation multiplier',.13,2,.01)],{machine:true}),
  cupwarmer:form('cupwarmer','Cup warmer','/api/v1/machine/cupWarmer',[number('temperature','Target temperature · °C',0,80,1,'0 turns heating off.'),toggle('enabled','Manual heating','The machine resets manual heating to off after a power cycle.')],{method:'PUT',machine:true,preserve:['enabled']}),
  preheat:form('preheat','Scheduled cup warming','/api/v1/machine/cupWarmer/preheat',[toggle('enabled','Warm cups before scheduled wake'),number('leadMinutes','Start before wake · minutes',0,120)],{method:'PUT',machine:true}),
  charging:form('charging','Smart charging','/api/v1/settings',[choice('chargingMode','Charging mode',[['disabled','Disabled'],['longevity','Battery longevity'],['balanced','Balanced'],['highAvailability','High availability']]),toggle('nightModeEnabled','Night charging schedule'),{key:'nightModeSleepTime',label:'Night starts',type:'time'}, {key:'nightModeMorningTime',label:'Morning starts',type:'time'}]),
  app:form('app','Decaid settings','/api/v1/settings',[toggle('automaticUpdateCheck','Check for app updates automatically'),choice('gatewayMode','Gateway mode',[['disabled','Disabled'],['tracking','Tracking'],['full','Full gateway']],'Full gateway delegates shot control to the skin.'),choice('logLevel','Log level',['ALL','FINEST','FINER','FINE','CONFIG','INFO','WARNING','SEVERE','SHOUT','OFF'].map(v=>[v,v])),toggle('blockOnNoScale','Require a scale before brewing'),toggle('blockTareDuringShot','Block app tare during a shot'),toggle('stopHotWaterAtWeight','Stop hot water by scale weight'),choice('scalePowerMode','Scale when the machine sleeps',[['disabled','Leave scale on'],['displayOff','Turn display off'],['disconnect','Disconnect scale']]),toggle('lowBatteryBrightnessLimit','Dim the display on low battery')]),
  brightness:form('brightness','Display brightness','/api/v1/display',[number('brightness','Brightness · %',0,100)],{readKey:'requestedBrightness',writePath:'/api/v1/display/brightness',method:'PUT'}),
  wakelock:form('wakelock','Keep the display awake','/api/v1/settings',[toggle('keepAwake','Keep tablet display awake while Decaid runs')]),
  presence:form('presence','Presence and sleep','/api/v1/presence/settings',[toggle('userPresenceEnabled','Track user presence'),number('sleepTimeoutMinutes','Sleep after inactivity · minutes',0,240,1,'0 disables automatic machine sleep.')]),
  scale:form('scale','Scale preferences','/api/v1/settings',[toggle('blockOnNoScale','Require a scale before brewing'),toggle('blockTareDuringShot','Block tare during a shot'),choice('scalePowerMode','Scale while sleeping',[['disabled','Leave on'],['displayOff','Display off'],['disconnect','Disconnect']])])
 };
 const entries=[
  ["Atelier","overview","Overview"],
  ["Atelier","atelier-theme","Atelier themes"],
  ["Brewing","profiles","Recipes & profiles"],
  ["Brewing","history","Shot history"],
  ["Brewing","recipe-buttons","Recipe buttons"],
  ["Brewing","yield-bar","Yield bar"],
  ["Brewing","brew-button","Brew button"],
  ["Brewing","services","Service buttons"],
  ["Brewing","flush","Flush","flush"],
  ["Brewing","steam","Steam","steam"],
  ["Brewing","hotwater","Hot water","hotwater"],
  ["Brewing","advanced","Before espresso starts","de1advanced"],
  ["Brewing","flow","Flow calibration","flowmultiplier"],
  ["Devices & machine","machine","Machine","ble_machine"],
  ["Devices & machine","scale","Scale","ble_scale"],
  ["Devices & machine","grinder","Grinder","ble_grinder"],
  ["Devices & machine","status","Machine status"],
  ["Devices & machine","tank","Water tank","watertank"],
  ["Devices & machine","cupwarmer","Cup warmer","cupwarmer",true],
  ["Devices & machine","lighting","Lighting","ledstrip",true],
  ["Devices & machine","machine-info","Machine information","machineinfo"],
  ["Look & motion","startup","Loading screen"],
  ["Look & motion","appearance","Machine appearance"],
  ["Look & motion","model-interaction","3D interaction"],
  ["Look & motion","cups","Cup collection"],
  ["Look & motion","cup-behaviour","Cup behaviour"],
  ["Look & motion","machine-glow","Machine glow"],
  ["Look & motion","shot-visual","Shot visual"],
  ["Look & motion","graph-appearance","Graph appearance"],
  ["Look & motion","view-switcher","Brew / Graphs tabs"],
  ["Look & motion","shot-summary","Shot summary"],
  ["Look & motion","completion-glow","Completion glow"],
  ["Look & motion","completion-messages","Drink messages"],
  ["Look & motion","sidebar-appearance","Sidebar appearance"],
  ["Look & motion","haptics","Haptics"],
  ["Sleep & display","sleep-clock","Sleep clock & quotes"],
  ["Sleep & display","presence","Presence detection","presence"],
  ["Sleep & display","screensaver","Screen saver","screensaver"],
  ["Sleep & display","brightness","Brightness","brightness"],
  ["Sleep & display","display-size","Display size","fontsize"],
  ["Sleep & display","motion-accessibility","Motion & accessibility"],
  ["Sleep & display","wakelock","Wake lock","wakelock"],
  ["Sleep & display","charging","Smart charging","usbchargermode"],
  ["Preferences","language","Language","language"],
  ["Preferences","temperature","Temperature units","tempunit"],
  ["Preferences","theme","Theme","theme"],
  ["Preferences","skins","Active skin","appearance"],
  ["Preferences","shortcuts","Keyboard shortcuts","keyboard_shortcuts"],
  ["Preferences","app","Decaid settings","rea"],
  ["Maintenance & calibration","clean","Clean","maint_cleaning"],
  ["Maintenance & calibration","descale","Descale","maint_descaling"],
  ["Maintenance & calibration","transport","Transport mode","maint_airpurge"],
  ["Maintenance & calibration","flowcalibration","Flow estimation"],
  ["Maintenance & calibration","sensors","Sensor calibration","calib_sensors"],
  ["Maintenance & calibration","steam-calibration","Steam temperature","calib_steam"],
  ["Maintenance & calibration","loadcell","Load cells","calib_loadcell",true],
  ["Maintenance & calibration","refill","Refill kit","calib_refillkit"],
  ["Maintenance & calibration","fan","Fan","calib_fan"],
  ["Maintenance & calibration","voltage","Voltage","calib_voltage"],
  ["Maintenance & calibration","reset","Default load settings","calib_defaultload"],
  ["Maintenance & calibration","firmware","Firmware update","firmware"],
  ["Extensions","plugins","Plugins","plugins"],
  ["Extensions","shot-upload","Shot uploader","shotupload"],
  ["Extensions","homeassistant","Home Assistant","homeassistant"],
  ["Help","about","About Atelier"],
  ["Help","quickstart","Quick start guide","quickstart"],
  ["Help","support","Talk to Decent","talkdecent"],
  ["Help","feedback","Send feedback","feedback"],
  ["Help","account","Decent account"]
 ].map(([group,id,label,source,bengleOnly])=>({group,id,label,source,bengleOnly:!!bengleOnly}));
 const parents={'machine-glow':'appearance','model-interaction':'appearance','cup-behaviour':'cups'};
 for(const entry of entries)entry.parent=parents[entry.id]||null;
 entries.find(entry=>entry.id==='quickstart').terms='brew temperature adjust recipe steps slider keypad restore saved';
 entries.find(entry=>entry.id==='temperature').terms='Celsius Fahrenheit °C °F';
 const searchEntries=[
  {id:'water-gauge',target:'tank',label:'Water gauge',anchor:'.tank-gauge-settings',terms:'level indicator tank sight glass strip status line millilitres millimetres refill'},
  {id:'recipes-management',target:'profiles',label:'Recipe management & backups',anchor:'.recipe-management',terms:'delete recover restore trash library database backup export import share duplicate undo redo'},
  {id:'overview-reset',target:'overview',label:'Reset Atelier settings',anchor:'.atelier-reset-card',terms:'reset restore defaults interface preferences backup recovery'},
  {id:'status-wave',target:'status',label:'Wave colour & finish',anchor:'.status-wave-settings',terms:'blue water tide wave colour color picker dither glow luminous starlight'},
  {id:'appearance-equipment',target:'appearance',label:'Portafilter, handles & tablet',anchor:'.machine-equipment-settings',terms:'portafilter bottomless double spout spouted tea basket handles olive wood black resin oak purple '+(root.atelierStudioTablet?.name||'Modern Tablet')+' Original Tablet frame graphite mirror Atelier screen mirroring display'},
  {id:'appearance-finish',target:'appearance',label:'Machine finish, panel & grille',anchor:'.machine-edition',terms:'machine edition colour color matte black white aluminium aluminum front panel grill grille drip tray'},
  {id:'appearance-size',target:'appearance',label:'Machine size & shot camera',anchor:'.machine-default-size',terms:'default machine size zoom enlarge camera shot animation'},
  {id:'appearance-lighting',target:'appearance',label:'Lighting & realism',anchor:'.scene-lighting-settings',terms:'natural studio cafe dramatic lighting brightness reflections realism shadows'},
  {id:'appearance-logos',target:'appearance',label:'Front & rear Decent logos',anchor:'.machine-logo-setting',terms:'decent espresso logo front rear branding'},
  {id:'yield-number',target:'yield-bar',label:'Target number animations',anchor:'.yield-number-settings',terms:'target weight number size growth soft bloom spring pop digit roll gold glint elastic nudge sparkle trail'},
  {id:'pixel-scenes',target:'yield-bar',label:'Pixel coffee rituals',anchor:'.pixel-yield-settings',terms:'pixel art morning afternoon evening time day dog dachshund glass lens bubble rim blur'},
 ];
 for(const entry of searchEntries)entry.group=entries.find(e=>e.id===entry.target).group;
 function searchText(entry){const fields=forms[entry.id]?.fields||[];return [entry.group,entry.label,entry.source||'',entry.terms||'',...fields.flatMap(field=>[field.label,field.key,field.note||''])].join(' ');}
 function parse(field,raw,{bengle=false}={}){
  if(field.type==='boolean')return !!raw;
  if(field.type==='enum'){const found=field.options.find(([value])=>String(value)===String(raw));if(!found)throw Error('Choose a valid '+field.label.toLowerCase()+'.');return found[0];}
  if(field.type==='string'){const value=String(raw);if(value.length>2000)throw Error(field.label+' is too long.');return value;}
  if(field.type==='time'){if(!/^\d{2}:\d{2}$/.test(raw))throw Error('Enter a time for '+field.label.toLowerCase()+'.');const [h,m]=raw.split(':').map(Number);if(h>23||m>59)throw Error('Enter a valid time.');return h*60+m;}
  if(raw===''||raw==null)throw Error('Enter '+field.label.toLowerCase()+'.');const value=Number(raw),max=field.de1Max&&!bengle?field.de1Max:field.max;
  if(!Number.isFinite(value)||value<field.min||value>max||(field.step===1&&!Number.isInteger(value))||(field.zeroOrMin&&value!==0&&value<field.zeroOrMin))throw Error(field.label+' must be '+(field.zeroOrMin?'0 or '+field.zeroOrMin:field.min)+'–'+max+'.');
  return value;
 }
 function patch(form,baseline,changes){const changed=Object.fromEntries(Object.entries(changes).filter(([key,value])=>!Object.is(baseline[key],value)));if(Object.keys(changed).length)for(const key of form.preserve||[])if(!(key in changed)&&baseline[key]!==undefined)changed[key]=baseline[key];return form.root?{[form.root]:changed}:changed;}
 function hasChanges(form,payload){return Object.keys(form.root?payload[form.root]:payload).length>0;}
 function sensorCorrection(target,current,reported,measured){if(![current,reported,measured].every(v=>Number.isFinite(v)&&v>=-32768&&v<=32767.9999))throw Error('Enter a valid calibration measurement.');if(reported===0)throw Error('Capture a non-zero machine reading before calibration.');const ratio=measured/reported;if(target!=='temperature'&&(ratio<.75||ratio>1.33))throw Error('The measurement must be between 0.75× and 1.33× the machine reading. Check the capture and measurement.');return{payload:{de1ReportedValue:reported,measuredValue:measured},preview:target==='temperature'?current+measured-reported:current*ratio};}
 function sensorAbsolute(target,current,desired){if(![current,desired].every(v=>Number.isFinite(v)&&v>=-32768&&v<=32767.9999)||target!=='temperature'&&current===0)throw Error('Read a valid current calibration before restoring.');return{de1ReportedValue:current,measuredValue:desired};}
 function schedule(raw){const minutes=parse({type:'time',label:'Wake time'},raw.time),duration=raw.keepAwakeFor===''||raw.keepAwakeFor==null?null:Number(raw.keepAwakeFor);if(duration!==null&&(!Number.isInteger(duration)||duration<1||duration>720))throw Error('Keep-awake duration must be 1–720 minutes, or leave it empty.');const days=[...new Set(raw.daysOfWeek||[])].map(Number);if(days.some(d=>!Number.isInteger(d)||d<1||d>7))throw Error('Choose valid weekdays.');return{time:String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0'),daysOfWeek:days.sort(),enabled:!!raw.enabled,keepAwakeFor:duration};}
 const colorTo16=hex=>{if(!/^#[a-f\d]{6}$/i.test(hex))throw Error('Choose a valid colour.');return hex.slice(1).match(/../g).map(c=>c+'00').join('').toUpperCase();};
 const colorFrom16=value=>/^[a-f\d]{12}$/i.test(value)?'#'+[0,4,8].map(i=>value.slice(i,i+2)).join(''):'#000000';
 const api={forms,entries,parents,searchEntries,searchText,parse,patch,hasChanges,sensorCorrection,sensorAbsolute,schedule,colorTo16,colorFrom16};root.AtelierSettingsModel=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
