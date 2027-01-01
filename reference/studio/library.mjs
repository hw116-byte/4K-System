import {boardRows,cardFields,matches,order,links,normalize,tokenize} from './library-search.mjs?v=5';
import {updateAddress} from './location.mjs?v=5';

const id=k=>document.getElementById(k),all=s=>Array.from(document.querySelectorAll(s));
const base=new URL(document.body.dataset.base,location.href);
const lib=id('library-v5'),search=id('filter'),system=id('system'),group=id('role'),empty=id('lib-empty');
const tools=id('catalog'),jump=lib.querySelector('.lib-jump'),info=lib.querySelector('.lib-result');
const heading=id('lib-inspect'),rows=id('lib-rows'),more=lib.querySelector('.lib-more');
const mobile=id('lib-mobile'),previous=id('lib-earlier'),next=id('lib-later'),clear=id('clear');
const cards=all('.lib-item').map(cardFields),designs=JSON.parse(id('systems-data').textContent);
const families=all('.lib-family').map(wrap=>({wrap,title:wrap.querySelector('h2 span'),
 group:wrap.dataset.family,link:jump.querySelector('[data-jump="'+wrap.dataset.family+'"]')}));
const tag=(name,text,cls)=>{
 const el=document.createElement(name);
 if(text!=null)el.textContent=text;
 if(cls)el.className=cls;
 return el;
};
const quantity=n=>n.toLocaleString('en-US');
const pageSize=6;
let current=0,hits=[],library,loading,failed=false,cancel=null,timer,opened=false,job=0;
function address(hash=''){
 const u=new URL(location.href),q=new URLSearchParams();
 if(search.value.trim())q.set('q',search.value.trim());
 if(group.value!=='all')q.set('group',group.value);
 if(system.value!=='all')q.set('system',system.value);
 if(lib.dataset.display==='list')q.set('view','list');
 if(current)q.set('page',current+1);
 u.search=q;u.hash=hash;
 return u;
}
const from=hash=>'reference/'+address().search+'#'+hash;
const save=hash=>updateAddress(address(hash));
function motionOff(el){
 if(el.getBoundingClientRect().top<tools.getBoundingClientRect().bottom-4||el.getBoundingClientRect().bottom>innerHeight)
  el.scrollIntoView({block:'start',behavior:'instant'});
}
function goBackToResults(){
 const intro=lib.querySelector('.lib-intro');
 if(intro.getBoundingClientRect().bottom<document.querySelector('.top').getBoundingClientRect().bottom-1){
  const dy=intro.getBoundingClientRect().bottom-document.querySelector('.top').getBoundingClientRect().bottom;
  window.scrollTo({top:Math.max(0,window.scrollY+dy),behavior:'instant'});
 }
}
function display(type){
 lib.dataset.display=type==='list'?'list':'gallery';
 for(const b of all('.lib-display button'))b.setAttribute('aria-pressed',String(b.dataset.show===lib.dataset.display));
}
function expand(on){
 opened=on;mobile.setAttribute('aria-expanded',String(on));tools.classList.toggle('expanded',on);
}
function entry(hit,fromPage){
 const r=hit.row,{card,title,label,flags,net,side}=r;
 const li=tag('li'),a=tag('a',null,'lib-source'),detail=tag('div',null,'lib-object');
 li.dataset.key=card.key;li.dataset.type=r.type;li.dataset.index=r.i;
 a.href=new URL('reference/'+card.key+'/',base);a.title=card.title+' · '+card.revision;
 a.append(tag('strong',card.title),tag('span',card.revision));
 detail.append(tag('strong',title),tag('span',label));
 const extra=tag('div',null,'lib-position');
 const kind=r.type==='part'?flags&1?'DNP':flags&2?'Excluded from BOM':'Component':r.repeated?[r.x,r.y].map(n=>Number((n/1e6).toFixed(6))).join(', ')+' mm':'Pad';
 extra.append(tag('span',side?'Back':'Front'),tag('span',kind));
 const controls=tag('nav');controls.setAttribute('aria-label',card.title+' · '+card.revision+' · '+title);
 const targets=links(r,base,fromPage);
 for(const [name,key]of [['3D','unit'],['Layers','flat'],['Net','solid']]){
  if(!targets[key])continue;
  const link=tag('a',name,'lib-'+key);link.href=targets[key];
  link.setAttribute('aria-label',name+' · '+(key==='solid'?net:title)+' · '+card.title+' '+card.revision);
  controls.append(link);
 }
 li.append(a,detail,extra,controls);return li;
}
function paginate(){
 const size=hits.length,first=current*pageSize,end=Math.min(size,first+pageSize);
 heading.hidden=!size;
 const origin=from('lib-inspect');
 rows.replaceChildren(...hits.slice(first,end).map(hit=>entry(hit,origin)));
 id('lib-total').textContent=quantity(size)+(size===1?' match':' matches');
 more.hidden=size<=pageSize;previous.disabled=!current;next.disabled=end>=size;
 id('lib-interval').textContent=size?quantity(first+1)+'–'+quantity(end)+' of '+quantity(size):'';
 for(const {key,element}of cards){
  if(element.hidden)continue;
  const a=element.querySelector('.lib-layers');
  if(a){const u=new URL(a.href);u.searchParams.set('from',from('item-'+key));a.href=u.href}
 }
}
function render(write=true){
 const value=normalize(search.value),terms=tokenize(value);
 const scope=system.value==='all'?null:designs[system.value];
 const selected=Number(!!scope)+Number(group.value!=='all');
 const pending=value.length>=2&&!library&&!failed;
 const count=new Map();
 let total=0;hits=[];
 for(const card of cards){
  const eligible=(!scope||scope.includes(card.key))&&(group.value==='all'||group.value===card.group);
  const result=eligible?(terms.length?matches(card,terms,value.length>=2&&library?.get(card.key)):{found:true,rows:[]}):null;
  card.element.hidden=!result?.found;
  if(!result?.found)continue;
  total++;count.set(card.group,(count.get(card.group)||0)+1);
  hits.push(...result.rows);
 }
 hits.sort(order);
 for(const {group,wrap,link,title}of families){
  const amount=count.get(group)||0;
  wrap.hidden=link.hidden=!amount;title.textContent=amount;
 }
 if(!pending)current=Math.max(0,Math.min(current,Math.ceil(hits.length/pageSize)-1));
 clear.disabled=!value&&!selected;
 mobile.lastElementChild.textContent=selected?'Filters ('+selected+')':'Filters';
 mobile.classList.toggle('filtered',!!selected);
 id('results').textContent=total+' of '+cards.length+' entries';
 info.hidden=clear.disabled;jump.hidden=count.size<2||!!hits.length;
 empty.hidden=!!total||pending;
 id('lib-loading').hidden=!pending&&(!failed||value.length<2);
 id('lib-loading').textContent=pending?'Checking board records…':'Board records unavailable. Searching hardware names and descriptions only.';
 lib.setAttribute('aria-busy',String(pending));
 paginate();
 if(write)save();
}
async function load(){
 if(library||loading)return loading;
 const controller=cancel=new AbortController();
 loading=(async()=>{
  try{
   const reply=await fetch(new URL('library.bin?v='+lib.dataset.version,import.meta.url),{signal:controller.signal});
   if(!reply.ok)throw Error('Board index unavailable');
   const data=await reply.arrayBuffer(),marker=new Uint8Array(data,0,2);
   const stream=new Response(data).body;
   const raw=await new Response(marker[0]===31&&marker[1]===139?stream.pipeThrough(new DecompressionStream('gzip')):stream).json();
   const records=new Map();
   for(const card of cards)if(card.element.dataset.source)records.set(card.key,boardRows(raw[card.key],card));
   if(controller.signal.aborted)return;
   library=records;failed=false;lib.dataset.index='ready';
  }catch(error){
   if(controller.signal.aborted)return;
   failed=true;lib.dataset.index='unavailable';
  }finally{if(cancel===controller){cancel=null;loading=null}}
 })();
 return loading;
}
function section(hash){
 if(!hash)return;
 const el=id(hash.slice(1));
 if(el&&lib.contains(el)&&el.getClientRects().length)el.scrollIntoView({block:'start',behavior:'instant'});
}
async function apply(write,hash=''){
 const ticket=++job;
 if(write){current=0;goBackToResults()}
 render(write);
 if(search.value.trim().length>=2&&!library){
  await load();
  if(ticket!==job)return;
  render(write);
 }
 if(hash)requestAnimationFrame(()=>{if(ticket===job)section(hash)});
}
function read(){
 const q=new URLSearchParams(location.search),alias={'4k-a':'a','4k-b':'b','direct-4k':'direct4k','direct-512':'direct','wireless-2k':'wireless','three-site':'three','4k-backpack':'backpack',nr22:'chip'};
 const chosen=q.get('system');
 system.value=Object.hasOwn(alias,chosen)?alias[chosen]:Object.hasOwn(designs,chosen)?chosen:'all';
 group.value=families.some(d=>d.group===q.get('group'))?q.get('group'):'all';
 search.value=(q.get('q')||'').slice(0,180);
 current=/^[1-9]\d{0,3}$/.test(q.get('page'))?Number(q.get('page'))-1:0;
 display(q.get('view'));expand(false);apply(false,location.hash);
}
function page(step){
 current+=step;paginate();save('lib-inspect');
 if((step>0?next:previous).disabled)(step>0?previous:next).focus({preventScroll:true});
 motionOff(heading);
}
search.addEventListener('input',e=>{
 if(e.isComposing)return;
 clearTimeout(timer);
 // Do not replace the current result set with a stale asynchronous lookup.
 job++;
 timer=setTimeout(()=>apply(true),search.value.length?65:0);
});
search.addEventListener('keydown',async e=>{
 if(e.key!=='Enter'||e.isComposing)return;
 e.preventDefault();clearTimeout(timer);const text=search.value;
 await apply(true);
 if(search.value!==text)return;
 const first=rows.querySelector('.lib-flat')||lib.querySelector('.lib-item:not([hidden]) .lib-open');
 if(first){first.focus({preventScroll:true});motionOff(first.closest('li,article'))}
});
for(const el of [system,group])el.addEventListener('change',()=>{clearTimeout(timer);apply(true)});
for(const b of all('.lib-display button'))b.onclick=()=>{
 const first=cards.find(c=>!c.element.hidden&&c.element.getBoundingClientRect().bottom>tools.getBoundingClientRect().bottom);
 const keep=first&&first.element.getBoundingClientRect().top<tools.getBoundingClientRect().bottom;
 display(b.dataset.show);paginate();save();
 if(keep)first.element.scrollIntoView({block:'start',behavior:'instant'});
};
clear.onclick=()=>{clearTimeout(timer);search.value='';system.value=group.value='all';expand(false);apply(true);search.focus({preventScroll:true})};
mobile.onclick=()=>expand(!opened);
previous.onclick=()=>page(-1);next.onclick=()=>page(1);
window.addEventListener('online',()=>{if(failed){failed=false;apply(false)}});
window.addEventListener('pagehide',()=>{cancel?.abort();clearTimeout(timer);job++});
window.addEventListener('pageshow',e=>{if(e.persisted&&!library&&search.value.trim().length>=2)apply(false)});
window.addEventListener('popstate',read);
tools.hidden=false;read();
const mast=document.querySelector('body>.top');
const resize=()=>{
 const h=mast.getBoundingClientRect().height;
 document.documentElement.style.setProperty('--directory-header',h+'px');
 document.documentElement.style.setProperty('--directory-top',(h+tools.getBoundingClientRect().height+10)+'px');
 search.placeholder=search.offsetWidth<124?'Search':search.offsetWidth<242?'Search hardware':'Search a board, part, pin or net';
};
const observer=new ResizeObserver(resize);
observer.observe(mast);observer.observe(tools);observer.observe(search);resize();
