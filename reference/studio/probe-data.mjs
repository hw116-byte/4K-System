// Query the same nanometre coordinates and object indices as the flat viewer.
// The click is projected onto the PCB. Mesh colours are never used as a
// substitute for identifying a component.
import {createCache,jsonFile,mm} from '../layers/vectors.mjs?v=5';
import {getIndex,sideName,padType,sort} from '../layers/records.mjs?v=5';
import {renderingOf} from './model-notes.mjs?v=5';

const includes=(box,x,y)=>x>=box[0]&&x<=box[2]&&y>=box[1]&&y<=box[3];
const normalize=x=>x.toLowerCase().trim();
const number=s=>Number(s).toLocaleString('en-US');
const join=(...values)=>values.filter(Boolean).join(' · ');
const count=(n,label)=>number(n)+' '+label+(n===1?'':'s');

export async function boardIndex(id,bridge){
 const board=await jsonFile('data/'+id+'.json');
 if(bridge.key!==id||board.sha256!==bridge.sha256)throw Error('The model does not match this layout.');
 const cache=createCache(board);let raw;
 try{raw=await cache.native()}finally{cache.close()}
 const {registration}=bridge;
 const index=getIndex(board,raw),{parts,pads,nets,vias}=raw;
 const candidates=index.order.map(p=>({sel:{type:'part',i:p.i},name:p.ref,search:p.search}));
 const pins=[];
 for(const p of index.order){
  for(const i of p.pads){
   const pad=pads[i],r=p.ref+(pad[1]?'.'+pad[1]:'');
   pins.push({sel:{type:'pad',i},name:r,search:normalize(join(r,nets[pad[2]],padType(pad)))});
  }
 }
 function description(sel,tappedSide){
  const {i,type}=sel,d=index.detail(sel),{part,pad,via,net,box}=d;
  const p=part?.p;
  const model=p&&renderingOf(board,p[0])?.label||'';
  const flags=p?join(p[6]?'Do not populate':'',p[7]?'Excluded from BOM':''):'';
  let side=d.side,sub='',info='',note='',xy=d.point?.slice();
  if(type==='pad'){
   const outer=1|(1<<(board.copper.length-1));
   if(tappedSide!=null&&((pad[9]&outer)===outer||pad[5]===3))side=tappedSide;
   const hole=pad[5]===3,kind=!pad[9]&&!pad[6]?'Aperture':padType(pad);
   const identical=part.pads.filter(j=>pads[j][1]===pad[1]);
   sub=join(net?.name||(hole?'Mounting hole':kind),identical.length>1?'Pad '+(identical.indexOf(i)+1)+' of '+identical.length:'');
   info=join(net?.name||hole?kind:'',part.mpn||part.name);
   note=hole?'Hole center':'Pad center';
  }else if(type==='via'){
   const last=board.copper.length-1;
   side=via[3]===0&&(via[4]!==last||!tappedSide)?0:via[4]===last?1:Number(via[3]>last-via[4]);
   sub=join(net?.name,'L'+(via[3]+1)+'–L'+(via[4]+1));info=mm(via[5])+' mm drill';note='Via center';
  }else if(type==='part'||type==='pin'){
   xy=type==='part'?p.slice(3,5).map(mm):[(box[0]+box[2])*.5,(box[1]+box[3])*.5];
   sub=join(type==='pin'?net?.name:(part.mpn||part.name||p[12]),count(d.pins.length,'pad'));
   info=join(part.name!==part.mpn&&part.mpn?part.name:'',p[12]);
   note=type==='part'?'Footprint origin':'Pin group center';
  }else return null;
  const rawLayer=side?'B.Cu':'F.Cu';
  const layer=index.preferLayer(sel,rawLayer);
  const q=new URLSearchParams();index.serialize(sel,q);
  const title=type==='via'?via[6]:type==='pad'&&!pad[1]?part.ref:d.title;
  const span=[Math.max(Math.abs(xy[0]-box[0]),Math.abs(xy[0]-box[2]))*2,Math.max(Math.abs(xy[1]-box[1]),Math.abs(xy[1]-box[3]))*2];
  return {sel,type,i,title,sub,info,flags,model,net:net?.name||'',side,layer,sideName:sideName(side),note,box,span,xy,q,stack:d.stack||[],
   footprint:p?.[0],pad:pad?.[1],total:d.pins.length,extra:join(sideName(side),flags),pads:d.pins};
 }
 function search(text){
  const q=normalize(text),tokens=q.split(/\s+/);let choices=[];
  if(!q){
   const ranked=p=>/^(U|J|P|CN)\d+$/i.test(p.name)?0:1;
   return [...candidates].sort((a,b)=>ranked(a)-ranked(b)||sort(a.name,b.name));
  }
  function score(item,kind){
   const n=normalize(item.name),s=item.search;
   if(q===n)return kind;
   if(n.startsWith(q))return kind+2;
   if(tokens.every(t=>s.includes(t)))return kind+4;
   return -1;
  }
  for(const group of [candidates,pins]){
   const kind=group===pins?1:0;
   for(const o of group){
    let rank=score(o,kind);
    if(rank<0)continue;
    choices.push({...o,rank});
   }
  }
  choices.sort((a,b)=>a.rank-b.rank||sort(a.name,b.name));
  return choices;
 }
 function pick(local,group,viewSide){
  const [ox,oz]=registration.xz,[front,back]=registration.faces;
  const x=local.x-ox,y=local.z-oz,ink=registration.surface.includes(group);
  const side=local.y>front-.001?0:local.y<back+.001?1:viewSide;
  const layer=side?'B.Cu':'F.Cu';
  const hit=index.pick([x,y],Infinity,layer);
  const matches=index.byPart.filter(p=>p.p[2]===side&&p.p[10]&&p.p[11]&&includes(p.box,x,y));
  const atPoint=matches.map(p=>({type:'part',i:p.i}));
  if(!ink){
   // The exported meshes group component bodies by material. Only accept a
   // coordinate inside a KiCad footprint. Let the reader choose on overlap.
   if(atPoint.length)return {side,choices:atPoint};
   if(hit?.type==='pad')return {side,choices:[{type:'part',i:pads[hit.i][0]}]};
   return {side,choices:[]};
  }
  if(hit&&['via','pad'].includes(hit.type))return {side,choices:[hit]};
  if(atPoint.length)return {side,choices:atPoint};
  if(hit?.type==='part')return {side,choices:[hit]};
  return {side,choices:[]};
 }
 return {index,board,raw,search,pick,description};
}
