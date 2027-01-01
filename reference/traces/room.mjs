import * as T from 'three';
// A small depth atlas is built once per net or layer spacing, independent of
// camera motion. Each tile is an orthographic view of the same unmodified solid.
const sources=[
 new T.Vector3(-.30,1,.53),new T.Vector3(.46,1,-.35),
 new T.Vector3(.71,-.78,.61),new T.Vector3(-.72,-.75,-.53)
].map(n=>n.normalize());
const origins=[new T.Vector2(),new T.Vector2(.5,0),new T.Vector2(0,.5),new T.Vector2(.5,.5)];
export function lightUniforms(){
 return {
  roomMap:{value:null},roomEnabled:{value:0},roomTexel:{value:0},
  roomProjection:{value:Array.from({length:4},()=>new T.Matrix4())},
  roomSource:{value:sources},roomCorner:{value:origins}
 };
}
export function studio(renderer,scene){
 let buffer=null,enabled=renderer.capabilities.isWebGL2||renderer.extensions.has('WEBGL_depth_texture');
 const side=renderer.capabilities.maxTextureSize>=1536?768:384;
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,5);
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide});
 function make(){
  if(buffer)return;
  buffer=new T.WebGLRenderTarget(side*2,side*2,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,stencilBuffer:false});
  const tex=new T.DepthTexture(side*2,side*2,T.UnsignedIntType);
  tex.magFilter=tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;
  buffer.depthTexture=tex;
 }
 function shade(model,background){
  const total=model.objects.reduce((amount,m)=>amount+m.geometry.index.count/3,0);
  // Large pours retain interactive frame rates without an auxiliary depth pass.
  if(!enabled||total>350000)return false;
  const size=model.bounds(),r=Math.max(size.getSize(new T.Vector3()).length()*.53,.02);
  const center=size.getCenter(new T.Vector3());
  const current=renderer.getRenderTarget(),original=scene.overrideMaterial,auto=renderer.autoClear;
  const visible=background?.visible;
  try{
   make();
   if(background)background.visible=false;
   renderer.setRenderTarget(buffer);renderer.autoClear=false;
   renderer.clear();scene.overrideMaterial=depth;
   cam.left=cam.bottom=-r;cam.right=cam.top=r;
   cam.near=.8*r;cam.far=3.2*r;cam.updateProjectionMatrix();
   for(let i=0;i<sources.length;i++){
    cam.position.copy(center).addScaledVector(sources[i],2*r);
    cam.lookAt(center);cam.updateMatrixWorld();
    const tx=origins[i].x*side*2,ty=origins[i].y*side*2;
    buffer.viewport.set(tx,ty,side,side);renderer.setRenderTarget(buffer);
    renderer.render(scene,cam);
    for(const mesh of model.objects){
     const u=mesh.material.uniforms;
     u.roomProjection.value[i].multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
     u.roomMap.value=buffer.depthTexture;u.roomEnabled.value=1;u.roomTexel.value=1/side;
    }
   }
   return true;
  }catch{
   enabled=false;
   for(const mesh of model.objects)mesh.material.uniforms.roomEnabled.value=0;
   return false;
  }finally{
   scene.overrideMaterial=original;renderer.autoClear=auto;
   if(background)background.visible=visible;
   if(buffer)buffer.viewport.set(0,0,side*2,side*2);
   renderer.setRenderTarget(current);
  }
 }
 return {shade,dispose(){depth.dispose();buffer?.dispose()}};
}
