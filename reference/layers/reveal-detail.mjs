// At inspection scale the camera sees the original mesh and native surface
// artwork. In particular, the divider never enlarges a guessed PCB texture.
import * as T from 'three';
import {loadUnit} from '../studio/unit.mjs?v=5';
import {finishes} from '../lighting/materials.mjs?v=5';
import {lighting} from '../lighting/geometry.mjs?v=5';
const V=(...q)=>new T.Vector3(...q);
export async function openDetail(host,board,frame,redraw,signal){
 const id=board.key;
 const canvas=document.createElement('canvas');
 canvas.className='reveal-source';canvas.setAttribute('aria-hidden','true');
 const meshes=await loadUnit(id);
 if(signal.aborted||!host.isConnected)return;
 if(meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0)!==frame.vertices)throw Error('Unmatched board geometry');
 const config={alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'};
 const context=canvas.getContext('webgl2',config);
 if(!context)throw Error('Detailed model unavailable');
 const renderer=new T.WebGLRenderer({canvas,context,...config});
 let closed=false,lost=false,dirty=true,previous='',inspect='';
 const invalidate=()=>{if(!closed){dirty=true;redraw()}};
 const studio=finishes(renderer,canvas,invalidate);
 const root=new T.Group(),scene=new T.Scene();
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,1000);
 function dispose(){
  if(closed)return;
  closed=true;studio.dispose();
  for(const m of root.children){m.geometry.dispose();m.material.dispose()}
  for(const o of scene.children)o.shadow?.dispose();
  renderer.dispose();
  if(!lost)renderer.forceContextLoss();canvas.parentElement?.remove();
 }
 signal.addEventListener('abort',dispose,{once:true});
 canvas.addEventListener('webglcontextlost',e=>{
  if(closed)return;
  e.preventDefault();lost=true;dispose();redraw();
 });
 try{
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  for(const [i,{geometry,finish}]of meshes.entries()){
   const obj=new T.Mesh(geometry,studio.make(id,i,geometry,finish));
   obj.castShadow=true;obj.receiveShadow=true;root.add(obj);
  }
  const [ox,oz]=frame.origin;
  root.position.set(-ox,0,-oz);
  scene.add(root);root.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(root,true);
  lighting(scene)(box);renderer.shadowMap.needsUpdate=true;
  const dist=Math.max(20,box.getSize(V()).length()*2);
  camera.near=dist*.15;camera.far=dist*2.5;
  canvas.dataset.key=id;canvas.dataset.vertices=frame.vertices;
  const wrapper=document.createElement('div');wrapper.setAttribute('aria-hidden','true');wrapper.className='reveal-buffer';
  wrapper.append(canvas);host.append(wrapper);
  signal.addEventListener('abort',()=>wrapper.remove(),{once:true});
  studio.show([id],id);
  // A point on the board has world coordinates [x, elevation, y]. With a
  // normal camera elevation drops out. Set the complete frame from the
  // two rows of the 2D viewer's transform, without decomposing a rotation.
  function view(m,w,h,rasterScale){
   if(lost||closed||canvas.dataset.finish==='basic')return false;
   if(canvas.dataset.finish!=='ready')return null;
   const signature=[m.a,m.b,m.c,m.d,m.e,m.f,w,h,rasterScale].join(',');
   if(!dirty&&previous===signature)return canvas;
   const density=Math.hypot(m.a,m.b),back=m.a*m.d-m.b*m.c<0,sign=back?-1:1;
   const center=m.inverse().transformPoint(new DOMPoint(w/2,h/2));
   const px=Math.min(rasterScale,2.25,3400/w,2800/h,Math.sqrt((innerWidth<=700?1450000:3300000)/(w*h)));
   const nx=Math.max(1,Math.round(w*px)),ny=Math.max(1,Math.round(h*px));
   if(canvas.width!==nx||canvas.height!==ny)renderer.setSize(nx,ny,false);
   camera.position.set(center.x,sign*dist,center.y);
   camera.up.set(-m.b/density,0,-m.d/density);
   camera.lookAt(center.x,0,center.y);
   camera.right=w/(2*density);camera.left=-camera.right;
   camera.top=h/(2*density);camera.bottom=-camera.top;
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   // Guard registration at three noncollinear locations in the current
   // viewport. Any discrepancy leaves the calibrated still in place.
   for(const [u,v]of [[0,0],[.78,.16],[.08,.84]]){
    const pt=m.inverse().transformPoint(new DOMPoint(u*w,v*h));
    const ndc=V(pt.x,0,pt.y).project(camera);
    if(Math.max(Math.abs((ndc.x+1)*.5-u)*w,Math.abs((1-ndc.y)*.5-v)*h)>1e-5)throw Error('Different image and camera coordinates');
   }
   dirty=false;
   renderer.render(scene,camera);
   if(inspect!==signature){studio.inspect(camera,root,id);inspect=signature}
   previous=signature;
   canvas.dataset.side=back?'bottom':'top';
   return canvas;
  }
  return {view,dispose};
 }catch(error){dispose();throw error}
}
