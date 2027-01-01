// Coordinates in the manifest are native board nanometres measured from
// the carrier's front outline. Bank 64 bindings are present only on V6.
import {updateAddress} from '../studio/location.mjs?v=5';
const $=key=>document.getElementById('mc-'+key);
const manifest=new URL('./contacts.json',import.meta.url);
const to=(s,params={},anchor='')=>{
 const u=new URL('../'+s+'/',import.meta.url);
 for(const [k,v]of Object.entries(params))u.searchParams.set(k,String(v));
 u.hash=anchor;
 return u.href;
};
const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n};
const link=(title,href,label)=>{
 const a=el('a',title);a.href=href;
 if(label)a.setAttribute('aria-label',label);
 return a;
};
function normalize(t){return t.replace(/^\/+/,'')||'NC'}
function dimension(x){return String(x/1e6)}
function compact(t){return t.toUpperCase().trim().replace(/[ _/.-]+/g,'')}
function render({records,carriers,calibration:frame}){
 const line=$('landings'),rows=$('rows'),io=$('io'),query=$('query'),list=$('results'),photo=$('frame');
 const choices=[...document.querySelectorAll('button[data-mc]')];
 const connectors=choices.map(b=>b.dataset.mc);
 const steps=[...document.querySelectorAll('button[data-mc-step]')];
 const indices=new Map(records.map(r=>[r.id,r]));
 const all=Object.fromEntries(connectors.map(k=>[k,records.filter(r=>r.id.split('.')[0]===k)]));
 if(carriers.length!==4||indices.size!==260||Object.values(all).some((v,i)=>v.length!==[100,80,80][i]))throw Error('Carrier data is incomplete');
 const keyFor=r=>r.id.split('.')[0],number=r=>Number(r.id.split('.')[1]);
 let current=null,strip='',press=false,matches=[],cursor=0,timer=0;
 const init=indices.get('MC1.85');
 // On the strip, read all contacts from left to right. The horizontal MC3
 // connector retains its orientation. MC1 and MC2 turn clockwise by 90°.
 function populate(connector){
  if(strip===connector)return;
  strip=connector;
  const group=all[connector],across=connector==='MC3';
  const a=across?r=>r.x:r=>-r.y;
  const b=across?r=>r.y:r=>r.x;
  const x0=Math.min(...group.map(a)),y0=Math.min(...group.map(b));
  const ww=Math.max(...group.map(a))-x0,hh=Math.max(...group.map(b))-y0;
  const frame=el('div');frame.className='mc-drawing';
  const spacing=635000,lead=spacing*.5,margin=910000;
  const w=ww+2*lead,h=hh+2*margin;
  frame.style.cssText='--columns:'+(group.length/2)+';aspect-ratio:'+w+'/'+h;
  for(const contact of group){
   const odd=number(contact)%2===1,button=el('button'),label=el('span',String(number(contact)));
   const x=a(contact)-x0+lead,y=b(contact)-y0+margin,land=el('i');
   button.type='button';button.dataset.pin=contact.id;button.tabIndex=-1;button.className=odd?'mc-odd':'mc-even';
   button.setAttribute('aria-label',contact.id);
   button.style.left=(x-lead)/w*100+'%';button.style.width=spacing/w*100+'%';
   // Do not round the small placement differences in the original file.
   land.style.left=(lead-175000)/spacing*100+'%';land.style.width=350000/spacing*100+'%';
   land.style.top=(y-500000-(odd?0:h/2))*2/h*100+'%';land.style.height=2000000/h*100+'%';
   button.append(label,land);frame.append(button);
  }
  line.replaceChildren(frame);
  $('orientation').textContent=connector+(across?' · Front face':' · Rotated 90° clockwise');
  for(const button of choices)button.setAttribute('aria-pressed',String(button.dataset.mc===connector));
 }
 function range(){
  const frame=line.firstElementChild;
  if(!frame||!line.clientWidth)return;
  const columns=all[strip].length/2,pitch=frame.clientWidth/columns;
  const first=Math.max(0,Math.round(line.scrollLeft/pitch));
  const last=Math.min(columns,Math.round((line.scrollLeft+line.clientWidth)/pitch));
  $('range').textContent=(first*2+1)+'–'+(2*last);
  $('left').disabled=line.scrollLeft<1;
  $('right').disabled=line.scrollLeft+line.clientWidth>=line.scrollWidth-1;
 }
 line.addEventListener('scroll',range,{passive:true});
 for(const [i,side]of ['left','right'].entries()){
  $(side).addEventListener('click',()=>{
   const pitch=2*line.firstElementChild.clientWidth/all[strip].length;
   const amount=Math.max(1,Math.floor(line.clientWidth/pitch)-1);
   line.scrollLeft=pitch*(Math.round(line.scrollLeft/pitch)+(i?amount:-amount));
   range();
  });
 }
 function center(force=false){
  const active=line.querySelector('[aria-pressed=true]');
  if(!active||!line.clientWidth)return;
  const box=line.getBoundingClientRect(),a=active.getBoundingClientRect();
  if(force||a.left<box.left+2||a.right>box.right-2)line.scrollLeft+=a.left-box.left+.5*(a.width-box.width);
  range();
 }
 function mark(contact){
  const {x,y,ppm}=frame;
  const cx=x+ppm*contact.x/1e6,cy=y+ppm*contact.y/1e6;
  const dx=ppm*(strip==='MC3'?.35:1),dy=ppm*(strip==='MC3'?1:.35);
  const rect=$('overlay').querySelector('rect'),circle=$('overlay').querySelector('circle');
  for(const [k,v]of Object.entries({x:cx-dx/2,y:cy-dy/2,width:dx,height:dy}))rect.setAttribute(k,v);
  circle.setAttribute('cx',cx);circle.setAttribute('cy',cy);circle.setAttribute('r',31);
  $('xy').textContent='X '+dimension(contact.x)+' · Y '+dimension(contact.y)+' mm';
 }
 // Each row keeps the board's raw net name for URLs, even for hierarchy
 // paths. A blank net has no 3D copper destination.
 function compare(r){
  const ref=keyFor(r),pin=number(r),names=[];
  const from='reference/xem8305/?mc='+r.id+'#interfaces';
  rows.replaceChildren();
  carriers.forEach(({key,name,rev},i)=>{
   const tr=el('tr'),head=el('th'),net=el('td'),act=el('td'),signal=normalize(r.nets[i]);
   const full=name+' '+rev;
   head.scope='row';head.append(link(full,to(key,{find:r.id,detail:'pin'},'contacts'),full+' · '+r.id+' in contacts'));
   net.textContent=signal;
   if(signal==='NC')net.className='mc-nc';
   if(r.copper[i])act.append(link('3D',to('traces',{board:key,net:r.nets[i],at:'p'+r.pads[i],from}),full+' · '+r.id+' · Follow '+signal+' in 3D'));
   act.append(link('Pad',to('layers',{board:key,part:ref,pin,layer:'F.Cu',from}),full+' · '+r.id+' on the front copper'));
   tr.append(head,net,act);rows.append(tr);
   names.push(full+' · '+signal);
  });
  io.replaceChildren();
  io.classList.toggle('mc-bound',!!r.v6);
  if(r.v6){
   const {ball,io:direction,j,port,bank}=r.v6;
   const route=el('div'),summary=el('div'),first=el('span','V6 · Bank '+bank),dir=el('span',direction==='in'?'FPGA input':'FPGA output');
   summary.append(first,dir);
   const connector=link(j,to('direct-g',{find:j,detail:'pin'},'contacts'),'V6 · '+j+' in contacts');
   const nodes=[connector,el('span',r.id),el('strong',ball)];
   if(direction==='out')nodes.reverse();
   const arrow=()=>{const node=el('span','→');node.className='mc-arrow';node.setAttribute('aria-hidden','true');return node};
   route.append(nodes[0],arrow(),nodes[1],arrow(),nodes[2]);
   route.title=port;
   io.append(summary,route);
   if(/^D[1-8]$/.test(r.nets[0]))io.append(link('See '+r.nets[0]+' data',to('gchip',{line:r.nets[0]},'readout')));
   else io.append(el('code',port));
   names.push(ball+' · '+dir.textContent);
  }else{
   io.append(el('p','FPGA balls are available for 23 V6 signals. '));
   const show=el('button','See MC1.85');show.type='button';show.addEventListener('click',()=>{select(init,{focus:true,force:true})});
   io.firstChild.append(show);
  }
  $('summary').textContent=r.id+'. '+names.join('. ');
 }
 function address(contact){
  const u=new URL(location.href);u.searchParams.set('mc',contact.id);u.hash='interfaces';return u.href;
 }
 function select(contact,{write=true,focus=false,force=false}={}){
  if(!contact)return;
  const switched=strip!==keyFor(contact);
  current=contact;
  populate(keyFor(contact));
  const active=line.querySelector('[data-pin="'+contact.id+'"]');
  for(const node of line.querySelectorAll('button')){
   node.tabIndex=node===active?0:-1;node.setAttribute('aria-pressed',String(node===active));
  }
  if(focus)active.focus({preventScroll:true});
  center(switched||force);
  steps[0].disabled=number(contact)===1;steps[1].disabled=number(contact)===all[strip].length;
  $('contact').textContent=contact.id;
  $('url').hidden=true;$('share').querySelector('span').textContent='Copy link';
  mark(contact);compare(contact);
  if(write)updateAddress(address(contact));
 }
 choices.forEach(btn=>btn.addEventListener('click',()=>{
  if(strip!==btn.dataset.mc)select(all[btn.dataset.mc][0],{force:true});
  else center(true);
 }));
 line.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-pin]');
  if(btn)select(indices.get(btn.dataset.pin));
 });
 line.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const i=number(current),group=all[strip];
  const next={ArrowRight:i+2,ArrowLeft:i-2,ArrowUp:i%2?i:i-1,ArrowDown:i%2?i+1:i,Home:1,End:group.length}[e.key];
  if(next===undefined)return;
  e.preventDefault();select(group[next-1],{focus:true});
 });
 steps.forEach(btn=>btn.addEventListener('click',()=>select(all[strip][number(current)+Number(btn.dataset.mcStep)-1])));
 new ResizeObserver(()=>center(true)).observe(line);
 // Resolve clicks on the rendered contacts in the same coordinate frame.
 // On narrow screens adjacent contacts are only a few pixels apart. The
 // numbered strip gives an unambiguous way to refine the selection.
 function nearest(event){
  const rect=photo.getBoundingClientRect();
  const x=(event.clientX-rect.left)/rect.width*frame.width;
  const y=(event.clientY-rect.top)/rect.height*frame.height;
  let best=null,distance=3.35*frame.ppm;
  for(const r of records){
   const d=Math.hypot(x-frame.x-frame.ppm*r.x/1e6,y-frame.y-frame.ppm*r.y/1e6);
   if(d<distance){distance=d;best=r}
  }
  return best;
 }
 photo.addEventListener('pointermove',ev=>{
  const hit=nearest(ev);photo.classList.toggle('mc-hover',!!hit);
  if(hit)photo.title='Locate '+hit.id;else photo.removeAttribute('title');
 });
 photo.addEventListener('click',e=>select(nearest(e),{force:true}));
 function close(){
  list.hidden=true;query.setAttribute('aria-expanded','false');
  query.removeAttribute('aria-activedescendant');
 }
 function show(index){
  if(!matches.length)return;
  cursor=(index+matches.length)%matches.length;
  for(const node of list.children)node.setAttribute('aria-selected',String(node===list.children[cursor]));
  const active=list.children[cursor];
  query.setAttribute('aria-activedescendant',active.id);
  const a=active.offsetTop,b=a+active.offsetHeight;
  if(a<list.scrollTop)list.scrollTop=a;
  else if(b>list.scrollTop+list.clientHeight)list.scrollTop=b-list.clientHeight;
 }
 function search(){
  const raw=query.value.trim().toUpperCase(),key=compact(raw);
  if(!raw){matches=[];close();$('count').textContent='';return}
  const scores=[];
  for(const r of records){
   const netNames=r.nets.map(normalize);
   const values=[r.id,...(r.v6?[r.v6.ball,r.v6.port,r.v6.j]:[]),...netNames];
   const normalized=values.map(compact);
   const specific=/^\d+$/.test(raw)&&(strip+'.'+Number(raw)===r.id);
   const score=specific||normalized[0]===key?0:normalized.includes(key)?1:normalized.some(v=>v.startsWith(key))?2:normalized.some(v=>v.includes(key))?3:4;
   if(score<4&&key)scores.push({r,score});
  }
  scores.sort((a,b)=>a.score-b.score);
  matches=scores.map(m=>m.r);
  list.replaceChildren();
  for(const [i,r]of matches.entries()){
   const item=el('li'),t=el('strong',r.id),s=el('span');
   item.id='mc-hit-'+i;item.setAttribute('role','option');item.dataset.index=i;
   const names=[...new Set(r.nets.map(normalize))];
   if(r.v6)names.unshift(r.v6.ball);
   s.textContent=names.join(' · ');item.append(t,s);list.append(item);
  }
  const report=matches.length?matches.length+' matching contact'+(matches.length===1?'':'s'):'No matches. Try MC1.85, D1 or AF22.';
  $('count').textContent=report;
  query.removeAttribute('aria-activedescendant');
  if(!matches.length){
   const none=el('li',report);none.setAttribute('role','option');none.setAttribute('aria-disabled','true');list.append(none);
  }
  query.setAttribute('aria-expanded','true');list.hidden=false;list.scrollTop=0;show(0);
 }
 function accept(i){
  const r=matches[i];
  if(!r)return;
  select(r,{force:true});query.value='';$('count').textContent='';close();
  query.blur();
 }
 query.addEventListener('input',search);query.addEventListener('focus',search);
 query.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();query.value='';close();return}
  if(e.key==='Enter'&&!list.hidden){e.preventDefault();accept(cursor);return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   if(list.hidden)search();
   else show(cursor+(e.key==='ArrowDown'?1:-1));
  }
 });
 query.addEventListener('blur',()=>{if(!press)close()});
 list.addEventListener('pointerdown',()=>{press=true});
 function release(){
  if(press)setTimeout(()=>{press=false;if(document.activeElement!==query)close()},120);
 }
 document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release);
 document.addEventListener('pointerdown',e=>{if(!list.contains(e.target)&&e.target!==query){press=false;close()}});
 list.addEventListener('mousedown',e=>e.preventDefault());
 list.addEventListener('click',e=>{
  const option=e.target.closest('[data-index]');
  if(option)accept(Number(option.dataset.index));
 });
 $('share').addEventListener('click',async()=>{
  clearTimeout(timer);
  const href=address(current),selection=current;
  try{
   await navigator.clipboard.writeText(href);
   if(current!==selection)return;
   $('share').querySelector('span').textContent='Copied';
   timer=setTimeout(()=>{$('share').querySelector('span').textContent='Copy link'},1800);
  }catch{
   if(current!==selection)return;
   $('url').hidden=false;$('url').value=href;$('url').select();
  }
 });
 function restore(){
  const p=new URL(location.href).searchParams.get('mc')?.toUpperCase()||'';
  select(indices.get(p)||init,{write:false,force:true});
 }
 window.addEventListener('popstate',restore);
 $('wait').hidden=true;$('view').hidden=false;restore();
 // Native anchor scrolling can run before the responsive hero and header
 // have their final sizes. Respect intervening user input.
 if(location.hash==='#interfaces'){
  let moved=false;
  const signal=new AbortController();
  for(const event of ['pointerdown','keydown','wheel','touchstart'])window.addEventListener(event,()=>{moved=true},{once:true,passive:true,signal:signal.signal});
  const align=()=>{
   if(moved||location.hash!=='#interfaces')return;
   const region=document.getElementById('interfaces'),nav=document.querySelector('.sheetbar');
   const y=region.getBoundingClientRect().top+scrollY-(nav?.offsetHeight||0)-3;
   window.scrollTo({top:y,behavior:'instant'});
  };
  const ready=document.readyState==='complete'?Promise.resolve():new Promise(done=>window.addEventListener('load',done,{once:true}));
  Promise.all([document.fonts.ready,ready]).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{align();signal.abort()})));
 }

}
async function start(){
 try{
  const response=await fetch(manifest);
  if(!response.ok)throw Error('Contact table unavailable');
  render(await response.json());
 }catch(error){
  $('view').hidden=true;$('wait').hidden=false;
  $('wait').textContent='Couldn’t open the interactive map. Download the contact table above or ';
  const retry=el('button','try again');retry.type='button';retry.onclick=()=>{$('wait').textContent='Opening the carrier contacts…';start()};
  $('wait').append(retry);console.warn('Carrier map:',error.message);
 }
}
start();
