import {updateAddress} from './location.mjs?v=5';

const hero=document.getElementById('under');
if(hero)connect(hero);

function connect(root){
 const $=s=>root.querySelector(s);
 const pad=$('#under-pad'),range=$('#under-range'),stage=$('.under-stage'),pin=$('.under-pin'),tag=$('.under-tag');
 const next=$('#under-open'),title=$('#under-id'),draw=$('#under-net b'),drill=$('#under-net small'),hint=$('#under-hint');
 const {center,extent,angle,grid,pitch,pads}=JSON.parse($('#under-pads').textContent);
 const cs=Math.cos(angle*Math.PI/180),sn=Math.sin(angle*Math.PI/180);
 const address=new URL(next.href);
 const contacts=new Map();
 let selected,split,drag,hover,failed;
 function screen(dx,dy){
  return [.5+(cs*dx-sn*dy)/extent[0],.5+(sn*dx+cs*dy)/extent[1]];
 }
 function pick(x,y){
  const dx=(x-.5)*extent[0],dy=(y-.5)*extent[1];
  const col=Math.round((center[0]+cs*dx+sn*dy-grid[0])/pitch);
  const row=Math.round((center[1]-sn*dx+cs*dy-grid[1])/pitch);
  if(col>=0&&col<18&&row>=0&&row<18)return contacts.get(pads[row*18+col][0]);
 }
 pad.replaceChildren();
 for(const [i,[id,net,via]] of pads.entries()){
  const [x,y]=screen(grid[0]+pitch*(i%18)-center[0],grid[1]+pitch*Math.floor(i/18)-center[1]);
  const label=net.startsWith('unconnected-(')?'Unconnected':net;
  contacts.set(id,{id,net,label,via,x,y});
  const option=new Option(id+' · '+label,id);
  pad.add(option);
 }
 function apply(write=false){
  const {id}=selected,back='?pad='+id+'&split='+split+'#under';
  address.searchParams.set('pin',id);
  address.searchParams.set('from',back);
  next.href=address.href;
  next.setAttribute('aria-label','Inspect pad U1.'+id+' in the layer viewer');
  if(write)updateAddress(new URL(back,location.href));
 }
 function point(spot){
  hover=spot;
  const v=spot||selected;
  const visible=!failed&&v.x>split/100;
  pin.hidden=!visible;
  tag.hidden=!visible||!spot;
  stage.toggleAttribute('data-pick',!!spot);
  if(!visible)return;
  pin.style.left=v.x*100+'%';
  tag.style.left='clamp(27px,'+pin.style.left+',calc(100% - 27px))';
  pin.style.top=tag.style.top=v.y*100+'%';
  tag.textContent=v.id;
 }
 function move(n){
  split=Math.max(0,Math.min(100,Math.round(n)));
  range.value=split;
  range.setAttribute('aria-valuetext',split+'% assembly, '+(100-split)+'% copper');
  root.style.setProperty('--cut',split+'%');
  point(null);
 }
 function choose(v,position=null){
  selected=v;
  pad.value=v.id;
  title.textContent='U1 · '+v.id;draw.textContent=v.label;draw.title=v.net;
  drill.textContent=v.via?'0.1 mm microvia':'No center drill';
  move(position??Math.min(split,Math.floor(v.x*100-11)));
  apply();
 }
 function restore(){
  const u=new URLSearchParams(location.search),v=contacts.get(u.get('pad'));
  const n=/^(?:100|[1-9]?\d)$/.test(u.get('split'))?Number(u.get('split')):null;
  choose(v||contacts.get('V16'),n??(v?Math.min(50,Math.floor(v.x*100-11)):50));
 }
 function fail(e){
  e.setAttribute('data-missing','');
  failed=true;
  root.dataset.failed='';
  range.disabled=true;
  if(selected)point(null);
  hint.textContent='Choose a pad to see its layer.';
 }
 function coords(e){
  const r=stage.getBoundingClientRect();
  return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,r.width];
 }
 function hit(e){
  const [x,y,w]=coords(e);
  if(x<split/100||Math.abs(x-split/100)*w<14||e.target.closest('.under-split'))return null;
  return pick(x,y);
 }
 function end(e){
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=null;
  if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
  delete root.dataset.drag;
  if(e.type==='pointerup'){
   if(!d.sliding&&d.pad)choose(d.pad);
   if(!d.sliding&&!d.pad&&!d.handle)move(coords(e)[0]*100);
   apply(true);
  }else move(d.initial);
  point(null);
 }
 range.addEventListener('input',()=>{move(+range.value);apply()});
 range.addEventListener('change',()=>{move(+range.value);apply(true)});
 pad.addEventListener('change',()=>{choose(contacts.get(pad.value));apply(true)});
 stage.addEventListener('pointerdown',e=>{
  if(failed||drag||!e.isPrimary||e.button!==0)return;
  const [x]=coords(e),v=hit(e),handle=!!e.target.closest('.under-split');
  drag={id:e.pointerId,initial:split,start:e.clientX,pad:v,handle,delta:handle?x*100-split:0};
  stage.setPointerCapture(e.pointerId);point(v);
 });
 stage.addEventListener('pointermove',e=>{
  if(failed)return;
  if(!drag){if(e.pointerType==='mouse'&&!e.buttons)point(hit(e));return}
  if(e.pointerId!==drag.id)return;
  if(!drag.sliding&&Math.abs(e.clientX-drag.start)<5)return;
  drag.sliding=true;root.dataset.drag='';
  move(coords(e)[0]*100-drag.delta);
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,end);
 stage.addEventListener('pointerleave',()=>{if(!drag&&hover)point(null)});
 window.addEventListener('popstate',restore);
 hint.textContent='Slide to reveal copper. Pick a pad.';
 root.dataset.on='';pad.disabled=false;range.disabled=false;restore();
 const photos=stage.querySelectorAll('img');
 for(const im of photos){
  im.addEventListener('error',()=>fail(im));
  if(im.complete&&!im.naturalWidth)fail(im);
 }
 // At 0% or 100% Chromium can skip the fully clipped lazy image. As soon as
 // this section approaches, request both faces for a clean first movement.
 function prepare(){for(const im of photos)im.loading='eager'}
 if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(events=>{
   if(events.some(e=>e.isIntersecting)){observer.disconnect();prepare()}
  },{rootMargin:'850px 0px'});
  observer.observe(stage);
 }else prepare();
}
