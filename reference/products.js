'use strict';
(()=>{
 // WebKit can cancel the document before inserting a body on legacy deep links.
 if(!document.body)return;
 const one=(q,p=document)=>p.querySelector(q),all=(q,p=document)=>Array.from(p.querySelectorAll(q));
 const base=new URL(document.body.dataset.base||'./',location.href),params=new URLSearchParams(location.search);
 const update=(key,value)=>{const u=new URL(location.href);if(value)u.searchParams.set(key,value);else u.searchParams.delete(key);history.replaceState(null,'',u)};
 const which=one('.which');
 if(which){
  document.addEventListener('click',e=>{if(which.open&&!which.contains(e.target))which.open=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&which.open){which.open=false;one('summary',which).focus()}})
 }
 for(const exhibit of all('[data-exhibit]')){
  const buttons=all('[data-shotkey]',exhibit),holder=one('.orbitarea',exhibit);
  let loaded=null;
  async function show(b,change=true){
   const key=b.dataset.shotkey;
   for(const x of buttons)x.setAttribute('aria-pressed',x===b);
   for(const el of all('[data-still]',exhibit))el.hidden=el.dataset.still!==key;
   if(change)update('angle',b===buttons[0]?'':key);
   if(key==='orbit'){
    try{
     if(!loaded)loaded=import(new URL('reference/assembly.mjs?v=27',base)).then(m=>m.attach(holder,JSON.parse(one('[data-orbit]',exhibit).textContent),base));
     (await loaded).resize()
    }catch(e){one('.model-text',holder).textContent='The 3D model is unavailable here. Use the still views or open an individual board below.';loaded=null;console.warn(e)}
   }
  }
  buttons.forEach((b,n)=>{
   b.onclick=()=>show(b);
   b.onkeydown=e=>{
    const step={ArrowLeft:-1,ArrowRight:1,Home:-n,End:buttons.length-n-1}[e.key];if(step===undefined)return;e.preventDefault();
    const chosen=buttons[(n+step+buttons.length)%buttons.length];chosen.focus();show(chosen)
   }
  });
  const preset=buttons.find(b=>b.dataset.shotkey===params.get('angle'));if(preset)show(preset,false)
 }
 const duo=all('.duel select');
 duo.forEach((select,index)=>{
  const key=['left','right'][index];
  const open=(save=true)=>{
   for(const card of all('[data-versus]',select.parentNode.parentNode))card.hidden=select.value!==card.dataset.versus;
   if(save)update(key,select.value)
  };
  if([...select.options].some(o=>o.value===params.get(key)))select.value=params.get(key);
  select.onchange=()=>open();open(false)
 });
})();

(()=>{
 const el=id=>document.getElementById(id),pair=el('contact-map');
 if(!pair)return;
 const sets=JSON.parse(el('mate-data').textContent),select=el('pair-name'),field=el('pair-find'),rows=el('pair-rows'),query=new URLSearchParams(location.search),base=new URL(document.body.dataset.base,location.href);
 select.value=sets[query.get('interface')]?.lines?query.get('interface'):pair.dataset.pair;
 field.value=query.get('signal')||'';
 function terminal(k,pin,net,matchTerms){
  const a=document.createElement('a'),name=document.createElement('b'),value=document.createElement('span');
  name.textContent=pin;value.textContent=net||'—';a.href=new URL('reference/'+k+'/?find='+encodeURIComponent(pin)+'&list=pins#contacts',base);
  if(matchTerms.includes(pin.toLowerCase()))a.classList.add('exact-pin');
  a.setAttribute('title','Locate '+pin+' on the board');a.append(name,value);return a
 }
 function draw(save=true){
  const data=sets[select.value],q=field.value.toLowerCase().trim(),match=q.split(/\s+/);
  const pin=/^j\d+\.\d+$/i;
  const results=data.lines.filter(entry=>match.every(t=>pin.test(t)?[entry[0],entry[2]].some(c=>c.toLowerCase()===t):entry.join(' ').toLowerCase().includes(t)));
  const score=entry=>entry[0].toLowerCase()===q?2:entry.some(c=>c.toLowerCase()===q)?1:0;
  results.sort((a,b)=>score(b)-score(a));
  el('pair-left').textContent=data.one;el('pair-right').textContent=data.two;
  el('matchnote').textContent=data.note;
  rows.replaceChildren();rows.scrollTop=0;
  for(const [a,x,b,y]of results){
   const row=document.createElement('div');row.setAttribute('role','listitem');
   row.append(terminal(data.left,a,x,match),terminal(data.right,b,y,match));
   rows.append(row)
  }
  if(!results.length){const p=document.createElement('p');p.textContent='No matching pairs on this interface.';rows.append(p)}
  el('count-pair').textContent=results.length+' of '+data.lines.length+' pairs · Select a contact to locate it on the board.';
  if(save){
   const u=new URL(location.href);
   u.searchParams.set('interface',select.value);
   if(q)u.searchParams.set('signal',field.value);else u.searchParams.delete('signal');
   if(u.hash)u.hash='contact-map';
   history.replaceState(null,'',u)
  }
 }
 field.oninput=()=>draw();select.onchange=()=>{field.value='';draw()};
 el('pair-reset').onclick=()=>{field.value='';draw();field.focus()};
 for(const a of document.querySelectorAll('[data-pinlink]'))a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();select.value=a.dataset.pinlink;field.value='';history.replaceState(null,'',a.href);draw(false);
  pair.scrollIntoView({block:'start'});select.focus({preventScroll:true})
 });
 draw(false)
})();

(()=>{
 const one=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
 const component=one('[data-partrooms]'),hub=one('#by-system'),links=all('[data-kind]');
 if(!links.length)return;
 const params=new URLSearchParams(location.search);
 const surface=key=>component?one('[data-room="'+key+'"]'):document.getElementById(key);
 function choose(initial=false){
  const target=location.hash.slice(1);
  let tab=target;
  if(component)tab=({contacts:'connections',related:'overview',files:'files'})[target]||target;
  const keys=links.map(b=>b.dataset.kind);
  if(!keys.includes(tab))tab=component?'overview':params.has('stack')||params.has('kind')||params.has('q')?'assign':params.has('port')?'cable':'by-system';
  for(const b of links){
   const current=b.dataset.kind===tab;
   const shown=surface(b.dataset.kind);
   if(shown)shown.hidden=!current;
   b.classList.toggle('current',current);
   if(current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
  }
  if(!component&&!hub)return;
  if(component){
   const active=surface(tab);
   if(active.querySelector('#stage'))requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
  }
  if(!target&&!initial)return;
  if(!initial||target){
   const el=document.getElementById(target);
   if(!el)return;
   requestAnimationFrame(()=>{
    const sticky=component?one('.sheetbar').clientHeight:one('.top').clientHeight;
    const y=(hub?one('.kinds'):el).getBoundingClientRect().top+scrollY-sticky-(component?3:8);
    window.scrollTo({top:Math.max(0,y),behavior:'instant'})
   })
  }
 }
 choose(true);
 window.addEventListener('hashchange',()=>choose(false));
 if(hub){
  const stack=one('#stack');
  const update=()=>all('[data-mate]').forEach(el=>{el.hidden=!el.dataset.mate.split(' ').includes(stack.value)});
  window.addEventListener('DOMContentLoaded',update);stack.addEventListener('input',update)
 }
})();
(()=>{
 const el=id=>document.getElementById(id),pane=el('signal-route');
 if(!pane)return;
 const {routes,boards}=JSON.parse(el('path-database').textContent);
 const base=new URL(document.body.dataset.base,location.href);
 const device=el('path-device'),line=el('path-line'),stops=el('path-stops'),copy=el('path-copy'),fallback=el('path-fallback');
 const link=document.querySelector('a[href="#signal-route"]');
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
  const chosen=routes[Number(device?.value||'1')-1][line.value];
  const list=document.createDocumentFragment();
  for(const [id,net,contacts]of chosen){
   const info=boards[id],step=create('li'),pcb=create('a'),photo=create('img'),who=create('div'),signal=create('code',net),pins=create('div');
   pcb.href=new URL('reference/'+id+'/',base).href;
   photo.alt='';photo.src=new URL(info.img,base).href;
   who.append(create('strong',info.name),create('small',info.revision));
   pcb.append(photo,who);
   for(const pin of contacts){
    const a=create('a',pin),u=new URL(pcb.href);
    u.searchParams.set('find',pin);u.searchParams.set('list','pins');u.hash='contacts';
    a.href=u.href;a.setAttribute('aria-label','Locate '+pin+' on '+info.name);
    if(pins.childElementCount)pins.append(create('i'));
    pins.append(a)
   }
   step.append(pcb,signal,pins);list.append(step)
  }
  stops.replaceChildren(list);
  if(save)history.replaceState(null,'',routeUrl())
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
  e.preventDefault();if(location.hash!=='#signal-route')history.pushState(null,'',link.href);open(true)
 });
 const hide=()=>{pane.hidden=true;link.setAttribute('aria-expanded','false')};
 el('path-close').onclick=()=>{
  const u=new URL(location.href);u.hash='';u.searchParams.delete('chip');u.searchParams.delete('line');
  history.replaceState(null,'',u);hide();link.focus({preventScroll:true});link.scrollIntoView({block:'center'})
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
 window.addEventListener('hashchange',()=>{if(location.hash==='#signal-route')open();else hide()});
 if(location.hash==='#signal-route')open()
})();
