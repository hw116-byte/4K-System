// Every visible part also has a keyboard-accessible link in source order.
import {readMask,pixelAt,fade} from './hit-map.mjs?v=5';
const area=document.getElementById('pieces');
if(area){
 const plane=area.querySelector('.instance-plane');
 const rows=new Map(Array.from(area.querySelectorAll('[data-instance]'),a=>[a.dataset.instance,a]));
 let map,current='';
 const show=key=>{
  current=key;
  for(const [name,row]of rows)row.classList.toggle('over-part',key===name);
  if(map)fade(map,key);
  plane.classList.toggle('over-part',!!key);
 };
 function request(){
  const controller=new AbortController();
  readMask(area,controller.signal).then(result=>{
   map=result;area.dataset.maskReady='1';show(current);
  }).catch(()=>area.dataset.maskReady='links');
 }
 const watch=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){watch.disconnect();request()}
 },{rootMargin:'480px'});
 watch.observe(area);
 for(const [name,row]of rows){
  row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(name)});
  row.addEventListener('pointerleave',()=>show(''));
  row.addEventListener('focus',()=>show(name));
  row.addEventListener('blur',()=>show(''));
 }
 plane.addEventListener('pointermove',e=>{
  if(!e.buttons&&e.pointerType==='mouse'&&map){
   const over=pixelAt(map,e,plane);
   if(over!==current)show(over);
  }
 });
 plane.addEventListener('pointerleave',()=>show(''));
 plane.addEventListener('click',e=>{
  if(!map)return;
  const row=rows.get(pixelAt(map,e,plane));
  if(row)row.click();
 });
}
