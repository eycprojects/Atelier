import * as THREE from 'three';

export function createMachinePreview({renderer, mainHost, mainCamera, observe, unobserve, onChange, getDefaultZoom=()=>1.15, reducedMotion=()=>false}) {
  const canvas=renderer.domElement;
  const camera=new THREE.PerspectiveCamera(34,1,.1,100);
  const baseFocus=new THREE.Vector3(-.02,2.05,2.15),basePosition=new THREE.Vector3(Math.sin(.38)*8.8,5.8,2.15+Math.cos(.38)*8.8);
  const focus=baseFocus.clone(),shotFocus=new THREE.Vector3(-.27,1.95,3),shotPosition=new THREE.Vector3(-.27,2.7,8.35);
  let target=null,original=null,playing=false,started=0,view='front',returnPosition=basePosition.clone();
  const rearFocus=new THREE.Vector3(0,2.1,1.1),rearPosition=new THREE.Vector3(-.7,4.2,-7.8);
  const signal=()=>window.dispatchEvent(new CustomEvent('decaidmachinepreviewchange',{detail:{active:!!target,playing}}));
  function resetCamera(){const zoom=Math.max(.45,Math.min(3,Number(getDefaultZoom())||1.15));const origin=view==='rear'?rearPosition:basePosition,look=view==='rear'?rearFocus:baseFocus;camera.position.copy(origin).sub(look).multiplyScalar(1/zoom).add(look);focus.copy(look);camera.lookAt(focus);returnPosition.copy(camera.position);}
  resetCamera();
  function stopShot(){const wasPlaying=playing;playing=false;resetCamera();if(wasPlaying)signal();}
  function setView(next){if(!target||!['front','rear'].includes(next))return false;stopShot();view=next;resetCamera();signal();return true;}
  function playShot(){if(!target||document.hidden)return false;view='front';stopShot();if(reducedMotion()){signal();return false;}playing=true;started=performance.now();signal();return true;}
  function update(now){
    if(!playing)return;
    if(!target||document.hidden||reducedMotion()){stopShot();return;}
    const elapsed=(now-started)/1000;
    if(elapsed>=6.6){stopShot();return;}
    const progress=elapsed<2.4?elapsed/2.4:elapsed<4.6?1:1-(elapsed-4.6)/2;
    const blend=progress<.5?4*progress*progress*progress:1-Math.pow(-2*progress+2,3)/2;
    camera.position.lerpVectors(returnPosition,shotPosition,blend);focus.lerpVectors(baseFocus,shotFocus,blend);camera.lookAt(focus);
  }
  function mount(element) {
    if(!element?.isConnected)return false;
    if(target===element)return true;
    unmount();
    original={label:canvas.getAttribute('aria-label'),tabIndex:canvas.tabIndex,cursor:canvas.style.cursor,touchAction:canvas.style.touchAction};
    target=element;view='front';resetCamera();
    canvas.blur();canvas.tabIndex=-1;canvas.style.cursor='default';canvas.style.touchAction='pan-y';canvas.setAttribute('aria-label','Live machine appearance preview');
    target.append(canvas);observe(target);onChange();signal();return true;
  }
  function unmount() {
    if(!target)return;
    stopShot();unobserve(target);mainHost.append(canvas);canvas.tabIndex=original.tabIndex;canvas.style.cursor=original.cursor;canvas.style.touchAction=original.touchAction;
    if(original.label===null)canvas.removeAttribute('aria-label');else canvas.setAttribute('aria-label',original.label);
    target=null;original=null;onChange();signal();
  }
  return {mount,unmount,playShot,stopShot,update,setView,getView:()=>view,refreshSize(){stopShot();resetCamera();},isActive:()=>!!target,getHost:()=>target||mainHost,getCamera:()=>target?camera:mainCamera,getState:()=>({active:!!target,playing})};
}
