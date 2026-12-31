import * as T from 'three';
import {GLTFLoader} from '../wireless/vendor/GLTFLoader.js';
import {OrbitControls} from '../wireless/vendor/OrbitControls.js';
import {mergeGeometries} from '../wireless/vendor/BufferGeometryUtils.js';

const V=(...x)=>new T.Vector3(...x);
function board(src){
  // Keep native transforms. Batch by finish so OrbitControls remains usable on mobile.
  const batches=new Map(),root=new T.Group();
  src.updateMatrixWorld(true);
  src.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const material=mesh.material;
    if(Array.isArray(material))throw new Error('Unexpected material array');
    const key=material.color.getHexString()+':'+material.metalness+':'+material.roughness;
    if(!batches.has(key))batches.set(key,{material,geos:[]});
    const g=mesh.geometry.clone();
    g.applyMatrix4(mesh.matrixWorld);
    for(const attr in g.attributes)if(!['position','normal'].includes(attr))g.deleteAttribute(attr);
    if(!g.attributes.normal)g.computeVertexNormals();
    for(const attr of ['position','normal']){
      const src=g.getAttribute(attr);
      if(!src.isInterleavedBufferAttribute && src.array instanceof Float32Array && !src.normalized)continue;
      const dst=new T.BufferAttribute(new Float32Array(src.count*3),3);
      for(let i=0;i<src.count;i++)dst.setXYZ(i,src.getX(i),src.getY(i),src.getZ(i));
      g.setAttribute(attr,dst)
    }
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
    if(mesh.matrixWorld.determinant()<0){
      const a=g.index.array;
      for(let i=0;i<a.length;i+=3)[a[i+1],a[i+2]]=[a[i+2],a[i+1]]
    }
    batches.get(key).geos.push(g)
  });
  for(const {material,geos}of batches.values()){
    const mat=material.clone();mat.opacity=1;mat.transparent=false;mat.depthWrite=true;
    mat.roughness=Math.max(.38,mat.roughness);mat.metalness=Math.min(.36,mat.metalness);
    const geom=geos.length===1?geos[0]:mergeGeometries(geos,false);
    if(!geom)throw new Error('Geometry unavailable');
    root.add(new T.Mesh(geom,mat))
  }
  root.scale.setScalar(1000);return root
}
export async function attach(host,cfg,base){
  const $=s=>host.querySelector(s),pad=$('.orbitpad'),status=$('.model-text'),slider=$('input');
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true}),canvas=renderer.domElement;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0,0);
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,2500);
  const loader=new GLTFLoader(),store=new Map(),rows=[];
  const root=new T.Group();scene.add(root,new T.HemisphereLight(0xfffefa,0xd7e5fa,1.85));
  for(const [t,s,p]of [[0xffffff,2.1,[4,9,3]],[0xe4eaff,1.58,[-2,-4,-6]],[0xffffff,.75,[-3,5,2]]]){
    const light=new T.DirectionalLight(t,s);light.position.set(...p);scene.add(light)
  }
  const paths=Array.from(new Set(cfg.parts.map(d=>d.file)));
  let done=0;
  await Promise.all(paths.map(async path=>{
    const m=await loader.loadAsync(new URL(path,base).href);
    store.set(path,board(m.scene));status.textContent='Loading board designs · '+(++done)+' of '+paths.length
  }));
  for(const data of cfg.parts){
    const node=new T.Group();node.name=data.id;node.matrixAutoUpdate=false;
    const baseMatrix=new T.Matrix4().set(...data.matrix);
    node.matrix.copy(baseMatrix);node.add(store.get(data.file).clone());
    node.traverse(o=>{if(o.isMesh)o.userData.board=data});
    root.add(node);rows.push({node,baseMatrix,data})
  }
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Rotate with arrow keys. Zoom with plus or minus. Home resets the model. Select a PCB to inspect it.');
  pad.replaceChildren(canvas);
  const controls=new OrbitControls(cam,canvas);
  controls.minZoom=.28;controls.maxZoom=18;controls.zoomToCursor=true;
  const mobile=()=>matchMedia('(pointer:coarse)').matches;
  const hint=()=>{status.textContent=(mobile()?'Drag to rotate. Tap':'Drag to rotate. Select')+' a board to inspect it.'};
  const box=new T.Box3(),vertex=V(),mv=new T.Matrix4(),rays=new T.Raycaster();
  let suppress=false,animation=0,hasSize=false;
  const paint=()=>{if(!suppress&&!host.hidden&&pad.clientWidth&&pad.clientHeight)renderer.render(scene,cam)};
  function schedule(){if(!animation)animation=requestAnimationFrame(()=>{animation=0;paint()})}
  const defaultSpace=30;
  function resize(reset=false){
    const w=pad.clientWidth,h=pad.clientHeight;if(!w||!h)return;
    const space=slider?+slider.value/100:0;
    suppress=true;renderer.setSize(w,h,false);
    for(const {node,baseMatrix,data}of rows){
      node.matrix.copy(baseMatrix).premultiply(new T.Matrix4().makeTranslation(...data.delta.map(v=>v*space)));
      node.matrixWorldNeedsUpdate=true
    }
    root.updateMatrixWorld(true);
    if(reset||!hasSize){
      const [az,el]=({a:[-117,29],b:[63,27],direct4k:[-119,30],direct:[-29,36],wireless:[-108,28]})[cfg.key].map(v=>v*Math.PI/180);
      controls.target.copy(new T.Box3().setFromObject(root).getCenter(V()));
      cam.position.copy(V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))).multiplyScalar(540).add(controls.target);
      cam.zoom=1;controls.update();hasSize=true
    }
    cam.updateMatrixWorld(true);box.makeEmpty();
    root.traverse(o=>{
      if(!o.isMesh)return;
      const pos=o.geometry.attributes.position;mv.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
      for(let i=0;i<pos.count;i++)box.expandByPoint(vertex.fromBufferAttribute(pos,i).applyMatrix4(mv))
    });
    const d=box.getSize(V()),mid=box.getCenter(V());
    const half=.56*Math.max(d.x,d.y*w/h),v=half*h/w;
    cam.left=mid.x-half;cam.right=mid.x+half;cam.top=mid.y+v;cam.bottom=mid.y-v;
    cam.updateProjectionMatrix();suppress=false;paint()
  }
  function zoom(d){cam.zoom=T.MathUtils.clamp(cam.zoom*d,.28,18);cam.updateProjectionMatrix();paint()}
  function reset(){if(slider)slider.value=defaultSpace;hint();resize(true)}
  $('[data-zoom-in]').onclick=()=>zoom(1.25);$('[data-zoom-out]').onclick=()=>zoom(.8);$('[data-reset]').onclick=reset;
  if(slider){
    let raf=0;
    slider.oninput=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;resize()})}
  }
  const full=$('[data-expand]');
  function expand(){
    const open=host.classList.toggle('maxi');
    full.setAttribute('aria-label',open?'Close expanded view':'Expand 3D view');
    full.setAttribute('aria-pressed',String(open));full.textContent=open?'Done':'Expand';
    resize();if(open)canvas.focus({preventScroll:true});else full.focus({preventScroll:true})
  }
  full.onclick=expand;
  document.addEventListener('keydown',e=>{
    if(!host.classList.contains('maxi'))return;
    if(e.key==='Escape'){e.preventDefault();expand()}
    if(e.key==='Tab'){
      const ins=[...host.querySelectorAll('button,canvas,input,a')];
      if(e.shiftKey&&document.activeElement===ins[0]){e.preventDefault();ins.at(-1).focus()}
      else if(!e.shiftKey&&document.activeElement===ins.at(-1)){e.preventDefault();ins[0].focus()}
    }
  });
  canvas.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','=','+','-','Home'].includes(e.key))return;
    e.preventDefault();if(e.key==='Home')return reset();
    if(!e.key.startsWith('Arrow'))return zoom(e.key==='-'?.8:1.25);
    const p=new T.Spherical().setFromVector3(cam.position.clone().sub(controls.target));
    p.phi+=e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0;
    p.theta+=e.key==='ArrowLeft'?-.17:e.key==='ArrowRight'?.17:0;
    cam.position.setFromSpherical(p.makeSafe()).add(controls.target);controls.update()
  };
  let start=null;
  canvas.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]});
  canvas.addEventListener('pointerup',e=>{
    if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return;
    const rect=canvas.getBoundingClientRect();
    rays.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),cam);
    const d=rays.intersectObject(root,true)[0]?.object.userData.board;
    if(!d)return hint();
    const a=document.createElement('a');a.textContent='Inspect '+d.label+' ›';a.href=new URL(d.url,base);
    status.replaceChildren(document.createTextNode(d.role+' · '),a)
  });
  controls.addEventListener('change',schedule);
  const watcher=new ResizeObserver(()=>resize());watcher.observe(pad);
  window.addEventListener('pagehide',e=>{if(!e.persisted){watcher.disconnect();controls.dispose();renderer.dispose()}});
  hint();resize(true);host.dataset.ready='true';return {resize}
}
