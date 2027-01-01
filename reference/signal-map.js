'use strict';
(()=>{
 const el=id=>document.getElementById(id),root=el('signal-map');
 if(!root)return;
 const {systems,lines}=JSON.parse(el('matrix-data').textContent);
 const base=new URL(document.body.dataset.base,location.href);
 const compact=matchMedia('(max-width: 895px)');
 const device=el('matrix-device'),design=el('matrix-system'),matrix=el('matrix');
 const mode=el('matrix-mode'),fields=[...mode.querySelectorAll('button')];
 const copy=el('matrix-copy'),fallback=el('matrix-fallback'),assigned=el('assigned-path');
 const node=(tag,text)=>{
  const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;
 };
 const anchor=(text,path,cls='')=>{
  const a=node('a',text);a.className=cls;a.href=new URL(path,base).href;return a;
 };
 const at=(board,pin)=>'reference/'+board+'/?find='+encodeURIComponent(pin)+'&list=pins#contacts';
 const path=(d,i,line)=>d.root+'3d/?chip='+(i+1)+'&line='+line;
 const mapFor=(k,i,line)=>'reference/pins/?design='+k+'&chip='+(i+1)+'&line='+line+'#signal-map';
 const isFour=k=>['a','b','direct4k'].includes(k);
 const differs=(i,j)=>systems.a.rows[i][1][j].at(-1)!==systems.b.rows[i][1][j].at(-1);
 const preview=node('img');preview.alt='';
 let key='a',row=7,col=0,field='start',timer;
 const selection=()=>systems[key];
 function address(){
  const u=new URL(mapFor(key,row,lines[col]),base);
  if(field==='end'&&key!=='wireless')u.searchParams.set('pins','end');
  return u;
 }
 function refreshCopy(){
  clearTimeout(timer);copy.classList.remove('copied');copy.querySelector('span').textContent='Copy link';fallback.hidden=true;
 }
 // A paper copy needs both sides of the controller and all devices, including
 // on a phone where the interactive grid only shows one device at a time.
 function printMap(){
  if(root.hidden||!matrix.tBodies.length)return;
  const d=selection(),[name,signals]=d.rows[row],line=lines[col],signal=name+' · '+line;
  const sheet=el('paper-map'),top=node('div'),head=node('div'),title=node('div');
  const model=path(d,row,line);
  top.className='paper-brand';
  top.append(node('strong','Neural Hardware'),node('span','Signal map  /  V4'));
  head.className='paper-title';
  title.append(node('h2',d.name),node('h3',signal));
  head.append(title,preview);
  const route=node('table');route.className='paper-route';
  const headers=route.createTHead().insertRow();
  for(const text of ['Board','Board net','Contacts'])headers.append(node('th',text));
  const body=route.createTBody();
  const steps=[[d.board,...signals[col]],...d.routes[row][col]];
  for(const [id,net,...pins]of steps){
   const [label,part]=id===d.board?[d.title,d.board]:d.labels[id];
   const tr=body.insertRow(),board=model+'&board='+id;
   tr.append(node('th',label));
   tr.insertCell().append(anchor(net,board+'&face=pcb'));
   const td=tr.insertCell();
   for(const pin of pins)td.append(anchor(pin,at(part,pin).replace('#contacts','&detail=pin#contacts')));
  }
  const note=node('p',el('matrix-note').textContent);
  if(key==='a'||key==='b'){
   const other=systems[key==='a'?'b':'a'],contrast=other.rows[row][1][col];
   const label=key==='a'&&differs(row,col)?'V51 maps the V29 net '+signals[col][0]+' to '+name+' '+line+'. ':'';
   note.textContent=label+(differs(row,col)?
    other.name+' uses '+contrast.slice(1).join(' and ')+' for '+name+' '+line+'. ':
    'A and B use the same Frontend contacts for '+name+' '+line+'. ')+'Circles mark the two D1 differences.';
  }
  const sub=node('div');sub.className='paper-heading';
  const legend=key==='wireless'?'Logic board contacts':d.board==='frontend'?'U1 ball above each J1 or J2 contact':key==='direct4k'?'MC1 or MC2 above each J5 or J6 contact':'MC1 above each J1 contact';
  sub.append(node('h3',d.title),node('span',legend));
  const table=node('table');table.className='paper-pins';
  const header=table.createTHead().insertRow();
  for(const t of [key==='three'?'Site':key==='wireless'?'Device':'Chip',...lines])header.append(node('th',t));
  const pins=table.createTBody();
  d.rows.forEach(([label,values],i)=>{
   const tr=pins.insertRow();tr.append(node('th',label));
   values.forEach(([,first,second],j)=>{
    const td=tr.insertCell();
    if(row===i&&col===j)td.classList.add('paper-picked');
    if((key==='a'||key==='b')&&differs(i,j))td.classList.add('paper-mark');
    td.append(node('strong',first.replace(/^U1\./,'')));
    if(second)td.append(node('span',second));
   });
  });
  const extra=[];
  // The smaller systems leave room for the other contacts on every line.
  if(d.rows.length<=4){
   const section=node('div');section.className='paper-heading';
   section.append(node('h3',name+' · Other boards'),node('span','Contacts in the same order as the path above'));
   const more=node('table');more.className='paper-pins paper-branch';
   const header=more.createTHead().insertRow();
   for(const text of ['Board',...lines])header.append(node('th',text));
   const reach=more.createTBody();
   d.routes[row][col].forEach(([id],index)=>{
    const tr=reach.insertRow(),label=d.labels[id][0].split(' · ')[0];
    tr.append(node('th',label.replace('Three-site LDO','LDO').replace('G-chip 512 LDO','512 LDO')));
    d.routes[row].forEach((p,j)=>{
     const [ident,,first,second]=p[index];
     if(ident!==id)return;
     const td=tr.insertCell();td.append(node('strong',first));
     if(second)td.append(node('span',second));
     if(j===col)td.classList.add('paper-follow');
    });
   });
   extra.push(section,more);
  }
  const tail=node('div');tail.className='paper-foot';
  tail.append(node('span','CAD assignments only. Confirm board revisions before testing.'),
   anchor('Contact table',d.root+'connections/?chip='+(row+1)+'&line='+line+'#signal-route'),anchor('Trace in 3D',model));
  sheet.replaceChildren(top,head,route,note,sub,table,...extra,tail);
 }
 el('matrix-print').onclick=()=>{printMap();window.print()};
 window.addEventListener('beforeprint',printMap);
 function remember(){
  refreshCopy();
  if(location.hash==='#signal-map')history.replaceState(history.state,'',address());
 }
 copy.onclick=async()=>{
  const link=address().href;
  try{
   await navigator.clipboard.writeText(link);
   if(address().href!==link)return;
   refreshCopy();copy.classList.add('copied');copy.querySelector('span').textContent='Copied';
   el('matrix-live').textContent='Link copied';
   timer=setTimeout(refreshCopy,2000);
  }catch{
   fallback.value=link;fallback.hidden=false;fallback.focus();fallback.select();
  }
 };
 function details(){
  const d=selection(),[name,signals]=d.rows[row],line=lines[col];
  const [net,...pins]=signals[col],three=path(d,row,line);
  const picture=anchor(undefined,'reference/'+d.board+'/','matrix-board');
  const img=node('img');img.src=new URL(d.picture,base);img.alt='';img.width=98;img.height=75;
  picture.setAttribute('aria-label',d.title);picture.append(img);
  const id=node('div'),title=node('h2',name+' · '+line);
  id.append(title,node('p',d.title));
  const contact=node('div'),caption=node('div');
  contact.className='matrix-net';
  for(const pin of pins){
   if(caption.childElementCount)caption.append(node('span',' · '));
   const a=anchor(pin,at(d.board,pin));a.setAttribute('aria-label','Locate '+pin+' on '+d.title);caption.append(a);
  }
  const link=anchor(net,three+'&board='+d.board+'&face=pcb');
  link.title='Open this net in Layout';
  link.setAttribute('aria-label','Show '+net+' on the '+d.title+' layout');
  contact.append(caption,link);
  const actions=node('div');actions.className='matrix-open';
  actions.append(anchor('Trace in 3D',three,'btn primary'));
  if(isFour(key))actions.append(anchor(key==='direct4k'?'Compare with A':'Compare A and B',
   'systems/?left='+key+'&right='+(key==='a'?'b':'a')+'&chip='+(row+1)+'&line='+line+'#signal-comparison'));
  else actions.append(anchor('Contact table',d.root+'connections/?chip='+(row+1)+'&line='+line+'#signal-route'));
  el('matrix-choice').replaceChildren(picture,id,contact,actions);
  if(key==='a'||key==='b'){
   const note=el('matrix-note');
   note.textContent=differs(row,col)?'A and B differ here. V29 labels '+pins.at(-1)+' as '+net+'. '+(key==='a'?'V51':'V22')+' maps it to '+name+' '+line+'.':'Dots mark the two D1 assignments that differ between A and B.';
  }
  el('matrix-live').textContent=d.name+', '+name+' '+line+', '+pins.join(' and ')+', '+net;
 }
 function highlight(move=false,save=true){
  device.value=row+1;
  for(const [i,tr] of [...matrix.tBodies[0].rows].entries()){
   tr.classList.toggle('current-chip',i===row);
   for(const [j,button]of [...tr.querySelectorAll('button')].entries()){
    const active=i===row&&j===col;
    button.tabIndex=active?0:-1;button.setAttribute('aria-pressed',String(active));
    if(active&&move)button.focus({preventScroll:true});
   }
  }
  for(const [i,th]of [...matrix.tHead.rows[0].cells].entries())th.classList.toggle('current-line',i===col+1);
  details();
  if(save)remember();
 }
 function navigate(e,i,j){
  const small=compact.matches;
  let r=i,c=j;
  switch(e.key){
   case 'ArrowLeft':c=j-1;break;
   case 'ArrowRight':c=j+1;break;
   case 'ArrowUp':if(small)c=j-3;else r=i-1;break;
   case 'ArrowDown':if(small)c=j+3;else r=i+1;break;
   case 'Home':c=0;if(e.ctrlKey)r=0;break;
   case 'End':c=lines.length-1;if(e.ctrlKey)r=selection().rows.length-1;break;
   default:return;
  }
  e.preventDefault();
  if(r<0||c<0||r>=selection().rows.length||c>=lines.length)return;
  row=r;col=c;highlight(true);
 }
 function render(save=false){
  const d=selection(),fpga=d.board==='frontend',ab=key==='a'||key==='b';
  const photo=new URL(d.assembly,base).href;
  if(preview.src!==photo)preview.src=photo;
  design.value=key;
  for(const option of design.options)option.textContent=compact.matches?systems[option.value].name.replace('Headstage ',''):systems[option.value].name;
  device.replaceChildren(...d.rows.map(([name],i)=>new Option(compact.matches?name.replace('Card ','').replace(' cord',''):name,i+1)));
  device.disabled=d.rows.length===1;
  mode.hidden=key==='wireless';
  fields[0].textContent=fpga?'FPGA balls':'Carrier pins';
  fields[1].textContent=fpga?'J1 and J2':'Output contacts';
  for(const b of fields)b.setAttribute('aria-pressed',String(b.dataset.field===field));
  const header=node('tr');
  for(const name of [key==='three'?'Site':'Chip',...lines]){
   const th=node('th',name);th.scope='col';header.append(th);
  }
  const head=node('thead'),body=node('tbody');head.append(header);
  d.rows.forEach(([label,values],i)=>{
   const tr=body.insertRow(),th=node('th',label);th.scope='row';tr.append(th);
   values.forEach(([net,...pins],j)=>{
    const td=tr.insertCell(),pin=field==='start'?pins[0]:pins.at(-1);
    const button=node('button');button.type='button';button.dataset.pin=pin;
    const marked=ab&&differs(i,j);
    if(marked)button.classList.add('remapped');
    const text=label+' '+lines[j]+' · '+pin+' · '+net;
    button.setAttribute('aria-label',text+(marked?' · Different contact in A and B':''));
    button.title=text;
    button.append(node('small',lines[j]),node('span',pin.replace(/^U1\./,'')));
    button.onclick=()=>{row=i;col=j;highlight()};
    button.onkeydown=e=>navigate(e,i,j);
    td.append(button);
   });
  });
  matrix.replaceChildren(head,body);
  const note=el('matrix-note');
  note.classList.toggle('marked',ab);
  note.textContent=ab?'Dots mark the two D1 assignments that differ between A and B.':
   ({three:'V5 is proposed. Frontend net labels reflect the original headstage.',
    direct4k:'MC1 and MC2 identify contacts on the V18 carrier.',
    direct:'The V6 carrier connects to a single-chip LDO. J2 numbering reverses at PCB 512.',
    wireless:'The logic board uses J2 for Card A and J3 for Card B. It still has 22 open connections.'})[key];
  el('matrix-file').href=new URL('reference/files/signals/'+d.root.split('/')[1]+'.csv',base);
  highlight(false,save);
 }
 function read(){
  const q=new URLSearchParams(location.search),candidate=q.get('design');
  key=Object.hasOwn(systems,candidate)?candidate:'a';
  const n=Number(q.get('chip'))-1;
  row=selection().rows[n]?n:(isFour(key)?7:0);
  col=Math.max(0,lines.indexOf(q.get('line')));
  field=q.get('pins')==='end'?'end':'start';
  render();
 }
 design.onchange=()=>{
  const same=isFour(key)&&isFour(design.value);
  key=design.value;
  if(!same)row=isFour(key)?7:0;
  render(true);
 };
 device.onchange=()=>{row=Number(device.value)-1;highlight()};
 for(const b of fields)b.onclick=()=>{field=b.dataset.field;render(true)};
 // Bridge the existing Frontend table only where the selected stack has a known path.
 function follow(k,pin){
  assigned.replaceChildren(anchor('Locate '+pin+' on V29',at('frontend',pin)));
  const design=({'ldo-a':'a','ldo-b':'b','site-ldo':'three'})[k],d=systems[design];
  if(!d)return;
  for(const [i,[name,values]]of d.rows.entries()){
   const j=values.findIndex(x=>x.at(-1)===pin);if(j<0)continue;
   assigned.append(anchor(name+' '+lines[j]+' in 3D',path(d,i,lines[j])),anchor('Signal map',mapFor(design,i,lines[j])));
   return;
  }
 }
 assigned.addEventListener('assign-contact',e=>follow(e.detail.key,e.detail.pin));
 if(el('assignments').querySelector('[aria-selected=true]'))follow(el('stack').value,el('net-pin').textContent);
 window.addEventListener('hashchange',()=>{if(location.hash==='#signal-map')read()});
 compact.addEventListener('change',()=>{if(location.hash==='#signal-map')render()});
 if(location.hash==='#signal-map')read();
})();
