import {faceControls,scaleRule} from '../studio/face-controls.mjs?v=5.7';
import {copperControl} from '../studio/copper-control.mjs?v=5.6';
import {makeSignals} from './signals.mjs?v=5';
import {contactBook} from './contacts.mjs?v=5.4';
import {updateAddress} from '../studio/location.mjs?v=5';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const ctx=JSON.parse($('#data').textContent),base=new URL('../../../',location.href);
const part=new Map(ctx.boards.map(b=>[b.key,b]));
const contacts=contactBook(ctx,base);
const addr=p=>new URL(p,base).href;
const el=(tag,label,cls='')=>{
 const node=document.createElement(tag);if(label)node.textContent=label;if(cls)node.className=cls;return node;
};
const icon=name=>document.querySelector(name+' svg').cloneNode(true);
const heading=$('#heading'),intro=$('#sub'),sub= intro.textContent;
const canvas=$('#model'),viewport=$('#viewport'),poster=$('#poster'),image=$('#image'),layout=$('#layout');
const caption=$('#caption'),rail=$('aside'),spacing=$('#spacing'),loading=$('#loading'),card=$('#card');
const embed=window!==window.top&&new URLSearchParams(location.search).has('embed');
document.body.classList.toggle('embed',embed);
let state={},engine,failed=false,expanded=false,notifier,starting=false;
let focusBefore=null,railOffset=0;
const trace=makeSignals(ctx,{part,addr,openState,highlight,layerLink,getState:()=>state});
const views=all('button[data-view]').map(x=>x.dataset.view);
const remap={sites:'head',cable:'link',all:'system'};
const locatorKeys=['part','pin','pad','via','side3d','bare','locate'];
const tips={
 system:'Select a PCB to inspect it. Drag to rotate and scroll or pinch to zoom.',
 host:'XEM8310 on the HDMI Extension Board. Separate the boards to see the three connectors.',
 link:'P3 (J612) to Frontend J3. The dedicated Type D cable carries power and custom signals.',
 head:ctx.key==='three'?'J3 reaches the brain. J4 and J5 reach separate spinal cord sites.':'Select Separate to see the inner and outer boards on both faces.',
 stack:'J1 and J2 on the Frontend mate with J1 and J2 on the proposed V5 LDO.'
};
if(!ctx.tethered){
 tips.system=ctx.key==='wireless'?'Two copies of the chip card sit on opposite faces. The logic board has 22 open connections.':'Select a PCB to inspect it. The XEM8305 module is omitted.';
 tips.head=ctx.key==='direct'?'The LDO and PCB 512 use opposite column numbering at J2.':'The V6 router connects to a pair of ASIC boards on each face.';
 tips.carrier=ctx.key==='direct'?'J1 carries signals. Carrier J2 and LDO J19 form the second, mechanical connection.':'The V18 carrier faces the V6 router at J5 and J6.';
 tips['card-a']='Card A plugs into J2 on the front of the logic board.';
 tips['card-b']='Card B plugs into J3 on the back of the logic board.';
}
function read(){
 const q=new URLSearchParams(location.search);
 const v=q.get('view'),raw=Object.hasOwn(remap,v)?remap[v]:v;
 const route=trace.read(q),view=views.includes(raw)?raw:'system';
 let board=part.has(q.get('board'))?q.get('board'):'';
 if(route.chip&&!trace.rows(route).some(t=>t[0]===board))board='';
 const requested=q.get('face'),faceKey=requested==='front'?'top':requested==='back'?'bottom':requested;
 const face=part.get(board)?.layout&&['top','bottom','pcb'].includes(faceKey)?faceKey:'3d';
 const spread=route.chip&&!q.has('spread')?70:Math.min(100,Math.max(0,parseInt(q.get('spread'),10)||0));
 const target=new URLSearchParams();
 if(face!=='pcb'&&part.get(board)?.layout&&!embed){
  for(const k of locatorKeys)if(q.has(k)&&q.get(k).length<100)target.set(k,q.get(k));
  if(route.chip&&!target.has('part')&&/^[01]$/.test(q.get('endpoint'))){
   const pin=trace.atPin({...route,board},Number(q.get('endpoint')));
   if(pin)for(const [k,v]of pin)target.set(k,v);
  }
 }
 const copper=(face==='top'||face==='bottom')&&!embed&&q.get('copper')==='1';
 const camera=!embed&&['bottom','top'].includes(face)&&q.get('camera')?.length<96?q.get('camera'):'';
 return {view,board,face,spread,copper,camera,labels:q.get('labels')!=='0',...route,pick:target.toString(),keepPose:q.has('pose')};
}
function urlFor(s,frame=embed){
 const u=new URL(location.href);u.search='';u.hash='';
 if(s.view!=='system')u.searchParams.set('view',s.view);
 if(s.board)u.searchParams.set('board',s.board);
 if(s.board&&s.face!=='3d')u.searchParams.set('face',s.face);
 if(s.board&&s.copper&&(s.face==='top'||s.face==='bottom'))u.searchParams.set('copper','1');
 if(s.board&&s.camera&&(s.face==='top'||s.face==='bottom'))u.searchParams.set('camera',s.camera);
 if(s.chip){u.searchParams.set('chip',s.chip);u.searchParams.set('line',s.line)}
 if(s.spread>0||s.chip)u.searchParams.set('spread',s.spread);
 if(!s.labels)u.searchParams.set('labels','0');
 if(s.pick&&s.board&&s.face!=='pcb')for(const [k,v]of new URLSearchParams(s.pick)){
  if(locatorKeys.includes(k))u.searchParams.set(k,v);
 }
 if(frame)u.searchParams.set('embed','1');
 return u.href;
}
function viewLink(){
 const link=new URL(urlFor(state,false));
 const pose=state.face==='3d'&&!waiting&&!failed&&engine?.poseString();
 if(pose)link.searchParams.set('pose',pose);
 return link;
}
function selection(pick){
 photos.release();
 state.pick=pick;state.keepPose=false;
 updateAddress(urlFor(state));
 trace.pins(state,showPin,state.face==='3d'&&!failed&&!waiting&&!embed);
 const board=part.get(state.board);
 if(board){
  layerLink($('#layer-link'),board,state.chip?trace.at(state)[3]:'');
  designLinks();
  standalone(board);
 }
}
function showPin(q){
 if(!failed&&!waiting&&state.board&&state.face==='3d')engine?.showPin(q);
}
function neighbor(d){
 if(!['part','pad'].includes(d.type)||d.type==='pad'&&!d.pad)return;
 const pair=contacts.at(state.board,d.footprint,d.type==='pad'?d.pad:null);
 if(!pair)return;
 // A signal path can constrain which positions are visible. Keep the
 // explicit line selection intact when opening the contact table.
 if(!state.chip&&!failed)pair.jump=()=>openState({board:pair.peer.key,face:'3d',pick:pair.query.toString()},false,true);
 return pair;
}
function origin(q){
 const url=viewLink();
 for(const k of locatorKeys)url.searchParams.delete(k);
 for(const [k,v]of q)url.searchParams.set(k,v);
 return ctx.path+'3d/'+url.search;
}
function layerLink(a,b,net='',section=false,solid=false){
 if(!b?.layout){a.hidden=true;return}
 a.hidden=false;
 const photo=state.face==='bottom'||state.face==='top';
 const reveal=photo&&ctx.probes[b.part]?.surfaceFrame;
 const label=(solid?'Inspect '+net+' in 3D':net?'Inspect '+net+' across layers':section?'Inspect the board section':reveal?'Reveal '+(state.face==='top'?'front':'back')+' copper':'Explore layers')+' · '+b.name+' · '+b.position;
 a.title=label;a.setAttribute('aria-label',label);
 if(embed)a.target='_top';
 const update=()=>{
  const link=new URL(solid?'reference/traces/':'reference/layers/',base),q=link.searchParams;
  q.set('board',b.part);
  if(net)q.set('net',net);
  else if(section)q.set('view','section');
  else if(photo){
   q.set('view','flat');q.set('layer',state.face==='top'?'F.Cu':'B.Cu');
   for(const [key,value]of new URLSearchParams(state.pick))if(['part','pad','pin','via'].includes(key))q.set(key,value);
   if(state.face==='bottom')q.set('flip','1');
   if(reveal)q.set('reveal','48');
   if(reveal&&state.camera)q.set('camera',state.camera);
  }
  q.set('from',ctx.path+'3d/'+viewLink().search);
  a.href=link.href;
 };
 // Snapshot the live orbit when opening the link, including via a context menu.
 a.onpointerdown=a.onfocus=a.oncontextmenu=a.onclick=update;
 update();
}
function tell(text){
 const node=$('#notice');node.textContent=text;clearTimeout(notifier);
 notifier=setTimeout(()=>{node.textContent=''},2450);
}
function highlight(id){
 if(state.board)id='';
 for(const row of all('#list [data-select]'))row.classList.toggle('hl',row.dataset.select===id);
 for(const row of all('#steps [data-step]'))row.classList.toggle('hl',row.dataset.step===id);
 engine?.hover(id);
}
function click(id){
 if(id==='@head')return focusView('head');
 if(id==='@separate')return separate(82);
 if(id==='@pins'||id==='lead'&&state.view==='link'){
  const href=addr('reference/pins/?port=3#cable');
  if(embed)window.top.location.href=href;else location.href=href;
  return;
 }
 if(id==='lead')return focusView('link');
 if(!part.has(id)||state.chip&&!trace.rows(state).some(t=>t[0]===id))return;
 if(embed){window.top.location.href=urlFor({...state,board:id,face:'3d'},false);return}
 if(!state.board){focusBefore=document.activeElement;railOffset=rail.scrollTop}
 highlight('');
 openState({board:id,face:'3d'},!state.board,true);
}
function connectorActions(board,c){
 const row=el('div','','contacts'),locate=el('a','Locate '+c.ref),map=el('a');
 const pair=c.match(),side=el('span',c.side);
 row.dataset.interface=c.number;
 const layer=new URL('reference/layers/',base),q=layer.searchParams;
 q.set('board',board.part);q.set('part',c.ref);
 q.set('layer',c.side==='Front'?'F.Cu':'B.Cu');
 if(c.side==='Back')q.set('flip','1');
 if(ctx.probes[board.part]?.surfaceFrame)q.set('reveal','38');
 q.set('from',ctx.path+'3d/'+new URL(urlFor({...state,board:board.key,face:'3d',pick:''},false)).search);
 locate.href=layer.href;locate.dataset.locate=c.ref;
 locate.setAttribute('aria-label','Locate '+c.ref+' on the '+c.side.toLowerCase()+' of '+board.name);
 locate.onclick=e=>{
  if(failed||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  const p=new URLSearchParams({part:c.ref});
  if(state.face==='3d'&&!waiting){
   showPin(p);canvas.focus({preventScroll:true});
   if(window.scrollY)window.scrollTo({top:0,behavior:'instant'});
  }else openState({face:'3d',pick:p.toString()},false,true);
 };
 const title=c.count+(c.kind==='mechanical'?' positions':c.kind==='cable'?' cable pins':' contacts');
 map.href=pair.url;map.textContent=title;map.className='pair-link';
 map.setAttribute('aria-label','Compare '+title+' between '+board.name+' '+c.ref+' and '+c.peer.name+' '+pair.target);
 map.append(icon('#next'));row.append(locate,side,map);
 return row;
}
function boardCard(board){
 card.replaceChildren();
 const rank=ctx.boards.indexOf(board);
 $('#counter').textContent=(rank+1)+' / '+ctx.boards.length;
 for(const [key,step] of [['previous',-1],['next',1]]){
  const next=ctx.boards[(rank+step+ctx.boards.length)%ctx.boards.length];
  $('#'+key).title=next.name+' · '+next.position;
  $('#'+key).onclick=()=>click(next.key);
 }
 const about=el('div','','about');card.append(about);
 about.append(el('small',board.position),el('h2',board.name),el('p',board.copy));
 const specs=el('dl');
 for(const [label,text] of [[board.part==='xem8310'?'Module':board.part==='pcb512'?'Type':'Revision',board.rev],['Size',board.size],['Copper',board.layers]]){
  if(!text)continue;
  const dd=el('dd',text);
  if(label==='Copper'&&board.layout){
   const a=el('a',text);layerLink(a,board,'',true);a.append(icon('#next'));dd.replaceChildren(a);
  }
  specs.append(el('dt',label),dd);
 }
 about.append(specs);
 const shortcut=trace.shortcut(board);
 if(shortcut){shortcut.prepend(icon('#trace'));shortcut.append(icon('#next'));about.append(shortcut)}
 const mates=el('section');mates.append(el('h3','Connects to'));card.append(mates);
 for(const [key,pins]of board.mates){
  const other=part.get(key),a=el('button');a.dataset.select=key;a.type='button';
  const thumb=el('img');thumb.alt='';thumb.src=addr(other.thumb);
  const label=el('span');label.append(el('strong',other.name),el('small',pins));
  a.append(thumb,label,icon('#next'));a.onclick=()=>click(key);mates.append(a);
  for(const c of contacts.between(board.key,key))mates.append(connectorActions(board,c));
 }
 const resources=el('section');resources.append(el('h3','Explore this board'));card.append(resources);
 const addLink=(title,href,pdf=false)=>{
  if(!href)return;
  const a=el('a',title,'file');a.href=addr(href);a.append(icon('#next'));
  if(pdf){a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',title+' for '+board.name+' (opens in new tab)')}
  resources.append(a);return a;
 };
 addLink('Board details',board.href);
 if(board.layout&&ctx.probes[board.part]?.surfaceFrame)addLink('Inspect board face',board.href+'?face=top&inspect=1').id='standalone-face';
 if(board.layout)addLink('Standalone 3D view',board.href+'?face=3d').id='standalone';
 if(board.layout)addLink('Pins and components',board.href+'#contacts');
 if(board.part==='xem8310'||board.key==='frontend')addLink('First run','reference/first-run/');
 if(board.part==='hdmi')addLink('Locate P3','reference/first-run/#locator');
 addLink('Datasheet PDF',board.pdf,true);
 addLink('Schematic PDF',board.sheet,true);
 addLink('System connections',ctx.path+'connections/');
 const note=board.key==='xem8310'?'Simplified mechanical model. Check the module drawings for mechanical dimensions.':
   board.part==='site-flex'?'The assembly shows an illustrative bend. The individual board opens flat for inspection.':
   'CAD review only. Check the fitted board revision before use.';
 card.append(el('p',note,'fine'));
}
function standalone(board){
 const a=$('#standalone');
 if(!a||!board?.layout||state.chip)return;
 const q=new URLSearchParams({face:'3d'});
 if(state.face!=='pcb')for(const [k,v]of new URLSearchParams(state.pick))q.set(k,v);
 a.href=addr(board.href+'?'+q);
 const view=$('#standalone-face');
 if(view){
  q.set('face',state.face==='bottom'?'bottom':'top');q.set('inspect','1');
  if(state.copper)q.set('copper','1');
  if(state.camera)q.set('camera',state.camera);
  view.href=addr(board.href+'?'+q);
 }
}
function active(button,val){
 button.setAttribute('aria-pressed',String(val));
}
function toolbar(){
 const {board,face,view,spread,labels,chip}=state;
 const view3=face==='3d'&&!failed,canSpread=!board&&(chip||view!=='link');
 $('#tools').hidden=face==='pcb';
 $('#layers').hidden=!canSpread||!view3;
 $('#labelsSet').hidden=!!board||!view3;
 trace.pins(state,showPin,view3&&!waiting&&!embed);
 active($('#spread'),spread>0);
 $('#spread span').textContent=spread>0?'Assemble':'Separate';
 $('#spread').title=spread>0?'Reassemble boards':'Separate boards';
 $('#spread').setAttribute('aria-label',$('#spread').title);
 active($('#labels'),labels);
 $('#labels').title=labels?'Hide labels':'Show labels';
 $('#labels').setAttribute('aria-label',$('#labels').title);
 spacing.value=spread;
 $('#parts').hidden=!!board||!!chip;$('#details').hidden=!board||!!chip;
 $('#perspective').hidden=!!board||!!chip||failed;
 $('#path-mode').hidden=!!board||!chip;
 if(embed)window.parent.postMessage({assemblyView:view,spread},location.origin);
 $('#return').hidden=!board;
 $('#return span').textContent=chip?'Path':'System';
 $('#return').setAttribute('aria-label',chip?'Return to signal path':'Return to assembly');
 $('#surfaces').hidden=!part.get(board)?.layout;
 layerLink($('#layer-link'),part.get(board),chip&&board?trace.at(state)[3]:'');
 for(const t of all('button[data-view]'))active(t,t.dataset.view===view);
 for(const t of all('[data-face]'))if(t.tagName==='BUTTON')active(t,t.dataset.face===face);
 $('.embedded-open').href=urlFor(state,false);
 for(const t of all('#list a'))t.href=urlFor({...state,board:t.dataset.select,face:'3d',pick:''},false);
 standalone(part.get(board));
 designLinks();
}
function designLinks(){
 const {board,face,view,spread,labels,chip}=state;
 // Carry comparable selections between designs. Never interpret a site or card
 // number as a numbered ASIC in another design.
 for(const a of all('[data-design]')){
  const k=a.dataset.design,u=new URL(a.href);
  u.search='';
  if(k===ctx.key){a.href=urlFor(state,false);continue}
  const heads=['a','b','three'],four=['a','b','direct4k'];
  const same=arr=>arr.includes(ctx.key)&&arr.includes(k);
  if((same(heads)&&['host','link','head'].includes(view))||(same(four)&&view==='head'))
   u.searchParams.set('view',view);
  if(chip){
   u.searchParams.set('chip',same(four)?chip:1);
   u.searchParams.set('line',state.line);
  }
  if(spread||chip)u.searchParams.set('spread',spread);
  if(!labels)u.searchParams.set('labels','0');
  if(board&&((same(heads)&&['frontend','xem8310','hdmi'].includes(board))||
     (same(four)&&board.startsWith('j'))||(board==='router'&&same(['b','direct4k'])))){
   u.searchParams.set('board',board);
   if(face!=='3d')u.searchParams.set('face',face);
   if(state.copper)u.searchParams.set('copper','1');
   if(state.camera)u.searchParams.set('camera',state.camera);
   // Outside a path the same physical part retains its pad. In a path the
   // role is shared, while each revision resolves its own actual pin.
   if(state.pick){
    const q=new URLSearchParams(state.pick);
    if(!chip)for(const [field,value]of q)u.searchParams.set(field,value);
    else if(same(four)&&trace.endpoint(state)>=0){
     u.searchParams.set('endpoint',trace.endpoint(state));
     if(q.get('bare')==='0')u.searchParams.set('bare','0');
    }
   }
  }
  a.href=u.href;
 }
}
function status(){
 caption.replaceChildren();
 if(state.face==='pcb'){
  if(state.chip){
   const button=el('button','Fit '+trace.at(state)[1]);
   button.type='button';button.onclick=()=>trace.applyNet(layout.firstChild);
   caption.append(button,document.createTextNode(' · '));
  }
  const a=el('a','Open layout in new tab'),link=new URL(addr(part.get(state.board).layout));
  if(state.chip)link.searchParams.set('net',trace.at(state)[3]);
  a.href=link.href;a.target='_blank';a.rel='noopener';a.append(icon('#expand'));caption.append(a);
  return;
 }
 let text='Drag to pan. Scroll or pinch to zoom.';
 const mobile=innerWidth<=620;
 if(photoProbe)text=mobile?'Tap a part. Drag to pan. Pinch to zoom.':'Select a part or press F to find it. Drag to pan. Scroll to zoom.';
 if(viewport.dataset.copper)text=viewport.dataset.copper+(mobile?' · Tap a pad or via. Pinch to zoom.':' · Select a pad or via. Press C to show parts.');
 if(state.face==='3d'){
  if(failed&&state.chip)text=state.board?'Static board preview. Choose Layout to inspect the net.':'Full assembly preview. Select a board in the signal path to inspect its layout.';
  else if(failed)text='3D unavailable. Use the board list to inspect drawings and layouts.';
  else if(state.chip&&state.board&&!embed)text=mobile?'Tap a pin number to see it on the board.':'Choose a pin to see its position on the board. Drag to rotate or scroll to zoom.';
  else if(state.board&&part.get(state.board)?.layout&&!embed){
   const flat=part.get(state.board).part==='site-flex'?'Flat flex. ':'';
   text=flat+(mobile?'Tap a part. Drag to rotate. Pinch to zoom.':'Select a part or press F to find it. Drag to rotate. Right-drag to pan.');
  }
  else if(state.board)text=mobile?'Drag to rotate. Pinch to zoom.':'Drag to rotate. Scroll or pinch to zoom. Right-drag to pan.';
  else if(state.chip)text='Only boards on this path are shown. Choose Layout to see the assigned net.';
  else if(state.view==='system'&&mobile)text='Tap a board to inspect it. Drag to rotate. Pinch to zoom.';
  else if(state.spread&&state.view!=='link')text='Boards separated for inspection. Spacing is illustrative.';
  else text=tips[state.view];
 }
 caption.textContent=text;
}
let revision=0,waiting=false,initialPose=true,photoProbe=null,overlay=null,saveTimer=0;
function present(prev={},reset=false){
 const ticket=++revision;
 const flipping=photoProbe&&state.board===prev.board&&state.face!==prev.face&&['top','bottom'].includes(state.face);
 const anchor=flipping&&photos.anchor(ctx.probes[part.get(state.board).part].surfaceFrame,Number(prev.face==='bottom'));
 clearTimeout(saveTimer);photos.bind(null);
 photoProbe?.dispose();photoProbe=null;
 overlay?.close();overlay=null;peek.hidden=true;
 ruler.hidden=true;
 poster.removeAttribute('tabindex');poster.removeAttribute('role');
 image.onload=null;
 const {view,board,face}=state,b=part.get(board),photo=face==='top'||face==='bottom';
 const wants=face==='3d'&&!failed,jobs=wants&&engine?.prepare(state);
 const showModel=wants&&!!engine&&!jobs;
 waiting=wants&&!showModel;
 if(waiting||!wants)engine?.detach();
 viewport.setAttribute('aria-busy',String(waiting));
 $('#markers').hidden=waiting;
 $('#leaders').toggleAttribute('hidden',waiting);
 if(waiting){
  document.body.dataset.ready='loading';
  delete canvas.dataset.drawn;
  $('#loading span').textContent='Loading 3D…';
 }

 document.body.dataset.face=face;
 document.body.dataset.board=board;
 document.body.dataset.view=view;
 const signal=state.chip?trace.title(state):'';
 document.body.dataset.trace=signal;
 document.title=(signal?signal+' · ':'')+(b?b.name+' · '+b.position+' · ':'')+ctx.title+' in 3D · Neural Hardware';
 heading.textContent=b?b.name:ctx.title;
 const where=b?b.position+' · '+b.rev+(b.part==='site-flex'&&face==='3d'?' · Flat':''):'';
 intro.textContent=signal?signal+' · '+(b?where:trace.rows(state).length+' boards on this path'):b?where:sub;
 if(board&&!signal&&(prev.board!==board||prev.chip))boardCard(b);
 trace.render(state,prev);
 toolbar();status();
 layout.hidden=face!=='pcb';
 if(face==='pcb'){
  const current=addr(b.layout);
  if(layout.firstChild?.src!==current){
   const frame=el('iframe');frame.title=b.name+' · PCB layout';frame.src=current;frame.allowFullscreen=true;
   layout.replaceChildren(frame);
  }else if(state.chip&&(state.line!==prev.line||state.chip!==prev.chip))trace.applyNet(layout.firstChild);
 }else if(layout.firstChild)layout.replaceChildren();
 poster.hidden=face==='pcb'||!!showModel;
 canvas.hidden=!showModel;
 loading.hidden=!waiting;
 if(!poster.hidden){
  const frame=photo&&ctx.probes[b.part]?.surfaceFrame;
  poster.classList.toggle('registered',!!frame);
  image.onerror=frame?()=>{
   if(revision!==ticket)return;
   image.onerror=null;poster.classList.remove('registered');image.src=addr(b.href+face+'.webp');
  }:null;
  if(frame&&!embed)image.onload=()=>{
   image.onload=null;
   if(ticket===revision&&poster.classList.contains('registered'))mountPhoto(b,face,frame,ticket);
  };
  image.src=addr(frame?'reference/studio/views/'+b.part+'-'+face+'.webp':photo?b.href+face+'.webp':b?b.image:ctx.back);
  image.alt=b?b.name+' · '+(photo?(face==='top'?'front side':'back side'):'CAD preview'):ctx.title+' assembly';
  poster.classList.toggle('move',photo||failed);
  if(frame&&!embed)photos.bind(frame,Number(face==='bottom'));
  if(frame&&anchor)photos.restore(anchor,frame,Number(face==='bottom'));else resetPhoto();
 }
 if(failed)return;
 if(jobs){
  let done=0;
  Promise.all(jobs.map(job=>job.then(()=>{
   if(revision===ticket)$('#loading span').textContent=++done===jobs.length?'Preparing 3D…':'Loading 3D · '+done+' of '+jobs.length;
  }))).then(()=>{
   if(revision===ticket&&!failed)present(state,true);
  }).catch(error=>{if(revision===ticket)fallback(error)});
 }else if(engine){
  engine.update(state,reset);
  if(showModel){
   if(initialPose||state.keepPose){engine.openPose(new URLSearchParams(location.search).get('pose'));initialPose=false;state.keepPose=false}
   requestAnimationFrame(()=>{if(!failed&&revision===ticket)document.body.dataset.ready='1'});
  }
 }else if(wants)start3D();
}
// A detail view is one step in browser history. Closing it consumes that step
// instead of replacing it with a second copy of the assembly. A pasted link has
// no local parents, so closing a detail never navigates away from this page.
const level=s=>s.chip?(s.board?'net':'signal'):(s.board?'board':'assembly');
const parents=()=>history.state?.assembly===location.pathname?history.state.parents:[];
const entry=trail=>({assembly:location.pathname,parents:trail,signalOrigin:state.chip?trace.origin():null});
let returning=null;
function record(old,push){
 const url=urlFor(state);
 if(url===location.href)return;
 const trail=parents();
 if(push&&!embed){
  history.pushState(entry([...trail,level(old)]),'',url);
  return;
 }
 if(!embed&&trail.length&&((old.board&&!state.board)||(old.chip&&!state.chip))){
  const index=trail.lastIndexOf(level(state));
  if(index>=0||level(state)==='assembly'){
   returning={depth:Math.max(0,index)};
   history.go(returning.depth-trail.length);
   return;
  }
 }
 history.replaceState(entry(trail),'',url);
}
function openState(patch,push,jump=false){
 const old=state;
 state={...old,...patch,keepPose:false};
 if(old.board!==state.board||!['top','bottom'].includes(state.face))state.copper=false;
 if(old.board!==state.board||old.face!==state.face||Object.hasOwn(patch,'pick'))state.camera='';
 if(!Object.hasOwn(patch,'pick')&&['board','chip','line','face','view'].some(k=>old[k]!==state[k]))state.pick='';
 record(old,push);
 present(old,old.line===state.line||old.chip!==state.chip||old.board!==state.board);
 if(jump){
  if(!state.chip||!old.chip)rail.scrollTop=0;
  if(window.scrollY)window.scrollTo({top:0,behavior:'instant'});
  if(state.board)$('#return').focus({preventScroll:true});
 }
}
function back(){
 const id=state.board;
 if(!id)return;
 openState({board:'',face:'3d'},false,true);
 if(state.chip){
  $('#steps [data-step="'+id+'"] .step-board')?.focus({preventScroll:true});
  return;
 }
 rail.scrollTop=railOffset;
 const previous=focusBefore?.isConnected&&focusBefore!==document.body?focusBefore:$('#list [data-select="'+id+'"]');
 previous?.focus({preventScroll:true});focusBefore=null;
}
function focusView(view){
 if(view===state.view){reset();return}
 highlight('');
 openState({view,board:'',face:'3d'},false);
}
function toggleLabels(){
 state.labels=!state.labels;updateAddress(urlFor(state));
 toolbar();if(!waiting)engine?.update(state);
}
function separate(value){
 state.spread=value;spacing.value=value;
 updateAddress(urlFor(state));
 toolbar();status();if(!waiting)engine?.update(state);
}
function reset(){
 if(waiting)return;
 if(state.face==='3d'&&engine&&!failed)engine.reset();else resetPhoto();
}

const ruler=el('div','','unit-ruler');
ruler.append(el('span'),el('i'));ruler.hidden=true;
$('#tools').prepend(ruler);
const peek=el('button','','peek-copper');
peek.setAttribute('aria-pressed','false');peek.setAttribute('aria-label','Show copper');
peek.setAttribute('aria-keyshortcuts','C');peek.title='Show copper (C)';peek.hidden=true;
peek.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M7.4 6h5l6 6H22M15.6 18h-5l-6-6H2M4 20h1M18 4h1"/></svg><span>Copper</span>';
peek.onclick=()=>overlay?.toggle(Number(state.face==='bottom'));
$('#tools').append(peek);
const photos=faceControls({image,poster,viewport,enabled:()=>!waiting&&!poster.hidden&&poster.classList.contains('move'),
 changed:code=>{
  if(!photoProbe)return;
  state.camera=code;clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{
   if(!photoProbe)return;
   updateAddress(urlFor(state));photoProbe.refreshLinks();toolbar();
  },210);
 },
 paint:scale=>{
  poster.classList.toggle('pannable',scale>1.00001);
  photoProbe?.draw();overlay?.draw();
 }});
function resetPhoto(){photos.reset()}
function zoom(rate){
 if(waiting)return;
 if(state.face==='3d'&&engine&&!failed)return engine.zoom(rate);
 photos.zoom(rate);
}
async function mountPhoto(b,face,frame,ticket){
 const bridge=ctx.probes[b.part],side=Number(face==='bottom');
 if(frame.width!==image.naturalWidth||frame.height!==image.naturalHeight)return;
 let adapter;
 try{
  const [{makeProbe},{locateOnImage}]=await Promise.all([
   import('../studio/probe.mjs?v=5.7'),import('../studio/face-map.mjs?v=5')
  ]);
  if(ticket!==revision||poster.hidden)return;
  const turn=(side,q)=>openState({face:side?'bottom':'top',pick:q.toString()},false);
  const enter=failed?null:q=>openState({face:'3d',pick:q.toString()},false);
  const fit=item=>{if(revision===ticket)photos.fit(item,frame,side)};
  adapter=locateOnImage({host:viewport,image,frame,side,turn,enter,zoom:fit,
   scale:ppm=>scaleRule(ruler,ppm,ruler.clientWidth-4)});
  adapter.copper=()=>!!viewport.dataset.copper;
  adapter.framing=photos.code;
  poster.tabIndex=0;poster.setAttribute('role','group');
  poster.dataset.vertices=bridge.registration.vertices;
  const assembly={base,bridge,origin,neighbor,viewer:$('#stage'),embed:false,change:q=>selection(q.toString())};
  photoProbe=makeProbe({id:b.part,host:viewport,surface:poster,tools:$('#tools'),assembly,plate:adapter,
    requestDraw:()=>requestAnimationFrame(()=>{if(revision===ticket)photoProbe?.draw()})});
  overlay=copperControl({button:peek,db:bridge,image,host:viewport,fail:tell,changed:on=>{
   if(ticket!==revision)return;
   state.copper=on;
   updateAddress(urlFor(state));photoProbe?.refreshLinks();
   toolbar();status();
  }});
  ruler.hidden=false;peek.hidden=false;photoProbe.draw();
  if(state.copper)overlay.show(side);
  const restored=photos.openCamera(state.camera);
  state.camera=photos.code();
  if(state.pick)photoProbe.loadSelection(new URLSearchParams(state.pick),!restored);
  updateAddress(urlFor(state));toolbar();
  status();
 }catch(err){
  adapter?.dispose();poster.removeAttribute('tabindex');poster.removeAttribute('role');
  console.warn('Drawing inspection unavailable',err?.message);
 }
}
$('#all').onclick=$('#return').onclick=back;
$('#in').onclick=()=>zoom(1.32);
$('#out').onclick=()=>zoom(1/1.32);
$('#reset').onclick=reset;
$('#share').onclick=async()=>{
 const link=viewLink();
 try{await navigator.clipboard.writeText(link.href);tell('Link copied')}
 catch{window.prompt('Copy this link',link.href)}
};
function expand(val){
 expanded=val;
 document.body.classList.toggle('expanded',val);
 const button=$('#expand');button.title=val?'Exit full screen':'Full screen';button.setAttribute('aria-label',button.title);
 button.firstElementChild.firstElementChild.setAttribute('d',val?'M10 4v6H4m10-6v6h6M4 14h6v6m10-6h-6v6':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
}
$('#expand').onclick=()=>expand(!expanded);
$('#labels').onclick=()=>toggleLabels();
$('#spread').onclick=()=>separate(state.spread?0:78);
spacing.addEventListener('input',()=>separate(+spacing.value));
for(const a of all('#list [data-select]')){
 a.onclick=e=>{
  if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return;
  e.preventDefault();click(a.dataset.select);
 };
 for(const evt of ['focus','pointerenter'])a.addEventListener(evt,()=>highlight(a.dataset.select));
 for(const evt of ['blur','pointerleave'])a.addEventListener(evt,()=>highlight(''));
}
for(const b of all('#perspective button'))b.onclick=()=>focusView(b.dataset.view);
for(const b of all('#surfaces button'))b.onclick=()=>openState({face:b.dataset.face},false);
window.addEventListener('popstate',()=>{
 // The close control already rendered the target and restored its camera.
 // Keep any new chip, line or spread chosen while the detail was open.
 const close=returning;returning=null;
 if(close&&parents().length===close.depth){
  history.replaceState(entry(parents()),'',urlFor(state));return;
 }
 const prev=state;state=read();trace.restore(history.state?.signalOrigin);
 present(prev,true);rail.scrollTop=state.board?0:railOffset;
});
const designs=$('#designs');
document.addEventListener('click',e=>{if(designs.open&&!designs.contains(e.target))designs.open=false});
function escape(){
 if(designs.open){designs.open=false;designs.querySelector('summary').focus()}
 else if(expanded)expand(false);
 else if(state.board)back();
 else if(state.chip)trace.close();
 else if(state.view!=='system')focusView('system');
}
window.addEventListener('message',e=>{
 if(e.origin===location.origin&&layout.firstChild?.contentWindow===e.source&&e.data?.type==='native-pcb-key'&&e.data.key==='Escape')escape();
});
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){escape();return}
 if(e.target===spacing||e.target.matches('select,input')||state.face==='pcb')return;
 if(e.key.toLowerCase()==='c'&&!peek.hidden&&!e.repeat){e.preventDefault();peek.click()}
 if(['=','+','-','0'].includes(e.key)){
  e.preventDefault();
  if(e.key==='0')reset();else zoom(e.key==='-'?1/1.32:1.32);
 }
});
window.addEventListener('resize',status);
function fallback(err){
 console.warn('3D preview unavailable',err?.message||'WebGL context unavailable');
 failed=true;document.body.dataset.ready='fallback';
 $('#leaders').replaceChildren();$('#markers').replaceChildren();present(state);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
async function start3D(){
 if(starting||failed||engine)return;
 starting=true;
try{
 const {create}=await import('./scene.mjs?v=5.7');
 engine=create(ctx,{canvas,viewport,hover:highlight,click,selection,origin,neighbor,base,embed,tools:$('#tools'),viewer:$('#stage')});
 if(!failed&&state.face==='3d')present(state,true);
}catch(err){fallback(err)}
}
state=read();present();
