import {updateAddress} from './studio/location.mjs?v=5';
import {bindContact} from './studio/contacts.mjs?v=5.5';
(()=>{
 const el=id=>document.getElementById(id);
 const root=el('compare-pair');
 if(!root)return;
 const {systems,parts,fields,photos}=JSON.parse(el('compare-data').textContent);
 const sides=[el('variant-left'),el('variant-right')],chip=el('match-chip'),line=el('match-line');
 const copy=el('copy-pair'),fallback=document.querySelector('.copy-fallback'),diff=el('diff-only');
 const base=new URL(document.body.dataset.base,location.href);
 const href=path=>new URL(path,base).href;
 const node=(tag,text,cls)=>{
  const e=document.createElement(tag);
  if(text!==undefined)e.textContent=text;
  if(cls)e.className=cls;
  return e;
 };
 const makeLink=(label,path,cls)=>{
  const a=node('a',label,cls);a.href=href(path);return a;
 };
 const picture=(path,lazy=false)=>{
  const img=node('img');img.alt='';img.decoding='async';img.src=href(path);
  if(lazy)img.loading='lazy';
  return img;
 };
 const options=new URLSearchParams(location.search);
 let endpoint=options.get('end')==='connector'?1:0;
 const set=(control,value)=>{
  if([...control.options].some(o=>o.value===value))control.value=value;
 };
 set(sides[0],options.get('left'));set(sides[1],options.get('right'));
 if(sides[0].value===sides[1].value){
  const duplicate=sides[0].value,side=options.has('left')?1:0;
  sides[side].value=duplicate==='a'?'b':'a';
 }
 set(chip,options.get('chip'));set(line,options.get('line'));
 diff.checked=options.get('diff')==='1';
 let keys=sides.map(v=>v.value),timer;
 const designs=()=>keys.map(k=>systems[k]);
 const hasSignals=()=>designs().every(d=>d.signals);
 const registration=()=>photos[plate]?.pairs?.[keys.slice().sort().join('-')];
 const matched=()=>!!registration();
 const plateButtons=[...root.querySelectorAll('[data-pair-view]')];
 let plate=plateButtons.some(b=>b.dataset.pairView===options.get('plate'))?options.get('plate'):'stack';
 const align=el('align'),slider=el('split'),overlay=el('overlay');
 let stacked=matched()&&/^(?:\d{1,2}|100)$/.test(options.get('split'));
 let automatic=!stacked;
 if(stacked)slider.value=options.get('split');
 const signalPath=()=>'?chip='+chip.value+'&line='+line.value;
 const copyReset=()=>{
  clearTimeout(timer);copy.querySelector('span').textContent='Copy link';fallback.hidden=true;
 };
 function address(){
  const u=new URL(location.href),q=u.searchParams;
  u.search='';q.set('left',keys[0]);q.set('right',keys[1]);
  if(diff.checked)q.set('diff','1');
  if(matched()&&plate!=='stack')q.set('plate',plate);
  if(matched()&&stacked)q.set('split',slider.value);
  if(hasSignals()){
   q.set('chip',chip.value);q.set('line',line.value);
   if(endpoint)q.set('end','connector');
  }
  else if(u.hash==='#signal-comparison')u.hash='';
  return u;
 }
 function save(){
  copyReset();updateAddress(address());
 }
 function product(s,i){
  const card=node('article'),photo=makeLink(undefined,s.path,'pair-image');
  photo.setAttribute('aria-label',matched()?'Inspect '+s.name+' in 3D':'Explore '+s.name);
  if(matched()){
   photo.classList.add('matched');
   photo.append(node('img'),node('span','10 mm','scale-mark'));
  }else photo.append(picture(s.image));
  const title=node('h2',s.caption);
  const links=node('div',undefined,'pair-links');
  links.append(makeLink('Overview',s.path),s.model?
   makeLink('View in 3D',s.path+'3d/'):makeLink('Tech specs',s.path+'tech-specs/'));
  card.append(photo,title,links);return card;
 }
 function separate(){
  const n=Number(slider.value);
  align.style.setProperty('--divide',n+'%');
  slider.setAttribute('aria-valuetext','Divider at '+n+'%. '+systems[keys[0]].name+' on the left, '+systems[keys[1]].name+' on the right.');
  el('align-center')?.setAttribute('aria-disabled',String(n===registration().start));
 }
 function source(img,frame,large){
  img.decoding='async';
  if(frame.mid&&!large){
   img.sizes='(max-width: 760px) 45vw, (max-width: 1170px) 43vw, 502px';
   img.srcset=[href(frame.mini)+' 518w',href(frame.mid)+' 1184w',href(frame.src)+' 2220w'].join(', ');
  }else {img.removeAttribute('srcset');img.removeAttribute('sizes')}
  if(img.src!==href(frame.src))img.src=href(frame.src);
 }
 function updatePlates(){
  const pair=registration();
  if(!pair)stacked=false;
  el('pair-view').hidden=el('plate-tools').hidden=!pair;
  align.hidden=!stacked;
  root.classList.toggle('overlay-open',stacked);
  overlay.setAttribute('aria-pressed',String(stacked));
  overlay.title=stacked?'Show side by side':'Align both stacks and drag to compare';
  if(el('spacing-note'))el('spacing-note').hidden=!matched()||plate!=='apart';
  if(!pair)return;
  for(const button of plateButtons)button.setAttribute('aria-pressed',String(button.dataset.pairView===plate));
  const title=({stack:'Assembled',apart:'Exploded',edge:'Side view of'})[plate];
  for(const [i,link]of [...root.querySelectorAll('.pair-image')].entries()){
   const key=keys[i],frame=photos[plate].frames[key];
   const d=systems[key],img=link.querySelector('img');
   link.style.setProperty('--ten-mm',(1000/pair.width)+'%');
   link.style.setProperty('--image-size',100*frame.width/pair.width+'%');
   link.href=href(d.path+'3d/?view=head'+(plate==='apart'?'&spread=78':''));
   img.alt=title+' '+d.name+' at the same scale as the other stack.'+(plate==='apart'?' Vertical spacing is illustrative.':'');
   link.hidden=stacked;
   if(!stacked)source(img,frame,false);
   else{
    const layer=align.querySelectorAll('.align-image img')[i],box=pair.items[key];
    const [width,x,y]=box;
    // Place the top left directly. A translate on a replaced element can
    // use the rounded compositor size as its percentage reference in WebKit.
    Object.assign(layer.style,{width:width+'%',left:(x-width*.5)+'%',top:(y-width*.5)+'%'});
    layer.alt=title+' '+d.name;
    source(layer,frame,true);
   }
  }
  align.style.setProperty('--ten-mm',1000/pair.frame+'%');
  if(stacked){
   if(automatic)slider.value=String(pair.start??50);
   separate();
  }
 }
 overlay.onclick=()=>{
  stacked=!stacked;updatePlates();save();
  el('pair-message').textContent=stacked?'Aligned at the inner J3 board. Use the arrow keys to compare.':'Side by side at the same scale.';
  if(stacked){
   slider.focus({preventScroll:true});
   if(slider.getBoundingClientRect().bottom>innerHeight-30)el('plate-tools').scrollIntoView({block:'start',behavior:'instant'});
  }
 };
 slider.oninput=()=>{automatic=false;separate();save()};
 slider.ondblclick=()=>{
  automatic=true;slider.value=String(registration().start??50);separate();save();
 };
 if(el('align-center'))el('align-center').onclick=slider.ondblclick;
 for(const [i,b]of plateButtons.entries()){
  b.onclick=()=>{
   plate=b.dataset.pairView;
   updatePlates();save();
   el('pair-message').textContent=b.textContent+' view, both stacks at the same scale.';
  };
  b.onkeydown=event=>{
   const step=({ArrowLeft:-1,ArrowRight:1,Home:-i,End:plateButtons.length-i-1})[event.key];
   if(step===undefined)return;
   event.preventDefault();
   const button=plateButtons[(i+step+plateButtons.length)%plateButtons.length];
   button.focus();button.click();
  };
 }
 // All row values are written as text or local links. Row equality is checked on
 // the underlying field, so hiding repeated facts never hides the left/right identity.
 function facts(id,label,rows){
  const table=node('table',undefined,'pair-table');
  table.setAttribute('aria-label',label);
  const thead=table.createTHead(),heading=thead.insertRow();
  for(const text of [label,...designs().map(d=>d.name)]){
   const th=node('th',text);th.scope='col';heading.append(th);
  }
  const body=table.createTBody();
  for(const [name,values,cl='',display] of rows){
   if(diff.checked&&values[0]===values[1])continue;
   const row=body.insertRow(),th=node('th',name);th.scope='row';
   row.append(th);row.className=cl;
   for(const [i,val]of values.entries()){
    const cell=row.insertCell();
    if(display)cell.append(display(val,i));else cell.textContent=val;
   }
  }
  el(id).replaceChildren(table);
  if(!body.rows.length)el(id).append(node('p','These entries match. Clear “Differences only” to see both.','pair-same'));
 }
 function inventory(){
  const items=designs().map(d=>d.qty);
  const common=Object.keys(items[0]).filter(k=>Object.hasOwn(items[1],k));
  const shared=common.filter(k=>items[0][k]===items[1][k]);
  const matchText=common.length===1?'1 shared part type':common.length+' shared part types';
  document.querySelector('#compare-parts .match-heading p').textContent=matchText;
  const ordered=items.map(counts=>[...common,...Object.keys(counts).filter(k=>!common.includes(k))]
   .filter(k=>!diff.checked||!shared.includes(k)));
  const rows=Math.max(1,...ordered.map(list=>list.length));
  el('inventories').style.setProperty('--hardware-rows',rows);
  const groups=items.map((counts,i)=>{
   const group=node('section');group.setAttribute('aria-label',designs()[i].name+' hardware');
   const list=node('ul');
   for(const part of ordered[i]){
    const n=counts[part];
    const b=parts[part],item=node('li'),name=node('span'),a=makeLink(undefined,b.path);
    item.dataset.hardware=part;
    name.append(node('strong',b.name),node('small',b.rev));
    a.append(picture(b.thumb,true),name,node('b','×'+n));
    item.append(a);list.append(item);
   }
   group.append(list.childElementCount?list:node('p','No other hardware.','pair-same'));
   const links=node('div',undefined,'pair-links'),d=designs()[i];
   links.append(makeLink('Tech specs',d.path+'tech-specs/'),makeLink('Downloads',d.path+'downloads/'));
   group.append(links);return group;
  });
  el('inventories').replaceChildren(...groups);
 }
 const endpoints=[...document.querySelectorAll('#contact-select button')];
 for(const option of endpoints){
  option.onclick=()=>{endpoint=Number(option.dataset.end);changeSignal()};
  option.onkeydown=event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();
   const next=endpoints[event.key==='End'?1:event.key==='Home'?0:1-endpoint];
   next.focus({preventScroll:true});next.click();
  };
 }
 function preview(pair,values,direct){
  const same=!direct&&values[0][1]===values[1][1]&&values[0][2]===values[1][2];
  el('pin-preview').hidden=diff.checked&&same;
  if(el('pin-preview').hidden)return;
  endpoints[0].textContent=direct?'Controller pin':'FPGA ball';
  for(const [i,b]of endpoints.entries())b.setAttribute('aria-pressed',String(i===endpoint));
  for(const [i,a]of Array.from(el('controller-pins').children).entries()){
   const d=pair[i],id=d.start,ref=values[i][endpoint+1],net=values[i][5];
   const [part,pin]=ref.split('.');
   const selection=new URLSearchParams({board:id,part,pin});
   a.href=href(d.path+'3d/'+signalPath()+'&'+selection);
   bindContact(a,{id,ref,net,revision:d.revision,label:'Inspect '+ref+' in 3D on '+d.name+', ASIC '+chip.value+' '+line.value});
  }
 }
 function signalTable(){
  const visible=hasSignals(),pair=designs();
  el('signal-comparison').hidden=el('go-signals').hidden=!visible;
  if(!visible)return;
  const direct=keys.includes('direct4k');
  const values=pair.map(d=>d.signals[Number(chip.value)-1][line.value]);
  preview(pair,values,direct);
  const col=i=>values.map(v=>v[i]);
  const onBoard=(pin,i)=>{
   const k=pair[i].start;
   const a=makeLink(pin,parts[k].path+'?find='+encodeURIComponent(pin)+'&list=pins#contacts');
   a.setAttribute('aria-label','Locate '+pin+' on '+parts[k].name+' for '+pair[i].name);return a;
  };
  const layout=(net,i)=>{
   const a=makeLink(net,pair[i].path+'3d/'+signalPath()+'&board='+pair[i].start+'&face=pcb');
   a.setAttribute('aria-label','Show '+net+' in the '+pair[i].name+' layout');return a;
  };
  const changes=el('changed-pins');
  changes.hidden=direct;
  if(!direct){
   const different=[];
   pair[0].signals.forEach((device,index)=>{
    for(const [key,assignment]of Object.entries(device)){
     if(assignment[2]!==pair[1].signals[index][key][2])different.push([index+1,key]);
    }
   });
   const buttons=different.map(([index,key])=>{
    const b=node('button','ASIC '+index+' · '+key);
    b.type='button';b.dataset.mismatch=index+key;
    b.onclick=()=>{chip.value=index;line.value=key;changeSignal()};
    return b;
   });
   const changed=different.length+' of '+pair[0].signals.length*Object.keys(pair[0].signals[0]).length+' lines use different Frontend contacts.';
   if(changes.dataset.pair!==keys.join('-')){
    changes.replaceChildren(node('span',changed),...buttons);changes.dataset.pair=keys.join('-');
   }
   for(const b of changes.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mismatch===chip.value+line.value));
  }
  document.querySelector('.signal-summary').textContent=direct?
    'MC pins refer to the V18 carrier. U1 pins refer to the V29 Frontend FPGA.':
    col(1)[0]===col(1)[1]?'The Frontend assignments for this line match.':'V51 swaps the two DATA1 contacts. The V29 net names follow Headstage B.';
  const factsToShow=[
   [direct?'First board':'Frontend',pair.map(d=>parts[d.start].name+' · '+parts[d.start].rev)],
   [direct?'Controller pin':'FPGA ball',col(1),'pair-pin',onBoard],
   [direct?'Output contact':'Connector',col(2),'pair-pin',onBoard],
   [direct?'First board net':'V29 net',col(0),'pair-pin',layout],
   ['Boards on path',col(3)],
   ['Last ASIC contact',col(4)]
  ];
  facts('pin-facts','Signal contacts',factsToShow);
  el('pin-jumps').replaceChildren(...pair.map((d,i)=>{
   const block=node('div',undefined,'pair-links');
   const three=makeLink('Trace in 3D',d.path+'3d/'+signalPath(),'btn primary');
   const sheet=makeLink('Contact table',d.path+'connections/'+signalPath()+'#signal-route');
   for(const a of [three,sheet])a.setAttribute('aria-label',a.textContent+' for '+d.name+', ASIC '+chip.value+' '+line.value);
   block.append(three,sheet);return block;
  }));
 }
 function describe(){
  el('pair-message').textContent=designs().map(d=>d.name).join(' and ')+
   (hasSignals()?', ASIC '+chip.value+', '+line.value:'')+(diff.checked?', showing differences only':'');
 }
 function changeSignal(){
  signalTable();save();describe();
 }
 function render(saveState=true){
  const pair=designs();
  document.title=pair.map(d=>d.name).join(' vs. ')+' · Neural Hardware';
  sides.forEach((select,i)=>{
   select.value=keys[i];
   const heading=select.parentNode.querySelector('.picked');
   heading.replaceChildren(node('span',pair[i].name),node('span',pair[i].short));
  });
  el('pair-products').replaceChildren(...pair.map(product));
  updatePlates();
  facts('design-facts','Design facts',fields.map((title,n)=>[title,pair.map(s=>s.values[n])]));
  signalTable();inventory();describe();
  if(saveState)save();
 }
 sides.forEach((s,i)=>s.onchange=()=>{
  automatic=true;
  if(s.value===keys[1-i])keys[1-i]=keys[i];
  keys[i]=s.value;render();
 });
 el('swap').onclick=()=>{keys.reverse();render()};
 diff.onchange=()=>render();chip.onchange=line.onchange=changeSignal;
 copy.onclick=async()=>{
  const link=address().href;
  try{
   await navigator.clipboard.writeText(link);copyReset();copy.querySelector('span').textContent='Copied';
   timer=setTimeout(copyReset,2000);
  }catch{
   fallback.hidden=false;
   const field=fallback.querySelector('input');field.value=link;field.focus();field.select();
  }
 };
 render(false);root.hidden=copy.hidden=false;
 if(['#signal-comparison','#compare-parts','#compare'].includes(location.hash)){
  const target=document.querySelector(location.hash);
  requestAnimationFrame(()=>target?.scrollIntoView({behavior:'instant'}));
 }
})();
