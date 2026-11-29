export function createMachineFinish({model,artwork,getFinish}) {
  const rows=[];
  model.traverse(object=>{
    if(!object.isMesh)return;
    const name=(object.parent?.name||object.name).replaceAll('_',' ');
    const list=Array.isArray(object.material)?object.material:[object.material];
    const mapped=list.map(material=>{
      let role=null;
      if(material.name==='Matte black chassis')role='body';
      else if(material.name==='Matte black group head')role=/Controller Top Piece/.test(name)?'top':'body';
      else if(material.name==='Tablet bezel')role='white';
      else if(material.name==='Black polymer'&&/73743 DE1 Drip Tray|Rubber Sleeve For Steam Wand|73573 DE1XL Tablet Stand|73202 USB Cord/.test(name))role='white';
      if(!role)return material;
      const copy=material.clone();rows.push({material:copy,role,base:{color:copy.color.clone(),roughness:copy.roughness,metalness:copy.metalness}});object.userData.machineFinishRole=role;return copy;
    });
    object.material=Array.isArray(object.material)?mapped:mapped[0];
  });
  const originalArtwork=artwork?.material.color.clone();
  function apply(){
    const edition=window.decaidMachineEditions.find(item=>item.id===getFinish())||window.decaidMachineEditions[0];
    const coloured=!!edition.body;
    for(const row of rows){const {material,base,role}=row;
      material.color.copy(base.color);material.roughness=base.roughness;material.metalness=base.metalness;
      if(coloured){material.color.set(role==='body'?edition.body:'#edf1e9');material.roughness=role==='body'?.52:.58;material.metalness=role==='body'?.08:0;}
    }
    if(artwork)artwork.material.color.copy(coloured?originalArtwork.clone().set('#66756d'):originalArtwork);
  }
  apply();window.addEventListener('appearancechange',apply);
  return{apply,getState:()=>({edition:window.decaidMachineEditions.find(item=>item.id===getFinish())?.id||'black',parts:rows.length}),dispose(){window.removeEventListener('appearancechange',apply);}};
}
