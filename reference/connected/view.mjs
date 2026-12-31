const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const ctx=JSON.parse($('#data').textContent),base=new URL('../../../',location.href);
const part=new Map(ctx.boards.map(b=>[b.key,b]));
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
let state={},engine,failed=false,expanded=false,notifier;
let focusBefore=null,railOffset=0;
const views=all('[data-view]').map(x=>x.dataset.view);
const remap={sites:'head',cable:'link',all:'system'};
const tips={
 system:'Select a PCB to inspect it. Drag to rotate and scroll or pinch to zoom.',
 host:'XEM8310 on the HDMI Extension Board. Separate the boards to see the three connectors.',
 link:'P3 (J612) to Frontend J3. The dedicated Type D cable carries power and custom signals.',
 head:ctx.key==='three'?'J3 reaches the brain. J4 and J5 reach separate spinal cord sites.':'Select Separate to see the inner and outer boards on both faces.',
 stack:'J1 and J2 on the Frontend mate with J1 and J2 on the proposed V5 LDO.'
};
function read(){
 const q=new URLSearchParams(location.search);
 const v=q.get('view'),raw=Object.hasOwn(remap,v)?remap[v]:v;
 const view=views.includes(raw)?raw:'system',board=part.has(q.get('board'))?q.get('board'):'';
 const face=part.get(board)?.layout&&['top','bottom','pcb'].includes(q.get('face'))?q.get('face'):'3d';
 const spread=Math.min(100,Math.max(0,parseInt(q.get('spread'),10)||0));
 return {view,board,face,spread,labels:q.get('labels')!=='0'};
}
function urlFor(s,frame=embed){
 const u=new URL(location.href);u.search='';u.hash='';
 if(s.view!=='system')u.searchParams.set('view',s.view);
 if(s.board)u.searchParams.set('board',s.board);
 if(s.board&&s.face!=='3d')u.searchParams.set('face',s.face);
 if(s.spread>0)u.searchParams.set('spread',s.spread);
 if(!s.labels)u.searchParams.set('labels','0');
 if(frame)u.searchParams.set('embed','1');
 return u.href;
}
function tell(text){
 const node=$('#notice');node.textContent=text;clearTimeout(notifier);
 notifier=setTimeout(()=>{node.textContent=''},2450);
}
function highlight(id){
 if(state.board)id='';
 for(const row of all('#list [data-select]'))row.classList.toggle('hl',row.dataset.select===id);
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
 if(!part.has(id))return;
 if(embed){window.top.location.href=urlFor({...state,board:id,face:'3d'},false);return}
 if(!state.board){focusBefore=document.activeElement;railOffset=rail.scrollTop}
 highlight('');
 openState({board:id,face:'3d'},!state.board,true);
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
  if(text)specs.append(el('dt',label),el('dd',text));
 }
 about.append(specs);
 const mates=el('section');mates.append(el('h3','Connects to'));card.append(mates);
 for(const [key,pins]of board.mates){
  const other=part.get(key),a=el('button');a.dataset.select=key;a.type='button';
  const thumb=el('img');thumb.alt='';thumb.src=addr(other.thumb);
  const label=el('span');label.append(el('strong',other.name),el('small',pins));
  a.append(thumb,label,icon('#next'));a.onclick=()=>click(key);mates.append(a);
 }
 const resources=el('section');resources.append(el('h3','Explore this board'));card.append(resources);
 const addLink=(title,href,pdf=false)=>{
  if(!href)return;
  const a=el('a',title,'file');a.href=addr(href);a.append(icon('#next'));
  if(pdf){a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',title+' for '+board.name+' (opens in new tab)')}
  resources.append(a);
 };
 addLink('Board details',board.href);
 if(board.layout)addLink('Pins and components',board.href+'#contacts');
 if(board.part==='xem8310'||board.key==='frontend')addLink('First run','reference/first-run/');
 if(board.part==='hdmi')addLink('Locate P3','reference/first-run/#locator');
 addLink('Datasheet PDF',board.pdf,true);
 addLink('Schematic PDF',board.sheet,true);
 addLink('System connections',ctx.path+'connections/');
 const note=board.key==='xem8310'?'Simplified mechanical model. Check the module drawings for mechanical dimensions.':
   board.part==='site-flex'?'The bend is illustrative. Front, back and layout show the flat design.':
   'CAD review only. Check the fitted board revision before use.';
 card.append(el('p',note,'fine'));
}
function active(button,val){
 button.setAttribute('aria-pressed',String(val));
}
function toolbar(){
 const {board,face,view,spread,labels}=state;
 const view3=face==='3d'&&!failed,canSpread=!board&&view!=='link';
 $('#tools').hidden=face==='pcb';
 $('#layers').hidden=!canSpread||!view3;
 $('#labelsSet').hidden=!!board||!view3;
 active($('#spread'),spread>0);
 $('#spread span').textContent=spread>0?'Assemble':'Separate';
 $('#spread').title=spread>0?'Reassemble boards':'Separate boards';
 $('#spread').setAttribute('aria-label',$('#spread').title);
 active($('#labels'),labels);
 $('#labels').title=labels?'Hide labels':'Show labels';
 $('#labels').setAttribute('aria-label',$('#labels').title);
 spacing.value=spread;
 $('#parts').hidden=!!board;$('#details').hidden=!board;
 $('#perspective').hidden=!!board||failed;
 if(embed)window.parent.postMessage({assemblyView:view,spread},location.origin);
 $('#return').hidden=!board;
 $('#surfaces').hidden=!part.get(board)?.layout;
 for(const t of all('[data-view]'))active(t,t.dataset.view===view);
 for(const t of all('[data-face]'))if(t.tagName==='BUTTON')active(t,t.dataset.face===face);
 $('.embedded-open').href=urlFor(state,false);
 for(const t of all('#list a'))t.href=urlFor({...state,board:t.dataset.select,face:'3d'},false);
}
function status(){
 caption.replaceChildren();
 if(state.face==='pcb'){
  const a=el('a','Open layout in its own window');
  a.href=addr(part.get(state.board).layout);a.target='_blank';a.rel='noopener';a.append(icon('#expand'));caption.append(a);
  return;
 }
 let text='Drag to pan. Scroll or pinch to zoom.';
 const mobile=innerWidth<=620;
 if(state.face==='3d'){
  if(failed)text='3D unavailable. Use the board list to inspect drawings and layouts.';
  else if(state.board)text=mobile?'Drag to rotate. Pinch to zoom.':'Drag to rotate. Scroll or pinch to zoom. Right-drag to pan.';
  else if(state.view==='system'&&mobile)text='Tap a board to inspect it. Drag to rotate. Pinch to zoom.';
  else if(state.spread&&state.view!=='link')text='Boards separated for inspection. Spacing is illustrative.';
  else text=tips[state.view];
 }
 caption.textContent=text;
}
function present(prev={},reset=false){
 const {view,board,face}=state,b=part.get(board),photo=face==='top'||face==='bottom',showModel=face==='3d'&&engine&&!failed;
 document.body.dataset.face=face;
 document.body.dataset.board=board;
 document.body.dataset.view=view;
 document.title=(b?b.name+' · '+b.position+' · ':'')+ctx.title+' in 3D · Neural Hardware';
 heading.textContent=b?b.name:ctx.title;
 intro.textContent=b?b.position+' · '+b.rev:sub;
 if(board&&prev.board!==board)boardCard(b);
 toolbar();status();
 layout.hidden=face!=='pcb';
 if(face==='pcb'){
  const current=addr(b.layout);
  if(layout.firstChild?.src!==current){
   const frame=el('iframe');frame.title=b.name+' · PCB layout';frame.src=current;frame.allowFullscreen=true;
   layout.replaceChildren(frame);
  }
 }else if(layout.firstChild)layout.replaceChildren();
 poster.hidden=face==='pcb'||!!showModel;
 canvas.hidden=!showModel;
 loading.hidden=failed||!!engine||face!=='3d';
 if(!poster.hidden){
  image.src=addr(photo?b.href+face+'.webp':b?b.image:ctx.back);
  image.alt=b?b.name+' · '+(photo?(face==='top'?'front side':'back side'):'CAD preview'):ctx.title+' with XEM8310 and the HDMI Extension Board';
  poster.classList.toggle('move',photo||failed);
  resetPhoto();
 }
 if(!failed)engine?.update(state,reset);
}
function openState(patch,push,jump=false){
 const old=state;
 state={...old,...patch};
 const url=urlFor(state);
 if(url!==location.href)history[push?'pushState':'replaceState']({inspect:!!state.board},'',url);
 present(old,true);
 if(jump){
  rail.scrollTop=0;
  if(window.scrollY)window.scrollTo({top:0,behavior:'instant'});
  if(state.board)$('#return').focus({preventScroll:true});
 }
}
function back(){
 const id=state.board;
 if(!id)return;
 openState({board:'',face:'3d'},false,true);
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
 state.labels=!state.labels;history.replaceState(history.state,'',urlFor(state));
 toolbar();engine?.update(state);
}
function separate(value){
 state.spread=value;spacing.value=value;
 history.replaceState(history.state,'',urlFor(state));
 toolbar();status();engine?.update(state);
}
function reset(){
 if(state.face==='3d'&&engine&&!failed)engine.reset();else resetPhoto();
}

const pointers=new Map();
let scale=1,x=0,y=0;
function moveImage(){
 const maxX=(scale-1)*viewport.clientWidth/2,maxY=(scale-1)*viewport.clientHeight/2;
 x=Math.max(-maxX,Math.min(maxX,x));y=Math.max(-maxY,Math.min(maxY,y));
 image.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
}
function resetPhoto(){scale=1;x=y=0;pointers.clear();moveImage()}
function zoom(rate,cx=0,cy=0){
 if(state.face==='3d'&&engine&&!failed)return engine.zoom(rate);
 const next=Math.max(1,Math.min(12,scale*rate));
 x=cx+(x-cx)*next/scale;y=cy+(y-cy)*next/scale;scale=next;moveImage();
}
poster.addEventListener('wheel',e=>{
 if(!poster.classList.contains('move'))return;
 e.preventDefault();
 const b=poster.getBoundingClientRect();zoom(Math.exp(-.0019*e.deltaY),e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2);
},{passive:false});
poster.onpointerdown=e=>{poster.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
poster.onpointermove=e=>{
 const prev=pointers.get(e.pointerId);
 if(!prev)return;
 if(pointers.size===2){
  const other=[...pointers.values()].find(p=>p.pointerId!==e.pointerId);
  const d=v=>Math.max(1,Math.hypot(v.clientX-other.clientX,v.clientY-other.clientY));
  zoom(d(e)/d(prev));
 }else{x+=e.clientX-prev.clientX;y+=e.clientY-prev.clientY;moveImage()}
 pointers.set(e.pointerId,e);
};
poster.onpointercancel=poster.onpointerup=e=>pointers.delete(e.pointerId);
poster.ondblclick=()=>zoom(scale===1?2:.01);
$('#all').onclick=$('#return').onclick=back;
$('#in').onclick=()=>zoom(1.32);
$('#out').onclick=()=>zoom(1/1.32);
$('#reset').onclick=reset;
$('#share').onclick=async()=>{
 const link=new URL(urlFor(state,false)),pose=!failed&&engine?.poseString();
 if(pose)link.searchParams.set('pose',pose);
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
 const prev=state;state=read();present(prev,true);rail.scrollTop=state.board?0:railOffset;
});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){
  if(expanded)expand(false);
  else if(state.board)back();
  else if(state.view!=='system')focusView('system');
  return;
 }
 if(e.target===spacing||state.face==='pcb')return;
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
state=read();present();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
try{
 const {create}=await import('./scene.mjs');
 engine=await create(ctx,{canvas,viewport,hover:highlight,click,progress:(n,total)=>{
  $('#loading span').textContent=n===total?'Preparing 3D…':'Loading 3D · '+n+' of '+total;
 }});
 present(state,true);
 engine.openPose(new URLSearchParams(location.search).get('pose'));
 requestAnimationFrame(()=>{document.body.dataset.ready='1'});
}catch(err){fallback(err)}
