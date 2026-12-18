import * as THREE from 'three';

export function prepareGrilleGeometry(source) {
  const geometry=source.index?source.toNonIndexed():source.clone();
  geometry.computeBoundingBox();
  const p=geometry.attributes.position,n=geometry.attributes.normal,b=geometry.boundingBox;
  const uv=new Float32Array(p.count*2),tangent=new Float32Array(p.count*4);
  const a=new THREE.Vector3(),edge=new THREE.Vector3(),face=new THREE.Vector3(),normal=new THREE.Vector3(),direction=new THREE.Vector3();
  const span=b.max.clone().sub(b.min);
  for(let i=0;i<p.count;i+=3){
    a.fromBufferAttribute(p,i);edge.fromBufferAttribute(p,i+1).sub(a);face.fromBufferAttribute(p,i+2).sub(a).cross(edge);
    const axis=Math.abs(face.x)>Math.abs(face.y)?(Math.abs(face.x)>Math.abs(face.z)?'x':'z'):(Math.abs(face.y)>Math.abs(face.z)?'y':'z');
    const u=axis==='x'?'z':'x',v=axis==='y'?'z':'y';
    for(let j=i;j<i+3;j++){
      a.fromBufferAttribute(p,j);uv[j*2]=(a[u]-b.min[u])/(span[u]||1);uv[j*2+1]=(a[v]-b.min[v])/(span[v]||1);
      normal.fromBufferAttribute(n,j).normalize();direction.set(u==='x'?1:0,0,u==='z'?1:0).addScaledVector(normal,-normal[u]);
      if(direction.lengthSq()<1e-8)direction.set(0,1,0).addScaledVector(normal,-normal.y);
      direction.normalize();tangent.set([direction.x,direction.y,direction.z,1],j*4);
    }
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geometry.setAttribute('tangent',new THREE.BufferAttribute(tangent,4));
  return geometry;
}
