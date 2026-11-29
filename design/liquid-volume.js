const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function createLiquidVessel(profile) {
  const source=profile.interior?.length>1?profile.interior:[[profile.innerRadiusBottom,profile.innerBottom],[profile.innerRadiusTop,profile.height]];
  const levels=new Map();
  for(const [radius,y]of source)if(Number.isFinite(radius)&&Number.isFinite(y))levels.set(y,Math.max(radius,levels.get(y)||0));
  const points=Array.from(levels,([y,r])=>[r,y]).sort((a,b)=>a[1]-b[1]);
  const bottom=points[0][1],rim=points.at(-1)[1],top=rim-.012;
  function radiusAt(y){
    if(y<=bottom)return points[0][0];
    for(let i=1;i<points.length;i++)if(y<=points[i][1]){const [r0,y0]=points[i-1],[r1,y1]=points[i];return r0+(r1-r0)*(y-y0)/(y1-y0);}
    return points.at(-1)[0];
  }
  function shapeAt(y,angle){const n=2+(profile.squircle||0)*Math.sin(clamp(y/profile.height,0,1)*Math.PI);return Math.pow(Math.pow(Math.abs(Math.sin(angle)),n)+Math.pow(Math.abs(Math.cos(angle)),n),-1/n);}
  function volumeAt(y){
    let volume=0;
    for(let i=1;i<points.length;i++){
      const [r0,y0]=points[i-1],[r1,y1]=points[i];if(y<=y0)break;
      const h=Math.min(y,y1)-y0,slope=(r1-r0)/(y1-y0);
      let shape=1;if(profile.squircle){shape=0;for(let j=0;j<32;j++)shape+=shapeAt(y0+h/2,j*Math.PI/16)**2/32;}
      volume+=Math.PI*(r0*r0*h+r0*slope*h*h+slope*slope*h*h*h/3)*shape;
    }
    return volume;
  }
  const fullVolume=volumeAt(rim);
  function sample(millilitres){
    const requested=clamp(millilitres/Math.max(1,profile.capacity),0,1)*fullVolume,target=Math.min(requested,volumeAt(top));let lo=bottom,hi=top;
    for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(volumeAt(mid)<target)lo=mid;else hi=mid;}
    const height=millilitres>0?(lo+hi)/2:bottom;
    return{height,radius:Math.max(0,radiusAt(height)-.001),fraction:fullVolume?target/fullVolume:0};
  }
  return{bottom,top,rim,points,radiusAt,shapeAt,volumeAt,fullVolume,sample};
}
