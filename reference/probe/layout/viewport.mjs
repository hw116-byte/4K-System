// One micrometre-based viewport, with a separate active frame for each source.
// Pan, rotate and zoom keep the same file point beneath the gesture.
import {camera,fit,center,unit,fmt,intersects,union} from './oasis.mjs?v=5';

const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const norm=a=>((a%360)+360)%360;
export function viewport(canvas,{render,select,changed,escape,measure}){
 const box=canvas.parentElement,ctx=canvas.getContext('2d');
 const ruler=box.querySelector('.ruler'),readout=box.querySelector('.measure');
 let cam,home,field,margin=1.11,turn=null,custom=false,frame=0,here=null,positions=new Map(),start=null;
 const space=()=>[box.clientWidth,box.clientHeight];
 const rel=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 const orientation=(w,h,b)=>turn??((w>h&&b[3]-b[1]>b[2]-b[0])||(h>w&&b[3]-b[1]<b[2]-b[0])?-90:0);
 const fitted=(w,h,b,m)=>fit(w,h,b,orientation(w,h,b),m);
 function draw(){
  frame=0;if(!cam||!home)return;
  const [w,h]=space();
  if(w===0||h===0)return;
  if(w!==cam.w||h!==cam.h){
   if(!custom)cam=fitted(w,h,home,margin);
   else cam=bounded(w,h,cam.x,cam.y,cam.scale*Math.max(w,h)/Math.max(cam.w,cam.h),cam.deg);
  }
  const dpr=Math.min(window.devicePixelRatio||1,3,Math.sqrt(14500000/(w*h)),7900/Math.max(w,h));
  const rw=Math.round(w*dpr),rh=Math.round(h*dpr);
  if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh}
  ctx.resetTransform();ctx.clearRect(0,0,rw,rh);
  render(ctx,cam,dpr);
  const max=Math.min(112,w*.235)/cam.scale;
  const step=10**Math.floor(Math.log10(max)),len=[5,2,1].find(k=>step*k<=max)*step;
  ruler.textContent=unit(len);ruler.style.setProperty('--bar',len*cam.scale+'px');ruler.hidden=false;
  point(here);
  changed();
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(draw)};
 new ResizeObserver(queue).observe(box);window.addEventListener('resize',queue);
 function point(p){
  here=p;readout.hidden=!p;
  if(!p||!cam)return;
  const [x,y]=cam.world(...p);
  readout.textContent='X '+fmt(x)+'   Y '+fmt(y)+' µm';
 }
 function bounded(w,h,x,y,s,d){
  const min=fit(w,h,field,d,1.65).scale;
  s=clamp(s,min,1200);
  const [x0,y0,x1,y1]=field;
  return camera(w,h,clamp(x,x0,x1),clamp(y,y0,y1),s,d);
 }
 function reset(b=home,f=field,m=margin,angle=turn){
  home=b;field=f;margin=m;custom=false;turn=angle;
  if(!b)return;
  cam=fitted(...space(),home,margin);queue();
 }
 function restore({x,y,range,angle}){
  if(!cam)return;
  if(Number.isFinite(angle))turn=norm(angle);
  if(![x,y,range].every(Number.isFinite)||range<=0){reset();return}
  const [w,h]=space();
  custom=true;cam=bounded(w,h,x,y,Math.max(w,h)/range,turn??cam.deg);queue();
 }
 function view(){
  if(!cam||!home)return {};
  if(!custom)return turn===null?{}:{rot:norm(turn)};
  return {x:fmt(cam.x,5),y:fmt(cam.y,5),range:fmt(Math.max(cam.w,cam.h)/cam.scale,6),rot:norm(cam.deg)};
 }
 function focus(b,m=1.35){
  if(!cam)return;
  const [w,h]=space();
  const t=fit(w,h,b,cam.deg,m);
  custom=true;cam=bounded(w,h,...center(b),t.scale,t.deg);queue();
 }
 function move(c,p,q,ratio=1){
  if(!c)return;
  const [x,y]=c.world(...p);
  const k=bounded(c.w,c.h,c.x,c.y,c.scale*ratio,c.deg);
  const [u,v]=k.world(...q);
  custom=true;cam=bounded(c.w,c.h,c.x+x-u,c.y+y-v,k.scale,c.deg);queue();
 }
 function rotate(){
  if(!cam)return;
  turn=norm(cam.deg+90);
  if(!custom)reset();
  else{cam=bounded(cam.w,cam.h,cam.x,cam.y,cam.scale,turn);queue()}
 }
 function zoom(by,p){
  if(!cam)return;
  p??=[cam.w/2,cam.h/2];move(cam,p,p,by);
 }
 function pan(x,y){move(cam,[0,0],[x,y])}
 function touch(){
  const [a,b]=positions.values();
  return !b?{p:a,dist:0}:{p:[(a[0]+b[0])/2,(a[1]+b[1])/2],dist:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!cam||e.button!==0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  positions.set(e.pointerId,rel(e));start={...touch(),cam,moved:positions.size>1};
  if(e.pointerType==='mouse')canvas.focus({preventScroll:true});
 });
 canvas.addEventListener('pointermove',e=>{
  const q=rel(e);
  if(e.pointerType==='mouse')point(q);
  if(!start||!positions.has(e.pointerId))return;
  positions.set(e.pointerId,q);
  const t=touch();
  if(!start.moved&&Math.hypot(t.p[0]-start.p[0],t.p[1]-start.p[1])<4)return;
  start.moved=true;canvas.classList.add('drag');
  move(start.cam,start.p,t.p,start.dist?t.dist/start.dist:1);
 });
 function end(e){
  if(!positions.delete(e.pointerId))return;
  const tap=!start.moved&&!positions.size&&e.type==='pointerup';
  start=positions.size?{...touch(),cam,moved:true}:null;
  if(!positions.size)canvas.classList.remove('drag');
  if(tap)select(ctx,cam,...rel(e),e.pointerType);
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end);
 canvas.addEventListener('pointerleave',()=>point(null));
 canvas.addEventListener('wheel',e=>{
  if(!cam)return;
  e.preventDefault();const p=rel(e);
  const delta=e.deltaY*(e.deltaMode===1?15:e.deltaMode===2?160:1);
  zoom(Math.exp(-clamp(delta*(e.ctrlKey?.012:.0028),-1.31,1.31)),p);point(p);
 },{passive:false});
 canvas.addEventListener('dblclick',e=>{if(!canvas.classList.contains('meter'))zoom(2,rel(e))});
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||!cam||document.querySelector('dialog[open]')||
     e.target.closest('input,select,textarea,[contenteditable]'))return;
  const k=e.key.toLowerCase();
  const d=e.shiftKey?132:43;
  const action={arrowup:()=>pan(0,d),arrowdown:()=>pan(0,-d),arrowleft:()=>pan(d,0),arrowright:()=>pan(-d,0),
   '+':()=>zoom(1.45),'=':()=>zoom(1.45),'-':()=>zoom(1/1.45),home:()=>reset(),m:measure,r:rotate,escape};
  if(!Object.hasOwn(action,k)||(e.target.closest('#rail')&&(k==='home'||k.startsWith('arrow'))))return;
  e.preventDefault();action[k]();
 });
 return {queue,reset,restore,view,focus,zoom,rotate,get current(){return cam}};
}

export function drawChannels(ctx,cam,dpr,channels,shank,target,sort){
 const radius=channels[0].radius*cam.scale;
 ctx.save();ctx.scale(dpr,dpr);
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='550 '+clamp(radius*.73,10,21)+'px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif';
 for(const r of channels){
  if(!intersects(r.box,cam.box))continue;
  const [x,y]=cam.screen(r.x,r.y),active=r===target;
  ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
  ctx.fillStyle=active?'#0071e3':shank&&r.shank!==shank?'#99aab7':'#23525b';ctx.fill();
  if(radius>=14){
   ctx.fillStyle='#fff';ctx.fillText(String(sort==='channel'?r.ch:r.id),x,y+.35,radius*1.72);
  }else if(radius>=4){
   ctx.beginPath();ctx.arc(x,y,radius*.51,0,Math.PI*2);ctx.fillStyle=active?'#e4f4ff':'#e3be80';ctx.fill();
  }
 }
 // Place the shank number beyond the last contact, on the original
 // coordinate axis. Omit it when the label would clip or cover a target.
 if(!shank&&radius<6){
  ctx.font='520 11px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif';
  const horizontal=cam.deg%180!==0;
  for(let n=1;n<=4;n++){
   const b=union(channels.filter(r=>r.shank===n).map(r=>r.box));
   const gap=(horizontal?14:10)/cam.scale;
   const [x,y]=cam.screen((b[0]+b[2])/2,b[3]+gap);
   if(x<9||x>cam.w-9||y<7||y>cam.h-7)continue;
   if(target){
    const [u,v]=cam.screen(target.x,target.y);
    if(Math.hypot(u-x,v-y)<22)continue;
   }
   ctx.fillStyle='#4f575d';ctx.fillText('S'+n,x,y);
  }
 }
 ctx.restore();
}

export function mark(ctx,cam,dpr,target,points){
 ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.lineJoin='round';ctx.lineCap='round';
 function ink(weight){
  ctx.strokeStyle='white';ctx.lineWidth=weight+2.5;ctx.stroke();
  ctx.strokeStyle='#0071e3';ctx.lineWidth=weight;ctx.stroke();
 }
 if(target&&intersects(cam.box,target.box)){
  const [x,y]=cam.screen(...center(target.box)),b=target.box;
  const l=cam.scale*Math.max(b[2]-b[0],b[3]-b[1]);
  if(l<28||target.radius){
   ctx.beginPath();ctx.arc(x,y,Math.max(11,l/2+5),0,Math.PI*2);ink(1.8);
  }
 }
 if(points.length){
  const p=points.map(r=>cam.screen(r.x,r.y));
  if(p.length===2){ctx.beginPath();ctx.moveTo(...p[0]);ctx.lineTo(...p[1]);ink(1.65)}
  for(const [x,y]of p){
   ctx.beginPath();ctx.arc(x,y,5.5,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ink(1.9);
   ctx.beginPath();ctx.arc(x,y,1.65,0,Math.PI*2);ctx.fillStyle='#0059be';ctx.fill();
  }
 }
 ctx.restore();
}
