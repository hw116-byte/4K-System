// Source coordinates are millimetres for KiCad plots and integer nanometres for CAD objects.
export const mm=nm=>nm/1e6;
export function cleanNum(n,digits=5){
 return Number(n.toFixed(digits)).toString();
}
export function prettySize(pair){return pair.map(v=>cleanNum(mm(v))).join(' × ')+' mm'}
export function number(x){return x.toLocaleString('en-US')}
export async function jsonFile(path,signal){
 const req=await fetch(new URL(path,import.meta.url),{signal});
 if(!req.ok)throw new Error('The board file could not be opened.');
 return await req.json();
}
export async function packet(name,signal){
 if(!/^[a-f0-9]{20}\.bin$/.test(name))throw Error('Unknown drawing file.');
 const reply=await fetch(new URL('art/'+name,import.meta.url),{signal});
 if(!reply.ok)throw Error('The layer file could not be opened.');
 const raw=await reply.arrayBuffer(),a=new Uint8Array(raw,0,2);
 if(a[0]===31&&a[1]===139){
  if(!globalThis.DecompressionStream)throw Error('This browser cannot unpack the drawings. Use the native layout link below.');
  // A Blob stream can start a second, page-bound URL load in WebKit.
  // Pipe the bytes directly so navigation never strands a blob request.
  const stream=new Response(raw).body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
 }
 return JSON.parse(new TextDecoder().decode(raw));
}
export function createCache(info){
 const promises=new Map(),vectors=new Map(),controller=new AbortController();
 let closed=false;
 const fetchOnce=key=>{
  if(!promises.has(key))promises.set(key,packet(key,controller.signal).catch(err=>{promises.delete(key);throw err}));
  return promises.get(key);
 };
 async function drawing(shape){
  if(vectors.has(shape))return vectors.get(shape);
  const obj=await fetchOnce(info.artwork[shape]);
  if(closed)throw new DOMException('Closed','AbortError');
  if(!vectors.has(shape))vectors.set(shape,compile(obj[shape]));
  return vectors.get(shape);
 }
 return {drawing,native:async()=>{
  const raw=await fetchOnce(info.native);
  if(raw.sha256!==info.sha256)throw Error('The layout revision and contact data differ.');
  return raw;
 },zones:()=>info.fill?fetchOnce(info.fill):Promise.resolve([]),
 close(){closed=true;controller.abort();promises.clear();vectors.clear()}};
}
export function outlinePath(loops){
 const p=new Path2D();
 for(const members of loops)for(const xy of members){
  if(!xy.length)continue;
  p.moveTo(mm(xy[0]),mm(xy[1]));
  for(let k=2;k<xy.length;k+=2)p.lineTo(mm(xy[k]),mm(xy[k+1]));
  p.closePath();
 }
 return p;
}
export function physicalOutline(board){
 const p=outlinePath(board.outline);
 // KiCad plots non-plated registration holes as black marks. For the copper
 // material view remove them on every layer, exactly at the drill centres.
 for(const [x,y,diameter]of board.holes||[]){
  const r=mm(diameter)/2;p.moveTo(mm(x)+r,mm(y));p.arc(mm(x),mm(y),r,0,2*Math.PI);p.closePath();
 }
 return p;
}
export function compile(groups){
 if(!Array.isArray(groups))throw Error('This drawing is missing.');
 return groups.map(([flags,width,shapes])=>{
  const stroke=width>0,fill=!!(flags&1),cut=!!(flags&2),rule=flags&4?'evenodd':'nonzero';
  const paths=[];
  for(const command of shapes){
   if(typeof command==='string'){
    // KiCad paints strokes separately. Combining adjacent paths changes the
    // weight of small characters and the appearance of intersecting traces.
    paths.push(new Path2D(command));
   }else{
    const [x,y,r]=command;
    const circle=new Path2D();
    circle.arc(x,y,r,0,2*Math.PI);paths.push(circle);
   }
  }
  return {stroke,fill,cut,rule,width,paths};
 });
}
export function paint(ctx,shapes,ink='#000',paper=null){
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(const style of shapes){
  const {cut,fill,stroke,rule,width,paths}=style;
  ctx.globalCompositeOperation=cut&&!paper?'destination-out':'source-over';
  ctx.strokeStyle=ctx.fillStyle=cut?(paper||'#000'):ink;
  if(stroke)ctx.lineWidth=width;
  for(const path of paths){
   if(fill)ctx.fill(path,rule);
   if(stroke)ctx.stroke(path);
  }
 }
 ctx.restore();
}
export function plane(w,h,scale){
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
 // WebKit's accelerated path batches can leave construction lines between
 // disconnected objects. Keep CAD rasterization on a consistent 2D backing.
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)throw Error('The graphics context is unavailable.');
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 return {canvas,ctx};
}
export function pathExtent(points){
 const bounds=[Infinity,Infinity,-Infinity,-Infinity];
 for(let i=0;i<points.length;i+=2){
  bounds[0]=Math.min(bounds[0],points[i]);bounds[2]=Math.max(bounds[2],points[i]);
  bounds[1]=Math.min(bounds[1],points[i+1]);bounds[3]=Math.max(bounds[3],points[i+1]);
 }
 return bounds;
}
