// The product dialog and assembly detail use the same camera and gestures.
// An optional scale is calculated in CSS pixels from the *drawn* image.
import {framePlane,readPlane} from './framing.mjs?v=5.7';
import {plane} from './face-map.mjs?v=5';
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
export function scaleRule(element,ppm,max=90){
 if(!ppm||!Number.isFinite(ppm)||max<3)return;
 const limit=max/ppm,base=10**Math.floor(Math.log10(limit));
 const mm=Number((base*(limit/base>=5?5:limit/base>=2?2:1)).toPrecision(4));
 const text=mm<.1?Number((mm*1000).toPrecision(4))+' µm':mm+' mm';
 if(element.firstElementChild.textContent!==text)element.firstElementChild.textContent=text;
 element.lastElementChild.style.width=mm*ppm+'px';
}
export function faceControls({image,poster,viewport,paint,changed,enabled=()=>true}){
 const pointers=new Map();
 let scale=1,x=0,y=0,refit=null;
 let current=null,manual=false,code='';
 function bind(frame,side=0){
  current=frame?{frame,side}:null;
  manual=false;refit=null;code='';
 }
 function capture(){
  if(!current||!manual||scale===1)return '';
  const {frame,side}=current,p=anchor(frame,side);
  return p?framePlane(p.xy,p.span,frame.width/frame.ppm,frame.height/frame.ppm):'';
 }
 function openCamera(value){
  if(!current)return false;
  const {frame,side}=current,pose=readPlane(value,frame.width/frame.ppm,frame.height/frame.ppm);
  if(!pose)return false;
  restore(pose,frame,side);
  return true;
 }
 const on=(name,fn,opts={})=>poster.addEventListener(name,fn,opts);
 function move(){
  // When a tall flex is shown on a wide desktop (or the reverse), most
  // of the image box can be empty. Keep part of the actual drawing in reach.
  const w=viewport.clientWidth,h=viewport.clientHeight;
  let maxX=(scale-1)*w/2,maxY=(scale-1)*h/2;
  if(image.naturalWidth&&image.naturalHeight&&w&&h){
   const k=scale*Math.min(image.clientWidth/image.naturalWidth,image.clientHeight/image.naturalHeight);
   const reach=(span,size)=>Math.max(0,(span+size)/2-Math.min(size*.38,Math.max(size*.17,span*.19)));
   maxX=Math.min(maxX,reach(image.naturalWidth*k,w));
   maxY=Math.min(maxY,reach(image.naturalHeight*k,h));
  }
  x=clamp(x,-maxX,maxX);y=clamp(y,-maxY,maxY);
  image.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  paint(scale);
  const next=capture();
  if(next!==code){code=next;changed?.(code)}
 }
 function reset(){manual=false;refit=null;scale=1;x=y=0;pointers.clear();move()}
 // The two calibrated views share the same vertical axis and pixel density.
 // Reflect just the horizontal pan to preserve the point at the frame centre.
 function reflect(){refit=null;x=-x;pointers.clear();move()}
 function anchor(frame,side){
  const m=plane(image,frame,side),r=viewport.getBoundingClientRect();
  return m&&{xy:m.inverse(r.left+r.width/2,r.top+r.height/2),ppm:m.ppm,span:Math.min(r.width,r.height)/m.ppm};
 }
 // A subpixel layout origin may round differently at the new scale.
 // Measure once at that scale, then translate in screen coordinates.
 function center(r,xy,frame,side,next){
  scale=next;
  image.style.transform='scale('+scale+')';
  const [u,v]=plane(image,frame,side).point(xy);
  x=r.left+r.width/2-u;y=r.top+r.height/2-v;
  move();
 }
 function restore(position,frame,side){
  const m=plane(image,frame,side);
  if(!m||!position)return reflect();
  const r=viewport.getBoundingClientRect();
  const ppm=position.ppm??Math.min(r.width,r.height)/position.span;
  const next=clamp(scale*ppm/m.ppm,1,12);
  manual=true;
  // Re-evaluate after the loaded caption or selection changes the frame.
  refit=()=>restore(position,frame,side);
  pointers.clear();center(r,position.xy,frame,side,next);
 }
 function zoom(rate,cx=0,cy=0,shiftX=0,shiftY=0){
  manual=true;refit=null;
  const next=clamp(scale*rate,1,12);
  x=cx+(x-cx)*next/scale+shiftX;y=cy+(y-cy)*next/scale+shiftY;scale=next;
  move();
 }
 function fit(item,frame,side){
  const m=plane(image,frame,side);
  if(!m)return;
  manual=false;
  const r=viewport.getBoundingClientRect();
  const f=m.ppm/scale;
  // Keep contextual pins in view. Larger host boards need some extra
  // magnification to separate contacts. Pinch is independent of this limit.
  const detail=Math.max(1.15*frame.ppm,36)/f;
  const next=clamp(Math.min(detail,.73*r.width/(f*item.span[0]),.69*r.height/(f*item.span[1])),1,12);
  refit=()=>fit(item,frame,side);
  center(r,item.xy,frame,side,next);
 }
 const resize=new ResizeObserver(()=>{
  if(!enabled())return;
  if(refit)refit();
  else if(!code||!openCamera(code))move();
 });
 resize.observe(viewport);
 on('wheel',e=>{
  if(!enabled()||!e.deltaY)return;
  e.preventDefault();
  const r=poster.getBoundingClientRect();
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?r.height:1);
  zoom(Math.exp(clamp(-(e.ctrlKey ? .017 : .0019)*dy,-.6,.6)),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
 },{passive:false});
 on('pointerdown',e=>{
  if(!enabled()||e.button!==0)return;
  poster.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
 });
 on('pointermove',e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  if(pointers.size===2){
   const other=[...pointers.values()].find(p=>p.pointerId!==e.pointerId);
   const d=v=>Math.max(1,Math.hypot(v.clientX-other.clientX,v.clientY-other.clientY));
   const r=poster.getBoundingClientRect();
   const mx=(other.clientX+prev.clientX-r.width)/2-r.left,my=(other.clientY+prev.clientY-r.height)/2-r.top;
   zoom(d(e)/d(prev),mx,my,(e.clientX-prev.clientX)/2,(e.clientY-prev.clientY)/2);
  }else if(pointers.size===1){
   manual=true;refit=null;x+=e.clientX-prev.clientX;y+=e.clientY-prev.clientY;move();
  }
  pointers.set(e.pointerId,e);
 });
 for(const name of ['pointercancel','pointerup','lostpointercapture'])on(name,e=>pointers.delete(e.pointerId));
 on('dblclick',e=>{
  if(!enabled())return;
  const r=poster.getBoundingClientRect();
  zoom(scale===1?2:.01,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
 });
 on('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||!enabled()||scale<=1)return;
  const step=e.shiftKey?100:32;
  const offset={ArrowUp:[0,step],ArrowDown:[0,-step],ArrowLeft:[step,0],ArrowRight:[-step,0]}[e.key];
  if(!offset)return;
  e.preventDefault();zoom(1,0,0,...offset);
 });
 return {move,zoom,fit,reset,anchor,restore,bind,openCamera,code:()=>code,release:()=>{if(!manual)refit=null},
  disconnect:()=>{resize.disconnect();pointers.clear();bind(null)}};
}
