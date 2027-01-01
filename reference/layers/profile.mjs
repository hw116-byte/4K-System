// Intersect the original plot primitives with a line in board space.
// All distances in this module are in millimeters. Colors, pixels and camera
// transforms are not used to locate copper, openings or drill boundaries.
const EPS=1e-9;
const mm=v=>v/1e6;
const disjoint=(a,b)=>a[1]<b[0]-EPS;
export function union(input){
 const out=[];
 for(const [left,right]of input.sort((a,b)=>a[0]-b[0])){
  if(right<=left+EPS)continue;
  const last=out.at(-1);
  if(!last||disjoint(last,[left,right]))out.push([left,right]);
  else last[1]=Math.max(last[1],right);
 }
 return out;
}
export function intersect(a,b){
 const result=[];let i=0,j=0;
 while(i<a.length&&j<b.length){
  const from=Math.max(a[i][0],b[j][0]),to=Math.min(a[i][1],b[j][1]);
  if(to>from+EPS)result.push([from,to]);
  if(a[i][1]<b[j][1])i++;else j++;
 }
 return result;
}
export function subtract(a,b){
 const result=[];let j=0;
 for(const [l,r]of a){
  let x=l;
  while(j<b.length&&b[j][1]<x+EPS)j++;
  for(let k=j;k<b.length&&b[k][0]<r-EPS;k++){
   const [u,v]=b[k];
   if(u>x+EPS)result.push([x,u]);
   x=Math.max(x,v);
   if(x>=r-EPS)break;
  }
  if(x<r-EPS)result.push([x,r]);
 }
 return result;
}
export const on=(ranges,t)=>ranges.some(([a,b])=>t>=a-EPS&&t<=b+EPS);
function paired(events){
 events.sort((a,b)=>a-b);
 if(events.length%2)throw Error('Open boundary in the plot.');
 const ranges=[];
 for(let i=0;i<events.length;i+=2)if(events[i+1]>events[i]+EPS)ranges.push([events[i],events[i+1]]);
 return ranges;
}
function crossing(xs,u,v,x,y){
 // Half-open crossings keep a vertex on the line from counting twice.
 if((v>EPS)!==(y>EPS))xs.push(u+(x-u)*(-v)/(y-v));
}
export function cutter(a,b,clearance=0){
 const x0=mm(a.x),y0=mm(a.y),dx=mm(b.x-a.x),dy=mm(b.y-a.y);
 const length=Math.hypot(dx,dy);
 if(!(length>0&&Number.isFinite(length)))throw Error('Select two different positions.');
 const c=dx/length,s=dy/length;
 const side=dx<0||dx===0&&dy<0?-1:1;
 const normalX=-s*side,normalY=c*side;
 const margin=Math.max(clearance,Math.min(1.5,Math.max(.20,length*.095)));
 const start=-margin,end=length+margin;
 const segment=[[start,end]];
 const local=(x,y)=>[(x-x0)*c+(y-y0)*s,(x-x0)*normalX+(y-y0)*normalY];
 const point=t=>[x0+t*c,y0+t*s];
 function round(list,x,y,r){
  const q=r*r-y*y;
  if(q<=0||x+r<start||x-r>end)return;
  const d=Math.sqrt(q);
  list.push([x-d,x+d]);
 }
 function stroke(list,x0,y0,x1,y1,r){
  if(Math.min(y0,y1)>r||Math.max(y0,y1)<-r||Math.max(x0,x1)+r<start||Math.min(x0,x1)-r>end)return;
  round(list,x0,y0,r);round(list,x1,y1,r);
  const size=Math.hypot(x1-x0,y1-y0);
  if(size<EPS)return;
  // The rectangular body and two semicircular ends form the exact swept disk.
  const u=(y0-y1)*r/size,v=(x1-x0)*r/size;
  const es=[];
  crossing(es,x0+u,y0+v,x1+u,y1+v);
  crossing(es,x1+u,y1+v,x1-u,y1-v);
  crossing(es,x1-u,y1-v,x0-u,y0-v);
  crossing(es,x0-u,y0-v,x0+u,y0+v);
  if(es.length)list.push(...paired(es));
 }
 function drawPath(values,flags,width,list){
  if(typeof values!=='string'){
   if(!(flags&1)||width||values.length!==3)throw Error('Unexpected circular stroke.');
   const [x,y]=local(values[0],values[1]);round(list,x,y,values[2]);return;
  }
  // The V5 copper and mask packets contain only straight M/L/Z subpaths,
  // explicit circles and round strokes. Fail closed on a new primitive.
  if(!values.startsWith('M')||values.includes('A')||values.includes('M',1))throw Error('This drawing contains a different path type.');
  const pair=/[+-]?(?:\d+\.?\d*|\.\d+)/g;
  const filled=!!(flags&1),closed=filled||values.endsWith('Z');
  if(filled&&!(flags&4))throw Error('Unexpected polygon fill rule.');
  const events=[];
  let first=true,fx,fy,lastX,lastY;
  for(let token=pair.exec(values);token;token=pair.exec(values)){
   const yToken=pair.exec(values);if(!yToken)throw Error('An XY pair is incomplete.');
   const x=+token[0]-x0,y=+yToken[0]-y0;
   const u=c*x+s*y,v=normalX*x+normalY*y;
   if(first){fx=u;fy=v;first=false}
   else{
    if(filled)crossing(events,lastX,lastY,u,v);
    if(width>0)stroke(list,lastX,lastY,u,v,width*.5);
   }
   lastX=u;lastY=v;
  }
  if(!first&&closed){
   if(filled)crossing(events,lastX,lastY,fx,fy);
   if(width>0)stroke(list,lastX,lastY,fx,fy,width*.5);
  }
  if(events.length)for(const range of paired(events))list.push(range);
 }
 function film(shapes){
  let bands=[],clear=false,block=[];
  const apply=()=>{
   if(!block.length)return;
   const merged=intersect(union(block),segment);
   bands=clear?subtract(bands,merged):union(bands.concat(merged));
   block=[];
  };
  for(const [flags,width,commands]of shapes){
   const cut=!!(flags&2);
   if(cut!==clear){apply();clear=cut}
   for(const command of commands)drawPath(command,flags,width,block);
  }
  apply();return bands;
 }
 function outline(polygons){
  const events=[];
  for(const group of polygons)for(const path of group){
   let [u,v]=local(mm(path.at(-2)),mm(path.at(-1)));
   for(let j=0;j<path.length;j+=2){
    const [x,y]=local(mm(path[j]),mm(path[j+1]));
    crossing(events,u,v,x,y);u=x;v=y;
   }
  }
  return intersect(union(paired(events)),segment);
 }
 function holes(raw,n){
  const out=[];
  function add(list,d){
   if(!list.length)return;
   for(const [from,to]of intersect(union(list),segment))out.push({...d,from,to});
  }
  raw.vias.forEach((v,i)=>{
   const radius=mm(v[5])*.5,[x,y]=local(mm(v[1]),mm(v[2]));
   if(Math.abs(y)>=radius||x+radius<start||x-radius>end)return;
   const r=[];round(r,x,y,radius);
   add(r,{key:'v'+i,first:v[3],last:v[4],diameter:v[5],shape:v[6]});
  });
  raw.pads.forEach((p,i)=>{
   const w=mm(p[6]),h=mm(p[7]);if(!w||!h)return;
   const angle=-p[8]*Math.PI/180,axis=angle+(h>w?Math.PI/2:0);
   const arm=Math.abs(w-h)*.5,r=Math.min(w,h)*.5;
   const x=mm(p[3]),y=mm(p[4]),dx=arm*Math.cos(axis),dy=arm*Math.sin(axis);
   const list=[];
   stroke(list,...local(x-dx,y-dy),...local(x+dx,y+dy),r);
   add(list,{key:'p'+i,first:0,last:n-1,diameter:Math.min(p[6],p[7]),
     slot:arm?Math.max(p[6],p[7]):0,shape:p[5]===3?'Non-plated hole':'Plated hole'});
  });
  return out.sort((a,b)=>a.from-b.from||a.first-b.first);
 }
 return {start,end,length,segment,local,point,film,outline,holes};
}
export function layersOf(board){
 if(board.stack)return board.stack.layers;
 return [{kind:'mask',key:'F.Mask'},...board.copper.map(key=>({kind:'copper',key})),{kind:'mask',key:'B.Mask'}];
}
export async function profile(board,raw,a,b,art,progress=()=>{}){
 // Show the entire opening when the endpoint is a mounting hole or slot.
 const clearance=p=>{
  if(p.type!=='pad'&&p.type!=='via')return 0;
  const d=p.type==='pad'?Math.max(raw.pads[p.i][6],raw.pads[p.i][7]):raw.vias[p.i][5];
  return d?mm(d)*.6:0;
 };
 const line=cutter(a,b,Math.max(clearance(a),clearance(b)));
 const material=line.outline(board.outline);
 const holes=line.holes(raw,board.copper.length),layers=layersOf(board);
 const punches=layers.map(()=>[]);
 const copper=board.copper.map(key=>layers.findIndex(m=>m.key===key));
 for(const h of holes){
  for(let i=copper[h.first];i<=copper[h.last];i++)punches[i].push([h.from,h.to]);
 }
 const rows=[];
 let z=0,k=0;
 for(const [i,layer]of layers.entries()){
  const kind=layer.kind,pos=board.copper.indexOf(layer.key);
  const t=board.stack?mm(layer.t):1;
  const voids=union(punches[i]);
  const materialWithHoles=subtract(material,voids);
  let fill=materialWithHoles;
  if(kind==='mask'||kind==='copper'){
   const projected=line.film(await art(layer.key));
   fill=kind==='mask'?subtract(material,projected):intersect(materialWithHoles,projected);
   progress(++k,board.copper.length+2);
  }
  rows.push({...layer,pos,i,top:z,bottom:z+t,voids,fill,land:materialWithHoles});
  z+=t;
 }
 return {rows,holes,material,start:line.start,end:line.end,length:line.length,height:z,actual:!!board.stack};
}
