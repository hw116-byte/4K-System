import {readPack,lighting} from '../lighting/geometry.mjs?v=5';
import {createVisibility} from './visibility.mjs?v=4';
import * as T from 'three';
import {OrbitControls} from '../../wireless/vendor/OrbitControls.js';
import {makeMarkers} from './markers.mjs?v=4';
import {finishes} from '../lighting/materials.mjs?v=5';
import {makeProbe} from '../studio/probe.mjs?v=5.7';

const V=(...args)=>new T.Vector3(...args);
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const host=new Set(['hdmi','xem8310']);
const deg=T.MathUtils.degToRad;

function corners(box){
 const points=[];
 for(let n=0;n<8;n++)points.push(V(...['x','y','z'].map((k,i)=>box[(n>>i)&1?'max':'min'][k])));
 return points;
}
function softness(){
 // The studio sweep is purely visual. Feather it before the canvas boundary,
 // including after a user pan. Its plane always sits behind the hardware.
 const uniforms={field:{value:new T.Vector2()},opacity:{value:0}};
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:'varying vec2 xy; void main(){xy=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:[
   'varying vec2 xy; uniform vec2 field; uniform float opacity;',
   'void main(){',
   ' vec2 edge=min(gl_FragCoord.xy,field-gl_FragCoord.xy);',
   ' float fade=smoothstep(0.,min(field.x,field.y)*.12,min(edge.x,edge.y));',
   ' float r2=dot(xy,xy);',
   ' float blur=(exp(-2.65*r2)-.07066)*(1.-smoothstep(.55,1.,r2));',
   ' gl_FragColor=vec4(.013,.029,.048,opacity*fade*max(0.,blur));',
   ' #include <colorspace_fragment>',
   '}'
  ].join('\n')
 });
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),mat);
 mesh.rotation.x=-Math.PI/2;
 mesh.renderOrder=-1;
 return mesh;
}
export function create(ctx,ui){
 const {canvas,viewport}=ui,three=ctx.key==='three',isB=ctx.key==='b';
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),sun=lighting(scene),ray=new T.Raycaster();
 const studio=finishes(renderer,canvas,invalidate);
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,3500);
 const cameraUpdate=()=>{if(moving)viewport.classList.add("turning");modified=true;invalidate()};
 const inFlight=new Map(),loaded=new Set();
 const parts=new Map(),guides=[],shadows=[softness(),softness()];
 scene.add(...shadows);
 const byKey=key=>parts.get(key);
 const isolate=key=>three&&key?.startsWith('flex')?'native-flex':key;
 const selected=()=>byKey(isolate(state.board));
 function register({key,model,matrix=I,spread=0},plug=false){
  const node=new T.Group(),real=new T.Group();
  node.name=key;scene.add(node);node.add(real);
  real.matrixAutoUpdate=false;real.matrix.set(...matrix);
  const bounds=new T.Box3();
  node.visible=false;
  parts.set(key,{key,model,node,real,materials:[],triangles:[],hull:[],spread,bounds,box:bounds.clone(),plug});
 }
 function populate(part,entries){
  const {key,real,plug,materials,triangles,hull,bounds}=part;
  if(triangles.length)return;
  for(const [index,{geometry,finish}] of entries.entries()){
   const mat=studio.make(part.model,index,geometry,finish);
   const m=new T.Mesh(geometry,mat);m.name=key;m.userData.pick=plug?'lead':key;m.userData.batch=index;
   m.castShadow=true;m.receiveShadow=true;
   real.add(m);materials.push(mat);triangles.push(m);visibility.add(m);
   for(const point of corners(geometry.boundingBox))hull.push(point.applyMatrix4(real.matrix));
  }
  bounds.setFromPoints(hull);part.box.copy(bounds);
 }
 for(const board of ctx.boards)register(board);
 // The free span bends in the assembly. All solo inspection uses the original
 // flat CAD and its own material groups, with the real footprint coordinates.
 if(three&&ctx.packets['site-flex']){
  const [ox,oz]=ctx.probes['site-flex'].registration.xz;
  register({key:'native-flex',model:'site-flex',matrix:[0,0,1,-oz-56.875, 0,1,0,0, -1,0,0,ox+6.4, 0,0,0,1]});
 }
 if(ctx.tethered){
  register({key:'p3plug',model:'p3plug'},true);
  register({key:'j3plug',model:'j3plug',spread:byKey('frontend').spread},true);
 }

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
 const visibility=createVisibility(renderer,scene,cam,parts,lead,[...shadows,...guides.map(v=>v.line)]);
 let moving=false;
 const project=point=>{
  const v=point.clone().project(cam);
  return {x:(v.x+1)*w*.5,y:(1-v.y)*h*.5};
 };
 function paint(){
  frame=0;
  if(!live||w<1||h<1)return;
  cam.updateMatrixWorld();
  const above=cam.matrixWorld.elements[9];
  for(const mesh of shadows){
   if(!mesh.visible)continue;
   const {top,bottom,opacity}=mesh.userData;
   mesh.position.y=above>=0?bottom:top;
   const {uniforms}=mesh.material;
   uniforms.field.value.set(canvas.width,canvas.height);
   uniforms.opacity.value=opacity*T.MathUtils.smoothstep(Math.abs(above),.025,.24);
  }
  renderer.render(scene,cam);
  const individual=selected();
  studio.inspect(cam,individual?.real,individual?.model);
  probe?.draw();
  if(state.labels&&!state.board){
   const visible=!moving&&visibility.lookup(w,h,[state.view,state.chip,state.spread].join(':'));
   markers.place(w,h,project,vertical,visible);
  }
  canvas.dataset.drawn='1';
 }
 function invalidate(){if(live&&!frame)frame=requestAnimationFrame(paint)}
 // One visibility rule drives both the download plan and the displayed scene.
 // Hidden positions exist immediately, but only requested mesh groups need buffers.
 function selection(s){
  const active=s.chip?new Set(ctx.signals[s.chip-1].lines[s.line].map(row=>row[0])):null;
  return ({key,plug})=>s.board?key===isolate(s.board):
   key==='native-flex'?false:
   active?active.has(key):
   s.view==='card-a'||s.view==='card-b'?key==='radio-logic'||key===s.view:
   s.view==='carrier'?key.startsWith('direct-')||key==='router'||key==='daughter':
   s.view==='head'&&!ctx.tethered?!key.startsWith('direct-'):
   s.view==='host'?host.has(key):
   s.view==='head'?!host.has(key)&&!plug:
   s.view==='stack'?key==='frontend'||key==='site-ldo':
   s.view==='link'?plug||key==='frontend'||key==='hdmi':true;
 }
 function fetchGroup(file){
  if(!inFlight.has(file)){
   const job=readPack(new URL(file,import.meta.url)).then(entries=>{
    const packet=new Map(entries);
    const required=file===ctx.frontPacket?['frontend']:Object.keys(ctx.packets).filter(id=>ctx.packets[id]===file);
    if(required.some(id=>!packet.has(id)))throw Error('Incomplete geometry for '+file);
    for(const p of parts.values())if(packet.has(p.model))populate(p,packet.get(p.model));
    for(const model of packet.keys())loaded.add(model);
   }).finally(()=>inFlight.delete(file));
   inFlight.set(file,job);
  }
  return inFlight.get(file);
 }
 function prepare(s){
  const needs=new Set([...parts.values()].filter(selection(s)).map(p=>p.model).filter(k=>!loaded.has(k)));
  if(!needs.size)return null;
  const files=new Set();
  const common=ctx.packets.frontend;
  for(const model of needs){
   const file=ctx.packets[model];
   if(!file)throw Error('Unknown assembly part');
   // Full-system views still reuse the original shared host file with the Frontend.
   // A signal or headstage view can use the small, identical Frontend on its own.
   const compact=model==='frontend'&&ctx.frontPacket&&!inFlight.has(common)&&
    ![...needs].some(id=>id!==model&&ctx.packets[id]===common);
   files.add(compact?ctx.frontPacket:file);
  }
  return [...files].map(file=>{
   const task=fetchGroup(file);
   return file===ctx.frontPacket?task.catch(()=>fetchGroup(common)):task;
  });
 }
 function setPositions(){
  const s=state.board?0:state.spread/100;
  const linkVisible=ctx.tethered&&!state.board&&!state.chip&&['system','link'].includes(state.view);
  const visible=selection(state);
  for(const a of parts.values()){
   const {node}=a;
   node.visible=visible(a);
   if(node.visible&&!a.triangles.length)throw Error('Missing assembly part '+a.key);
   node.position.y=s*a.spread;
   a.box.copy(a.bounds).translate(node.position);
  }
  lead.visible=linkVisible;
  studio.show([...parts.values()].filter(a=>a.node.visible).map(a=>a.model),selected()?.model||'');
  if(ctx.tethered&&s!==previousSpread){
   const a=p3.clone().add(V(24.95,0,0)).add(byKey('p3plug').node.position);
   const b=j3.clone().add(V(-24.95,0,0)).add(byKey('j3plug').node.position);
   const path=new T.CubicBezierCurve3(a,a.clone().add(V(26,0,0)),b.clone().add(V(-26,0,0)),b);
   lead.geometry.dispose();
   lead.geometry=new T.TubeGeometry(path,80,2.1,20,false);
   mid=path.getPoint(.5);previousSpread=s;
  }
  for(const {a,b,p,q,line} of guides){
   const x=byKey(a).node,y=byKey(b).node;
   // Assembly dashed lines indicate mating centres only. No drawn copper paths.
   line.visible=!state.chip&&x.visible&&y.visible&&s>.025;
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
  if(linkVisible&&state.view==='link'){
   toFocus=corners(new T.Box3(V(-139,Math.min(-10,j3.y+s*byKey('frontend').spread-6),-68),V(2,9,15)));
  }
  shadows.forEach((mesh,i)=>{
   const b=foot[i];mesh.visible=!b.isEmpty()&&!!(state.board||state.chip||state.view!=='link');
   if(!mesh.visible)return;
   const dims=b.getSize(V()),c=b.getCenter(V());
   const offset=Math.max(.35,dims.z*.055);
   mesh.userData={top:b.max.y+offset,bottom:b.min.y-offset,opacity:state.board.startsWith('flex')?.09:state.board?.225:.21-s*.072};
   mesh.position.set(c.x+dims.x*.022,0,c.z+dims.z*.044);
   mesh.scale.set(dims.x*1.62,dims.z*1.72,1);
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
   if(b==='direct-4k')return [114,52];
   if(b==='direct-g')return [-23,56];
   if(b==='daughter')return [-20,52];
   if(b==='pcb512')return [17,-47];
   if(b==='card-b')return [-15,-49];
   if(b==='router'&&ctx.key==='direct4k')return [116,52];
   if(b.startsWith('j')&&ctx.key==='direct4k')return [-78,51];
   if(b.startsWith('j'))return [-156,-51];
   if(b==='site-ldo')return [16,58];
   return [19,50];
  }
  if(ctx.key==='direct4k')return state.view==='head'&&!state.chip?[112,24]:[113,state.spread?29:41];
  if(ctx.key==='direct')return [-25,state.spread?32:48];
  if(ctx.key==='wireless')return [35,state.spread?26:36];
  if(state.chip)return three?[7,43]:[22,24];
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
  const upright=w/h<1.06&&(!b&&ctx.tethered&&!state.chip&&['system','link'].includes(view)||b&&b.startsWith('flex'));
  const change=vertical!==!!upright;vertical=!!upright;
  if(reset||change||!controls){
   const [az,al]=pose(),a=deg(vertical?0:az),t=deg(al);
   cam.up.set(vertical?-1:0,vertical?0:1,0);
   cam.position.set(Math.sin(a)*Math.cos(t),Math.sin(t),Math.cos(a)*Math.cos(t)).multiplyScalar(1000);
   cam.zoom=1;cam.lookAt(0,0,0);
   if(controls){controls.removeEventListener('change',cameraUpdate);controls.dispose()}
   controls=new OrbitControls(cam,canvas);
   controls.enableDamping=false;controls.enablePan=true;controls.screenSpacePanning=true;
   controls.zoomToCursor=true;controls.zoomSpeed=1.42;controls.minZoom=.38;controls.maxZoom=b?64:32;
   controls.rotateSpeed=.78;controls.addEventListener('change',cameraUpdate);
   moving=false;viewport.classList.remove('turning');
   controls.addEventListener('start',()=>{moving=true});
   controls.addEventListener('end',()=>{moving=false;viewport.classList.remove('turning');invalidate()});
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
   else if(w<560&&h>=235&&!(state.spread>=18&&!state.chip&&['a','b','direct4k'].includes(ctx.key))&&(state.chip||!ctx.tethered||view==='head'||view==='stack')){
    mw=w*.90;mh=h-Math.min(h*.38,110);
   }
   else if(view==='head'||view==='stack'||state.chip||!ctx.tethered){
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
 let contextView=null,boardView=null,assemblyView=null,sourceBoardView=null;
 function saveCamera(){
  if(!live||!w||!h||!controls)return null;
  return {key:state.board||state.view,chip:state.chip,spread:state.spread,position:cam.position.clone(),target:controls.target.clone(),
   zoom:cam.zoom,top:cam.top,right:cam.right,w,h,vertical,modified};
 }
 function restore(saved){
  if(!saved||saved.key!==(state.board||state.view)||state.chip!==saved.chip||
    (!state.board&&state.spread!==saved.spread)||vertical!==saved.vertical||w!==saved.w||h!==saved.h)return;
  Object.assign(cam,{zoom:saved.zoom,top:saved.top,bottom:-saved.top,left:-saved.right,right:saved.right});
  cam.position.copy(saved.position);controls.target.copy(saved.target);cam.lookAt(controls.target);
  cam.updateProjectionMatrix();controls.update();modified=saved.modified;
 }
 let probe=null,inspected='',probeQuery='',focused=false;
 function detach(){
  if(!probe)return;
  probe.dispose();probe=null;focused=false;inspected=probeQuery='';
  for(const name of ['unit','vertices','triangles','bare'])delete canvas.dataset[name];
 }
 function inspect(point,side,span){
  const p=selected();
  if(!live||!p?.node.visible)return;
  resize();
  const world=p.real.matrixWorld;
  const target=point.clone().applyMatrix4(world);
  const normal=V(0,side?-1:1,0).transformDirection(world);
  const long=p.model==='site-flex';
  // Looking straight along the orbit's up axis would lose the azimuth.
  // Use the board's local directions to keep the lettering upright when
  // different copies of one PCB have opposing orientations in the stack.
  const sky=(long&&!vertical?V(-1,0,0):V(0,0,-1)).transformDirection(world);
  const pole=normal.dot(cam.up);
  if(Math.abs(pole)>.99)normal.addScaledVector(sky,-Math.sign(pole)*.00035).normalize();
  controls.target.copy(target);
  cam.position.copy(target).addScaledVector(normal,1000);
  cam.lookAt(target);controls.update();
  modified=true;focused=true;fit(false);
  const [dx,dy]=long&&vertical?[span[1],span[0]]:span;
  const field=Math.max(4.1,dx*1.55,dy*1.55*w/Math.max(h,1),p.box.getSize(V()).length()*.037);
  cam.zoom=T.MathUtils.clamp(2*cam.right/field,.65,controls.maxZoom);
  cam.updateProjectionMatrix();controls.update();invalidate();
 }
 function attach(next){
  const p=selected(),bridge=p&&ctx.probes?.[p.model];
  if(!live||!bridge||ui.embed){detach();return}
  if(probe&&inspected!==state.board)detach();
  if(!probe){
   const sum=f=>p.triangles.reduce((a,t)=>a+f(t.geometry),0);
   canvas.dataset.unit=p.model;
   canvas.dataset.vertices=sum(g=>g.attributes.position.count);
   canvas.dataset.triangles=sum(g=>g.index.count/3);
   canvas.dataset.bare='0';
   inspected=state.board;
   const bare=(hidden,surface)=>{
    for(const t of p.triangles)t.visible=!hidden||surface.includes(t.userData.batch);
    canvas.dataset.bare=hidden?'1':'0';
    studio.unpopulated(p.model,hidden);
    renderer.shadowMap.needsUpdate=true;invalidate();
   };
   const change=q=>{
    probeQuery=q.toString();ui.selection(probeQuery);
    if(!probeQuery&&focused){focused=false;resize();fit(true)}
   };
   probe=makeProbe({T,host:viewport,id:p.model,root:p.real,camera:cam,surface:canvas,tools:ui.tools,
    inspect,requestDraw:invalidate,bare,
    assembly:{viewer:ui.viewer,bridge,base:ui.base,embed:ui.embed,change,origin:ui.origin,neighbor:ui.neighbor}});
  }
  if(probeQuery!==(next.pick||'')){
   probeQuery=next.pick||'';
   if(probeQuery)probe.loadSelection(new URLSearchParams(probeQuery),!next.keepPose);
   else probe.clear();
  }
 }
 function update(next,reset=false){
  const entering=!state.chip&&next.chip,leaving=state.chip&&!next.chip;
  if(entering){
   assemblyView=state.board?contextView:saveCamera();
   sourceBoardView=state.board?(live?saveCamera():boardView):null;
   contextView=boardView=null;
  }else if(leaving){
   contextView=next.board?assemblyView:null;
   boardView=next.board?sourceBoardView:null;
  }else if(live&&!state.board&&next.board)contextView=saveCamera();
  if(live&&state.board===next.board&&state.board&&next.face!=='3d')boardView=saveCamera();
  const changed=state.board!==next.board||state.view!==next.view||state.chip!==next.chip;
  if(changed||next.face!=='3d')detach();
  const old=state;state={...next};live=state.face==='3d';
  if(!live){markers.clear();studio.inspect(cam,null,null);return}
  if(changed||old.spread!==state.spread||old.labels!==state.labels||old.face!==state.face){
   setPositions();hover('');
  }
  resize();
  if(changed||old.face!==state.face||reset||old.spread!==state.spread)fit(reset||changed||old.face!==state.face);
  if(leaving){restore(state.board?sourceBoardView:assemblyView);assemblyView=sourceBoardView=null}
  else if(!entering&&!state.board&&old.board){restore(contextView);contextView=null}
  else if(old.face!=='3d'&&state.board&&old.board===state.board){restore(boardView);boardView=null}
  attach(next);
  invalidate();
 }
 function zoom(rate){
  if(!live)return;
  cam.zoom=T.MathUtils.clamp(cam.zoom*rate,controls.minZoom,controls.maxZoom);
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
 return {update,hover,zoom,poseString,openPose,prepare,detach,showPin:q=>probe?.loadSelection(q),reset:()=>{
  focused=false;if(probe)probe.clear();resize();fit(true);
 }};
}
