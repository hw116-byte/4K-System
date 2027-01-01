// Scale the design and the recorded stack together for the studio camera.
// Opening the stack adds illustrative spacing between adjacent sheets. Layouts
// with only an ordering use zero-depth drawings, without inferring thickness.
const vertexSource = '#version 300 es\n'+`
precision highp float;
layout(location=0) in vec4 vertex;
uniform mat3 basis;
uniform vec2 wh;
uniform vec3 translation;
uniform float thickness;
uniform vec4 frame;
out vec2 st;
out vec3 point;
out float rim;
void main(){
 vec3 p=vec3(vertex.x,vertex.y*thickness,vertex.z)+translation;
 vec3 view=basis*p;
 float d=1.-view.z/136.;
 vec2 v=(view.xy-frame.xy*d)*frame.zw;
 gl_Position=vec4(v,-view.z/65.,d);
 point=p;st=vertex.xz/wh+.5;rim=vertex.w;
}
`;
const fragmentSource = '#version 300 es\n'+`
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray pattern;
uniform vec3 eye;
uniform vec3 upperPlane;
uniform vec2 wh;
uniform float ink;
uniform float number;
uniform float above;
uniform float focus;
uniform float timeOpen;
uniform float paper;
in vec2 st;
in vec3 point;
in float rim;
out vec4 color;
float pulse(float x,float w){return exp(-pow(abs(x)/w,2.));}
float sampleLayer(vec2 uv,float layer){return texture(pattern,vec3(uv,layer)).r;}
void main(){
 vec2 uv=clamp(st,.00015,.99985);
 float cu=sampleLayer(uv,number);
 // Sample the actual mask texel used by picking. Averaging the mask at
 // shallow angles can obscure a narrow drill opening.
 ivec2 cell=ivec2(uv*vec2(textureSize(pattern,0).xy));
 if(rim<.5 && texelFetch(pattern,ivec3(cell,int(paper)),0).r<.5)discard;
 float x=dot(point,vec3(.078,.011,.006));
 float z=point.z*.068;
 // A soft key, an oblique light strip and a low amber reflection.
 float f=x+eye.x*.76-.46*z+.25;
 float broad=pulse(f,.51);
 float stripe=pulse(f-.032,.123);
 float glint=pulse(x+eye.x*1.63-.12,.255);
 float side=pulse(x+.66*z-.51,.54);
 // Approximate the penumbra of the sheet immediately above. Its position
 // changes with selection, so a lifted plane naturally lets more light in.
 float gap=max(.037,upperPlane.y);
 vec2 reach=(uv-.5)*wh-upperPlane.xz+eye.xz*.36*gap;
 vec2 bounds=(.5*wh-abs(reach))/gap;
 float openSky=1.-smoothstep(-.42,1.87,min(bounds.x,bounds.y));
 vec2 shadowUV=reach/wh+.5;
 vec2 texels=vec2(textureSize(pattern,0).xy);
 float level=max(0.,log2(.21*gap*max(texels.x/wh.x,texels.y/wh.y)));
 float overhang=textureLod(pattern,vec3(clamp(shadowUV,0.,1.),paper),level).r;
 float shelter=mix(1.,.064+.88*openSky,above*overhang);
 vec3 trace=vec3(.518,.128,.05)*(.72+.23*z)+vec3(.651,.306,.156)*broad;
 trace+=vec3(.595,.496,.37)*stripe+vec3(.314,.127,.053)*side;
 trace+=vec3(.131,.068,.036)*glint;
 vec3 ground=vec3(.006,.012,.016)+vec3(.021,.023,.028)*broad+vec3(.037,.04,.043)*stripe;
 float distanceToBorder=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
 float edge=1.-smoothstep(0.,.0027,distanceToBorder);
 vec3 face=mix(ground,trace,cu);
 face=mix(face,vec3(.59,.207,.048)+broad*vec3(.46,.39,.275),edge*.86);
 if(rim>.5)face=vec3(.42,.132,.041)+glint*vec3(.64,.4,.12);
 vec3 lit=face*shelter*ink+vec3(.035,.022,.01)*focus;
 lit+=edge*vec3(.24,.122,.058)*ink*(.35+.65*side);
 lit*=.94+.06*timeOpen;
 // Smooth shoulder into white so finely packed traces keep their contrast.
 lit=lit/(1.+.23*lit);
 vec3 srgb=1.055*pow(max(vec3(.0),lit),vec3(1./2.4))-.055;
 color=vec4(max(srgb,vec3(0.)),1.);
}
`;
function shader(gl,type,source){
 const value=gl.createShader(type);
 gl.shaderSource(value,source);gl.compileShader(value);
 if(!gl.getShaderParameter(value,gl.COMPILE_STATUS)){
  const msg=gl.getShaderInfoLog(value);gl.deleteShader(value);throw Error(msg);
 }
 return value;
}
function dataTexture(gl,image,d){
 const {nx,ny,cols,rows,amount}=d;
 if(image.naturalWidth!==nx*cols||image.naturalHeight!==ny*rows)throw Error('Unexpected plate size');
 const tex=gl.createTexture(),shape=document.createElement('canvas');
 const channels=amount.length+1;
 gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(Math.max(nx,ny)))+1,gl.R8,nx,ny,channels);
 shape.width=nx;shape.height=ny;
 const c=shape.getContext('2d',{willReadFrequently:true});
 const line=new Uint8Array(nx*ny);
 for(let tile=0;tile<Math.ceil(channels/3);tile++){
  c.drawImage(image,tile%cols*nx,Math.floor(tile/cols)*ny,nx,ny,0,0,nx,ny);
  const pixels=c.getImageData(0,0,nx,ny).data;
  for(let j=0;j<3;j++){
   const layer=tile*3+j;if(layer>=channels)break;
   for(let k=j,u=0;k<pixels.length;k+=4,u++)line[u]=pixels[k];
   gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,nx,ny,1,gl.RED,gl.UNSIGNED_BYTE,line);
  }
 }
 shape.width=shape.height=0;
 const param=(key,val)=>gl.texParameteri(gl.TEXTURE_2D_ARRAY,key,val);
 param(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);param(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const ext=gl.getExtension('EXT_texture_filter_anisotropic');
 if(ext)gl.texParameterf(gl.TEXTURE_2D_ARRAY,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
 if(gl.getError()!==gl.NO_ERROR)throw Error('The copper material could not be opened.');
 // The final channel is the physical outline including holes. A compact
 // coverage mask lets a click pass through a cut-out to a lower sheet.
 const footprint=new Uint8Array(Math.ceil(line.length/8));
 for(let k=0;k<line.length;k++)if(line[k]>=128)footprint[k>>3]|=1<<(k&7);
 return {tex,footprint};
}
function board(d){
 const [w,h]=d.mm.map(v=>v/2),values=[];
 function slab(p,q,r,s){
  for(const a of [p,q,r,p,r,s])values.push(...a);
 }
 for(const y of [-.5,.5])slab([-w,y,-h,0],[w,y,-h,0],[w,y,h,0],[-w,y,h,0]);
 const point=(xy,k,y)=>[xy[k]-w,y,xy[k+1]-h,1];
 for(const loop of d.outline)for(let k=0;k<loop.length;k+=2){
  const j=(k+2)%loop.length;
  slab(point(loop,k,.5),point(loop,j,.5),point(loop,j,-.5),point(loop,k,-.5));
 }
 return new Float32Array(values);
}
const rad=a=>Math.PI*a/180;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function camera(az,el){
 const c=Math.cos(rad(az)),s=Math.sin(rad(az)),u=Math.cos(rad(el)),v=Math.sin(rad(el));
 const right=[c,0,-s],up=[-s*v,u,-c*v],eye=[s*u,v,c*u];
 return {right,up,eye,basis:[c,up[0],eye[0],0,u,v,-s,up[2],eye[2]]};
}
function cameraPoint([x,y,z],cam){
 const p=[x,y,z],div=1-dot(p,cam.eye)/136;
 return [dot(p,cam.right)/div,dot(p,cam.up)/div];
}
function normalize(src){
 const unit=22.368096/Math.max(...src.mm);
 const scale=mm=>mm*unit;
 return {...src,mm:src.mm.map(scale),outline:src.outline.map(loop=>loop.map(scale)),
  amount:src.amount.map(([key,thickness,y])=>[key,scale(thickness??0),scale(y??0)])};
}
export function makeFoils(canvas,spec,image){
 const d=normalize(spec);
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL is unavailable');
 const program=gl.createProgram(),shaders=[];
 for(const [kind,body]of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
  const s=shader(gl,kind,body);shaders.push(s);gl.attachShader(program,s);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 for(const s of shaders)gl.deleteShader(s);
 gl.useProgram(program);
 const loc=name=>gl.getUniformLocation(program,name),u=Object.fromEntries('wh basis translation thickness frame eye ink number above focus timeOpen paper pattern upperPlane'.split(' ').map(k=>[k,loc(k)]));
 const vertices=board(d),buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
 const {tex,footprint}=dataTexture(gl,image,d);
 gl.uniform1i(u.pattern,0);gl.uniform2fv(u.wh,d.mm);gl.uniform1f(u.paper,d.amount.length);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.clearColor(0,0,0,0);
 const n=d.amount.length,weights=new Float32Array(n);
 const pitch=1.67*Math.pow(9/(n-1),.75);
 const narrow=clamp((d.mm[1]/d.mm[0]-1)*.65,0,1);
 const azimuth=-24-38*narrow,elevation=22.5+6*narrow;
 let scene=null,selected=-1,frame=0,start=0,initial=null,enabled=true,manual=null;
 let state=cameraState(),size=[0,0];
 function cameraState(){return {az:azimuth,el:elevation,open:1,weights:[...weights]}}
 function shape(s){
  const full=s.weights.reduce((v,c)=>v+c,0),gap=pitch*s.open,cam=camera(s.az,s.el);
  const plates=[];
  let l=1e8,r=-1e8,t=-1e8,b=1e8,top=full;
  for(const [j,[key,thickness,y]]of d.amount.entries()){
   const weight=s.weights[j],lower=top-weight;
   const before=full-top;
   // Retain physical ordering. An inspected plane opens a gap above and
   // below itself while neighbouring planes stay parallel to it.
   const dist=(.5*(n-1)-j)*gap*(1-.64*full)+y+4.46*(lower-before);
   const forward=weight*2.85-(before+lower)*1.67;
   const shift=[cam.eye[0]*forward,dist,cam.eye[2]*forward];
   for(const [x,z]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const p=cameraPoint([shift[0]+x*d.mm[0]/2,dist+thickness/2,shift[2]+z*d.mm[1]/2],cam);
    l=Math.min(l,p[0]);r=Math.max(r,p[0]);b=Math.min(b,p[1]);t=Math.max(t,p[1]);
   }
   const light=(.988-j*.035)*(1-.82*full)+weight*1.035;
   plates.push({key,thickness,weight,shift,light});top=lower;
  }
  const sx=(r+l)*.5,sy=(b+t)*.5;
  const scale=.925*Math.min(canvas.width/(r-l),canvas.height/(t-b));
  return {cam,plates,area:[sx,sy,scale*2/canvas.width,scale*2/canvas.height]};
 }
 function paint(){
  if(!enabled||!canvas.width||!canvas.height)return;
  scene=shape(state);
  const {cam,plates,area}=scene;
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix3fv(u.basis,false,cam.basis);gl.uniform3fv(u.eye,cam.eye);
  gl.uniform4fv(u.frame,area);gl.uniform1f(u.timeOpen,state.open);
  for(let j=n-1;j>=0;j--){
   const p=plates[j];
   gl.uniform3fv(u.translation,p.shift);gl.uniform1f(u.thickness,p.thickness);
   gl.uniform3fv(u.upperPlane,j?plates[j-1].shift.map((v,i)=>v-p.shift[i]):[0,0,0]);
   gl.uniform1f(u.ink,p.light);gl.uniform1f(u.above,j?1-p.weight:0);
   gl.uniform1f(u.number,j);gl.uniform1f(u.focus,p.weight);
   gl.drawArrays(gl.TRIANGLES,0,vertices.length/4);
  }
  canvas.dataset.drawing=selected<0?'stack':d.amount[selected][0];
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const f=Math.min(2.3,Math.max(1.5,devicePixelRatio||1),Math.sqrt(3.1e6/(w*h)));
  const x=Math.round(w*f),y=Math.round(h*f);
  if(x===size[0]&&y===size[1])return;
  size=[x,y];canvas.width=x;canvas.height=y;gl.viewport(0,0,x,y);paint();
 }
 function pick(x,y){
  if(!scene||!enabled)return -1;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return -1;
  const {cam,area:[cx,cy,xs,ys],plates}=scene;
  const a=cx+(2*(x-rect.left)/rect.width-1)/xs,b=cy+(1-2*(y-rect.top)/rect.height)/ys;
  // Invert the perspective projection in the vertex shader. The eye lies
  // above the whole assembly. A ray reaches the frontmost material first.
  const eye=cam.eye.map(v=>136*v);
  const dir=cam.right.map((v,i)=>v*a+cam.up[i]*b-eye[i]);
  for(let i=0;i<n;i++){
   const {shift,thickness}=plates[i];
   // At a shallow angle the distant lip of a drill may still be visible.
   for(let face=1;face>=(thickness?-1:1);face-=2){
    const t=(shift[1]+face*thickness/2-eye[1])/dir[1];
    const u=(eye[0]+t*dir[0]-shift[0])/d.mm[0]+.5;
    const v=(eye[2]+t*dir[2]-shift[2])/d.mm[1]+.5;
    if(u<0||u>=1||v<0||v>=1)continue;
    const k=Math.floor(v*d.ny)*d.nx+Math.floor(u*d.nx);
    if(footprint[k>>3]&(1<<(k&7)))return i;
   }
  }
  return -1;
 }
 function aim(index,animate=true,enter=false){
  selected=clamp(index,-1,n-1);cancelAnimationFrame(frame);frame=0;
  weights.fill(0);if(selected>=0)weights[selected]=1;
  const target=cameraState();
  if(selected>=0)target.el=29.8+5*narrow;
  if(manual)Object.assign(target,manual);
  if(!animate||!enabled){state=target;paint();return}
  if(enter){state.open=.045;state.az=-8-38*narrow;state.el=48}
  initial=state;start=performance.now();
  const tick=now=>{
   const t=clamp((now-start)/(enter?1160:640),0,1);
   const eased=t*t*(3-2*t),f=(a,b)=>a+(b-a)*eased;
   state={az:f(initial.az,target.az),el:f(initial.el,target.el),open:f(initial.open,target.open),weights:initial.weights.map((w,i)=>f(w,target.weights[i]))};
   paint();
   if(t<1)frame=requestAnimationFrame(tick);else frame=0;
  };
  frame=requestAnimationFrame(tick);
 }
 function turn(az,el){
  cancelAnimationFrame(frame);frame=0;
  state=cameraState();state.az=az;state.el=clamp(el,13,59);
  manual={az:state.az,el:state.el};
  paint();
 }
 function stop(){
  enabled=false;
  // Finish an interrupted reveal but keep a manually rotated pose.
  if(frame)aim(selected,false);
 }
 function resume(){enabled=true;resize();paint()}
 function dispose(){
  stop();gl.deleteTexture(tex);gl.deleteBuffer(buffer);gl.deleteProgram(program);
 }
 resize();
 return {aim,turn,pick,resize,stop,resume,dispose,resetPose:()=>{manual=null},pose:()=>[state.az,state.el]};
}
