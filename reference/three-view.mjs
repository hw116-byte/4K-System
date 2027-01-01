import * as T from 'three';
import catalog from './lighting/models.mjs?v=5';
import {OrbitControls} from '../wireless/vendor/OrbitControls.js';

export async function show(host,id,src){
 if(catalog[id]?.unit||catalog[id]?.shared){
  try{return await (await import('./studio/unit.mjs?v=5.5')).viewUnit(host,id)}
  catch(error){host.dataset.fallback='glb'}
 }
 const {GLTFLoader}=await import('../wireless/vendor/GLTFLoader.js');
 const root=(await new GLTFLoader().loadAsync(src)).scene;
 if(['case','case-v20','case-v19','case-v10'].includes(id)){
  // Use a separate instance for inspection so a failed light or geometry
  // initialization leaves the original nodes available to the basic viewer.
  const copy=root.clone(true);
  copy.traverse(mesh=>{if(mesh.isMesh)mesh.geometry=mesh.geometry.clone()});
  try{
   const {showShell}=await import('./studio/shell.mjs?v=5.1');
   return showShell(host,id,copy);
  }catch(error){host.dataset.fallback='glb'}
  if(id==='case-v19'){
   const branch=new URLSearchParams(location.search).get('variant')==='step'?'step':'flat';
   for(const child of [...root.children])if(child.name!==branch)root.remove(child);
   if(!root.children.length)throw Error('No matching enclosure');
   if(branch==='step')root.children[0].rotation.y=Math.PI;
   root.updateMatrixWorld(true);
  }
  const separate=host.parentElement.querySelector('[data-pose=explode]');
  if(separate&&['case-v19','case-v10'].includes(id))separate.hidden=true;
 }
 const frame=new T.Group(),scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.01,50);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
 renderer.setClearColor(0,0);const surface=renderer.domElement;
 surface.tabIndex=0;surface.setAttribute('aria-label','3D view. Use arrow keys to rotate, plus or minus to zoom and Home to reset.');
 root.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(root,true),size=box.getSize(new T.Vector3());
 root.position.sub(box.getCenter(new T.Vector3()));
 frame.add(root);frame.scale.setScalar(2/Math.max(size.x,size.y,size.z));
 if(id==='site-flex')frame.rotation.y=Math.PI/2;
 if((id==='case-v19'&&size.y>size.z)||id==='case-v10'||id==='xem8310')frame.rotation.x=-Math.PI/2;
 if(id==='case'||id==='case-v20')root.traverse(o=>{
  if(!o.isMesh||!/^(Body|Tray|Upper|Cap|Dogbone)/.test(o.name))return;
  o.material=o.material.clone();
  o.material.color.set(/^(Body|Tray)/.test(o.name)?0xd1d9e2:/^(Upper|Cap)/.test(o.name)?0x465762:0xcaa465);o.material.metalness=.18
 });
 scene.add(frame,new T.HemisphereLight(0xfffdf8,0xd9e9ed,1.96));
 for(const [color,intensity,d] of [[0xffffff,2.03,[3,8,4]],[0xe1f8ff,1.6,[-3,-2,-6]],[0xffffff,.65,[-3,3,2]]]){
  const light=new T.DirectionalLight(color,intensity);light.position.set(...d);scene.add(light)
 }
 const locations=root.children.map(o=>o.position.clone());
 const offsets=id==='case'?
  {Cap:[-72,0,0],PCB:[-57,0,0],Cable:[8,0,0],Dogbone_A:[0,-18,0],Dogbone_B:[0,-18,0]}:
  {Upper:[0,37,0],PCB:[0,16,0],Cable:[15,16,0],Dogbone_A:[0,-12,0],Dogbone_B:[0,-12,0],Dogbone_C:[0,-12,0]};
 const reversed=['frame-fe','direct-g','direct-4k','direct17','sim-carrier','pcb512','frontend','frontend27','asic-bottom','asic-bottom-ref'].includes(id);
 const orbit=new OrbitControls(camera,surface);
 orbit.minZoom=.2;orbit.maxZoom=25;orbit.zoomToCursor=true;
 let exploded=false,focus='iso',paused=false,hasSize=false;
 const tools=host.parentElement.querySelector('.modeltools');
 const draw=()=>{if(!paused&&host.clientWidth&&host.clientHeight)renderer.render(scene,camera)};
 const resize=(fit=false)=>{
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  paused=true;renderer.setSize(w,h,false);
  if(fit||!hasSize){
   frame.updateMatrixWorld(true);
   orbit.target.copy(new T.Box3().setFromObject(frame,true).getCenter(new T.Vector3()));
   const iso=id==='case'||id==='case-v20'?exploded?[-.45,.8,1.2]:[-.84,1,.87]:id==='site-flex'?[.18,1,.44]:reversed?[-.3,-1.32,-.65]:[.39,.92,.78];
   const pose={top:[0,1,.0001],bottom:[0,-1,-.0001],side:[0,0,1],iso};
   camera.position.set(...pose[focus]).normalize().multiplyScalar(10).add(orbit.target);
   camera.zoom=1;orbit.update();camera.updateMatrixWorld(true);
  }
  const bbox=new T.Box3(),point=new T.Vector3(),mat=new T.Matrix4();
  frame.traverse(o=>{
   if(!o.isMesh)return;
   mat.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
   const pos=o.geometry.attributes.position;
   for(let j=0;j<pos.count;j++)bbox.expandByPoint(point.fromBufferAttribute(pos,j).applyMatrix4(mat))
  });
  const d=bbox.getSize(new T.Vector3()),mid=bbox.getCenter(new T.Vector3());
  const pad=Math.min(h*.25,tools.offsetHeight+14||55),height=h-pad;
  const half=Math.max(.01,1.105*Math.max(d.x,d.y*w/height)/2),v=half*h/w;
  const offset=pad*half/w;
  camera.left=mid.x-half;camera.right=mid.x+half;camera.top=mid.y+v-offset;camera.bottom=mid.y-v-offset;
  camera.updateProjectionMatrix();hasSize=true;paused=false;draw();host.dataset.ready='true'
 };
 function pose(key){
  if(key==='iso'||key==='explode'){
   exploded=key==='explode'&&!exploded;
   root.children.forEach((o,i)=>{
    o.position.copy(locations[i]);
    if(exploded&&offsets[o.name])o.position.add(new T.Vector3(...offsets[o.name]).multiplyScalar(.001))
   })
  }
  focus=key==='explode'?'iso':key;resize(true)
 }
 surface.addEventListener('keydown',e=>{
  if(!['Home','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','+','=','-'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='Home'){tools.querySelector('[data-pose=iso]').click();return}
  if(e.key.startsWith('Arrow')){
   const polar=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
   polar.phi+=e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0;
   polar.theta+=e.key==='ArrowLeft'?-.18:e.key==='ArrowRight'?.18:0;
   camera.position.setFromSpherical(polar.makeSafe()).add(orbit.target)
  }else{camera.zoom=T.MathUtils.clamp(camera.zoom*(e.key==='-'?.8:1.25),.2,25);camera.updateProjectionMatrix()}
  orbit.update();draw()
 });
 host.replaceChildren(surface);orbit.addEventListener('change',draw);
 const observer=new ResizeObserver(()=>resize());observer.observe(host);observer.observe(tools);
 window.addEventListener('pagehide',e=>{
  if(e.persisted)return;
  observer.disconnect();orbit.dispose();renderer.dispose()
 },{once:false});
 resize(true);return {resize,pose,get exploded(){return exploded}}
}
