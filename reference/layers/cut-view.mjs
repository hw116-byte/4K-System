import {buildPlot,clamp,number as fmt} from './section-plot.mjs?v=5';
import {sample,readIntervals,rowName,table} from './read-section.mjs?v=5';
import {cutter} from './profile.mjs?v=5';
const $=s=>document.querySelector(s);
const set=(s,msg)=>{const node=$(s);if(node.textContent!==msg)node.textContent=msg};
const press=(btn,v)=>btn.setAttribute('aria-pressed',String(!!v));
const tiny=(mm,n=5)=>Math.abs(mm)>0&&Math.abs(mm)<.1?fmt(mm*1000,4)+' µm':fmt(mm,n)+' mm';
const diameter=h=>h.slot?fmt(h.diameter/1e6)+' × '+fmt(h.slot/1e6)+' mm slot':'Ø '+tiny(h.diameter/1e6,6);
const confidence=(a,b)=>a.type==='free'||b.type==='free';
const param=(q,k,f)=>{
 const raw=q.get(k);return raw&&raw.length<26&&/^-?\d+(?:\.\d+)?$/.test(raw)&&Number.isFinite(+raw)?+raw:f;
};
export function inspect(model,{board,a,b,query,source,layer},changed){
 const ac=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:ac.signal});
 const intervals=readIntervals(model),line=cutter(a,b);
 const {rows,actual,start,end,length,height}=model,total=end-start;
 const maxZoom=Math.max(1,Math.min(2048,total/.045));
 const rowInit=rows.findIndex(row=>row.key===layer);
 const first=rowInit===-1?rows.findIndex(row=>row.pos===0):rowInit;
 let row=rows[Math.trunc(param(query,'depth',first))]||rows[first];
 let t=clamp(param(query,'at',0),start,end),locked=query.has('at');
 let view={equal:actual&&query.get('scale')==='equal',center:clamp(param(query,'center',length/2),start,end),
   zoom:clamp(param(query,'scale',1),1,maxZoom)};
 let plot=null,refit=null,offset=0;
 const approx=confidence(a,b);
 const canvas=$('#cut-plot'),selector=$('#cut-layer'),pin=$('#cut-lock'),pan=$('#cut-pan'),slider=pan.querySelector('input');
 const fit=$('#cut-fit'),same=$('#cut-true'),less=$('#cut-less'),more=$('#cut-more');
 const jump=$('#cut-open-layer'),via=$('#cut-hole'),status=$('#cut-feature-note');
 const drills=$('#cut-drills'),list=$('#cut-list'),spans=$('#cut-spans');
 let expanded=locked&&query.get('drills')==='1',group='';
 spans.replaceChildren();
 const guided=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
 const nav=location.origin+location.pathname;
 const qBase=new URLSearchParams(location.search);
 const ret=qBase.get('from');
 function link(params){
  const q=new URLSearchParams({board:board.key,...params});
  if(ret&&ret.length<701)q.set('from',ret);
  return nav+'?'+q.toString();
 }
 function flat(extra){
  const params={view:'flat',layer:row.key,measure:a.key+'~'+b.key};
  for(const k of ['flip','rotate','snap','unit'])if(qBase.has(k))params[k]=qBase.get(k);
  return link({...params,...extra});
 }
 function write(q){
  if(locked){q.set('at',fmt(t,9));q.set('depth',row.i)}
  if(locked&&expanded)q.set('drills','1');
  if(view.equal||view.zoom>1.000001){
   q.set('scale',view.equal?'equal':fmt(view.zoom,6));
   q.set('center',fmt(view.center,8));
  }
 }
 function showDrills(q){
  const column=model.holes.filter(h=>t>=h.from&&t<h.to).sort((a,b)=>a.first-b.first||a.last-b.last);
  const signature=column.map(h=>h.key).join('/');
  const many=column.length>1;
  if(!many||!locked)expanded=false;
  list.hidden=!many;drills.hidden=!expanded;
  list.setAttribute('aria-expanded',expanded);
  if(!many)return;
  set('#cut-list',expanded?'Hide drills':column.length+' drills');
  if(!expanded)return;
  set('#cut-drill-heading','Drills at '+tiny(t)+' from A');
  set('#cut-drills p','Select a span to inspect it. A shared copper layer can contain more than one drill.');
  if(group!==signature){
   group=signature;
   spans.replaceChildren();
   for(const h of column){
    const v=source.decode(h.key);
    const item=document.createElement('div'),button=document.createElement('button'),title=document.createElement('b');
    button.type='button';button.dataset.drill=h.key;
    title.textContent=v.title;
    const note=document.createElement('span'),size=document.createElement('span'),detail=document.createElement('a');
    note.textContent=h.shape+' · L'+(h.first+1)+'–L'+(h.last+1);
    size.textContent=diameter(h);
    detail.textContent='Details';detail.setAttribute('aria-label','Open '+v.title+' details');
    detail.href=v.type==='via'?link({view:'section',via:v.i}):link({view:'flat',pad:v.i});
    button.append(title,note,size);
    button.onclick=()=>{
     const first=rows.find(r=>r.pos===h.first);
     choose(t,actual&&h.last>h.first?rows[first.i+1]:first);
    };
    item.append(button,detail);spans.append(item);
   }
  }
  for(const b of spans.querySelectorAll('[data-drill]'))press(b,q.drills.some(h=>h.key===b.dataset.drill));
 }
 function inspectPoint(){
  if(!plot)return;
  plot.cursor(t,row,locked);
  selector.value=String(row.i);
  const q=sample(intervals[row.i],t),h=q.hole;
  const front=line.point(t);
  const readings=[(approx?'≈ ':'')+tiny(t),front.map(v=>fmt(v,5)).join(', ')+' mm',
   actual?fmt(row.top,6)+' – '+fmt(row.bottom,6)+' mm':'Unspecified',
   actual?fmt(row.t/1000,3)+' µm':'Unspecified',
   (Math.abs(q.left-start)<1e-9||Math.abs(q.right-end)<1e-9?'≥ ':'')+tiny(q.right-q.left)];
  const ref=h&&source.decode(h.key);
  const layerSpan=h&&'L'+(h.first+1)+'–L'+(h.last+1);
  const details=q.drills.length>1?q.drills.map(d=>source.decode(d.key).title+' (L'+(d.first+1)+'–L'+(d.last+1)+')'):
   h?[ref?.title,layerSpan,diameter(h),ref?.name]:
   row.kind==='dielectric'?[row.material||rowName(row)]:
   row.kind==='mask'?[rowName(row),row.key]:[board.aliases[row.key]===row.key?'Layer '+(row.pos+1):board.aliases[row.key],row.key];
  const caption=details.filter(Boolean).join(' · ');
  if(status.textContent!==caption){status.textContent=caption;status.title=caption}
  set('#cut-feature',q.name);
  for(let i=0;i<readings.length;i++)set('#cut-stat-'+i,readings[i]);
  const message=[rowName(row),q.name,readings[0]+' from A',locked?'Pinned':''].filter(Boolean).join(', ');
  canvas.setAttribute('aria-valuenow',fmt(t,9));canvas.setAttribute('aria-valuetext',message);
  canvas.dataset.plane=row.i;canvas.dataset.at=fmt(t,9);canvas.dataset.feature=q.name;
  press(pin,locked);
  pin.title=locked?'Release reading':'Pin reading';pin.setAttribute('aria-label',pin.title);
  if(row.kind==='dielectric'){
   jump.textContent='View stack';jump.href=link({view:'section',section:row.i});
  }else{
   jump.textContent='Open '+row.key;jump.href=flat();
  }
  showDrills(q);
  via.hidden=!ref||!list.hidden;
  if(ref){
   if(ref.type==='via'){
    via.textContent='Via details';via.href=link({view:'section',via:ref.i});
   }else{via.textContent='Locate hole';via.href=flat({pad:ref.i})}
  }
  set('#cut-guidance',locked?'Reading pinned. Select another point or release the pin.':
   guided()?'Move over the section to inspect a layer. Click to pin a reading.':'Tap the section to pin a reading. Use the layer menu for thin features.');
 }
 function draw(){
  if(ac.signal.aborted)return;
  plot=buildPlot(canvas,model,view);if(!plot)return;
  const {from,to,dx,dy,span,middle}=plot.projection;
  view.center=middle;
  if(t<from||t>to)t=clamp(t,from,to);
  canvas.setAttribute('aria-valuemin',fmt(from,9));canvas.setAttribute('aria-valuemax',fmt(to,9));
  canvas.dataset.start=fmt(from,9);canvas.dataset.end=fmt(to,9);
  const delta=total-span,actualZoom=total/span;
  same.hidden=!actual;press(same,view.equal);press(fit,!view.equal&&view.zoom<1.000001);
  more.disabled=actualZoom>=maxZoom-1e-7;less.disabled=actualZoom<1.000001&&!view.equal;
  pan.hidden=delta<.000001;
  if(!pan.hidden){
   slider.value=Math.round((from-start)/delta*1e6);
   slider.setAttribute('aria-valuetext',tiny(from,4)+' to '+tiny(to,4));
   const labels=pan.querySelectorAll('span');labels[0].textContent=tiny(from,4);labels[1].textContent=tiny(to,4);
  }
  const factor=dx/dy;
  let label='Order only · Depth unknown';
  if(actual)label=view.equal?'Equal scales':Math.abs(factor-1)<.00005?'Equal scales':
   (factor>1?'Width':'Height')+' ×'+fmt(factor>1?factor:1/factor,2);
  set('#cut-scale',label);
  inspectPoint();
 }
 function schedule(){
  if(refit!==null)return;
  refit=requestAnimationFrame(()=>{refit=null;draw()});
 }
 function choose(at,plane,stay=true){
  t=clamp(at,start,end);row=plane||row;
  locked=stay;
  if(plot&&(t<plot.projection.from||t>plot.projection.to)){
   view.center=t;draw();
  }else inspectPoint();
  if(locked)changed();
 }
 function zoom(amount){
  const factor=total/(plot?.projection.span||total);
  view={zoom:clamp(amount*factor,1,maxZoom),center:t,equal:false};
  draw();changed();
 }
 function pinning(){locked=!locked;inspectPoint();changed()}
 selector.replaceChildren();
 for(const r of rows){
  const option=new Option(rowName(r),String(r.i));selector.add(option);
 }
 document.querySelectorAll('[data-limit]').forEach(btn=>{
  const i=+btn.dataset.limit,p=i?b:a;
  btn.querySelector('span').textContent=p.title;
  btn.title='Inspect '+p.title;
  on(btn,'click',()=>choose(i?length:0,row));
 });
 set('#cut-length',(approx?'≈ ':'')+tiny(length,6));
 const foot=actual?fmt(height,6)+' mm including masks. ':'Layer order only. This file has no material thicknesses. ';
 const flagged=rows.some(r=>/provisional|placeholder|confirm with|trial/i.test(r.material));
 set('#cut-foot',foot+(flagged?'Some material choices are provisional. ':'')+(approx?'Free points are approximate. ':'')+'Distances follow the cut. Drill sizes are nominal. Plating and taper are omitted.');
 const visible=new Set(rows.filter(r=>r.kind==='dielectric').map(r=>r.type));
 for(const tag of document.querySelectorAll('#cut-legend span')){
  const kind=tag.textContent.toLowerCase();
  tag.hidden=kind==='drill'?!model.holes.length:['core','prepreg'].includes(kind)&&!visible.has(kind);
 }
 on(selector,'change',()=>choose(t,rows[+selector.value]));
 on(list,'click',()=>{
  expanded=!expanded;locked=true;
  inspectPoint();changed();
  if(expanded)drills.scrollIntoView({block:'nearest'});
 });
 on(pin,'click',pinning);
 on(fit,'click',()=>{view={equal:false,zoom:1,center:length/2};draw();changed()});
 on(same,'click',()=>{view={equal:true,zoom:1,center:t};draw();changed()});
 on(more,'click',()=>zoom(2));on(less,'click',()=>zoom(.5));
 on(slider,'input',()=>{
  if(!plot)return;
  const {span,middle}=plot.projection;
  const next=start+span/2+(total-span)*+slider.value/1e6;
  t=clamp(t+next-middle,start,end);view.center=next;
  draw();changed();
 });
 function target(e,commit){
  if(!plot||e.isPrimary===false)return;
  const p=plot.projection,r=canvas.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;
  if(py<p.top-7||py>p.top+p.height+7||px<p.x(p.from)-6||px>p.x(p.to)+6)return;
  const z=p.zAt(py);
  const plane=rows.find(r=>r.top<=z&&r.bottom>z)||rows.at(-1);
  choose(p.pos(px),plane,commit);
 }
 on(canvas,'pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);offset=e.pointerId;
  target(e,true);
 });
 on(canvas,'pointermove',e=>{
  if(e.buttons===1&&e.pointerId===offset)target(e,true);
  else if(!locked&&e.pointerType!=='touch')target(e,false);
 });
 on(canvas,'lostpointercapture',()=>{offset=0});
 on(canvas,'keydown',e=>{
  if(!plot||e.metaKey||e.ctrlKey||e.altKey)return;
  const step=e.shiftKey?.001:plot.projection.span/140;
  switch(e.key){
   case 'ArrowRight':choose(t+step);break;
   case 'ArrowLeft':choose(t-step);break;
   case 'ArrowUp':choose(t,rows[Math.max(0,row.i-1)]);break;
   case 'ArrowDown':choose(t,rows[Math.min(row.i+1,rows.length-1)]);break;
   case 'Home':choose(0);break;
   case 'End':choose(length);break;
   case 'Enter':case ' ':pinning();break;
   case '+':case '=':zoom(2);break;
   case '-':zoom(.5);break;
   default:return;
  }
  e.preventDefault();
 });
 on($('#cut-table'),'click',()=>{
  const content=table(board,model,intervals,a,b);
  const href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.download=board.key+'-section-'+a.key+'-'+b.key+'.csv';
  link.href=href;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
 });
 const observer=new ResizeObserver(schedule);observer.observe(canvas);draw();
 return {write,destroy(){
  ac.abort();observer.disconnect();if(refit!==null)cancelAnimationFrame(refit);
  spans.replaceChildren();drills.hidden=true;list.hidden=true;
  canvas.width=1;canvas.height=1;plot=null;
 }};
}
