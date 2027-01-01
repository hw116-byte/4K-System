// OASIS is stored as integer offsets on its native 1 nm grid. World
// coordinates are µm, Y positive up. Channel positions use their own frame.
const base=new URL('./',import.meta.url);
const require=(x,msg='Incomplete drawing data.')=>{if(!x)throw Error(msg)};
export const number=n=>n.toLocaleString('en-US');
export const fmt=(n,places=3)=>String(Number(n.toFixed(places)));
export const unit=(x,p=3)=>x!==0&&Math.abs(x)<1?fmt(x*1000,2)+' nm':Math.abs(x)>=1000?fmt(x/1000,6)+' mm':fmt(x,p)+' µm';
export const extent=(b,precision=3)=>{
 const w=b[2]-b[0],h=b[3]-b[1],mm=Math.max(w,h)>=1000;
 return [w,h].map(v=>fmt(mm?v/1000:v,mm?precision+3:precision)).join(' × ')+(mm?' mm':' µm');
};
export const center=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2];
export const union=rows=>rows.reduce((s,b)=>[Math.min(s[0],b[0]),Math.min(s[1],b[1]),Math.max(s[2],b[2]),Math.max(s[3],b[3])],[Infinity,Infinity,-Infinity,-Infinity]);
export const intersects=(a,b)=>a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
export const probeLayers=[10,8,2,6,7,18,12];
export const order=[16,19,1,10,13,17,8,2,6,7,15,18,14,20,12,9,3,0];
export const layers={
 0:['#6c6781','Additional shapes'],1:['#718298','Square array'],2:['#cd9c4f','Shank detail'],3:['#91738e','Paths and marks'],
 6:['#9a7045','Shank features'],7:['#855328','Pad rings'],8:['#d8b062','Fan-out'],9:['#bf755b','Small circles'],
 10:['#2c464b','Probe outline'],12:['#ecc27a','Openings'],13:['#9277ae','Rectangles'],14:['#cc8361','Square pads'],
 15:['#4b91a4','Ring segments'],16:['#80958b','Outer polygon'],17:['#628bb5','Parallel paths'],18:['#c8923e','Bond pads'],
 19:['#9d879a','Lower rectangle'],20:['#659083','Round pads']
};
async function file(name,packed=false){
 const r=await fetch(new URL(name,base));require(r.ok,'The source file could not be opened.');
 if(!packed)return r.json();
 const b=await r.arrayBuffer(),q=new Uint8Array(b);
 if(q[0]===31&&q[1]===139){
  require(globalThis.DecompressionStream,'This browser cannot open compressed drawings. Download the OASIS file below.');
  return new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip'))).json();
 }
 return JSON.parse(new TextDecoder().decode(b));
}
function group(id,records){
 const all=new Path2D(),wire=new Path2D(),features=[];
 let lines=0,paths=0,vertices=0;
 for(const [i,v]of records.entries()){
  const width=v[0],line=width===0;
  require(width>=-1&&v.length%2===1&&v.length>=(line?5:7));
  const shape=new Path2D(),combined=line?wire:all;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  let x=0,y=0,ox,oy;
  for(let j=1;j<v.length;j+=2){
   x+=v[j];y+=v[j+1];vertices++;
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
   if(j===1){ox=x;oy=y;shape.moveTo(0,0);combined.moveTo(x/1000,y/1000)}
   else{shape.lineTo((x-ox)/1000,(y-oy)/1000);combined.lineTo(x/1000,y/1000)}
  }
  if(!line){shape.closePath();combined.closePath()}
  if(line)lines++;else if(width>0)paths++;
  const box=[minX,minY,maxX,maxY].map(v=>v/1000);
  features.push({key:id+'.'+(i+1),layer:id,i,shape,line,width,box,x:ox/1000,y:oy/1000,points:(v.length-1)/2});
 }
 return {id,all,wire,features,lines,paths,vertices,box:union(features.map(r=>r.box))};
}
let loading;
export async function openLayout(){
 if(loading)return loading;
 loading=(async()=>{
  const meta=await file('layout.json');
  require(/^[0-9a-f]{20}\.bin$/.test(meta.packet));
  const r=await file(meta.packet,true);
  require(r.sha256===meta.sha256&&r.stepNm===1&&r.schema===1&&r.layers.length===18);
  const groups=new Map(),byKey=new Map();
  let guides=0,vertices=0;
  for(const [j,[id,rows]]of r.layers.entries()){
   require(!groups.has(id)&&layers[id]&&meta.counts[j][0]===id&&meta.counts[j][1]===rows.length);
   const entry=group(id,rows);groups.set(id,entry);guides+=entry.lines;vertices+=entry.vertices;
   for(const feature of entry.features)byKey.set(feature.key,feature);
  }
  require(byKey.size===13240&&guides===meta.stats.guides&&vertices===meta.stats.vertices);
  const mm=b=>b.map(t=>t/1000);
  const zones={probe:mm(meta.cad.outline),pads:mm(meta.cad.pads),fan:[-156.024,-1615,3083.936,90],
   shanks:union(meta.cad.shafts.map(mm)),sites:mm(meta.cad.windows),file:mm(meta.cad.field)};
  return {meta,groups,byKey,zones,cell:r.cell};
 })().catch(e=>{loading=null;throw e});
 return loading;
}
export async function openChannels(){
 const [meta,entries]=await Promise.all([file('layout.json'),file('../contacts.json')]);
 const channels=[],byId=new Map(),byChannel=new Map(),radius=meta.mapping.radiusNm/1000;
 for(const [shank,id,ch,x,y]of entries){
  require(!byId.has(id)&&!byChannel.has(ch)&&shank>=1&&shank<=4&&ch>=0&&ch<512&&Number.isFinite(x+y));
  const row={id,ch,shank,x,y,radius,box:[x-radius,y-radius,x+radius,y+radius]};
  channels.push(row);byId.set(id,row);byChannel.set(ch,row);
 }
 require(channels.length===512&&meta.mapping.absent.every(v=>!byId.has(v)));
 return {meta,channels,byId,byChannel,box:union(channels.map(q=>q.box))};
}
// Width, height and scale are expressed in CSS pixels and pixels per µm.
export function camera(w,h,x,y,scale,deg=0){
 const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 function world(u,v){
  const dx=(u-w*.5)/scale,dy=(v-h*.5)/scale;
  return [x+dx*c+dy*s,y+dx*s-dy*c];
 }
 function screen(u,v){return [w*.5+scale*((u-x)*c+(v-y)*s),h*.5+scale*((u-x)*s-(v-y)*c)]}
 const corners=[world(0,0),world(w,0),world(w,h),world(0,h)];
 const box=union(corners.map(t=>[...t,...t]));
 function place(ctx,dpr,ox=0,oy=0){
  const [u,v]=screen(ox,oy),k=dpr*scale;
  ctx.setTransform(k*c,k*s,k*s,-k*c,dpr*u,dpr*v);
 }
 return {w,h,x,y,scale,deg,screen,world,place,box};
}
export function fit(w,h,box,deg=0,margin=1.11){
 const a=deg*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
 const u=Math.max(.01,box[2]-box[0]),v=Math.max(.01,box[3]-box[1]);
 const scale=Math.min(w/(u*c+v*s),h/(v*c+u*s))/margin;
 return camera(w,h,...center(box),scale,deg);
}
const palette={
 10:['#193439','#34585c','#476461','#29484e','#152d35','#30545a'],
 18:['#d6a450','#fff1c6','#dca359','#ffeab6','#cf964c','#edc781'],
 12:['#e7b76b','#fff6d9','#efc075','#fce9b6','#deb26d','#fff0c0'],
 7:['#916437','#c38e48','#906039','#c4904c','#916330','#c09054'],
 6:['#af753a','#f9dba4','#cb9056','#f0c07c','#b9854a','#f2c586'],
 2:['#c89f63','#fbe4b2','#d2a568','#f5d69b','#b98a4c','#dfbe7b'],
 8:['#cda15e','#f8dba0','#c69144','#e0b768','#b88c49','#e7bb75']
};
function coating(ctx,cam,id,solo,art,ox=0,oy=0){
 const shades=palette[id];
 if(solo)return id===10?'#335659':'#285f83';
 if(!shades||!art)return layers[id][0];
 const [x,y]=cam.world(.03*cam.w,.76*cam.h),[u,v]=cam.world(.91*cam.w,.28*cam.h);
 const g=ctx.createLinearGradient(x-ox,y-oy,u-ox,v-oy);
 shades.forEach((c,i)=>g.addColorStop([0,.235,.44,.59,.82,1][i],c));
 return g;
}
function featurePath(ctx,r,cam,dpr,weight=1){
 cam.place(ctx,dpr,r.x,r.y);
 if(r.line){ctx.lineWidth=weight/cam.scale;ctx.stroke(r.shape)}
 else ctx.fill(r.shape);
}
export function paint(ctx,cam,source,visible,{guides=false,target=null,dpr=1,art=true,highlight=true,shadow=false}={}){
 const solo=visible.size===1;
 ctx.save();
 ctx.resetTransform();ctx.clearRect(0,0,cam.w*dpr,cam.h*dpr);
 for(const k of order){
  if(!visible.has(k))continue;
  const g=source.groups.get(k);
  if(!intersects(g.box,cam.box))continue;
  const color=coating(ctx,cam,k,solo,art);
  ctx.fillStyle=color;ctx.strokeStyle=color;
  ctx.globalAlpha=solo?1:k===3?.19:([1,13,14,15,16,17,19,20,0].includes(k)?.53:1);
  if(shadow&&k===10){
   cam.place(ctx,dpr);
   ctx.shadowColor='#1029344a';ctx.shadowBlur=dpr*Math.min(cam.h,cam.w)*.025;
   ctx.shadowOffsetY=cam.h*dpr*.018;ctx.fill(g.all);
   ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  }
  if(cam.scale*dpr<1.2){
   cam.place(ctx,dpr);ctx.fill(g.all);
   if(guides&&g.lines){ctx.lineWidth=1/cam.scale;ctx.stroke(g.wire)}
  }else for(const r of g.features){
   if(!r.line||guides){
    if(!intersects(r.box,cam.box))continue;
    if(art&&!solo&&palette[k])ctx.fillStyle=ctx.strokeStyle=coating(ctx,cam,k,solo,art,r.x,r.y);
    featurePath(ctx,r,cam,dpr);
   }
  }
 }
 if(target&&highlight&&visible.has(target.layer)&&(!target.line||guides)){
  ctx.fillStyle=ctx.strokeStyle='#0076e7';ctx.globalAlpha=1;
  featurePath(ctx,target,cam,dpr,2);
 }
 ctx.restore();
}
export function pick(ctx,cam,source,visible,guides,u,v){
 const [x,y]=cam.world(u,v),margin=4/cam.scale;
 const rect=[x-margin,y-margin,x+margin,y+margin],hits=[];
 ctx.save();ctx.resetTransform();
 for(const k of [...order].reverse()){
  if(!visible.has(k))continue;
  const group=source.groups.get(k);
  if(!intersects(rect,group.box))continue;
  for(const r of group.features){
   if((r.line&&!guides)||!intersects(rect,r.box))continue;
   cam.place(ctx,1,r.x,r.y);
   const inside=!r.line&&ctx.isPointInPath(r.shape,u,v);
   ctx.lineWidth=2*margin;
   if(inside||ctx.isPointInStroke(r.shape,u,v)){
    const [x0,y0,x1,y1]=r.box;
    hits.push({r,inside,area:(x1-x0)*(y1-y0),distance:Math.hypot(x-(x0+x1)/2,y-(y0+y1)/2)});
   }
  }
 }
 ctx.restore();
 hits.sort((a,b)=>+b.inside-+a.inside||a.area-b.area||a.distance-b.distance);
 return hits.map(t=>t.r);
}
