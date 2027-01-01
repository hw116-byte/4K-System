// Keep native KiCad positions as integers in nanometers until formatting.
// XY is measured from the upper-left board extent, looking from the front.
export const units={mm:1000000,'µm':1000,mil:25400};
export const value=(n,u='mm',places=6)=>Number((n/units[u]).toFixed(places)).toString();
export const xyText=(p,u='mm',n=6)=>[value(p.x,u,n),value(p.y,u,n)].join(', ');
export function displacement(a,b){
 const x=b.x-a.x,y=b.y-a.y;
 const length=Math.hypot(x,y);
 const angle=length?(Math.atan2(y,x)*180/Math.PI+360)%360:null;
 return {x,y,length,angle,approx:a.type==='free'||b.type==='free'};
}
function numeric(key,lim){
 if(!/^(?:0|[1-9]\d{0,7})$/.test(key))return -1;
 const i=+key;
 return i<lim?i:-1;
}
const canonical=str=>str.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const labels={0:'Plated hole',1:'Pad',2:'Contact',3:'Hole'};
const openings=['F.Paste','B.Paste','F.Mask','B.Mask'];
const code=(a,b)=>a===b?'L'+(a+1):'L'+(a+1)+'–L'+(b+1);
export function pointIndex(board,index){
 const {pads,vias,nets,apertures}=index.raw;
 const N=board.copper.length;
 const records=[],refCount=new Map();
 const padNames=pads.map((p,i)=>{
  const part=index.byPart[p[0]],ref=part.ref;
  const title=p[1]?ref+'.'+p[1]:part.pads.length===1?ref:ref+' · '+(p[5]===3?'Hole ':'Pad ')+(i+1);
  refCount.set(title,(refCount.get(title)||0)+1);return title;
 });
 function add(type,i,x,y,title,net,side,kind){
  const key=type[0]+i;
  const name=net>=0?nets[net]||'':'';
  const search=canonical([title,kind,name,side,type+' '+i,key].join(' '));
  const p={type,i,x,y,key,title,name,side,kind,search,match:canonical(title)};
  records.push(p);return p;
 }
 const fixed=pads.map((p,i)=>{
  let label=padNames[i];
  if(refCount.get(label)>1)label+=' · #'+i;
  const front=!!(p[9]&1),back=!!(p[9]&(1<<(N-1)));
  const side=p[5]===3||front&&back?'Through':front?'Front':back?'Back':
    (apertures[i]&5)?'Front':(apertures[i]&10)?'Back':'Pad';
  const artworkOnly=!p[9]&&!p[6];
  const kind=artworkOnly?(apertures[i]&3?'Paste aperture':'Mask opening'):labels[p[5]]||'Pad';
  return add('pad',i,p[3],p[4],label,p[2],artworkOnly?side+' · '+kind:side,kind);
 });
 const stack=vias.map((p,i)=>add('via',i,p[1],p[2],'Via '+i,p[0],code(p[3],p[4]),p[6]));
 function anchor(sel){
  return sel?.type==='pad'?fixed[sel.i]:sel?.type==='via'?stack[sel.i]:undefined;
 }
 function plain(x,y,free=false){
  if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||x<0||y<0||x>board.size[0]||y>board.size[1])return;
  return {type:free?'free':'xy',x,y,key:(free?'f':'x')+x+'_'+y,
   title:free?'Free point':'XY point',kind:free?'Pointer estimate':'Typed coordinates',side:'Front datum',name:''};
 }
 function decode(key){
  if(!key||key.length>40)return;
  if(key[0]==='p')return fixed[numeric(key.slice(1),pads.length)];
  if(key[0]==='v')return stack[numeric(key.slice(1),vias.length)];
  const m=key.match(/^([xf])(\d{1,12})_(\d{1,12})$/);
  if(m)return plain(+m[2],+m[3],m[1]==='f');
 }
 function atLayer(p,layer){
  if(!p||p.type==='xy'||p.type==='free')return true;
  const l=board.copper.indexOf(layer);
  if(p.type==='via'){
   const v=vias[p.i];return v[3]<=l&&l<=v[4];
  }
  const pad=pads[p.i];
  if(l>=0)return pad[5]===3||!!(pad[9]&(1<<l));
  const j=openings.indexOf(layer);
  return j>=0&&!!(apertures[p.i]&(1<<j));
 }
 const perLayer=new Map();
 const visible=key=>{
  if(!perLayer.has(key))perLayer.set(key,records.filter(p=>atLayer(p,key)));
  return perLayer.get(key);
 };
 function nearest(xy,res,layer,touch=false){
  // Nearest visible center in a small screen aperture. A pad wins only at
  // identical distance, for example where a via shares the same position.
  if(!(res>0))return;
  const x=xy[0]*1e6,y=xy[1]*1e6,r=Math.min(.85,(touch?16:10)/res)*1e6;
  let best=r*r,found;
  for(const p of visible(layer)){
   const dx=p.x-x,dy=p.y-y;
   if(Math.abs(dx)>r||Math.abs(dy)>r)continue;
   const distance=dx*dx+dy*dy;
   if(distance<best||!found&&distance===best){best=distance;found=p}
  }
  if(found)return found;
  // A click on a long castellated pad or a large mounting hole can be many
  // pixels from its center. Test the exact copper region before giving up.
  const hit=anchor(index.pick(xy,res,layer,true));
  if(hit&&atLayer(hit,layer))return hit;
 }
 function lookup(query,mode,layer){
  const text=canonical(query),words=text.split(' ').filter(Boolean),first=[],matched=[],others=[];
  const pool=mode==='layer'?visible(layer):records;
  for(const p of pool){
   if(mode==='pad'&&p.type!=='pad'||mode==='via'&&p.type!=='via')continue;
   if(!text){others.push(p);continue}
   if(p.match===text||p.key===text){first.push(p);continue}
   if(!words.every(word=>p.search.includes(word)))continue;
   (p.match.startsWith(text)?matched:others).push(p);
  }
  return {rows:first.concat(matched,others),exact:first.length};
 }
 return {decode,anchor,plain,atLayer,nearest,lookup,records};
}
