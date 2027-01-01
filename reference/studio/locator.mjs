/* A true front projection. KiCad drawings on both surfaces use the same XY
 * coordinates, so no reflection or registration-by-eye is needed. The
 * SVG overlay owns interaction and remains available if the network fails. */
import {createCache,physicalOutline,paint} from '../layers/vectors.mjs?v=5';
const finishes=new Set(['ENIG','ENEPIG','ENIG-RoHS']);
const ink=(w,h)=>{
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw Error('No drawing surface');
 return {canvas,ctx};
};
export function locator(box,db){
 const d=db.locator;
 if(!d||d.source!==db.sha256)throw Error('Unmatched board revision');
 const cache=createCache(d),svg=box.querySelector('svg'),outline=physicalOutline(d);
 const legend=box.closest('.drawing').querySelector('.drawingtop b');
 const bg=document.createElement('canvas');bg.className='contact-art';
 bg.setAttribute('aria-hidden','true');
 box.insertBefore(bg,svg);
 const target=bg.getContext('2d',{alpha:true});
 if(!target)throw Error('No drawing surface');
 const assets=new Map();
 const metal=finishes.has(d.finish)?'#efc577':'#d9dfdf';
 const flex=db.key==='site-flex';
 const colors=flex?['#9e5213','#d68a32']:['#12473f','#247163'];
 let selection,render=0,counter=0,prior='';
 function release(){
  delete box.dataset.artwork;legend.textContent='Front projection';prior='';
 }
 function request(){
  if(render||!selection)return;
  render=requestAnimationFrame(()=>{render=0;draw()});
 }
 function show(row){
  selection=row;
  const side=row.row[row.mode==='pins'?3:2]==='Back'?'B':'F';
  if(box.dataset.artwork&&side!==box.dataset.artwork)release();
  request();
 }
 async function draw(){
  const rect=svg.getBoundingClientRect(),clip=svg.viewBox.baseVal;
  if(!rect.width||!rect.height||!selection||!clip.width||!clip.height)return;
  const job=++counter,{row,mode,width,height,ratio}=selection;
  const side=row[mode==='pins'?3:2]==='Back'?'B':'F';
  const scale=Math.min(2.5,Math.max(1.6,devicePixelRatio),Math.sqrt(1860000/(rect.width*rect.height)));
  const w=Math.round(rect.width*scale),h=Math.round(rect.height*scale);
  const signature=[side,clip.x,clip.y,clip.width,clip.height,w,h].join('|');
  if(prior===signature)return;
  try{
   if(db.size.some((n,i)=>Math.abs(n/1e6-[width,height][i])>.00051))throw Error('Unmatched projection');
   if(!assets.has(side)){
    const layers=['Cu','Mask','Silkscreen'];
    assets.set(side,Promise.all(layers.map(k=>cache.drawing(side+'.'+k))));
   }
   const [copper,mask,silk]=await assets.get(side);
   if(job!==counter||!box.isConnected)return;
   // Recompute the SVG preserveAspectRatio transform, including the centred
   // letterboxing. All drawing operations below are in local millimetres.
   const z=Math.min(rect.width/clip.width,rect.height/clip.height);
   const x=rect.width*.5+z*(300-width*ratio*.5-clip.x-clip.width*.5);
   const y=rect.height*.5+z*(244-height*ratio*.5-clip.y-clip.height*.5);
   const X=w/rect.width,Y=h/rect.height;
   const matrix=[z*ratio*X,0,0,z*ratio*Y,x*X,y*Y];
   const c=ink(w,h),m=ink(w,h);
   c.ctx.setTransform(...matrix);paint(c.ctx,copper,colors[1]);c.ctx.resetTransform();
   m.ctx.setTransform(...matrix);paint(m.ctx,mask,metal);m.ctx.resetTransform();
   // An opening in the mask is only exposed metal if there is copper beneath.
   m.ctx.globalCompositeOperation='destination-in';m.ctx.drawImage(c.canvas,0,0);
   bg.width=w;bg.height=h;
   target.save();target.setTransform(...matrix);target.clip(outline,'evenodd');
   target.fillStyle=colors[0];target.fill(outline,'evenodd');
   target.resetTransform();target.drawImage(c.canvas,0,0);target.drawImage(m.canvas,0,0);
   m.ctx.clearRect(0,0,w,h);m.ctx.globalCompositeOperation='source-over';
   m.ctx.setTransform(...matrix);paint(m.ctx,silk,'#edf1e4');target.drawImage(m.canvas,0,0);
   target.restore();c.canvas.width=m.canvas.width=0;
   prior=signature;
   legend.textContent=side==='B'?'Back copper':'Front copper';
   box.dataset.artwork=side;bg.dataset.mapping=matrix.join(',');
  }catch{if(job===counter){assets.delete(side);release()}}
 }
 const zoom=new MutationObserver(()=>{counter++;request()});
 zoom.observe(svg,{attributes:true,attributeFilter:['viewBox']});
 const size=new ResizeObserver(()=>{counter++;request()});size.observe(svg);
 window.addEventListener('pagehide',event=>{if(!event.persisted){
  zoom.disconnect();size.disconnect();cancelAnimationFrame(render);counter++;cache.close();assets.clear();bg.width=bg.height=0;
 }});
 return {show};
}
