import {updateAddress} from './location.mjs?v=5';
const el=id=>document.getElementById(id);
const input=el('browse-name'),system=el('browse-system'),count=el('browse-layers'),rev=el('browse-revision');
const status=el('browse-status'),clear=el('browse-reset'),empty=document.querySelector('.browse-empty');
const groups=Array.from(document.querySelectorAll('.browse-group'),group=>({
 group,link:document.querySelector('.browse-groups a[href="#'+group.id+'"]'),
 cards:[...group.querySelectorAll('.browse-item')]
}));
const all=groups.flatMap(g=>g.cards);
const normalized=text=>text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const narrow=matchMedia('(max-width:480px)');
const prompt=()=>{input.placeholder=narrow.matches?'Search boards':'Board name or revision'};
prompt();narrow.addEventListener('change',prompt);
const fields=[['search',input],['system',system],['copper',count],['revision',rev]];
const pool=document.querySelector('.browse-pool'),more=el('browse-more'),jump=el('browse-jump');
const groupList=el('board-groups'),sheet=el('browse');
function optionsGroup(show){
 more.setAttribute('aria-expanded',String(show));
 sheet.classList.toggle('show-filters',show);
}
function linksGroup(show){
 jump.setAttribute('aria-expanded',String(show));
 groupList.classList.toggle('show-links',show);
}
more.onclick=()=>optionsGroup(!sheet.classList.contains('show-filters'));
jump.onclick=()=>linksGroup(!groupList.classList.contains('show-links'));
sheet.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!e.target.closest('#filters-items'))return;
 optionsGroup(false);more.focus({preventScroll:true});
});
const accepted=new Set(all.map(a=>a.id));
const references=new Map();
for(const item of all){
 const link=item.querySelector('.browse-foil');
 references.set(item,{
  versions:new Set(normalized(item.querySelector('.revision-title span').textContent).split(' ')),
  words:normalized(item.dataset.words),systems:item.dataset.use.split(' '),
  link,source:link?new URL(link.href):null
 });
}
function address(){
 const current=new URL(location.href);
 for(const [key,node] of fields){
  const value=node.value.trim();
  if(value)current.searchParams.set(key,value);
  else current.searchParams.delete(key);
 }
 return current;
}
function filter(save=true){
 const terms=normalized(input.value).split(' ');
 const u=address();
 const clean=!fields.some(([,node])=>node.value);
 const active=[system,count,rev].filter(n=>n.value).length;
 more.querySelector('span').textContent=active?'Filters ('+active+')':'Filters';
 clear.disabled=clean;clear.hidden=clean;
 jump.hidden=!clean;
 pool.classList.toggle('matches',!clean);
 if(!clean)linksGroup(false);
 let total=0;
 const ok=new Set();
 for(const {group,link,cards}of groups){
  let n=0;
  for(const item of cards){
   const ref=references.get(item);
   const accept=(!system.value||ref.systems.includes(system.value))
    &&(!count.value||count.value===item.dataset.count)
    &&(!rev.value||rev.value===item.dataset.era)
    &&terms.every(needle=>/^v\d+$/.test(needle)?ref.versions.has(needle):ref.words.includes(needle));
   item.hidden=!accept;
   if(!accept)continue;
   ok.add(item.id);n++;total++;
   if(ref.link){
    const layers=new URL(ref.source);
    layers.searchParams.set('from','reference/boards/'+u.search+'#'+item.id);
    ref.link.href=layers.href;
   }
  }
  group.hidden=link.hidden=n===0;
  if(n)ok.add(group.id);
 }
 empty.hidden=total!==0;
 groupList.hidden=total===0||!clean;
 status.textContent=total===all.length?all.length+' boards and modules':total+' of '+all.length+' shown';
 if(save){
  const anchor=u.hash.slice(1);
  if((accepted.has(anchor)&&!ok.has(anchor))||(!clean&&/^set\d+$/.test(anchor)))u.hash='browse';
  updateAddress(u);
 }
}
function read(){
 const q=new URLSearchParams(location.search);
 for(const [key,node]of fields){
  node.value=q.get(key)||'';
  if(node!==input&&node.selectedIndex===-1)node.value='';
 }
 optionsGroup([system,count,rev].some(c=>c.value));
 filter(false);
}
function reset(){
 for(const [,node]of fields)node.value='';
 optionsGroup(false);filter();
 input.focus({preventScroll:true});
 el('browse').scrollIntoView({block:'nearest',behavior:'instant'});
}
for(const [,node]of fields)node.addEventListener(node===input?'input':'change',()=>filter());
clear.addEventListener('click',reset);
el('browse-all').addEventListener('click',reset);
input.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&input.value){event.preventDefault();input.value='';filter()}
});
el('browse').hidden=false;
read();
window.addEventListener('popstate',read);
const anchor=location.hash.slice(1);
if(accepted.has(anchor)||/^set\d+$/.test(anchor)||anchor==='browse'){
 requestAnimationFrame(()=>{
  const dest=el(anchor);
  if(dest&&!dest.hidden)dest.scrollIntoView({block:'start',behavior:'instant'});
 });
}
