// Each product page retains a static poster if the optional illustration
// cannot start. Controls are offered only after a usable frame is drawn.
import {updateAddress} from './location.mjs?v=5';
const host=document.getElementById('inside');
if(host)install(host);

function install(section){
 const $=q=>section.querySelector(q);
 const data=JSON.parse($('#foil-data').textContent);
 const stage=$('.foil-stage'),canvas=$('#foil-stack'),controls=$('.foil-controller');
 const target=$('#open-foil'),details=$('#open-section'),range=$('#foil-range'),readout=$('#foil-readout'),hint=$('#foil-hint');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const values=data.amount,root=new URL('../../',import.meta.url),origin=data.origin||'';
 const overview=readout.textContent;
 const posterHint=hint.textContent;
 const ledger=$('.foil-metrics');
 const headline=$('#foil-title'),kicker=$('.foil-kicker'),copy=$('.foil-copy');
 const cells=ledger?[kicker.firstChild,$('.foil-kicker span'),headline.firstChild,$('#foil-title span'),copy,...ledger.querySelectorAll('dt,dd')]:[];
 const defaults=cells.map(node=>node.textContent);
 const decimal=x=>Number(x.toFixed(6)).toString();
 const microns=mm=>decimal(mm*1000)+' µm';
 const integer=x=>x.toLocaleString('en-US');
 function describe(index,name){
  if(!ledger)return;
  let text=defaults;
  if(index>=0){
   const [key,t,y]=values[index],layer='Layer '+(index+1)+' of '+values.length;
   const [alias,segments,vias,pads,fills]=data.details[index];
   const code=alias||key;
   let title=layer+'.',note=defaults[4];
   if(t!=null){
    title=microns(t)+'.';
    const middle=data.stack/2e6-y;
    const start=decimal(middle-t/2),end=decimal(middle+t/2);
    note='Copper extends from '+start+' to '+end+' mm below the front surface.';
   }
   const side=name.startsWith('Inner')?'Inner copper':name+' copper';
   const runs=segments===0&&fills>0?['Filled zones',integer(fills)]:['Track segments',integer(segments)];
   text=[t==null?'Copper layer':layer,code,side+'.',title,note,...runs,'Via lands',integer(vias),'Pad lands',integer(pads)];
  }
  cells.forEach((node,i)=>{if(node.textContent!==text[i])node.textContent=text[i]});
 }
 const q=new URLSearchParams(location.search);
 let chosen=values.findIndex(row=>row[0]===q.get('foil'));
 let view=null,drawing=null,runner=null,drag=null,near=false,visible=false,presented=false;
 function resource(layer,section=false){
  const link=new URL('reference/layers/',root),params=link.searchParams;
  params.set('board',data.key);
  if(section)params.set('view','section');
  if(layer>=0){
   const key=values[layer][0];
   params.set('layer',key);
   if(!section){
    params.set('view','flat');
    if(data.compare){
     params.set('reveal',43);
     if(key==='B.Cu')params.set('flip','1');
    }
   }
   params.set('from',origin+'?foil='+key+'#inside');
  }else params.set('from',origin+'#inside');
  return link.href;
 }
 function select(index,remember=true,animate=true){
  chosen=index;
  range.value=String(chosen+1);
  const c=values[chosen];
  let label=overview,name='';
  if(c){
   name=chosen===0?'Front':chosen===values.length-1?'Back':'Inner '+chosen;
   const id=ledger&&name.startsWith('Inner')?c[0]:name;
   label='L'+(chosen+1)+' · '+id+(c[1]==null?'':' · '+microns(c[1]));
  }
  describe(chosen,name);
  readout.textContent=label;range.setAttribute('aria-valuetext',label);
  range.style.setProperty('--progress',Number(range.value)/values.length*100+'%');
  target.href=resource(chosen);details.href=resource(chosen,true);
  target.textContent=c?'Inspect layer '+(chosen+1):'Explore layers';
  if(remember){
   const u=new URL(location.href);
   if(c)u.searchParams.set('foil',c[0]);else u.searchParams.delete('foil');
   u.hash='inside';
   updateAddress(u);
  }
  if(view)view.aim(chosen,animate&&!reduced.matches);
 }
 function present(){
  if(!visible||!view)return;
  view.resize();
  view.aim(chosen,!presented&&!reduced.matches&&chosen<0,true);
  presented=true;
  stage.removeAttribute('data-static');
  stage.dataset.ready='true';controls.hidden=false;
  hint.textContent='Drag to rotate. Select a layer to bring it forward.';
 }
 function poster(){
  stage.removeAttribute('data-ready');controls.hidden=true;
  stage.dataset.static='true';presented=false;
  drag=null;cancelAnimationFrame(drawing);drawing=null;
  hint.textContent=chosen<0?posterHint:'Static view · '+overview;
  view?.dispose();view=null;runner=null;
 }
 async function prepare(){
  if(runner||!near)return;
  const job=(async()=>{
   const im=new Image();im.decoding='async';im.src=new URL(data.image,import.meta.url);
   const [{makeFoils}]=await Promise.all([import('./foil.mjs?v=5'),im.decode()]);
   view=makeFoils(canvas,data,im);
   present();
  })();
  runner=job;
  try{await job}catch(error){
   poster();
   if(error.message!=='WebGL is unavailable')console.warn('Using the copper illustration.',error);
  }
 }
 for(const button of section.querySelectorAll('[data-delta]'))button.addEventListener('click',()=>{
  const n=values.length+1;
  select((chosen+1+Number(button.dataset.delta)+n)%n-1);
 });
 range.addEventListener('input',()=>{
  // Avoid flooding history and allocating overlapping transitions during a scrub.
  select(Number(range.value)-1,false,false);
 });
 range.addEventListener('change',()=>select(Number(range.value)-1,true,false));
 $('#foil-reset').addEventListener('click',()=>{view?.resetPose();select(-1)});
 window.addEventListener('popstate',()=>{
  const key=new URLSearchParams(location.search).get('foil');
  const index=values.findIndex(row=>row[0]===key);
  if(index!==chosen)select(index,false,false);
 });
 canvas.addEventListener('pointerdown',e=>{
  if(!view||!e.isPrimary||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,pose:view.pose(),moved:false,touch:e.pointerType==='touch'};
  canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!view)return;
  if(!drag){
   if(e.pointerType==='mouse')canvas.classList.toggle('selectable',view.pick(e.clientX,e.clientY)>=0);
   return;
  }
  if(e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  drag.moved=true;
  if(drawing)cancelAnimationFrame(drawing);
  const pose=drag.pose,flat=drag.touch;
  drawing=requestAnimationFrame(()=>{
   drawing=null;
   view?.turn(pose[0]-dx*155/canvas.clientWidth,pose[1]+(flat?0:dy*82/canvas.clientHeight));
  });
 });
 canvas.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!drag.moved&&view){
   const hit=view.pick(e.clientX,e.clientY);
   if(hit!==-1)select(hit===chosen?-1:hit);
  }
  drag=null;
 });
 for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();poster()});
 canvas.addEventListener('webglcontextrestored',prepare);
 new ResizeObserver(()=>view?.resize()).observe(stage);
 select(chosen,false,false);
 if(!('IntersectionObserver'in window)){near=visible=true;prepare();return}
 // A deep link can move the stage from just outside the viewport to the
 // centre before the first notification. Use the last entry for this target.
 const warmup=new IntersectionObserver((entries,observer)=>{
  if(!entries[entries.length-1].isIntersecting)return;
  near=true;observer.disconnect();prepare();
 },{rootMargin:'170px 0px'});
 const exposure=new IntersectionObserver(entries=>{
  const entry=entries[entries.length-1];
  const was=visible;
  visible=entry.isIntersecting&&entry.intersectionRatio>=.18;
  if(visible&&!was){
   if(presented&&view)view.resume();
   else present();
  }else if(!visible&&was)view?.stop();
 },{threshold:[0,.18]});
 warmup.observe(stage);exposure.observe(stage);
}
