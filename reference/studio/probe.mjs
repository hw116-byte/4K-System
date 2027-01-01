import {boardIndex} from './probe-data.mjs?v=5';
import {updateAddress} from './location.mjs?v=5';
import {projectedPick} from './face-map.mjs?v=5';
const two=(...values)=>values.filter(Boolean).join(' · ');
const clearKeys=['part','pad','pin','via','side3d','bare','locate'];
const create=(tag,cls,text)=>{
 const e=document.createElement(tag);if(cls)e.className=cls;
 if(text!=null)e.textContent=text;
 if(tag==='button')e.type='button';return e;
};
function button(label,glyph,cls){
 const b=create('button',cls);
 b.setAttribute('aria-label',label);b.title=label;
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+glyph+'</svg>';
 return b;
}
const x='<path d="M6 6l12 12M18 6 6 18"/>';
const cross='<circle cx="12" cy="12" r="7.35"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m10 7h-3m-7 10v-3M2 12h3"/>';
export function makeProbe({T,host,id,root,camera,surface,tools,inspect,requestDraw,bare,assembly=null,plate=null}){
 const V=(...values)=>new T.Vector3(...values);
 const bridge=assembly?.bridge||JSON.parse(document.getElementById('board-bridge').textContent);
 const {registration}=bridge;
 if(!registration||bridge.key!==id||registration.vertices!==+surface.dataset.vertices)throw Error('Different board registration');
 const stage=host.parentElement,viewer=assembly?.viewer||stage.closest('.viewer');
 const help=viewer.querySelector('#cap'),base=assembly?.base||new URL(document.body.dataset.base||'./',location.href);
 const shortcuts=surface.getAttribute('aria-keyshortcuts')||'',description=surface.getAttribute('aria-label')||'';
 const control=button('Find a component or pad',cross,'unit-locate');
 control.append(create('span','','Locate'));control.setAttribute('aria-expanded','false');
 const marker=create('div','unit-marker');marker.setAttribute('aria-hidden','true');
 const panel=create('div','unit-search');panel.id=plate?'unit-image-search':'unit-search';panel.setAttribute('role','search');
 panel.setAttribute('aria-label',plate?'Locate on the board':'Locate in the 3D model');control.setAttribute('aria-controls',panel.id);
 const header=create('div','unit-query'),field=create('input'),close=button('Close search',x,'unit-close-button');
 field.type='search';field.autocomplete='off';field.spellcheck=false;field.placeholder='Part, pin or net';field.setAttribute('aria-label','Component, pin or net');
 field.setAttribute('autocapitalize','off');field.enterKeyHint='search';
 const status=create('p','unit-status');status.setAttribute('role','status');
 const results=create('div','unit-results');
 header.append(field,close);panel.append(header,status,results);
 const summary=create('div','unit-summary'),label=create('div','unit-key'),text=create('div','unit-detail');
 const head=create('strong'),value=create('span'),section=create('a','unit-stack');
 label.append(head,value,section);
 const extra=create('div','unit-extra'),actions=create('div','unit-actions');
 const focus=create('button','unit-focus','Focus'),pads=create('button','','Pads'),map=create('a','unit-sheet','Layers'),net=create('a','unit-trace','Net');
 const copper=create('a','unit-copper','3D copper');
 const cancel=button('Clear selection',x,'unit-close-button'),show=create('button','unit-bare');
 const below=create('button','unit-under');
 if(plate){
  below.hidden=true;label.append(below);summary.classList.add('unit-on-image');
  show.className='unit-view3d';show.textContent='View in 3D';show.hidden=!plate.enter;
 }
 const statusText=create('div','unit-line');
 text.append(label,extra);text.setAttribute('aria-live','polite');text.setAttribute('aria-atomic','true');
 statusText.append(text,cancel);actions.append(focus,show,pads,map,net,copper);
 const match=create('a','unit-match'),through=create('button','unit-across');
 if(assembly?.neighbor){
  label.append(match);actions.append(through);
  match.hidden=through.hidden=true;
 }
 function showContact(d){
  if(!assembly?.neighbor)return;
  const pair=assembly.neighbor(d);
  match.hidden=!pair;through.hidden=!pair?.jump;
  match.removeAttribute('href');through.onclick=null;
  if(!pair)return;
  const text=pair.peer.name+' '+pair.target+' · '+pair.peer.position+' · '+pair.side;
  match.href=pair.url;
  const title=pair.kind==='mechanical'?'Compare positions':pair.kind==='cable'?'Cable pins':'Match pins';
  match.setAttribute('aria-label',title+' · '+pair.local+' and '+text);
  match.title=pair.local+' ↔ '+text;
  match.textContent=title;
  match.append(document.querySelector('#next svg').cloneNode(true));
  if(!pair.jump)return;
  through.title='Locate '+text;
  through.setAttribute('aria-label',through.title);
  through.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h17l-4-4m5 12H4l4 4"/></svg>';
  through.append(document.createTextNode('View '+pair.target));
  through.onclick=pair.jump;
 }
 summary.append(statusText,actions);
 const message=create('div','unit-hint');message.setAttribute('role','status');
 for(const el of [panel,marker,summary,message])el.hidden=true;
 host.append(marker,message,panel);(plate?.summaryAfter||(assembly?tools:stage)).after(summary);tools.append(control);
 let book,reading,last=0,notice,placed=null,choice=null,placeSide=null,start=null,waiting=false;
 let disposed=false,bareNow=false;
 function unmount(value){
  if(plate)return;
  if(bareNow!==value)bare(value,registration.surface);
  bareNow=value;
  show.textContent=value?'Show parts':'Hide parts';
  show.setAttribute('aria-pressed',String(value));
  show.hidden=choice?.type==='part'||choice?.type==='pin';
 }
 const ray=plate?null:new T.Raycaster();
 const available=()=>!disposed&&!host.hidden&&!surface.hidden&&host.clientWidth>0;
 function report(t){
  clearTimeout(notice);message.textContent=t;message.hidden=false;
  notice=setTimeout(()=>{message.hidden=true},3100);
 }
 async function load(){
  if(!reading){
   reading=boardIndex(id,bridge).then(data=>{book=data;return book}).catch(e=>{reading=null;throw e});
  }
  return reading;
 }
 function run(fn){
  const token=++last;
  if(book){fn(book);return}
  waiting=true;surface.setAttribute('aria-busy','true');
  load().then(v=>{
   if(token===last&&available())fn(v);
  }).catch(()=>{
   if(token===last&&available()){
    if(!panel.hidden)status.textContent='Layout unavailable. Close search and reopen it to retry.';
    else report('Couldn’t read the layout. Select the part to retry.');
   }
  }).finally(()=>{
   if(token===last){waiting=false;surface.removeAttribute('aria-busy')}
  });
 }
 const world=()=>root.localToWorld(placed.clone());
 function facing(){
  const cameraDir=camera.getWorldDirection(V());
  return -cameraDir.dot(V(0,1,0).transformDirection(root.matrixWorld));
 }
 function draw(){
  if(plate&&available())plate.measure();
  if(!placed||!available()||!panel.hidden){marker.hidden=true;plate?.hide();return}
  if(plate){
   plate.draw(marker,choice);
   focus.textContent=marker.hidden?'Recenter':'Focus';
   return;
  }
  const p=world().project(camera),side=(choice.side?-1:1)*facing();
  const bottom=Math.min(host.clientHeight,tools.getBoundingClientRect().top-surface.getBoundingClientRect().top);
  const x=(p.x+1)*host.clientWidth/2,y=(1-p.y)*host.clientHeight/2;
  marker.hidden=side<.035||x<0||x>host.clientWidth||y<0||y>bottom-3||Math.abs(p.z)>1;
  if(!marker.hidden){marker.style.left=x+'px';marker.style.top=y+'px'}
  focus.textContent=side<.035?'Show '+choice.sideName.toLowerCase():marker.hidden?'Recenter':'Focus';
 }
 function selectionParams(d){
  const q=new URLSearchParams();
  if(d){
   for(const [k,v]of d.q)q.set(k,v);
   if(registeredSide(d)!==d.side)q.set('side3d',d.side?'back':'front');
   if(!plate&&bareNow!==(d.type==='pad'||d.type==='via'))q.set('bare',bareNow?'1':'0');
  }
  return q;
 }
 function setParam(d){
  const q=selectionParams(d);
  if(assembly){assembly.change(q);return}
  const url=new URL(location.href);
  for(const name of clearKeys)url.searchParams.delete(name);
  if(d)url.searchParams.set('face','3d');
  for(const [k,v]of q)url.searchParams.set(k,v);
  updateAddress(url);
 }
 function registeredSide(d){return book.description(d.sel).side}
 function dismiss(back=false){
  last++;waiting=false;surface.removeAttribute('aria-busy');
  panel.hidden=true;control.setAttribute('aria-expanded','false');
  results.replaceChildren();requestDraw();
  if(back)control.focus({preventScroll:true});
 }
 function clear(){
  unmount(false);
  dismiss(false);placed=null;choice=null;marker.hidden=true;summary.hidden=true;plate?.hide();
  message.hidden=true;viewer.classList.remove('unit-selected');
  summary.removeAttribute('data-type');summary.removeAttribute('data-index');
  setParam(null);requestDraw();
 }
 function toLayers(d,trace=false,through=false,solid=false){
  const dest=new URL(solid?'reference/traces/':'reference/layers/',base),q=dest.searchParams;
  const origin=new URLSearchParams({face:'3d'});
  for(const [k,v]of selectionParams(d))origin.set(k,v);
  q.set('board',id);
  if(!solid)q.set('view',!trace&&d.type==='via'?'section':'flat');
  if(solid){
   q.set('net',d.net);
   if(d.type==='pad'||d.type==='via')q.set('at',(d.type==='via'?'v':'p')+d.i);
  }else if(through){
   const long=d.stack.reduce((best,v)=>v.via[4]-v.via[3]>best.via[4]-best.via[3]?v:best);
   q.set('view','section');q.set('via',long.i);
  }else if(trace)q.set('net',d.net);
  else{
   q.set('layer',d.layer);
   if(d.side)q.set('flip','1');
   if(bridge.surfaceFrame&&['part','pad'].includes(d.type))q.set('reveal','38');
   const framing=plate?.framing?.();
   if(framing&&q.has('reveal'))q.set('camera',framing);
   for(const [k,v]of d.q)q.set(k,v);
  }
  q.set('from',assembly?assembly.origin(selectionParams(d)):'reference/'+id+'/?'+origin);
  return dest.href;
 }
 function center(){
  if(!choice||!placed)return;
  if(plate){plate.center(choice);return}
  const s=choice.span;
  inspect(placed,choice.side,id==='site-flex'?[s[1],s[0]]:s);
 }
 function select(d,zoom=false,focusSurface=false,hide=d.type==='pad'||d.type==='via',under=null){
  if(plate&&plate.side!==d.side){
   plate.turn(d.side,selectionParams(d));return;
  }
  dismiss();message.hidden=true;
  choice=d;unmount(hide);
  placed=plate?d.xy:V(registration.xz[0]+d.xy[0],registration.faces[d.side],registration.xz[1]+d.xy[1]);
  if(plate){
   below.hidden=!under;below.onclick=null;
   if(under){
    const item=book.description(under,plate.side);
    below.textContent=(item.type==='pad'?'Pad ':'')+item.title;
    below.title='Inspect '+item.title+' at the selected point';
    below.onclick=()=>select(item,true,true);
   }
  }
  head.textContent=d.title;value.textContent=d.sub;
  head.title=d.title;value.title=two(d.sub,d.info);
  section.hidden=d.type!=='pad'||!d.stack.length;
  if(!section.hidden){
   section.href=toLayers(d,false,true);
   section.textContent=d.stack.length===1?'Via section':d.stack.length+' vias';
   section.title='See the via cross section at '+d.title;
  }else section.removeAttribute('href');
  const pos=d.xy.map(n=>Number(n.toFixed(6))).join(',\u00a0')+'\u00a0mm';
  const position=two(d.sideName,'Projected '+d.note.toLowerCase(),pos);
  const detail=two(d.model,d.flags);
  extra.textContent=position;
  if(detail){
   const statement=create('span','unit-disclosure',detail);
   if(d.flags.includes('Do not populate'))statement.classList.add('unit-dnp');
   extra.append(statement);
  }
  summary.dataset.type=d.type;summary.dataset.index=d.i;summary.dataset.side=d.sideName;
  summary.dataset.position=d.xy.join(',');summary.dataset.ref=d.title;
  map.href=toLayers(d);map.textContent=d.type==='part'?'Footprint':d.type==='via'?'Cross section':d.note==='Hole center'?'Hole detail':'Pad map';
  if(d.net){net.href=toLayers(d,true);net.hidden=false;net.title='Follow '+d.net;net.textContent='Follow net'}
  else{net.hidden=true;net.removeAttribute('href')}
  copper.hidden=!d.net;
  if(d.net){copper.href=toLayers(d,false,false,true);copper.title='Inspect '+d.net+' in 3D'}
  else copper.removeAttribute('href');
  pads.hidden=!d.pads.length||!['part','pin'].includes(d.type);
  pads.textContent='Pads ('+d.pads.length+')';
  showContact(d);
  summary.hidden=false;viewer.classList.add('unit-selected');setParam(d);
  if(zoom)center();
  if(assembly)refreshLinks();
  draw();requestDraw();
  if(focusSurface)surface.focus({preventScroll:true});
 }
 function list(items,intro=''){
  results.replaceChildren();results.scrollTop=0;
  let n=0;
  const add=()=>{
   const end=Math.min(items.length,n+40);
   for(;n<end;n++){
    const s=items[n].sel||items[n],d=book.description(s,placeSide);
    const b=create('button','unit-row'),name=create('strong','',d.title);
    const detail=create('span','',two(d.flags,d.sub,d.model)),side=create('small','',d.sideName);
    b.title=two(d.title,d.sub,d.extra,d.info,d.model);
    b.dataset.index=s.i;b.dataset.type=s.type;
    b.append(name,detail,side);b.onclick=()=>select(d,true,true);results.append(b);
   }
   if(n<items.length){
    const more=create('button','unit-more','Show more');
    more.onclick=()=>{const pos=n;more.remove();add();results.children[pos]?.focus()};results.append(more);
   }
  };
  add();
  status.textContent=!items.length?'No matches. Try a reference or pad number.':intro||items.length.toLocaleString('en-US')+(items.length===1?' result':' results');
 }
 function refresh(){
  placeSide=null;
  run(data=>{list(data.search(field.value),!field.value?'Components and connectors':'')});
 }
 function open(items=null,prompt='',side=null){
  message.hidden=true;marker.hidden=true;plate?.hide();
  if(panel.hidden){panel.hidden=false;control.setAttribute('aria-expanded','true')}
  field.value='';results.replaceChildren();status.textContent='Reading layout…';placeSide=side;
  if(items){list(items,prompt);results.querySelector('button')?.focus({preventScroll:true})}
  else{refresh();field.focus({preventScroll:true})}
 }
 const hit=e=>{
  if(plate){
   const point=plate.hit(e);
   if(!point)return;
   run(v=>{
    const copper=plate.copper?.();
    const contact=copper&&v.index.pick(point,Infinity,plate.side?'B.Cu':'F.Cu',true);
    if(contact){select(v.description(contact,plate.side));return}
    if(copper){clear();report('Select a pad or via, or use Locate to search.');return}
    const {choices,under}=projectedPick(v,point,plate.side);
    if(choices.length===1)select(v.description(choices[0],plate.side),false,false,false,under);
    else if(choices.length)open(choices,'Overlapping items. Choose a reference.',plate.side);
    else{clear();report('No pad or footprint here. Use Locate to search.')}
   });
   return;
  }
  const {left,top,width,height}=surface.getBoundingClientRect();
  if(!width||!height)return;
  const ndc=new T.Vector2(2*(e.clientX-left)/width-1,1-2*(e.clientY-top)/height);
  ray.setFromCamera(ndc,camera);
  const first=ray.intersectObjects(root.children.filter(o=>o.visible),false)[0];
  if(!first){clear();return}
  const local=root.worldToLocal(first.point.clone()),side=Number(facing()<0),group=first.object.userData.batch;
  run(v=>{
   const r=v.pick(local,group,side);
   if(r.choices.length===1)select(v.description(r.choices[0],r.side));
   else if(r.choices.length)open(r.choices,'Overlapping footprints. Choose a reference.',r.side);
   else{clear();report('No footprint at this point. Use Locate to search.')}
  });
 };
 control.onclick=()=>panel.hidden?open():dismiss(true);
 focus.onclick=center;cancel.onclick=()=>{clear();control.focus({preventScroll:true})};
 function refreshLinks(){
  if(!choice)return;
  map.href=toLayers(choice);if(choice.net)net.href=toLayers(choice,true);
  if(choice.net)copper.href=toLayers(choice,false,false,true);
  if(!section.hidden)section.href=toLayers(choice,false,true);
 }
 if(assembly)for(const link of [section,map,net,copper]){
  if(assembly.embed)link.target='_top';
  link.onpointerdown=link.onfocus=link.oncontextmenu=link.onclick=refreshLinks;
 }
 show.onclick=()=>{if(choice){
  if(plate){plate.enter?.(selectionParams(choice));return}
  unmount(!bareNow);setParam(choice);refreshLinks();
 }};
 pads.onclick=()=>{if(choice)open(choice.pads.map(i=>({type:'pad',i})),'Pads on '+choice.title,choice.side)};
 close.onclick=()=>dismiss(true);field.addEventListener('input',refresh);
 panel.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Enter'&&e.target===field){
   e.preventDefault();results.querySelector('button')?.click();return;
  }
  if(!['ArrowDown','ArrowUp'].includes(e.key))return;
  const options=[...results.querySelectorAll('button')],n=options.indexOf(e.target);
  if(!options.length)return;
  e.preventDefault();
  if(e.key==='ArrowDown')options[n+1<options.length?n+1:0].focus();
  else if(n===0)field.focus({preventScroll:true});
  else options[n<0?options.length-1:n-1].focus();
 });
 const down=e=>{
  if(e.button!==0||!e.isPrimary||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey){start=null;return}
  start={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 const move=e=>{if(start&&(start.id!==e.pointerId||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5))start=null};
 const up=e=>{
  move(e);if(!start)return;
  start=null;if(!panel.hidden){dismiss(true);return}hit(e);
 };
 const stop=()=>{start=null};
 const keys=e=>{
  if(host.hidden||e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
   if(!panel.hidden){e.preventDefault();dismiss(true)}
   else if(choice||waiting){e.preventDefault();clear();control.focus({preventScroll:true})}
  }else if((e.target===surface||assembly&&e.target===document.body)&&e.key.toLowerCase()==='f'){e.preventDefault();open()}
 };
 // A pointer press on a toolbar button can leave WebKit focus on the
 // document. Clear the current selection before backing out of the board.
 const pageKeys=e=>{if(e.target===document.body)keys(e)};
 const reset=()=>{if(!panel.hidden||choice||waiting)clear()};
 surface.addEventListener('pointerdown',down);surface.addEventListener('pointermove',move);
 surface.addEventListener('pointerup',up);surface.addEventListener('pointercancel',stop);
 host.addEventListener('model-deactivate',reset);
 viewer.addEventListener('keydown',keys);
 if(assembly)document.addEventListener('keydown',pageKeys);
 surface.dataset.probe='ready';surface.setAttribute('aria-keyshortcuts',(shortcuts+' F').trim());
 surface.setAttribute('aria-label',(plate?'Select a footprint, pad or via. Drag to pan. Scroll or pinch to zoom.':assembly?'Select a part on the board. Drag or press the arrow keys to rotate. Scroll or pinch to zoom.':description)+' Press F to find a component or pad.');
 if(!host.hidden&&help)help.textContent='Select a part · Drag to turn · Pinch or scroll to zoom';
 function loadSelection(q,zoom=true){
  if(q.get('locate')==='1'){setParam(null);open();return}
  if(!['part','pad','via'].some(k=>q.has(k)))return;
  run(data=>{
   const v=data.index.resolve(q);
   if(!v||v.type==='net'){report('That reference was not found.');return}
   const side=q.has('side3d')?Number(q.get('side3d')==='back'):plate?.side??null;
   const override=['via','pad'].includes(v.type)&&q.has('bare')?q.get('bare')==='1':undefined;
   select(data.description(v,side),zoom,false,override);
  });
 }
 const q=new URL(location.href).searchParams;
 if(!assembly&&q.get('face')==='3d')loadSelection(q);
 return {draw,clear,loadSelection,refreshLinks,focus:()=>{if(!panel.hidden)field.focus({preventScroll:true});else control.focus({preventScroll:true})},dispose(){
  disposed=true;last++;clearTimeout(notice);
  plate?.dispose();
  if(bareNow)unmount(false);
  viewer.classList.remove('unit-selected');
  delete surface.dataset.probe;surface.removeAttribute('aria-busy');
  surface.setAttribute('aria-keyshortcuts',shortcuts);surface.setAttribute('aria-label',description);
  viewer.removeEventListener('keydown',keys);host.removeEventListener('model-deactivate',reset);
  document.removeEventListener('keydown',pageKeys);
  surface.removeEventListener('pointerdown',down);surface.removeEventListener('pointermove',move);
  surface.removeEventListener('pointerup',up);surface.removeEventListener('pointercancel',stop);
  for(const node of [control,marker,panel,summary,message])node.remove();
 }};
}
