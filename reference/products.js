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
 const one=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
 const component=one('[data-partrooms]'),hub=one('#by-system'),links=all('[data-kind]');
 if(!links.length)return;
 const params=new URLSearchParams(location.search);
 const surface=key=>component?one('[data-room="'+key+'"]'):document.getElementById(key);
 if(hub){
  const tabs=one('.kinds'),top=one('.top');
  // Native fragment jumps run before or after the enhanced tabs depending on
  // browser timing. Keep the complete (sometimes wrapped) tab strip in view.
  const offset=()=>{
   const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
   const strip=tabs.getBoundingClientRect().height+(parseFloat(getComputedStyle(tabs).marginBottom)||0);
   const extra=Math.max(0,Math.ceil(strip+top.getBoundingClientRect().height+8-padding));
   for(const b of links)surface(b.dataset.kind).style.scrollMarginTop=extra+'px';
  };
  offset();new ResizeObserver(offset).observe(tabs);
 }
 function choose(initial=false){
  const target=location.hash.slice(1);
  let tab=target;
  if(component)tab=({contacts:'connections',related:'overview',files:'files','cad-tables':'files'})[target]||target;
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
    const gap=target==='inside'?0:target==='cad-tables'?20:component?3:8;
    const y=(hub?one('.kinds'):el).getBoundingClientRect().top+scrollY-sticky-gap;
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
