import * as T from 'three';
import catalog from './models.mjs?v=5';
import {createCache, jsonFile, paint} from '../layers/vectors.mjs?v=5';
import {details} from './macro.mjs?v=5';

// This is display lighting only. The vertex positions, triangle indices, material
// groups and transforms are the same buffers used for picking and visibility.
export async function lightPacket(entry){
 const [file,compressed,size]=entry;
 const res=await fetch(new URL('data/'+file,import.meta.url));
 if(!res.ok)throw Error('Missing surface light');
 let bytes=new Uint8Array(await res.arrayBuffer());
 if(bytes[0]===31&&bytes[1]===139){
  if(bytes.byteLength!==compressed)throw Error('Incorrect lighting file');
  const expanded=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'));
  bytes=new Uint8Array(await new Response(expanded).arrayBuffer());
 }
 if(bytes.length!==size)throw Error('Incomplete lighting data');
 return bytes;
}
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const goldTypes=new Set(['ENEPIG','ENIG','ENIG-RoHS']);
const common='varying vec3 studioPoint;\nvarying vec3 studioOffset;\nvarying float studioOpen;\n';
const head='attribute float ambientVisibility;\nuniform vec4 studioRoom;\n'+common;
const lightCode=[
 'float ribbon(vec3 r,vec3 axis,vec3 horizontal,vec2 halfSize,float blur){',
 ' vec3 up=normalize(cross(axis,horizontal));',
 ' float z=dot(axis,r);',
 ' vec2 q=vec2(dot(r,horizontal),dot(r,up))/max(z,.04);',
 ' vec2 edge=smoothstep(halfSize-vec2(blur),halfSize+vec2(blur),abs(q));',
 ' return (1.-edge.x)*(1.-edge.y)*smoothstep(.03,.19,z);',
 '}',
 'vec3 studioLight(vec3 r,float rough){',
 ' vec3 a=normalize(vec3(-.64,.65,.58)),b=normalize(vec3(.91,.36,.18));',
 ' vec3 c=normalize(vec3(-.17,-.96,.14)),d=normalize(vec3(.05,.15,.97));',
 ' float w=.055+rough*.76;',
 ' float fill=ribbon(r,a,normalize(cross(vec3(0.,1.,0.),a)),vec2(1.32,.34),w);',
 ' float edge=ribbon(r,b,normalize(cross(vec3(0.,1.,0.),b)),vec2(.12,1.1),w);',
 ' float base=ribbon(r,c,normalize(cross(vec3(0.,0.,1.),c)),vec2(1.4,.16),w);',
 ' float soft=ribbon(r,d,normalize(cross(vec3(0.,1.,0.),d)),vec2(.79,.66),w+.25);',
 ' return vec3(.089,.103,.118)+vec3(1.,.978,.928)*fill*1.86+vec3(.78,.88,1.)*edge*2.01',
 '             +vec3(1.,.949,.89)*base*1.19+vec3(.32,.345,.38)*soft;',
 '}'
].join('\n');
const mapped=[
 'uniform sampler2D surfaceArt;',
 'uniform sampler2D patchArt;',
 'uniform vec4 patchFrame;',
 'uniform float patchSide;',
 'uniform float inkReady;',
 'uniform float populated;',
 'uniform float amberFilm;',
 'uniform vec4 boardFrame;',
 'uniform float centerY;',
 'uniform vec3 exposedColor;'
].join('\n');
const renderArt=[
 'float coverage=0.; float exposed=0.; float legend=0.;',
 'vec3 sheetFace=cross(dFdx(studioPoint),dFdy(studioPoint));',
 'float horizontal=abs(sheetFace.y)/max(length(sheetFace),1.e-10);',
 'float faceWeight=smoothstep(.82,.98,horizontal)*inkReady;',
 'if (faceWeight>.001){',
 ' vec2 uv=clamp((studioPoint.xz-boardFrame.xy)/boardFrame.zw,vec2(.00017),vec2(.99983));',
 ' uv.y=(uv.y+step(studioPoint.y,centerY))*.5;',
 ' vec4 surface=texture2D(surfaceArt,uv);',
 ' if (abs(patchSide-step(studioPoint.y,centerY))<.25){',
 '  vec2 here=(studioPoint.xz-patchFrame.xy)/patchFrame.zw;',
 '  vec2 weight=smoothstep(vec2(0.),vec2(.009),min(here,1.-here));',
 '  surface.rgb=mix(surface.rgb,texture2D(patchArt,here).rgb,weight.x*weight.y);',
 ' }',
 ' float hasMetal=surface.r;float openMask=surface.g;',
 ' coverage=faceWeight*hasMetal;',
 ' exposed=faceWeight*openMask*hasMetal;',
 ' legend=faceWeight*surface.b*(1.-openMask);',
 ' visibilityFactor=mix(visibilityFactor,.19+.81*surface.a,faceWeight*populated);',
 '}'
].join('\n');
const renderBase=[
 'vec3 maskTint=mix(vec3(.003,.054,.037),vec3(.010,.11,.069),coverage);',
 'maskTint=mix(maskTint,mix(vec3(.674,.193,.006),vec3(.965,.406,.029),coverage),amberFilm);',
 'diffuseColor.rgb=mix(diffuseColor.rgb,maskTint,faceWeight);',
 'diffuseColor.rgb=mix(diffuseColor.rgb,exposedColor,exposed);',
 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.866,.821),legend);'
].join('\n');
const finalLight=[
 'vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);',
 'vec3 reflected=reflect(-eye,normal);',
 // The virtual strip lights have finite extent. Account for the position of
 // the actual surface within a light tent, even with an orthographic camera.
 'vec3 along=studioOffset-dot(studioOffset,reflected)*reflected;',
 'vec3 environment=studioLight(normalize(reflected+along),roughnessFactor);',
 'float keyFill=dot(normal,normalize(vec3(-.63,.54,.85)-studioOffset));',
 'float roll=.81+.25*max(keyFill,0.)-.16*dot(studioOffset,vec3(.52,-.56,0.));',
 'float edge=pow(1.-saturate(dot(normal,eye)),5.);',
 'vec3 reflectance=mix(vec3(.036),diffuseColor.rgb,metalnessFactor);',
 'reflectance=mix(reflectance,vec3(.88),edge*.82);',
 'vec3 coating=environment*reflectance*(1.-roughnessFactor*.67);',
 'outgoingLight=((outgoingLight-totalEmissiveRadiance)*roll+coating)*visibilityFactor+totalEmissiveRadiance;'
].join('\n');
function configure(mat,group,role){
 const boardSurface=['substrate','mask','metal','trace','silk'].includes(role);
 const isBoard=role==='mask'||role==='substrate';
 // Compress highlights on the light shell before the linear to sRGB pass.
 // At shallow angles a reflection can otherwise erase the floor and catches.
 const shell=role==='shell';
 const highlight=shell?'\nvec3 bright=max(vec3(0.),outgoingLight-vec3(.565));\noutgoingLight=min(outgoingLight,vec3(.565))+vec3(.407)*(vec3(1.)-exp(-bright/.407));':'';
 mat.customProgramCacheKey=()=>shell?'studio-shell-v5':!boardSurface?'studio-solid-v5':isBoard?'studio-board-v5':'studio-metal-v5';
 mat.onBeforeCompile=shader=>{
  shader.vertexShader=head+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nstudioPoint=position; studioOpen=ambientVisibility; studioOffset=mat3(modelViewMatrix)*(position-studioRoom.xyz)*studioRoom.w;');
  shader.uniforms.studioRoom=group.room;
  if(boardSurface)Object.assign(shader.uniforms,group.uniforms);
  else shader.uniforms.populated=group.uniforms.populated;
  const warmup=(boardSurface?'float visibilityFactor=1.;\n':'float visibilityFactor=mix(1.,.24+.76*studioOpen,populated);\n')+
    (boardSurface?renderArt+'\n':'')+(isBoard?renderBase+'\n':'');
  shader.fragmentShader=[common,lightCode,boardSurface?mapped:'uniform float populated;',shader.fragmentShader].join('\n')
    .replace('#include <color_fragment>','#include <color_fragment>\n'+warmup)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(isBoard?
     'roughnessFactor=mix(roughnessFactor,.335+(.045*(1.-coverage)),faceWeight);roughnessFactor=mix(roughnessFactor,.27,exposed);roughnessFactor=mix(roughnessFactor,.59,legend);':''))
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(isBoard?
     'metalnessFactor=mix(metalnessFactor,.60,exposed);metalnessFactor=mix(metalnessFactor,.01,legend);':''))
    .replace('#include <opaque_fragment>',finalLight+highlight+'\n#include <opaque_fragment>');
 };
}
// Solid mechanical parts share the studio lighting, without a PCB surface.
export function solidFinish(material,geometry,worldScale=1){
 geometry.computeBoundingBox();
 const center=geometry.boundingBox.getCenter(new T.Vector3());
 const size=geometry.boundingBox.getSize(new T.Vector3());
 const room={value:new T.Vector4(center.x,center.y,center.z,1.15/(worldScale*Math.max(size.x,size.y,size.z,.001)))};
 configure(material,{room,uniforms:{populated:{value:1}}},'shell');
 material.shadowSide=T.DoubleSide;
 return material;
}
function identify(rec,index){
 if(!rec.box)return 'solid';
 if(rec.mapped?.includes(index))return 'mask';
 if(index===rec.body)return 'substrate';
 if(rec.pad.includes(index))return 'metal';
 if(rec.mask.includes(index))return 'mask';
 if(rec.trace.includes(index))return 'trace';
 if(rec.silk.includes(index))return 'silk';
 return 'solid';
}
function surfaceColors(mat,role,id,group){
 const c=mat.color,rec=group.rec;
 function finish(rgb,m,r){c.setRGB(...rgb);mat.metalness=m;mat.roughness=r}
 if(role==='mask')finish([.008,.094,.064],.03,.365);
 else if(role==='substrate'){
  if(rec.mask.length===2)finish([.328,.342,.188],.02,.68);
  else finish([.009,.094,.062],.03,.39);
 }else if(role==='metal')finish(group.exposed,.60,.26);
 else if(role==='trace')finish([.012,.125,.081],.04,.36);
 else if(role==='silk')finish([.87,.88,.845],.01,.56);
 else if(id==='xem8310'){
  if(c.g>c.r*1.5)finish([.006,.091,.069],.02,.42);
  else if(c.r<.07)finish([.019,.024,.031],.07,.42);
 }else if(c.r>.6&&c.g>.5&&c.b>.42)finish([c.r*.79,c.g*.81,c.b*.85],.72,.24);
 else if(c.r>.63&&c.g>.35&&c.b<.3)finish([.87,.522,.158],.71,.24);
 else if(Math.max(c.r,c.g,c.b)<.091){c.multiplyScalar(.64);mat.metalness=.035;mat.roughness=.49}
 else if(Math.abs(c.r-c.b)<.04&&c.r>.24&&c.r<.59){
  c.multiplyScalar(.76);mat.metalness=.54;mat.roughness=.315;
 }else if(mat.roughness===1&&mat.metalness===1){
  mat.metalness=.04;mat.roughness=.48;
 }
}
// A single atlas keeps the unmirrored CAD top projection for both faces. The
// PCB transform already handles rotation, position and which side faces us.
async function createAtlas(group,limit,maxAnisotropy,retain){
 const {rec,id}=group,[,,w,h]=rec.box;
 const info=await jsonFile('data/'+id+'.json');
 if(info.sha256!==rec.sha256||info.size[0]!==Math.round(w*1e6)||info.size[1]!==Math.round(h*1e6))
  throw Error('Surface data is for another board revision');
 const cache=createCache(info),canvas=document.createElement('canvas');
 const factor=limit/Math.max(w,h),W=Math.max(1,Math.round(w*factor)),H=Math.max(1,Math.round(h*factor));
 canvas.width=W;canvas.height=H;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 c.setTransform(W/w,0,0,H/h,0,0);
 const both=new Uint8Array(W*H*8);
 const lighting=rec.face?lightPacket(rec.face).catch(()=>null):Promise.resolve(null);
 try{
  // Decal triangles omit some glyphs even on boards with a legend mesh.
  // Complete both sides from their native plots in the copper coordinate frame.
  const kinds=['Cu','Mask','Silkscreen'];
  const vectors=await Promise.all(['F','B'].flatMap(side=>kinds.map(kind=>cache.drawing(side+'.'+kind))));
  const shade=await lighting;
  for(let side=0;side<2;side++){
   for(let channel=0;channel<kinds.length;channel++){
    c.clearRect(-1,-1,w+2,h+2);
    paint(c,vectors[side*kinds.length+channel],'#ffffff');
    if(channel===0){
     c.save();c.globalCompositeOperation='destination-out';
     for(const [x,y,d]of info.holes||[]){c.beginPath();c.arc(x/1e6,y/1e6,d/2e6,0,Math.PI*2);c.fill()}
     c.restore();
    }
    const source=c.getImageData(0,0,W,H).data;
    for(let k=channel+side*W*H*4,j=3;j<source.length;j+=4,k+=4)both[k]=source[j];
    await nextFrame();
   }
   for(let y=0;y<H;y++){
    const sy=shade?Math.floor((y+.5)*rec.ny/H)+rec.ny*side:0;
    for(let x=0,j=(W*(y+side*H))*4+3;x<W;x++,j+=4){
     both[j]=shade?shade[sy*rec.nx+Math.floor((x+.5)*rec.nx/W)]:255;
    }
   }
  }
  const texture=new T.DataTexture(both,W,H*2,T.RGBAFormat,T.UnsignedByteType);
  texture.generateMipmaps=true;texture.flipY=false;texture.anisotropy=maxAnisotropy;
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
  // Keep the active part's parsed vectors for magnification. A zoom should
  // never need a second layout request or a new set of coordinate transforms.
  const plates=retain?{info,sides:[vectors.slice(0,3),vectors.slice(3,6)]}:null;
  texture.name=id+' · CAD surface';return {texture,limit,size:both.byteLength,lighting:!!shade,plates};
 }finally{cache.close();canvas.width=canvas.height=0}
}
export function finishes(renderer,canvas,invalidate){
 const groups=new Map(),aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const sizeLimit=Math.min(2048,Math.floor(renderer.capabilities.maxTextureSize/2));
 let needed=new Set(),active='',job=false,order=0;
 const make=(id,idx,geometry,finish)=>{
  const [r,g,b,metalness,roughness]=finish;
  const mat=new T.MeshStandardMaterial({color:new T.Color(r,g,b),metalness,roughness,flatShading:!geometry.attributes.normal});
  const rec=catalog[id];
  if(!rec||rec.counts[idx]!==geometry.getAttribute('position').count)return mat;
  if(!groups.has(id)){
   // The three embedded-art models retain their original yellow metal colour.
   // Their board files do not declare a manufacturing finish.
   const exposed=goldTypes.has(rec.finish)||rec.film?[.90,.555,.155]:[.52,.557,.575];
   groups.set(id,{id,rec,exposed,bounds:new T.Box3(),room:{value:new T.Vector4()},geometries:new Map(),uniforms:{
    patchSide:{value:-1},patchArt:{value:null},patchFrame:{value:new T.Vector4(0,0,1,1)},
    surfaceArt:{value:null},inkReady:{value:0},populated:{value:1},boardFrame:{value:new T.Vector4(...(rec.box||[0,0,1,1]))},
    centerY:{value:rec.mid??0},amberFilm:{value:rec.film==='amber'?1:0},exposedColor:{value:new T.Color(...exposed)}
   }});
  }
  const group=groups.get(id),role=identify(rec,idx);
  if(!geometry.attributes.ambientVisibility){
   group.bounds.union(geometry.boundingBox);
   const center=group.bounds.getCenter(new T.Vector3()),size=group.bounds.getSize(new T.Vector3());
   group.room.value.set(center.x,center.y,center.z,1.15/Math.max(size.x,size.y,size.z,.01));
   const data=new Uint8Array(rec.counts[idx]);data.fill(255);
   const attribute=new T.BufferAttribute(data,1,true);
   geometry.setAttribute('ambientVisibility',attribute);group.geometries.set(idx,attribute);
  }
  mat.shadowSide=T.DoubleSide;
  surfaceColors(mat,role,id,group);configure(mat,group,role);
  return mat;
 };
 async function vertices(group){
  const {rec}=group,ao=await lightPacket(rec.vertex);
  let offset=0;
  for(let j=0;j<rec.counts.length;j++){
   const attr=group.geometries.get(j),len=rec.counts[j];
   if(!attr||len!==attr.count)throw Error('The light and mesh buffers differ in length');
   attr.array.set(ao.subarray(offset,offset+len));attr.needsUpdate=true;offset+=len;
  }
  if(offset!==ao.length)throw Error('Lighting file does not correspond to the CAD assembly');
  group.lit=true;invalidate();status();
 }
 function limitFor(id){
  if(!needed.has(id))return 0;
  if(active===id)return Math.min(sizeLimit,innerWidth<=640?1350:Math.max(1536,id==='hdmi'||id.startsWith('direct-')?2048:1680));
  if(id==='direct-4k'||id==='hdmi'||id==='direct-g')return Math.min(1056,sizeLimit);
  return Math.min(736,sizeLimit);
 }
 function status(){
  const list=[...needed].map(id=>groups.get(id)).filter(Boolean);
  const fallback=list.some(g=>g.failed||g.vertexError||(g.rec.face&&g.atlas&&!g.atlas.lighting));
  const lit=list.every(g=>g.lit||g.vertexError);
  const ready=list.every(g=>!g.rec.box||g.atlas?.limit>=limitFor(g.id)||g.failed);
  const visuals=ready&&lit?(fallback?'basic':'ready'):'preparing';
  canvas.dataset.finish=visuals;
  canvas.dataset.artwork=list.filter(g=>g.atlas).map(g=>g.id).join(',');
  canvas.dataset.illumination=list.filter(g=>g.atlas?.lighting).map(g=>g.id).join(',');
  canvas.dataset.textureBytes=allocated();
 }
 const budget=()=>innerWidth<=640?32*1024*1024:54*1024*1024;
 function allocated(){return [...groups.values()].reduce((n,g)=>n+(g.atlas?.size||0),0)}
 function release(){
  let bytes=allocated();
  for(const group of [...groups.values()].filter(g=>g.atlas&&!needed.has(g.id)).sort((a,b)=>a.last-b.last)){
   if(bytes<=budget())break;
   bytes-=group.atlas.size;group.atlas.texture.dispose();group.atlas=null;
   group.uniforms.inkReady.value=0;group.uniforms.surfaceArt.value=null;
  }
 }
 async function work(){
  if(job)return;
  job=true;
  try{
   for(;;){
    const visible=[...needed].map(id=>groups.get(id)).filter(g=>g?.rec.box&&!g.failed);
    const missing=visible.find(g=>!g.atlas||g.atlas.limit<limitFor(g.id)||(g.id===active&&!g.atlas.plates));
    // Revisiting an assembly after several close-ups must not keep the
    // highest resolution atlas for every position simultaneously.
    const group=missing||(allocated()>budget()&&visible.filter(g=>g.atlas.limit>limitFor(g.id)).sort((a,b)=>b.atlas.size-a.atlas.size)[0]);
    if(!group)break;
    try{
     const atlas=await createAtlas(group,limitFor(group.id),aniso,active===group.id);
     if(!needed.has(group.id)||atlas.limit<limitFor(group.id)&&group.atlas){
      atlas.texture.dispose();continue;
     }
     group.atlas?.texture.dispose();group.atlas=atlas;
     group.uniforms.surfaceArt.value=atlas.texture;group.uniforms.inkReady.value=1;
     group.last=++order;invalidate();
    }catch(e){group.failed=true}
    release();status();await nextFrame();
   }
  }finally{job=false;status()}
 }
 function show(models,solo){
  needed=new Set(models);active=solo;
  for(const id of needed){
   const g=groups.get(id);if(!g)continue;g.last=++order;
   if(!g.pending)g.pending=vertices(g).catch(()=>{g.vertexError=true;status()});
  }
  release();status();work();
 }
 function unpopulated(id,value){
  const group=groups.get(id);
  if(group)group.uniforms.populated.value=value?0:1;
 }
 const lens=details(canvas,aniso,invalidate);
 const inspect=(camera,root,id)=>lens.view(camera,root,groups.get(id));
 function dispose(){
  needed.clear();lens.dispose();
  for(const g of groups.values()){g.atlas?.texture.dispose();g.atlas=null}
  groups.clear();
 }
 return {make,show,unpopulated,inspect,dispose};
}
