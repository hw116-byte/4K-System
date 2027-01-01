// The image, target, and printed coordinates use one transform per surface.
import {cleanNum} from '../layers/vectors.mjs?v=5';
import {getIndex,sideName} from '../layers/records.mjs?v=5';
import {layout,boardSurface,surface,drawBoard} from './surfaces.mjs?v=5.4';
export async function contact(id,reference,revision,net){
 const entry=await layout(id),{board,cache}=entry;
 if(board.key!==id||board.sha256!==revision)throw Error('CAD revision mismatch');
 if(!entry.index){
  const data=await cache.native();
  entry.index??=getIndex(board,data);
 }
 const index=entry.index;
 const dot=reference.lastIndexOf('.'),q=new URLSearchParams({part:reference.slice(0,dot),pin:reference.slice(dot+1)});
 const sel=index.resolve(q);
 if(sel?.type!=='pad')throw Error('A single pad is required');
 const {point,box,side,title,net:saved,pad}=index.detail(sel);
 if(title!==reference||saved?.name!==net)throw Error('Pin assignment mismatch');
 const view=await boardSurface(id,revision,side);
 return {...view,title,index:sel.i,point,box,pad,net};
}
const create=(tag,cls,text)=>{
 const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e;
};
const panel=(key,cls)=>{
 const holder=create('div','target-window '+cls),canvas=create('canvas',key);
 const ring=create('span','target-ring');
 holder.append(canvas,ring);holder.setAttribute('aria-hidden','true');
 return {holder,canvas,ring};
};
function drawPanel(view,record,zoom){
 const {holder,canvas,ring}=view,box=holder.getBoundingClientRect();
 if(!box.width||!box.height)return;
 const dpr=Math.min(2.4,Math.max(1.5,window.devicePixelRatio||1)),w=Math.round(box.width*dpr),h=Math.round(box.height*dpr);
 const ctx=surface(canvas,w,h);
 const [sx,sy]=record.size,center=zoom?record.point:[sx/2,sy/2];
 const px=zoom?w/4.8:Math.min(w/sx,h/sy)*.84;
 const {x,y}=drawBoard(ctx,record,center,px);
 ring.style.left=x*100/w+'%';ring.style.top=y*100/h+'%';
 if(zoom){
  const [x0,y0,x1,y1]=record.box;
  // Fit a connector pad independently along each axis. A fixed circular
  // target would cover the adjacent contacts on a 0.4 mm pitch at phone size.
  const dw=(x1-x0)*px/w*box.width,dh=(y1-y0)*px/h*box.height;
  const round=Math.abs(dw-dh)<.1;
  // Keep the radius in layout space. WebKit snaps transform percentages
  // to whole layer pixels, shifting the center on fractional column widths.
  ring.style.setProperty('--rx',Math.max(6,dw+(round?2.5:1))*.5+'px');
  ring.style.setProperty('--ry',Math.max(5,dh+(round?2.5:1))*.5+'px');
  ring.classList.toggle('slot',!round);
 }
 canvas.dataset.mm=String(w/px);
 canvas.dataset.position=[x,y].join(',');
}
const mapCoordinate=v=>cleanNum(v,6);
const active=new WeakMap();
function reloadFailed(id){
 for(const node of document.querySelectorAll('.target-view[data-status="unavailable"]')){
  if(!id||node.dataset.board===id)active.get(node)?.retry();
 }
}
window.addEventListener('online',()=>reloadFailed());
window.addEventListener('pageshow',event=>{if(event.persisted)reloadFailed()});
function prepare(host){
 const full=panel('target-whole','target-board'),crop=panel('target-area','target-crop');
 const tag=create('div','target-label'),chosen=create('span','target-ref'),position=create('span','target-coordinates');
 const area=create('div','target-views'),scale=create('span','target-scale','1 mm'),message=create('span','target-wait');
 scale.title='1 mm in the magnified view';
 crop.holder.append(scale);
 area.append(full.holder,crop.holder,message);tag.append(chosen,position);
 host.replaceChildren(area,tag);
 let shown=false,ticket=0,frame=0,current,record;
 const repaint=()=>{
  cancelAnimationFrame(frame);
  if(!record||!shown)return;
  frame=requestAnimationFrame(()=>{
   if(!record||!host.isConnected||!host.getClientRects().length)return;
   drawPanel(full,record,false);drawPanel(crop,record,true);
   host.dataset.status='ready';
   host.dispatchEvent(new Event('padpaint',{bubbles:true}));
  });
 };
 async function load(){
  if(!shown||!current)return;
  const turn=++ticket,d=current;
  try{
   const info=await contact(d.id,d.ref,d.revision,d.net);
   if(turn!==ticket)return;
   record=info;
   const pos=info.point.map(mapCoordinate).join(', ')+'\u00a0mm';
   host.dataset.pad=String(info.index);host.dataset.side=sideName(info.side);
   host.dataset.position=info.point.join(',');host.dataset.net=info.net;
   position.replaceChildren(create('span','',sideName(info.side)),create('span','',pos));
   host.title=info.title+' · '+info.net+' · '+pos+' from the front-view outline origin';
   host.setAttribute('aria-label',d.label+'. '+sideName(info.side)+'. '+pos+' from the front-view outline origin.');
   repaint();
  }catch{
   if(turn!==ticket)return;
   host.dataset.status='unavailable';
   message.textContent='Preview unavailable. Open the pin in 3D.';
   position.textContent='';
  }
 }
 const retry=()=>{
  if(host.dataset.status!=='unavailable')return;
  message.textContent='';host.dataset.status='loading';load();
 };
 const wake=()=>{
  if(!shown){shown=true;load()}
  else if(host.dataset.status==='unavailable')reloadFailed(host.dataset.board);
 };
 if('IntersectionObserver'in window){
  // Jump links can scroll past both boards at once. Don't start two
  // multi-layer drawing loads on the way to a different section.
  let pending;
  const io=new IntersectionObserver(entries=>{
   clearTimeout(pending);
   if(!entries[entries.length-1].isIntersecting)return;
   const begin=()=>{io.disconnect();if(host.isConnected&&!shown)wake()};
   if(location.hash==='#contact-map')begin();
   else pending=setTimeout(begin,95);
  });
  io.observe(host);
 }else shown=true;
 host.addEventListener('focus',wake);host.addEventListener('pointerenter',wake);
 const ro=new ResizeObserver(repaint);ro.observe(crop.holder);ro.observe(full.holder);
 const update=d=>{
  if(current?.ref===d.ref&&current.id===d.id&&current.revision===d.revision&&current.net===d.net&&record){
   host.setAttribute('aria-label',d.label+'. '+sideName(record.side)+'. '+record.point.map(mapCoordinate).join(', ')+' mm from the front-view outline origin.');
   repaint();
   return;
  }
  current=d;record=null;ticket++;
  for(const name of ['side','position','pad','net'])delete host.dataset[name];
  host.dataset.status='loading';host.dataset.board=d.id;host.dataset.reference=d.ref;
  chosen.textContent=d.ref;position.textContent='';message.textContent='';
  host.setAttribute('aria-label',d.label);host.removeAttribute('title');
  load();
 };
 return {update,retry,frame:()=>host.dataset.status==='ready'?record:null};
}
export const contactFrame=host=>active.get(host)?.frame();
export function bindContact(host,options){
 if(!active.has(host))active.set(host,prepare(host));
 active.get(host).update(options);
}
