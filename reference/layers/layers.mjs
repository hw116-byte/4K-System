import {jsonFile,createCache,prettySize} from './vectors.mjs?v=5';
import {drawStage,layerTitle,faceName} from './scene.mjs?v=5.8';
import {compareLayer,registered,footprint} from './reveal.mjs?v=5.8';
import {createMeter} from './measure.mjs?v=5.8';
import {materials,materialName,materialType,mmLabel,titleCase} from './section.mjs?v=5';
import {getIndex,spanLabel} from './records.mjs?v=5.4';
import {$,el,row,detailsContent,createInspector} from './inspector.mjs?v=5.8';
import {updateAddress} from '../studio/location.mjs?v=5';

const all=s=>[...document.querySelectorAll(s)];
const root=new URL('../../',import.meta.url);
const compact=matchMedia('(max-width:800px)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const inRange=(x,a,b,fallback)=>x!==null&&/^\d+$/.test(x)&&Number(x)>=a&&Number(x)<=b?Number(x):fallback;
const listViews=['stack','flat','section'],tabs=['layers','parts','nets'];
const valid=(options,token,defaultValue)=>options.includes(token)?token:defaultValue;
const pressed=(node,on)=>node.setAttribute('aria-pressed',String(on));
const canvas=$('#drawing>canvas');
let framingTimer=0;
let library,board,cache,index,indexPromise,returnPath='',state,boardStep=0,revision=0,toastTimer,loading=false;
const stage=drawStage($('#drawing'),{
 get meter(){return meter},get comparison(){return comparison},
 loaded:ready=>{$('#waiting').hidden=ready;canvas.setAttribute('aria-busy',String(!ready))},
 camera:()=>{
  // Share the resting view, keeping intermediate drag positions out of history.
  clearTimeout(framingTimer);framingTimer=setTimeout(()=>canonical(),220);
 },
 error,resetHint:hint,choose:layer,section,inspect,via:i=>choose({type:'via',i},{view:'section'}),step,isolate:()=>mode('flat'),zoomed:zoom=>{
  $('#in').disabled=zoom>=(state?.view==='flat'?60:6)-.001;
  $('#out').disabled=zoom<=.6001;
 }
});
const meter=createMeter({
 stage,stateOf:()=>state,boardOf:()=>board,load:ensureIndex,notify:toast,
 layerAt:e=>state.against&&comparison.covers(e)?state.against:state.layer,
 changed:()=>{hint();canonical()}
});
const comparison=compareLayer({
 change:(value,toggle)=>{if(state?.view==='flat')update({reveal:value},{controlsOnly:!toggle})},
 select:(side,key)=>{
  if(loading||state?.view!=='flat'||state.reveal==null)return;
  if(side==='right')return layer(key,true);
  if(key===state.layer){
   if(state.against)layer(state.against,true);
   else update({against:key,layer:key==='F.Cu'?'B.Cu':'F.Cu'});
  }else update({against:key});
 },
 redraw:stage.repaint,
 fail:()=>{update({reveal:null});toast('The CAD view could not load. The layer drawing is still available.')}
});
const inspector=createInspector({
 layer,section,mode,info,clear,choose,locate:()=>stage.zoomTo(state.overlay?.rec.box),highlight:stage.highlight
});
function toast(message){
 const out=$('#toast');out.textContent=message;out.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>out.hidden=true,2400);
}
function error(e){
 if(e?.name==='AbortError')return;
 $('#waiting').hidden=true;$('#failure p').textContent=e?.message||'Please check the selected board and try again.';
 if(!$('#failure').open)$('#failure').showModal();
}
function info(){if(!board)return;detailsContent(board);$('#details').showModal()}
function safeReturn(value){
 if(!value||value.length>1400)return '';
 if(/^(?:\?foil=(?:F|B|In[1-8])\.Cu)?#inside$/.test(value))return value;
 if(/^(?:\?pad=[A-HJ-NPRTUV](?:1[0-8]|[1-9])&split=(?:100|[1-9]?\d))?#under$/.test(value))return value;
 // Restrict the optional return link to the bounded pages in this copy of the guide.
 const paths=['systems/4k-a/','systems/4k-b/','systems/three-site/','systems/direct-4k/','systems/direct-512/','systems/wireless-2k/'];
 const allowed=['systems/','reference/','reference/boards/','reference/pins/','reference/xem8305/','systems/compare/',...paths,...paths.map(p=>p+'3d/'),...paths.map(p=>p+'connections/'),...[...paths,'systems/4k-backpack/'].map(p=>p+'tech-specs/'),...Object.keys(library).map(k=>'reference/'+k+'/')];
 const path=value.split(/[?#]/)[0];
 return path==='reference/traces/'||allowed.includes(path)?value:'';
}
function canonical(push=false){
 if(!board||!state||loading)return;
 const q=new URLSearchParams();
 q.set('board',board.key);
 if(state.view!=='stack')q.set('view',state.view);
 if(state.layer!=='F.Cu'||state.view==='flat')q.set('layer',state.layer);
 if(state.view==='section')q.set('section',state.section);
 if(state.view==='stack'){
  if(state.spread!==78)q.set('spread',state.spread);
  if(!state.labels)q.set('labels','0');
 }
 if(state.view==='flat'){
  if(state.flip)q.set('flip','1');
  if(state.rotation)q.set('rotate',state.rotation);
  if(state.reveal!=null){
   q.set('reveal',state.reveal);
   if(state.against)q.set('against',state.against);
  }
  meter.write(q);
 }
 if(state.overlay)index.serialize(state.overlay.sel,q);
 else if(state.tab!=='layers')q.set('tab',state.tab);
 const capture=stage.camera();
 if(capture)q.set('camera',capture);
 if(returnPath)q.set('from',returnPath);
 const target=location.pathname+'?'+q.toString();
 if(push&&location.pathname+location.search+location.hash!==target){
  try{history.pushState(null,'',target)}
  catch(e){if(e.name!=='SecurityError')throw e;updateAddress(target)}
 }else updateAddress(target);
 const copper=document.querySelector('.trace-3d-link');
 if(copper){
  const link=new URL(copper.href),back=new URLSearchParams(q);
  if(returnPath?.startsWith('reference/traces/'))back.delete('from');
  link.searchParams.set('from','reference/layers/?'+back);
  copper.href=link.href;
 }
 return new URL(target,location.href).href;
}
function hint(){
 if(!board||!state)return;
 let text;
 if(state.view==='stack')text=compact.matches?'Drag to rotate. Layer spacing is illustrative.':'Drag to rotate. Select a layer to inspect it. Spacing is illustrative.';
 if(state.view==='section')text=board.stack?'Vertical scale follows the saved stack. Thicknesses in µm.':'Copper order only. Layer thicknesses are unspecified.';
 if(state.view==='section'&&state.overlay?.rec.via)text=board.stack?'Nominal dimensions in µm. Plating and taper are unspecified.':'Layer span only. Material thicknesses are unspecified.';
 if(state.view==='flat'){
  const orientation=(state.flip?'Back':'Front')+' view'+(state.rotation?' · '+state.rotation+'°':'');
  text=orientation+'  ·  '+(state.layer.endsWith('.Cu')?
      (compact.matches?'Pinch to zoom. Tap a pad or via.':'Scroll to zoom. Select a pad, via or trace.'):
      (compact.matches?'Pinch to zoom.':'Scroll to zoom. Drag to pan.'));
 }
 const orientation=(state.flip?'Back view':'')+(state.rotation?(state.flip?' ':'')+state.rotation+'°':'');
 if(state.view==='flat'&&state.reveal!=null){
  const face=state.flip?'Back':'Front',angle=state.rotation?' · '+state.rotation+'°':'';
  const key=state.layer==='Edge.Cuts'?'Outline':state.layer;
  if(state.against)text=face+' view'+angle+' · '+(compact.matches?'Drag to compare.':'Drag the divider to compare. The inspector follows the right drawing.');
  else text=(compact.matches?face+' CAD · Drag to reveal '+key:face+' CAD on the left. Drag the divider to reveal '+key+' on the right.')+angle;
 }
 $('#hint').textContent=meter.active?(orientation?orientation+' · ':'')+meter.hint():text;
}
function heading(){
 const {view,layer,overlay}=state;
 const via=overlay?.rec.via;
 const title=view==='stack'?board.copper.length+' copper layers':view==='section'?
           via?'Via section · '+spanLabel(via[3],via[4]):board.stack?'Material stack':'Copper order':layerTitle(board,layer);
 $('h1').textContent=board.name;
 $('#description').textContent=board.revision+' · '+title;
 $('#description').title=prettySize(board.size)+' · '+mmLabel(board.t)+' nominal';
 document.title=board.name+' · '+board.revision+' · '+(overlay?.rec.title||title)+' · Neural Hardware';
 $('#stage').dataset.mode=view;
 canvas.setAttribute('aria-label',board.name+', '+title+(overlay?', '+overlay.rec.title:''));
 all('[data-show]').forEach(bar=>bar.hidden=!bar.dataset.show.split(' ').includes(view));
 all('[data-view]').forEach(btn=>pressed(btn,btn.dataset.view===view));
 $('#spread').value=state.spread;pressed($('#labels'),state.labels);pressed($('#mirror'),state.flip);
 comparison.sync(board,state);
 $('#mirror').title=state.flip?'View from front':'View from back';
 if(view==='section'){
  const key=$('.key');key.replaceChildren();
  const names=[...new Set(materials(board).map(materialType))];
  for(const name of ['copper','core','prepreg','mask',...names.filter(n=>!['copper','core','prepreg','mask'].includes(n))]){
   if(!names.includes(name))continue;
   const item=el('span','',titleCase(name)),swatch=el('i');swatch.dataset.band=name;item.prepend(swatch);key.append(item);
  }
 }
 const native=new URL(board.layout,root),net=state.overlay?.rec.net?.name;
 if(net)native.searchParams.set('net',net);
 $('#native').href=native.href;
 $('#native').title=net?'Open '+net+' in the native layout':'Open the native layout in a new tab';
 hint();
}
function update(patch={},options={}){
 if(!board||loading)return;
 const {full=false,push=false,controlsOnly=false}=options;
 const prev=state;state={...state,...patch};
 // Choosing the opposite drawing exchanges the two sides of the split.
 if(state.against===state.layer)state.against=prev.layer===state.layer?'':prev.layer;
 if(state.view!=='flat'&&meter.active)meter.reset();
 if(!controlsOnly){
  heading();inspector.update(state,board,index,full);
 }
 stage.show(state);
 canonical(push);
 if(prev.view!==state.view||prev.overlay!==state.overlay)mobileFocus();
}
function mobileFocus(){
 if(compact.matches&&scrollY>$('#stage').getBoundingClientRect().height*.33){
  const dest=Math.max(0,document.querySelector('.top').offsetHeight-1);
  scrollTo({top:dest,behavior:reduced.matches?'instant':'smooth'});
 }
}
function sectionFor(key){
 const p=materials(board).findIndex(m=>m.key===key);return Math.max(0,p);
}
function layer(key,flat=false){
 if(!board||loading||!Object.hasOwn(board.artwork,key))return;
 const cu=board.copper.includes(key);
 let view=!cu||flat?'flat':state.view;
 if(state.view==='section'&&cu&&!flat)view='section';
 const patch={layer:key,view,section:sectionFor(key)};
 if(!state.overlay||!cu&&state.overlay.sel.type!=='pad'&&!(state.against&&state.reveal!=null))Object.assign(patch,{tab:'layers',overlay:null});
 if(patch.view==='flat'&&state.view==='stack'&&state.overlay)patch.overlay=state.overlay;
 update(patch);
}
function section(i){
 if(!board||loading)return;
 const material=materials(board)[i];if(!material)return;
 const keep=state.overlay?.rec.via?state.overlay:null;
 update({section:i,layer:material.kind==='copper'?material.key:state.layer,
  view:'section',tab:keep?'nets':'layers',overlay:keep});
}
function step(by){
 if(!board||loading)return;
 if(state.view==='section'){
  const n=materials(board).length;section((state.section+by+n)%n);return;
 }
 const keys=state.view==='flat'&&!state.overlay?Object.keys(board.artwork):board.copper;
 const relevant=state.overlay?keys.filter((key,j)=>state.overlay.rows[j]?.ink):keys;
 if(relevant.length)layer(relevant[(relevant.indexOf(state.layer)+by+relevant.length)%relevant.length]);
}
function mode(view){
 if(!board||loading||view===state.view)return;
 revision++;
 let key=state.layer;
 if(view!=='flat'&&!board.copper.includes(key))key=key.startsWith('B.')?'B.Cu':'F.Cu';
 if(state.view==='section'&&view==='flat'){
  const chosen=materials(board)[state.section];
  if(chosen.kind!=='dielectric')key=chosen.key;
 }
 const change={view,layer:key,section:sectionFor(key)};
 if(view==='section'){
  if(state.overlay?.rec.via)change.section=sectionFor(board.copper[state.overlay.rec.via[3]]);
  else if(state.overlay?.rec.stack?.length){
   return choose({type:'via',i:state.overlay.rec.stack[0].i},{view:'section'});
  }else Object.assign(change,{overlay:null,tab:'layers'});
 }
 if(view==='flat'&&state.overlay&&!state.overlay.rows[board.copper.indexOf(key)]?.ink)change.layer=index.preferLayer(state.overlay.sel,key);
 update(change,{push:true});
 if(view==='flat'&&state.overlay?.rec.box)stage.zoomTo(state.overlay.rec.box);
}
function clear(){
 revision++;stage.reset();
 update({overlay:null},{push:true});
}
async function ensureIndex(){
 if(index)return index;
 const token=boardStep,src=board;
 indexPromise??=cache.native().then(raw=>{
  if(token!==boardStep)throw new DOMException('Board changed','AbortError');
  index=getIndex(src,raw);return index;
 }).catch(e=>{if(token===boardStep)indexPromise=null;throw e});
 return indexPromise;
}
async function buildOverlay(sel,ix){
 const zoneFilled=sel.type==='net'&&ix.byNet[sel.i].zones.some(k=>ix.raw.zones[k][3]);
 const fill=zoneFilled?await cache.zones():[];
 return ix.view(sel,fill);
}
async function choose(sel,options={}){
 if(!board||loading)return;
 if(meter.active&&options.view!=='section'&&meter.accept(sel)){mobileFocus();return}
 if(meter.active)meter.reset();
 const version=++revision,step=boardStep,active=index;
 try{
  const overlay=await buildOverlay(sel,active);if(step!==boardStep||version!==revision)return;
  const tab=['net','via'].includes(sel.type)?'nets':'parts';
  const key=options.keepLayer?state.layer:active.preferLayer(sel,state.layer);
  const view=options.view==='section'&&overlay.rec.via?'section':options.keepView&&state.view==='stack'?'stack':'flat';
  const sectionID=view==='section'?sectionFor(board.copper[overlay.rec.via[3]]):sectionFor(key);
  update({view,layer:key,section:sectionID,tab,overlay},{push:true});
  if(!options.keepPose){
   stage.reset();if(view==='flat'&&overlay.rec.box)stage.zoomTo(overlay.rec.box);
  }
 }catch(e){if(step===boardStep)error(e)}
}
async function inspect(xy,res,event){
 if(!board||loading||state.view!=='flat')return;
 const left=comparison.covers(event),photo=left&&!state.against;
 const key=left&&state.against?state.against:state.layer;
 if(!photo&&!key.endsWith('.Cu'))return;
 const version=revision;
 try{
  const ix=await ensureIndex();if(version!==revision)return;
  const hit=photo?footprint(ix,Number(state.flip),...xy):ix.pick(xy,res,key);
  if(hit)await choose(hit,{keepPose:true,keepLayer:state.reveal!=null});
  else if(state.overlay)update({overlay:null,tab:'layers'});
 }catch(e){error(e)}
}
async function switchTab(tab){
 if(!board||loading||tab===state.tab&&!state.overlay)return;
 const version=++revision;
 const change={tab,overlay:null};
 if(tab!=='layers'&&state.view==='section')change.view='flat';
 update(change,{push:true});
 if(tab==='layers'||index)return;
 try{await ensureIndex();if(version===revision)update({},{full:true})}catch(e){error(e)}
}
function fitted(){
 if(!board)return;
 stage.reset();if(state.rotation||state.flip)update({flip:false,rotation:0});
}
async function openBoard(params,push=false){
 clearTimeout(framingTimer);
 const asked=params.get('board'),found=Object.hasOwn(library,asked);
 const key=found?asked:'asic-top';
 const token=++boardStep;revision++;loading=true;returnPath=safeReturn(params.get('from'));
 $('#waiting').hidden=false;canvas.dataset.drawn='0';$('#about').disabled=true;
 meter.reset();comparison.reset();stage.close();cache?.close();index=null;indexPromise=null;
 try{
  const d=await jsonFile('data/'+key+'.json');if(token!==boardStep)return;
  if(d.key!==key||d.sha256!==library[key].sha256)throw Error('This revision does not match the board list. Reload the page.');
  board=d;cache=createCache(board);inspector.prepare(d,cache);
  const wanted=params.get('layer');
  let layerKey=Object.hasOwn(d.artwork,wanted)?wanted:d.copper.find(k=>d.aliases[k]===wanted)||'F.Cu';
  const hasObject=['part','pad','net','via'].some(k=>params.has(k));
  const tab=valid(tabs,params.get('tab'),'layers');
  const against=params.get('against');
  const pair=found&&against!==layerKey&&Object.hasOwn(d.artwork,against);
  const rawView=valid(listViews,params.get('view'),hasObject||params.has('measure')||params.has('reveal')||pair?'flat':'stack');
  const view=d.copper.includes(layerKey)?rawView:'flat';
  let sectionID=inRange(params.get('section'),0,materials(d).length-1,sectionFor(layerKey));
  const m=materials(d)[sectionID];if(view==='section'&&m.kind==='copper')layerKey=m.key;
  state={view,tab:view==='section'?'layers':tab,layer:layerKey,section:sectionID,spread:inRange(params.get('spread'),0,100,78),
    rotation:Number(valid(['0','90','180','270'],params.get('rotate'),'0')),flip:params.get('flip')==='1',labels:params.get('labels')!=='0',overlay:null};
  state.reveal=registered(board)?inRange(params.get('reveal'),0,100,pair?50:null):null;
  state.against=pair&&state.reveal!=null?against:'';
  let invalid=false;
  if(hasObject&&(state.view!=='section'||params.has('via'))){
   const ix=await ensureIndex();if(token!==boardStep)return;
   const sel=ix.resolve(params);
   if(sel){
    const overlay=await buildOverlay(sel,ix);if(token!==boardStep)return;
    state.overlay=overlay;state.tab=['via','net'].includes(sel.type)?'nets':'parts';
    if(!wanted||state.reveal==null&&!board.copper.includes(state.layer))state.layer=ix.preferLayer(sel,state.layer);
    if(sel.type==='via'&&state.view==='section'&&!params.has('section'))state.section=sectionFor(d.copper[overlay.rec.via[3]]);
   }else invalid=true;
  }else if(state.tab!=='layers'){await ensureIndex();if(token!==boardStep)return}
  if(state.against===state.layer)state.against='';
  if(state.view==='flat'&&params.has('measure')&&found){
   const ix=await ensureIndex();if(token!==boardStep)return;
   if(meter.begin(d,ix,params,null))invalid=true;
  }
  $('.done').href=returnPath?new URL(returnPath,root).href:'../'+d.key+'/';
  $('.done').title=returnPath?'Return to the previous view':'Open board details';
  $('#board-link').href='../'+d.key+'/';
  $('#switch span').textContent='Board library';
  $('#switch').setAttribute('aria-label','Choose a board. Current board is '+board.name+' '+board.revision);
  $('#about').disabled=false;$('#waiting').textContent='Drawing layers…';
  loading=false;
  heading();inspector.update(state,board,index,true);stage.prepare(board,cache,state);
  if(meter.active)meter.fitBoth();
  else if(state.view==='flat'&&state.overlay?.rec.box)stage.zoomTo(state.overlay.rec.box);
  if(found&&!invalid)stage.openCamera(params.get('camera'));
  canonical(push);
  if(invalid)toast('That selection is unavailable in this revision.');
  else if(asked&&!found)toast('Unknown revision. Showing the ASIC Top Board.');
  else if(wanted&&!Object.hasOwn(d.artwork,wanted)&&!d.copper.some(k=>d.aliases[k]===wanted))toast('Unknown layer. Showing front copper.');
 }catch(e){if(token===boardStep){loading=false;error(e)}}
}
function chooseBoard(key){
 $('#picker').close();if(board?.key===key)return;
 const q=new URLSearchParams({board:key});
 if(state?.view==='section')q.set('view','section');
 if(state?.view==='flat'){
  q.set('view','flat');
  if(state.reveal!=null){
   q.set('reveal',state.reveal);
   if(state.flip)q.set('flip','1');
   if(state.rotation)q.set('rotate',state.rotation);
  }
  if(Object.hasOwn(board.artwork,state.layer)&&!/In\d/.test(state.layer))q.set('layer',state.layer);
 }
 if(returnPath)q.set('from',returnPath);
 openBoard(q,true);
 if(compact.matches)window.scrollTo({top:0,behavior:'instant'});
}
function boardList(){
 const query=$('#find-board').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const box=$('#matches-boards');let previous='';
 box.replaceChildren();
 for(const [key,item]of Object.entries(library)){
  const search=[key,item.name,item.group,item.revision,item.count+' layers',item.count+'-layer'].join(' ').toLowerCase();
  if(!query.every(q=>search.includes(q)))continue;
  if(previous!==item.group){previous=item.group;box.append(el('h3','',previous))}
  const option=row(item.name,item.revision+' · '+item.count+' layers','',()=>chooseBoard(key),board?.key===key);
  const img=el('img');img.alt='';img.loading='lazy';img.width=70;img.height=50;img.src='../assets/'+key+'.webp';
  option.prepend(img);option.dataset.board=key;box.append(option);
 }
 if(!box.childElementCount)box.append(el('p','empty','No matching boards. Try a shorter name or another revision.'));
 box.scrollTop=0;
}
function picker(){
 if(!library)return;
 $('#find-board').value='';boardList();$('#picker').showModal();
 $('#find-board').focus({preventScroll:true});
}
function expand(){
 const on=document.body.classList.toggle('wide'),btn=$('#expand');
 pressed(btn,on);btn.title=on?'Show inspector':'Enlarge view';btn.setAttribute('aria-label',btn.title);
 btn.querySelector('use').setAttribute('href',on?'#restore':'#closeup');
 if(compact.matches)scrollTo({top:0,behavior:'instant'});
}
async function copy(){
 stage.camera(true);
 // A quick series of slider events may have a pending address update.
 const link=canonical()||location.href;
 try{await navigator.clipboard.writeText(link);toast('View link copied')}
 catch{const field=$('#share input');field.value=link;$('#share').showModal();field.select()}
}
all('[data-view]').forEach(b=>b.onclick=()=>mode(b.dataset.view));
all('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
$('#spread').oninput=e=>update({spread:Number(e.target.value)},{controlsOnly:true});
$('#labels').onclick=()=>{if(state)update({labels:!state.labels})};
function turn(patch){
 const capture=stage.camera(true);
 stage.reset();stage.openCamera(capture);
 update(patch);
 if(!capture)stage.zoomTo(meter.active?meter.bounds:state.overlay?.rec.box);
}
$('#mirror').onclick=()=>{if(state)turn({flip:!state.flip})};
$('#spin-layer').onclick=()=>{if(state)turn({rotation:(state.rotation+90)%360})};
$('#out').onclick=()=>stage.zoomBy(1/1.3);$('#in').onclick=()=>stage.zoomBy(1.3);
$('#fit').onclick=fitted;
$('#switch').onclick=picker;$('#about').onclick=info;$('#expand').onclick=expand;$('#copy-link').onclick=copy;
$('#find-board').oninput=boardList;
$('#find-board').onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing&&$('#matches-boards').querySelectorAll('.row').length===1){
  e.preventDefault();e.stopPropagation();$('#matches-boards .row').click();
 }
};
$('#again').onclick=()=>location.reload();
for(const dialog of all('dialog')){
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
 });
}
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||$('dialog[open]')||e.target.matches('input,textarea,select'))return;
 if(e.key==='/'){e.preventDefault();if(!$('#search-panel').hidden)$('#filter').focus();else picker()}
 if(e.key==='Escape'){
  if(meter.active)meter.stop();else if(document.body.classList.contains('wide'))expand();else if(state?.overlay)clear();
 }
 if(!loading&&state?.view==='flat'&&e.key.toLowerCase()==='m'&&!e.repeat){e.preventDefault();meter.start()}
 if(!loading&&state?.view==='flat'&&e.key.toLowerCase()==='c'&&!e.repeat&&!$('#reveal').hidden){e.preventDefault();$('#reveal').click()}
 if(e.key==='?')info();
});
compact.addEventListener('change',hint);
addEventListener('pagehide',event=>{
 if(event.persisted)return;
 boardStep++;revision++;loading=true;
 comparison.reset();stage.close();cache?.close();
});
addEventListener('popstate',()=>{if(library)openBoard(new URLSearchParams(location.search))});
async function init(){
 try{library=await jsonFile('boards.json');$('#switch').disabled=false;await openBoard(new URLSearchParams(location.search))}
 catch(e){error(e)}
}
init();
