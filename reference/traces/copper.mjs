import * as T from 'three';
import {lightUniforms} from './room.mjs?v=5';

// X and Z follow the upper-left front datum. +Y points out of the front face.
// The face triangulation retains all apertures and disconnected islands.
// Vertices at vertical edges have independent normals from the broad faces.
function geometry(positions,normal,side,indices){
 const result=new T.BufferGeometry();
 result.setAttribute('position',new T.BufferAttribute(positions,3));
 result.setAttribute('normal',new T.BufferAttribute(normal,3,true));
 result.setAttribute('finish',new T.BufferAttribute(side,1));
 result.setIndex(new T.BufferAttribute(indices,1));
 result.computeBoundingBox();result.computeBoundingSphere();
 return result;
}
export function conductor(row,t,cx,cz){
 const {count:n,triangles,loops,xy}=row;
 const volume=t>0;
 const vertices=volume?4*n:n,indexCount=volume?2*triangles.length+6*n:triangles.length;
 const pos=new Float32Array(3*vertices),normal=new Int16Array(3*vertices);
 const side=new Float32Array(vertices);
 const ix=vertices>65535?new Uint32Array(indexCount):new Uint16Array(indexCount);
 for(let i=0;i<n;i++){
  const x=xy[2*i]/1e6-cx,z=xy[2*i+1]/1e6-cz;
  const k=3*i;
  pos[k]=x;pos[k+1]=.5*t;pos[k+2]=z;normal[k+1]=32767;
  if(!volume)continue;
  for(let j=1;j<=3;j++){
   const q=i+n*j,p=q*3;
   pos[p]=x;pos[p+1]=j===2?t*.5:-t*.5;pos[p+2]=z;
   if(j===1)normal[p+1]=-32767;
   side[q]=j===1?0:j===2?2:1;
  }
 }
 let e=0;
 for(let i=0;i<triangles.length;i+=3){
  const a=triangles[i],b=triangles[i+1],c=triangles[i+2];
  ix[e++]=a;ix[e++]=c;ix[e++]=b;
  if(volume){ix[e++]=n+a;ix[e++]=n+b;ix[e++]=n+c}
 }
 if(volume){
  let offset=0;
  for(const len of loops){
   const end=offset+Math.abs(len);
   for(let i=offset;i<end;i++){
    const j=i+1<end?i+1:offset,prev=i===offset?end-1:i-1;
    const ax=xy[2*i]-xy[2*prev],az=xy[2*i+1]-xy[2*prev+1];
    const bx=xy[2*j]-xy[2*i],bz=xy[2*j+1]-xy[2*i+1];
    const a=Math.hypot(ax,az),b=Math.hypot(bx,bz);
    const dx=az/a+bz/b,dz=-ax/a-bx/b;
    const mag=Math.hypot(dx,dz);
    const u=2*n+i,v=2*n+j;
    // Smooth circular rims, leave corners on straight segments sharp.
    if(mag>1.89){
     normal[3*u]=normal[3*(u+n)]=Math.round(dx/mag*32767);
     normal[3*u+2]=normal[3*(u+n)+2]=Math.round(dz/mag*32767);
    }
    ix[e++]=u;ix[e++]=v;ix[e++]=v+n;ix[e++]=v+n;ix[e++]=u+n;ix[e++]=u;
   }
   offset=end;
  }
 }
 if(e!==indexCount)throw Error('Incomplete copper surface.');
 return geometry(pos,normal,side,ix);
}
// Open cylinders and slots at nominal drill dimensions. The skins have no
// wall thickness. No material or taper is inferred from the annular ring.
export function aperture(hole,cx=0,cz=0){
 const {w,h,x,y,angle}=hole;
 const r=.5*Math.min(w,h),a=.5*Math.abs(w-h);
 const phi=(-angle+(h>w?90:0))*Math.PI/180;
 const c=Math.cos(phi),s=Math.sin(phi),result=[];
 const n=Math.max(12,Math.ceil(Math.PI/(4*Math.acos(1-Math.min(.125,.00025/r)))));
 for(let half=0;half<2;half++){
  const d=half?-a:a;
  for(let i=0;i<2*n+(a?1:0);i++){
   const theta=-Math.PI/2+Math.PI*(half+i/(2*n));
   const nx=Math.cos(theta+phi),nz=Math.sin(theta+phi);
   result.push([x-cx+c*d+nx*r,y-cz+s*d+nz*r,nx,nz]);
  }
 }
 return result;
}
function sleeves(holes,cx,cz){
 const contours=holes.map(h=>aperture(h,cx,cz));
 const size=contours.reduce((a,b)=>a+b.length,0);
 const pos=new Float32Array(size*6),normal=new Int16Array(size*6),side=new Float32Array(2*size);
 const idx=size*2>65535?new Uint32Array(6*size):new Uint16Array(6*size);
 const ends=[],ids=new Uint16Array(2*size);
 let off=0,k=0;
 for(const loop of contours){
  const end=off+loop.length;
  for(let i=off;i<end;i++){
   const j=i+1===end?off:i+1;
   const [x,z,nx,nz]=loop[i-off];
   const a=i*3,b=(i+size)*3;
   pos[a]=x;pos[a+1]=1;pos[a+2]=z;pos[b]=x;pos[b+2]=z;
   normal[a]=normal[b]=Math.round(nx*32767);
   normal[a+2]=normal[b+2]=Math.round(nz*32767);
   side[i]=4;side[i+size]=3;
   ids[i]=ids[i+size]=ends.length+1;
   idx[k++]=i;idx[k++]=j;idx[k++]=j+size;idx[k++]=j+size;idx[k++]=i+size;idx[k++]=i;
  }
  off=end;ends.push(k/3);
 }
 const mesh=geometry(pos,normal,side,idx);
 mesh.setAttribute('drillId',new T.BufferAttribute(ids,1));
 return {mesh,ends};
}
const vertex=`
attribute float finish;
#ifdef HOLES
attribute float drillId;
varying float bore;
#endif
varying float surface;
varying vec3 facing;
varying vec3 p;
varying vec3 base;
void main(){
 vec4 real=modelMatrix*vec4(position,1.);
 vec4 view=viewMatrix*real;
 base=real.xyz;
 facing=normalMatrix*normal;
 surface=finish;
 #ifdef HOLES
 bore=drillId;
 #endif
 p=view.xyz;
 gl_Position=projectionMatrix*view;
}`;
const fragment=`
varying vec3 p;
varying vec3 base;
varying vec3 facing;
varying float surface;
uniform float radius;
uniform float accent;
uniform float contrast;
#ifdef HOLES
varying float bore;
uniform float selected;
#endif
uniform float opacity;
uniform float ambient;
uniform float level;
uniform sampler2D roomMap;
uniform mat4 roomProjection[4];
uniform vec3 roomSource[4];
uniform vec2 roomCorner[4];
uniform float roomEnabled;
uniform float roomTexel;
float shade(vec2 uv,float receiver){
 float recorded=texture2D(roomMap,uv).r;
 float offset=receiver-recorded;
 return smoothstep(.0,roomTexel*1.5,offset)*(1.-smoothstep(.18,.62,offset));
}
float blocked(vec3 n){
 if(roomEnabled<.5)return 0.;
 vec3 worldNormal=vec3(dot(n,viewMatrix[0].xyz),dot(n,viewMatrix[1].xyz),dot(n,viewMatrix[2].xyz));
 float amount=0.,sum=.09;
 for(int i=0;i<4;i++){
  float lit=max(0.,dot(worldNormal,roomSource[i]));
  if(lit<.035)continue;
  vec3 q=(roomProjection[i]*vec4(base,1.)).xyz*.5+.5;
  vec2 uv=roomCorner[i]+q.xy*.5;
  float bias=roomTexel*(.55+min(5.,1.15*sqrt(max(0.,1.-lit*lit))/lit));
  float z=q.z-bias;
  vec2 delta=vec2(roomTexel*.58,0.);
  float near=shade(uv,z)+shade(uv+delta,z)+shade(uv-delta,z)+shade(uv+delta.yx,z)+shade(uv-delta.yx,z);
  amount+=lit*near/5.;sum+=lit;
 }
 return min(1.,amount/sum);
}
float panel(float x,float middle,float width){
 float v=(x-middle)/width;
 return exp(-v*v);
}
void main(){
 vec3 g=normalize(cross(dFdx(p),dFdy(p)));
 vec3 n=length(facing)<.84?g:normalize(facing)*(gl_FrontFacing?1.:-1.);
 if(dot(n,g)<0.)n=-n;
 bool drill=surface>2.5;
 bool edge=surface>.5;
 vec3 position=base/max(.02,radius);
 vec3 v=normalize(vec3(-.17*position.x,-.12*position.y,1.));
 vec3 r=reflect(-v,n);
 // Broad photographic strip lights model the reflections of a satin finish.
 float u=r.x-.27*r.y+.18*position.z;
 float diff=.55*max(dot(n,normalize(vec3(-.3,.82,.56))),0.)
           +.35*max(dot(n,normalize(vec3(.66,-.14,.78))),0.);
 float broad=panel(u,-.42,.35)*(.58+.42*max(0.,r.y));
 float soft=panel(r.y+.2*r.x,.72,.29);
 float stripe=panel(u,.50,.135)+.68*panel(u,-.82,.12);
 float top=panel(position.x-.24*position.z+.15*position.y,-.22,.46);
 float sideThin=panel(r.x-.12*r.z,.09,.043);
 float gloss=clamp(.29*broad+.19*soft+.40*stripe+.15*sideThin,0.,1.);
 float bright=.29+.45*diff+.13*top+.06*ambient;
 vec3 dark=vec3(.196,.058,.022);
 vec3 warm=vec3(1.,.571,.312);
 vec3 white=vec3(1.,.92,.822);
 if(drill){
  dark=vec3(.199,.080,.042);
  warm=vec3(.882,.492,.262);
  white=vec3(1.,.858,.658);
  float y=surface-3.;
  bright*=.81+.17*smoothstep(0.,.17,min(y,1.-y));
  gloss=gloss*1.13+.14*panel(r.x,-.31,.085);
 }else if(edge){
  float y=surface-1.;
  bright*=.84;
  gloss+=.17*panel(y,.94,.08)+.10*panel(y,.02,.12);
 }else{
  float ramp=position.x-.49*position.z+.13*position.y;
  bright+=.08*panel(position.z+.26*position.x,.25,.25)-.17*smoothstep(-.2,.65,ramp);
  gloss=gloss*.82+.37*panel(ramp,-.21,.105)+.18*panel(ramp,.46,.085);
 }
 bool blue=accent>.5;
 #ifdef HOLES
 blue=blue||abs(bore-selected)<.25;
 #endif
 if(blue){dark=vec3(.005,.064,.207);warm=vec3(.022,.485,.976);white=vec3(.72,.918,1.);}
 vec3 metal=mix(dark,warm,clamp(bright,0.,1.));
 metal=mix(metal,white,clamp(gloss+.08*level,0.,.86));
 float rim=pow(1.-abs(clamp(n.z,-1.,1.)),5.);
 metal=mix(metal,white,.22*rim);
 float occlusion=blocked(n);
 metal*=1.-vec3(.30,.43,.50)*occlusion;
 // Preserve the exact surface silhouette, including at subpixel widths.
 metal=mix(metal,metal*(blue?vec3(.25,.61,.83):vec3(.52,.33,.26)),contrast);
 gl_FragColor=vec4(metal,opacity);
}`;
function finish(radius,ambient,level){
 return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,uniforms:{
  radius:{value:radius},ambient:{value:ambient},level:{value:level},opacity:{value:1},accent:{value:0},
  contrast:{value:0},selected:{value:0},...lightUniforms()
 }});
}
function visibility(m,active,dull){
 const mat=m.material;
 mat.uniforms.accent.value=active?1:0;
 mat.uniforms.opacity.value=dull?.134:1;
 if(mat.transparent!==dull){mat.transparent=dull;mat.depthWrite=!dull;mat.needsUpdate=true}
 m.renderOrder=dull?3:1;
}
export function metalwork(view){
 const {rows,box,counts,holes,board}=view;
 const cx=.5*(box[0]+box[2]),cz=.5*(box[1]+box[3]);
 const actual=!!board.stack;
 const root=new T.Group();
 const layers=new Map(),barrels=new Map();
 const length=Math.max(box[2]-box[0],box[3]-box[1],.05);
 const first=Math.min(rows[0].layer,...holes.map(h=>h.first)),last=Math.max(rows.at(-1).layer,...holes.map(h=>h.last));
 const depth=actual?counts[last].end-counts[first].top:0;
 const extent=Math.max(length,depth);
 const middle=(first+last)*.5,zMid=actual?(counts[first].top+counts[last].end)*.5:0;
 const y=new Array(counts.length);
 const objects=[];
 for(const row of rows){
  const i=row.layer,t=counts[i].t;
  const geo=conductor(row,t,cx,cz);
  const src=finish(extent,.72,1-i/(counts.length-1));
  const body=new T.Mesh(geo,src);
  body.userData={kind:'plane',i};layers.set(i,body);
  root.add(body);objects.push(body);
 }
 const groups=new Map();
 for(const h of holes){
  const key=h.first+':'+h.last;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(h);
 }
 for(const [key,series]of groups){
  const {mesh,ends}=sleeves(series,cx,cz);
  const material=finish(extent,.6,.5);material.polygonOffset=true;material.polygonOffsetFactor=1;material.polygonOffsetUnits=1;
  material.defines={HOLES:1};
  const item=new T.Mesh(mesh,material);
  const {first,last}=series[0];
  item.userData={kind:'bores',series,ends,first,last};
  barrels.set(key,item);root.add(item);objects.push(item);
 }
 function gap(space){
  if(first===last)return 0;
  if(!actual)return (.24+.012*space)*extent/(last-first);
  return extent*.015*space/(last-first);
 }
 function separate(space){
  const d=gap(space);
  for(const c of counts)y[c.i]=zMid-(c.mid||0)+(middle-c.i)*d;
  for(const [i,item]of layers)item.position.y=y[i];
  for(const obj of barrels.values()){
   const {first,last}=obj.userData;
   const a=y[first]+counts[first].t*.5,b=y[last]-counts[last].t*.5;
   obj.position.y=b;obj.scale.y=Math.max(.000001,a-b);obj.visible=a>b;
  }
  root.updateMatrixWorld(true);
 }
 function height(i,side=0){return y[i]+counts[i].t*side*.5}
 function bounds(full=false){
  const lo=full?[0,0]:box.slice(0,2),hi=full?board.size.map(n=>n/1e6):box.slice(2);
  return new T.Box3(new T.Vector3(lo[0]-cx,height(last,-1),lo[1]-cz),new T.Vector3(hi[0]-cx,height(first,1),hi[1]-cz));
 }
 function position(target){
  if(target.kind==='pad'){
   const i=target.layer;
   return new T.Vector3(target.x-cx,height(i,i===counts.length-1?-1:1),target.y-cz);
  }
  return new T.Vector3(target.x-cx,(y[target.first]+y[target.last])*.5,target.y-cz);
 }
 function highlight(active,pick,onBoard=false){
  const isVia=pick?.kind==='via',selected=active!=null;
  for(const [i,item]of layers){
   const focus=isVia?i>=pick.first&&i<=pick.last:selected?active===i:false;
   visibility(item,(!isVia&&focus)||onBoard,(isVia||selected)&&!focus);
  }
  for(const obj of barrels.values()){
   const {first,last,series}=obj.userData;
   const focus=isVia?first===pick.first&&last===pick.last:selected&&active>=first&&active<=last;
   obj.material.uniforms.selected.value=isVia&&focus?1+series.findIndex(s=>s.key===pick.key):0;
   visibility(obj,onBoard,(isVia||selected)&&!focus);
  }
 }
 const fine=counts.filter(c=>!c.fills).flatMap(c=>[...c.widths]);
 const narrowest=fine.length&&view.pads.length<100?Math.min(...fine):Infinity;
 function exposure(pxPerMm,onBoard){
  const width=narrowest*pxPerMm;
  const contrast=Math.max(onBoard?.65:0,Math.min(1,(2.7-width)*.63));
  for(const item of objects)item.material.uniforms.contrast.value=contrast;
 }
 function dispose(){for(const item of objects){item.geometry.dispose();item.material.dispose()}root.clear()}
 separate(0);
 return {root,cx,cz,first,last,depth,extent,actual,layers,barrels,objects,position,height,bounds,gap,separate,highlight,exposure,dispose};
}
