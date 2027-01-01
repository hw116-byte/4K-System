// The XY coordinates are delta-coded nm. No inferred geometry, layer height
// or site-specific pin numbering is stored in the drawing packet.
import {createCache,jsonFile,mm} from '../layers/vectors.mjs?v=5';
import {getIndex} from '../layers/records.mjs?v=5';
export async function openBoard(key,signal){
 if(!/^[a-z0-9][a-z0-9-]*$/.test(key))throw Error('Unknown board.');
 const [board,config]=await Promise.all([jsonFile('data/'+key+'.json',signal),jsonFile('../traces/data/'+key+'.json',signal)]);
 if(config.key!==key||board.key!==key||config.sha256!==board.sha256)throw Error('The trace and the board belong to different revisions.');
 const cache=createCache(board);
 signal?.addEventListener('abort',()=>cache.close(),{once:true});
 try{
  const raw=await cache.native(),index=getIndex(board,raw);
  if(config.group.length!==raw.nets.length||raw.nets.some((v,i)=>!!v!==(config.group[i]>=0)))throw Error('The net list does not match the drawing.');
  const layers=depths(board),resident=new Map();
  async function load(id){
   const n=config.group[id],file=config.files[n];
   if(!file)throw Error('Select a named net.');
   if(!resident.has(n)){
    const job=fetchPacket(file,signal).then(r=>parse(r,board,config,n)).catch(e=>{resident.delete(n);throw e});
    resident.set(n,job);
   }
   const packet=await resident.get(n);
   if(resident.size>2)for(const i of resident.keys()){
    if(i!==n)resident.delete(i);
    if(resident.size<=2)break;
   }
   return packet.get(id);
  }
  return {board,raw,index,config,layers,load,cache,close(){resident.clear();cache.close()}};
 }catch(e){cache.close();throw e}
}
export function depths(board){
 let z=0;
 if(!board.stack)return board.copper.map((key,i)=>({i,key,top:null,t:0,mid:null,end:null}));
 const layers=[];
 for(const material of board.stack.layers){
  if(material.kind==='copper'){
   const i=layers.length;
   if(board.copper[i]!==material.key)throw Error('The saved layer order is inconsistent.');
   layers.push({i,key:material.key,top:mm(z),t:mm(material.t),mid:mm(z+.5*material.t),end:mm(z+material.t)});
  }
  z+=material.t;
 }
 if(layers.length!==board.copper.length)throw Error('The copper stack is incomplete.');
 return layers;
}
async function fetchPacket(file,signal){
 if(!/^[0-9a-f]{20}\.bin$/.test(file))throw Error('Invalid packet reference.');
 const res=await fetch(new URL('data/'+file,import.meta.url),{signal});
 if(!res.ok)throw Error('The copper drawing is unavailable.');
 const b=await res.arrayBuffer(),m=new Uint8Array(b,0,2);
 if(m[0]===31&&m[1]===139){
  if(!globalThis.DecompressionStream)throw Error('This browser cannot unpack the 3D data.');
  return new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }
 return b;
}
export function parse(buffer,board,config,bucket){
 const require=v=>{if(!v)throw Error('The copper drawing is incomplete. Reload to try again.')};
 const n=new DataView(buffer).getUint32(0,true);
 require(n%4===0&&n+4<buffer.byteLength);
 const header=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n)));
 require(header.v===1&&header.sha256===board.sha256&&Array.isArray(header.layers));
 const base=n+4,items=new Map();let p=base;
 for(const [id,layer,count,tris,rings,offset]of header.layers){
  require(config.group[id]===bucket&&board.copper[layer]&&p===base+offset);
  require([id,layer,count,tris,rings,offset].every(i=>Number.isInteger(i)&&i>=0)&&count>=3&&tris>0&&rings>0);
  const xy=new Int32Array(buffer,p,count*2);p+=xy.byteLength;
  const triangles=new Int32Array(buffer,p,tris*3);p+=triangles.byteLength;
  const loops=new Int32Array(buffer,p,rings);p+=loops.byteLength;
  let x=0,y=0,k=0,lowX=Infinity,lowY=Infinity,highX=-Infinity,highY=-Infinity;
  for(let i=0;i<xy.length;i+=2){
   xy[i]=x+=xy[i];xy[i+1]=y+=xy[i+1];
   lowX=Math.min(lowX,x);highX=Math.max(highX,x);lowY=Math.min(lowY,y);highY=Math.max(highY,y);
  }
  require(lowX>=-5&&lowY>=-5&&highX<=board.size[0]+5&&highY<=board.size[1]+5);
  let area2=0;
  for(let j=0;j<triangles.length;j++){
   triangles[j]=k+=triangles[j];require(k>=0&&k<count);
   if(j%3===2){
    const a=2*triangles[j-2],b=2*triangles[j-1],c=2*k;
    const cross=(xy[b]-xy[a])*(xy[c+1]-xy[a+1])-(xy[c]-xy[a])*(xy[b+1]-xy[a+1]);
    require(cross>0);area2+=cross;
   }
  }
  let length=0;
  for(const size of loops){require(Math.abs(size)>=3);length+=Math.abs(size)}
  require(length===count&&loops[0]>0);
  if(!items.has(id))items.set(id,[]);
  const rows=items.get(id);
  require(!rows.length||rows.at(-1).layer<layer);
  rows.push({id,layer,count,tris,xy,triangles,loops,area:area2*.5e-12,bounds:[lowX,lowY,highX,highY].map(mm)});
 }
 require(p===buffer.byteLength&&config.group.every((group,i)=>group!==bucket||items.has(i)));
 return items;
}
export function describe(context,id,rows){
 const {board,raw,index,layers}=context;
 const net=index.byNet[id];
 const counts=layers.map(layer=>({...layer,tracks:0,pads:0,lands:0,fills:0,spans:0,length:0,widths:new Set(),area:0}));
 const holes=[],pads=[];
 for(const p of net.pads){
  const pad=raw.pads[p];
  if(!pad[9]&&!pad[6])continue;
  for(const c of counts)if(pad[9]>>c.i&1)c.pads++;
  const part=index.byPart[pad[0]],label=part.ref+(pad[1]?'.'+pad[1]:'');
  const layer=pad[9]&1?0:pad[9]>>(counts.length-1)&1?counts.length-1:index.byPart[pad[0]].p[2]?counts.length-1:0;
  const item={kind:'pad',key:'p'+p,i:p,label,x:mm(pad[3]),y:mm(pad[4]),layer,ref:part.ref,pin:pad[1],mask:pad[9],attr:pad[5]};
  pads.push(item);
  if(pad[6]&&pad[7]&&pad[5]!==3)holes.push({...item,first:0,last:layers.length-1,w:mm(pad[6]),h:mm(pad[7]),angle:pad[8],type:'Plated hole'});
 }
 const seen=new Map();
 for(const p of pads)seen.set(p.label,(seen.get(p.label)||0)+1);
 for(const p of pads)if(seen.get(p.label)>1)p.label+=' · #'+p.i;
 for(const i of net.tracks){
  const track=raw.tracks[i];
  const [own,l,width,x1,y1,x2,y2]=track;
  if(own!==id||track.length!==7)throw Error('Unsupported track geometry.');
  const c=counts[l];c.tracks++;c.length+=Math.hypot(mm(x2-x1),mm(y2-y1));c.widths.add(mm(width));
 }
 for(const j of net.zones){const z=raw.zones[j];if(z[3])counts[z[1]].fills++}
 for(const i of net.vias){
  const v=raw.vias[i];
  const [owner,x,y,first,last,d,type]=v;
  for(let l=first;l<=last;l++){counts[l].spans++;if(v[7][l])counts[l].lands++}
  holes.push({kind:'via',i,key:'v'+i,label:'Via '+i,x:mm(x),y:mm(y),first,last,layer:first,w:mm(d),h:mm(d),type,angle:0});
 }
 for(const r of rows)counts[r.layer].area=r.area;
 const total=counts.reduce((a,r)=>a+r.length,0);
 const box=[Math.min(...rows.map(r=>r.bounds[0])),Math.min(...rows.map(r=>r.bounds[1])),Math.max(...rows.map(r=>r.bounds[2])),Math.max(...rows.map(r=>r.bounds[3]))];
 return {board,net,rows,counts,total,box,pads,holes,refs:[...pads,...holes.filter(h=>h.kind==='via')]};
}
