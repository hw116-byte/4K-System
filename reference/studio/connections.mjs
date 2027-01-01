// One selected row drives both physical board views and the two exact
// return links. A reference alone cannot distinguish a repeated PCB.
import {bindContact} from './contacts.mjs?v=5.5';
import {pairedViews} from './joint-view.mjs?v=5.5';
import {updateAddress} from './location.mjs?v=5';
const el=id=>document.getElementById(id),pair=el('contact-map'),pane=el('signal-route');
const tables=JSON.parse(el('mate-data').textContent),cad=JSON.parse(el('joint-data').textContent);
const base=new URL(document.body.dataset.base,location.href);
const project=p=>new URL(p,base);
const assignments=JSON.parse(el('path-database').textContent);
const position=key=>assignments.locations?.[key]||'';
const where=(name,key)=>position(key)?name+' · '+position(key):name;
const select=el('pair-name'),field=el('pair-find'),rows=el('pair-rows'),holder=el('joint-holder');
const panels=Array.from(el('joint-boards').children),copyPair=el('joint-copy'),fallback=el('joint-fallback');
const onward=el('joint-path'),back=el('joint-back'),next=el('joint-next');
const titleByNumber=Array.from(el('path-device')?.options||[],o=>o.textContent);
const byContact=new Map();
for(const [device,assignments] of cad.paths.entries()){
 for(const [line,items]of Object.entries(assignments)){
  for(const [group,index]of items){
   const id=group+'/'+index;
   if(!byContact.has(id))byContact.set(id,[]);
   byContact.get(id).push({chip:device+1,line,name:(titleByNumber[device]||'PCB 512')+' '+line});
  }
 }
}
const tag=(name,text)=>{
 const e=document.createElement(name);
 if(text!==undefined)e.textContent=text;
 return e;
};
const match=(event)=>!event.altKey&&!event.shiftKey&&!event.ctrlKey&&!event.metaKey&&event.button===0;
const currentTable=()=>tables[select.value];
let options=[],cursor=-1,timer;
const cover=pairedViews(holder,()=>{
 if(!options[cursor])return;
 const destination=origin(),from=destination.pathname.slice(base.pathname.length)+destination.search+destination.hash;
 for(const link of holder.querySelectorAll('.joint-pad,.joint-trace')){
  if(!link.hasAttribute('href'))continue;
  const url=new URL(link.href);url.searchParams.set('from',from);
  if(link.classList.contains('joint-pad'))cover.layer(url.searchParams);
  link.href=url.href;
 }
 fallback.hidden=true;copyPair.querySelector('span').textContent='Copy pair';
 updateAddress(destination);
});
function matchURL(n,contact,search=''){
 const u=new URL(location.href);
 u.search='';u.hash=pair.id;
 u.searchParams.set('interface',n);
 if(search.trim())u.searchParams.set('signal',search);
 if(contact)u.searchParams.set('contact',contact);
 return u;
}
function origin(){
 const contact=options[cursor]?.line[0];
 const url=matchURL(select.value,contact,field.value);
 cover.layer(url.searchParams);
 return url;
}
function boardView(element,id,name,caption,reference,net,instance){
 const [part,pin]=reference.split('.');
 const meta=cad.board[id],[saved,index,flip]=meta.pins[reference];
 const hero=element.querySelector('.target-view');
 const u=new URL('../3d/',location.href);
 u.search=new URLSearchParams({board:instance,part,pin});
 hero.href=u.href;
 bindContact(hero,{id,ref:reference,net:saved,revision:meta.sha,label:'Open '+reference+' on '+where(name,instance)+' in 3D'});
 element.dataset.instance=instance; element.dataset.pad=index;
 element.querySelector('header strong').textContent=name;
 const place=position(instance);
 const version=place?meta.rev.match(/^V\d+/)?.[0]:meta.rev;
 element.querySelector('header span').textContent=[version,place].filter(Boolean).join(' · ');
 const record=element.querySelector('code');
 record.textContent=net==='NC'?'Unassigned':saved||net;
 record.title=caption+' · '+reference+' · '+(saved||'No assigned net');
 const nav=element.querySelector('nav'),trace=nav.querySelector('.joint-trace');
 nav.setAttribute('aria-label',where(name,instance)+' '+reference);
 nav.querySelector('.joint-unit').href=u.href;
 const caller=origin();
 const from=caller.pathname.slice(base.pathname.length)+caller.search+caller.hash;
 const page=project('reference/layers/');
 page.search=new URLSearchParams({board:id,view:'flat',part,pin,layer:flip?'B.Cu':'F.Cu',from});
 cover.layer(page.searchParams);
 if(flip)page.searchParams.set('flip','1');
 nav.querySelector('.joint-pad').href=page.href;
 trace.hidden=!saved||net==='NC';
 if(trace.hidden)trace.removeAttribute('href');
 else{
  page.search=new URLSearchParams({board:id,view:'flat',net:saved,layer:flip?'B.Cu':'F.Cu',from});
  if(flip)page.searchParams.set('flip','1');
  trace.href=page.href;
 }
}
function turn(i,{save=true,focus=false,scroll=true}={}){
 if(i<0||i>=options.length)return;
 const row=currentTable(),record=options[i];
 if(cursor>=0)options[cursor].pick.setAttribute('aria-pressed','false');
 cursor=i;record.pick.setAttribute('aria-pressed','true');
 const target=record.pick.parentElement;
 if(scroll){
  const a=target.getBoundingClientRect(),b=rows.getBoundingClientRect();
  if(a.y<b.y||a.bottom>b.bottom)rows.scrollTop+=a.y-b.y-(b.height-a.height)/2;
 }
 if(focus)record.pick.focus({preventScroll:true});
 back.disabled=i===0;next.disabled=i===options.length-1;
 const [a,x,b,y]=record.line;
 el('joint-count').textContent=(i+1)+' of '+options.length;
 el('joint-count').setAttribute('aria-label','Pair '+(i+1)+' of '+options.length+', '+a+' to '+b);
 const instances=cad.edges[select.value];
 const matches=byContact.get(select.value+'/'+record.index);
 onward.hidden=matches?.length!==1;
 if(onward.hidden)onward.removeAttribute('href');
 else{
  const {chip,line,name}=matches[0];
  const route=new URL(location.href);
  route.search=new URLSearchParams({chip,line});
  route.hash=pane.id;onward.href=route.href;onward.textContent='Trace '+name;
 }
 holder.dataset.selected=a;holder.dataset.index=record.index;
 holder.hidden=false;
 boardView(panels[0],row.left,row.one,row.name,a,x,instances[0]);
 boardView(panels[1],row.right,row.two,row.name,b,y,instances[1]);
 cover.sync();
 clearTimeout(timer);fallback.hidden=true;copyPair.querySelector('span').textContent='Copy pair';
 if(save)updateAddress(origin());
}
function terminal(k,pin,net,terms){
 const a=tag('a'),key=tag('b',pin),value=tag('span',net||'—'),url=project('reference/'+k+'/');
 if(terms.includes(pin.toLowerCase()))a.classList.add('exact-pin');
 url.search=new URLSearchParams({find:pin,list:'pins'});url.hash='contacts';
 a.href=url.href;a.title='Locate '+pin+' on the board';a.append(key,value);return a;
}
function draw({save=true,selected=''}={}){
 const data=currentTable(),q=field.value.toLowerCase().trim(),terms=q.split(/\s+/);
 const exact=/^[a-z]+\d+\.\d+$/i;
 const list=document.createDocumentFragment();
 el('pair-left').textContent=data.one;el('pair-right').textContent=data.two;
 el('matchnote').textContent=data.note;
 const score=e=>e.line[0].toLowerCase()===q?2:e.line.some(t=>t.toLowerCase()===q)?1:0;
 options=data.lines.map((line,index)=>({line,index})).filter(({line})=>terms.every(t=>exact.test(t)?
  [line[0],line[2]].some(c=>c.toLowerCase()===t):line.join(' ').toLowerCase().includes(t)));
 options.sort((a,b)=>score(b)-score(a));cursor=-1;
 for(const [i,item]of options.entries()){
  const [a,x,b,y]=item.line;
  const row=tag('div'),pick=tag('button');
  pick.type='button';pick.setAttribute('aria-pressed','false');pick.className='joint-pick';
  pick.setAttribute('aria-label','Inspect both pads for '+a+' and '+b);
  pick.title='Show '+a+' and '+b;pick.dataset.result=i;
  pick.onclick=()=>turn(i);
  item.pick=pick;
  row.setAttribute('role','listitem');row.dataset.row=item.index;
  row.append(terminal(data.left,a,x,terms),pick,terminal(data.right,b,y,terms));list.append(row);
 }
 if(!options.length)list.append(tag('p','No matching pairs on this interface. Try a pin number or a net name.'));
 rows.replaceChildren(list);rows.scrollTop=0;
 el('count-pair').textContent=options.length+' of '+data.lines.length+' pairs · Select a pin for its board table.';
 if(options.length){
  const which=options.findIndex(item=>item.line[0]===selected);
  turn(Math.max(0,which),{save});
 }else{
  holder.hidden=true;delete holder.dataset.index;delete holder.dataset.selected;
  if(save)updateAddress(origin());
 }
}
function read(where=location.href){
 const q=new URL(where).searchParams,n=q.get('interface');
 select.value=n!==null&&/^\d+$/.test(n)&&tables[+n]?String(+n):pair.dataset.pair;
 field.value=q.get('signal')||'';
 cover.read(q);
 draw({save:false,selected:q.get('contact')});
}
function jump(url,focus=select){
 const u=new URL(url);
 if(location.href!==u.href)history.pushState({pairPage:location.pathname},'',u.href);
 read(u);
 pair.scrollIntoView({block:'start',behavior:'instant'});focus.focus({preventScroll:true});
}
back.onclick=()=>turn(cursor-1);next.onclick=()=>turn(cursor+1);
field.oninput=()=>draw();
select.onchange=()=>{field.value='';draw()};
el('pair-reset').onclick=()=>{field.value='';draw();field.focus({preventScroll:true})};
rows.addEventListener('keydown',event=>{
 const active=event.target.closest('button[data-result]');
 if(!active||event.altKey||event.ctrlKey||event.metaKey)return;
 const pos=+active.dataset.result;
 const target=({ArrowUp:pos-1,ArrowDown:pos+1,Home:0,End:options.length-1})[event.key];
 if(target===undefined)return;
 event.preventDefault();turn(target,{focus:true});
});
copyPair.onclick=async()=>{
 const text=origin().href;
 try{
  await navigator.clipboard.writeText(text);
  if(text!==origin().href)return;
  copyPair.querySelector('span').textContent='Copied';clearTimeout(timer);
  timer=setTimeout(()=>{copyPair.querySelector('span').textContent='Copy pair'},1800);
 }catch{
  if(text!==origin().href)return;
  fallback.hidden=false;const input=fallback.querySelector('input');
  input.value=text;input.focus();input.select();
 }
};
for(const a of document.querySelectorAll('[data-pinlink],[data-branch]')){
 a.addEventListener('click',e=>{
  if(!match(e))return;
  e.preventDefault();jump(a.href);
 });
}
window.addEventListener('popstate',()=>{
 if(location.hash==='#contact-map'){
  read();
  requestAnimationFrame(()=>pair.scrollIntoView({block:'start',behavior:'instant'}));
 }
});
read();
if(location.hash==='#contact-map')requestAnimationFrame(()=>pair.scrollIntoView({block:'start',behavior:'instant'}));
// Reverse tabbing out of the contact table can land on a fully visible
// document link hidden behind the fixed product navigation.
document.addEventListener('focusin',event=>{
 const link=event.target.closest?.('.wire-list a');
 if(!link||!link.matches(':focus-visible'))return;
 requestAnimationFrame(()=>{
  if(document.activeElement!==link)return;
  const rim=document.querySelector('.productbar')?.getBoundingClientRect().bottom||0;
  const top=link.getBoundingClientRect().top;
  if(top<rim+8)window.scrollBy({top:top-rim-16,behavior:'instant'});
 });
});

// Follow an assignment across the connectors in this assembly.
(()=>{
 const el=id=>document.getElementById(id),pane=el('signal-route');
 if(!pane)return;
 const {routes,boards,instances}=assignments;
 const base=new URL(document.body.dataset.base,location.href);
 const device=el('path-device'),line=el('path-line'),stops=el('path-stops'),copy=el('path-copy'),fallback=el('path-fallback');
 const link=document.querySelector('a[href="#signal-route"]');
 const variants=[...document.querySelectorAll('.picker [data-variant]')];
 const comparable=['a','b','direct4k'];
 const current=document.querySelector('[data-product]')?.dataset.product;
 const keepSelection=show=>{
  if(!comparable.includes(current))return;
  for(const a of variants){
   if(!comparable.includes(a.dataset.variant))continue;
   const url=new URL(a.href);
   url.search=show?routeUrl().search:'';
   url.hash=show?pane.id:'';
   a.href=url.href;
  }
 };
 link.setAttribute('aria-controls',pane.id);link.setAttribute('aria-expanded','false');
 const create=(tag,text)=>{const out=document.createElement(tag);if(text)out.textContent=text;return out};
 const assign=(field,val)=>{if(field&&Array.from(field.options).some(o=>o.value===val))field.value=val};
 const routeUrl=()=>{
  const u=new URL(location.href);
  u.search='';u.hash=pane.id;
  if(device)u.searchParams.set('chip',device.value);
  u.searchParams.set('line',line.value);
  return u
 };
 let timer;
 function render(save=true){
  clearTimeout(timer);copy.textContent='Copy link';fallback.hidden=true;
  const index=Number(device?.value||'1')-1,chosen=routes[index][line.value];
  const target=new URL('../3d/',location.href);
  target.searchParams.set('chip',index+1);
  target.searchParams.set('line',line.value);
  if(el('path-view'))el('path-view').href=target.href;
  if(el('path-map'))el('path-map').href=new URL('reference/pins/?design='+current+'&chip='+(index+1)+'&line='+line.value+'#signal-map',base).href;
  keepSelection(true);
  const list=document.createDocumentFragment();
  for(const [n,[id,net,contacts]]of chosen.entries()){
   const info=boards[id],step=create('li'),pcb=create('a'),photo=create('img'),who=create('div'),signal=create('code',net),pins=create('div');
   pcb.href=new URL('reference/'+id+'/',base).href;
   photo.alt='';photo.src=new URL(info.img,base).href;
   const key=instances[index][n],place=position(key);
   who.append(create('strong',info.name),create('small',place||info.revision));
   if(place)pcb.title=info.revision+' · '+place;
   pcb.append(photo,who);
   for(const pin of contacts){
    const a=create('a',pin),u=new URL(pcb.href);
    u.searchParams.set('find',pin);u.searchParams.set('list','pins');u.hash='contacts';
    a.href=u.href;a.setAttribute('aria-label','Locate '+pin+' on '+where(info.name,key));
    if(pins.childElementCount)pins.append(create('i'));
    pins.append(a)
   }
   if(instances){
    const layout=create('a'),u=new URL(target);
    u.searchParams.set('board',instances[index][n]);u.searchParams.set('face','pcb');
    layout.href=u.href;layout.className='path-net';
    layout.setAttribute('aria-label','Show '+net+' in the '+where(info.name,key)+' layout');
    layout.append(signal);
    step.append(pcb,layout,pins);
   }else step.append(pcb,signal,pins);
   const mate=cad.paths[index][line.value][n];
   if(mate){
    const [which,row]=mate,record=tables[which].lines[row];
    const paired=create('a','Match pads');
    paired.className='path-match';
    paired.href=matchURL(which,record[0]);
    paired.setAttribute('aria-label','Match '+record[0]+' and '+record[2]+' on '+where(tables[which].name,instances[index][n+1]));
    paired.addEventListener('click',event=>{
     if(!match(event))return;
     event.preventDefault();jump(paired.href);
    });
    step.append(paired);
   }
   list.append(step)
  }
  stops.replaceChildren(list);
  if(save)updateAddress(routeUrl())
 }
 function open(focus=false){
  const q=new URLSearchParams(location.search);
  assign(device,pane.dataset.first);assign(device,q.get('chip'));assign(line,'D1');assign(line,q.get('line'));
  pane.hidden=false;link.setAttribute('aria-expanded','true');render(false);
  if(focus)pane.focus({preventScroll:true});
  pane.scrollIntoView({block:'start'})
 }
 link.addEventListener('click',e=>{
  if(e.button!==0||e.metaKey||e.altKey||e.shiftKey||e.ctrlKey)return;
  e.preventDefault();if(location.hash!=='#signal-route')history.pushState({signalPage:location.pathname},'',link.href);open(true)
 });
 onward.addEventListener('click',event=>{
  if(!match(event))return;
  event.preventDefault();
  history.pushState({signalPage:location.pathname},'',onward.href);
  open(true);
 });
 const hide=()=>{pane.hidden=true;link.setAttribute('aria-expanded','false');keepSelection(false)};
 el('path-close').onclick=()=>{
  const u=new URL(location.href);u.hash='';u.searchParams.delete('chip');u.searchParams.delete('line');
  if(history.state?.signalPage===location.pathname)history.back();
  else history.replaceState(null,'',u);
  hide();link.focus({preventScroll:true});link.scrollIntoView({block:'center'})
 };
 device?.addEventListener('change',()=>render());line.addEventListener('change',()=>render());
 copy.onclick=async()=>{
  const value=routeUrl().href;
  try{
   await navigator.clipboard.writeText(value);
   copy.textContent='Copied';clearTimeout(timer);timer=setTimeout(()=>{copy.textContent='Copy link'},1800);
  }catch{
   const field=fallback.querySelector('input');fallback.hidden=false;field.value=value;field.select()
  }
 };
 const restore=()=>{
  if(location.hash==='#signal-route')open();
  else hide();
 };
 window.addEventListener('popstate',restore);
 window.addEventListener('hashchange',restore);
 if(location.hash==='#signal-route')open()
})();
