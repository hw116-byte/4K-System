// One native millimetre frame drives the layer viewer and the two images.
// Source pixels are sampled once, without using browser-dependent CSS scale.
import {registration} from './reveal-data.mjs?v=5';
import {layerTitle} from './scene.mjs?v=5.8';
const $=id=>document.getElementById(id);
const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
export function registered(board){
 const frame=board&&registration[board.key];
 return frame&&frame.source===board.sha256?frame:null;
}
export function compareLayer({change,redraw,fail,select}){
 const toggle=$('reveal'),handle=$('reveal-line'),host=$('drawing'),status=$('reveal-status');
 const thumb=handle.querySelector('span');
 const pair=$('compare-drawings'),left=$('against'),right=$('primary');
 const surfaceHelp=$('reveal-help').textContent;
 const label=(select,value,title)=>{
  select.value=value;select.title=title;
  select.parentNode.querySelector('strong').textContent=value||direction()+' CAD';
 };
 function choices(){
  left.replaceChildren(new Option('CAD assembly',''));right.replaceChildren();
  const drawings=Object.keys(board.artwork);
  for(const control of [left,right]){
   for(const [name,keys]of [['Copper',board.copper],['Other drawings',drawings.filter(k=>!board.copper.includes(k))]]){
    const group=document.createElement('optgroup');group.label=name;
    for(const k of keys)group.append(new Option(k+' · '+layerTitle(board,k),k));
    control.append(group);
   }
  }
 }
 left.onchange=()=>select('left',left.value);
 right.onchange=()=>select('right',right.value);
 function setPair(on){
  pair.hidden=!on;$('stage').classList.toggle('comparing',on);
  if(!on)return;
  const {against,layer}=active;
  left.options[0].textContent=direction()+' CAD assembly';
  label(left,against,against?layerTitle(board,against):left.options[0].textContent);
  label(right,layer,layerTitle(board,layer));
  handle.setAttribute('aria-label',against?'Left drawing coverage':'Assembled board coverage');
  $('reveal-help').textContent=against?'Left shows '+against+'. Right shows '+layer+'. Drag the divider or use the arrow keys. Shift moves by 10 percent. Home and End show one drawing.':surfaceHelp;
 }
 const reads=new Map();
 let board=null,active=null,image=null,side='',value=50,pointer=null,frame=null,version=0,saved=50;
 let endKey=null,keypress=false;
 let rendering=null,detail=null,delay=0,grace=0;
 function endDetail(){
  clearTimeout(delay);clearTimeout(grace);delay=grace=0;
  rendering?.abort();rendering=null;detail=null;
  delete host.dataset.detail;
 }
 function suspend(){
  clearTimeout(delay);delay=0;delete host.dataset.detail;
  if(rendering&&!grace)grace=setTimeout(endDetail,16000);
 }
 function redrawAtScale(m,w,h,ratio){
  if(!frame||Math.hypot(m.a,m.b)<1.3*frame.ppm){suspend();return null}
  clearTimeout(grace);grace=0;
  if(!rendering&&!delay){
   delay=setTimeout(async()=>{
    delay=0;
    const controller=new AbortController();rendering=controller;
    try{
     const {openDetail}=await import('./reveal-detail.mjs?v=5');
     if(controller.signal.aborted)return;
     const fine=await openDetail(host,board,frame,redraw,controller.signal);
     if(controller.signal.aborted)return;
     detail=fine||false;redraw();
    }catch{if(!controller.signal.aborted){detail=false;redraw()}}
   },150);
  }
  if(detail===false){host.dataset.detail='still';return null}
  if(!detail){host.dataset.detail='loading';return null}
  let canvas;
  try{canvas=detail.view(m,w,h,ratio)}
  catch{canvas=false}
  if(canvas===false){detail.dispose();detail=false;host.dataset.detail='still';return null}
  host.dataset.detail=canvas?'geometry':'loading';
  return canvas;
 }
 function release(){
  if(pointer!==null&&handle.hasPointerCapture(pointer))handle.releasePointerCapture(pointer);
  clearTimeout(endKey);keypress=false;pointer=null;delete handle.dataset.drag;
 }
 function reset(){
  release();endDetail();version++;board=null;active=null;image=null;frame=null;side='';saved=50;
  delete host.dataset.face;delete host.dataset.against;setPair(false);
  handle.hidden=status.hidden=toggle.hidden=true;
  toggle.setAttribute('aria-pressed','false');toggle.removeAttribute('aria-busy');
  reads.clear();
 }
 function read(kind){
  if(reads.has(kind))return reads.get(kind);
  const target=board.key;
  const promise=new Promise((resolve,reject)=>{
   const img=new Image();img.decoding='async';img.alt='';
   img.onload=()=>resolve(img);img.onerror=()=>reject(Error('CAD image did not load'));
   img.src=new URL('../studio/views/'+target+'-'+kind+'.webp',import.meta.url).href;
  });
  reads.set(kind,promise);return promise;
 }
 function direction(){return active?.flip?'Back':'Front'}
 function position(next){
  value=clamp(next);
  handle.style.left=value+'%';
  thumb.style.marginLeft=value<5?'max(0px, calc(21px - '+value+'cqw))':value>95?'min(0px, calc('+(100-value)+'cqw - 21px))':'0px';
  handle.setAttribute('aria-valuenow',String(value));
  handle.setAttribute('aria-valuetext',value+'% '+(active.against||direction().toLowerCase()+' assembly')+', '+(100-value)+'% '+active.layer);
 }
 async function sync(next,model){
  if(board!==next){reset();board=next;frame=registered(board);choices()}
  const ok=frame&&model.view==='flat';
  toggle.hidden=!ok;
  const on=!!ok&&model.reveal!=null;
  toggle.setAttribute('aria-pressed',String(on));
  toggle.title=on?'Hide comparison (C)':'Compare two drawings or the CAD assembly (C)';
  toggle.setAttribute('aria-label',toggle.title.replace(' (C)',''));
  const key=on&&!model.against?(model.flip?'bottom':'top'):'';
  active=on?model:null;
  if(!key||key!==side){release();image=null;handle.hidden=true;delete host.dataset.face}
  side=key;setPair(on);
  const call=++version;
  delete host.dataset.against;
  if(!on||model.against){
   if(on){
    host.dataset.against=model.against;handle.hidden=false;
    saved=model.reveal;position(saved);
   }
   suspend();status.hidden=true;toggle.removeAttribute('aria-busy');return;
  }
  if(pointer===null&&!keypress){saved=model.reveal;position(saved)}
  if(image)return;
  status.textContent='Loading '+direction().toLowerCase()+' CAD view…';
  status.hidden=false;toggle.setAttribute('aria-busy','true');
  try{
   const photo=await read(key);
   if(call!==version)return;
   if(photo.naturalWidth!==frame.width||photo.naturalHeight!==frame.height)throw Error('Unmatched CAD aperture');
   image=photo;handle.hidden=false;
   host.dataset.face=side;
   status.hidden=true;toggle.removeAttribute('aria-busy');
   redraw();
  }catch{
   if(call!==version)return;
   reads.delete(key);fail();
  }
 }
 function send(){
  if(!active||pointer===null&&!keypress)return;
  release();saved=value;change(value,false);
 }
 function slide(x){
  const bounds=host.getBoundingClientRect();
  if(!bounds.width||!active)return;
  position(100*(x-bounds.left)/bounds.width);redraw();
 }
 handle.addEventListener('pointerdown',e=>{
  if(!active||e.button!==0||pointer!==null)return;
  e.preventDefault();pointer=e.pointerId;handle.dataset.drag='1';handle.setPointerCapture(pointer);
 });
 handle.addEventListener('pointermove',e=>{if(pointer===e.pointerId)slide(e.clientX)});
 handle.addEventListener('pointerup',e=>{if(pointer===e.pointerId)send()});
 for(const name of ['lostpointercapture','pointercancel'])handle.addEventListener(name,e=>{if(pointer===e.pointerId)send()});
 handle.addEventListener('keydown',e=>{
  if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
  const d=e.shiftKey?10:1;
  const diff={ArrowLeft:-d,ArrowRight:d,ArrowUp:d,ArrowDown:-d,Home:-100,End:100,PageDown:-10,PageUp:10,Enter:50-value,' ':50-value};
  if(!Object.hasOwn(diff,e.key))return;
  e.preventDefault();e.stopPropagation();keypress=true;position(value+diff[e.key]);redraw();
  clearTimeout(endKey);endKey=setTimeout(send,220);
 });
 handle.addEventListener('keyup',()=>{if(keypress)send()});
 handle.addEventListener('blur',()=>{if(keypress)send()});
 handle.addEventListener('dblclick',e=>{e.preventDefault();change(50,false)});
 toggle.addEventListener('click',()=>{if(!toggle.hidden)change(active?null:saved,true)});
 function stage(model){
  return active&&frame&&model.view==='flat'&&model.reveal!=null&&!model.against&&model.flip===(side==='bottom')?frame:null;
 }
 function covers(e){
  if(!active||!e||!image&&!active.against)return false;
  const rect=host.getBoundingClientRect();
  return e.clientX-rect.left<rect.width*value/100;
 }
 function paint(ctx,m,w,h,zoom,overlay){
  if(!image||!active)return;
  if(!value){suspend();return}
  const fine=redrawAtScale(m,w,h,ctx.getTransform().a);
  const end=w*value/100,back=side==='bottom',f=frame;
  // Use a screen-space clip. The copper and the hardware then undergo the
  // identical world transform, including rotation, zoom, pan and back view.
  ctx.save();ctx.beginPath();ctx.rect(-1,-1,end+1+(value===100?1:0),h+2);ctx.clip();
  ctx.clearRect(-1,-1,w+2,h+2);
  if(fine)ctx.drawImage(fine,0,0,w,h);
  ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
  if(!fine){
  ctx.save();
  // Inverse image calibration from pixels into board millimetres. The rear
  // picture already looks from the back, hence the negative coefficient.
  ctx.translate((back?f.width-f.x:-f.x)/f.ppm,-f.y/f.ppm);
  ctx.scale((back?-1:1)/f.ppm,1/f.ppm);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(zoom<1.7){ctx.shadowColor='rgba(12,22,34,.25)';ctx.shadowBlur=15;ctx.shadowOffsetY=6}
  ctx.drawImage(image,0,0);ctx.restore();
  }
  if(overlay?.sel.type==='part'&&overlay.rec.side===+back){
   const [x,y,u,v]=overlay.rec.box,scale=Math.hypot(m.a,m.b);
   ctx.lineWidth=3.5/scale;ctx.strokeStyle='#fff';ctx.strokeRect(x,y,u-x,v-y);
   ctx.lineWidth=1.8/scale;ctx.strokeStyle='#0273eb';ctx.strokeRect(x,y,u-x,v-y);
  }
  ctx.restore();
 }
 return {sync,reset,paint,stage,covers,get fraction(){return value/100}};
}
// Footprint boxes come from the placement data. Positions are independent
// of whether a package was present in the 3D export.
export function footprint(index,side,x,y){
 let picked=null,area=Infinity;
 for(const item of index.byPart){
  if(item.p[2]!==side)continue;
  const [x0,y0,x1,y1]=item.box;
  if(x<x0||x>x1||y<y0||y>y1)continue;
  const s=(x1-x0)*(y1-y0);
  if(s<area){area=s;picked={type:'part',i:item.i}}
 }
 return picked;
}
