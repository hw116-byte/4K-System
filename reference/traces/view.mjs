import * as T from 'three';
import {OrbitControls} from '../../wireless/vendor/OrbitControls.js';
import {metalwork} from './copper.mjs?v=5';
import {framing,coverage} from './framing.mjs?v=5';
import {studio} from './room.mjs?v=5';
import {paint,plane,mm,physicalOutline,cleanNum} from '../layers/vectors.mjs?v=5';

const V=(...n)=>new T.Vector3(...n);
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));
const $=id=>document.getElementById(id);
const text=(el,msg)=>{if(el.textContent!==msg)el.textContent=msg};
const pointRadius=h=>Math.max(.01,h.w||0,h.h||0)*.5;
function direction(view,pose){
 if(pose==='edge')return V(0,1e-5,1);
 if(pose==='front'||pose==='board')return V(0,1,1e-5);
 const [a,b,u,v]=view.box;
 let x=.47;
 // A predominantly vertical route reads left to right on a wide screen.
 // This rotation acts only on the camera. The front preset is always north up.
 if((v-b)>1.35*(u-a))x=-1.16;
 if(view.pads.length===2){
  const [p,q]=view.pads;
  if(Math.hypot(q.y-p.y,q.x-p.x)>.01){
   x=-Math.atan2(q.y-p.y,q.x-p.x)+.26;
   if(Math.cos(x)<0)x+=Math.PI;
  }
 }
 const long=Math.max(u-a,v-b)>4*Math.max(.05,Math.min(u-a,v-b));
 const thin=view.total>10&&view.pads.length<=6;
 return V(Math.sin(x),long||thin?1.46:.57,Math.cos(x)).normalize();
}
function ticks(d){
 const power=10**Math.floor(Math.log10(d)),f=d/power;
 return (f>=5?5:f>=2?2:1)*power;
}
function plate(context,key,shape,ratio){
 const board=context.board,[w,h]=board.size.map(mm),out=physicalOutline(board);
 const {canvas,ctx}=plane(w,h,ratio);
 ctx.save();ctx.clip(out,'evenodd');ctx.fillStyle='#eaedf1';ctx.fillRect(0,0,w,h);
 paint(ctx,shape,'#c9cfd6','#eaedf1');ctx.restore();
 ctx.strokeStyle='#9ea7b1';ctx.lineWidth=1.5/ratio;ctx.stroke(out);
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.35,depthTest:false,depthWrite:false,toneMapped:false});
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
 mesh.rotation.x=-Math.PI*.5;mesh.renderOrder=-1;mesh.name=key;
 return mesh;
}
function radialScale(t){
 return t>=1?cleanNum(t,5)+' mm':cleanNum(t*1000,3)+' µm';
}
export function viewer({choose,selectLayer,manual,changed,warn}){
 const host=$('trace-scene'),canvas=$('trace-3d'),scale=$('trace-scale'),names=$('names');
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.001,1200);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
 renderer.setClearColor(0,0);
 const room=studio(renderer,scene);
 const orbit=new OrbitControls(cam,canvas),pick=new T.Raycaster();
 orbit.enableDamping=false;orbit.zoomSpeed=1.07;orbit.rotateSpeed=.79;
 orbit.minZoom=.24;orbit.maxZoom=64;orbit.screenSpacePanning=true;
 let view,context,model,state,boardPlate,points=[],width=0,height=0,frame=null;
 let invalid=false,focused=false,programmatic=false,drag=null,turning=false,startDirection=null;
 let generation=0,dead=false,lightDirty=true;
 let altered=false,changeTimer=0,restored='';
 const signal=new AbortController();
 const on=(el,k,cb)=>el.addEventListener(k,cb,{signal:signal.signal});
 function detachPlate(){
  if(boardPlate){
   scene.remove(boardPlate);boardPlate.geometry.dispose();
   const m=boardPlate.material;
   m.map.image.width=1;m.map.dispose();m.dispose();boardPlate=null;
  }
 }
 function background(){
  const token=++generation;
  if(!model||state.pose!=='board'){detachPlate();return}
  const i=state.active??state.target?.layer??model.first;
  const key=view.board.copper[i];
  if(boardPlate?.name===key){boardPlate.position.y=model.height(i);return}
  detachPlate();
  const current=model,board=view.board;
  context.cache.drawing(key).then(shape=>{
   if(token!==generation||dead||current!==model||state.pose!=='board')return;
   const [w,h]=board.size.map(mm);
   const ratio=Math.min(400,renderer.capabilities.maxTextureSize/Math.max(w,h),2048/Math.max(w,h));
   boardPlate=plate(context,key,shape,ratio);
   boardPlate.position.set(w*.5-current.cx,current.height(i),h*.5-current.cz);
   scene.add(boardPlate);canvas.dataset.context=key;invalidate();
  }).catch(e=>{if(token===generation&&e.name!=='AbortError')warn('The board background could not be displayed.')});
 }
 function hideLabels(){points=[];names.replaceChildren()}
 function labels(){
  hideLabels();if(!model)return;
  const target=state.target;
  const shown=state.marks&&view.pads.length<=6?view.pads.slice():[];
  if(target&&!shown.some(p=>p.key===target.key))shown.unshift(target);
  if(target)shown.sort((a,b)=>+(b.key===target.key)-+(a.key===target.key));
  for(const ref of shown){
   const tag=document.createElement('button');tag.type='button';tag.dataset.ref=ref.key;
   tag.setAttribute('aria-label','Inspect '+ref.label);
   tag.classList.add('trace-label');tag.classList.toggle('chosen',ref.key===target?.key);
   const dot=document.createElement('i'),leader=document.createElement('i'),chip=document.createElement('span');
   dot.className='trace-dot';leader.className='trace-line';
   chip.textContent=ref.label;tag.append(dot,leader,chip);
   tag.onclick=()=>choose(ref);
   names.append(tag);
   points.push({tag,chip,ref});
  }
  for(const p of points){p.w=p.chip.offsetWidth;p.h=p.chip.offsetHeight}
 }
 function screen(point){
  const result=point.project(cam);return [(result.x+1)*.5*width,(1-result.y)*.5*height,result.z];
 }
 function place(){
  const occupied=[],small=width<520;
  if(!points.length)return;
  const tally=coverage(model,view,cam,width,height);
  for(const point of points){
   const {tag,chip,ref,w,h}=point;
   const [x,y,z]=screen(model.position(ref));
   if(!w||!h){point.w=chip.offsetWidth;point.h=chip.offsetHeight}
   const valid=x>2&&x<width-2&&y>6&&y<height-6&&Math.abs(z)<=1;
   tag.hidden=!valid;
   if(!valid)continue;
   tag.style.left=x+'px';tag.style.top=y+'px';
   const sign=x<width/2?-1:1,side=y<height*.5?-1:1;
   const step=small?29:clamp(width*.085,44,96),vertical=small?24:30;
   let best=null;
   const options=[];
   for(const k of [1,1.45,2.05,2.75]){
    options.push([sign*step*k,0],[sign*step*k,side*vertical*k],[sign*step*k,-side*vertical*k]);
    options.push([sign*16,side*vertical*k*1.5],[sign*16,-side*vertical*k*1.5]);
    options.push([-sign*step*k,0],[-sign*step*k,side*vertical*k],[-sign*step*k,-side*vertical*k]);
   }
   for(const [dx,dy]of options){
    const ax=dx>0?x+dx:x+dx-w,ay=y+dy-h/2;
    if(ax<6||ay<6||ax+w>width-6||ay+h>height-6)continue;
    if(occupied.some(b=>b.x<ax+w+5&&ax<b.x+b.w+5&&b.y<ay+h+4&&ay<b.y+b.h+4))continue;
    const score=tally(ax,ay,w,h)*1000+(Math.sign(dx)!==sign?40:0)+Math.abs(dy)*.75+Math.hypot(dx,dy);
    if(!best||score<best.score)best={score,ax,ay,dx,dy};
   }
   if(best){
    const {ax,ay,dx,dy}=best;
    occupied.push({x:ax,y:ay,w,h});
    tag.style.setProperty('--tx',(ax-x)+'px');tag.style.setProperty('--ty',(ay-y)+'px');
    tag.style.setProperty('--leader',Math.hypot(dx,dy)+'px');
    tag.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
   }
   tag.classList.toggle('dot-only',!best);tag.title=ref.label;
   tag.tabIndex=best?0:-1;
  }
 }
 function ruler(){
  const tpp=(cam.right-cam.left)/(cam.zoom*width);
  const span=ticks(tpp*(width<480?62:90));
  scale.style.setProperty('--width',span/tpp+'px');
  text(scale.querySelector('span'),radialScale(span));scale.hidden=false;
  scale.title='Length in the screen plane. Depth can be separated for inspection.';
  $('trace-in').disabled=cam.zoom>=orbit.maxZoom-.0001;
  $('trace-out').disabled=cam.zoom<=orbit.minZoom+.0001;
 }
 function invalidate(){
  if(dead||frame!==null||invalid)return;
  frame=requestAnimationFrame(render);
 }
 function render(){
  frame=null;if(!model||!width||!height||invalid||dead)return;
  if(lightDirty){canvas.dataset.shadows=room.shade(model,boardPlate)?'atlas':'studio';lightDirty=false}
  model.exposure(width*cam.zoom/(cam.right-cam.left),state.pose==='board');
  cam.updateMatrixWorld();renderer.render(scene,cam);
  if(!canvas.dataset.compiled){
   const bad=renderer.info.programs?.some(p=>p.diagnostics&&p.diagnostics.runnable===false);
   if(bad){warn('The 3D lighting shader is unavailable.');return}
   canvas.dataset.compiled='1';
  }
  place();ruler();
  canvas.dataset.drawn='1';canvas.dataset.pose=state.pose;
  canvas.dataset.faces=renderer.info.render.triangles;
  canvas.dataset.scale=String(cam.zoom);
  canvas.dataset.layer=String(state.active??'');
  canvas.dataset.choice=state.target?.key||'';
 }
 function axis(){
  return cam.position.clone().sub(orbit.target).normalize();
 }
 // Store a physical field of view, the look direction and the pivot in
 // model coordinates. A pasted link can reopen a detail after a pan or orbit.
 function snapshot(){
  if(!model||!altered)return '';
  if(restored)return restored;
  const field=2*cam.top*Math.min(1,width/height);
  const eye=axis();
  return [...eye.toArray(),...orbit.target.toArray(),field,cam.zoom]
   .map(v=>String(+v.toFixed(8))).join('~');
 }
 function restore(saved){
  if(!saved||saved.length>180||!/^[0-9.~\-]+$/.test(saved))return false;
  const values=saved.split('~');
  if(values.length!==8||!values.every(v=>v&&Number.isFinite(Number(v))))return false;
  const [dx,dy,dz,x,y,z,field,zoom]=values.map(Number);
  const eye=V(dx,dy,dz),target=V(x,y,z),d=cam.position.distanceTo(orbit.target);
  if(Math.abs(eye.length()-1)>.0001||Math.hypot(dx,dz)<1e-7||
     target.distanceTo(orbit.target)>d*6||zoom<orbit.minZoom||zoom>orbit.maxZoom||
     field<.0001||field>20*d)return false;
  programmatic=true;altered=true;restored=saved;
  orbit.target.copy(target);cam.position.copy(target).addScaledVector(eye.normalize(),d);
  cam.zoom=zoom;cam.lookAt(target);
  frustum(field*.5/Math.min(1,width/height));orbit.update();
  programmatic=false;invalidate();return true;
 }
 function remember(){
  altered=true;restored='';clearTimeout(changeTimer);
  changeTimer=setTimeout(changed,90);
 }
 function frustum(half){
  cam.left=-half*width/height;cam.right=-cam.left;cam.top=half;cam.bottom=-half;
  cam.updateProjectionMatrix();
 }
 function fit(dir,zoom=1){
  if(!model||!width||!height)return;
  const full=state.pose==='board',box=model.bounds(full);
  const size=box.getSize(V()),center=box.getCenter(V()),extent=Math.max(size.length(),.04);
  const eye=dir.clone().normalize(),right=V(0,1,0).cross(eye).normalize(),up=eye.clone().cross(right);
  const span=v=>Math.abs(v.x)*size.x+Math.abs(v.y)*size.y+Math.abs(v.z)*size.z;
  const [sx,sy]=full?[span(right),span(up)]:framing(model,view,right,up,center);
  const margin=points.length&&width>440?1.26:1.18;
  const half=Math.max(sy*1.19,sx*height/width*margin,.03)*.5;
  programmatic=true;
  orbit.target.copy(center);
  cam.position.copy(center).addScaledVector(eye,extent*3);
  cam.near=extent*.1;cam.far=extent*10;cam.zoom=zoom;cam.lookAt(center);
  frustum(half);
  orbit.update();programmatic=false;focused=false;
  invalidate();
 }
 function resize(){
  if(dead)return;
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  const oldH=height,oldW=width;
  width=w;height=h;
  const ratio=Math.min(2.6,Math.max(2,devicePixelRatio||1),Math.sqrt(4700000/(w*h)));
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  renderer.setSize(width,height,false);
  if(!model)return;
  for(const p of points){p.w=p.chip.offsetWidth;p.h=p.chip.offsetHeight}
  if((!focused&&!altered)||!oldH||!oldW)fit(axis(),cam.zoom);
  else frustum(cam.top*Math.min(1,oldW/oldH)/Math.min(1,width/height));
  invalidate();
 }
 function setPose(){
  if(!model)return;
  clearTimeout(changeTimer);altered=false;restored='';
  fullPlate();
  fit(direction(view,state.pose));
 }
 function home(){state.manual=false;setPose();changed()}
 function fullPlate(){
  model.highlight(state.active,state.target,state.pose==='board');
  if(state.pose!=='board')delete canvas.dataset.context;
  background();
 }
 function load(book,data,state_){
  generation++;
  hideLabels();detachPlate();delete canvas.dataset.context;
  if(model){scene.remove(model.root);model.dispose()}
  state=state_;context=book;view=data;model=metalwork(view);scene.add(model.root);lightDirty=true;
  model.separate(state.space);
  canvas.dataset.board=view.board.key;canvas.dataset.id=view.net.i;canvas.dataset.net=view.net.name;
  canvas.dataset.depth=model.actual?'cad':'order';canvas.dataset.layers=view.rows.length;
  canvas.dataset.holes=view.holes.length;delete canvas.dataset.drawn;
  canvas.setAttribute('aria-label',view.net.name+' on '+view.board.name+'. 3D copper, '+view.net.pads.length+' pads and '+view.net.vias.length+' vias.');
  labels();setPose();
  if(restore(state.camera))state.manual=axis().distanceToSquared(direction(view,state.pose).normalize())>1e-7;
 }
 function selection(){
  if(!model)return;
  labels();fullPlate();invalidate();
 }
 function changeSpace(){
  if(!model)return;
  restored='';
  model.separate(state.space);lightDirty=true;
  if(state.pose==='board')background();
  if(focused&&state.target)focus();
  else fit(axis(),cam.zoom);
 }
 function magnify(rate){
  if(!model)return;
  cam.zoom=clamp(cam.zoom*rate,orbit.minZoom,orbit.maxZoom);cam.updateProjectionMatrix();
  remember();invalidate();
 }
 function focus(){
  const target=state.target;
  if(!model||!target)return;
  const pos=model.position(target),eye=axis();
  const size=target.kind==='pad'?context.index.detail({type:'pad',i:target.i}).box:null;
  const area=size?Math.max(size[2]-size[0],size[3]-size[1],.06):
    Math.max(pointRadius(target)*2,model.height(target.first,1)-model.height(target.last,-1));
  const z=clamp(Math.min(cam.top-cam.bottom,cam.right-cam.left)/(area*3.55),1.28,orbit.maxZoom);
  programmatic=true;focused=true;
  const d=cam.position.distanceTo(orbit.target);
  orbit.target.copy(pos);cam.position.copy(pos).addScaledVector(eye,d);
  cam.zoom=z;cam.updateProjectionMatrix();orbit.update();programmatic=false;remember();invalidate();
 }
 function hit(x,y){
  if(!model)return;
  const ndc=new T.Vector2(2*x/width-1,1-2*y/height);
  pick.setFromCamera(ndc,cam);
  const hits=pick.intersectObjects(model.objects,false).filter(h=>h.object.visible);
  const visible=hits.find(h=>!h.object.material.transparent)||hits[0];
  if(visible){
   const {kind,i,ends,series}=visible.object.userData;
   if(kind==='bores'){
    const at=ends.findIndex(n=>visible.faceIndex<n);
    if(at!==-1){choose(view.refs.find(p=>p.key===series[at].key));return}
   }
   if(kind==='plane'){
    const p=visible.point;
    const candidate=context.index.pick([p.x+model.cx,p.z+model.cz],width*cam.zoom/(cam.right-cam.left),context.board.copper[i],true);
    const ref=candidate&&view.refs.find(r=>r.i===candidate.i&&r.kind===candidate.type);
    if(ref)choose(ref);else selectLayer(i);
    return;
   }
  }
  const nearby=view.refs.map(p=>{
   const [u,v]=screen(model.position(p));return {p,d:Math.hypot(x-u,y-v)};
  }).filter(e=>e.d<9).sort((a,b)=>a.d-b.d);
  if(nearby.length)choose(nearby[0].p);
 }
 on(canvas,'pointerdown',e=>{drag=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null});
 on(canvas,'pointercancel',()=>{drag=null});
 on(canvas,'pointerup',e=>{
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<4&&e.isPrimary){
   const r=canvas.getBoundingClientRect();hit(e.clientX-r.left,e.clientY-r.top);
  }
  drag=null;
 });
 orbit.addEventListener('start',()=>{turning=true;startDirection=axis();host.classList.add('moving')});
 orbit.addEventListener('end',()=>{turning=false;host.classList.remove('moving');invalidate()});
 orbit.addEventListener('change',()=>{
  if(programmatic||dead||!model)return;
  if(turning&&startDirection&&axis().distanceToSquared(startDirection)>.000005)manual();
  remember();invalidate();
 });
 function rotate(dx,dy){
  if(!model)return;
  const spherical=new T.Spherical().setFromVector3(cam.position.clone().sub(orbit.target));
  spherical.theta+=dx;spherical.phi+=dy;spherical.makeSafe();
  cam.position.setFromSpherical(spherical).add(orbit.target);
  cam.lookAt(orbit.target);manual();orbit.update();invalidate();
 }
 on(canvas,'keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||!model)return;
  const a=(e.shiftKey?2:12)*Math.PI/180;
  switch(e.key){
   case 'ArrowUp':rotate(0,-a);break;
   case 'ArrowDown':rotate(0,a);break;
   case 'ArrowLeft':rotate(-a,0);break;
   case 'ArrowRight':rotate(a,0);break;
   case '+':case '=':magnify(1.28);break;
   case '-':magnify(1/1.28);break;
   case 'Home':home();break;
   default:return;
  }
  e.preventDefault();
 });
 on(canvas,'webglcontextlost',e=>{e.preventDefault();invalid=true;warn('The graphics context was lost. Reload the model to try again.')});
 on(canvas,'webglcontextrestored',()=>{invalid=false;lightDirty=true;invalidate()});
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 function close(){
  if(dead)return;
  dead=true;generation++;signal.abort();observer.disconnect();clearTimeout(changeTimer);
  if(frame!==null)cancelAnimationFrame(frame);
  hideLabels();detachPlate();orbit.dispose();model?.dispose();room.dispose();renderer.dispose();
 }
 return {load,selection,setPose,magnify,focus,changeSpace,snapshot,close,resize,get model(){return model}};
}
