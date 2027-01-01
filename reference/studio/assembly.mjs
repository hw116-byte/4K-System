// Each pixel in a map identifies the first physical assembly surface at that
// point. Keep every interaction available via the selector even without a map.
import {readMask,pixelAt,fade,release} from './hit-map.mjs?v=5';
import {updateAddress} from './location.mjs?v=5.1';
const root=document.getElementById('assembly');
if(root?.classList.contains('assembly-feature'))prepare(root);

function prepare(area){
 const all=(q,node=area)=>[...node.querySelectorAll(q)];
 const $=q=>area.querySelector(q);
 const shots=all('[data-figure]'),switches=all('[data-picture]');
 const articles=all('[data-piece]'),summaries=all('[data-summary]');
 const select=$('.pick-select select'),text=$('.pick-select span'),hint=$('.assembly-hint span');
 const records=new Map(articles.map(a=>[a.dataset.piece,a]));
 const options=[...records.keys()];
 const first=shots[0].dataset.figure;
 let current=first,selected='',peek='',near=false,active=null,request=0,cached=null;
 const byName=key=>shots.find(el=>el.dataset.figure===key);
 const dots=shot=>all('[data-instance]',shot);
 const contains=(shot,id)=>dots(shot).some(el=>el.dataset.instance===id);
 const viewFor=id=>{
  if(!id)return first;
  // The power pair is easier to see in the exploded angle of the three-site unit.
  if((id==='frontend'||id==='site-ldo')&&byName('split'))return 'split';
  return shots.find(s=>contains(s,id))?.dataset.figure||first;
 };
 const label=id=>records.get(id)?.dataset.label||'';
 function writeURL(commit){
  const u=new URL(location.href);
  if(selected)u.searchParams.set('piece',selected);else u.searchParams.delete('piece');
  if(current!==viewFor(selected))u.searchParams.set('assembly',current);else u.searchParams.delete('assembly');
  u.hash='assembly';
  updateAddress(u,{commit});
 }
 function loadURL(){
  const q=new URLSearchParams(location.search);
  const id=records.has(q.get('piece'))?q.get('piece'):'';
  const photo=byName(q.get('assembly'));
  choose(id,photo&&(!id||contains(photo,id))?photo.dataset.figure:viewFor(id),false);
 }
 function choose(id,picture,remember=true,commit=false){
  if(id&&!records.has(id))return;
  const last=current;
  current=picture||(!id||contains(byName(current),id)?current:viewFor(id));
  const shot=byName(current);
  if(!shot)return;
  selected=id;peek='';
  area.dataset.page=current;
  area.dataset.active=id||'all';
  for(const tab of switches)tab.setAttribute('aria-pressed',String(tab.dataset.picture===current));
  for(const f of shots){
   f.hidden=f!==shot;
   for(const dot of dots(f)){
    dot.setAttribute('aria-pressed',String(dot.dataset.instance===id));
    dot.removeAttribute('data-peek');
   }
   f.classList.remove('has-hit');
  }
  for(const a of articles)a.hidden=a.dataset.piece!==selected;
  for(const a of summaries)a.hidden=!!selected||a.dataset.summary!==current;
  const copper=records.get(selected)?.querySelector('a[href*="/layers/"]');
  if(copper){
   const u=new URL(copper.href),target=new URL(location.href);
   target.search='';target.hash='assembly';target.searchParams.set('piece',id);
   if(current!==viewFor(id))target.searchParams.set('assembly',current);
   const base=new URL(document.body.dataset.base||'./',location.href);
   u.searchParams.set('from',target.href.slice(base.href.length));copper.href=u.href;
  }
  select.value=id;
  text.textContent=id?'Board '+(options.indexOf(id)+1)+' of '+options.length:'Choose a board';
  if(last!==current){
   if(cached)release(cached);
   cached=null;request++;
   active?.abort();active=null;
  }
  if(remember)writeURL(commit);
  mark();
  loadMap();
 }
 function mark(){
  const key=peek||selected;
  const shot=byName(current);
  for(const dot of dots(shot))dot.toggleAttribute('data-peek',!!peek&&dot.dataset.instance===peek);
  const heading=$('.assembly-hint');
  heading.classList.toggle('picked',!!peek);
  hint.textContent=peek&&peek!==selected?label(peek):selected?'':'Choose a board to see its connections.';
  if(cached&&cached.shot===shot)fade(cached,key);
 }
 async function loadMap(){
  if(!near||active||cached)return;
  const shot=byName(current),generation=++request;
  const ctrl=active=new AbortController();
  try{
   const result=await readMask(shot,ctrl.signal);
   if(ctrl.signal.aborted||generation!==request||shot!==byName(current))return;
   cached=result;shot.dataset.maskReady='1';mark();
  }catch{
   // Button positions come with the page and have no image or canvas dependency.
   if(!ctrl.signal.aborted&&generation===request)shot.dataset.maskReady='buttons';
  }finally{
   if(ctrl===active)active=null;
  }
 }
 function hit(e,plane){
  const key=e.target.closest('[data-instance]')?.dataset.instance;
  if(key)return key;
  if(!cached||!cached.shot.contains(plane))return '';
  return pixelAt(cached,e,plane);
 }
 function preview(key,shot){
  if(peek===key)return;
  peek=key;shot.classList.toggle('has-hit',!!key);mark();
 }
 for(const shot of shots){
  const plane=shot.querySelector('.instance-plane');
  plane.querySelector('.spots').hidden=false;
  plane.addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'&&!e.buttons)preview(hit(e,plane),shot);
  });
  plane.addEventListener('pointerleave',()=>preview('',shot));
  plane.addEventListener('focusin',e=>preview(e.target.closest('[data-instance]')?.dataset.instance||'',shot));
  plane.addEventListener('focusout',()=>preview('',shot));
  plane.addEventListener('click',e=>{
   const id=hit(e,plane);
   if(id||selected)choose(id===selected?'':id);
  });
 }
 select.addEventListener('change',()=>choose(select.value,viewFor(select.value),true,true));
 for(const b of switches)b.addEventListener('click',()=>choose('',b.dataset.picture));
 function step(n){
  const i=options.indexOf(selected);
  const to=i<0?(n>0?0:options.length-1):(i+options.length+n)%options.length;
  choose(options[to],viewFor(options[to]));
 }
 for(const b of all('[data-step]'))b.addEventListener('click',()=>step(Number(b.dataset.step)));
 area.addEventListener('keydown',e=>{
  if(e.target===select||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'&&selected){e.preventDefault();choose('');return}
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tab=e.target.closest('[data-picture]');
  if(!tab&&!e.target.closest('[data-instance],[data-step]'))return;
  e.preventDefault();
  if(tab){
   const end=switches.length;
   const i=e.key==='Home'?0:e.key==='End'?end-1:(switches.indexOf(tab)+(e.key==='ArrowLeft'?-1:1)+end)%end;
   switches[i].focus({preventScroll:true});switches[i].click();
  }else{
   const focus=!!e.target.closest('[data-instance]');
   if(e.key==='Home'||e.key==='End'){
    const id=e.key==='Home'?options[0]:options.at(-1);choose(id,viewFor(id));
   }else step(e.key==='ArrowLeft'?-1:1);
   if(focus)dots(byName(current)).find(dot=>dot.dataset.instance===selected)?.focus({preventScroll:true});
  }
 });
 $('.assembly-controls').hidden=false;
 if($('.assembly-tabs'))$('.assembly-tabs').hidden=false;
 hint.hidden=false;
 loadURL();
 window.addEventListener('popstate',loadURL);
 window.addEventListener('pagehide',()=>{request++;active?.abort();active=null});
 window.addEventListener('pageshow',e=>{if(e.persisted)loadMap()});
 if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>{
   near=entries.at(-1).isIntersecting;
   if(near)loadMap();
  },{rootMargin:'120px'});
  observer.observe(area);
 }else{near=true;loadMap()}
}
