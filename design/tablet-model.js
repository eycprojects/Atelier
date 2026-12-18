import * as THREE from 'three';

// Independent landscape tablet. Scene units are 100 mm. The front points along +Z.
function rounded(width,height,radius){
 const x=width/2,y=height/2,r=radius,s=new THREE.Shape();
 s.moveTo(-x+r,-y);
 s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
 s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
 s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
 s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
 return s;
}

export function createTablet({parent,texture,onReady}){
 const group=new THREE.Group();
 group.name='Atelier modern tablet';
 let finish='black',shell=null;
 function part(role,geometry,material,z){
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Modern tablet '+role;
  mesh.userData={tareArea:'tablet',tabletRole:role};
  mesh.position.z=z;
  group.add(mesh);
  return mesh;
 }
 function setFinish(value){
  finish=value==='graphite'?'graphite':'black';
  if(shell)shell.color.set(finish==='graphite'?0x65686d:0x1c1e22);
 }
 function ensure(){
  if(shell)return;
  shell=new THREE.MeshStandardMaterial({metalness:.65,roughness:.37});
  setFinish(finish);
  // A rolled metal edge around a recessed glass face, with a plain satin back.
  const casing=new THREE.ExtrudeGeometry(rounded(2.46,1.58,.119),{
   depth:.056,curveSegments:8,bevelSize:.012,bevelThickness:.012,bevelSegments:3
  });
  part('body',casing,shell,-.068);
  const glass=new THREE.MeshPhysicalMaterial({color:0x08090c,roughness:.42,specularIntensity:.16});
  part('glass',new THREE.ShapeGeometry(rounded(2.424,1.544,.101),8),glass,.002);
  const width=2.304,height=1.44;
  const screen=new THREE.ShapeGeometry(rounded(width,height,.056),8);
  // The original tablet and this display share one top-left-origin live canvas.
  const {position,uv}=screen.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/width,.5-position.getY(i)/height);
  part('screen',screen,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),.005);
  const lens=new THREE.MeshStandardMaterial({color:0x243446,roughness:.19,metalness:.55});
  part('camera',new THREE.CircleGeometry(.013,16),lens,.005).position.y=.746;
  const key=new THREE.ExtrudeGeometry(rounded(.16,.024,.011),{
   depth:.009,curveSegments:4,bevelSize:.003,bevelThickness:.003,bevelSegments:1
  });
  const button=part('key',key,new THREE.MeshStandardMaterial({color:0x77797d,metalness:.8,roughness:.3}),-.04);
  button.position.x=.87;button.position.y=.80;button.rotation.x=-Math.PI/2;
  parent.add(group);
  onReady(group);
 }
 function dispose(){
  group.removeFromParent();
  for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}
  group.clear();shell=null;
 }
 return {ensure,setFinish,dispose,getState:()=>({ready:!!shell,loading:false,error:null,source:'procedural',finish})};
}
