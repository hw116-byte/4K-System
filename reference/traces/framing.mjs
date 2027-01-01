// Project the entire mesh instead of framing empty corners of a bounding box.
// Wall vertices duplicate the broad faces and need not be visited a second time.
export function framing(model,view,right,up,center){
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 function project(x,y,z){
  const u=right.x*x+right.y*y+right.z*z,v=up.x*x+up.y*y+up.z*z;
  minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,v);maxY=Math.max(maxY,v);
 }
 for(const row of view.rows){
  const geom=model.layers.get(row.layer).geometry.attributes.position.array;
  const y=model.height(row.layer),n=3*row.count*(model.actual?2:1);
  for(let i=0;i<n;i+=3)project(geom[i],y+geom[i+1],geom[i+2]);
 }
 for(const item of model.barrels.values()){
  const geom=item.geometry.attributes.position.array;
  for(let i=0;i<geom.length;i+=3)project(geom[i],item.position.y+geom[i+1]*item.scale.y,geom[i+2]);
 }
 center.addScaledVector(right,.5*(maxX+minX)-center.dot(right));
 center.addScaledVector(up,.5*(maxY+minY)-center.dot(up));
 return [maxX-minX,maxY-minY];
}
// Sample the projected surfaces to keep annotation chips off the copper.
// Labels are screen-space only. They never change a CAD location or extent.
export function coverage(model,view,cam,width,height){
 const m=cam.matrixWorldInverse.elements,scale=width*cam.zoom/(cam.right-cam.left);
 const W=64,H=Math.max(24,Math.min(96,Math.round(height/width*W)));
 const cells=new Uint8Array(W*H);
 function mask(x,y,z){
  const c=Math.floor(W*(.5+scale/width*(m[0]*x+m[4]*y+m[8]*z+m[12])));
  const r=Math.floor(H*(.5-scale/height*(m[1]*x+m[5]*y+m[9]*z+m[13])));
  if(c>=0&&r>=0&&c<W&&r<H)cells[c+r*W]=1;
 }
 for(const row of view.rows){
  const {xy,count}=row,level=model.height(row.layer),step=Math.max(1,Math.floor(count/230))*2;
  for(let i=0;i<xy.length;i+=step)mask(xy[i]/1e6-model.cx,level,xy[i+1]/1e6-model.cz);
  if(count<=3000){
   for(let i=0;i<row.triangles.length;i+=3){
    const a=2*row.triangles[i],b=2*row.triangles[i+1],c=2*row.triangles[i+2];
    mask((xy[a]+xy[b]+xy[c])/3e6-model.cx,level,(xy[a+1]+xy[b+1]+xy[c+1])/3e6-model.cz);
   }
  }
 }
 for(const item of model.barrels.values()){
  const {series}=item.userData;
  for(let i=0;i<series.length;i+=Math.max(1,Math.floor(series.length/120))){
   const h=series[i],x=h.x-model.cx,z=h.y-model.cz;
   for(let n=0;n<=18;n++)mask(x,item.position.y+item.scale.y*n/18,z);
  }
 }
 return (x,y,w,h)=>{
  const c0=Math.max(0,Math.floor((x-4)*W/width)),c1=Math.min(W-1,Math.floor((x+w+4)*W/width));
  const r0=Math.max(0,Math.floor((y-3)*H/height)),r1=Math.min(H-1,Math.floor((y+h+3)*H/height));
  let hit=0;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)hit+=cells[c+r*W];
  return hit;
 };
}
