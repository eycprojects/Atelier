import * as THREE from 'three';

export const MODEL_INTERACTION_KEY = 'decaidplus:model-interaction:v1';
export const MODEL_INTERACTION_DEFAULTS = Object.freeze({mode:'orbit',allowBack:false,allowBottom:false,placement:'left',rotationSensitivity:1,zoomSensitivity:1,minZoom:.65,maxZoom:2.2,defaultZoom:1.15,damping:.1});
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const finite=(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback;
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
const difference=(from,to)=>wrap(to-from);

export function normalizeModelPreferences(value={}) {
 const defaults=MODEL_INTERACTION_DEFAULTS,mode=['orbit','side-to-side','free'].includes(value.mode)?value.mode:defaults.mode;
 const minZoom=clamp(finite(value.minZoom,defaults.minZoom),.45,1),maxZoom=clamp(finite(value.maxZoom,defaults.maxZoom),1,3);
 return {mode,allowBack:mode==='free'||value.allowBack===true,allowBottom:value.allowBottom===true,placement:value.placement==='right'?'right':'left',rotationSensitivity:clamp(finite(value.rotationSensitivity,defaults.rotationSensitivity),.25,3),zoomSensitivity:clamp(finite(value.zoomSensitivity,defaults.zoomSensitivity),.25,3),minZoom,maxZoom,defaultZoom:clamp(finite(value.defaultZoom,defaults.defaultZoom),Math.max(.8,minZoom),Math.min(1.5,maxZoom)),damping:clamp(finite(value.damping,defaults.damping),0,.25)};
}

export function constrainOrbit(value,preferences,home) {
 const theta=preferences.allowBack?wrap(value.theta):clamp(value.theta,-Math.PI/2,Math.PI/2);
 return {theta,phi:preferences.mode==='side-to-side'?home.phi:clamp(value.phi,.08,preferences.allowBottom?Math.PI-.08:Math.PI/2),radius:clamp(value.radius,home.radius/preferences.maxZoom,home.radius/preferences.minZoom)};
}

// Behind the machine, retract before turning so the camera travels outside the model.
export function createCameraTransition({start,end,fromFocus,toFocus,duration,now,safeRadius}) {
 const from=new THREE.Spherical().setFromVector3(start.clone().sub(fromFocus)),to=new THREE.Spherical().setFromVector3(end.clone().sub(toFocus));
 return {start:start.clone(),end:end.clone(),fromFocus:fromFocus.clone(),toFocus:toFocus.clone(),duration,started:now,from,to,around:Math.abs(wrap(from.theta))>Math.PI/2+.01||Math.abs(wrap(to.theta))>Math.PI/2+.01,safeRadius:Math.max(finite(safeRadius,0),from.radius,to.radius)};
}

export function sampleCameraTransition(transition,progress,position,focus,arcHeight=0) {
 const t=clamp(progress,0,1),smooth=value=>value*value*(3-2*value);
 if(!transition.around){const e=smooth(t);position.lerpVectors(transition.start,transition.end,e);focus.lerpVectors(transition.fromFocus,transition.toFocus,e);position.y+=Math.sin(t*Math.PI)*arcHeight;return;}
 const from=transition.from,to=transition.to;let radius,phi,theta;
 if(t<.22){const p=smooth(t/.22);radius=THREE.MathUtils.lerp(from.radius,transition.safeRadius,p);phi=from.phi;theta=from.theta;focus.copy(transition.fromFocus);}
 else if(t<.78){const p=smooth((t-.22)/.56);radius=transition.safeRadius;phi=THREE.MathUtils.lerp(from.phi,to.phi,p);theta=from.theta+difference(from.theta,to.theta)*p;focus.lerpVectors(transition.fromFocus,transition.toFocus,p);}
 else{const p=smooth((t-.78)/.22);radius=THREE.MathUtils.lerp(transition.safeRadius,to.radius,p);phi=to.phi;theta=to.theta;focus.copy(transition.toFocus);}
 position.setFromSpherical(new THREE.Spherical(radius,phi,theta)).add(focus);
}

export function createMachineInteraction({camera,focus,element,homePosition=camera.position.clone(),homeFocus=focus.clone(),reducedMotion=()=>false,onUserStart=()=>{},onChange=()=>{},storage=globalThis.localStorage,now=()=>performance.now()}) {
 const homeSpherical=new THREE.Spherical().setFromVector3(homePosition.clone().sub(homeFocus));
 const home={theta:homeSpherical.theta,phi:homeSpherical.phi,radius:homeSpherical.radius};
 let preferences={...MODEL_INTERACTION_DEFAULTS};try{preferences=normalizeModelPreferences(JSON.parse(storage?.getItem(MODEL_INTERACTION_KEY))||{});}catch{}
 let current={...home},target={...home},paused=false,disposed=false,external=false,lastUpdate=null,recentering=null,changed=false;
 const pointers=new Map();const previousStyle={touchAction:element.style.touchAction,cursor:element.style.cursor,userSelect:element.style.userSelect};
 element.style.touchAction='none';element.style.cursor='grab';element.style.userSelect='none';element.tabIndex=0;
 element.setAttribute('aria-label','Interactive 3D espresso machine. Drag to rotate, pinch or scroll to zoom. Arrow keys rotate, plus and minus zoom, Home recentres.');
 element.setAttribute('aria-roledescription','interactive 3D view');

 function adoptCamera(){const value=new THREE.Spherical().setFromVector3(camera.position.clone().sub(focus));current={theta:value.theta,phi:value.phi,radius:value.radius};target={...current};recentering=null;lastUpdate=null;}
 function defaultOrbit(){return constrainOrbit({...home,radius:home.radius/preferences.defaultZoom},preferences,home);}
 function getHomePose(){const value=defaultOrbit();return{position:new THREE.Vector3().setFromSpherical(new THREE.Spherical(value.radius,value.phi,value.theta)).add(homeFocus),focus:homeFocus.clone()};}
 function getState(){const value=new THREE.Spherical().setFromVector3(camera.position.clone().sub(focus));return{preferences:{...preferences},yaw:value.theta,pitch:value.phi,zoom:home.radius/Math.max(.001,value.radius),interacting:pointers.size>0,paused:paused||disposed,atDefaultView:camera.position.distanceTo(getHomePose().position)<.012&&focus.distanceTo(homeFocus)<.012,automatic:external};}
 function emit(){changed=false;onChange(getState());}
 function setPose(value){camera.position.setFromSpherical(new THREE.Spherical(value.radius,value.phi,value.theta)).add(focus);camera.lookAt(focus);changed=true;}
 function takeControl(capture=false){if(paused||disposed)return false;if(external||recentering||capture)adoptCamera();external=false;recentering=null;onUserStart();return true;}
 function normalizeTarget(){target=constrainOrbit(target,preferences,home);}
 function applyImmediately(){normalizeTarget();current={...target};setPose(current);emit();}
 function changeOrbit(dx,dy){target.theta-=dx*.006*preferences.rotationSensitivity;if(preferences.mode!=='side-to-side')target.phi-=dy*.005*preferences.rotationSensitivity;normalizeTarget();changed=true;if(reducedMotion()||preferences.damping===0)applyImmediately();}
 function zoomBy(factor){if(!Number.isFinite(factor)||factor<=0||!takeControl())return getState();target.radius/=factor;normalizeTarget();changed=true;if(reducedMotion()||preferences.damping===0)applyImmediately();return getState();}
 function setZoom(value){if(!Number.isFinite(Number(value))||Number(value)<=0||!takeControl())return getState();target.radius=home.radius/Number(value);normalizeTarget();changed=true;if(reducedMotion()||preferences.damping===0)applyImmediately();return getState();}
 function releasePointers(){const ids=[...pointers.keys()];pointers.clear();for(const id of ids)try{if(element.hasPointerCapture?.(id))element.releasePointerCapture(id);}catch{}element.style.cursor='grab';}
 function stopGesture(){releasePointers();target={...current};recentering=null;changed=true;emit();}
 function pointerDown(event){if(paused||disposed||event.pointerType==='mouse'&&event.button!==0||pointers.size>=2)return;event.preventDefault();if(!pointers.size&&!takeControl(true))return;if(event.pointerType==='mouse')element.focus?.({preventScroll:true});else element.blur?.();pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});try{element.setPointerCapture(event.pointerId);}catch{}element.style.cursor='grabbing';emit();}
 function pointerMove(event){if(paused||disposed||!pointers.has(event.pointerId))return;if(event.pointerType==='mouse'&&event.buttons===0){pointerEnd(event);return;}event.preventDefault();const previous=pointers.get(event.pointerId),before=[...pointers.values()],oldDistance=before.length===2?Math.hypot(before[0].x-before[1].x,before[0].y-before[1].y):0;pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});if(pointers.size===1)changeOrbit(event.clientX-previous.x,event.clientY-previous.y);else{const pair=[...pointers.values()],distance=Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y);if(oldDistance>1&&distance>1){target.radius/=Math.pow(distance/oldDistance,preferences.zoomSensitivity);normalizeTarget();changed=true;if(reducedMotion()||preferences.damping===0)applyImmediately();}}}
 function pointerEnd(event){if(!pointers.has(event.pointerId))return;pointers.delete(event.pointerId);try{if(element.hasPointerCapture?.(event.pointerId))element.releasePointerCapture(event.pointerId);}catch{}if(!pointers.size)element.style.cursor='grab';emit();}
 function pointerCancel(event){if(pointers.has(event.pointerId))stopGesture();}
 function wheel(event){if(paused||disposed)return;event.preventDefault();if(!takeControl())return;const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?Math.max(100,element.clientHeight):1);target.radius*=Math.exp(clamp(pixels,-1200,1200)*.0012*preferences.zoomSensitivity);normalizeTarget();changed=true;if(reducedMotion()||preferences.damping===0)applyImmediately();}
 function recenter(){if(!takeControl(true))return getState();releasePointers();const targetHome=defaultOrbit();if(reducedMotion()){focus.copy(homeFocus);target={...targetHome};applyImmediately();return getState();}recentering={started:now(),from:{...current},to:targetHome,fromFocus:focus.clone(),duration:620};target={...targetHome};changed=true;emit();return getState();}
 function keydown(event){if(paused||disposed)return;const key=event.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','Home','0'].includes(key))return;event.preventDefault();if(key==='Home'||key==='0'){recenter();return;}if(key==='+'||key==='='){zoomBy(1.15);return;}if(key==='-'||key==='_'){zoomBy(1/1.15);return;}if(!takeControl())return;changeOrbit(key==='ArrowLeft'?-14:key==='ArrowRight'?14:0,key==='ArrowUp'?-14:key==='ArrowDown'?14:0);}
 function setPreferences(patch={}){if(disposed)return getState();const merged={...preferences,...patch};if(patch.allowBack===false&&merged.mode==='free')merged.mode='orbit';const next=normalizeModelPreferences(merged);const sizeChanged=next.defaultZoom!==preferences.defaultZoom,constraintsChanged=['mode','allowBack','allowBottom','minZoom','maxZoom'].some(key=>next[key]!==preferences[key]);preferences=next;try{storage?.setItem(MODEL_INTERACTION_KEY,JSON.stringify(preferences));}catch{}if(sizeChanged){if(paused){adoptCamera();external=false;onUserStart();focus.copy(homeFocus);target=defaultOrbit();applyImmediately();}else recenter();}else if(constraintsChanged){adoptCamera();external=false;recentering=null;onUserStart();target=constrainOrbit(current,preferences,home);applyImmediately();}else emit();return getState();}
 function update(time){if(paused||disposed)return false;if(external){const before={...current};adoptCamera();const moved=Math.abs(difference(before.theta,current.theta))+Math.abs(before.phi-current.phi)+Math.abs(before.radius-current.radius)>.00001;if(changed||moved)emit();return moved;}const delta=lastUpdate==null?16:clamp(time-lastUpdate,0,64);lastUpdate=time;
  if(recentering){const progress=reducedMotion()?1:clamp((time-recentering.started)/recentering.duration,0,1),eased=1-Math.pow(1-progress,3);current={theta:recentering.from.theta+difference(recentering.from.theta,recentering.to.theta)*eased,phi:THREE.MathUtils.lerp(recentering.from.phi,recentering.to.phi,eased),radius:THREE.MathUtils.lerp(recentering.from.radius,recentering.to.radius,eased)};focus.lerpVectors(recentering.fromFocus,homeFocus,eased);setPose(current);if(progress===1){recentering=null;current={...target};}}
  else{const alpha=reducedMotion()||preferences.damping===0?1:1-Math.exp(-delta/(preferences.damping*800)),thetaDelta=difference(current.theta,target.theta),phiDelta=target.phi-current.phi,radiusDelta=target.radius-current.radius;const moving=Math.abs(thetaDelta)+Math.abs(phiDelta)+Math.abs(radiusDelta)>.00001;if(moving){current={theta:current.theta+thetaDelta*alpha,phi:current.phi+phiDelta*alpha,radius:current.radius+radiusDelta*alpha};if(Math.abs(thetaDelta)+Math.abs(phiDelta)+Math.abs(radiusDelta)<.0001)current={...target};setPose(current);}}
  const moved=changed;if(changed)emit();return moved;
 }
 function setPaused(value){if(paused===!!value)return;paused=!!value;if(paused){releasePointers();adoptCamera();}lastUpdate=null;emit();}
 function beginExternal(){releasePointers();adoptCamera();external=true;emit();}
 function endExternal(){external=false;adoptCamera();emit();}
 function getPose(){return{position:camera.position.clone(),focus:focus.clone()};}
 function clampDistance(position,targetFocus){const offset=position.clone().sub(targetFocus),radius=offset.length(),limit=clamp(radius,home.radius/preferences.maxZoom,home.radius/preferences.minZoom);return offset.multiplyScalar(limit/Math.max(.001,radius)).add(targetFocus);}
 const listeners=[['pointerdown',pointerDown],['pointermove',pointerMove],['pointerup',pointerEnd],['pointercancel',pointerCancel],['lostpointercapture',pointerCancel],['wheel',wheel],['keydown',keydown]];listeners.forEach(([name,handler])=>element.addEventListener(name,handler,{passive:false}));
 function dispose(){if(disposed)return;disposed=true;releasePointers();recentering=null;listeners.forEach(([name,handler])=>element.removeEventListener(name,handler));Object.assign(element.style,previousStyle);emit();}
 target=defaultOrbit();current={...target};setPose(current);
 return{getState,setPreferences,recenter,zoomBy,setZoom,update,setPaused,beginExternal,endExternal,getPose,getHomePose,clampDistance,dispose};
}
