// V20 and V21 are Y-up in metres. The older files are Z-up in millimetres.
// All cameras, measurements and picking operations work in millimetres.
import * as T from 'three';
import {OrbitControls} from '../../wireless/vendor/OrbitControls.js';
import {solidFinish,lightPacket} from '../lighting/materials.mjs?v=5.2';
import {lighting} from '../lighting/geometry.mjs?v=5.2';
import parts from './enclosures.mjs?v=5.1';

const V=(...v)=>new T.Vector3(...v);
const porcelain=[.695,.723,.75,.16,.36],slate=[.074,.095,.109,.19,.34];
const finishes={tub:porcelain,lid:slate,bone:[.38,.399,.411,.01,.61],cable:[.028,.036,.047,0,.52],Body:porcelain,Tray:porcelain,Upper:slate,Cap:slate,
 PCB:[.012,.163,.112,.0,.398],Cable:[.028,.036,.047,.0,.52]};
const strip=[.66,.46,.16,.87,.255];
const names=(v)=>v.join(' × ')+' mm';
const extents=box=>{
 const {x,y,z}=box.getSize(V());
 return [x,z,y].map(v=>Math.round(v*1e4)/1e4);
};
const near=(a,b)=>a.every((v,j)=>Math.abs(b[j]-v)<.00011);
// The V19 GLB stores complete alternate designs as siblings in one scene.
// Build separate groups. At no point should the two be drawn together.
function prepare(source,key){
 const info=parts[key],unit=info.units==='mm'?1:1000;
 const archive=unit===1,root=new T.Group(),map=new Map();
 const group=info.branch?source.children.find(o=>o.name===info.branch):source;
 if(!group||group.children.length!==Object.keys(info.parts).length)throw Error('Unexpected piece count');
 const prefix=info.branch?info.branch+'_':'';
 for(const mesh of [...group.children]){
  if(!mesh.name.startsWith(prefix))throw Error('Wrong model branch');
  mesh.name=mesh.name.slice(prefix.length);
  const spec=info.parts[mesh.name],g=mesh.geometry;
  if(!mesh.isMesh||!spec||g.attributes.position.count!==spec.vertices||
    (g.index?.count??g.attributes.position.count)!==3*spec.triangles||map.has(mesh.name))throw Error('Unexpected enclosure geometry');
  if(archive){
   const s=info.sign;
   g.applyMatrix4(new T.Matrix4().set(s,0,0,0, 0,0,s,0, 0,-1,0,0, 0,0,0,1));
  }
  root.add(mesh);
  g.computeBoundingBox();
  const box=g.boundingBox.clone();
  box.max.multiplyScalar(unit);box.min.multiplyScalar(unit);
  if(!near(extents(box),spec.xyz))throw Error('Different enclosure dimensions');
  const vertex=new T.BufferAttribute(new Uint8Array(spec.vertices).fill(255),1,true);
  g.setAttribute('ambientVisibility',vertex);
  const [r,gc,b,metalness,roughness]=finishes[mesh.name]||(mesh.name.startsWith('screw_')?[.58,.599,.611,.88,.284]:strip);
  const raw=new T.MeshStandardMaterial({color:new T.Color(r,gc,b),metalness,roughness,
    side:T.DoubleSide,flatShading:!g.attributes.normal});
  const real=solidFinish(raw,g,unit);
  const faded=new T.MeshBasicMaterial({color:new T.Color(r,gc,b).lerp(new T.Color(.43,.52,.62),.44),
    transparent:true,opacity:.19,side:T.FrontSide,depthWrite:false});
  mesh.material=real;
  map.set(mesh.name,{spec,mesh,vertex,real,faded,home:mesh.position.clone()});
 }
 root.scale.setScalar(unit);
 const bounds=new T.Box3().setFromObject(root,true);
 if(!near(extents(bounds),info.assembled))throw Error('Unexpected enclosure scale');
 return {root,info,map,unit};
}
export function showShell(host,id,source){
 const q=new URLSearchParams(location.search);
 const versions=id==='case-v19'?['flat','step']:[''];
 const records=new Map();
 for(const v of versions){
  const key=v?id+'-'+v:id==='case-v10'?'case-v10-cable':id;
  records.set(v,prepare(source,key));
 }
 let variant=records.has(q.get('variant'))?q.get('variant'):versions[0];
 let {info,map,root,unit}=records.get(variant);
 const stage=host.parentElement,buttons=stage.querySelector('.modeltools');
 const initial=q.get('part')||'';
 let selected=Object.hasOwn(info.parts,initial)?initial:'';
 let solo=!!selected&&q.get('solo')==='1',spread=q.get('split')==='1';
 let suspended=true,failed=false,raf=0,ready=false;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2500);
 const bounds=new T.Box3(),center=V(),point=V(),mat=new T.Matrix4();
 scene.add(root);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 const surface=renderer.domElement;
 renderer.setClearColor(0,0);
 function shadows(){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 }
 shadows();
 const lights=lighting(scene,.25);
 surface.tabIndex=0;
 surface.setAttribute('aria-label','3D enclosure. Select a piece or drag to turn. Use arrow keys to rotate, plus or minus to zoom, F to isolate and Home to reset.');
 host.replaceChildren(surface);host.dataset.shell='ready';
 const tools=document.createElement('div');tools.className='shell-tools';
 tools.innerHTML='<div><select id="shell-piece" aria-label="Enclosure piece"></select><button type="button" id="shell-only" aria-pressed="false" title="Show the selected piece on its own (F)">Isolate</button></div><div id="shell-measure" aria-live="polite"><span></span><strong></strong></div>';
 stage.after(tools);
 const select=tools.querySelector('select'),only=tools.querySelector('button');
 select.add(new Option('All '+map.size+' pieces',''));
 for(const [key,{label}] of Object.entries(info.parts))select.add(new Option(label,key));
 const modes=document.createElement('div');
 if(versions.length===2){
  modes.className='shell-variants';modes.setAttribute('role','group');modes.setAttribute('aria-label','V19 configuration');
  for(const v of versions){
   const b=document.createElement('button');b.type='button';b.dataset.variant=v;
   b.textContent=(v==='flat'?'Flat':'Step')+' side down';
   b.onclick=()=>{
    if(v===variant)return;
    scene.remove(root);variant=v;
    ({info,map,root,unit}=records.get(variant));scene.add(root);
    loadLight();refresh(true);
   };
   modes.append(b);
  }
  tools.append(modes);
 }
 const orbit=new OrbitControls(camera,surface);
 orbit.zoomToCursor=true;orbit.minZoom=.19;orbit.maxZoom=48;
 const draw=()=>{
  if(failed||suspended||!ready||raf||!host.clientWidth)return;
  raf=requestAnimationFrame(()=>{raf=0;if(!failed&&!suspended&&host.clientWidth)renderer.render(scene,camera)});
 };
 orbit.addEventListener('change',draw);
 const visible=()=>[...map.values()].filter(d=>d.mesh.visible);
 const cameraAxis=(az,alt)=>{
  const u=az*Math.PI/180,v=alt*Math.PI/180;
  return V(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v));
 };
 function defaultAxis(){
  if(solo)return selected==='Cap'?cameraAxis(-56,27):cameraAxis(-33,36);
  if(!spread)return cameraAxis(-49,26);
  return id==='case'?cameraAxis(-16,31):cameraAxis(-32,19);
 }
 function resize(axis){
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  suspended=true;
  const ratio=Math.min(devicePixelRatio||1,2.5,3200/Math.max(w,h));
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  renderer.setSize(w,h,false);
  const pad=Math.min(buttons.offsetHeight+20,h*.34),room=Math.max(1,h-pad);
  bounds.makeEmpty();root.updateMatrixWorld(true);
  for(const record of visible())bounds.expandByObject(record.mesh,true);
  if(!ready||axis){
   bounds.getCenter(center);
   orbit.target.copy(center);
   camera.position.copy(axis||defaultAxis()).normalize().multiplyScalar(500).add(center);
   camera.zoom=1;orbit.update();camera.updateMatrixWorld(true);
  }
  // Use projected vertices. AABB corners overstate the rotated cable and strip.
  const flat=new T.Box3();
  for(const {mesh} of visible()){
   mat.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
   const pos=mesh.geometry.attributes.position;
   for(let i=0;i<pos.count;i++)flat.expandByPoint(point.fromBufferAttribute(pos,i).applyMatrix4(mat));
  }
  const size=flat.getSize(V()),mid=flat.getCenter(V());
  const half=1.119*Math.max(size.x,size.y*w/room,.4)/2,v=half*h/w;
  const offset=pad*half/w;
  camera.left=mid.x-half;camera.right=mid.x+half;
  camera.top=mid.y+v-offset;camera.bottom=mid.y-v-offset;
  camera.updateProjectionMatrix();
  ready=true;suspended=false;host.dataset.ready='true';draw();
 }
 let packet;
 function visibility(){
  if(!packet)return;
  for(const [key,{spec,vertex}]of map){
   const shift=(spread||solo||selected)?0:spec.vertices;
   const start=spec.start+shift;
   vertex.array.set(packet.subarray(start,start+spec.vertices));vertex.needsUpdate=true;
  }
 }
 function publish(){
  const url=new URL(location.href);
  if(selected)url.searchParams.set('part',selected);else url.searchParams.delete('part');
  if(solo)url.searchParams.set('solo','1');else url.searchParams.delete('solo');
  if(variant)url.searchParams.set('variant',variant);
  if(url.href!==location.href)history.replaceState(history.state,'',url);
 }
 function refresh(axis,edit=true){
  const current=map.get(selected);
  if(!current){selected='';solo=false}
  select.value=selected;only.disabled=!selected;
  only.setAttribute('aria-pressed',String(solo));
  only.textContent=solo?'Show all':'Isolate';
  only.title=solo?'Return to the assembly (F)':'Show the selected piece on its own (F)';
  const desc=unit===1?'CAD extents · X × Y × Z':'Length × width × height';
  tools.querySelector('span').textContent=current?desc:variant?'Housing and lid · '+info.assembled[2]+' mm high':'Select a piece to see its dimensions';
  for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.variant===variant));
  surface.setAttribute('aria-description',variant?variant+' side down, '+info.assembled[2]+' mm high':map.size+' parts');
  host.dataset.variant=variant;host.dataset.pieces=String(map.size);host.dataset.extent=info.assembled.join(',');
  tools.querySelector('strong').textContent=current?names(current.spec.xyz):'';
  tools.dataset.current=selected;tools.dataset.solo=String(solo);
  host.dataset.split=String(spread);
  if(edit)publish();
  for(const [key,d] of map){
   const {mesh,spec,home,real,faded}=d;
   mesh.position.copy(home);
   if(spread)mesh.position.addScaledVector(V(...spec.offset),1/unit);
   const ghost=!!selected&&selected!==key;
   mesh.visible=!solo||!ghost;
   mesh.material=ghost?faded:real;
   mesh.castShadow=mesh.receiveShadow=!ghost;
  }
  root.updateMatrixWorld(true);bounds.makeEmpty();
  for(const d of visible())if(d.mesh.castShadow)bounds.expandByObject(d.mesh,true);
  lights(bounds);visibility();renderer.shadowMap.needsUpdate=true;
  resize(axis===true?defaultAxis():axis);
 }
 const direction=()=>camera.position.clone().sub(orbit.target).normalize();
 function pick(name,isolated=solo){
  const old=solo;
  selected=map.has(name)?name:'';solo=!!selected&&isolated;
  refresh(solo||old?true:null);
 }
 function toggle(){if(selected)pick(selected,!solo)}
 select.onchange=()=>pick(select.value);
 only.onclick=toggle;
 function pose(key){
  if(key==='iso'){spread=false;solo=false;selected='';refresh(true);return}
  if(key==='explode'){spread=!spread;solo=false;refresh(true);return}
  const dir={top:V(0,1,1e-6),bottom:V(0,-1,-1e-6),side:V(0,0,1)}[key];
  if(dir)resize(dir);
 }
 const ray=new T.Raycaster(),touches=new Set();
 function hit(e){
  const b=surface.getBoundingClientRect();
  const uv=new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);
  camera.updateMatrixWorld(true);ray.setFromCamera(uv,camera);
  const hit=ray.intersectObjects(visible().map(d=>d.mesh),false)[0];
  return hit?.object.name||'';
 }
 let start;
 surface.addEventListener('pointerdown',e=>{
  touches.add(e.pointerId);
  start=touches.size===1&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
 });
 surface.addEventListener('pointermove',e=>{
  if(start&&Math.hypot(start.x-e.clientX,start.y-e.clientY)>5)start=null;
 });
 surface.addEventListener('pointerup',e=>{
  touches.delete(e.pointerId);
  if(start?.id===e.pointerId&&!touches.size&&Math.hypot(start.x-e.clientX,start.y-e.clientY)<5){
   const key=hit(e);if(!solo)pick(key===selected?'':key);
  }
  start=null;
 });
 surface.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);start=null});
 surface.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||!['f','F','Home','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','-','=','+'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='f'||e.key==='F'){toggle();return}
  if(e.key==='Home'){buttons.querySelector('[data-pose=iso]').click();return}
  if(e.key.startsWith('Arrow')){
   const polar=new T.Spherical().setFromVector3(direction().multiplyScalar(500));
   polar.phi+=e.key==='ArrowUp'?-.17:e.key==='ArrowDown'?.17:0;
   polar.theta+=e.key==='ArrowLeft'?-.17:e.key==='ArrowRight'?.17:0;
   camera.position.setFromSpherical(polar.makeSafe()).add(orbit.target);
  }else{camera.zoom=T.MathUtils.clamp(camera.zoom*(e.key==='-'?.8:1.25),orbit.minZoom,orbit.maxZoom);camera.updateProjectionMatrix()}
  orbit.update();draw();
 });
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;host.dataset.ready='lost'});
 surface.addEventListener('webglcontextrestored',()=>{
  failed=false;shadows();ready=false;refresh(true,false);
 });
 let edition=0;
 function loadLight(){
  const current=++edition;
  packet=null;host.dataset.light='pending';
  lightPacket(info.light).then(data=>{
   if(current!==edition)return;
   packet=data;visibility();host.dataset.light='complete';draw();
  }).catch(()=>{if(current===edition)host.dataset.light='geometry'});
 }
 loadLight();
 const observer=new ResizeObserver(()=>resize());observer.observe(host);observer.observe(buttons);
 window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  failed=true;cancelAnimationFrame(raf);observer.disconnect();orbit.dispose();renderer.dispose();
 });
 refresh(true,false);
 return {resize,pose,get exploded(){return spread}};
}
