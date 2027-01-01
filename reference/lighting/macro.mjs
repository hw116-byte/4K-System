// Re-plot just the visible region of a board at inspection scale. The crop
// lives in the same millimetre frame as the CAD artwork, on either face.
import * as T from 'three';
import {paint,mm} from '../layers/vectors.mjs?v=5';
const frame=()=>new Promise(done=>requestAnimationFrame(done));
const V=(...coords)=>new T.Vector3(...coords);
export function region(camera,root,surface,def,base){
 const [ox,oz,w,h]=def.box;
 const pitch=camera.zoom*surface.width/(camera.right-camera.left);
 if(pitch<base/Math.max(w,h)*.88)return null;
 const inverse=root.matrixWorld.clone().invert(),ray=camera.getWorldDirection(V()).transformDirection(inverse);
 if(Math.abs(ray.y)<.12)return null;
 const side=Number(ray.y>0),level=def.faces?.[side]??(side?0:def.mid*2);
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const i of [-1,1])for(const j of [-1,1]){
  const v=V(i,j,0).unproject(camera).applyMatrix4(inverse);
  v.addScaledVector(ray,(level-v.y)/ray.y);
  x0=Math.min(x0,v.x-ox);x1=Math.max(x1,v.x-ox);
  y0=Math.min(y0,v.z-oz);y1=Math.max(y1,v.z-oz);
 }
 x0=Math.max(0,x0);x1=Math.min(x1,w);y0=Math.max(0,y0);y1=Math.min(h,y1);
 if(x1<=x0||y1<=y0)return null;
 const dx=Math.max(.02,(x1-x0)*.16),dy=Math.max(.02,(y1-y0)*.16);
 const a=Math.max(-dx*.12,x0-dx),b=Math.max(-dy*.12,y0-dy);
 const W=Math.min(x1+dx,w+dx*.12)-a,H=Math.min(y1+dy,h+dy*.12)-b;
 const budget=innerWidth<=640?1360000:2550000;
 const resolution=Math.min(pitch*1.75,2048/Math.max(W,H),Math.sqrt(budget/(W*H)));
 if(resolution<1.27*base/Math.max(w,h))return null;
 const nx=Math.max(1,Math.ceil(W*resolution)),ny=Math.max(1,Math.ceil(H*resolution));
 return {a,b,W,H,nx,ny,side,resolution,x0,y0,x1,y1};
}
export function details(surface,aniso,invalidate){
 let showing=null,queued=null,token=0,timer,closed=false;
 const same=(a,g,b)=>a?.g===g&&a.side===b.side&&a.resolution>=b.resolution*.87&&
  a.a<=b.x0&&a.b<=b.y0&&a.a+a.W>=b.x1&&a.b+a.H>=b.y1;
 const drop=()=>{
  if(showing){
   const u=showing.g.uniforms;
   u.patchSide.value=-1;u.patchArt.value=null;
   showing.map.dispose();showing=null;
  }
  delete surface.dataset.crop;delete surface.dataset.cropBytes;
 };
 async function update(q){
  if(closed||queued!==q)return;
  const {g,side,nx,ny,a,b,W,H}=q;
  if(!g.atlas?.plates||!surface.clientWidth)return;
  const {info,sides}=g.atlas.plates;
  const vectors=sides[side];
  const canvas=document.createElement('canvas');
  canvas.width=nx;canvas.height=ny;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  const pixels=new Uint8Array(nx*ny*4);
  c.setTransform(nx/W,0,0,ny/H,-a*nx/W,-b*ny/H);
  try{
   for(let channel=0;channel<3;channel++){
    if(queued!==q)return;
    c.clearRect(a-1,b-1,W+2,H+2);paint(c,vectors[channel],'#fff');
    if(channel===0){
     c.save();c.globalCompositeOperation='destination-out';
     for(const [x,y,d]of info.holes||[]){
      c.beginPath();c.arc(mm(x),mm(y),mm(d)/2,0,Math.PI*2);c.fill();
     }
     c.restore();
    }
    const data=c.getImageData(0,0,nx,ny).data;
    for(let i=3,k=channel;i<data.length;i+=4,k+=4)pixels[k]=data[i];
    await frame();
   }
  }finally{canvas.width=canvas.height=0}
  if(queued!==q)return;
  const map=new T.DataTexture(pixels,nx,ny,T.RGBAFormat,T.UnsignedByteType);
  map.name=g.id+' · face detail';map.generateMipmaps=true;map.flipY=false;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=aniso;map.needsUpdate=true;
  drop();showing={...q,map};
  const u=g.uniforms;
  u.patchArt.value=map;u.patchSide.value=side;
  const [ox,oz]=g.rec.box;
  u.patchFrame.value.set(ox+a,oz+b,W,H);
  surface.dataset.crop=JSON.stringify([g.id,side,a,b,W,H,nx,ny]);
  surface.dataset.cropBytes=pixels.byteLength;invalidate();
 }
 function view(camera,root,g){
  if(closed)return;
  const next=g?.rec.box&&g.atlas?.plates?region(camera,root,surface,g.rec,g.atlas.limit):null;
  if(next&&same(showing,g,next)){++token;clearTimeout(timer);queued=null;return}
  if(next&&same(queued,g,next))return;
  const n=++token;clearTimeout(timer);
  if(!next){
   queued=null;
   if(showing){
    timer=setTimeout(()=>{if(token===n){drop();invalidate()}},1350);
   }
   return;
  }
  const q=queued={...next,g};
  timer=setTimeout(async()=>{
   if(closed||queued!==q)return;
   try{await update(q)}
   catch{ /* The complete standard atlas stays mounted. */ }
   finally{if(queued===q)queued=null}
  },115);
 }
 return {view,dispose(){closed=true;clearTimeout(timer);queued=null;drop()}};
}
