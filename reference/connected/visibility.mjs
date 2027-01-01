import * as T from 'three';

/**
 * Depth-test the real meshes into a small ID texture. An assembly can contain several
 * identical PCBs, so each physical instance has its own ID. No colour from the
 * displayed render, estimated bounding rectangles or synthetic traces is used.
 */
export function createVisibility(renderer,scene,cam,parts,lead,decorations){
 const target=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 const objects=[],ids=new Map(),materials=new Map();
 function add(object){
  const key=object.userData.pick;
  if(!ids.has(key)){
   const index=ids.size+1;ids.set(key,index);
   const mat=new T.MeshBasicMaterial({color:new T.Color(index*16/255,0,0),toneMapped:false});
   materials.set(key,mat);
  }
  objects.push([object,object.material,materials.get(key)]);
 }
 for(const entry of parts.values())for(const mesh of entry.triangles)add(mesh);
 add(lead);
 let cache='',data,width,height,sx,sy,active=true;
 function read(w,h){
  const scale=Math.min(1,838/w,690/h);
  width=Math.max(1,Math.round(w*scale));height=Math.max(1,Math.round(h*scale));
  sx=width/w;sy=height/h;
  target.setSize(width,height);
  if(data?.length!==width*height*4)data=new Uint8Array(width*height*4);
  const previous=renderer.getRenderTarget();
  const prior=decorations.map(o=>o.visible);
  try{
   for(const o of decorations)o.visible=false;
   for(const [object,,id]of objects)object.material=id;
   renderer.setRenderTarget(target);
   renderer.render(scene,cam);
   renderer.readRenderTargetPixels(target,0,0,width,height,data);
  }finally{
   renderer.setRenderTarget(previous);
   for(const [object,material]of objects)object.material=material;
   decorations.forEach((o,i)=>o.visible=prior[i]);
  }
 }
 // Pick the nearest exposed interior pixel. Favour points away from a board edge,
 // but leave thin connectors and the very narrow edges of boards selectable.
 const at=(x,y)=>x<0||y<0||x>=width||y>=height?0:data[4*((height-1-y)*width+x)];
 function exposed(key,pos){
  if(!active)return pos;
  const code=ids.get(key)*16;
  if(!code)return pos;
  const cx=pos.x*sx,cy=pos.y*sy;
  const safe=(x,y,r)=>at(x-r,y)===code&&at(x+r,y)===code&&at(x,y-r)===code&&at(x,y+r)===code;
  const px=Math.floor(cx),py=Math.floor(cy);
  if(at(px,py)===code&&safe(px,py,1))return pos;
  let best=Infinity,found=null;
  for(let y=0;y<height;y++){
   const dy=(y+.5-cy)**2;
   if(dy>best)continue;
   for(let x=0,off=4*(height-1-y)*width;x<width;x++,off+=4){
    if(data[off]!==code)continue;
    const d=dy+(x+.5-cx)**2;
    if(d>=best)continue;
    const score=d+(safe(x,y,3)&&safe(x,y,1)?0:safe(x,y,1)?72:540);
    if(score>=best)continue;
    best=score;
    found={x:(x+.5)/sx,y:(y+.5)/sy};
   }
  }
  return found;
 }
 const points=new Map();
 function lookup(w,h,identity){
  if(!active)return null;
  const key=[w,h,identity,...cam.matrixWorld.elements,...cam.projectionMatrix.elements].join(',');
  if(key!==cache){
   try{read(w,h)}catch{
    active=false;target.dispose();
    for(const mat of materials.values())mat.dispose();
    return null;
   }
   cache=key;points.clear();
  }
  return (id,p)=>{
   const k=id+'@'+p.x+','+p.y;
   if(!points.has(k))points.set(k,exposed(id,p));
   return points.get(k);
  };
 }
 return {add,lookup};
}
