import * as T from 'three';
const V=(...p)=>new T.Vector3(...p);

// Only the public, positioned CAD meshes are in the packets. XYZ uses float32
// throughout. Each physical instance owns its materials but shares mesh buffers.
export async function readPack(key,only=null){
 const request=await fetch(key);
 if(!request.ok)throw Error('Unable to load the 3D data for '+key);
 const bytes=await request.arrayBuffer();
 const signature=new Uint8Array(bytes,0,2);
 const raw=signature[0]===31 && signature[1]===139?
   await new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes;
 const n=new DataView(raw).getUint32(0,true),start=4+n;
 const entries=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)));
 const bank=new Map();
 for(const [id,finish,count,faces,p,ns,ix] of entries){
  if(only&&id!==only)continue;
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
 return [...bank];
}
export function lighting(scene,minRadius=4){
 scene.add(new T.HemisphereLight(0xf9fbff,0xe5eef8,1.09));
 function sun(x,y,z,color,power){
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l;
 }
 const key=sun(-55,90,36,0xfffcf6,2.36);
 const bounce=sun(41,-94,-33,0xfffdfa,2.38);
 sun(50,32,-65,0xe7f0ff,.91);
 sun(-18,-5,95,0xfffdfa,.58);
 // Both faces carry parts. Cache a shadow pass for each side when the
 // assembly changes. Rotation and zoom use the same maps.
 const lights=[key,bounce].map(light=>{
  scene.add(light.target);
  light.castShadow=true;
  const pixels=innerWidth<720?1024:light===key?2048:1536;
  light.shadow.mapSize.set(pixels,pixels);
  light.shadow.bias=-.00028;
  return [light,light.position.clone().normalize()];
 });
 return function(box){
  const c=box.getCenter(V()),s=Math.max(minRadius,box.getSize(V()).length()/2);
  for(const [light,dir] of lights){
   light.position.copy(c).addScaledVector(dir,s*3);
   light.target.position.copy(c);
   light.shadow.normalBias=s*.00075;
   Object.assign(light.shadow.camera,{near:s,far:s*5,left:-s,right:s,top:s,bottom:-s});
   light.shadow.camera.updateProjectionMatrix();
  }
 };
}
