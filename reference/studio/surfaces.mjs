// Component-side details come from the same board revision and plots used
// by the layer and CAD viewers. Keep all transforms in millimetres until draw.
import {jsonFile,createCache,physicalOutline,paint,mm} from '../layers/vectors.mjs?v=5';
const loaded=new Map(),asyncMemo=(cache,name,run)=>{
 if(!cache.has(name))cache.set(name,Promise.resolve().then(run).catch(error=>{cache.delete(name);throw error}));
 return cache.get(name);
};
const requests=new Set();
window.addEventListener('pagehide',()=>{
 for(const controller of requests)controller.abort();
 requests.clear();loaded.clear();
});
export function layout(id){
 return asyncMemo(loaded,id,async()=>{
  const controller=new AbortController();requests.add(controller);
  try{
   const board=await jsonFile('data/'+id+'.json',controller.signal);
   if(board.key!==id||controller.signal.aborted)throw Error('Unknown board');
   const cache=createCache(board);
   controller.signal.addEventListener('abort',()=>cache.close(),{once:true});
   return {board,cache,outline:physicalOutline(board),size:board.size.map(mm),faces:new Map()};
  }catch(error){requests.delete(controller);throw error}
 });
}
export async function boardSurface(id,revision,side){
 const {board,cache,outline,size,faces}=await layout(id);
 if(board.sha256!==revision)throw Error('CAD revision mismatch');
 const layer=(side?'B':'F')+'.';
 const plots=await asyncMemo(faces,side,()=>Promise.all(['Cu','Mask','Silkscreen'].map(k=>cache.drawing(layer+k))));
 return {board,plots,side,outline,size};
}
export function surface(canvas,w,h){
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d');
 c.imageSmoothingEnabled=true;
 return c;
}
function buffer(w,h){return surface(document.createElement('canvas'),w,h)}
function tint(c,from,to){
 const g=c.createLinearGradient(0,0,c.canvas.width*.46,c.canvas.height);
 g.addColorStop(0,from);g.addColorStop(1,to);return g;
}
const flat=c=>c.setTransform(1,0,0,1,0,0);
function cutout(c,mask){
 c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);
 c.globalCompositeOperation='source-over';
}
export function drawBoard(ctx,record,anchor,px,py=px){
 const {outline,plots,side,board}=record;
 const [x,y]=anchor,w=ctx.canvas.width,h=ctx.canvas.height,s=side?-px:px;
 const matrix=[s,0,0,py,w*.5-x*s,h*.5-y*py];
 const raw=buffer(w,h),mask=buffer(w,h),ink=buffer(w,h);
 const metal=['ENIG','ENEPIG','Hard Gold','Immersion gold'].includes(board.stack?.finish)||board.key==='site-flex';
 const film=board.key==='site-flex';
 const base=film?tint(ctx,'#d18222','#be6412'):tint(ctx,'#15463f','#0b332e');
 const foil=film?tint(ctx,'#edaa36','#dd8b29'):tint(ctx,'#27715f','#164f48');
 const exposed=metal?tint(ctx,'#f5d394','#cba061'):tint(ctx,'#dadddf','#b7c1c7');
 ctx.save();ctx.setTransform(...matrix);ctx.clip(outline,'evenodd');flat(ctx);
 ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
 for(const [i,c]of [raw,mask,ink].entries()){
  c.setTransform(...matrix);paint(c,plots[i],i===2?'#eaefec':'#fff');flat(c);
 }
 raw.globalCompositeOperation='source-in';raw.fillStyle=foil;raw.fillRect(0,0,w,h);ctx.drawImage(raw.canvas,0,0);
 // Ignore legend strokes at mask openings. Exposed metal requires both
 // copper and an opening. No package rectangles or inferred pads are drawn.
 ink.globalCompositeOperation='destination-out';ink.drawImage(mask.canvas,0,0);
 cutout(mask,raw.canvas);
 mask.globalCompositeOperation='source-in';mask.fillStyle=exposed;mask.fillRect(0,0,w,h);
 ctx.drawImage(mask.canvas,0,0);ctx.drawImage(ink.canvas,0,0);ctx.restore();
 for(const c of [raw,mask,ink])c.canvas.width=c.canvas.height=0;
 const [cx,cy]=record.point||anchor;
 return {x:w*.5+(cx-x)*s,y:h*.5+(cy-y)*py};
}
