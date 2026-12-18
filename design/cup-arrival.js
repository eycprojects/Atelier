import * as THREE from 'three';

// The photo hands over to the actual lit cup while it is still travelling.
// Preserve materials; the photo relinquishes ownership in the same frame that
// first paints the moving 3D cup, so their different silhouettes never overlap.
export function createCupArrival({renderer,camera,cupRig,available,reduced,prepare,obstacles=[]}) {
  const box=new THREE.Box3(),point=new THREE.Vector3(),cameraPoint=new THREE.Vector3(),obstacleBox=new THREE.Box3();
  const ease=t=>t*t*t*(t*(t*6-15)+10);
  let active=null,disposed=false;
  function viewOf(root){camera.updateMatrixWorld();root.parent?.updateWorldMatrix(true,false);const rect=renderer.domElement.getBoundingClientRect();return {cameraWorld:camera.matrixWorld.clone(),projection:camera.projectionMatrix.clone(),parentWorld:root.parent?.matrixWorld.clone(),parent:root.parent,viewport:{left:rect.left,top:rect.top,width:rect.width,height:rect.height}};}

  function bounds(){
    if(active?.base)return {...active.base.bounds};
    if(active?.targetBounds)return {...active.targetBounds};
    if(disposed||!available())return null;
    const rect=renderer.domElement.getBoundingClientRect(),root=cupRig.getLiquidHost();
    if(!root||rect.width<2||rect.height<2)return null;
    root.updateWorldMatrix(true,true);camera.updateMatrixWorld();box.setFromObject(root);
    if(box.isEmpty())return null;
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    // Project the cup surface, not the corners of its enclosing 3D box:
    // corner projection overestimates curved glass and creates a double rim at handoff.
    root.traverse(object=>{const vertices=object.geometry?.attributes?.position;if(!object.isMesh||!vertices||object.visible===false&&object!==root)return;const stride=Math.max(1,Math.floor(vertices.count/4096));for(let i=0;i<vertices.count;i+=stride){point.fromBufferAttribute(vertices,i).applyMatrix4(object.matrixWorld).project(camera);if(point.z< -1||point.z>1)continue;const px=rect.left+(point.x+1)*rect.width/2,py=rect.top+(1-point.y)*rect.height/2;left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);}});
    if(!Number.isFinite(left+top+right+bottom)||right<rect.left||left>rect.right||bottom<rect.top||top>rect.bottom)return null;
    const result={left,top,width:right-left,height:bottom-top};
    if(active&&cupRig.getState().selected===active.id){active.targetBounds=result;active.reference=viewOf(root);}
    return {...result};
  }
  const hiddenRoots=new Set();
  function show(root,visible){if(root&&root.visible!==visible){root.visible=visible;if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;}}
  function hideCurrent(){const root=cupRig.getLiquidHost();if(root){hiddenRoots.add(root);show(root,false);}}
  function restorePose(token,refreshShadow=true){if(token?.base){const {root,position,scale}=token.base;root.position.copy(position);root.scale.copy(scale);root.updateWorldMatrix(true,true);if(refreshShadow&&renderer.shadowMap)renderer.shadowMap.needsUpdate=true;}}
  function reset(landed=false){const token=active;restorePose(token,!landed);active=null;const current=cupRig.getLiquidHost();if(hiddenRoots.has(current))show(current,true);hiddenRoots.clear();if(token&&!landed)token.onCancel?.();token?.resolve?.(landed);}
  function update(now){
    if(!active)return;
    const state=cupRig.getState(),ready=state.selected===active.id;
    if(reduced()||!available()||(!ready&&state.requested!==active.id)||state.errors?.[active.id]||now-active.started>15000){reset();return;}
    if(active.reference){const reference=active.reference,root=cupRig.getLiquidHost(),rect=renderer.domElement.getBoundingClientRect();camera.updateMatrixWorld();root.parent?.updateWorldMatrix(true,false);let hidden=false;for(let parent=root.parent;parent;parent=parent.parent)hidden||=!parent.visible;if(hidden||root.parent!==reference.parent||reference.parentWorld&&!root.parent.matrixWorld.equals(reference.parentWorld)||!camera.matrixWorld.equals(reference.cameraWorld)||(active.targetBounds||active.base)&&(!camera.projectionMatrix.equals(reference.projection)||['left','top','width','height'].some(key=>Math.abs(rect[key]-reference.viewport[key])>.5))){reset();return;}}
    if(ready&&!active.ready){cupRig.select(active.id,{animate:false});active.ready=true;}
    if(ready&&active.readPose&&!active.committing){const pose=active.readPose(now);if(pose)active.applyPose(pose);}
    if(ready&&active.committing){restorePose(active);show(cupRig.getLiquidHost(),true);active.renderReady=true;}
    else if(ready&&active.travel){
      const base=active.base,rect=renderer.domElement.getBoundingClientRect(),travel=active.travel;
      // Stay in front of the machine initially, then recede while approaching
      // the opening. Finish depth with XY/scale, so a parked cup cannot cover
      // the handle before a separate late depth correction.
      const radiusRatio=base.radius*travel.scale/base.distance,margin=Math.max(.05,base.radius*.15);
      const foreground=Number.isFinite(base.nearestObstacle)?Math.min(base.distance,(base.nearestObstacle-margin)/(1+radiusRatio)):base.distance;
      if(foreground*(1-radiusRatio)<=camera.near*1.1){reset();return;}
      const retreat=ease(Math.max(0,Math.min(1,((travel.progress??1)-.60)/.15))),distance=THREE.MathUtils.lerp(foreground,base.distance,retreat),factor=travel.scale*distance/base.distance;
      const depth=cameraPoint.set(0,0,-distance).applyMatrix4(camera.projectionMatrix).z;
      point.set((travel.x+base.screenOffset.x*travel.scale-rect.left)/rect.width*2-1,1-(travel.y+base.screenOffset.y*travel.scale-rect.top)/rect.height*2,depth).unproject(camera);
      if(base.root.parent)base.root.parent.worldToLocal(point);
      base.root.position.copy(point).sub(base.offset.clone().multiplyScalar(factor));base.root.scale.copy(base.scale).multiplyScalar(factor);base.root.updateWorldMatrix(true,true);
      const marginX=4/rect.width,marginY=4/rect.height;
      const contained=base.corners.every(corner=>{cameraPoint.copy(corner).applyMatrix4(base.root.matrixWorld).project(camera);return cameraPoint.z>=-1&&cameraPoint.z<=1&&cameraPoint.x>=-1+marginX&&cameraPoint.x<=1-marginX&&cameraPoint.y>=-1+marginY&&cameraPoint.y<=1-marginY;});
      if(!contained){if(active.travelRendered){reset();return;}show(base.root,false);active.travelReady=false;return;}
      show(base.root,true);active.travelReady=true;
    }else hideCurrent();
  }
  function afterRender(){
    if(active?.ready&&!active.travel&&!active.committing&&!active.prepared){
      const token=active,root=cupRig.getLiquidHost(),view=viewOf(root),last=token.renderedView;
      token.stableFrames=last&&last.projection.equals(view.projection)&&['left','top','width','height'].every(key=>Math.abs(last.viewport[key]-view.viewport[key])<.1)?token.stableFrames+1:1;token.renderedView=view;
      if(token.stableFrames>=2){
        const culling=[];
        try{
          if(prepare){root.traverse(object=>{culling.push([object,object.frustumCulled]);object.frustumCulled=false;});show(root,true);prepare();}
          if(active===token)token.prepared=true;
        }catch{reset();}
        finally{for(const[object,value]of culling)object.frustumCulled=value;if(active===token)show(root,false);if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;}
      }
    }
    if(active?.travelReady&&!active.travelRendered){active.travelRendered=true;active.onTravelRendered?.();}if(active?.renderReady)reset(true);}
  function begin(id,{onTravelRendered,onCancel}={}){
    reset();const state=cupRig.getState(),ready=state.selected===id;if(disposed||reduced()||!available()||(!ready&&state.requested!==id))return null;
    if(ready)cupRig.select(id,{animate:false});const target=bounds();if(!target)return null;
    const token=active={id,ready,targetBounds:null,prepared:false,stableFrames:0,reference:viewOf(cupRig.getLiquidHost()),onTravelRendered,onCancel,started:performance.now(),committing:false,renderReady:false,resolve:null,promise:null};update(token.started);
    const controller={bounds,track(readPose){if(active===token){token.readPose=readPose;token.applyPose=controller.move;}},move(pose){
      if(active!==token||!token.ready||!pose||![pose.x,pose.y,pose.scale].every(Number.isFinite)||pose.scale<=0)return false;
      if(!token.base){const root=cupRig.getLiquidHost(),target=bounds();root.updateWorldMatrix(true,true);box.setFromObject(root);const centre=box.getCenter(new THREE.Vector3()),depth=centre.clone().project(camera).z,parentCentre=root.parent?root.parent.worldToLocal(centre.clone()):centre.clone();const view=renderer.domElement.getBoundingClientRect(),projected=centre.clone().project(camera),screenOffset={x:view.left+(projected.x+1)*view.width/2-(target.left+target.width/2),y:view.top+(1-projected.y)*view.height/2-(target.top+target.height/2)};let nearestObstacle=Infinity;
        for(const obstacle of obstacles){obstacle.updateWorldMatrix(true,true);obstacleBox.setFromObject(obstacle);if(obstacleBox.isEmpty())continue;for(let corner=0;corner<8;corner++){cameraPoint.set(corner&1?obstacleBox.max.x:obstacleBox.min.x,corner&2?obstacleBox.max.y:obstacleBox.min.y,corner&4?obstacleBox.max.z:obstacleBox.min.z).applyMatrix4(camera.matrixWorldInverse);nearestObstacle=Math.min(nearestObstacle,-cameraPoint.z);}}
        const distance=-centre.clone().applyMatrix4(camera.matrixWorldInverse).z,corners=[];
        for(let corner=0;corner<8;corner++)corners.push(root.worldToLocal(new THREE.Vector3(corner&1?box.max.x:box.min.x,corner&2?box.max.y:box.min.y,corner&4?box.max.z:box.min.z)));
        token.base={screenOffset,root,position:root.position.clone(),scale:root.scale.clone(),offset:parentCentre.sub(root.position),depth,bounds:target,distance,corners,radius:box.getBoundingSphere(new THREE.Sphere()).radius,nearestObstacle,cameraWorld:camera.matrixWorld.clone(),projection:camera.projectionMatrix.clone(),viewport:{left:view.left,top:view.top,width:view.width,height:view.height}};}
      const rect=renderer.domElement.getBoundingClientRect(),halfW=token.base.bounds.width*pose.scale/2,halfH=token.base.bounds.height*pose.scale/2;
      // Do not reveal a cup clipped by the machine canvas. The photo carries it
      // until the complete geometry fits, then 3D owns the rest of the journey.
      if(!token.travel&&(pose.x-halfW<rect.left||pose.x+halfW>rect.left+rect.width||pose.y-halfH<rect.top||pose.y+halfH>rect.top+rect.height))return false;
      token.travel={...pose};return token.travelRendered===true;
    },cancelled:()=>active!==token,isReady:()=>cupRig.getState().selected===id&&token.prepared,failed:()=>!!cupRig.getState().errors?.[id],commit(){if(active!==token)return Promise.resolve(false);if(!token.promise)token.promise=new Promise(resolve=>{token.resolve=resolve;token.committing=true;});return token.promise;},cancel(){if(active===token)reset();}};
    return controller;
  }
  return {begin,bounds,update,afterRender,getState:()=>({active:!!active,phase:active?(active.committing?'awaiting-frame':active.travelRendered?'travelling-3d':'flight'):'idle'}),isReady:id=>cupRig.getState().selected===id,dispose(){reset();disposed=true;}};
}
