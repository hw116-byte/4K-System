// Orthographic inspection uses the same native coordinates, part descriptions
// and projected picks as the installed-board viewer. No WebGL dependency.
import {makeProbe} from './probe.mjs?v=5.7';
import {copperControl} from './copper-control.mjs?v=5.6';
import {locateOnImage} from './face-map.mjs?v=5';
import {faceControls,scaleRule} from './face-controls.mjs?v=5.7';
import {updateAddress} from './location.mjs?v=5';
const svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
const linkIcon=svg('<rect x="8.5" y="8" width="12" height="13" rx="2"/><path d="M5.8 16H5a2 2 0 0 1-2-2V4.7a2 2 0 0 1 2-2h8.5a2 2 0 0 1 2 2v.6"/>');
const saved=svg('<path d="M4 13l5 5L20 6"/>');
const original=svg('<path d="M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M14 3h7v7M21 3 10 14"/>');
const cross=svg('<path d="M6 6l12 12M18 6 6 18"/>');
const foil=svg('<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>');
const plus=svg('<path d="M5 12h14M12 5v14"/>'),minus=svg('<path d="M5 12h14"/>');
const selection=['part','pin','pad','via','side3d','bare','locate'];
const empty=new URLSearchParams();
export function openPlate({db,root,button,face,params=empty}){
 const id=db.key,frame=db.surfaceFrame;
 const product=button.closest('.viewer');
 const page='reference/'+id+'/';
 const name=document.querySelector('.product-copy h1').textContent;
 const sub=document.querySelector('.product-copy .eyebrow')?.textContent;
 const dialog=document.createElement('dialog');
 dialog.className='plate-dialog';
 dialog.setAttribute('aria-labelledby','plate-title');
 dialog.innerHTML=`
 <div class="plate-bar">
  <div class="plate-label"><h2 id="plate-title"></h2><div></div></div>
  <div class="plate-controls">
   <div class="plate-faces" role="group" aria-label="Board face">
    <button data-side="top">Front</button><button data-side="bottom">Back</button>
   </div>
   <button class="plate-copper" aria-label="Show copper" aria-pressed="false" aria-keyshortcuts="C" title="Show copper (C)" disabled>${foil}Copper</button>
  </div>
  <div class="plate-options">
   <a class="plate-original" target="_blank" rel="noopener" title="Open original image" aria-label="Open original image in a new tab">${original}</a>
   <button class="plate-link" title="Copy link" aria-label="Copy link">${linkIcon}</button>
   <button class="plate-close" aria-label="Close inspector" title="Close">${cross}</button>
  </div>
 </div>
 <div class="plate-body">
  <div class="plate-frame">
   <div class="plate-surface" role="group" tabindex="0" autofocus>
    <img draggable="false" decoding="async" alt="">
   </div>
   <div class="plate-state" role="status"></div>
   <div class="plate-copy" role="status"></div>
  </div>
  <div class="plate-tools">
   <div class="unit-ruler" hidden><span></span><i></i></div>
   <div class="plate-zoom" role="group" aria-label="Image size">
    <button class="plate-out" aria-label="Zoom out" title="Zoom out">${minus}</button>
    <button class="plate-fit" aria-label="Fit board" title="Fit board">Fit</button>
    <button class="plate-in" aria-label="Zoom in" title="Zoom in">${plus}</button>
   </div>
  </div>
  <p class="plate-tip"><span></span><a class="plate-layers" hidden>Compare layers <span aria-hidden="true">›</span></a></p>
 </div>`;
 const get=sel=>dialog.querySelector(sel);
 const host=get('.plate-frame'),poster=get('.plate-surface'),tools=get('.plate-tools'),image=get('img'),ruler=get('.unit-ruler');
 const status=get('.plate-state'),copy=get('.plate-link'),tip=get('.plate-tip>span'),notice=get('.plate-copy');
 const layers=get('.plate-layers');
 const fit=get('.plate-fit'),increase=get('.plate-in'),decrease=get('.plate-out');
 const tabs=[...dialog.querySelectorAll('.plate-faces button')];
 const source=get('.plate-original');
 const copper=get('.plate-copper');
 get('#plate-title').textContent=name;get('.plate-label div').textContent=sub||'';
 poster.dataset.vertices=db.registration.vertices;
 let probe=null,cycle=0,loading=false,stopped=false,side,registered=false,timeout,saveTimer,current=empty;
 let showCopper=params.get('copper')==='1';
 const address=(mode,pick,inspect)=>{
  const url=new URL(location.href),q=url.searchParams;
  for(const k of [...selection,'split','inspect','copper','camera'])q.delete(k);
  q.set('face',mode);
  if(inspect)q.set('inspect','1');
  if(inspect&&showCopper)q.set('copper','1');
  if(inspect&&registered&&camera.code())q.set('camera',camera.code());
  for(const [k,v]of pick)if(selection.includes(k))q.set(k,v);
  return url;
 };
 const share=pick=>{
  const url=address(side,pick,true);
  url.hash='';return url;
 };
 const replace=q=>{
  current=new URLSearchParams(q);updateAddress(address(side,current,true));updateLayers();
 };
 function updateLayers(){
  layers.hidden=!registered;
  if(!registered)return;
  const url=new URL('reference/layers/',root),q=url.searchParams;
  q.set('board',id);q.set('view','flat');
  q.set('layer',side==='bottom'?'B.Cu':'F.Cu');
  if(side==='bottom')q.set('flip','1');
  q.set('reveal','48');
  if(camera.code())q.set('camera',camera.code());
  q.set('from',page+share(current).search);
  layers.href=url.href;
 }
 layers.onpointerdown=layers.onfocus=layers.oncontextmenu=layers.onclick=updateLayers;
 const camera=faceControls({image,poster,viewport:host,enabled:()=>!stopped&&!loading,
  changed:()=>{
   clearTimeout(saveTimer);
   saveTimer=setTimeout(()=>{
    if(stopped||!registered)return;
    replace(current);probe?.refreshLinks();
   },210);
  },
  paint:scale=>{
   decrease.disabled=scale<=1.00001;increase.disabled=scale>=11.99999;
   fit.textContent=scale<=1.00001?'Fit':Number(scale.toFixed(1))+'×';
   poster.classList.toggle('pannable',scale>1.00001);
   probe?.draw();foilLayer?.draw();
  }});
 function caption(){
  const key=host.dataset.copper,shown=!!key;
  tip.textContent=shown?key+' · Select a pad or via. The copper color is illustrative.':
    matchMedia('(pointer:coarse)').matches?'Tap a part to inspect it. Pinch to zoom.':
    'Select a part or press F to find it. Drag to pan. Scroll to zoom.';
 }
 const foilLayer=copperControl({button:copper,db,image,host,
  fail:message=>{
   clearTimeout(timeout);copy.innerHTML=linkIcon;notice.textContent=message;
   timeout=setTimeout(()=>{notice.textContent=''},3600);
  },
  changed:value=>{
   showCopper=value;caption();replace(current);probe?.refreshLinks();
  }
 });
 copper.onclick=()=>foilLayer.toggle(Number(side==='bottom'));
 function choose(next,q=empty){
  const before=registered;
  const origin=before&&camera.anchor(frame,Number(side==='bottom'));
  const ticket=++cycle;
  const changed=side&&next!==side;
  loading=true;
  side=next;
  probe?.dispose();probe=null;registered=false;
  foilLayer.cancel();
  copper.disabled=true;copper.setAttribute('aria-pressed','false');copper.removeAttribute('aria-busy');
  ruler.hidden=true;
  delete poster.dataset.mode;
  dialog.dataset.side=side;
  const label=next==='top'?'Front':'Back';
  const meta=product.querySelector('[data-view="'+next+'"]').dataset;
  const back=Number(side==='bottom');
  clearTimeout(saveTimer);camera.bind(frame,back);
  const stale=()=>stopped||cycle!==ticket||!dialog.open;
  poster.setAttribute('aria-label',name+' · '+label);
  poster.setAttribute('aria-busy','true');
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.side===side)));
  source.removeAttribute('href');
  image.style.visibility='hidden';
  image.alt=name+' · '+label;
  status.textContent='Loading '+label.toLowerCase()+'…';tip.textContent='';
  replace(q);
  if(changed&&before)camera.restore(origin,frame,back);else camera.reset();
  async function render(){
   for(const [file,mode]of [[meta.art,'full'],[meta.medium,'half'],[meta.fallback,'drawing']]){
    if(!file)continue;
    const src=new URL(file,root).href;
    image.src=src;
    try{await image.decode()}catch{if(stale())return;continue}
    if(stale())return;
    const ratio=mode==='half'?2:1;
    const calibrated=mode!=='drawing'&&image.naturalWidth*ratio===frame.width&&image.naturalHeight*ratio===frame.height;
    // A mismatched cached render cannot be the basis for a registered overlay.
    if(!calibrated&&mode!=='drawing')continue;
    poster.removeAttribute('aria-busy');
    poster.dataset.mode=mode;
    image.style.visibility='';source.href=src;status.textContent='';loading=false;
    if(!calibrated){
     camera.reset();tip.textContent='Original drawing · Drag to pan. Scroll or pinch to zoom.';
     return;
    }
    registered=true;
    const plate=locateOnImage({host,image,frame,side:back,disposed:stale,
     zoom:item=>camera.fit(item,frame,back),
     scale:ppm=>scaleRule(ruler,ppm,ruler.clientWidth-5),
     turn:(s,pick)=>{poster.focus({preventScroll:true});choose(s?'bottom':'top',pick)},
     enter:pick=>{
      const url=address('3d',pick,false);url.hash='';
      location.assign(url);
     }});
    plate.copper=()=>!!host.dataset.copper;
    plate.framing=camera.code;
    const assembly={base:root,bridge:db,viewer:dialog,
     origin:pick=>page+share(pick).search,
     change:pick=>{camera.release();replace(pick)}};
    probe=makeProbe({id,host,surface:poster,tools,assembly,plate,
     requestDraw:()=>requestAnimationFrame(()=>{if(!stale())probe?.draw()})});
    ruler.hidden=false;camera.move();
    caption();copper.disabled=false;
    if(showCopper)foilLayer.show(back);
    const restored=camera.openCamera(q.get('camera'));
    if(q!==empty)probe.loadSelection(q,!restored);
    updateLayers();
    return;
   }
   if(stale())return;
   poster.removeAttribute('aria-busy');loading=false;
   status.textContent='The drawing couldn’t load. ';
   const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>choose(side,q);
   status.append(retry);
  }
  render();
 }
 tabs.forEach(t=>t.onclick=()=>{if(t.dataset.side!==side)choose(t.dataset.side)});
 fit.onclick=()=>camera.reset();increase.onclick=()=>camera.zoom(1.32);decrease.onclick=()=>camera.zoom(1/1.32);
 get('.plate-close').onclick=()=>dialog.close();
 copy.onclick=async()=>{
  replace(current);
  const link=share(current).href;
  try{
   await navigator.clipboard.writeText(link);
   if(stopped)return;
   clearTimeout(timeout);copy.innerHTML=saved;notice.textContent='Link copied';
   timeout=setTimeout(()=>{copy.innerHTML=linkIcon;notice.textContent=''},1800);
  }catch{if(!stopped)window.prompt('Copy this link',link)}
 };
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea'))return;
  dialog.classList.remove('plate-initial');
  if(e.key.toLowerCase()==='c'&&!e.repeat){e.preventDefault();copper.click()}
  if(['+','=','-','0'].includes(e.key)){
   e.preventDefault();if(e.key==='0')camera.reset();else camera.zoom(e.key==='-'?1/1.32:1.32);
  }
  if(tabs.includes(e.target)&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
   const next=e.key==='Home'?tabs[0]:e.key==='End'?tabs[1]:tabs.find(t=>t!==e.target);
   e.preventDefault();next.focus();next.click();
  }
 });
 dialog.addEventListener('close',()=>{
  stopped=true;cycle++;clearTimeout(timeout);clearTimeout(saveTimer);probe?.dispose();foilLayer?.close();camera.disconnect();dialog.remove();
  const active=product.querySelector('[data-view][aria-pressed="true"]')?.dataset.view;
  if(active!==side||!button.querySelector('.mainimg.studio'))product.querySelector('[data-view="'+side+'"]').click();
  updateAddress(address(side,empty,false));button.focus({preventScroll:true});
 },{once:true});
 if(params!==empty)dialog.classList.add('plate-initial');
 document.body.append(dialog);dialog.showModal();choose(face,params);
}
