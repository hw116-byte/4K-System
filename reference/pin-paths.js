/* Reverse lookup on the 14 board pages with published data/read paths.
   The board and exact native contact are both required. Net aliases are never inferred. */
'use strict';
(()=>{
 const el=id=>document.getElementById(id),lookup=el('contacts'),data=el('pin-path-index');
 if(!lookup||!data)return;
 const [variants,pins]=JSON.parse(data.textContent);
 const base=new URL(document.body.dataset.base||'./',location.href);
 const node=(tag,text,id)=>{
  const e=document.createElement(tag);
  if(text!==undefined)e.textContent=text;
  if(id)e.id=id;
  return e;
 };
 const urlFor=pin=>{
  const u=new URL(location.pathname,location.href);
  u.searchParams.set('find',pin);u.searchParams.set('list','pins');u.hash='contacts';
  if(close)u.searchParams.set('detail','pin');
  return u.href;
 };
 const root=node('section',undefined,'pin-paths'),bar=node('div',undefined,'pin-bar');
 const copy=node('button',undefined,'copy-pin'),count=el('rowcount');
 copy.type='button';bar.append(copy);
 count.before(bar);bar.prepend(count);
 const fallback=node('input',undefined,'pin-copy-text');
 fallback.type='text';fallback.readOnly=true;fallback.setAttribute('aria-label','Link to selected contact');
 bar.after(fallback);
 root.setAttribute('aria-labelledby','pin-path-title');
 el('maptable').closest('.scrolltable').after(root);
 const other=node('div',undefined,'other-pin');
 el('location').after(other);
 copy.hidden=other.hidden=root.hidden=fallback.hidden=true;
 const map=el('map'),zoom=node('button','Close-up','pin-zoom');
 const top=lookup.querySelector('.drawingtop'),info=node('span');
 const tags=node('div',undefined,'pin-tags');tags.setAttribute('aria-hidden','true');
 map.append(tags);
 info.append(...top.children);top.append(info,zoom);
 zoom.type='button';zoom.setAttribute('aria-controls','map');zoom.setAttribute('aria-pressed','false');
 zoom.hidden=true;
 let chosen='',timer,seq=0,current=null,close=new URLSearchParams(location.search).get('detail')==='pin';
 function saveMode(){
  const url=new URL(location.href);
  if(close)url.searchParams.set('detail','pin');else url.searchParams.delete('detail');
  if(url.href!==location.href)history.replaceState(history.state,'',url);
 }
 function jump(pin){
  const search=el('partsearch');
  el('connector').value='';search.value=pin;
  search.dispatchEvent(new Event('input',{bubbles:true}));
  if(location.hash!=='#contacts')history.replaceState(history.state,'',urlFor(pin));
 }
 function tagPositions(){
  tags.replaceChildren();
  if(!close||!current)return;
  const svg=map.querySelector('svg'),screen=svg.getScreenCTM(),rect=map.getBoundingClientRect();
  if(!screen||!rect.width)return;
  const pair=pins[current.pin],second=el('partner-ring');
  const coords=c=>new DOMPoint(+c.getAttribute('cx'),+c.getAttribute('cy')).matrixTransform(screen);
  const selected=coords(svg.querySelector('circle[data-index="'+current.index+'"]'));
  const partner=second?coords(second):null;
  const above=!partner||selected.y<=partner.y;
  function label(pt,text,up,other=false){
   const x=pt.x-rect.left,y=pt.y-rect.top;
   if(x<10||x>rect.width-10||y<15||y>rect.height-15)return;
   const tag=node('span',text);
   if(other)tag.className='paired';
   tags.append(tag);
   const margin=tag.offsetWidth/2+3;
   tag.style.left=Math.max(margin,Math.min(rect.width-margin,x))+'px';
   tag.style.top=(up?y-24-tag.offsetHeight:y+24)+'px';
   if(tag.offsetTop<0||tag.offsetTop+tag.offsetHeight>rect.height)tag.remove();
  }
  label(selected,current.pin+' · '+current.face,above);
  if(partner&&pair)label(partner,pair[1]+' · '+pair[4],!above,true);
 }
 function showProjection(){
  const svg=map.querySelector('svg');
  zoom.hidden=!current;
  zoom.setAttribute('aria-pressed',String(close));zoom.textContent=close?'Full board':'Close-up';
  if(!svg)return;
  const mark=svg.lastElementChild,second=el('partner-ring');
  const selected=current&&svg.querySelector('circle[data-index="'+current.index+'"]');
  const x=+selected?.getAttribute('cx'),y=+selected?.getAttribute('cy');
  const dx=second?+second.getAttribute('cx')-x:0,dy=second?+second.getAttribute('cy')-y:0;
  const distance=second?Math.hypot(dx,dy):Infinity;
  if(close&&selected){
   // Scale a front projection of the actual pin positions. Keep the selected
   // pin centred unless the partner fits within the same small field of view.
   const width=current.ratio*Math.max(1.3,Math.min(4.5,distance/current.ratio*8));
   const height=width*488/600,k=600/width;
   const together=distance<height*.56;
   svg.setAttribute('viewBox',[x-width/2+(together?dx/2:0),y-height/2+(together?dy/2:0),width,height].join(' '));
   svg.style.setProperty('--pin-size',(6/k)+'px');svg.classList.add('close-view');
   mark.setAttribute('transform','translate('+x+' '+y+') scale('+(1/k)+') translate('+(-x)+' '+(-y)+')');
   if(second)second.setAttribute('r',String(12/k));
  }else{
   svg.classList.remove('close-view');svg.setAttribute('viewBox','0 0 600 488');
   mark.removeAttribute('transform');
   if(second)second.setAttribute('r',distance<20?'25':'11');
  }
  tagPositions();
 }
 zoom.onclick=()=>{
  close=!close;showProjection();saveMode();
  const mate=other.querySelector('a');
  if(mate)mate.href=urlFor(mate.textContent);
 };
 new ResizeObserver(tagPositions).observe(map);
 // A narrowed table may omit the neighbouring dot. In a close-up it remains
 // selectable without clearing the current search by hand.
 map.addEventListener('click',e=>{
  const dot=e.target.closest('circle[data-index]');
  if(!close||!dot||lookup.querySelector('#maptable tr[data-index="'+dot.dataset.index+'"]'))return;
  const pin=dot.querySelector('title')?.textContent.split(' ')[0];
  if(pin)jump(pin);
 },true);
 copy.onclick=async()=>{
  const version=seq,link=urlFor(chosen);
  try{
   await navigator.clipboard.writeText(link);
   if(seq!==version)return;
   copy.textContent='Copied';clearTimeout(timer);
   timer=setTimeout(()=>copy.textContent='Copy '+chosen+' link',1900);
  }catch{
   if(seq!==version)return;
   fallback.hidden=false;fallback.value=link;fallback.focus();fallback.select();
  }
 };
 function partner(pin,index,face){
  if(!pin)return;
  const dot=el('map').querySelector('circle[data-index="'+index+'"]');
  if(!dot)return;
  const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');
  for(const k of ['cx','cy'])ring.setAttribute(k,dot.getAttribute(k));
  ring.setAttribute('r','11');ring.setAttribute('id','partner-ring');
  ring.setAttribute('aria-hidden','true');ring.setAttribute('pointer-events','none');
  dot.parentNode.after(ring);
  const a=node('a',pin);
  a.href=urlFor(pin);a.setAttribute('aria-label','Locate '+pin+' on the same net');
  a.onclick=e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
   e.preventDefault();
   jump(pin);
   other.querySelector('a')?.focus({preventScroll:true});
  };
  other.replaceChildren(node('span','Also on this net'),a,node('small',face));other.hidden=false;
 }
 function addPath([which,chip,label,line]){
  const [name,prefix,board,branch]=variants[which];
  const li=node('li'),id=node('span'),links=node('span');
  const title=label+' '+line,desc=name+(branch?' · '+branch:'');
  id.append(node('strong',desc),node('span',title));
  const url=new URL(prefix,base);
  url.searchParams.set('chip',chip);url.searchParams.set('line',line);
  const trace=node('a','Trace in 3D'),layout=node('a','Layout');
  trace.href=url.href;trace.setAttribute('aria-label','Trace '+title+' in '+desc+' in 3D');
  url.searchParams.set('board',board);url.searchParams.set('face','pcb');
  layout.href=url.href;layout.setAttribute('aria-label','Show '+title+' in the '+desc+' layout');
  links.append(trace,layout);li.append(id,links);
  return li;
 }
 lookup.addEventListener('pcb-contact',e=>{
  seq++;clearTimeout(timer);
  el('partner-ring')?.remove();
  root.replaceChildren();other.replaceChildren();
  root.hidden=other.hidden=copy.hidden=fallback.hidden=true;
  current=e.detail;
  if(!current){close=false;saveMode();showProjection();return}
  const {pin,net}=e.detail;
  chosen=pin;
  copy.textContent='Copy '+pin+' link';copy.hidden=false;
  if(!Object.hasOwn(pins,pin)||pins[pin][0]!==net){showProjection();return}
  const [,second,index,paths,face]=pins[pin];
  partner(second,index,face);showProjection();
  const heading=node('h3','Signal paths through '+pin,'pin-path-title');
  const list=node('ul');
  for(const path of paths)list.append(addPath(path));
  root.append(heading,list);
  if(lookup.dataset.lookup==='frontend'&&['ASIC6_DATA1','ASIC8_DATA1'].includes(net)){
   const a=paths.find(v=>variants[v[0]][0]==='4K A');
   if(a){
    const link=node('a','Compare A and B');
    link.href=new URL('systems/?left=a&right=b&chip='+a[1]+'&line='+a[3]+'#signal-comparison',base).href;
    const note=node('p','V29 labels this net '+net+'. V51 connects it to '+a[2]+' '+a[3]+'. ');
    note.append(link);root.append(note);
   }
  }
  root.hidden=false;
 });
})();
