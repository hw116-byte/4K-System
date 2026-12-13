import * as THREE from 'three';
import {addMcnBodies} from './probe-mcn512.js?v=2';
// MCN512 in the current scene. The SC512 drawings remain available in the reference library.
function addProbes(t){const b=new THREE.Group();b.name='probeMCN';addMcnBodies(b);t.add(b);return t}
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

const $=id=>document.getElementById(id),stage=$('stage'),canvas=$('canvas');
function notifyParent(message){
 if(window!==parent && !['b','carrier'].includes(startApproach))parent.postMessage(message,location.origin);
}
function fabLink(slug){return '../../../../../fab-review/'+slug+'/'}
const INFO={
 hdmi:{name:'HDMI Extension Board',kicker:'V48 · 6 layers',role:'Hosts the XEM8310 and connects eight Frontend boards to the PC through PCIe x4. R703 now takes PORT_ENABLE from protected FE_5V. Confirm cutoff under load.',was:''},
 xem8310:{name:'XEM8310',kicker:'Opal Kelly module',role:'FPGA module that mounts on the HDMI Extension Board (MC1–MC3).',was:''},
 frontend:{name:'Frontend FPGA Board',kicker:'V27 · schematic V68 · 14 layers',role:'Reads the ASIC boards and sends data over one Micro-HDMI cable. The model shows the board after removal of frame V16.',dl:[['Frontend V27',fabLink('frontend-v27')]]},
 fpgaldo:{name:'FPGA-LDO PCB · Option A',kicker:'Layout V50 · schematic V52 · 10 layers',role:'Powers four ASIC boards from under the Frontend board. The model shows the board after removal of frame V19. The nominal connector gap is 1.50 mm.',dl:[['Option A V50',fabLink('fpga-ldo-a-v50')]]},
 fpgaldob:{name:'FPGA-LDO PCB · Option B',kicker:'Router V6 · LDO V22',role:'The router carries four ASIC boards. J5 and J6 mate with either the LDO V22 and Frontend V27 pair or the 4K Direct LDO Carrier V17. These are alternatives. The drawing shows nominal mating geometry only.',dl:[['Router V6',fabLink('option-b-router-v6')],['LDO V22',fabLink('option-b-ldo-v22')]]},
 carrier:{name:'4K Direct LDO Carrier',kicker:'Layout V17 · schematic V11 · 8 layers',role:'The carrier faces the router across their bottom connectors J5 and J6. This view omits the XEM8305 module. Electrical compatibility and clearances still need verification.',dl:[['Carrier V17',fabLink('4k-direct-ldo-v17')]]},
 asic:{name:'ASIC boards · top and bottom',kicker:'V17 · 10 layers · 0.8 mm',role:'Each stack carries two bottom boards and two top boards. Each board carries two ASICs. The die and probe outlines are illustrative. Bonding and assembly remain on hold.',was:''},
 cable:{name:'Micro-HDMI cable',kicker:'One per stack · Type D plug at both ends',role:'Connects a Frontend FPGA Board (J3) to one HDMI Extension Board port (J610–J617). Both sockets are Molex 46765-1001 Micro-HDMI receptacles. The plug has a 6 mm metal shell with 4.05 mm shown inside the socket. Cable and moulding dimensions are illustrative. Press “Unplug Micro-HDMI” to pull both plugs out.',was:''},
 directldo:{name:'G-chip Direct LDO Carrier',kicker:'V6 · 4 layers',role:'Carries the XEM8305 and connects the existing LDO board for one G-chip. The separate 4K Direct LDO Carrier V17 plugs into the Option B router.',was:''},
 xem8305:{name:'XEM8305',kicker:'Opal Kelly module',role:'FPGA module that mounts on the Direct LDO Carrier (MC1–MC3).',was:''},
 ldoexisting:{name:'Existing LDO board',kicker:'Plugs into carrier J1/J2',role:'The existing LDO board that the ASIC boards connect to.',was:''},
 sheep:{name:'Sheep (illustration)',kicker:'Low-poly model, approximate size',role:'Shows one illustrative Option A stack with the historical V19 shell. "Sheep" by Poly by Google, CC BY 3.0, via Poly Pizza. Not a surgical plan.',was:''},
 brain:{name:'Brain (nominal shape)',kicker:'Illustration only',role:'About 80 × 60 × 45 mm, drawn just under the scalp so the probe shanks reach it. Skull, scalp thickness and implant sites are not modelled.',was:''},
 box:{name:'Backend Box V19',kicker:'Historical enclosure · Option A overlay',role:'Check J7 at the lid and the lowest ASIC J3 at the floor. Option B is 6.89 mm longer than the V19 housing.',was:'',dl:[['Models and drawings','../../../../../backend-box/']]},
 lead:{name:'Probe lead and tip',kicker:'MCN512 · drawing shared 9 Dec 2026 · bundle and tip are assumed',role:'Each MCN512 has a 3.73 × 7.4 mm pad bonded to its ASIC, a 1.39 mm ribbon about 57 mm long, and four shanks of about 13.6 mm at the end. The eight ribbons are stacked into one lead. The square tip holds the 32 flexible shanks; its size and the shank grid are placeholders.',facts:[['Per probe','Pad 3.73 × 7.4 mm · ribbon 1.39 × 57 mm · 4 shanks'],['Lead','8 ribbons, 32 shanks'],['Tip','Drawn 4.4 mm square, 4 × 8 grid: not designed yet']]},
};
const SCOPE={
 custom:'HDMI V48 · 8 Frontend V27 · 4 A V50 · 4 B (Router V6 + LDO V22) · ASIC V17',
 b:'Option B · Frontend V27 + LDO V22 · Router V6 · 4 ASIC V17 · Nominal 1.50 mm gaps. The stack exceeds the historical V19 housing length by 6.89 mm.',
 carrier:'4K Direct LDO Carrier V17 + Router V6 · 4 ASIC V17 · Nominal connector seating. XEM8305 omitted.',
 direct:'G-chip Direct LDO Carrier V6 · XEM8305 · existing LDO board · Boards shown separated.',
 head:'Option A V50 · Frontend V27 · ASIC V17 · Illustrative placement only. Sheep by Poly by Google, CC BY 3.0.'
};

const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,4000);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
scene.add(new THREE.HemisphereLight(0xffffff,0x8c9b97,1.6));const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(80,180,100);scene.add(sun);const fill=new THREE.DirectionalLight(0xffffff,.6);fill.position.set(-120,60,-80);scene.add(fill);
const controls=new OrbitControls(camera,canvas);let updatingCamera=false;
function syncControls(){updatingCamera=true;controls.update();updatingCamera=false;render()}
controls.addEventListener('change',()=>{if(!updatingCamera)render()});controls.minDistance=.8;controls.maxDistance=2500;controls.zoomToCursor=true;controls.zoomSpeed=2.2;
const loader=new GLTFLoader();
// Separate boards: the Frontend stays on its cable; the FPGA-LDO and the ASIC boards move apart vertically.
const stacks=[];let exploded=false,explodeK=0;
function applyExplode(k){explodeK=k;applyBoxVis();for(const parts of stacks)for(const [o,y,d] of parts)o.position.y=y+d*k;boxCache=null;if(selected)highlight.box.setFromObject(selected).expandByScalar(.4);render()}
function setExploded(on){leaveInspection(true);exploded=on;applyBoxVis();describeBox();const from=explodeK,to=on?1:0,t0=performance.now();const step=now=>{if(on!==exploded||(!on&&explodeK===0))return;const u=Math.max(0,Math.min(1,(now-t0)/450)),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;applyExplode(from+(to-from)*e);if(autoFit&&!selected&&['b','carrier'].includes(approach))fitAll(false);if(u<1)requestAnimationFrame(step)};requestAnimationFrame(step);const b=$('explode');b.setAttribute('aria-pressed',String(on));b.textContent=on?'Put boards together':'Separate boards'}
function zoomBy(f){autoFit=false;flight=null;const v=camera.position.clone().sub(controls.target);const d=Math.max(controls.minDistance,Math.min(controls.maxDistance,v.length()*f));camera.position.copy(controls.target).add(v.setLength(d));syncControls()}
function zoomToPoint(x,y){autoFit=false;const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);const hit=ray.intersectObjects(pickables[approach].filter(isShown),true)[0];if(!hit)return;const dir=camera.position.clone().sub(hit.point),d=Math.max(6,dir.length()*.35);const toPos=hit.point.clone().add(dir.setLength(d));flight={t0:performance.now(),fromPos:camera.position.clone(),fromT:controls.target.clone(),toPos,toT:hit.point.clone()};requestAnimationFrame(fly)}
const roots=Object.fromEntries(Object.keys(SCOPE).map(key=>[key,new THREE.Group()]));
for(const [key,root] of Object.entries(roots)){scene.add(root);root.visible=key==='custom'}
const pickables=Object.fromEntries(Object.keys(SCOPE).map(key=>[key,[]]));let approach='custom',ready=Object.fromEntries(Object.keys(SCOPE).map(key=>[key,false])),loading={},selected=null,showAll=false,flight=null;
const kit={};// prepared board models from buildCustom, reused by the head view
const highlight=new THREE.Box3Helper(new THREE.Box3(),0xe9a72e);highlight.visible=false;scene.add(highlight);
const pcbMat=new THREE.MeshStandardMaterial({color:0x176849,roughness:.65}),edgeMat=new THREE.MeshStandardMaterial({color:0xb9ad80,roughness:.8}),dieMat=new THREE.MeshStandardMaterial({color:0x252a2c,roughness:.45}),connMat=new THREE.MeshStandardMaterial({color:0x24292b,roughness:.8}),goldMat=new THREE.MeshStandardMaterial({color:0xc4a35d,metalness:.65,roughness:.4}),cableMat=new THREE.MeshStandardMaterial({color:0x1f2426,roughness:.62}),shellMat=new THREE.MeshStandardMaterial({color:0xc3c8cb,metalness:.85,roughness:.32}),moldMat=new THREE.MeshStandardMaterial({color:0x1b1e20,roughness:.55}),gripMat=new THREE.MeshStandardMaterial({color:0x2b3032,roughness:.8}),holeMat=new THREE.MeshStandardMaterial({color:0x0b0c0d,roughness:.9}),tealMat=new THREE.MeshStandardMaterial({color:0x126a71,roughness:.55});

function render(){renderer.render(scene,camera);drawLabels();drawConflict()}
// Reframe the default camera on rotation while preserving manual zoom and orbit.
let autoFit=true;
controls.addEventListener('start',()=>{autoFit=false});
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 if(autoFit&&!selected&&ready[approach]&&document.body.dataset.ready===approach){flight=null;if(inspection)frameBox(false);else fitAll(false)}
 else render()
}
new ResizeObserver(resize).observe(stage);
// Merge native CAD faces per material so repeated stacks share buffers.
function compact(src){src.updateMatrixWorld(true);const out=new THREE.Group(),batches=new Map();src.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.length!==1)return;let m=mats[0].clone();if(m.opacity>=.97){m.transparent=false;m.opacity=1;m.depthWrite=true}if(m.color&&Math.abs(m.color.r-.42)<.04&&Math.abs(m.color.g-.45)<.04&&Math.abs(m.color.b-.29)<.04){m.color.setHex(0x176849);m.roughness=.65}if(m.transparent&&m.color){if(m.color.g>m.color.r*1.5&&m.opacity<.9){m.depthWrite=false;m.userData.ro=1}else if(m.color.r>.95&&m.color.g>.95&&m.color.b>.95)m.userData.ro=2}const g=o.geometry.clone();for(const k in g.attributes){const a=g.attributes[k];if(a.isInterleavedBufferAttribute)g.setAttribute(k,new THREE.BufferAttribute(Float32Array.from({length:a.count*a.itemSize},(_,i)=>a.getComponent?a.getComponent(Math.floor(i/a.itemSize),i%a.itemSize):[a.getX,a.getY,a.getZ,a.getW][i%a.itemSize].call(a,Math.floor(i/a.itemSize))),a.itemSize))}g.applyMatrix4(o.matrixWorld);const key=[m.type,m.color?.getHex(),m.metalness,m.roughness,m.opacity,m.transparent,m.side,Object.keys(g.attributes).sort().join(','),!!g.index].join('|');if(!batches.has(key))batches.set(key,{m,geoms:[]});batches.get(key).geoms.push(g)});for(const {m,geoms} of batches.values()){const g=geoms.length===1?geoms[0]:mergeGeometries(geoms,false);const put=x=>{const me=new THREE.Mesh(x,m);me.renderOrder=m.userData.ro||0;out.add(me)};if(g)put(g);else geoms.forEach(put)}return out}
function box(parent,size,pos,material){const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material);mesh.position.set(...pos);parent.add(mesh);return mesh}
function tag(obj,key,label,list,primary=false){obj.userData.key=key;obj.userData.label=label;obj.userData.primary=primary;list.push(obj);return obj}
// Micro-HDMI (Type D) plug, used at both cable ends. Local frame: +Z points away from the socket (toward the cable),
// X runs across the 5.83 mm width, Y is up, and the chamfered side faces the board.
// Shell 5.83 × 2.20 mm, 6.0 mm out of the moulding: Infinite Electronics drawing HDFCMDM rev A (29 Aug 2024), "HDMI TYPE D MALE".
// Socket: Molex 46765-1001 (KiCad library STEP HDMI_Micro-D_Molex_46765-1xxx): mouth 2.40 mm in front of the footprint origin,
// opening ±2.95 mm wide and 0.30–2.60 mm above the board with 45° lower corners, so the plug axis is 1.45 mm above the board.
// The plug goes in 4.05 mm, stopping 0.1 mm short of the model's back wall (4.15 mm inside the mouth), so 1.95 mm of shell shows.
// Moulding 10.5 × 5.5 × 15 mm, 8 mm strain relief and a 4.2 mm cable: typical values, no cable part chosen yet.
const MH={W:5.83,T:2.2,L:6,gap:6-4.05,ow:10.5,ot:5.5,ol:15,rl:8,cr:2.1,pull:22,h:1.45};MH.out=MH.gap+MH.ol+MH.rl;// mouth → cable exit
function rrect(w,h,r){const s=new THREE.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s}
function plugShape(inset=0){const x=MH.W/2-inset,y=MH.T/2-inset,c=.85-inset*.4,r=.25,s=new THREE.Shape();s.moveTo(-x+c,-y);s.lineTo(x-c,-y);s.lineTo(x,-y+c);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+c);s.closePath();return s}
// Lead routing beyond the board is illustrative.
const leadMat=new THREE.MeshStandardMaterial({color:0xc98a2b,roughness:.45,metalness:.25}),tipMat=new THREE.MeshStandardMaterial({color:0xe9e4d8,roughness:.7,metalness:0,transparent:true,opacity:.85});
function makeLead(inner){const g=new THREE.Group();g.rotation.x=-Math.PI/2;g.position.set(0,-6.135,-5.145);const V=(x,y,z)=>new THREE.Vector3(x,y,z),tube=(pts,r)=>g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'centripetal'),40,r,8,false),leadMat));
 [2.885,5.185,10.585,12.885].forEach((z,k)=>[4.49,-5.9].forEach((x,j)=>{const ze=2+(k*2+j-3.5)*.07;tube([V(x,23.9,z),V(x,25.4,z),V(1+(x-1)*.25,29.2,ze+(z-ze)*.2),V(1,31,ze),V(1,33,ze)],.22)}));
 if(inner)return g;
 tube([V(1,32.5,2),V(1,45,2.3),V(1,63,1.6),V(1,80.6,2)],.75);
 const tip=new THREE.Mesh(new THREE.BoxGeometry(4.4,1,4.4),tipMat);tip.position.set(1,81,2);g.add(tip);
 const sh=new THREE.CylinderGeometry(.045,.02,13.6,6);for(let a=0;a<8;a++)for(let b=0;b<4;b++){const n=new THREE.Mesh(sh,leadMat);n.position.set(1+(a-3.5)*.5,81.5+6.8,2+(b-1.5)*1);g.add(n)}
 return g}
function makeLeadOuter(pts,tip){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'centripetal'),64,.75,8,false),leadMat));
 const t=new THREE.Mesh(new THREE.BoxGeometry(4.4,1,4.4),tipMat);t.position.copy(tip);g.add(t);
 const sh=new THREE.CylinderGeometry(.045,.02,13.6,6);for(let a=0;a<8;a++)for(let b=0;b<4;b++){const n=new THREE.Mesh(sh,leadMat);n.rotation.x=Math.PI;n.position.set(tip.x+(a-3.5)*.5,tip.y-.5-6.8,tip.z+(b-1.5)*1);g.add(n)}
 return g}
let plugProto=null;
function makePlug(){
 if(!plugProto){const g=new THREE.Group();
  const shell=new THREE.ExtrudeGeometry(plugShape(),{depth:MH.L,bevelEnabled:false});shell.translate(0,0,-MH.L);g.add(new THREE.Mesh(shell,shellMat));
  const face=new THREE.ShapeGeometry(plugShape(.18));face.rotateY(Math.PI);face.translate(0,0,-MH.L-.01);g.add(new THREE.Mesh(face,holeMat));
  for(const x of [-1.45,1.45]){const d=new THREE.Mesh(new THREE.BoxGeometry(.75,.04,.75),holeMat);d.position.set(x,MH.T/2+.01,-MH.L+1.9);g.add(d)}
  const b=.55,mold=new THREE.ExtrudeGeometry(rrect(MH.ow-2*b,MH.ot-2*b,1.1),{depth:MH.ol-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:6});mold.translate(0,0,b);g.add(new THREE.Mesh(mold,moldMat));
  for(const z of [4.2,6.7,9.2])for(const y of [1,-1]){const o=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.06,20),gripMat);o.scale.set(2.6,1,.6);o.position.set(0,y*(MH.ot/2+.02),z);g.add(o)}
  const relief=new THREE.CylinderGeometry(MH.cr*1.18,MH.cr*1.5,MH.rl,24,1,false);relief.rotateX(Math.PI/2);relief.translate(0,0,MH.ol+MH.rl/2);g.add(new THREE.Mesh(relief,moldMat));
  for(const k of [1,2,3]){const t=new THREE.Mesh(new THREE.TorusGeometry(MH.cr*(1.5-.32*k/4)+.02,.22,8,24),moldMat);t.position.z=MH.ol+k*MH.rl/4;g.add(t)}
  plugProto=g}
 return plugProto.clone()}
// One cable: plug a sits in socket mouth ma (axis da, pointing out of the socket), plug b in mb (axis db).
// k = 0 plugged in, 1 pulled out by MH.pull along each socket axis.
const hdmiCables=[];let hdmiOut=false,hdmiK=0;
function cablePath(c,k){
 // Follow each Type D plug axis into a rounded bend, then run parallel in port
 // order. This is a cable illustration, not a bend-radius specification.
 const a=c.ma.clone().addScaledVector(c.da,MH.out+MH.pull*k);
 const b=c.mb.clone().addScaledVector(c.db,MH.out+MH.pull*k);
 const dx=a.x-b.x,dz=Math.abs(a.z-b.z);
 const radius=Math.min(dx*.6,Math.max(12,dz));
 const elbow=new THREE.Vector3(b.x+radius,b.y+2+10*k,a.z);
 const path=new THREE.CurvePath();
 path.add(new THREE.CubicBezierCurve3(b,
   b.clone().addScaledVector(c.db,Math.max(10,dz*.552)),
   elbow.clone().addScaledVector(c.da,radius*.552),elbow));
 const run=a.x-elbow.x;
 path.add(new THREE.CubicBezierCurve3(elbow,
   elbow.clone().addScaledVector(c.da,-run*.32),
   a.clone().addScaledVector(c.da,run*.32),a));
 return path;
}
function placeCable(c,k){c.pa.position.copy(c.ma).addScaledVector(c.da,MH.gap+MH.pull*k);c.pb.position.copy(c.mb).addScaledVector(c.db,MH.gap+MH.pull*k);const old=c.tube.geometry;c.tube.geometry=new THREE.TubeGeometry(cablePath(c,k),64,MH.cr,12,false);old.dispose()}
function makeCable(ma,da,mb,db){const g=new THREE.Group(),aim=(p,d)=>{p.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d);return p};
 const c={g,ma,da,mb,db,pa:aim(makePlug(),da),pb:aim(makePlug(),db),tube:new THREE.Mesh(new THREE.BufferGeometry(),cableMat)};if(db.z<0)c.pb.rotation.set(0,Math.PI,0);g.add(c.pa,c.pb,c.tube);placeCable(c,0);hdmiCables.push(c);return g}
function applyHdmiPull(k){hdmiK=k;for(const c of hdmiCables)placeCable(c,k);boxCache=null;if(selected)highlight.box.setFromObject(selected).expandByScalar(.4);render()}
function setHdmiOut(on){hdmiOut=on;const from=hdmiK,to=on?1:0,t0=performance.now();const step=now=>{if(on!==hdmiOut)return;const u=Math.max(0,Math.min(1,(now-t0)/600)),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;applyHdmiPull(from+(to-from)*e);if(u<1)requestAnimationFrame(step)};requestAnimationFrame(step);const b=$('hdmi-unplug');b.setAttribute('aria-pressed',String(on));b.textContent=on?'Plug Micro-HDMI in':'Unplug Micro-HDMI'}
// Historical V19 enclosure geometry, with the original dummy removed.
// Both models use the same mechanical datum. X = x, Y = z − 6.135, Z = −y − 5.145 mm.
const shells={},boxParts=[],shellMaterials=new Map();
const outline=new THREE.LineBasicMaterial({color:0x064662,transparent:true,opacity:.42});
let boxMode='flat',boxSolid=false,inspection=null;
function loadBoxes(scene){
 for(const mode of ['flat','step']){
  const source=scene.getObjectByName(mode);
  if(!source||source.children.length!==5)throw new Error('Incomplete V19 enclosure '+mode);
  const model=new THREE.Group();
  model.rotation.x=-Math.PI/2;
  model.position.set(0,-6.135,-5.145);
  for(const part of source.children){
   const mesh=part.clone(),isStrip=part.name.includes('strip');
   const opacity=isStrip ? .87 : part.name.endsWith('lid') ? .32 : .41;
   const material=mesh.material.clone();
   material.transparent=!boxSolid;
   material.opacity=boxSolid?1:opacity;
   material.depthWrite=boxSolid;
   material.flatShading=true;
   material.side=THREE.FrontSide;
   mesh.material=material;
   shellMaterials.set(material,opacity);
   mesh.renderOrder=isStrip?4:3;
   const edges=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,32),outline);
   edges.renderOrder=5;
   mesh.add(edges);
   model.add(mesh);
  }
  shells[mode]=model;
 }
}
function addBoxes(parent,list,primary,head){
 const group=new THREE.Group();
 const variants={flat:shells.flat.clone(),step:shells.step.clone()};
 group.add(variants[boxMode==='off'?'flat':boxMode]);
 parent.add(tag(group,'box','Backend Box V19',list,primary));
 boxParts.push({group,variants,head});
 applyBoxVis();
}
function applyBoxVis(){
 for(const {group,variants,head} of boxParts){
  group.visible=boxMode!=='off'&&(head||(!exploded&&explodeK<.01));
  if(group.visible&&group.children[0]!==variants[boxMode]){
   group.clear();
   group.add(variants[boxMode]);
  }
 }
}
function describeBox(){
 const mode=boxMode==='step'?'Stepped':'Flat';
 const hidden=boxMode==='off'||(exploded&&approach==='custom');
 $('boxbtn').value=boxMode;
 $('boxsolid').disabled=hidden;
 $('boxinspect').disabled=approach==='custom'&&exploded;
 $('boxinspect').textContent=inspection?'Back to overview':'Inspect V19';
 $('boxinspect').setAttribute('aria-pressed',String(!!inspection));
 $('scope').textContent=inspection
  ?'Historical V19 · '+mode+' · Option A V50 · Check J7 at the lid post and ASIC J3 at the floor. Fit remains unverified.'
  :SCOPE[approach]+(approach==='custom'?(hidden?' · Enclosures hidden':' · Historical V19 '+mode.toLowerCase()+' on A · Check lid and floor.'):'');
 if(approach==='head')updateLegend();
}
function setBoxMode(mode){
 if(!['flat','step','off'].includes(mode))return;
 boxMode=mode;
 applyBoxVis();
 boxCache=null;
 if(mode==='off'&&inspection)leaveInspection(true);
 if(selected?.userData.key==='box')select(null);
 describeBox();
 render();
}
function setBoxSolid(on){
 boxSolid=on;
 for(const [m,op] of shellMaterials){
  m.transparent=!on;m.opacity=on?1:op;m.depthWrite=on;m.needsUpdate=true;
 }
 outline.opacity=on ? .2 : .42;
 const bt=$('boxsolid');
 bt.setAttribute('aria-pressed',String(on));
 bt.textContent=on?'See through':'Solid box';
 render();
}
// Project the J7 pin and the lowest V17 ASIC socket in the shared Option A frame.
// The inspection points are visual annotations. Neither one adds solid geometry.
function drawConflict(){
 const marks=[[$('j7'),9.2,4.615,17.18],[$('j3'),8.6,-5.885,-13.895]];
 for(const [marker,x,y,z] of marks){
  marker.hidden=true;
  if(!inspection)continue;
  const p=inspection.localToWorld(new THREE.Vector3(x,y,z)).project(camera);
  if(Math.abs(p.x)>.98||Math.abs(p.y)>.96||Math.abs(p.z)>1)continue;
  marker.style.left=((p.x+1)*50)+'%';
  marker.style.top=((1-p.y)*50)+'%';
  const edge=(p.x+1)*stage.clientWidth/2;
  marker.classList.toggle('left',edge>stage.clientWidth-110||(edge>110&&marker.id==='j7'));
  marker.hidden=false;
 }
}
function frameBox(animate){
 const b=new THREE.Box3().setFromObject(inspection);
 frame([b.expandByScalar(4)],new THREE.Vector3(.94,.87,.76),animate);
}
function inspectBox(part){
 if(!ready[approach]||!['custom','head'].includes(approach)||(approach==='custom'&&exploded))return;
 if(inspection){frameBox(true);return}
 if(explodeK&&approach==='custom')applyExplode(0);
 if(boxMode==='off')setBoxMode('flat');
 const target=part||pickables[approach].find(o=>o.userData.key==='box'&&o.userData.primary);
 if(!target)return;
 select(null,{notify:false});
 flight=null;inspection=target;
 if(approach==='head')kit.headCable.visible=false;
 if(approach==='custom'){
  const owner=target.parent;
  for(const child of roots.custom.children)child.visible=child===owner;
  const cable=hdmiCables[owner.userData.link-1];
  cable.g.visible=true;
  cable.tube.visible=false;
  cable.pa.visible=false;
 }
 document.body.classList.add('inspecting');
 $('tip').hidden=true;
 boxCache=null;
 describeBox();
 autoFit=true;
 frameBox(!matchMedia('(prefers-reduced-motion: reduce)').matches);
 notifyParent({type:'overview-select',key:'box'});
}
function leaveInspection(refit){
 if(!inspection)return;
 inspection=null;
 if(approach==='head')kit.headCable.visible=true;
 if(approach==='custom'){
  for(const child of roots.custom.children)child.visible=true;
  for(const c of hdmiCables){c.tube.visible=true;c.pa.visible=true}
 }
 document.body.classList.remove('inspecting');
 flight=null;
 boxCache=null;
 describeBox();
 notifyParent({type:'overview-select',key:null});
 if(refit)fitAll(false);
}

// Native board geometry is shared by the full scene, the close-up and the head view.
// GLB vertices are in metres, Y up. In the scene 1 unit = 1 mm and +Z is KiCad +Y.
const fab='../../../../../fab-review/';
const boardCache=new Map();
function boardModel(slug,file=slug){
 if(!boardCache.has(slug)){
  const url=fab+slug+'/3d/models/'+file+'.glb?v=20261213r1';
  boardCache.set(slug,loader.loadAsync(url).then(({scene})=>{
   const model=compact(scene);
   model.scale.setScalar(1000);
   if(!model.children.length)throw new Error('Empty board model '+slug);
   return model;
  }));
 }
 return boardCache.get(slug);
}
function placed(model,x,y,z,angle=0){
 const board=model.clone();
 board.rotation.y=angle;
 board.position.set(x,y,z);
 return board;
}

// XY datums follow the J1/J2 and J3/J4 footprint centres. All DF40 gaps are nominal.
// A uses (100,128.72) and B uses (100,130). B router and LDO are exported at that
// origin. The other boards are in native KiCad coordinates, including the Frontend.
const GAP=1.50, FE_THICK=1.574, LDO_THICK=1.6, ROUTER_THICK=1.584, ASIC_THICK=.8;
async function stackLayout(option){
 const isA=option==='a',isCarrier=option==='carrier';
 const [front,base,router,bottom,top,carrier]=await Promise.all([
  isCarrier?null:boardModel('frontend-v27'),
  isCarrier?null:boardModel(isA?'fpga-ldo-a-v50':'option-b-ldo-v22'),
  isA?null:boardModel('option-b-router-v6'),
  boardModel('asic-bottom-v17'),boardModel('asic-top-v17'),
  isCarrier?boardModel('4k-direct-ldo-v17'):null
 ]);
 const originZ=isA?128.72:130,frontZ=(isA?239.57:250.38)-originZ,frontBottom=isA?LDO_THICK+GAP:GAP;
 const fe=front&&placed(front,113.5,frontBottom,frontZ,Math.PI);
 // J3 footprint (112.50, 98.28) rotated 180°, mouth 2.4 mm beyond the origin.
 const j3=front&&new THREE.Vector3(113.5-112.5,frontBottom+FE_THICK+MH.h,frontZ-95.88);
 const ldo=base&&(isA?placed(base,-100,0,-originZ):placed(base,0,-LDO_THICK,0));
 const route=router&&placed(router,0,GAP,0);
 let c4=null;
 if(carrier){
  // J5/J6 on both bottom faces. X' = Y + 43.783, Y' = X + 37.46 in KiCad.
  c4=placed(carrier,43.783-100,0,37.46-originZ);
  c4.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(
    0,0,1,0, 0,-1,0,0, 1,0,0,0, 0,0,0,1));
 }
 const under=isA?0:GAP,over=isA?LDO_THICK:GAP+ROUTER_THICK,step=GAP+ASIC_THICK;
 const asicHeights=[under-2*step,under-step,over+GAP,over+GAP+step];
 const asic=addProbes(placed(bottom,135.323,0,184.523-originZ,Math.PI));
 const asicT=addProbes(placed(top,135.323,0,184.523-originZ,Math.PI));
 return {fe,ldo,route,c4,j3,asic,asicT,asicHeights};
}
function asicStack(layout,parts,deltas){
 const group=new THREE.Group();
 layout.asicHeights.forEach((y,k)=>{
  const board=(k===1||k===2?layout.asic:layout.asicT).clone();
  board.position.y=y;
  // J3 and J4 are 0.005 mm apart along the board Y axis. Align the outer pairs.
  board.position.z+=[-.005,0,0,.005][k];
  group.add(board);
  if(parts)parts.push([board,y,deltas[k]]);
 });
 return group;
}
function placeB(layout,parent,list,index=-1){
 const single=index===-1,parts=[];
 const put=(model,key,label,primary,delta=0)=>{
  const part=new THREE.Group();
  part.add(model.clone());
  parent.add(tag(part,key,label,list,primary||single));
  if(delta)parts.push([part,0,delta]);
  return part;
 };
 if(layout.ldo)put(layout.ldo,'fpgaldob','Option B LDO V22',index===5,-8).userData.anchor=[.3,.91];
 put(layout.route,'fpgaldob','Router V6',index===6).userData.anchor=[.88,.7];
 if(layout.fe)put(layout.fe,'frontend','Frontend V27',false).userData.anchor=[.6,.44];
 if(layout.c4)put(layout.c4,'carrier','4K Direct LDO Carrier V17',false,-9).userData.anchor=[.68,.75];
 const asics=asicStack(layout,parts,[-11,-5,6,12]);
 parent.add(tag(asics,'asic','ASIC V17 ×4',list,single));
 asics.userData.anchor=[.36,.12];
 stacks.push(parts);
}
async function buildB(mode){
 const layout=await stackLayout(mode);
 placeB(layout,roots[mode],pickables[mode]);
 if(explodeK)applyExplode(explodeK);
 ready[mode]=true;
}
async function buildCustom(){
 const list=pickables.custom,root=roots.custom;
 const [hdmiG,xemG,a,b,boxG]=await Promise.all([
  boardModel('hdmi-v48'),loader.loadAsync('assets/xem8310.glb'),
  stackLayout('a'),stackLayout('b'),loader.loadAsync('assets/backend-box-v19.glb?v=1e0fe9b')
 ]);
 Object.assign(kit,a);
 loadBoxes(boxG.scene);
 // HDMI Extension Board and XEM8310. The MC1–MC3 datum is unchanged.
 const host=new THREE.Group();host.position.set(160,0,0);root.add(host);
 const hdmi=hdmiG.clone();const hb=new THREE.Box3().setFromObject(hdmi),hc=hb.getCenter(new THREE.Vector3());hdmi.position.set(-hc.x,0,-hc.z);const hdmiPart=new THREE.Group();hdmiPart.add(hdmi);host.add(tag(hdmiPart,'hdmi','HDMI Extension Board',list,true));hdmiPart.userData.anchor=[.82,.15];
 const xem=xemG.scene;xem.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];o.material=ms.map(m=>{if(m.opacity>=1&&!m.transparent)return m;const c=m.clone();c.opacity=1;c.transparent=false;c.depthWrite=true;return c});if(o.material.length===1)o.material=o.material[0]});xem.matrixAutoUpdate=false;xem.matrix.set(-1,0,0,232.326,0,0,1,7.905,0,-1,0,135.154,0,0,0,1);xem.matrix.premultiply(new THREE.Matrix4().makeTranslation(-hc.x,0,-hc.z));const xemPart=new THREE.Group();xemPart.add(xem);host.add(tag(xemPart,'xem8310','XEM8310',list,true));
 const ports=[53.6,66.7,79.8,92.9,106,119.1,132.2,145.3];// J617…J610 centres (13.1 mm pitch), x = 67.08
 for(let i=0;i<8;i++){
  const m=new THREE.Group();m.position.set(-190+(i%4)*55,0,i<4?-113:112.53);root.add(m);
  const optB=i>=4,parts=[];
  // Face both rows into the cable channel. Rotate all of B about its stack datum.
  if(optB)m.rotation.y=Math.PI;
  if(!optB){
   const l=new THREE.Group();l.add(a.ldo.clone());m.add(tag(l,'fpgaldo','Option A V50',list,i===2));parts.push([l,0,-8]);
   const f=new THREE.Group();f.add(a.fe.clone());m.add(tag(f,'frontend','Frontend V27',list,i===1));
   m.add(tag(asicStack(a,parts,[-20,-14,-3,4]),'asic','ASIC V17 ×4',list,i===0));
   stacks.push(parts);
   addBoxes(m,list,i===3,false);{const ld=new THREE.Group();ld.add(makeLead());m.add(tag(ld,'lead','Probe lead and tip',list,i===3))};
  }else{
   placeB(b,m,list,i);
  }
  const start=new THREE.Vector3(160+64.68-hc.x,1.5944+MH.h,ports[i<4?3-i:i]-hc.z),end=(optB?b.j3:a.j3).clone().applyQuaternion(m.quaternion).add(m.position);// port mouth: x 67.08 − 2.40
  const cable=makeCable(start,new THREE.Vector3(-1,0,0),end,new THREE.Vector3(0,0,1).applyQuaternion(m.quaternion));m.userData.link=i+1;root.add(tag(cable,'cable','HDMI cable '+(i+1),list,i===3));
 }
 if(explodeK)applyExplode(explodeK);
 ready.custom=true;
}

const SHEEP_MM=200,headOpt='A',headSets={};
// One Option A stack for the illustrative head view. The shell keeps its bench datum.
function headStack(list){
 const g=new THREE.Group(),holder=new THREE.Group();
 const add=(objects,key,label)=>{
  const part=new THREE.Group();
  part.add(...objects);
  g.add(tag(part,key,label,list,true));
 };
 const j3=kit.j3.clone(),plug=makePlug();
 plug.position.copy(j3);plug.position.z+=MH.gap;
 add([kit.ldo.clone()],'fpgaldo','FPGA-LDO A V50');
 add([kit.fe.clone(),plug],'frontend','Frontend V27');
 add([asicStack(kit)],'asic','ASIC boards V17 ×4');
 addBoxes(g,list,true,true);
 g.position.y=6.135+.5;
 g.add(tag(makeLead(true),'lead','Probe lead and tip',list,false));
 holder.add(g);
 return {holder,g,exit:new THREE.Vector3(1,2-6.135,-33-5.145),
  cableExit:new THREE.Vector3(j3.x,j3.y,j3.z+MH.out),H:15.87};
}
async function buildHead(){
 if(!ready.custom){loading.custom=loading.custom||buildCustom();await loading.custom}
 const list=pickables.head,root=roots.head;
 const sg=await loader.loadAsync('assets/sheep-poly-by-google-cc-by-3.glb');
 const sheep=sg.scene;sheep.traverse(o=>{if(!o.isMesh)return;const m=o.material.clone();m.transparent=true;m.opacity=.5;m.depthWrite=false;o.material=m;o.renderOrder=2});
 sheep.scale.setScalar(SHEEP_MM);sheep.updateMatrixWorld(true);
 const sp=new THREE.Group();sp.add(sheep);root.add(tag(sp,'sheep','Sheep',list,true));sp.userData.anchor=[.5,.2];
 // Crown: highest point on the head midline (the head is at +z); stacks are centred there.
 const ray=new THREE.Raycaster(),surf=(x,z)=>{ray.set(new THREE.Vector3(x,5000,z),new THREE.Vector3(0,-1,0));const h=ray.intersectObject(sheep,true)[0];return h?h.point.y:null};
 const sb=new THREE.Box3().setFromObject(sheep);let crown={y:-1,z:0};
 for(let z=sb.max.z-.55*(sb.max.z-sb.min.z)*.5;z<sb.max.z-20;z+=2){const y=surf(0,z);if(y!==null&&y>crown.y)crown={y,z}}
 const cz=crown.z+18;// brain sits a little in front of the poll
 // Nominal brain: 80 (long) × 60 (wide) × 45 (tall) mm, top 3 mm under the lowest scalp point above it.
 const top0=surf(0,cz)??crown.y;let low=top0;for(let dx=-27;dx<=27;dx+=9)for(let dz=-38;dz<=38;dz+=9){const y=surf(dx,cz+dz);if(y!==null)low=Math.min(low,y)}
 const brain=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.MeshStandardMaterial({color:0xd98e98,roughness:.7,transparent:true,opacity:.9}));brain.scale.set(30,22.5,40);brain.position.set(0,low-3-22.5,cz);brain.renderOrder=1;
 const hb=new THREE.Box3(),v=new THREE.Vector3();sheep.traverse(o=>{if(!o.isMesh)return;const P=o.geometry.attributes.position;for(let k=0;k<P.count;k++){v.fromBufferAttribute(P,k).applyMatrix4(o.matrixWorld);if(v.z>cz-50&&v.y>crown.y-120)hb.expandByPoint(v)}});kit.headBox=hb;// whole head for Fit view
 const bp=new THREE.Group();bp.add(brain);root.add(tag(bp,'brain','Brain (nominal)',list,true));bp.userData.below=true;
 for(const opt of ['A']){
  const set=new THREE.Group();set.visible=opt===headOpt;root.add(set);headSets[opt]=set;
  {// One Backend Box on the forehead in front of the brain opening, lying flat and following the slope of the head; the lead runs back to the brain.
   const s=headStack(list),zh=cz+84,y1=surf(0,zh-30)??crown.y,y2=surf(0,zh+30)??y1;
   s.holder.position.set(0,(y1+y2)/2,zh);s.holder.rotation.x=-Math.atan2(y2-y1,60);set.add(s.holder);s.holder.updateMatrixWorld(true);
   const e=s.g.localToWorld(s.exit.clone()),d=s.g.localToWorld(s.exit.clone().add(new THREE.Vector3(0,0,-1))).sub(e),bt=brain.position.y+22.5,tip=new THREE.Vector3(0,bt+.5,cz+10);
   const lo=makeLeadOuter([e,e.clone().addScaledVector(d,10),new THREE.Vector3(.5,Math.max(e.y,bt+8)-1,cz+28),new THREE.Vector3(0,bt+7,cz+13),new THREE.Vector3(0,bt+1,cz+10)],tip);set.add(tag(lo,'lead','Probe lead and tip',list,true));
   const a=s.g.localToWorld(s.cableExit.clone()),top=s.holder.position.y+s.H;
   const tangent=new THREE.Vector3(0,0,1).transformDirection(s.g.matrixWorld);
   const pts=[a,a.clone().addScaledVector(tangent,9),a.clone().addScaledVector(tangent,24).add(new THREE.Vector3(6,18,0)),
    new THREE.Vector3(40,Math.max(top+52,a.y+48),a.z-10),new THREE.Vector3(55,top+44,cz-110),new THREE.Vector3(0,top+15,cz-320)];
   const c=new THREE.Group();c.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'centripetal'),64,MH.cr,12,false),cableMat));kit.headCable=c;set.add(tag(c,'cable','HDMI cable',list,true));
  }
 }
 ready.head=true;
}
function updateLegend(){
 const title=boxMode==='off'?'Option A · boards only':'Historical V19 · '+(boxMode==='step'?'Stepped':'Flat')+' shell';
 $('legend').innerHTML='<strong>'+title+'</strong><p>'+(boxMode==='off'?'Frontend V27, LDO V50 and ASIC V17.':'Check J7 and ASIC J3. Fit remains unverified.')+'</p>';
}

// Exclude hidden siblings and their descendants from picking and labels.
function isShown(o){
 for(let p=o;p;p=p.parent)if(!p.visible)return false;
 return true;
}

// G-chip accessory envelopes are Z-up, centred on the carrier at native (127.5, 67.5).
function ring(points){const p=new THREE.Path();points.forEach((v,i)=>i?p.lineTo(...v):p.moveTo(...v));p.closePath();return p}
function shape(points,holes=[]){const s=new THREE.Shape();points.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();s.holes=holes.map(ring);return s}
const palette={capacitor:'#b5a486',resistor:'#34373c',ic:'#2d333a',connector:'#d6d5c8',crystal:'#b8c2c8',inductor:'#3b4245',ferrite:'#454c4d',led:'#d9c09e',diode:'#39373a'};
function simpleBoard(model,color){const g=new THREE.Group(),b=model.board,holes=(b.holes||[]).map(h=>Array.from({length:28},(_,i)=>{const a=-i*Math.PI*2/28;return [h.center[0]+Math.cos(a)*h.diameter/2,h.center[1]+Math.sin(a)*h.diameter/2]}));const geo=new THREE.ExtrudeGeometry(shape(b.outline,holes),{depth:b.thickness,bevelEnabled:false,curveSegments:12});geo.translate(0,0,-b.thickness/2);g.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.8,metalness:.07})));
 const bodies=new Map();for(const c of model.components||[]){if(!c.body)continue;const col=c.body.color||palette[c.body.kind]||'#b1b4b1',bg=new THREE.BoxGeometry(...c.body.size);bg.rotateZ(THREE.MathUtils.degToRad(c.body.rotation_z||0));bg.translate(...c.body.center);if(!bodies.has(col))bodies.set(col,[]);bodies.get(col).push(bg.toNonIndexed())}for(const [col,list] of bodies){const mg=mergeGeometries(list,false);if(mg)g.add(new THREE.Mesh(mg,new THREE.MeshStandardMaterial({color:col,roughness:.65})))}return g}
async function buildDirect(){
 const list=pickables.direct,root=roots.direct;
 const carrierG=await boardModel('g-chip-direct-ldo-v6','g-chip-carrier-v6');
 const model={"boards":[{"id":"xem","seated_transform":{"translation":[0,0,6.5469454],"rotation_xyz":[0,0,0]},"model":{"board":{"outline":[[-26.5,41.5],[26.5,41.5],[26.5,-41.5],[-26.5,-41.5]],"thickness":1.4938909,"holes":[{"center":[-22.5,32.5],"diameter":3.2},{"center":[22.5,32.5],"diameter":3.2},{"center":[-22.5,-37.5],"diameter":3.2},{"center":[22.5,-37.5],"diameter":3.2}]},"components":[{"body":{"size":[27.0,27.0,1.8],"center":[-3.9272461,-17.4958078,1.6774254],"rotation_z":0,"kind":"ic","color":2698547}},{"body":{"size":[10.0,10.0,1.1],"center":[12.2417107,17.2230737,1.3374254],"rotation_z":0,"kind":"ic","color":2698547}},{"body":{"size":[8.0200005,6.0,1.1],"center":[8.8000031,6.200002,1.3274255],"rotation_z":0,"kind":"ic","color":2698547}},{"body":{"size":[6.0,8.0,1.2],"center":[22.2414265,15.7585757,1.3774255],"rotation_z":0,"kind":"ic","color":2698547}},{"body":{"size":[5.5,5.0,3.0],"center":[-1.5499991,28.002939,2.2794856],"rotation_z":0,"kind":"ic","color":5593440}},{"body":{"size":[5.0,5.0,4.0000002],"center":[-13.6749939,30.4466487,2.7807761],"rotation_z":0,"kind":"ic","color":5593440}},{"body":{"size":[7.3000002,6.5999999,4.8000002],"center":[-5.64644,14.642769,3.1774255],"rotation_z":0,"kind":"ic","color":5593440}},{"body":{"size":[8.3015757,9.5487165,6.1050001],"center":[20.999999,5.5000009,3.7299255],"rotation_z":0,"kind":"ic","color":2698547}},{"body":{"size":[5.0100002,5.0100002,0.9],"center":[19.1500027,-31.1499969,1.2274254],"rotation_z":0,"kind":"ic","color":2698547}},{"body":{"size":[5.0100002,5.0100002,0.9],"center":[17.2115077,-22.0129286,1.2274254],"rotation_z":0,"kind":"ic","color":2698547}},{"body":{"size":[2.5,36.47,1.2],"center":[23.44999,-11.762779,-1.3469454],"rotation_z":0,"kind":"connector","color":2566961}},{"body":{"size":[2.5,30.12,1.2],"center":[-23.45,-17.852499,-1.3469454],"rotation_z":0,"kind":"connector","color":2566961}},{"body":{"size":[30.12,2.5,1.2],"center":[-2.0125,-38.6,-1.3469454],"rotation_z":0,"kind":"connector","color":2566961}}]}},{"id":"ldo","seated_transform":{"translation":[0,0,-3.6],"rotation_xyz":[0,0,0]},"model":{"board":{"outline":[[-1.6625,-0.3],[-1.6625,18.0],[-26.6625,18.0],[-26.6625,17.248473],[-26.6673042,17.1505503],[-26.6816744,17.0535687],[-26.7054724,16.9584604],[-26.7384694,16.8661396],[-26.7803483,16.7774938],[-26.8307065,16.6933749],[-26.88906,16.6145916],[-26.9548478,16.5419012],[-27.0274376,16.4760024],[-27.1061316,16.4175286],[-27.1901734,16.3670419],[-27.2787552,16.3250276],[-27.3710254,16.2918895],[-27.4660973,16.2679462],[-27.5630568,16.2534279],[-27.660972,16.248474],[-43.6875,16.240128],[-43.6575,1.4],[-43.657498,1.399011],[-27.664028,1.42307],[-27.5659086,1.4183952],[-27.4687212,1.4041163],[-27.3734036,1.380371],[-27.2808756,1.3473885],[-27.19203,1.305487],[-27.1077241,1.2550708],[-27.0287714,1.1966264],[-26.9559338,1.1307178],[-26.8899139,1.0579808],[-26.831349,0.9791175],[-26.780804,0.8948888],[-26.7387668,0.8061073],[-26.705643,0.7136298],[-26.6817521,0.6183486],[-26.6673247,0.5211832],[-26.6625,0.423071],[-26.6625,-0.3]],"thickness":1.6,"holes":[]},"components":[{"body":{"size":[0.8,1.6,0.8],"center":[-20.7375,10.46,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.45],"center":[-17.5375,13.0975,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-19.0425,16.0475,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-7.7375,10.2575,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-10.9825,4.68,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-6.0925,16.1375,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-12.4475,1.72,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-24.0425,16.075,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-12.5375,13.0475,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-15.7375,7.36,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-23.9525,4.5,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[3.0,3.0,0.76],"center":[-14.9475,3.17,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-2.7125,6.45,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[3.0,3.0,0.76],"center":[-15.0375,14.485,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[0.8,1.6,0.45],"center":[-17.4475,1.77,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-12.5375,15.9975,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.45],"center":[-10.9825,1.73,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-5.9875,4.7825,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-12.4475,4.72,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-2.7125,9.425,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.45],"center":[-14.2425,7.37,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[3.0,3.0,0.76],"center":[-21.4425,2.5,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[3.0,3.0,0.76],"center":[-8.5925,14.625,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-11.0925,16.0375,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[3.0,3.0,0.76],"center":[-5.2375,8.6575,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-17.5375,16.0975,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[3.0,3.0,0.76],"center":[-8.4875,3.27,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-9.2425,7.27,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-9.2425,10.27,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.45],"center":[-20.7375,7.51,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[3.0,3.0,0.76],"center":[-11.7425,8.8075,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-5.9875,1.8325,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-17.4475,4.72,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-15.7375,10.31,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.45],"center":[-23.9525,1.55,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[0.8,1.6,0.45],"center":[-7.7375,7.2575,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-18.9525,1.77,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-18.9525,4.72,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-19.0425,13.0975,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.8],"center":[-14.2425,10.32,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.8,1.6,0.45],"center":[-11.0925,13.0375,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[3.0,3.0,0.76],"center":[-21.5325,14.5875,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[0.8,1.6,0.45],"center":[-24.0425,13.125,-1.025],"rotation_z":0,"kind":"resistor","color":2698547}},{"body":{"size":[3.0,3.0,0.76],"center":[-18.2375,8.86,-1.18],"rotation_z":0,"kind":"regulator","color":2698547}},{"body":{"size":[0.8,1.6,0.8],"center":[-6.0925,13.1375,-1.2],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-34.5561,13.4544,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-32.4561,13.4444,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-30.8625,4.48,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-32.9625,4.48,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-32.2625,4.48,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-33.1561,13.4444,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-31.7561,13.4644,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-33.6625,4.48,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-35.9561,13.4344,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-34.3625,4.48,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-33.8561,13.4544,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-35.7625,4.48,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-35.2561,13.4344,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-35.0625,4.48,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-31.5625,4.48,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[0.3,0.6,0.3],"center":[-31.0061,13.4644,0.95],"rotation_z":0,"kind":"capacitor","color":11440996}},{"body":{"size":[3.38,12.6,1.2],"center":[-22.7625,11.5,1.4],"rotation_z":0,"kind":"connector","color":2566961}},{"body":{"size":[3.38,7.4,1.2],"center":[-4.0125,5.65,1.4],"rotation_z":0,"kind":"connector","color":2566961}}]}}]};
 const carrier=carrierG.clone();carrier.position.set(-127.5,-.8,-67.5);const cp=new THREE.Group();cp.add(carrier);root.add(tag(cp,'directldo','G-chip Direct LDO Carrier',list,true));cp.userData.anchor=[.9,.85];
 const asm=new THREE.Group();asm.rotation.x=-Math.PI/2;root.add(asm);
 for(const b of model.boards){const g=simpleBoard(b.model,b.id==='xem'?'#244d73':'#356447');const t=b.seated_transform;g.position.set(...t.translation);g.position.z+=b.id==='xem'?14:-20;// Additional separation for visibility
 g.rotation.set(...t.rotation_xyz.map(THREE.MathUtils.degToRad));const holder=new THREE.Group();holder.add(g);asm.add(tag(holder,b.id==='xem'?'xem8305':'ldoexisting',b.id==='xem'?'XEM8305':'Existing LDO board',list,true));if(b.id!=='xem')holder.userData.below=true}
 ready.direct=true;
}

function boxesOf(objs){return objs.map(o=>new THREE.Box3().setFromObject(o)).filter(b=>!b.isEmpty())}
function frame(boxes,dir,animate=true){const bounds=boxes.reduce((a,b)=>a.union(b),new THREE.Box3());if(bounds.isEmpty())return;const center=bounds.getCenter(new THREE.Vector3()),d0=dir.clone().normalize(),q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(d0,new THREE.Vector3(),new THREE.Vector3(0,1,0))).invert(),tanV=Math.tan(camera.fov*Math.PI/360),tanH=tanV*camera.aspect;let d=0;for(const b of boxes)for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=new THREE.Vector3(x,y,z).sub(center).applyQuaternion(q);d=Math.max(d,p.z+Math.abs(p.x)/tanH,p.z+Math.abs(p.y)/tanV)}d*=1.055;const toPos=center.clone().addScaledVector(d0,d);camera.near=Math.max(.05,d/2000);camera.far=d*20+800;camera.updateProjectionMatrix();if(!animate){controls.target.copy(center);camera.position.copy(toPos);syncControls();return}flight={t0:performance.now(),fromPos:camera.position.clone(),fromT:controls.target.clone(),toPos,toT:center};requestAnimationFrame(fly)}
function fly(now){if(!flight)return;const k=Math.max(0,Math.min(1,(now-flight.t0)/650)),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;camera.position.lerpVectors(flight.fromPos,flight.toPos,e);controls.target.lerpVectors(flight.fromT,flight.toT,e);syncControls();if(k<1)requestAnimationFrame(fly);else flight=null}
function fitAll(animate=true){autoFit=true;if(approach==='head'){const b=boxesOf([headSets[headOpt],...pickables.head.filter(o=>o.userData.key==='brain')]).reduce((a,c)=>a.union(c),new THREE.Box3());if(kit.headBox)b.union(kit.headBox);frame([b],new THREE.Vector3(1,.45,.35),animate);return}frame(boxesOf(roots[approach].children.filter(o=>o.visible)),approach==='custom'?new THREE.Vector3(.055,1.3,1):approach==='b'?new THREE.Vector3(1,.70,.62):approach==='carrier'?new THREE.Vector3(.76,.9,.54):new THREE.Vector3(1,.3,.75),animate)}

function drawLabels(){const overlay=$('labels');overlay.replaceChildren();const items=[];for(const o of pickables[approach]){const isSel=selected===o;if(!isSel&&!(showAll&&o.userData.primary))continue;if(!isShown(o))continue;items.push([o,isSel])}
 for(const [o,isSel] of items){const b=new THREE.Box3().setFromObject(o),a=o.userData.anchor||[.5,.5],p=new THREE.Vector3(b.min.x+(b.max.x-b.min.x)*a[0],(o.userData.below?b.min.y-3:b.max.y+1),b.min.z+(b.max.z-b.min.z)*a[1]).project(camera);if(p.z<-1||p.z>1)continue;const e=document.createElement('span');e.textContent=isSel?(INFO[o.userData.key].name+(o.userData.label.match(/\d+$/)&&o.userData.key==='cable'?' '+(o.userData.label.match(/\d+$/)?.[0]||''):'')):o.userData.label;if(isSel)e.className='selected';e.style.left=((p.x+1)*stage.clientWidth/2)+'px';e.style.top=((1-p.y)*stage.clientHeight/2)+'px';if(o.userData.below)e.style.transform='translate(-50%,15%)';overlay.appendChild(e)}}

const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();let boxCache=null;
function pickAt(x,y){const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);if(!boxCache||boxCache.approach!==approach)boxCache={approach,list:pickables[approach].map(o=>[o,new THREE.Box3().setFromObject(o).expandByScalar(.6)])};let best=null,bd=Infinity,fallback=null,fd=Infinity;for(const [o,b] of boxCache.list){let vis=true;o.traverseAncestors(a=>{if(!a.visible)vis=false});if(!o.visible||!vis)continue;const hit=ray.ray.intersectBox(b,new THREE.Vector3());if(!hit)continue;const k=o.userData.key;if(k==='box'&&!ray.intersectObject(o,true).length)continue;if(k==='pc'||k==='hdmi'||k==='directldo'||k==='sheep'||(k==='box'&&!boxSolid)){const d=hit.distanceTo(ray.ray.origin)+(k==='pc'?40:0);if(d<fd){fd=d;fallback=o}continue}const h=ray.intersectObject(o,true)[0];if(h&&h.distance<bd){bd=h.distance;best=o}}if(best&&fallback){const fh=(fallback.userData.key==='pc'||fallback.userData.key==='sheep'||/^box/.test(fallback.userData.key))?null:ray.intersectObject(fallback,true)[0];if(fh&&fh.distance<bd)return fallback}return best||fallback}
function select(o,{focus=false,notify=true}={}){
 if(o?.userData.key==='box'){inspectBox(o);return}
 if(inspection&&!o)return;
 if(inspection&&o)leaveInspection(!focus);
 selected=o;if(!o){highlight.visible=false;$('card').hidden=true;render();if(notify)notifyParent({type:'overview-select',key:null});return}const k=o.userData.key,info=INFO[k];highlight.box.setFromObject(o).expandByScalar(.4);highlight.visible=true;$('card-kicker').textContent=info.kicker;$('card-name').textContent=info.name+(k==='cable'?' '+(o.userData.label.match(/\d+$/)?.[0]||''):'');$('card-role').textContent=info.role;$('card-was').textContent=info.was||'';{const d=$('card-dl');d.textContent='';for(const [t,h] of info.dl||[]){const a=document.createElement('a');a.href=h;if(/\/$/.test(h)){a.textContent=t+' →';a.target='_blank';a.rel='noopener'}else{a.textContent=t+' ↓';a.download=''}d.appendChild(a)}}$('card').hidden=false;$('hint').hidden=true;if(focus){const b=new THREE.Box3().setFromObject(o),s=b.getSize(new THREE.Vector3());frame([b.expandByScalar(Math.max(1.5,Math.max(s.x,s.z)*.08))],new THREE.Vector3(.7,.9,1))}render();if(notify)notifyParent({type:'overview-select',key:k})}
let down=null;canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};flight=null});
canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(down.x-e.clientX,down.y-e.clientY)>5){down=null;return}down=null;select(pickAt(e.clientX,e.clientY))});
let hoverPending=false;canvas.addEventListener('pointermove',e=>{if(e.buttons||hoverPending)return;hoverPending=true;requestAnimationFrame(()=>{hoverPending=false;const o=ready[approach]?pickAt(e.clientX,e.clientY):null,tip=$('tip');canvas.classList.toggle('pick',!!o);if(o){const r=stage.getBoundingClientRect();tip.textContent=INFO[o.userData.key].name;tip.style.left=(e.clientX-r.left)+'px';tip.style.top=(e.clientY-r.top)+'px';tip.hidden=false}else tip.hidden=true})});
canvas.addEventListener('pointerleave',()=>{$('tip').hidden=true});
$('card-close').onclick=()=>select(null);
$('names').onclick=()=>{showAll=!showAll;$('names').setAttribute('aria-pressed',String(showAll));render()};
$('explode').onclick=()=>setExploded(!exploded);$('boxbtn').onchange=e=>setBoxMode(e.target.value);
$('boxinspect').onclick=()=>inspection?leaveInspection(true):inspectBox();
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('boards').open){if(inspection)leaveInspection(true);else select(null)}
});
$('boxsolid').onclick=()=>setBoxSolid(!boxSolid);$('zin').onclick=()=>zoomBy(.6);$('zout').onclick=()=>zoomBy(1/.6);canvas.addEventListener('dblclick',e=>zoomToPoint(e.clientX,e.clientY));
$('fit').onclick=()=>{if(inspection)leaveInspection(true);else{select(null);fitAll()}};

async function setApproach(next){
 leaveInspection(false);flight=null;approach=next;const single=next==='b'||next==='carrier';
 document.body.classList.toggle('b-mode',single);
 if(single)$('drive').value=next;
 document.querySelectorAll('[data-approach]').forEach(b=>b.classList.toggle('active',b.dataset.approach===(single?'b':next)));
 for(const k in roots)roots[k].visible=k===next;document.body.classList.toggle('head-mode',next==='head');document.body.classList.toggle('direct-mode',next==='direct');selected=null;highlight.visible=false;$('card').hidden=true;describeBox();boxCache=null;render();
 if(!ready[next]){$('loading').hidden=false;$('loading').textContent='Loading boards…';try{loading[next]=loading[next]||(next==='custom'?buildCustom():next==='head'?buildHead():single?buildB(next):buildDirect());await loading[next]}catch(err){console.error(err);$('loading').textContent='Unable to load models: '+err.message;return}if(approach!==next)return}
 $('loading').hidden=true;document.body.dataset.ready=next;fitAll(false);
 if(pendingFocus){const key=pendingFocus;pendingFocus=null;focusKey(key)}
 notifyParent({type:'overview-approach',value:next})}
document.querySelectorAll('[data-approach]').forEach(b=>b.onclick=()=>setApproach(b.dataset.approach));
let pendingFocus=null;
function focusKey(key){
 if(!ready[approach]){pendingFocus=key;return}
 if(key==='box'){
  if(approach==='custom'&&(exploded||explodeK)){setExploded(false);applyExplode(0)}
  inspectBox();return
 }
 leaveInspection(false);
 const o=pickables[approach].find(p=>p.userData.key===key&&p.userData.primary&&isShown(p))
        ||pickables[approach].find(p=>p.userData.key===key&&isShown(p));
 if(o)select(o,{focus:true});
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent)return;
 const d=e.data||{};
 if(d.type==='overview-set-approach'&&d.value!==approach&&Object.hasOwn(SCOPE,d.value))setApproach(d.value);
 if(d.type==='overview-focus')focusKey(d.key);
 if(d.type==='overview-fit'){$('fit').click()}
});
window.overviewViewer={hdmi:()=>({out:hdmiOut,k:hdmiK,cables:hdmiCables.length,plugs:hdmiCables.map(c=>[c.pa.position.toArray().map(v=>+v.toFixed(2)),c.pb.position.toArray().map(v=>+v.toFixed(2))])}),getState:()=>({approach,boxMode,boxSolid,exploded,explodeK,inspecting:!!inspection,visibleBoxes:boxParts.filter(b=>isShown(b.group)).length,ready:{...ready},selected:selected?.userData.key||null,pickables:pickables[approach].length,calls:renderer.info.render.calls}),headInfo:()=>{const f=b=>[b.min.toArray().map(Math.round),b.max.toArray().map(Math.round)];const br=pickables.head.find(o=>o.userData.key==='brain');return ready.head?{brain:f(new THREE.Box3().setFromObject(br)),stacks:f(new THREE.Box3().setFromObject(headSets[headOpt])),asic:f(new THREE.Box3().setFromObject(pickables.head.find(o=>o.userData.key==='asic'&&o.visible!==false&&o.parent.parent.parent===headSets[headOpt]))),head:f(kit.headBox)}:null}};
$('hdmi-unplug').onclick=()=>{if(ready.custom)setHdmiOut(!hdmiOut)};
const params=new URLSearchParams(location.search);
const startApproach=params.get('approach')==='b'&&params.get('drive')==='carrier'?'carrier':params.get('approach');
$('drive').onchange=e=>setApproach(e.target.value);
if(params.get('box')==='solid')setBoxSolid(true);
else if(params.has('box'))setBoxMode(params.get('box'));
pendingFocus=params.get('focus');
resize();
setApproach(Object.hasOwn(SCOPE,startApproach)?startApproach:'custom');
if(parent!==window)notifyParent({type:'overview-hello'});
