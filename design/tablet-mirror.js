// Draw only the dashboard, never the document, inputs, QR codes or dialogs.
// All bounds are taken from Atelier, so changing the layout also moves its miniature.
export function paintTabletMirror(ctx,screen,machine){
 const bounds=screen.getBoundingClientRect();
 if(!bounds.width||!bounds.height)return;
 const {width,height}=ctx.canvas,scale=Math.min(width/bounds.width,height/bounds.height);
 const root=getComputedStyle(document.documentElement),accent=root.getPropertyValue('--atelier-accent').trim()||'#dfc695';
 const each=(selector,draw)=>{
  for(const el of screen.querySelectorAll(selector)){
   const rect=el.getBoundingClientRect();
   if(rect.width||rect.height)draw(el,rect,getComputedStyle(el));
  }
 };
 function box(r,radius,fill,border){
  ctx.beginPath();ctx.roundRect(r.x,r.y,r.width,r.height,radius);
  ctx.fillStyle=fill;ctx.fill();
  if(border){ctx.strokeStyle=border;ctx.lineWidth=1.6;ctx.stroke();}
 }
 ctx.save();
 ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
 ctx.translate((width-bounds.width*scale)/2,(height-bounds.height*scale)/2);
 ctx.scale(scale,scale);ctx.translate(-bounds.x,-bounds.y);
 // Copy the just-completed WebGL frame once. No second camera or render loop.
 each('.machine-stage',(_,r)=>{
  const ratio=Math.min(r.width/machine.width,r.height/machine.height);
  const w=machine.width*ratio,h=machine.height*ratio;
  const x=r.x+r.width/2,y=r.y+r.height/2;
  const glow=ctx.createRadialGradient(x,y,0,x,y,h*.54);
  glow.addColorStop(0,accent);glow.addColorStop(1,'transparent');
  ctx.globalAlpha=.26;ctx.fillStyle=glow;ctx.fillRect(r.x,r.y,r.width,r.height);ctx.globalAlpha=1;
  ctx.drawImage(machine,x-w/2,y-h/2,w,h);
 });
 each('.recipe,.machine-health,.machine-health>i,.scale-health,.scale-tare-button,.topnav,.topnav [aria-selected=true],.sleep-button,.settings-button,.favourite-profile,.model-toolbar-icon,.adjust,.shot-summary-card,.service-button,[data-brew]',(el,r,style)=>{
  const active=el.matches('[data-brew]:not(.running),[aria-selected=true],.favourite-profile[aria-pressed=true]');
  const bg=active?(style.backgroundImage.match(/rgba?\([^)]+\)/)?.[0]||accent):style.backgroundColor;
  box(r,parseFloat(style.borderTopLeftRadius)||0,bg,style.borderTopWidth!=='0px'&&style.borderTopColor);
 });
 each('.slider-track',(el,r,style)=>{
  ctx.save();box(r,r.height/2,style.getPropertyValue('--yield-track')||'#262727');ctx.clip();
  const pixels=el.querySelector('.pixel-yield-canvas');
  if(pixels?.width&&pixels.offsetWidth)ctx.drawImage(pixels,r.x,r.y,r.width,r.height);
  else{
   const thumb=el.querySelector('.slider-thumb').getBoundingClientRect();
   const end=thumb.x+thumb.width/2,fill=ctx.createLinearGradient(r.x,r.y,end,r.y);
   fill.addColorStop(0,style.getPropertyValue('--yield-fill-start').trim()||'#2485ff');
   fill.addColorStop(1,style.getPropertyValue('--yield-fill-end').trim()||'#79dff6');
   ctx.fillStyle=fill;ctx.fillRect(r.x,r.y,end-r.x,r.height);
   box(thumb,thumb.width/2,style.getPropertyValue('--yield-thumb')||'#fff');
  }
  ctx.restore();
 });
 each('.tank-track',(el,r,style)=>{
  const vertical=r.height>r.width,level=parseFloat(style.getPropertyValue('--tank-level'))/100;
  box(r,12,style.backgroundColor);ctx.save();ctx.clip();
  ctx.fillStyle=style.getPropertyValue('--water-ink');
  if(vertical)ctx.fillRect(r.x,r.bottom-r.height*level,r.width,r.height*level);
  else ctx.fillRect(r.x,r.y,r.width*level,r.height);
  const mark=parseFloat(style.getPropertyValue('--tank-mark'))/100;
  ctx.fillStyle=accent;
  if(vertical)ctx.fillRect(r.x+r.width/2,r.bottom-r.height*mark,r.width/2,2);
  else ctx.fillRect(r.x+r.width*mark,r.y,2,r.height);
  ctx.restore();
 });
 each('.adjust svg path,.service-button svg path,.model-toolbar-icon svg path,.tablet-header svg path,.shot-visual [data-shot-trace],.interactive-shot-chart [data-trace]',(el,r,style)=>{
  const matrix=el.getScreenCTM();
  if(!matrix)return;
  ctx.save();ctx.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f);
  const path=new Path2D(el.getAttribute('d')||'');
  if(style.fill!=='none'){ctx.fillStyle=style.fill;ctx.fill(path);}
  if(style.stroke!=='none'){ctx.strokeStyle=style.stroke;ctx.lineWidth=parseFloat(style.strokeWidth)||1.5;ctx.stroke(path);}
  ctx.restore();
 });
 const range=document.createRange();
 each('.profile-trigger .label,.profile-title,.recipe .meta,.machine-health strong,.machine-temperature-value,.machine-temperature-target,.scale-health strong,.scale-health small,.scale-tare-button,.topnav button,.favourite-heading>span,.hold-sort-hint,.favourite-profile>span,.tank-value,.ritual-number>.label,.ritual-number>strong,.shot-visual-caption,.slider-caption>span,.slider-caption output,.yield-scale>*,.yield-note,.supporting .label,.supporting strong,.shot-summary-eyebrow,.shot-summary-recipe,.shot-summary-metrics,[data-brew] span',(el,r,style)=>{
  // Lay out units and numeric values separately, using each run's real font.
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
   const node=walker.currentNode,text=node.nodeValue.trim();
   if(!text)continue;
   range.selectNodeContents(node);
   const line=range.getBoundingClientRect();
   if(!line.width)continue;
   const font=node.parentElement===el?style:getComputedStyle(node.parentElement);
   ctx.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily;
   ctx.fillStyle=font.color;ctx.textBaseline='middle';ctx.textAlign='left';
   ctx.fillText(font.textTransform==='uppercase'?text.toUpperCase():text,line.left,line.y+line.height/2,Math.min(r.width,line.width));
  }
 });
 ctx.restore();
}
