import {cleanNum as f,mm,number} from '../layers/vectors.mjs?v=5';
export const $=s=>document.querySelector(s);
export const all=s=>Array.from(document.querySelectorAll(s));
export const el=(tag,cls='',v)=>{
 const node=document.createElement(tag);node.className=cls;
 if(v!=null)node.textContent=v;
 if(tag==='button')node.type='button';
 return node;
};
export const label=(...s)=>s.filter(Boolean).join(' · ');
export const count=(n,what,plural=what+'s')=>number(n)+' '+(n===1?what:plural);
export const span=h=>'L'+(h.first+1)+'–L'+(h.last+1);
const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>';
const drill=h=>h.w===h.h?'Ø '+f(h.w)+' mm':f(h.w)+' × '+f(h.h)+' mm';
const title=(b,row)=>b.aliases[row.key]!==row.key?b.aliases[row.key]:row.key;
const hint=(node,message)=>{node.title=message;node.setAttribute('aria-label',message)};
const heading=(caption,n)=>{
 const h=el('h2','trace-section-title',caption);if(n!=null)h.append(el('span','',number(n)));return h;
};
const route=(text,url,cls='')=>{
 const a=el('a',cls,text);a.href=url;a.insertAdjacentHTML('beforeend',arrow);return a;
};
const row=(main,sub,value,go,cls='')=>{
 const b=el('button','trace-row '+cls),name=el('div','trace-row-name');
 name.append(el('b','',main));
 if(sub)name.append(el('small','',sub));
 b.append(name);
 if(value)b.append(el('span','trace-row-value',value));
 b.insertAdjacentHTML('beforeend',arrow);
 b.onclick=go;
 hint(b,label(main,sub,value));return b;
};
export function library(list,open){
 const area=$('#trace-choices'),dialog=$('#trace-library'),input=$('#board-find');
 function update(){
  const q=input.value.toLowerCase().trim().split(/\s+/);
  area.replaceChildren();let previous;
  for(const [key,b]of Object.entries(list)){
   const name=[key,b.name,b.group,b.revision,b.status].join(' ').toLowerCase();
   if(!q.every(v=>name.includes(v)))continue;
   if(previous!==b.group){area.append(heading(b.group));previous=b.group}
   const button=row(b.name,b.revision,'',()=>{dialog.close();open(key)});
   button.dataset.board=key;area.append(button);
  }
  if(!area.firstElementChild)area.append(el('p','trace-empty','No boards found.'));
  area.scrollTop=0;
 }
 $('#switch').disabled=false;
 $('#switch').onclick=()=>{input.value='';update();dialog.showModal();input.focus()};
 input.oninput=update;
 input.onkeydown=e=>{if(e.key==='Enter')area.querySelector('button')?.click()};
}
export function notes(book,data){
 const box=$('#notes-copy'),{board}=data;
 const item=(title,copy)=>{
  const block=el('div');block.append(el('h3','',title),el('p','',copy));box.append(block);
 };
 box.replaceChildren();
 item(label(board.name,board.revision),'The view includes the saved pad shapes, track widths, flashed via lands and filled copper regions for one named net. It preserves gaps and disconnected pieces. A net name alone cannot establish continuity.');
 if(board.key==='radio-logic')item('Open connections','This logic board revision has 22 open connections. The display shows saved geometry only.');
 if(board.stack){
  const t=board.stack.layers.reduce((s,r)=>s+r.t,0);
  const note=board.stack.layers.some(r=>/placeholder|provisional|confirm with|trial/i.test(r.material))?' Some material entries are provisional.':'';
  item('Depth and spacing','At zero separation, the copper faces use the saved stack depths. The full stack including masks is '+f(mm(t),6)+' mm. Separating the layers adds display space between successive copper planes.'+note);
 }else item('Layer order only','These drawings have no saved material thicknesses. Copper is shown as a set of flat surfaces with illustrative spacing.');
 item('Drills','The open surfaces mark nominal bores, including slots. Plating thickness, taper and via fill are unspecified. The curved display mesh uses a '+f(book.config.chordNm/1000)+' µm chord tolerance before coordinate rounding.');
 item('Dimensions','The scale bar applies in the screen plane. The track total adds every saved segment centerline, including branches. It excludes pads, regions and vertical distances. Use the layer viewer for a measurement between two locations.');
 item('Controls','Drag to rotate. Right-drag or use two fingers to pan. Scroll or pinch to zoom. Use the arrow keys to rotate, + or − to zoom, and Home to fit the current view.');
 const a=route('Open this board','../'+board.key+'/');box.append(a);
 $('#trace-notes').showModal();
}
export function details(book,data,state,{choose,selectLayer,showNet,flat}){
 const {net,board,counts,pads,holes}=data;
 const root=$('#trace-cards'),panel=$('#profile-intro'),items=$('#trace-items');
 const input=$('#net-find'),filter=$('.trace-find');
 const fast=book.index.named.map(n=>{
  const contacts=n.pads.map(i=>{const p=book.raw.pads[i];return book.index.byPart[p[0]].ref+'.'+p[1]});
  return {n,contacts,terms:(n.name+' '+contacts.join(' ')).toLowerCase()};
 });
 const vias=holes.filter(h=>h.kind==='via');
 const status=board.key==='radio-logic'?'22 open connections on this logic PCB.':null;
 const stat=(term,v)=>{
  const section=el('div');section.append(el('dt','',term),el('dd','',v));return section;
 };
 function summary(){
  panel.replaceChildren();
  const facts=el('dl','trace-facts');
  if(state.tab==='path'){
   const heading=el('h2','trace-summary',net.tracks.length?f(data.total,4)+' mm':data.rows.some(r=>counts[r.layer].fills)?'Filled copper':'No tracks');
   if(net.tracks.length)heading.append(el('small','','Sum of track lengths in XY'));
   panel.append(heading);
   facts.append(stat('Track segments',number(net.tracks.length)),stat('Vias',number(net.vias.length)),stat('Copper layers',data.rows.length+' of '+counts.length));
   panel.append(facts);
   if(pads.length===2&&(pads[0].x!==pads[1].x||pads[0].y!==pads[1].y)){
    const cut=route('Cross section between pads',flat({measure:pads.map(p=>p.key).join('~'),cut:1}),'trace-cut-link');
    cut.title='Straight section through the two pad centers';panel.append(cut);
   }else panel.append(route('Inspect net on PCB',flat({net:net.name}),'trace-cut-link'));
  }else if(state.tab==='layers'){
   const t=board.stack?.layers.reduce((sum,r)=>sum+r.t,0);
   panel.append(el('h2','trace-summary',count(counts.length,'copper layer')));
   if(t)facts.append(stat('Stack with masks',f(mm(t),6)+' mm'));
   else facts.append(stat('Thickness','Unspecified'));
   facts.append(stat('With this net',String(data.rows.length)));
   panel.append(facts,route('Open material stack',flat({view:'section'}),'trace-cut-link'));
  }else{
   panel.append(el('h2','trace-summary',count(book.index.named.length,'net')));
  }
  if(status)panel.append(el('p','trace-warning',status));
 }
 function mark(){
  for(const r of items.querySelectorAll('button')){
   const active=state.tab==='path'?state.target?.key===r.dataset.id:state.tab==='layers'?state.active===+r.dataset.layer:net.i===+r.dataset.net;
   r.setAttribute('aria-pressed',String(active));
  }
 }
 function path(){
  items.replaceChildren();
  if(pads.length)items.append(heading('Pads',pads.length));
  for(const p of pads){
   const face=p.mask&1?p.mask>>(counts.length-1)&1?'Through':'Front':'Back';
   const button=row(p.label,f(p.x,6)+', '+f(p.y,6)+' mm',face,()=>choose(p));
   button.dataset.id=p.key;items.append(button);
  }
  if(vias.length)items.append(heading('Vias',vias.length));
  for(const v of vias){
   const button=row(v.label,label(v.type,drill(v)),span(v),()=>choose(v));
   button.dataset.id=v.key;items.append(button);
  }
  if(!items.childElementCount)items.append(el('p','trace-empty','No pads or vias on this net.'));
  else items.append(el('p','trace-footnote','Positions use the upper-left corner of the board extent, viewed from the front. The list follows CAD references.'));
 }
 function stack(){
  items.replaceChildren(heading('Front to back'));
  for(const c of counts){
   const has=c.area>0;
   const kind=!has&&c.spans?'Drill span only':has?[c.tracks&&count(c.tracks,'track'),c.pads&&count(c.pads,'pad'),c.lands&&count(c.lands,'land'),c.fills&&count(c.fills,'fill')].filter(Boolean).join(' · ')||'Copper':'No copper from this net';
   const button=row(title(board,c),kind,c.t?f(c.t*1000,3)+' µm':'',()=>selectLayer(c.i),'trace-stack-row');
   button.prepend(el('i','','L'+(c.i+1)));button.dataset.layer=c.i;
   if(!has)button.classList.add('quiet');
   button.disabled=!has&&!c.spans;
   items.append(button);
  }
  items.append(el('p','trace-footnote','Select a row to emphasize a copper plane. A via can cross a layer that has no land at the drill.'));
 }
 function nets(){
  items.replaceChildren();
  const q=input.value.trim().toLowerCase(),terms=q.split(/\s+/);
  const picks=fast.filter(v=>terms.every(t=>v.terms.includes(t))).map(v=>{
   const key=v.n.name.toLowerCase();
   return {...v,rank:key===q?0:v.contacts.some(c=>c.toLowerCase()===q)?1:key.startsWith(q)?2:3};
  }).sort((a,b)=>a.rank-b.rank);
  if(q)items.append(heading('Results',picks.length));
  if(!picks.length)items.append(el('p','trace-empty','No net or contact matches this search.'));
  for(const {n,contacts}of picks){
   const sub=contacts.length>3?label(count(n.pads.length,'pad'),count(n.vias.length,'via')):contacts.join(' · ');
   const button=row(n.name,sub,'',()=>showNet(n.i));
   button.dataset.net=n.i;items.append(button);
  }
  mark();
 }
 function show(tab,reset=true){
  state.tab=tab;
  all('.trace-tabs [data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
  filter.hidden=tab!=='nets';
  if(reset)root.scrollTop=0;
  summary();
  if(tab==='path')path();else if(tab==='layers')stack();else nets();
  mark();
 }
 input.value='';
 input.oninput=nets;
 input.onkeydown=e=>{
  const choice=items.querySelector('button');
  if(e.key==='Enter')choice?.click();
  if(e.key==='ArrowDown'){choice?.focus();e.preventDefault()}
 };
 return {show,mark};
}
