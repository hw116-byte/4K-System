// Return non-overlapping material intervals with both ends measured from A.
// A drill's size in CAD can differ from its chord through this particular cut.
import {on} from './profile.mjs?v=5';
const epsilon=1e-9;
const format=(n,k=6)=>Number(n.toFixed(k)).toString();
export function rowName(row){
 if(row.kind==='copper')return 'L'+(row.pos+1)+' · '+row.key;
 if(row.kind==='mask')return row.key==='F.Mask'?'Front mask':'Back mask';
 return (row.type==='core'?'Core':'Prepreg')+' '+row.key.split(' ').at(-1)+(row.ply?' · ply '+row.ply:'');
}
export function readIntervals(model){
 const {material,holes,rows,start,end}=model;
 const span=rows.filter(row=>row.kind==='copper');
 const over=(hole,row)=>row.i>=span[hole.first].i&&row.i<=span[hole.last].i;
 return rows.map(row=>{
  const drills=holes.filter(hole=>over(hole,row));
  const bounds=[start,end,...material.flat(),...row.fill.flat(),...drills.flatMap(({from,to})=>[from,to])];
  bounds.sort((a,b)=>a-b);
  const data=[];
  for(let j=1;j<bounds.length;j++){
   const left=bounds[j-1],right=bounds[j];
   if(right-left<=epsilon)continue;
   const mid=(left+right)*.5;
   // Stacked drills may share a copper plane. Retain every contributing
   // drill ID on its own interval without double-counting the width.
   const present=drills.filter(o=>o.from<=mid&&o.to>=mid).sort((a,b)=>a.first-b.first||a.last-b.last);
   const hole=present[0];
   let name;
   if(!on(material,mid))name='Outside PCB';
   else if(present.length>1)name=present.length+' drill spans';
   else if(hole)name=hole.shape;
   else if(row.kind==='dielectric')name=row.type==='core'?'Core':'Prepreg';
   else if(row.kind==='copper')name=on(row.fill,mid)?'Copper':'No copper';
   else name=on(row.fill,mid)?'Solder mask':'Mask opening';
   const last=data.at(-1);
   if(last&&last.name===name&&last.drills.length===present.length&&present.every((v,n)=>v===last.drills[n]))last.right=right;
   else data.push({left,right,name,hole,drills:present});
  }
  return data;
 });
}
export function sample(intervals,t){
 let lo=0,hi=intervals.length-1;
 while(lo<hi){
  const mid=(lo+hi)>>1;
  if(t<intervals[mid].right)hi=mid;else lo=mid+1;
 }
 return intervals[lo];
}
const field=v=>typeof v==='string'&&/[\r\n",]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
export function table(board,model,intervals,a,b){
 const data=[['board','source_sha256','a_id','a_x_mm','a_y_mm','b_id','b_x_mm','b_y_mm',
  'point_source','stack_order','layer','ply','layer_type','depth_top_mm','depth_bottom_mm','from_A_mm','to_A_mm','chord_mm','feature','drill_id','drill_minor_mm','drill_major_mm','drill_first_layer','drill_last_layer']];
 const origin=[a,b].map(p=>p.type==='free'?'pointer estimate':p.type==='xy'?'typed':'CAD').join('|');
 const prefix=[board.key,board.sha256,a.key,format(a.x/1e6),format(a.y/1e6),b.key,format(b.x/1e6),format(b.y/1e6),origin];
 for(const row of model.rows){
  const z=model.actual?[format(row.top),format(row.bottom)]:['',''];
  for(const item of intervals[row.i]){
   const drillField=fn=>item.drills.map(fn).join('|');
   const u=Math.max(0,item.left),v=Math.min(model.length,item.right);
   if(v-u<epsilon)continue;
   data.push([...prefix,row.i+1,row.key,row.ply||'',row.type||row.kind,...z,format(u,9),format(v,9),format(v-u,9),item.name,
    drillField(h=>h.key),drillField(h=>format(h.diameter/1e6)),drillField(h=>format((h.slot||h.diameter)/1e6)),drillField(h=>h.first+1),drillField(h=>h.last+1)]);
  }
 }
 return data.map(row=>row.map(field).join(',')).join('\r\n')+'\r\n';
}
