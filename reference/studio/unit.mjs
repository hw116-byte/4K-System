// A single part uses the same calibrated CAD geometry and lights as its
// assembled view. Coordinates are in millimetres in the common world frame.
import * as T from 'three';
import {OrbitControls} from '../../wireless/vendor/OrbitControls.js';
import catalog from '../lighting/models.mjs?v=5';
import {finishes} from '../lighting/materials.mjs?v=5';
import {readPack,lighting} from '../lighting/geometry.mjs?v=5';

const V=(...p)=>new T.Vector3(...p);
const direction={
 top:[0,1,.00001],bottom:[0,-1,-.00001],side:[0,0,1]
};
const bottomFirst=new Set(['frame-fe','direct-g','direct-4k','direct17','sim-carrier','pcb512','frontend27','asic-bottom','asic-bottom-ref']);
const initial=id=>id==='site-flex'?[.22,1,.49]:bottomFirst.has(id)?[-.36,-1.3,-.72]:[.36,1.13,.77];
function validate(id,meshes){
 const rec=catalog[id];
 if(!meshes||meshes.length!==rec.counts.length)throw Error('Incomplete exported part');
 for(const [i,{geometry,finish}]of meshes.entries()){
  if(geometry.attributes.position.count!==rec.counts[i]||finish.length!==5||!geometry.index.count)
   throw Error('CAD model and surface map differ');
 }
 return meshes;
}

export async function loadUnit(id){
 const rec=catalog[id];
 const url=rec.shared?'../connected/'+rec.shared:'../lighting/units/'+rec.unit;
 const packet=await readPack(new URL(url,import.meta.url),id);
 return validate(id,new Map(packet).get(id));
}

export async function viewUnit(host,id){
 const meshes=await loadUnit(id);
 const scene=new T.Scene(),root=new T.Group(),bounds=new T.Box3();
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,2000);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 const surface=renderer.domElement,tools=host.parentElement.querySelector('.modeltools');
 surface.tabIndex=0;surface.setAttribute('aria-label','3D model. Drag or use the arrow keys to turn. Plus and minus zoom. Home returns to the full board.');
 surface.setAttribute('role','application');
 surface.setAttribute('aria-keyshortcuts','Home ArrowUp ArrowDown ArrowLeft ArrowRight + -');
 surface.dataset.unit=id;surface.dataset.geometry=catalog[id].unit||catalog[id].shared;
 renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 let disposed=false,lost=false,dirty=0,turn=0,hold=false,hasSize=false,poseName='iso';
 let panCenter=V(),framing=0,bottom=0,hud=null,focused=false;
 const studio=finishes(renderer,surface,requestDraw);
 const lights=lighting(scene);
 for(const [i,{geometry,finish}]of meshes.entries()){
  const mat=studio.make(id,i,geometry,finish);
  const m=new T.Mesh(geometry,mat);m.castShadow=m.receiveShadow=true;
  m.userData.batch=i;root.add(m);bounds.union(geometry.boundingBox);
 }
 const unit=id==='xem8310'?.001:1;
 const scale=V(unit,unit,unit);
 // The module file uses a different axis convention and model scale.
 root.scale.copy(scale);
 if(id==='site-flex')root.rotation.y=Math.PI/2;
 if(id==='xem8310')root.rotation.x=-Math.PI/2;
 root.position.copy(bounds.getCenter(V())).multiplyScalar(-unit).applyQuaternion(root.quaternion);
 scene.add(root);root.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(root,true);
 const home=box.getCenter(V()),diameter=box.getSize(V()).length(),distance=diameter*3;
 camera.near=.01*diameter;camera.far=diameter*8;
 lights(box);renderer.shadowMap.needsUpdate=true;
 const orbit=new OrbitControls(camera,surface);
 orbit.minZoom=.32;orbit.maxZoom=50;orbit.zoomToCursor=true;orbit.screenSpacePanning=true;
 orbit.target.copy(home);
 const count=key=>meshes.reduce((n,{geometry:g})=>n+(key==='vertices'?g.attributes.position.count:g.index.count/3),0);
 surface.dataset.vertices=count('vertices');surface.dataset.triangles=count('triangles');
 function requestDraw(){
  if(hold||disposed||lost||dirty||!hasSize||!host.clientWidth)return;
  dirty=requestAnimationFrame(render);
 }
 function render(){
  dirty=0;
  if(hold||disposed||lost||!hasSize||!host.clientWidth||!host.clientHeight)return;
  camera.updateMatrixWorld();
  renderer.render(scene,camera);
  studio.inspect(camera,root,id);
  hud?.draw();surface.dataset.scale=camera.zoom.toFixed(4);
  surface.classList.toggle('unit-close',camera.zoom>1.1);
 }
 function fit(){
  // Exact orthographic silhouette. Also fit long, narrow flex circuits and
  // offset connector bodies without making an individual part look tiny.
  camera.updateMatrixWorld();
  const bounds=new T.Box3(),point=V(),m=new T.Matrix4();
  m.multiplyMatrices(camera.matrixWorldInverse,root.matrixWorld);
  for(const {geometry}of meshes){
   const p=geometry.attributes.position;
   for(let i=0;i<p.count;i++)bounds.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(m));
  }
  const d=bounds.getSize(V()),mid=bounds.getCenter(V());
  const w=host.clientWidth,h=host.clientHeight;
  const half=.553*Math.max(d.x,d.y*w/Math.max(1,h-bottom));
  framing=half;panCenter.set(mid.x,mid.y,0);
 }
 function project(){
  const w=host.clientWidth,h=host.clientHeight;
  const span=framing*h/w,dy=bottom*framing/(w*camera.zoom);
  // Keep zooming around the orbit target. Empty space for the control strip
  // sits below the hardware in all presets and during keyboard inspection.
  camera.left=panCenter.x-framing;camera.right=panCenter.x+framing;
  camera.top=panCenter.y+span-dy;camera.bottom=panCenter.y-span-dy;
  camera.updateProjectionMatrix();
 }
 function size(){
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return false;
  bottom=Math.min(h*.33,(tools.offsetHeight||40)+12);
  const ratio=Math.min(2.75,devicePixelRatio||1,Math.sqrt(6700000/(w*h)));
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  renderer.setSize(w,h,false);hasSize=true;return true;
 }
 function mark(key){
  poseName=key;
  surface.dataset.pose=key;
  for(const b of tools.querySelectorAll('[data-pose]')){
   if(b.dataset.pose!=='iso')b.setAttribute('aria-pressed',String(key===b.dataset.pose));
  }
 }
 function stop(){
  if(turn)cancelAnimationFrame(turn);
  turn=0;
 }
 function resize(){
  if(disposed||!size())return;
  if(!framing){pose('iso',true);return}
  hold=true;
  if(!focused)fit();
  project();hold=false;requestDraw();
 }
 function inspect(point,side,extent){
  if(disposed||!size())return;
  stop();focused=true;hold=true;
  const key=side?'bottom':'top';mark(key);
  orbit.target.copy(root.localToWorld(point.clone()));
  camera.position.set(...direction[key]).normalize().multiplyScalar(distance).add(orbit.target);
  camera.zoom=1;orbit.update();
  fit();panCenter.set(0,0,0);
  const w=host.clientWidth,h=host.clientHeight-bottom;
  const requested=Math.max(4.4,extent[0]*1.55,extent[1]*1.55*w/h,diameter*.062);
  camera.zoom=T.MathUtils.clamp(2*framing/requested,.75,orbit.maxZoom);
  project();hold=false;requestDraw();
 }
 function pose(key,immediate=false){
  if(disposed||!size())return;
  stop();mark(key);focused=false;
  if(key==='iso')hud?.clear();
  const next=V(...(direction[key]||initial(id))).normalize();
  const start=camera.position.clone().sub(orbit.target).normalize();
  const oldTarget=orbit.target.clone(),z0=camera.zoom;
  const animate=!immediate&&framing&&matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const q=new T.Quaternion().setFromUnitVectors(start,next);
  const previous=framing,prev=panCenter.clone();
  function apply(v,target,zoom){
   hold=true;
   orbit.target.copy(target);camera.position.copy(v).multiplyScalar(distance).add(target);
   camera.zoom=zoom;orbit.update();camera.updateMatrixWorld();
   hold=false;
  }
  apply(next,home,1);fit();
  const end=framing,c=panCenter.clone();
  function finish(){
   turn=0;apply(next,home,1);framing=end;panCenter.copy(c);
   project();requestDraw();host.dataset.ready='true';
  }
  // Near a vertical pole the camera changes azimuth discontinuously. Set
  // those views directly to keep the PCB readable at all times.
  if(!animate||Math.abs(start.y)>.999||Math.abs(next.y)>.999||start.dot(next)<-.975){finish();return}
  const time=performance.now();
  function step(now){
   const t=T.MathUtils.clamp((now-time)/310,0,1);
   if(t===1){finish();return}
   const k=t*t*(3-2*t);
   const v=start.clone().applyQuaternion(new T.Quaternion().slerp(q,k));
   apply(v,oldTarget.clone().lerp(home,k),Math.pow(z0,1-k));
   framing=T.MathUtils.lerp(previous,end,k)+Math.sin(Math.PI*k)*Math.max(0,.55*diameter-Math.min(previous,end));
   panCenter.copy(prev).lerp(c,k);project();requestDraw();
   turn=requestAnimationFrame(step);
  }
  turn=requestAnimationFrame(step);
 }
 const keyboard=e=>{
  if(!['Home','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','+','=','-','0'].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();stop();
  if(e.key==='Home'||e.key==='0'){tools.querySelector('[data-pose=iso]').click();return}
  if(e.key.startsWith('Arrow')){
   mark('custom');
   const s=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
   const angle=e.shiftKey?.035:Math.PI/12;
   s.phi+=e.key==='ArrowUp'?-angle:e.key==='ArrowDown'?angle:0;
   s.theta+=e.key==='ArrowLeft'?-angle:e.key==='ArrowRight'?angle:0;
   camera.position.setFromSpherical(s.makeSafe()).add(orbit.target)
  }else{
   camera.zoom=T.MathUtils.clamp(camera.zoom*(e.key==='-'?.8:1.25),orbit.minZoom,orbit.maxZoom);
   project();
  }
  orbit.update();requestDraw();
 };
 function update(){
  if(!hold&&!turn&&poseName!=='custom'){
   if(orbit.target.distanceToSquared(home)>1.e-10)focused=true;
   const eye=camera.position.clone().sub(orbit.target).normalize(),expected=V(...(direction[poseName]||initial(id))).normalize();
   if(eye.dot(expected)<.999999)mark('custom');
  }
  requestDraw();
 }
 orbit.addEventListener('change',update);orbit.addEventListener('start',stop);
 surface.addEventListener('keydown',keyboard);
 const restored=()=>{
  if(disposed)return;
  lost=false;surface.removeAttribute('aria-busy');
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  resize();
 };
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;surface.setAttribute('aria-busy','true');stop()});
 surface.addEventListener('webglcontextrestored',restored);
 host.replaceChildren(surface);
 host.addEventListener('model-deactivate',()=>studio.inspect(camera,null,null));
 if(document.getElementById('board-bridge')){
  import('./probe.mjs?v=5.5').then(({makeProbe})=>{
   if(disposed)return;
   hud=makeProbe({T,host,id,root,camera,surface,tools,inspect,requestDraw,bare:(value,keep)=>{
    for(const m of root.children)m.visible=!value||keep.includes(m.userData.batch);
    surface.dataset.bare=String(value);
    studio.unpopulated(id,value);
    renderer.shadowMap.needsUpdate=true;requestDraw();
   }});
  }).catch(()=>{surface.dataset.probe='unavailable'});
 }
 const observer=new ResizeObserver(resize);observer.observe(host);observer.observe(tools);
 function dispose(){
  if(disposed)return;disposed=true;stop();
  if(dirty)cancelAnimationFrame(dirty);
  observer.disconnect();orbit.dispose();studio.dispose();hud?.dispose();
  root.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
  scene.children.forEach(o=>o.shadow?.dispose());renderer.dispose();
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()});
 window.addEventListener('pageshow',e=>{if(e.persisted)resize()});
 pose('iso',true);studio.show([id],id);
 return {resize,pose,dispose,get exploded(){return false}};
}
