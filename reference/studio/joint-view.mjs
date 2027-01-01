// Hold both ends on their respective CAD drawings until a complete,
// matching pair is ready. Moving the slider never re-rasterizes the plots.
import {contactFrame} from './contacts.mjs?v=5.5';
import {closeups} from './connectors/data.mjs?v=5.5';
import {registration} from '../layers/reveal-data.mjs?v=5';

import {renderingOf} from './model-notes.mjs?v=5';
const shots=new Map();
function load(path){
 if(!shots.has(path)){
  const image=new Image();image.decoding='async';
  image.src=new URL(path,import.meta.url);
  shots.set(path,image.decode().then(()=>image).catch(e=>{shots.delete(path);throw e}));
  // A connector close-up can exceed 4 megapixels. Bound decoded image use.
  while(shots.size>8)shots.delete(shots.keys().next().value);
 }
 return shots.get(path);
}
function clonePlot(canvas){
 let out=canvas.parentElement.querySelector('.joint-plate');
 if(!out){
  out=document.createElement('canvas');out.className='joint-plate';canvas.after(out);
 }
 out.width=canvas.width;out.height=canvas.height;
 const c=out.getContext('2d');c.imageSmoothingQuality='high';
 return c;
}
async function prepare(host,record){
 const key=record.board.key,ref=record.title.split('.')[0],spec=closeups[key],r=spec?.items[ref];
 const full=registration[key],sha=record.board.sha256;
 if(!r||spec.source!==sha||r.side!==record.side||full&&full.source!==sha)throw Error('Mismatched connector geometry');
 const image=load('connectors/'+key+'-'+ref+'.webp?v='+r.v);
 const side=record.side?'bottom':'top';
 const [detail,overview]=await Promise.all([image,full&&load('views/'+key+'-'+side+'-mid.webp')]);
 if(detail.naturalWidth!==r.width||detail.naturalHeight!==r.height)throw Error('Mismatched close-up');
 if(full&&(overview.naturalWidth*2!==full.width||overview.naturalHeight*2!==full.height))throw Error('Mismatched board');
 return ()=>{
  const [x,y]=record.point,sign=record.side?-1:1;
  const area=host.querySelector('.target-area'),whole=host.querySelector('.target-whole');
  const w=area.width,h=area.height,scale=w/4.8;
  const d=clonePlot(area);
  const u=(x-r.cx)*r.ppm*sign+r.width/2,v=(y-r.cy)*r.ppm+r.height/2;
  const a=w*r.ppm/scale,b=h*r.ppm/scale;
  if(Math.min(u-a/2,v-b/2,r.width-u-a/2,r.height-v-b/2)<-1e-4)throw Error('Out of image');
  d.drawImage(detail,u-a/2,v-b/2,a,b,0,0,w,h);
  d.canvas.dataset.pin=record.title;
  if(!full)return;
  const all=clonePlot(whole);
  const [width,height]=record.size,cx=width/2,cy=height/2;
  const px=Math.min(whole.width/width,whole.height/height)*.84;
  // The rear view was rendered from the back. Its horizontal origin is the
  // mirror of the front origin rather than the left edge of the photograph.
  const ox=record.side?full.width-full.x:full.x;
  const i=ox+sign*cx*full.ppm,j=full.y+cy*full.ppm;
  const z=px/full.ppm;
  all.drawImage(overview,whole.width/2-i*z,whole.height/2-j*z,full.width*z,full.height*z);
  all.canvas.dataset.pin=record.title;
 };
}

export function pairedViews(holder,change){
 const input=holder.querySelector('#joint-amount');
 if(!input)return {sync(){},read(){},layer(){}};
 const group=holder.querySelector('#joint-cover'),label=holder.querySelector('#joint-info');
 const panels=Array.from(holder.querySelectorAll('.target-view'));
 const buttons=Array.from(group.querySelectorAll('[data-coverage]'));
 let value=0,serial=0,last='',timer;
 const announce=text=>{if(label.textContent!==text)label.textContent=text};
 function status(name,message=''){
  clearTimeout(timer);
  holder.dataset.cover=name;
  if(name==='loading')timer=setTimeout(()=>announce('Loading connector details…'),420);
  else announce(message);
 }
 function sync(){
  if(!value){serial++;last='';status('off');return}
  const records=panels.map(contactFrame);
  if(records.some(r=>!r)){
   serial++;last='';status('waiting');return;
  }
  const id=records.map((r,i)=>{
   const size=Array.from(panels[i].querySelectorAll('.target-whole,.target-area'),c=>[c.width,c.height]);
   return [r.board.key,r.index,...size].join(',');
  }).join('|');
  if(id===last)return;
  last=id;
  const token=++serial;status('loading');
  Promise.all(panels.map((host,i)=>prepare(host,records[i]))).then(paint=>{
   if(serial!==token||!value||panels.some((host,i)=>contactFrame(host)!==records[i]))return;
   for(const draw of paint)draw();
   const omitted=records.filter(r=>renderingOf(r.board,r.title.split('.')[0])?.kind==='missing');
   const names=omitted.map(r=>panels[records.indexOf(r)].parentElement.querySelector('header strong').textContent+' '+r.title.split('.')[0]);
   status('ready',names.length?names.join(' and ')+(names.length===1?' has':' have')+' pads only in this CAD export.':'Blue outlines mark pad positions, including any hidden by the connector.');
  }).catch(()=>{
   if(token===serial){last='';status('error','Showing pads. Connector detail unavailable.')}
  });
 }
 function set(n,save){
  value=Math.max(0,Math.min(100,Math.round(n)));
  input.value=String(value);
  input.setAttribute('aria-valuetext',value===0?'Pads only':value===100?'Parts only':value+'% parts on the left, '+(100-value)+'% pads on the right');
  for(const b of buttons)b.setAttribute('aria-pressed',String(+b.dataset.coverage===value));
  holder.style.setProperty('--coverage',value+'%');
  holder.classList.toggle('joint-split',value>0&&value<100);
  if(save){sync();change()}
 }
 const layer=q=>{if(value)q.set('reveal',value);else q.delete('reveal')};
 const read=q=>{const raw=q.get('reveal');set(/^\d{1,3}$/.test(raw||'')?Number(raw):0,false)};
 holder.addEventListener('padpaint',sync);
 input.addEventListener('input',()=>set(+input.value,true));
 input.addEventListener('dblclick',()=>set(50,true));
 for(const b of buttons)b.onclick=()=>set(+b.dataset.coverage,true);
 window.addEventListener('online',sync);
 window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
 return {read,layer,sync};
}
