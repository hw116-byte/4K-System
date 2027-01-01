import {jsonFile,cleanNum as f} from '../layers/vectors.mjs?v=5';
import {updateAddress} from '../studio/location.mjs?v=5';
import {openBoard,describe} from './mesh.mjs?v=5';
import {$,all,library,notes,details,label,span,count} from './details.mjs?v=5';
const root=new URL('../../',import.meta.url),base=new URL('./',import.meta.url);
const number=(x,a,b,d)=>x!=null&&/^\d{1,3}$/.test(x)&&+x>=a&&+x<=b?+x:d;
const oneOf=(x,allowed,d)=>allowed.includes(x)?x:d;
const compact=matchMedia('(max-width:800px)');
const canvas=$('#trace-3d'),busy=$('#trace-busy'),failure=$('#trace-failure');
let records,book,graphics,data,state,side,origin='',step=0,controller,notice,pending=false;
const query=()=>new URLSearchParams(location.search);
function safeReturn(q){
 if(!q||q.length>1400)return '';
 const path=q.split(/[?#]/)[0];
 const systems=['4k-a','4k-b','direct-4k','direct-512','wireless-2k','three-site'];
 const list=['reference/','reference/layers/','reference/pins/','reference/xem8305/','systems/',...Object.keys(records).map(k=>'reference/'+k+'/'),
 ...systems.flatMap(k=>['','3d/','connections/','tech-specs/'].map(t=>'systems/'+k+'/'+t))];
 return list.includes(path)?q:'';
}
function flat(values){
 const params=new URLSearchParams({board:data.board.key,view:'flat',...values});
 return new URL('../layers/?'+params,base).href;
}
function canonical(){
 if(!data||pending||!graphics)return;
 const params=new URLSearchParams({board:data.board.key,net:data.net.name});
 if(state.pose!=='angle')params.set('pose',state.pose);
 if(state.space)params.set('lift',state.space);
 if(state.active!=null)params.set('layer',data.board.copper[state.active]);
 if(state.target)params.set('at',state.target.key);
 if(state.tab!=='path')params.set('tab',state.tab);
 if(!state.marks)params.set('labels','0');
 const camera=graphics.snapshot();
 if(camera)params.set('camera',camera);
 if(origin)params.set('from',origin);
 const url=new URL('?'+params,base);
 updateAddress(url.href);
 // The maps opened here return to this inspection. Done always exits it.
 const back='reference/traces/'+url.search;
 for(const a of all('#trace-item,#flat-link,.trace-cut-link')){
  if(a.hidden||!a.getAttribute('href'))continue;
  const target=new URL(a.href);
  if(back.length<=1400)target.searchParams.set('from',back);
  else target.searchParams.delete('from');
  a.href=target.href;
 }
 return url.href;
}
function toast(s){
 const msg=$('#trace-message');msg.textContent=s;msg.hidden=false;
 clearTimeout(notice);notice=setTimeout(()=>msg.hidden=true,3000);
}
function updateButtons(){
 const m=graphics?.model;if(!m)return;
 const c=state.target,l=state.active,selected=l==null?null:data.counts[l];
 const focus=$('#trace-focus'),action=$('#trace-item');
 focus.hidden=!c&&!selected;
 focus.querySelector('.focus-zoom').hidden=!c;
 if(c){
  focus.querySelector('b').textContent=c.label;
  const via=c.kind==='via';
  focus.querySelector('span').textContent=via?label(c.type,span(c),'Ø '+f(c.w)+' mm'):label('L'+(c.layer+1),f(c.x)+', '+f(c.y)+' mm');
  action.href=via?flat({view:'section',via:c.i}):flat({pad:c.i,layer:data.board.copper[c.layer]});
  action.textContent=via?'Section':'Pad map';
 }else if(selected){
  focus.querySelector('b').textContent='L'+(selected.i+1)+' · '+selected.key;
  const tracks=selected.tracks?count(selected.tracks,'track'):'';
  const width=selected.widths.size===1?'Width '+f([...selected.widths][0]*1000,3)+' µm':'';
  focus.querySelector('span').textContent=label(tracks,width,selected.area?f(selected.area,5)+' mm²':'Drill span only');
  action.href=flat({layer:selected.key,net:data.net.name});action.textContent='Layer';
 }
 const active=selected?.key||data.board.copper[c?.layer??m.first];
 $('#flat-link').href=flat({layer:active,net:data.net.name});
 if(!origin)$('.done').href=$('#flat-link').href;
 for(const b of all('button[data-pose]'))b.setAttribute('aria-pressed',String(state.pose===b.dataset.pose&&!state.manual));
 $('#trace-marks').setAttribute('aria-pressed',String(state.marks));
 $('#trace-marks').hidden=data.pads.length===0||data.pads.length>6;
 $('#trace-spacing').hidden=m.first===m.last;
 $('#lift').value=state.space;
 $('#lift').setAttribute('aria-valuetext',m.actual?(state.space?'Added spacing '+f(m.gap(state.space),4)+' mm per layer':'Saved layer positions'):'Illustrative separation '+state.space+'%');
 let metric=m.actual?(state.space?'Layer spacing increased':'Saved layer depths'):'Layer order only';
 if(state.pose==='board')metric+=' · '+active+' background';
 const msg=compact.matches?'Drag to turn. Pinch to zoom.':'Drag to rotate. Scroll to zoom. Right-drag to pan.';
 $('#trace-help').textContent=label(metric,msg);
 side.mark();canonical();
}
function refresh(){
 if(!graphics||!data||pending)return;
 graphics.selection();updateButtons();
}
function returnToScene(){
 if(compact.matches&&!document.body.classList.contains('wide')&&$('#trace-stage').getBoundingClientRect().top<0)window.scrollTo(0,0);
}
function choose(ref){
 if(!ref||pending)return;
 if(state.target?.key===ref.key){graphics.focus();returnToScene();return}
 state.target=ref;state.active=null;refresh();returnToScene();
}
function selectLayer(i){
 if(pending)return;
 state.target=null;state.active=state.active===i?null:i;refresh();returnToScene();
}
function clear(){
 if(!data||pending)return;
 state.target=null;state.active=null;refresh();
}
function manual(){
 if(state.manual||pending)return;
 state.manual=true;
 for(const b of all('button[data-pose]'))b.setAttribute('aria-pressed','false');
}
function reset(){
 if(!graphics||pending)return;
 state.manual=false;graphics.setPose();updateButtons();
}
function page(key,net,from=origin){
 const params=new URLSearchParams({board:key});
 if(net!=null)params.set('net',net);
 if(from)params.set('from',from);
 history.pushState(null,'','?'+params.toString());read(params);
}
function showNet(id){
 if(!book||pending)return;
 if(id===data.net.i){side.show('path');canonical();returnToScene();return}
 page(book.board.key,book.raw.nets[id]);
}
function firstNet(b){
 if(b.board.key==='frontend'){
  const focus=b.raw.nets.indexOf('/ASIC6_DATA1');if(focus!==-1)return focus;
 }
 // Prefer compact signals with two contacts for the initial example.
 const rank=n=>(n.pads.length===2?100:0)+(n.vias.length?40:0)+(n.tracks.length?30:0)+
  (/DATA|CLK|CLOCK|MOSI|MISO|USB|SYNC|RESET/i.test(n.name)?25:0)-Math.max(0,n.vias.length-12)-n.pads.length;
 return b.index.named.slice().sort((a,b)=>rank(b)-rank(a))[0].i;
}
function fail(message,key){
 pending=false;busy.hidden=true;failure.hidden=false;canvas.hidden=true;
 $('#names').hidden=true;$('#trace-scale').hidden=true;
 $('#trace-3d').removeAttribute('aria-busy');
 failure.querySelector('p').textContent=message;
 const fallback=records&&Object.hasOwn(records,key)?new URL('../layers/?board='+key,base):new URL('../boards/',base);
 if(data?.board.key===key)fallback.searchParams.set('net',data.net.name);
 failure.querySelector('a').href=fallback.href;
}
async function read(q){
 const token=++step;pending=true;
 const key=Object.hasOwn(records,q.get('board'))?q.get('board'):'frontend';
 origin=safeReturn(q.get('from'));
 $('.done').href=origin?new URL(origin,root).href:'../'+key+'/';
 busy.hidden=false;failure.hidden=true;
 canvas.setAttribute('aria-busy','true');canvas.hidden=false;$('#names').hidden=false;
 const gfx=import('./view.mjs?v=5');
 gfx.catch(()=>{});
 try{
  if(!book||book.board.key!==key){
   controller?.abort();book?.close();book=null;
   controller=new AbortController();
   const next=await openBoard(key,controller.signal);
   if(step!==token){next.close();return}
   book=next;
  }
  const net=q.get('net'),requested=book.index.resolve(new URLSearchParams({net:net||''}));
  const id=requested?.type==='net'?requested.i:firstNet(book);
  const rows=await book.load(id);
  if(step!==token)return;
  data=describe(book,id,rows);
  const title=label(data.net.name,book.board.name,book.board.revision);
  document.title=title+' · 3D copper · Neural Hardware';
  $('#trace-name').textContent=data.net.name;
  $('#trace-name').title=data.net.name;
  $('#trace-name').classList.toggle('long',data.net.name.length>22);
  $('#trace-board').textContent=label(book.board.name,book.board.revision,'3D copper');
  const active=data.board.copper.indexOf(q.get('layer'));
  const target=data.refs.find(r=>r.key===q.get('at'));
  state={pose:oneOf(q.get('pose'),['front','edge','board'],'angle'),space:number(q.get('lift'),0,100,0),manual:false,
   target,marks:q.get('labels')!=='0',tab:oneOf(q.get('tab'),['layers','nets'],'path'),camera:q.get('camera'),
   active:!target&&active>=0&&(data.counts[active].area||data.counts[active].spans)?active:null};
  side=details(book,data,state,{choose,selectLayer,showNet,flat});
  side.show(state.tab);
  const {viewer}=await gfx;
  if(step!==token)return;
  if(!graphics)graphics=viewer({choose,selectLayer,manual,changed:updateButtons,warn:toast});
  graphics.load(book,data,state);
  $('#names').hidden=false;pending=false;updateButtons();
  busy.hidden=true;canvas.removeAttribute('aria-busy');
  returnToScene();
  if(q.has('board')&&q.get('board')!==key)toast('Unknown board. Showing Frontend V29.');
  else if(net&&!requested)toast('That net is unavailable. Showing a net from this board.');
  else if(q.has('at')&&!target)toast('That position does not belong to the selected net.');
 }catch(e){
  if(e.name!=='AbortError'&&step===token)fail(e.message||'The trace could not be displayed.',key);
 }
}
for(const btn of all('button[data-pose]'))btn.onclick=()=>{
 if(!data||pending)return;
 state.pose=btn.dataset.pose;reset();
};
for(const btn of all('.trace-tabs [data-tab]'))btn.onclick=()=>{
 if(!side||pending)return;
 side.show(btn.dataset.tab);canonical();
 if(btn.dataset.tab==='nets'&&!compact.matches)$('#net-find').focus({preventScroll:true});
};
$('#lift').oninput=e=>{
 if(pending||!graphics)return;
 state.space=+e.currentTarget.value;graphics.changeSpace();updateButtons();
};
$('#trace-marks').onclick=()=>{if(state&&!pending){state.marks=!state.marks;refresh()}};
$('#trace-out').onclick=()=>graphics?.magnify(1/1.32);
$('#trace-in').onclick=()=>graphics?.magnify(1.32);
$('#trace-reset').onclick=reset;$('#trace-clear').onclick=clear;
$('.focus-zoom').onclick=()=>graphics?.focus();
$('#trace-info').onclick=()=>{if(data&&!pending)notes(book,data)};
$('#trace-reload').onclick=()=>location.reload();
$('#trace-full').onclick=()=>{
 const on=document.body.classList.toggle('wide'),btn=$('#trace-full');
 const title=on?'Show net inspector':'Expand viewer';
 btn.setAttribute('aria-label',title);btn.title=title;btn.setAttribute('aria-pressed',String(on));
 btn.querySelector('use').setAttribute('href',on?'#shrink':'#expand');
 window.scrollTo(0,0);graphics?.resize();
};
$('#trace-copy').onclick=async()=>{
 const href=canonical()||location.href;
 try{await navigator.clipboard.writeText(href);toast('Link copied')}
 catch{$('#trace-url').value=href;$('#trace-share').showModal();$('#trace-url').select()}
};
for(const d of all('dialog')){
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{
  const b=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))d.close();
 });
}
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||$('dialog[open]')||e.target.matches('input')||pending||!side)return;
 if(e.key==='Escape'){
  if(state.target||state.active!=null)clear();
  else if(document.body.classList.contains('wide'))$('#trace-full').click();
 }
 if((e.key==='/'||e.key.toLowerCase()==='f')&&!e.repeat){
  e.preventDefault();
  if(document.body.classList.contains('wide'))$('#trace-full').click();
  side.show('nets');$('#net-find').focus();canonical();
 }
});
compact.addEventListener('change',()=>{if(state&&!pending&&graphics)updateButtons()});
addEventListener('pagehide',e=>{if(!e.persisted){step++;controller?.abort();book?.close();graphics?.close()}});
addEventListener('popstate',()=>{if(records)read(query())});
try{
 records=await jsonFile('boards.json');
 library(records,k=>page(k,null,origin));
 await read(query());
}catch(e){fail(e.message,'frontend')}
