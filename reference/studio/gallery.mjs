// High-resolution CAD plates load only when the user opens the gallery.
// Pan, drag, pinch and keyboard zoom all use the same source coordinates.
const paths={
 close:'M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5',next:'m9 5 7 7-7 7',
 in:'M4.5 12h15M12 4.5v15',out:'M4.5 12h15'
};
function icon(key){
 return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
}
const clamp=(x,low,high)=>Math.max(low,Math.min(x,high));
const middle=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function gallery(){
 const dialog=document.createElement('dialog');
 dialog.className='plates';dialog.setAttribute('aria-labelledby','plate-caption');
 dialog.innerHTML=`<div class="plate-title">
  <div class="plate-heading"><small></small><h2 id="plate-caption" aria-live="polite"></h2></div>
  <div class="plate-meta"><a class="plate-link">View in 3D${icon('next')}</a>
   <button type="button" data-close aria-label="Close" title="Close" autofocus>${icon('close')}</button>
  </div></div>
 <div class="plate-area">
  <div class="plate-window" tabindex="0" role="group" aria-label="CAD image" aria-describedby="plate-help"></div>
  <button type="button" data-previous aria-label="Previous image" title="Previous image">${icon('next')}</button>
  <button type="button" data-next aria-label="Next image" title="Next image">${icon('next')}</button>
 </div>
 <div class="plate-bottom">
  <p class="plate-caption"></p>
  <div class="plate-controls" role="group" aria-label="Zoom">
   <button type="button" data-out aria-label="Zoom out" title="Zoom out">${icon('out')}</button>
   <button type="button" data-fit title="Fit to window" aria-label="Fit to window">Fit</button>
   <button type="button" data-in aria-label="Zoom in" title="Zoom in">${icon('in')}</button>
  </div>
  <p class="plate-count"></p>
 </div>
 <span class="plate-sr" id="plate-help">Click or pinch to zoom. Drag to move. Use plus and minus to zoom, zero to fit and arrow keys to move or change images.</span>
 <span class="plate-sr" id="plate-status" role="status"></span>`;
 document.body.append(dialog);
 const $=s=>dialog.querySelector(s);
 const stage=$('.plate-window'),fit=$('[data-fit]'),minus=$('[data-out]'),plus=$('[data-in]'),link=$('.plate-link');
 const caption=$('.plate-caption'),count=$('.plate-count'),title=$('#plate-caption'),status=$('#plate-status');
 let slides=[],current=0,launch=null,shown=null,request=0,notify=0,frame=0;
 let zoom=1,offset=[0,0],width=0,height=0,iw=0,ih=0,max=5;
 const pointers=new Map();
 let down=null;
 function paint(){
  if(!dialog.open||!shown)return;
  const w=iw*zoom,h=ih*zoom,x=Math.max(0,(w-width)/2),y=Math.max(0,(h-height)/2);
  offset=[clamp(offset[0],-x,x),clamp(offset[1],-y,y)];
  // Explicit pixel dimensions let the browser rasterise fine pads from the
  // original image at each zoom level instead of magnifying a small bitmap.
  Object.assign(shown.style,{width:w+'px',height:h+'px',transform:'translate('+((width-w)/2+offset[0])+'px,'+((height-h)/2+offset[1])+'px)'});
  stage.toggleAttribute('data-zoomed',zoom>1);
  minus.disabled=zoom<=1;plus.disabled=zoom>=max;
  fit.textContent=zoom===1?'Fit':(Math.round(zoom*10)/10).toFixed(1)+'×';
  clearTimeout(notify);notify=setTimeout(()=>{status.textContent=zoom===1?'Image fitted':fit.textContent+' magnification'},190);
 }
 function requestPaint(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()});
 }
 function layout(){
  if(!dialog.open||!shown)return;
  const source=slides[current],{width:w,height:h}=stage.getBoundingClientRect();
  if(!w||!h)return;
  const scale=Math.min(w/source.w,h/source.h);
  if(iw&&ih)offset=[offset[0]*source.w*scale/iw,offset[1]*source.h*scale/ih];
  width=w;height=h;iw=source.w*scale;ih=source.h*scale;
  max=clamp(Math.round(1.65/scale),3,9);zoom=clamp(zoom,1,max);
  paint();
 }
 function adjust(value,from=[0,0],to=from){
  const z=clamp(value,1,max),ratio=z/zoom;
  offset=from.map((p,i)=>to[i]+(offset[i]-p)*ratio);
  zoom=z;requestPaint();
 }
 function local(e){
  const r=stage.getBoundingClientRect();
  return [e.clientX-r.x-width/2,e.clientY-r.y-height/2];
 }
 function setPhoto(src){
  shown=src;shown.draggable=false;shown.alt=slides[current].alt;
  stage.replaceChildren(shown);layout();
 }
 async function select(index){
  const pass=++request;current=(index+slides.length)%slides.length;
  const s=slides[current];
  pointers.clear();down=null;offset=[0,0];zoom=1;iw=ih=0;
  stage.removeAttribute('data-zoomed');stage.removeAttribute('data-quality');
  stage.setAttribute('aria-busy','true');
  title.textContent=s.title;caption.textContent=s.note;
  count.textContent=slides.length>1?String(current+1)+' of '+slides.length:'';
  link.hidden=!s.href;if(s.href)link.href=s.href;else link.removeAttribute('href');
  const sample=new Image();sample.src=s.preview;sample.decoding='async';setPhoto(sample);
  const full=new Image();full.decoding='async';full.fetchPriority='high';full.src=s.full;
  try{
   await full.decode();
   if(pass!==request||!dialog.open)return;
   setPhoto(full);stage.dataset.quality='full';
  }catch{
   if(pass!==request||!dialog.open)return;
   stage.dataset.quality='preview';caption.textContent='Showing a preview. The full image could not load.';
  }
  if(pass===request)stage.removeAttribute('aria-busy');
 }
 function step(dir){if(slides.length>1)select(current+dir)}
 fit.onclick=()=>adjust(1);minus.onclick=()=>adjust(zoom/1.5);plus.onclick=()=>adjust(zoom*1.5);
 $('[data-previous]').onclick=()=>step(-1);$('[data-next]').onclick=()=>step(1);
 $('[data-close]').onclick=()=>dialog.close();
 stage.addEventListener('wheel',e=>{
  if(!e.deltaY)return;
  e.preventDefault();
  const dx=e.deltaMode===1?e.deltaY*16:e.deltaY;
  adjust(zoom*Math.exp(clamp(-dx*(e.ctrlKey ? .018 : .0023),-.46,.46)),local(e));
 },{passive:false});
 stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointers.size>=2)return;
  stage.setPointerCapture(e.pointerId);
  const p=local(e);
  pointers.set(e.pointerId,p);
  down=pointers.size===1?{p,moved:false}:null;
 });
 stage.addEventListener('pointermove',e=>{
  const prev=pointers.get(e.pointerId);
  if(!prev)return;
  const p=local(e),prior=[...pointers.values()];
  pointers.set(e.pointerId,p);
  if(prior.length===2){
   const next=[...pointers.values()];
   adjust(zoom*gap(...next)/Math.max(1,gap(...prior)),middle(...prior),middle(...next));
  }else{
   if(down&&gap(down.p,p)>5)down.moved=true;
   if(zoom>1)adjust(zoom,prev,p);
  }
 });
 stage.addEventListener('pointerup',e=>{
  if(!pointers.has(e.pointerId))return;
  const p=local(e),start=down;
  pointers.delete(e.pointerId);down=null;
  if(!start)return;
  const dx=p[0]-start.p[0],dy=p[1]-start.p[1];
  if(!start.moved&&gap(p,start.p)<=5)adjust(zoom>1?1:Math.min(max,2.25),p);
  else if(zoom===1&&Math.abs(dx)>60&&Math.abs(dx)>1.6*Math.abs(dy))step(dx<0?1:-1);
 });
 for(const name of ['pointercancel','lostpointercapture'])stage.addEventListener(name,e=>{
  if(pointers.delete(e.pointerId))down=null;
 });
 dialog.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const k=e.key;
  if(k==='0')adjust(1);
  else if(k==='+'||k==='=')adjust(zoom*1.5);
  else if(k==='-')adjust(zoom/1.5);
  else if(k==='Home')select(0);
  else if(k==='End')select(slides.length-1);
  else if(k.startsWith('Arrow')){
   const x=Number(k==='ArrowRight')-Number(k==='ArrowLeft'),y=Number(k==='ArrowDown')-Number(k==='ArrowUp');
   if(zoom>1&&!e.shiftKey)adjust(zoom,[0,0],[-width*x*.17,-height*y*.17]);
   else if(x)step(x);
  }else return;
  e.preventDefault();
 });
 const resize=new ResizeObserver(layout);resize.observe(stage);
 dialog.addEventListener('close',()=>{
  request++;clearTimeout(notify);cancelAnimationFrame(frame);frame=0;
  pointers.clear();down=null;shown=null;stage.replaceChildren();
  const button=slides[current]?.choose;
  if(button&&button.getAttribute('aria-pressed')!=='true')button.click();
  launch?.focus({preventScroll:true});launch=null;slides=[];
 });
 return function open(trigger,label,items,index=0){
  if(!items.length||dialog.open)return;
  launch=trigger;slides=items;
  $('.plate-heading small').textContent=label;
  $('[data-next]').hidden=$('[data-previous]').hidden=slides.length<2;
  dialog.showModal();select(index);
 };
}
let open=null;
export function showPhotos(trigger,label,slides,index=0){
 if(!open)open=gallery();
 open(trigger,label,slides,index);
}
for(const exhibit of document.querySelectorAll('[data-exhibit]')){
 const trigger=exhibit.querySelector('.inspect-photo');
 if(!trigger||!window.HTMLDialogElement?.prototype.showModal)continue;
 const photos=Array.from(exhibit.querySelectorAll('[data-still] img[data-hd]'));
 if(!photos.length)continue;
 const tabs=[...exhibit.querySelectorAll('[data-shotkey]')];
 const label=exhibit.getAttribute('aria-label')||document.querySelector('h1').textContent;
 trigger.hidden=false;
 trigger.addEventListener('click',()=>{
  const choices=photos.map(img=>{
   const box=img.closest('[data-still]'),choose=tabs.find(b=>b.dataset.shotkey===box.dataset.still);
   return {
    preview:img.currentSrc||img.src,full:img.dataset.hd,alt:img.alt,title:img.dataset.caption||choose?.textContent||label,
    w:Number(img.getAttribute('width')),h:Number(img.getAttribute('height')),note:img.dataset.note||img.alt,
    href:img.closest('a')?.href||exhibit.querySelector('.three-open')?.href,choose
   };
  });
  showPhotos(trigger,label,choices,Math.max(0,photos.findIndex(i=>!i.closest('[data-still]').hidden)));
 });
 if(exhibit.classList.contains('anatomy-hero')){
  for(const tab of tabs)tab.addEventListener('click',()=>{
   const current=photos.find(i=>i.closest('[data-still]').dataset.still===tab.dataset.shotkey);
   if(current)current.closest('[data-still]').dataset.enter='';
  });
 }
}
