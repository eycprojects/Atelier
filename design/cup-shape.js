/* Exterior-only shaping: the cavity remains circular for predictable liquid filling. */
export function shapeAmount(shape,y,height){if(!shape||shape.type==='round')return 0;return Math.max(0,Math.min(1,shape.roundRimMm?(height-y)/shape.roundRimMm:1,shape.roundBaseMm?y/shape.roundBaseMm:1));}
export function shapePoint(shape,x,z,y,height){
 const amount=shapeAmount(shape,y,height);if(!amount)return[x,z];
 const rotation=(shape.rotationDeg||0)*Math.PI/180,c=Math.cos(rotation),s=Math.sin(rotation),lx=x*c-z*s,lz=x*s+z*c;
 let nx=lx,nz=lz;
 if(shape.type==='oval')nz=lz*(1-amount*(1-shape.depthRatio));
 else {const half=Math.PI/shape.sides,angle=Math.atan2(lx,lz),period=2*half,local=((angle%period)+period)%period-half,polygon=Math.cos(half)/Math.cos(local),roundness=shape.type==='faceted'?0:shape.roundness,factor=1-amount*(1-polygon)*(1-roundness);nx*=factor;nz*=factor;}
 return[nx*c+nz*s,-nx*s+nz*c];
}
export function shapeProfile(points,shape){
 if(!shape||shape.type==='round')return points;
 const height=points.at(-1)[1],levels=new Set(points.map(p=>p[1]));
 // Extra rings keep the round lip/base and the changing polygon size smooth.
 for(let i=1;i<=4;i++){if(shape.roundRimMm)levels.add(height-shape.roundRimMm*i/4);if(shape.roundBaseMm)levels.add(shape.roundBaseMm*i/4);}
 const at=y=>{for(let i=1;i<points.length;i++)if(y<=points[i][1]){const[a,ay]=points[i-1],[b,by]=points[i];return a+(b-a)*(y-ay)/(by-ay);}return points.at(-1)[0];};
 return[...levels].sort((a,b)=>a-b).map(y=>[at(y),y]);
}
