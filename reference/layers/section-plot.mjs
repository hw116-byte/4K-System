// The vertical direction follows the saved KiCad material list, front to back.
// In the absence of that list the only displayed planes are the mask and copper
// drawings, separated by blank space. There is no inferred laminate stack.
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const number=(n,p=4)=>Number(n.toFixed(p)).toString();
const tone={
 core:['#97b9c5','#aecbd4','#a2c2ce','#92b4c1'],
 prepreg:['#cbdee4','#e2eef2','#dbe9ee','#cadde3'],
 mask:['#175b4e','#409583','#247563','#0c4c41'],
 copper:['#9a542e','#edac77','#d7804d','#985331'],
};
const ticks=distance=>{
 const m=10**Math.floor(Math.log10(distance)),scale=distance/m;
 return m*(scale>5?10:scale>2?5:scale>1?2:1);
};
const len=distance=>distance>=1?number(distance,5):number(distance,6);
export function project(w,h,model,view){
 const compact=w<480,left=compact?33:48,right=compact?11:22,top=compact?40:47,bottom=compact?41:47;
 const width=w-left-right,height=h-top-bottom;
 const dy=height/model.height,total=model.end-model.start;
 const span=view.equal&&model.actual?Math.min(total,width/dy):total/view.zoom;
 const dx=view.equal&&model.actual?dy:width/span;
 const middle=clamp(view.center,model.start+span/2,model.end-span/2);
 const from=middle-span/2,to=middle+span/2;
 const x=t=>left+width/2+(t-middle)*dx,y=z=>top+z*dy;
 const pos=px=>clamp(middle+(px-left-width/2)/dx,from,to);
 const zAt=py=>clamp((py-top)/dy,0,model.height);
 return {w,h,x,y,pos,zAt,dx,dy,from,to,span,middle,compact,left,right,top,width,height};
}
function rect(ctx,x,y,w,h,fill){
 if(w<=0||h<=0)return;
 ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
}
function text(ctx,v,x,y,font,color,align='center'){
 ctx.font=font+' -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
 ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(v,x,y);
}
function line(ctx,x,y,u,v,width,color,dashes=[]){
 ctx.save();ctx.setLineDash(dashes);ctx.lineWidth=width;ctx.strokeStyle=color;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.restore();
}
function disk(ctx,x,y,r,fill,border,stroke=1.5){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
 if(border){ctx.lineWidth=stroke;ctx.strokeStyle=border;ctx.stroke()}
}
export function buildPlot(canvas,model,view){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(w<90||h<100)return null;
 const scale=clamp(devicePixelRatio||1,1,3),projection=project(w,h,model,view);
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 const image=document.createElement('canvas');image.width=canvas.width;image.height=canvas.height;
 const ctx=image.getContext('2d'),fg=canvas.getContext('2d');
 ctx.scale(image.width/w,image.height/h);fg.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 const {x,y,from,to,span,dx,compact,left,top,width,height}=projection;
 const floor=top+height,rows=model.rows,actual=model.actual;
 const inset=actual?0:Math.max(2,Math.min(7,height/rows.length*.24));
 const range=(r,a,b,color)=>{
  for(const [lo,hi]of r){
   if(lo>=to)break;
   if(hi<=from)continue;
   const p=x(Math.max(lo,from)),q=x(Math.min(hi,to));
   rect(ctx,p,a,q-p,b-a,color);
  }
 };
 // Background. All drawn extents stay inside the mathematical intervals.
 ctx.save();ctx.beginPath();ctx.rect(x(from),top,x(to)-x(from),height);ctx.clip();
 rect(ctx,x(from),top,x(to)-x(from),height,'#ffffff');
 for(const row of rows){
  const a=y(row.top)+inset,b=y(row.bottom)-inset;
  const color=tone[row.kind==='dielectric'?row.type:row.kind];
  const fill=ctx.createLinearGradient(0,a,0,b);
  [0,.18,.71,1].forEach((q,k)=>fill.addColorStop(q,color[k]));
  if(row.kind==='copper')range(row.land,a,b,actual?'#e3edf0':'#ebeff2');
  range(row.fill,a,b,fill);
 }
 ctx.restore();
 const gap=compact?15:17;
 const copper=rows.filter(n=>n.pos>=0),labelled=[];
 for(const [i,row]of copper.entries()){
  const mid=y((row.top+row.bottom)*.5),isLast=i===copper.length-1;
  const next=y((copper.at(-1).top+copper.at(-1).bottom)*.5);
  if(i&&!isLast&&(mid-labelled.at(-1)<gap||next-mid<gap))continue;
  labelled.push(mid);
  text(ctx,'L'+(i+1),left-(compact?6:10),mid,compact?'500 10.5px':'500 12px','#525c64','right');
  if(x(from)>left+15)line(ctx,left,mid,x(from)-5,mid,1,'#c9cfd3',[1,4]);
 }
 const xa=x(0),xb=x(model.length),hasA=0>=from-1e-8&&0<=to+1e-8,hasB=model.length>=from-1e-8&&model.length<=to+1e-8;
 if(hasA||hasB){
  const close=hasA&&hasB&&xb-xa<29,cy=top-21;
  for(const [where,v,show,n]of [[xa,'A',hasA,-1],[xb,'B',hasB,1]])if(show){
   const px=clamp(where+(close?n*16:0),12,w-12);
   line(ctx,where,top,where,floor+1,1.1,'#ffffffbf',[2.5,3.5]);
   line(ctx,where,top,where,floor+1,1,'#0f518aa0',[3,3]);
   line(ctx,px,cy,where,top-1,1,'#0071e3');
   disk(ctx,px,cy,10.5,'#0672df');
   text(ctx,v,px,cy+.3,'600 12px','#fff');
  }
 }
 // Use a true horizontal ruler referenced to point A, even beyond the ends.
 const size=span<.65?1000:1,unit=size===1000?'µm':'mm';
 const step=ticks((compact?64:81)/dx*size);
 const base=floor+10;
 const first=Math.ceil(from*size/step-1e-8),last=Math.floor(to*size/step+1e-8);
 const ls=compact?'450 10.5px':'450 12px';
 line(ctx,x(from),base,x(to),base,1,'#b7bec6');
 for(let n=first;n<=last;n++){
  const pos=x(n*step/size);
  line(ctx,pos,base,pos,base+4,1,'#757f89');
  const caption=len(n*step).replace('-','−');
  const px=clamp(pos,18,w-19);
  const half=caption.length*(compact?3.2:3.7);
  if(px-half>left-1&&px+half<w-3)text(ctx,caption,px,base+16,ls,'#515a63');
 }
 text(ctx,unit,left-(compact?6:10),base+16,ls,'#525c64','right');
 function cursor(t,row,locked){
  fg.clearRect(0,0,w,h);fg.drawImage(image,0,0,w,h);
  const X=x(t),a=y(row.top)+inset,b=y(row.bottom)-inset,Y=(a+b)/2;
  const blue=locked?'#0b58bd':'#163b5b';
  rect(fg,x(from),a,x(to)-x(from),b-a,'#0976ed14');
  line(fg,x(from),a,x(to),a,.9,'#1d66a580');
  line(fg,x(from),b,x(to),b,.9,'#1d66a580');
  if(t<from-1e-8||t>to+1e-8)return;
  line(fg,X,top-2,X,floor+4,2.6,'#ffffffcc');
  line(fg,X,top-2,X,floor+4,1.15,blue);
  disk(fg,X,Y,5.25,locked?'#0672df':'#173b61','#fff',2);
 }
 return {projection,cursor};
}
