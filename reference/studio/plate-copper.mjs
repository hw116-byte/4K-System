/* A registered outer copper view. A full-board image follows the camera
 * immediately. Redraw the visible plot from paths after each gesture so that
 * zoom never needs a canvas the size of a magnified board. */
import {createCache,physicalOutline,mm,jsonFile} from '../layers/vectors.mjs?v=5';
import {artwork} from '../layers/scene.mjs?v=5.5';
import {plane} from './face-map.mjs?v=5';

function layer(cls){
 const el=document.createElement('canvas');el.className=cls;
 el.setAttribute('aria-hidden','true');el.hidden=true;
 const ctx=el.getContext('2d');
 if(!ctx)throw Error('No drawing canvas');
 return {el,ctx};
}
export async function loadPlate({db,host,image,signal,valid}){
 if(!db.locator){
  const board=await jsonFile('data/'+db.key+'.json',signal);
  if(board.sha256!==db.sha256||board.key!==db.key)throw Error('Different board revision');
  db={...db,size:board.size,locator:{...board,source:board.sha256}};
 }
 if(!valid())return;
 return copperLayer({db,host,image});
}
function copperLayer({db,host,image}){
 const frame=db.surfaceFrame;
 if(db.locator?.source!==db.sha256)throw Error('Unmatched drawing');
 const cache=createCache(db.locator),outline=physicalOutline(db.locator);
 const [w,h]=db.size.map(mm),overview=layer('plate-base'),detail=layer('plate-vector');
 image.after(overview.el,detail.el);
 let timer=0,last='',active=null,seq=0;
 function plot(target,width,height,m){
  const {el,ctx}=target;
  el.width=width;el.height=height;
  ctx.setTransform(...m);
  artwork(ctx,outline,active.geometry,active.key,w,h);
  ctx.resetTransform();
  el.dataset.matrix=m.join(',');el.dataset.layer=active.key;
 }
 function draw(){
  if(!active)return;
  const m=plane(image,frame,active.side);
  const r=host.getBoundingClientRect();
  if(!m||!r.width||!r.height)return;
  const [u,v]=m.point([0,0]);
  const k=Math.min(2.5,Math.max(1.75,devicePixelRatio),Math.sqrt(5600000/(r.width*r.height)));
  const width=Math.round(k*r.width),height=Math.round(k*r.height);
  if(width<1||height<1)return;
  const sign=active.side?-1:1;
  const matrix=[sign*m.ppm*width/r.width,0,0,m.ppm*height/r.height,(u-r.left)*width/r.width,(v-r.top)*height/r.height];
  const tag=[active.key,width,height,...matrix].join(':');
  if(last===tag)return;
  last=tag;clearTimeout(timer);
  detail.el.hidden=true;
  overview.el.style.transform=image.style.transform;
  overview.el.hidden=false;
  timer=setTimeout(()=>{
   if(!active||last!==tag)return;
   plot(detail,width,height,matrix);
   detail.el.hidden=false;overview.el.hidden=true;
  },95);
 }
 function hide(){
  ++seq;last='';active=null;
  clearTimeout(timer);
  overview.el.hidden=detail.el.hidden=true;
  image.classList.remove('plate-under');
  delete host.dataset.copper;
 }
 async function show(side){
  hide();
  const ticket=seq,key=side?'B.Cu':'F.Cu';
  const geometry=await cache.drawing(key);
  if(seq!==ticket)return;
  active={side,geometry,key};
  const {width,height,x,y,ppm}=frame;
  plot(overview,width,height,[side?-ppm:ppm,0,0,ppm,side?width-x:x,y]);
  image.classList.add('plate-under');
  host.dataset.copper=key;draw();
 }
 return {show,draw,hide,close(){
  hide();cache.close();
  for(const {el}of [overview,detail]){el.remove();el.width=el.height=0}
 }};
}
