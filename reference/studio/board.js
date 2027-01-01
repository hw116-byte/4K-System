/* Entry points from a component sheet. Native pad indices disambiguate
 * repeated pad numbers and unnumbered mechanical drills. */
'use strict';
(()=>{
 const manifest=document.getElementById('board-bridge');
 if(!manifest)return;
 const db=JSON.parse(manifest.textContent),key=db.key;
 const root=new URL(document.body.dataset.base||'./',location.href);
 const lookup=document.getElementById('contacts'),holder=document.getElementById('contact-tools');
 const destination='reference/'+key+'/';
 const get=id=>document.getElementById(id);
 const inspection=get('inspect-object'),trace=get('inspect-net'),info=get('object-note');
 function target(data,from){
  const link=new URL('reference/layers/',root),q=link.searchParams;
  q.set('board',key);
  for(const [k,v] of Object.entries(data))if(v!=null)q.set(k,String(v));
  q.set('from',destination+from);return link.href;
 }
 function update(selection){
  holder.hidden=!selection;
  if(!selection)return;
  const {index,row,hole,mode}=selection;
  const pin=mode==='pins',contact=pin&&!hole;
  const id=row[0],number=contact?row[1]:null;
  const ref=contact?id+'.'+number:id;
  const side=row[pin?3:2],place=side==='Back'?'B.Cu':'F.Cu';
  const pad=!pin?undefined:hole?db.holes[index]:db.explicit[index];
  const f=new URLSearchParams({find:ref,list:mode});
  if(contact&&get('pin-zoom')?.getAttribute('aria-pressed')==='true')f.set('detail','pin');
  const from='?'+f+'#contacts';
  const plane={view:'flat',part:id,pin:number,pad,layer:place};
  if(db.surfaceFrame){
   plane.reveal=39;
   if(side==='Back')plane.flip=1;
  }
  inspection.href=target(plane,from);
  const space=new URL(destination,root);
  for(const [k,v] of Object.entries({face:'3d',part:id,pin:number,pad}))if(v!=null)space.searchParams.set(k,v);
  const locate=get('inspect-space');
  if(locate){
   locate.href=space.href;locate.setAttribute('aria-label','See '+ref+' in 3D');
  }
  const surface=get('inspect-surface');
  if(surface&&db.surfaceFrame){
   space.searchParams.set('face',side==='Back'?'bottom':'top');
   space.searchParams.set('inspect','1');
   surface.href=space.href;surface.hidden=false;
   surface.setAttribute('aria-label','See '+ref+' on the board');
  }
  const comparison=get('mc-compare');
  if(comparison){
   const linked=contact&&/^MC[123]$/.test(id)&&/^[1-9]\d*$/.test(number);
   comparison.hidden=!linked;
   if(linked){
    const url=new URL('reference/xem8305/',root);
    url.searchParams.set('mc',ref);url.hash='interfaces';
    comparison.href=url.href;
    comparison.setAttribute('aria-label','Compare '+ref+' across XEM8305 carriers');
   }else comparison.removeAttribute('href');
  }
  const label=hole?'Locate hole':contact?'Locate pad':'Inspect footprint';
  inspection.textContent=label;
  inspection.setAttribute('aria-label',label+' for '+ref+' in the layer viewer');
  const net=contact&&row[2]&&row[2]!=='NC'?(Object.hasOwn(db.names,row[2])?db.names[row[2]]:row[2]):'';
  trace.hidden=!net;
  if(net){
   // Let the native net inspector choose a copper layer with routed geometry.
   trace.href=target({view:'flat',net},from);
   trace.setAttribute('aria-label','Follow '+net+' on this board');
  }else trace.removeAttribute('href');
  let text='';
  if(!pin){
   const [n,dnp,excluded]=db.parts[index];
   text=n.toLocaleString('en-US')+(n===1?' pad':' pads');
   if(dnp)text+=' · Do not populate';
   if(excluded)text+=' · Excluded from BOM';
  }else if(hole)text='The CSV uses 1 for this unnumbered hole.';
  else if(db.faces?.[index])text='Back pad. The pinout CSV lists the footprint side.';
  else if(pad!=null)text='This pad number appears more than once.';
  if(Object.hasOwn(db.modelNotes||{},id))text=[text,db.modelNotes[id]].filter(Boolean).join(' · ');
  info.hidden=!text;info.textContent=text;
  holder.dataset.ref=ref;
 }
 let selected=null,drawing=null,active=false,loaded=null,leaving=false;
 function artwork(){
  if(leaving||!active||!selected)return;
  if(drawing){drawing.show(selected);return}
  if(!loaded)loaded=import(new URL('reference/studio/locator.mjs?v=5.1',root))
   .then(m=>{
    if(leaving){loaded=null;return}
    drawing=m.locator(get('map'),db);
    if(selected&&active)drawing.show(selected);
   })
   .catch(()=>{loaded=null});
 }
 addEventListener('pagehide',()=>{leaving=true});
 addEventListener('pageshow',e=>{if(e.persisted){leaving=false;artwork()}});
 lookup.addEventListener('pcb-selection',e=>{selected=e.detail;update(selected);artwork()});
 if('IntersectionObserver'in window){
  new IntersectionObserver(entries=>{
   active=entries[entries.length-1].isIntersecting;artwork();
  },{rootMargin:'100px 0px'}).observe(get('map'));
 }else active=true;
 const zoom=get('pin-zoom');
 if(zoom)new MutationObserver(()=>update(selected)).observe(zoom,{attributes:true,attributeFilter:['aria-pressed']});
 const link=get('open-board-layers');
 const product=document.querySelector('.viewer');
 const button=product?.querySelector('.magnify');
 const side=()=>product?.querySelector('[data-view][aria-pressed="true"]')?.dataset.view;
 let opening=false;
 async function inspect(e,params){
  const face=side();
  // A preview can fall back to the archive drawing during a transient
  // fetch failure. Retry the calibrated sources whenever the user reopens.
  if(!db.surfaceFrame||!['top','bottom'].includes(face)||!button)return;
  e?.preventDefault();e?.stopImmediatePropagation();
  if(leaving||opening||document.querySelector('.plate-dialog[open]'))return;
  opening=true;
  try{
   const {openPlate}=await import(new URL('reference/studio/face-dialog.mjs?v=5.7',root));
   if(!leaving&&face===side())openPlate({db,root,face,button,params});
  }catch{
   if(!leaving&&face===side()&&!document.querySelector('dialog[open]'))button.onclick?.();
  }finally{opening=false}
 }
 if(db.surfaceFrame){
  button?.addEventListener('click',e=>inspect(e),true);
  addEventListener('DOMContentLoaded',()=>{
   const params=new URLSearchParams(location.search);
   if(params.get('inspect')==='1')inspect(null,params);
  },{once:true});
 }
 if(link){
  const view=document.querySelector('.viewer .switch');
  const refresh=()=>{
   const face=view?.querySelector('[aria-pressed="true"]')?.dataset.view;
   const plane=face==='top'||face==='bottom';
   button?.setAttribute('aria-label',plane&&db.surfaceFrame?'Inspect the '+(face==='top'?'front':'back')+' of this board':'Enlarge drawing');
   const details=plane?{view:'flat',layer:face==='top'?'F.Cu':'B.Cu'}:{};
   if(face==='bottom')details.flip=1;
   if(plane&&db.surfaceFrame)details.reveal=48;
   link.href=target(details,face&&face!=='iso'?'?face='+face:'');
   link.textContent=plane?(db.surfaceFrame?'Reveal copper':face==='top'?'Front copper':'Back copper'):'Explore layers';
  };
  if(view)new MutationObserver(refresh).observe(view,{subtree:true,attributeFilter:['aria-pressed'],attributes:true});
  refresh();
 }
})();
