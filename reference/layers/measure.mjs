import {pointIndex,value,xyText,displacement,units} from './points.mjs?v=5';
import {crossSection} from './cut.mjs?v=5.1';

const $=q=>document.querySelector(q);
const svg=(d)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const close=svg('M6 6l12 12M18 6 6 18');
const ruler=svg('m3 14 11-11 7 7-11 11z M6 11l2 2 M9 8l3 3 M12 5l2 2');
const expand=svg('M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6 M8 12h8 M8 10v4m8-4v4');
const chevron=svg('m9 6 6 6-6 6');
const pointer=svg('M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0');
const reverse=svg('M3 8h17l-4-4m5 12H4l4 4');
const slice=svg('M3 5h18v14H3zM3 9h18M3 15h18M10 3v18M14 3v18');
const handset=()=>matchMedia('(max-width:968px)').matches;
const signed=(n,u,k)=>(n>0?'+':'')+value(n,u,k);
const letter=n=>n?'B':'A';
const stamp=(point)=>point.type==='free'?'Free point':point.title;
const pointKey=i=>'<button type="button" data-spot="'+i+'" aria-haspopup="dialog"><i>'+letter(i)+'</i><span><b></b><small></small></span>'+chevron+'</button>';
const dialog=(id,title,contents)=>'<dialog id="'+id+'" aria-labelledby="'+id+'-title" class="measure-dialog"><div class="modal-head"><h2 id="'+id+'-title">'+title+'</h2><button type="button" class="icon close" aria-label="Close">'+close+'</button></div>'+contents+'</dialog>';
const inRange=(x,max)=>Number.isFinite(x)&&x>=0&&x<=max;
function mount(){
 const icon='<button type="button" id="tape" class="icon" title="Measure between two points (M)" aria-label="Measure between two points" aria-controls="distance" aria-pressed="false">'+ruler+'<span>Measure</span></button>';
 $('#spin-layer').insertAdjacentHTML('afterend',icon);
 $('#drawing').insertAdjacentHTML('beforeend','<svg id="dimension-line" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" aria-hidden="true" hidden></svg>');
 $('.bottom').insertAdjacentHTML('beforebegin','<section id="distance" aria-label="Measure two points" hidden>'+
  '<div class="endpoints">'+pointKey(0)+pointKey(1)+'</div>'+
  '<button id="result" type="button" aria-haspopup="dialog" aria-label="Measurement details and units"><span></span><small></small></button>'+
  '<div class="point-actions"><button id="cut-open" type="button" aria-label="Open A to B cross section" aria-haspopup="dialog" title="Cross section from A to B" disabled>'+slice+'<span>Cross section</span></button>'+
  '<button class="icon" type="button" id="snap" aria-label="Snap to pad and via positions" title="Snap to pad and via positions" aria-pressed="true">'+pointer+'<span>Snap</span></button>'+
  '<button class="icon" id="measure-fit" type="button" title="Fit both points" aria-label="Fit both points">'+expand+'</button>'+
  '<button class="icon" id="measure-clear" type="button" title="Start again" aria-label="Clear both points"><span>Clear</span></button></div>'+
  '<span id="measure-announcement" class="visually-clipped" role="status"></span></section>');
 document.body.insertAdjacentHTML('beforeend',dialog('choose-point','Choose point',
  '<div class="pin-source" role="group" aria-label="Choose a point by"><button type="button" data-source="contact" aria-pressed="true">Pad or via</button><button type="button" data-source="xy" aria-pressed="false">Coordinates</button></div>'+
  '<div id="anchor-pick"><div class="anchor-filter"><input id="anchor-query" type="search" placeholder="Pin, via index or net" aria-label="Pin, via index or net" autocapitalize="off" autocomplete="off" spellcheck="false"><select id="anchor-kind" aria-label="Filter anchors"><option value="all">All layers</option><option value="layer">This layer</option><option value="pad">Pads</option><option value="via">Vias</option></select></div>'+
  '<p id="anchor-count" role="status"></p><div id="anchor-list"></div></div>'+
  '<form id="coordinate-pick" hidden><p class="measure-note"></p><div class="axis-entry"><label>X in mm<input name="x" inputmode="decimal" autocomplete="off" required></label><label>Y in mm<input name="y" inputmode="decimal" autocomplete="off" required></label></div><p role="alert"></p><button class="point-main" type="submit">Use coordinates</button></form>'+
  '<div class="point-alt"><button id="on-board" type="button">Choose on the board</button></div>'));
 document.body.insertAdjacentHTML('beforeend',dialog('measurement-details','Measurement',
  '<div class="read-panel"><p id="measurement-source"></p><div id="units" role="group" aria-label="Display unit"><button type="button" data-unit="mm">mm</button><button type="button" data-unit="µm">µm</button><button type="button" data-unit="mil">mil</button></div>'+
  '<dl id="measured-data"></dl><p class="measure-note"></p><button type="button" id="cut-values" aria-haspopup="dialog">View cross section</button><div class="read-tools">'+
  '<button id="switch-ends" type="button">'+reverse+'Reverse A and B</button><button class="point-main" type="button" id="copy-dimensions">Copy values</button></div><textarea id="measure-copy" readonly aria-label="Measurement values to copy" hidden></textarea></div>'));
}
const pressed=(node,val)=>node.setAttribute('aria-pressed',String(val));
const typeNote=p=>p.type==='free'?'Free point · Approximate':p.type==='xy'?p.kind:p.side+(p.name?' · '+p.name:'');
const asText=(p,u='mm')=>stamp(p)+' · '+xyText(p,u)+' '+u+' · '+typeNote(p);
function box(points){
 const pts=points.filter(Boolean);
 if(!pts.length)return;
 const xs=pts.map(p=>p.x/1e6),ys=pts.map(p=>p.y/1e6);
 return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}
export function createMeter({stage,stateOf,boardOf,layerAt,load,notify,changed}){
 mount();
 const button=$('#tape'),area=$('#distance'),line=$('#dimension-line'),result=$('#result'),canvas=$('#drawing>canvas');
 const toggle=$('#snap'),clear=$('#measure-clear'),fit=$('#measure-fit');
 const choose=$('#choose-point'),query=$('#anchor-query'),kind=$('#anchor-kind'),results=$('#anchor-list'),form=$('#coordinate-pick');
 const detail=$('#measurement-details'),copy=$('#measure-copy');
 const pending=area.querySelectorAll('[data-spot]');
 const section=crossSection(changed),cut=$('#cut-open'),cutDetail=$('#cut-values');
 let records=null;
 let active=false,board,source,unit='mm',snap=true,next=0,preview=null,editing=0;
 let points=[null,null],view=null,epoch=0,hitList=[],mode='contact',missing=false;
 function openSection(query=new URLSearchParams()){
  if(cut.disabled||!active)return;
  if(detail.open)detail.close();
  section.open({board,raw:records,source,a:points[0],b:points[1],query,layer:stateOf().layer});
 }
 cut.onclick=cutDetail.onclick=()=>openSection();
 function write(query){
  if(!active)return;
  const codes=points.map(p=>p?.key||'');
  query.set('measure',codes[1]?codes.join('~'):codes[0]||'on');
  if(!snap)query.set('snap','0');
  if(unit!=='mm')query.set('unit',unit);
  section.write(query);
 }
 function sync(){
  pressed(button,active);area.hidden=!active;
  $('#stage').classList.toggle('measuring',active);
  line.toggleAttribute('hidden',!active);
  if(!active)return;
  pressed(toggle,snap);
  toggle.title=snap?'Snap is on. Click to place free points.':'Snap is off. Click to use pad and via positions.';
  clear.disabled=fit.disabled=!points.some(Boolean);
  cut.disabled=cutDetail.hidden=!points.every(Boolean)||!displacement(...points).length;
  for(let j=0;j<2;j++){
   const p=points[j],b=pending[j];
   const off=p&&!visibleOnDrawing(p);
   const title=p?asText(p)+(off?' · On another layer':''):'Pick a point on the drawing or search';
   b.title=title;b.setAttribute('aria-label','Point '+letter(j)+'. '+title);
   b.classList.toggle('waiting',j===next);
   b.querySelector('b').textContent=p?stamp(p):'Choose '+letter(j);
   b.classList.toggle('off-layer',!!off);
   b.querySelector('small').textContent=p?off?p.side+' · Other layer':(p.type==='free'?'≈ ':'')+xyText(p,'mm',p.type==='free'?3:6)+' mm':'Search or enter XY';
  }
  read();draw();
 }
 function reset(){
  section.close();records=null;
  epoch++;active=false;source=null;board=null;view=null;preview=null;points=[null,null];next=0;
  if(choose.open)choose.close();
  if(detail.open)detail.close();
  button.disabled=false;
  sync();
 }
 function begin(d,index,q,initial){
  records=index.raw;
  board=d;source=pointIndex(d,index);snap=q.get('snap')!=='0';
  const u=q.get('unit');unit=Object.hasOwn(units,u)?u:'mm';
  active=true;view=null;preview=null;missing=false;
  const raw=q.get('measure');
  points=[null,null];
  if(raw&&raw!=='on'){
   const codes=raw.split('~');const a=source.decode(codes[0]),b=source.decode(codes[1]);
   if(codes.length>2||codes[0]&&!a||codes.length===2&&!b||!a&&!b)missing=true;
   else points=[a||null,b||null];
  }else if(!raw&&initial)points[0]=source.anchor(initial)||null;
  next=points[0]?points[1]?-1:1:0;
  sync();
  if(q.get('cut')==='1'&&!cut.disabled)openSection(q);
  return missing;
 }
 async function start(){
  if(active){stop();return}
  if(button.disabled||stateOf()?.view!=='flat')return;
  const ticket=++epoch,d=boardOf();button.disabled=true;
  try{
   const index=await load();
   if(ticket!==epoch||boardOf()!==d||stateOf()?.view!=='flat')return;
   begin(d,index,new URLSearchParams(),stateOf()?.overlay?.sel);
   changed();stage.repaint();
  }catch(error){if(ticket===epoch)notify('Couldn’t open the pad and via list. Please try again.')}
  finally{if(ticket===epoch)button.disabled=false}
 }
 function stop(){
  if(!active)return;
  reset();changed();stage.repaint();
 }
 function fitBoth(){if(active)stage.zoomTo(box(points))}
 function setPoint(p,which=next,refit=false){
  if(!p||!active)return;
  if(which<0){points=[null,null];which=0}
  points[which]=p;preview=null;
  next=points[0]?points[1]?-1:1:0;
  sync();changed();if(refit)fitBoth();
  const label=result.innerText.replace(/\n/g,' · ');
  $('#measure-announcement').textContent=letter(which)+' '+asText(p)+'. '+label;
 }
 function visibleOnDrawing(p){
  const state=stateOf();
  return source.atLayer(p,state.layer)||!!(state.reveal!=null&&state.against&&source.atLayer(p,state.against));
 }
 function place(point,res,{touch=false,free=false,event}={}){
  if(!active)return;
  if(!snap||free)return source.plain(Math.round(point[0]*1e6),Math.round(point[1]*1e6),true);
  return source.nearest(point,res,layerAt(event),touch);
 }
 function hit(xy,res,event){
  const p=place(xy,res,{event,touch:event?.pointerType!=='mouse',free:!!event?.shiftKey});
  if(p)setPoint(p);
  else notify(snap&&!event?.shiftKey?'No pad or via here. Zoom in or turn Snap off.':'Choose a point within the board bounds.');
 }
 function hover(xy,res,e){
  if(!active)return;
  const p=xy&&next!==-1?place(xy,res,{event:e,free:!!e?.shiftKey}):null;
  if(preview?.key!==p?.key){preview=p||null;draw();read()}
  return p?stamp(p)+' · '+xyText(p,'mm',p.type==='free'?3:6)+' mm':'';
 }
 function hint(){
  if(!active)return '';
  if(next===-1&&!cut.disabled)return handset()?'Tap distance for details and section.':'Open the cross section to inspect A–B, or select the distance for details.';
  if(next===-1)return handset()?'Tap distance for details.':'Select a new starting point or edit A or B. Open the distance for details.';
  const n=letter(next);
  if(!snap)return 'Place '+n+' freely. Position is approximate.';
  return handset()?'Tap a pad or via, or choose '+n+' by name.':
    'Choose '+n+' on the board or by name. Shift-click places a free point.';
 }
 function read(){
  const [a,b]=points.map((p,i)=>i===next&&preview?preview:p);
  let large,small;
  if(a&&b){
   const d=displacement(a,b),k=unit==='µm'?2:unit==='mil'?3:4;
   large=(d.approx?'≈ ':'')+value(d.length,unit,k)+' '+unit;
   small='ΔX '+signed(d.x,unit,k)+'   ΔY '+signed(d.y,unit,k);
  }else{
   large='Distance';small='Choose '+letter(next);
  }
  result.querySelector('span').textContent=large;
  result.querySelector('small').textContent=small;
  result.classList.toggle('pending',!!preview);
  result.disabled=!points.every(Boolean);
  result.setAttribute('aria-label',large+'. '+small+'. Measurement details and units.');
 }
 function visual(m,w,h){
  if(!active)return;
  const state=stateOf(),layer=state.layer+(state.reveal!=null&&state.against?' '+state.against:'');
  if(view&&(m.a!==view.m.a||m.b!==view.m.b||m.e!==view.m.e||m.f!==view.m.f||layer!==view.layer)&&preview){
   preview=null;read();
  }
  const switchLayer=view&&view.layer!==layer;
  view={m,w,h,layer};if(switchLayer)sync();else draw();
 }
 function draw(){
  if(!active||!view){line.replaceChildren();return}
  const {m,w,h}=view;
  const pair=points.map((point,j)=>{
   const p=j===next&&preview?preview:point;
   if(!p)return null;
   const x=p.x/1e6,y=p.y/1e6;
   return [x*m.a+y*m.c+m.e,x*m.b+y*m.d+m.f,p.type==='free',!visibleOnDrawing(p)];
  });
  const [a,b]=pair;
  let out='';
  if(a&&b){
   const [x,y]=a,[u,v]=b;
   const d='M'+x+','+y+'L'+u+','+v;
   const dx=Math.abs(u-x),dy=Math.abs(v-y);
   const path=Math.abs(m.a)>Math.abs(m.b)?'H'+u+'V'+v:'V'+v+'H'+u;
   if(dx>28&&dy>28)out+='<path class="delta" d="M'+x+' '+y+path+'"/>';
   out+='<path class="base" d="'+d+'"/><path class="axis" d="'+d+'"/>';
  }
  const clamp=(v,size)=>Math.min(size-13,Math.max(13,v));
  for(let j=0;j<2;j++){
   const q=pair[j];if(!q)continue;
   const [x,y,free,off]=q;
   if(x< -8||y< -8||x>w+8||y>h+8)continue;
   const other=pair[1-j];
   const side=other&&Math.abs(x-other[0])>1?Math.sign(x-other[0]):j?1:-1;
   const up=other&&Math.abs(y-other[1])>1?Math.sign(y-other[1]):j?1:-1;
   const lx=clamp(x+side*16,w),ly=clamp(y+up*18,h);
   out+='<g class="tip'+(free?' free':'')+(off?' off-layer':'')+(j===next&&preview?' preview':'')+'">'+
    '<path d="M'+x+' '+y+'L'+lx+' '+ly+'"/><circle cx="'+x+'" cy="'+y+'" r="4.4"/>'+
    '<circle cx="'+lx+'" cy="'+ly+'" r="10.7"/><text x="'+lx+'" y="'+(ly+4)+'">'+letter(j)+'</text></g>';
  }
  line.setAttribute('viewBox','0 0 '+w+' '+h);line.innerHTML=out;
 }
 function showHits(reset=true){
  const layer=stateOf().layer;
  const {rows,exact}=source.lookup(query.value,kind.value,layer);
  const count=rows.length;
  hitList=rows.slice(0,80);
  $('#anchor-count').textContent=count?(count>80?'First 80 of ':'')+count.toLocaleString('en-US')+(count===1?' position':' positions')+(exact>1?' · '+exact+' exact matches':''):'No matching position. Try another name or layer.';
  results.replaceChildren();
  for(const point of hitList){
   const b=document.createElement('button');b.type='button';b.dataset.point=point.key;
   const name=document.createElement('b'),net=document.createElement('span'),position=document.createElement('span');
   name.textContent=point.title;net.textContent=typeNote(point);
   position.textContent=xyText(point)+' mm';
   b.append(name,net,position);b.addEventListener('click',()=>chose(point));
   results.append(b);
  }
  if(reset)results.scrollTop=0;
 }
 function chose(point){
  choose.close();setPoint(point,editing,true);
  canvas.focus({preventScroll:true});
 }
 function focusAt(j){
  editing=j;preview=null;read();draw();query.value='';kind.value='all';
  $('#choose-point-title').textContent='Choose point '+letter(j);
  const p=points[j];
  form.elements.x.value=p?value(p.x):'';form.elements.y.value=p?value(p.y):'';
  form.querySelector('[role=alert]').textContent='';
  form.querySelector('.measure-note').textContent='From the top left of the front outline. X increases to the right and Y down, even when the view is rotated or flipped. Board bounds are '+board.size.map(n=>value(n)).join(' × ')+' mm.';
  $('#on-board').textContent='Choose '+letter(j)+' on the drawing';
  selectSource(p?.type==='xy'?'xy':'contact',false);
  choose.showModal();
  if(!handset())(mode==='contact'?query:form.elements.x).focus();
 }
 function selectSource(name,focus=true){
  mode=name;
  choose.querySelectorAll('[data-source]').forEach(n=>pressed(n,name===n.dataset.source));
  $('#anchor-pick').hidden=name!=='contact';form.hidden=name!=='xy';
  if(name==='contact')showHits();
  if(focus)(name==='contact'?query:form.elements.x).focus();
 }
 form.onsubmit=e=>{
  e.preventDefault();
  const fields=[form.elements.x,form.elements.y];
  const coords=fields.map(f=>f.value.trim().replace(',','.'));
  const err=form.querySelector('[role=alert]');
  if(!coords.every(v=>/^(?:\d{1,6}(?:\.\d{0,6})?|\.\d{1,6})$/.test(v))){
   err.textContent='Enter a value in mm with up to six decimal places.';return;
  }
  const nm=coords.map(v=>Math.round(Number(v)*1e6));
  const bad=nm.findIndex((n,j)=>!inRange(n,board.size[j]));
  if(bad!==-1){
   err.textContent=(bad?'Y':'X')+' must be between 0 and '+value(board.size[bad])+' mm.';
   fields[bad].focus();return;
  }
  chose(source.plain(...nm));
 };
 function details(){
  if(!points.every(Boolean))return;
  const [a,b]=points,d=displacement(a,b);
  const angle=d.angle===null?'No direction':Number((d.angle%360).toFixed(4))%360+'°';
  const values=[
   ['Point A',asText(a,unit)],['Point B',asText(b,unit)],
   ['Distance',(d.approx?'≈ ':'')+value(d.length,unit)+' '+unit],
   ['ΔX',signed(d.x,unit,6)+' '+unit],['ΔY',signed(d.y,unit,6)+' '+unit],['Angle',angle]];
  const id=board.name+' · '+board.revision;
  const note=(d.approx?'Free points are approximate. ':'')+'Planar distance from A to B. From the top left of the front outline, X increases right and Y down. Angles run clockwise from +X. Layer depth is excluded.';
  detail.querySelector('.measure-note').textContent=note;
  const body=$('#measured-data');body.replaceChildren();
  $('#measurement-source').textContent=id;
  for(const [label,text]of values){
   const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=label;dd.textContent=text;row.append(dt,dd);body.append(row);
  }
  detail.querySelectorAll('[data-unit]').forEach(n=>pressed(n,n.dataset.unit===unit));
  copy.hidden=true;
  copy.value=[id,...values.map(row=>row.join('\t')),note,location.href].join('\n');
  if(!detail.open)detail.showModal();
 }
 $('#copy-dimensions').onclick=async()=>{
  try{await navigator.clipboard.writeText(copy.value);detail.close();notify('Measurement copied')}
  catch{copy.hidden=false;copy.select()}
 };
 $('#switch-ends').onclick=()=>{points.reverse();sync();changed();details()};
 detail.querySelectorAll('[data-unit]').forEach(n=>n.onclick=()=>{
  unit=n.dataset.unit;sync();changed();details();
 });
 choose.querySelectorAll('[data-source]').forEach(n=>n.onclick=()=>selectSource(n.dataset.source));
 $('#on-board').onclick=()=>{
  next=editing;points[next]=null;
  choose.close();sync();changed();canvas.focus({preventScroll:true});
 };
 pending.forEach((node,i)=>node.onclick=()=>focusAt(i));
 query.oninput=kind.onchange=()=>showHits();
 query.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='ArrowDown'){e.preventDefault();results.firstElementChild?.focus()}
  if(e.key==='Enter'&&hitList.length){
   e.preventDefault();
   const exact=source.lookup(query.value,kind.value,stateOf().layer).exact;
   if(hitList.length===1||exact===1)chose(hitList[0]);
   else results.firstElementChild?.focus();
  }
 };
 results.onkeydown=e=>{
  if(e.key==='ArrowDown'){e.preventDefault();e.target.nextElementSibling?.focus()}
  if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||query).focus()}
 };
 button.onclick=start;
 result.onclick=details;
 fit.onclick=fitBoth;
 clear.onclick=()=>{
  points=[null,null];preview=null;next=0;sync();changed();canvas.focus({preventScroll:true});
 };
 toggle.onclick=()=>{snap=!snap;preview=null;sync();changed()};
 return {reset,begin,start,stop,hit,hover,hint,visual,write,fitBoth,get active(){return active},
  get bounds(){return active?box(points):undefined},
  accept(sel){
   if(!active)return false;
   const p=source.anchor(sel);if(!p)return false;setPoint(p,next,true);return true;
  }};
}
