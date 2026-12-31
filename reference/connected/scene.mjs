import * as T from 'three';
import {OrbitControls} from '../../wireless/vendor/OrbitControls.js';
import {makeMarkers} from './markers.mjs';

const V=(...args)=>new T.Vector3(...args);
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const host=new Set(['hdmi','xem8310']);
const deg=T.MathUtils.degToRad;

// Only the public, positioned CAD meshes are in the packets. XYZ uses float32
// throughout. Each physical instance owns its materials but shares mesh buffers.
async function readPack(key,progress){
 const request=await fetch(new URL('./'+key+'-v3.bin',import.meta.url));
 if(!request.ok)throw Error('Unable to load the 3D data for '+key);
 const bytes=await request.arrayBuffer();
 const signature=new Uint8Array(bytes,0,2);
 const raw=signature[0]===31 && signature[1]===139?
   await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes;
 const n=new DataView(raw).getUint32(0,true),start=4+n;
 const entries=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)));
 const bank=new Map();
 for(const [id,finish,count,faces,p,ns,ix] of entries){
  const arr=new Float32Array(raw,start+p,count*3),pos=new Float32Array(count*3);
  for(let v=0;v<count;v++){
   pos[3*v]=arr[v];pos[3*v+1]=arr[v+count];pos[3*v+2]=arr[v+2*count];
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(pos,3));
  if(ns>=0)geometry.setAttribute('normal',new T.BufferAttribute(new Int16Array(raw,start+ns,3*count),3,true));
  const Index=count>65535?Uint32Array:Uint16Array;
  geometry.setIndex(new T.BufferAttribute(new Index(raw,start+ix,3*faces),1));
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  if(!bank.has(id))bank.set(id,[]);
  bank.get(id).push({geometry,finish});
 }
 progress();
 return [...bank];
}
function corners(box){
 const points=[];
 for(let n=0;n<8;n++)points.push(V(...['x','y','z'].map((k,i)=>box[(n>>i)&1?'max':'min'][k])));
 return points;
}
function lighting(scene){
 scene.add(new T.HemisphereLight(0xf9fbff,0xe5eef8,1.7));
 function sun(x,y,z,color,power){
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l;
 }
 const key=sun(-55,90,36,0xfffcf6,2.25);
 sun(50,32,-65,0xeff5ff,1.12);
 sun(12,-98,-23,0xffffff,2.75);
 sun(-18,-5,95,0xfffdfa,.55);
 scene.add(key.target);
 key.castShadow=true;
 key.shadow.mapSize.set(2048,2048);
 key.shadow.radius=2.8;
 key.shadow.bias=-.00028;
 return function(box){
  const c=box.getCenter(V()),s=Math.max(4,box.getSize(V()).length()/2);
  key.position.copy(c).addScaledVector(V(-.52,.84,.34),s*3);
  key.target.position.copy(c);
  key.shadow.normalBias=s*.00075;
  Object.assign(key.shadow.camera,{near:s,far:s*5,left:-s,right:s,top:s,bottom:-s});
  key.shadow.camera.updateProjectionMatrix();
 };
}
function softness(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
 const g=canvas.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);
 for(const [stop,strength] of [[0,.9],[.48,.66],[.75,.28],[1,0]])r.addColorStop(stop,'rgba(255,255,255,'+strength+')');
 g.fillStyle=r;g.fillRect(0,0,256,256);
 const map=new T.CanvasTexture(canvas);
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,color:0x243a4e,transparent:true,depthWrite:false,opacity:.16}));
 mesh.rotation.x=-Math.PI/2;
 mesh.renderOrder=-1;
 return mesh;
}
export async function create(ctx,ui){
 const {canvas,viewport}=ui,three=ctx.key==='three',isB=ctx.key==='b';
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),sun=lighting(scene),ray=new T.Raycaster();
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,3500);
 const cameraUpdate=()=>{modified=true;invalidate()};
 let done=0;
 const progress=()=>ui.progress(++done,ctx.files.length);
 const assets=new Map((await Promise.all(ctx.files.map(k=>readPack(k,progress)))).flat());
 const parts=new Map(),guides=[],shadows=[softness(),softness()];
 scene.add(...shadows);
 const byKey=key=>parts.get(key);
 function register({key,model,matrix=I,spread=0},plug=false){
  const node=new T.Group(),real=new T.Group();
  node.name=key;scene.add(node);node.add(real);
  real.matrixAutoUpdate=false;real.matrix.set(...matrix);
  const materials=[],triangles=[],hull=[];
  for(const {geometry,finish} of assets.get(model)){
   const [r,g,b,metalness,roughness]=finish;
   const mat=new T.MeshStandardMaterial({color:new T.Color(r,g,b),metalness,roughness,flatShading:!geometry.attributes.normal});
   const m=new T.Mesh(geometry,mat);m.name=key;m.userData.pick=plug?'lead':key;
   m.castShadow=true;m.receiveShadow=true;
   real.add(m);materials.push(mat);triangles.push(m);
   for(const point of corners(geometry.boundingBox))hull.push(point.applyMatrix4(real.matrix));
  }
  const bounds=new T.Box3().setFromPoints(hull);
  parts.set(key,{key,node,materials,triangles,hull,spread,bounds,box:bounds.clone(),plug});
 }
 for(const board of ctx.boards)register(board);
 register({key:'p3plug',model:'p3plug'},true);
 register({key:'j3plug',model:'j3plug',spread:byKey('frontend').spread},true);

 // Mouth datums are in millimetres. Each Type D plug travels with its socket.
 const p3=V(-124,-3.216,-52),j3=V(-26.085,-3.216,-1);
 const lead=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0x26343f,roughness:.63,metalness:.1}));
 lead.name='lead';lead.userData.pick='lead';lead.castShadow=true;lead.receiveShadow=true;scene.add(lead);
 let mid=V(),previousSpread=-1;
 for(const [a,b,p,q] of ctx.guides){
  const line=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0x437698,dashSize:1.15,gapSize:.85,transparent:true,opacity:.66}));
  scene.add(line);guides.push({a,b,p:V(...p),q:V(...q),line});
 }
 let state={},w=0,h=0,vertical=false,controls,modified=false,live=false,frame=0,hovered='',toFocus=[];
 const markers=makeMarkers(ctx,ui);
 const project=point=>{
  const v=point.clone().project(cam);
  return {x:(v.x+1)*w*.5,y:(1-v.y)*h*.5};
 };
 function paint(){
  frame=0;
  if(!live||w<1||h<1)return;
  cam.updateMatrixWorld();
  renderer.render(scene,cam);
  if(state.labels && !state.board)markers.place(w,h,project,vertical);
  canvas.dataset.drawn='1';
 }
 function invalidate(){if(live&&!frame)frame=requestAnimationFrame(paint)}
 function setPositions(){
  const s=state.board?0:state.spread/100;
  const linkVisible=!state.board&&['system','link'].includes(state.view);
  for(const a of parts.values()){
   const {node,key}=a;
   node.visible=state.board?key===state.board:
    state.view==='host'?host.has(key):
    state.view==='head'?!host.has(key)&&!a.plug:
    state.view==='stack'?key==='frontend'||key==='site-ldo':
    state.view==='link'?a.plug||key==='frontend'||key==='hdmi':true;
   node.position.y=s*a.spread;
   a.box.copy(a.bounds).translate(node.position);
  }
  lead.visible=linkVisible;
  if(s!==previousSpread){
   const a=p3.clone().add(V(24.95,0,0)).add(byKey('p3plug').node.position);
   const b=j3.clone().add(V(-24.95,0,0)).add(byKey('j3plug').node.position);
   const path=new T.CubicBezierCurve3(a,a.clone().add(V(26,0,0)),b.clone().add(V(-26,0,0)),b);
   lead.geometry.dispose();
   lead.geometry=new T.TubeGeometry(path,80,2.1,20,false);
   mid=path.getPoint(.5);previousSpread=s;
  }
  for(const {a,b,p,q,line} of guides){
   const x=byKey(a).node,y=byKey(b).node;
   line.visible=x.visible&&y.visible&&s>.025;
   if(!line.visible)continue;
   line.geometry.dispose();
   line.geometry=new T.BufferGeometry().setFromPoints([p.clone().add(x.position),q.clone().add(y.position)]);
   line.computeLineDistances();
  }
  const all=new T.Box3(),foot=[new T.Box3(),new T.Box3()];
  toFocus=[];
  for(const part of parts.values()){
   if(!part.node.visible)continue;
   all.union(part.box);
   if(!part.plug)foot[+host.has(part.key)].union(part.box);
   for(const v of part.hull)toFocus.push(v.clone().add(part.node.position));
  }
  if(lead.visible){
   const pos=lead.geometry.getAttribute('position');
   for(let i=0;i<pos.count;i+=10)toFocus.push(V().fromBufferAttribute(pos,i));
  }
  if(!state.board&&state.view==='link'){
   toFocus=corners(new T.Box3(V(-139,Math.min(-10,j3.y+s*byKey('frontend').spread-6),-68),V(2,9,15)));
  }
  shadows.forEach((mesh,i)=>{
   const b=foot[i];mesh.visible=!b.isEmpty()&&(state.board||state.view!=='link');
   if(!mesh.visible)return;
   const dims=b.getSize(V()),c=b.getCenter(V());
   mesh.position.set(c.x+dims.x*.025,b.min.y-Math.max(.35,dims.z*.036),c.z+dims.z*.04);
   mesh.scale.set(dims.x*1.49,dims.z*1.55,1);
   mesh.material.opacity=state.board.startsWith('flex')?.066:state.board?.17:.15-s*.06;
  });
  scene.updateMatrixWorld(true);
  sun(all);renderer.shadowMap.needsUpdate=true;
  markers.load(state,parts,{p3,j3,mid});
 }

function pose(){
  const b=state.board;
  if(b){
   if(b==='hdmi')return [17,55];
   if(b==='frontend')return [-16,-49];
   if(b.startsWith('flex'))return [-10,39];
   if(b.startsWith('chip'))return [-22,49];
   if(b.startsWith('j'))return [27,-46];
   if(b==='site-ldo')return [16,58];
   return [19,50];
  }
  switch(state.view){
   case'host':return [18,45];
   case'link':return [0,54];
   case'head':return three?[9,48]:[23,isB?23:25];
   case'stack':return [-31,24];
   default:return three?[4,49]:[12,47];
  }
 }
 function fit(reset=true){
  if(!w||!h||!live)return;
  const b=state.board,view=state.view;
  const upright=w/h<1.06&&(!b&&['system','link'].includes(view)||b&&b.startsWith('flex'));
  const change=vertical!==!!upright;vertical=!!upright;
  if(reset||change||!controls){
   const [az,al]=pose(),a=deg(vertical?0:az),t=deg(al);
   cam.up.set(vertical?-1:0,vertical?0:1,0);
   cam.position.set(Math.sin(a)*Math.cos(t),Math.sin(t),Math.cos(a)*Math.cos(t)).multiplyScalar(1000);
   cam.zoom=1;cam.lookAt(0,0,0);
   if(controls){controls.removeEventListener('change',cameraUpdate);controls.dispose()}
   controls=new OrbitControls(cam,canvas);
   controls.enableDamping=false;controls.enablePan=true;controls.screenSpacePanning=true;
   controls.zoomToCursor=true;controls.zoomSpeed=1.42;controls.minZoom=.38;controls.maxZoom=32;
   controls.rotateSpeed=.78;controls.addEventListener('change',cameraUpdate);
   modified=false;
  }
  const direction=cam.position.clone().sub(controls.target).normalize();
  const right=V().crossVectors(cam.up,direction).normalize(),up=V().crossVectors(direction,right).normalize();
  const projected=new T.Box3();
  for(const v of toFocus)projected.expandByPoint(V(v.dot(right),v.dot(up),v.dot(direction)));
  const size=projected.getSize(V()),center=projected.getCenter(V());
  const hasLabels=!b&&state.labels;
  let mw=w*(b?.85:.90),mh=h*(b?.82:.84);
  if(hasLabels){
   if(vertical){mw=w-Math.min(w*.38,188);mh=h*.91}
   else if(view==='head'||view==='stack'){
    const gutter=three?(w<560?148:312):(w<560?190:294);
    mw=w-Math.min(w*(three?.39:.455),gutter);mh=h-Math.min(h*.28,105);
   }else{
    mh=h-Math.min(h*.32,122);mw=w*.91;
   }
  }
  const units=Math.max(size.x/mw,size.y/mh,.001);
  const target=right.multiplyScalar(center.x).addScaledVector(up,center.y).addScaledVector(direction,center.z);
  if(reset||change||!modified){
   controls.target.copy(target);cam.position.copy(target).addScaledVector(direction,1000);
  }
  cam.left=-w*units/2;cam.right=-cam.left;cam.bottom=-h*units/2;cam.top=-cam.bottom;
  cam.updateProjectionMatrix();cam.lookAt(controls.target);
  const edited=modified;controls.update();modified=edited;invalidate();
 }
 function resize(){
  if(!live)return;
  const nextW=viewport.clientWidth,nextH=viewport.clientHeight;
  if(!nextW||!nextH)return;
  const dpr=Math.min(2,Math.max(1.32,window.devicePixelRatio||1),Math.sqrt(3.2e6/(nextW*nextH)));
  if(nextW===w&&nextH===h&&renderer.getPixelRatio()===dpr)return;
  w=nextW;h=nextH;
  renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
  fit(false);
 }
 // Return to the same orbit and zoom after opening a PCB, a drawing or its layout.
 let contextView=null,boardView=null;
 function saveCamera(){
  if(!live||!w||!h||!controls)return null;
  return {key:state.board||state.view,position:cam.position.clone(),target:controls.target.clone(),
   zoom:cam.zoom,top:cam.top,right:cam.right,w,h,vertical,modified};
 }
 function restore(saved){
  if(!saved||saved.key!==(state.board||state.view)||vertical!==saved.vertical||w!==saved.w||h!==saved.h)return;
  Object.assign(cam,{zoom:saved.zoom,top:saved.top,bottom:-saved.top,left:-saved.right,right:saved.right});
  cam.position.copy(saved.position);controls.target.copy(saved.target);cam.lookAt(controls.target);
  cam.updateProjectionMatrix();controls.update();modified=saved.modified;
 }
 function update(next,reset=false){
  if(live&&!state.board&&next.board)contextView=saveCamera();
  if(live&&state.board===next.board&&state.board&&next.face!=='3d')boardView=saveCamera();
  const changed=state.board!==next.board||state.view!==next.view;
  const old=state;state={...next};live=state.face==='3d';
  if(!live){markers.clear();return}
  if(changed||old.spread!==state.spread||old.labels!==state.labels||old.face!==state.face){
   setPositions();hover('');
  }
  resize();
  if(changed||old.face!==state.face||reset||old.spread!==state.spread)fit(reset||changed||old.face!==state.face);
  if(!state.board&&old.board){restore(contextView);contextView=null}
  else if(old.face!=='3d'&&state.board&&old.board===state.board){restore(boardView);boardView=null}
  invalidate();
 }
 function zoom(rate){
  if(!live)return;
  cam.zoom=T.MathUtils.clamp(cam.zoom*rate,.38,32);
  cam.updateProjectionMatrix();modified=true;invalidate();
 }
 function hover(key){
  if(key===hovered)return;
  function tint(id,on){
   for(const m of id==='lead'?[lead.material,...byKey('p3plug').materials,...byKey('j3plug').materials]:byKey(id)?.materials||[]){
    m.emissive.setHex(on?0x005394:0x000000);
    m.emissiveIntensity=on?.52:0;
   }
  }
  tint(hovered,false);hovered=key;
  tint(hovered,true);
  canvas.classList.toggle('hit',!!key);
  markers.hover(key);invalidate();
 }
 function pick(x,y){
  if(state.board||!live)return '';
  const r=canvas.getBoundingClientRect();
  const hits=[];
  ray.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},cam);
  for(const part of parts.values()){
   if(!part.node.visible||!ray.ray.intersectsBox(part.box))continue;
   ray.intersectObjects(part.triangles,false,hits);
  }
  if(lead.visible)ray.intersectObject(lead,false,hits);
  return hits[0]?.object.userData.pick||'';
 }
 let down=null,timer=0,latest=null;
 function clearHover(){
  clearTimeout(timer);timer=0;
  ui.hover('');
 }
 function track(e){
  if(!live||e.pointerType==='touch'||state.board)return;
  latest=e;
  if(!timer)timer=setTimeout(()=>{
   timer=0;
   if(!down&&live)ui.hover(pick(latest.clientX,latest.clientY));
  },55);
 }
 canvas.addEventListener('pointerdown',e=>{
  clearHover();
  if(!e.isPrimary||down||e.button!==0){if(down)down.moved=true;return}
  down={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
 },true);
 canvas.addEventListener('pointermove',e=>{
  if(down){
   if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down.moved=true;
  }else if(!e.buttons)track(e);
 });
 canvas.addEventListener('pointerup',e=>{
  if(!down||e.pointerId!==down.id)return;
  const select=!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<=5;
  down=null;
  if(!select||e.shiftKey||e.ctrlKey||e.metaKey||state.board)return;
  const id=pick(e.clientX,e.clientY);
  if(id)ui.click(id);
 });
 canvas.addEventListener('pointercancel',()=>{down=null;clearHover()});
 canvas.addEventListener('pointerleave',clearHover);
 canvas.addEventListener('wheel',clearHover,{passive:true});
 canvas.addEventListener('keydown',e=>{
  const values={ArrowRight:[-.17,0],ArrowLeft:[.17,0],ArrowUp:[0,-.17],ArrowDown:[0,.17]};
  if(!Object.hasOwn(values,e.key))return;
  const [theta,phi]=values[e.key],o=controls.target;
  const q=new T.Quaternion().setFromUnitVectors(cam.up,V(0,1,0));
  const v=new T.Spherical().setFromVector3(cam.position.clone().sub(o).applyQuaternion(q));
  v.theta+=theta;v.phi=T.MathUtils.clamp(v.phi+phi,.015,Math.PI-.015);
  cam.position.setFromSpherical(v).applyQuaternion(q.invert()).add(o);controls.update();e.preventDefault();
 });
 new ResizeObserver(()=>resize()).observe(viewport);
 window.addEventListener('resize',resize);
 function poseString(){
  if(!live||!modified||!controls)return '';
  const dir=cam.position.clone().sub(controls.target).normalize();
  return [...dir.toArray(),...controls.target.toArray(),cam.zoom].map(x=>Number(x.toFixed(7))).join(',');
 }
 function openPose(pose){
  if(!live||!pose||pose.length>120||!controls)return;
  const values=pose.split(',').map(Number);
  if(values.length!==7||values.some(v=>!Number.isFinite(v)))return;
  const [x,y,z,tx,ty,tz,mag]=values,direction=V(x,y,z),target=V(tx,ty,tz);
  if(Math.abs(direction.length()-1)>.001||mag<controls.minZoom||mag>controls.maxZoom||target.length()>1100)return;
  controls.target.copy(target);
  cam.position.copy(target).addScaledVector(direction.normalize(),1000);
  cam.zoom=mag;cam.updateProjectionMatrix();controls.update();modified=true;invalidate();
 }
 return {update,hover,zoom,poseString,openPose,reset:()=>fit(true)};
}
