// A common screen scale preserves the actual ratio across the two outlines.
// Revisions, material layers and millimetres come from the same board record.
import {boardSurface,surface,drawBoard} from './surfaces.mjs?v=5';
import {mm,cleanNum} from '../layers/vectors.mjs?v=5';
import {updateAddress} from './location.mjs?v=5';

const root=document.getElementById('dimensions');
const trigger=document.getElementById('size-trigger');
const db=JSON.parse(document.getElementById('size-data').textContent);
const base=new URL(document.body.dataset.base,location.href);
const copy=document.getElementById('size-copy'),fallback=document.getElementById('size-fallback');
const control=Array.from(root.querySelectorAll('button[data-surface]'));
const fromRoot=path=>new URL(path,base);
const length=n=>cleanNum(mm(n),6)+' mm';
const labels=key=>db[key].name+' · '+db[key].revision;
const fields=Array.from(root.querySelectorAll('.size-board'),holder=>{
 const find=q=>holder.querySelector(q);
 const view=find('.size-view'),link=find('.size-open'),select=find('select');
 const board={holder,find,view,link,select,canvas:find('canvas'),retry:find('.size-wait button')};
 board.retry.addEventListener('click',()=>load(board));
 return board;
});
let side=0,awake=false,frame=0,timer;
function current(){
 const u=new URL(location.href);u.search='';u.hash='dimensions';
 if(trigger){
  const q=new URL(location.href).searchParams;
  for(const key of ['search','system','copper','revision']){
   if(q.get(key))u.searchParams.set(key,q.get(key));
  }
 }
 if(fields[0].key!==root.dataset.first||fields[1].key!==root.dataset.second){
  u.searchParams.set('board',fields[0].key);u.searchParams.set('beside',fields[1].key);
 }
 if(side)u.searchParams.set('surface','back');
 return u;
}
function updateLinks(board){
 const {key,link,find}=board;
 const back=current();
 const from=back.pathname.slice(base.pathname.length)+back.search+back.hash;
 const layers=fromRoot('reference/layers/');
 layers.search=new URLSearchParams({board:key,layer:side?'B.Cu':'F.Cu',view:'flat',from});
 if(side)layers.searchParams.set('flip','1');
 const page=fromRoot('reference/'+key+'/');
 find('.size-link').href=page.href;
 find('.size-layers').href=link.href=layers.href;
 page.searchParams.set('face','3d');
 find('.size-space').href=page.href;
 find('nav').setAttribute('aria-label',labels(key)+' details');
 link.setAttribute('aria-label','Open '+labels(key)+' in Layers, '+(side?'back':'front')+' surface');
}
function queue(){
 if(frame)return;
 frame=requestAnimationFrame(()=>{frame=0;render()});
}
function render(){
 if(!awake||!root.isConnected)return;
 const boxes=fields.map(f=>f.view.getBoundingClientRect());
 if(boxes.some(box=>box.width<10||box.height<10))return;
 const positions=boxes.map(({width,height},i)=>{
  const [w,h]=db[fields[i].key].size.map(mm);
  const thin=width<225;
  const left=thin?29:48,right=thin?9:19,top=thin?35:47,bottom=thin?10:19;
  return {w,h,width,height,cx:(width+left-right)/2,cy:(height+top-bottom)/2,fit:Math.min((width-left-right)/w,(height-top-bottom)/h)};
 });
 const scale=Math.min(...positions.map(p=>p.fit));
 if(!Number.isFinite(scale)||scale<=0)return;
 // When a short carrier is next to a 114 mm flex the vertical label can
 // extend higher than the width line. Move only that line and its ends.
 const offsets=fields.map((board,i)=>{
  const {w,h}=positions[i];
  const a=board.find('.dimension-x span').offsetWidth,b=board.find('.dimension-y span').offsetWidth;
  if(w*scale>a||h*scale>=b-10)return 0;
  return Math.ceil(Math.max(0,(b-h*scale)/2-4));
 });
 for(const [i,board] of fields.entries()){
  const {view,link,canvas,record,key}=board;
  const {w,h,width,height,cx,cy}=positions[i];
  const x=cx-w*scale/2,y=cy-h*scale/2;
  for(const [label,n] of Object.entries({bx:x,by:y,bw:w*scale,bh:h*scale})){
   link.style.setProperty('--'+label,n+'px');
  }
  link.style.setProperty('--extension',offsets[i]+'px');
  view.dataset.scale=String(scale);
  if(!record)continue;
  const density=Math.min(Math.max(devicePixelRatio||1,2),2.75);
  const W=Math.round(width*density),H=Math.round(height*density);
  const tag=[key,side,W,H,cx,cy,scale].join(':');
  if(view.dataset.paint===tag&&view.dataset.state==='ready')continue;
  try{
   // Account for integer canvas sizes without moving either dimension line.
   const ctx=surface(canvas,W,H);
   const dx=(width*.5-cx)/scale,dy=(height*.5-cy)/scale;
   drawBoard(ctx,record,[w/2+(side?-dx:dx),h/2+dy],scale*W/width,scale*H/height);
   view.dataset.paint=tag;view.dataset.state='ready';view.setAttribute('aria-busy','false');
  }catch{fail(board)}
 }
}
function fail(board){
 board.record=null;
 board.view.dataset.state='error';board.view.setAttribute('aria-busy','false');
 board.find('.size-wait span').textContent='Drawing unavailable.';
 board.retry.hidden=false;
}
async function load(board){
 if(!awake)return;
 const {key,view}=board,ticket=board.turn=Symbol(),expected=db[key],face=side;
 view.dataset.state='loading';view.setAttribute('aria-busy','true');
 board.find('.size-wait span').textContent='Loading board drawing…';
 board.retry.hidden=true;
 try{
  const record=await boardSurface(key,expected.sha256,face);
  if(ticket!==board.turn)return;
  if(!expected.size.every((v,i)=>record.board.size[i]===v)||record.board.t!==expected.t||record.board.copper.length!==expected.count)throw Error('Board specification mismatch');
  board.record=record;queue();
 }catch{if(ticket===board.turn)fail(board)}
}
function choose(board,key){
 const {find,select,view}=board,info=db[key];
 const changed=board.key!==key||board.side!==side;
 board.key=key;board.side=side;select.value=key;
 find('.size-picker strong').textContent=info.name;
 find('.size-picker small').textContent=info.revision;
 find('.dimension-x span').textContent=length(info.size[0]);
 find('.dimension-y span').textContent=length(info.size[1]);
 for(const [label,text] of Object.entries({width:length(info.size[0]),height:length(info.size[1]),thickness:length(info.t),count:info.count})){
  find('[data-measure="'+label+'"]').textContent=text;
 }
 if(changed){
  board.record=null;
  view.dataset.board=key;view.dataset.surface=side?'back':'front';
  view.dataset.state='loading';view.removeAttribute('data-paint');
  load(board);
 }
}
function show(first,second,flip,save){
 side=+!!flip;
 choose(fields[0],first);choose(fields[1],second);
 for(const field of fields){
  field.select.title=labels(field.key);
  updateLinks(field);
 }
 for(const [i,c]of control.entries())c.setAttribute('aria-pressed',String(side===i));
 const notes=[];
 const duplicate=db[first].name===db[second].name;
 for(const {key}of fields){
  const d=db[key],name=duplicate?labels(key):d.name;
  if(!d.total)notes.push(name+' has no saved material thicknesses.');
  else if(d.t!==d.total)notes.push(name+' has a material total of '+length(d.total)+' including mask.');
 }
 document.getElementById('size-side').textContent=side?' Back views are mirrored.':'';
 document.getElementById('size-note').textContent=notes.join(' ');
 clearTimeout(timer);fallback.hidden=true;copy.querySelector('span').textContent='Copy link';
 if(save)updateAddress(current());
 queue();
}
function restore(){
 const q=new URL(location.href).searchParams;
 const safe=(v,fallback)=>Object.hasOwn(db,v)?v:fallback;
 const first=safe(q.get('board'),root.dataset.first);
 let second=safe(q.get('beside'),root.dataset.second);
 if(first===second)second=[root.dataset.first,...Object.keys(db)].find(x=>x!==first);
 show(first,second,q.get('surface')==='back',false);
}
for(const [i,field]of fields.entries())field.select.addEventListener('change',()=>{
 const keys=fields.map(f=>f.select.value);
 if(keys[0]===keys[1])keys[1-i]=field.key;
 show(...keys,side,true);
});
for(const [i,c]of control.entries())c.addEventListener('click',()=>show(fields[0].key,fields[1].key,i,true));
copy.onclick=async()=>{
 const text=current().href;
 try{
  await navigator.clipboard.writeText(text);
  if(text!==current().href)return;
  copy.querySelector('span').textContent='Copied';clearTimeout(timer);
  timer=setTimeout(()=>{copy.querySelector('span').textContent='Copy link'},1800);
 }catch{
  if(text!==current().href)return;
  const input=fallback.querySelector('input');fallback.hidden=false;
  input.value=text;input.focus();input.select();
 }
};
function wake(){
 if(awake)return;
 awake=true;
 for(const board of fields)load(board);
}
function toggle(open){
 if(!trigger)return;
 root.hidden=!open;
 trigger.setAttribute('aria-expanded',String(open));
 if(open)queue();
}
restore();
root.hidden=false;
if(trigger){
 const close=document.createElement('button');
 close.type='button';close.className='size-close';close.setAttribute('aria-label','Close board comparison');close.title='Close board comparison';
 root.querySelector('.size-tools').append(close);
 function hide(){
  const u=new URL(location.href);u.hash='browse';
  for(const key of ['board','beside','surface'])u.searchParams.delete(key);
  history.replaceState(history.state,'',u);
  toggle(false);
  trigger.focus({preventScroll:true});
  trigger.scrollIntoView({block:'center',behavior:'instant'});
 }
 close.onclick=hide;
 trigger.addEventListener('click',event=>{
  if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  event.preventDefault();
  if(!root.hidden){hide();return}
  const link=current();
  history.pushState(history.state,'',link);restore();jump();
  fields[0].select.focus({preventScroll:true});
 });
 toggle(location.hash==='#dimensions');
}
// A resize observer fires after the animation frame callbacks. Redraw
// in that same delivery so a CSS resize never stretches the previous plate.
const resize=new ResizeObserver(render);
window.addEventListener('resize',queue);
for(const board of fields)resize.observe(board.view);
if('IntersectionObserver'in window){
 const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();wake()}},{rootMargin:'350px'});
 io.observe(root);
}else wake();
root.addEventListener('focusin',wake);
document.fonts?.ready.then(queue);
window.addEventListener('beforeprint',()=>{wake();render()});
window.addEventListener('online',()=>{
 for(const field of fields)if(field.view.dataset.state==='error')load(field);
});
function jump(){
 toggle(location.hash==='#dimensions');
 if(location.hash==='#dimensions'){
  wake();requestAnimationFrame(()=>root.scrollIntoView({block:'start',behavior:'instant'}));
 }
}
window.addEventListener('popstate',()=>{restore();jump()});
window.addEventListener('hashchange',jump);
jump();
