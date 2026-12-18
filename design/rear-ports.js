import * as THREE from 'three';

function rounded(cx,cy,width,height,radius){
  const x=cx-width/2,y=cy-height/2,p=new THREE.Shape();
  p.moveTo(x+radius,y);p.lineTo(x+width-radius,y);p.quadraticCurveTo(x+width,y,x+width,y+radius);p.lineTo(x+width,y+height-radius);p.quadraticCurveTo(x+width,y+height,x+width-radius,y+height);p.lineTo(x+radius,y+height);p.quadraticCurveTo(x,y+height,x,y+height-radius);p.lineTo(x,y+radius);p.quadraticCurveTo(x,y,x+radius,y);return p;
}

export function finishRearPorts(model){
  let inlet,plate;
  model.traverse(object=>{if(!object.isMesh)return;const name=(object.parent?.name||object.name).replaceAll('_',' ');if(name.includes('73123 IEC-Inlet'))inlet=object;if(name.includes('73525 DE1 Rear Face Plate'))plate=object;});
  if(!inlet||!plate)return null;
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(inlet),panel=new THREE.Box3().setFromObject(plate),centre=bounds.getCenter(new THREE.Vector3()),root=new THREE.Group(),geometries=new Set(),materials=new Set(),textures=new Set();
  root.name='Finished rear connection hardware';model.add(root);inlet.visible=false;
  const polymer=new THREE.MeshPhysicalMaterial({name:'Rear socket matte-black polymer',color:'#0a0d10',roughness:.86,metalness:0,specularIntensity:.12});
  const recess=new THREE.MeshStandardMaterial({name:'Rear port dark recess',color:'#030506',roughness:.98,metalness:0});
  const contact=new THREE.MeshStandardMaterial({name:'Recessed socket contacts',color:'#6a716f',roughness:.52,metalness:.65,envMapIntensity:.35});
  const rockerMaterial=new THREE.MeshPhysicalMaterial({name:'Rear power rocker black',color:'#15191c',roughness:.8,metalness:0,specularIntensity:.14});
  const add=(parent,geometry,material,name,x=0,y=0,z=0)=>{const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(x,y,z);parent.add(mesh);geometries.add(geometry);materials.add(material);return mesh;};
  const solid=(shape,depth=.018)=>new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2,curveSegments:6});
  const power=new THREE.Group();power.name='Clean black IEC power socket and rocker';power.rotation.y=Math.PI;power.position.set(centre.x,centre.y,panel.min.z+.008);power.scale.setScalar((bounds.max.x-bounds.min.x)/.65);root.add(power);
  const surround=rounded(0,0,.665,.312,.025),socket=new THREE.Path();
  socket.moveTo(-.265,-.105);socket.lineTo(.045,-.105);socket.lineTo(.045,.07);socket.lineTo(.01,.105);socket.lineTo(-.23,.105);socket.lineTo(-.265,.07);socket.closePath();
  surround.holes.push(socket,rounded(.22,0,.146,.235,.014));
  add(power,solid(surround),polymer,'Rounded black power-socket bezel');
  add(power,solid(rounded(0,0,.635,.285,.02),.008),recess,'Closed recessed power-socket housing',0,0,-.025);
  for(const [x,y]of [[-.11,.045],[-.187,-.045],[-.033,-.045]])add(power,new THREE.BoxGeometry(.018,.043,.019),contact,'Recessed IEC contact',x,y,-.006);
  add(power,solid(rounded(.22,0,.13,.214,.011),.012),rockerMaterial,'Matte-black rear power rocker',0,0,.009);
  const artwork=document.createElement('canvas');artwork.width=128;artwork.height=256;const ctx=artwork.getContext('2d');ctx.strokeStyle='#969d9f';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(64,39);ctx.lineTo(64,88);ctx.stroke();ctx.beginPath();ctx.arc(64,173,23,0,Math.PI*2);ctx.stroke();
  const texture=new THREE.CanvasTexture(artwork);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);
  add(power,new THREE.PlaneGeometry(.09,.17),new THREE.MeshBasicMaterial({name:'Rear rocker I O markings',map:texture,transparent:true,alphaTest:.05,depthWrite:false}),'Rear power I O markings',.22,0,.027);

  const refill=new THREE.Group();refill.name='Finished refill-kit connection';refill.rotation.y=Math.PI;refill.position.set((panel.min.x+panel.max.x)/2+.05,panel.min.y+.5182,panel.min.z+.008);root.add(refill);
  const trim=rounded(0,0,.205,.195,.014);trim.holes.push(rounded(0,.006,.145,.125,.004));add(refill,solid(trim,.014),polymer,'Black refill-port surround');
  add(refill,solid(rounded(0,0,.19,.18,.008),.008),recess,'Closed refill-port housing',0,0,-.025);
  for(let i=0;i<8;i++)add(refill,new THREE.BoxGeometry(.007,.035,.008),contact,'Subtle refill-port contact',(i-3.5)*.014,.037,-.01);
  const slotDarkness=new THREE.MeshBasicMaterial({name:'Unlit black rear lever interior',color:'#020304',toneMapped:false});
  const leverBacking=add(root,new THREE.BoxGeometry(.13,.86,.02),slotDarkness,'Dark backing inside rear tank-lever slot',.69,panel.min.y+.865,panel.max.z+.014);
  return{root,power,refill,inlet,polymer,leverBacking,dispose(){root.removeFromParent();inlet.visible=true;for(const item of geometries)item.dispose();for(const item of materials)item.dispose();for(const item of textures)item.dispose();}};
}
