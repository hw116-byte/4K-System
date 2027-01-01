import {mm,outlinePath,physicalOutline,pathExtent,cleanNum} from './vectors.mjs?v=5';

export const sideName=i=>i?'Back':'Front';
export const pointLabel=(x,y)=>[x,y].map(v=>cleanNum(mm(v),6)).join(', ')+' mm';
export const spanLabel=(start,end)=>start===end?'L'+(start+1):'L'+(start+1)+'–L'+(end+1);
export const padType=pad=>['Plated hole','Surface mount','Contact','Non-plated hole'][pad[5]]||'Pad';
// Edge fingers can be on the side opposite their footprint origin. A
// through-hole contact is accessible on either side of the board.
export function padSide(p,preferred,count,apertures=0){
 const front=p[9]&1,back=p[9]&(1<<(count-1));
 if(!!front!==!!back)return back?1:0;
 if(!p[9]&&!!(apertures&5)!==!!(apertures&10))return (apertures&10)?1:0;
 return preferred;
}
export const refName=p=>p[0]||p[12]||'Unmarked';
export const sort=new Intl.Collator('en',{numeric:true,sensitivity:'base'}).compare;
const normalized=x=>String(x).replace(/^\//,'').toUpperCase();
const idx=(q,lim)=>/^(0|[1-9]\d*)$/.test(q)&&Number(q)<lim?Number(q):-1;
const padLayer=(p,l)=>!!(p[9]&(1<<l))||p[5]===3;
const onLayer=(via,l)=>via[3]<=l&&l<=via[4];
const markerColor='#0072eb',light='#bcefff';
export const padShapeName=['Circle','Rectangle','Oval','Trapezoid','Rounded rectangle','Chamfered rectangle','Custom'];
export const apertureNames=['F.Paste','B.Paste','F.Mask','B.Mask'];
function precisePath(style,loops){
 if(!style||![0,1,2,4].includes(style[0]))return outlinePath(loops);
 const [kind,width,height,angle,x,y,radius]=style,w=mm(width),h=mm(height);
 const p=new Path2D(),out=new Path2D();
 if(kind===0)circle(p,0,0,w/2);
 else if(kind===1){
  // A transformed rect primitive can gain a spurious closing segment to
  // (0,0) when WebKit batches multiple paths. Use its four explicit edges.
  p.moveTo(-w/2,-h/2);p.lineTo(w/2,-h/2);p.lineTo(w/2,h/2);p.lineTo(-w/2,h/2);p.closePath();
 }
 else if(!p.roundRect)return outlinePath(loops);
 else p.roundRect(-w/2,-h/2,w,h,kind===2?Math.min(w,h)/2:mm(radius));
 out.addPath(p,new DOMMatrix().translateSelf(mm(x),mm(y)).rotateSelf(-angle));return out;
}
function partBox(p){
 const [x,y,w,h]=p.slice(8,12).map(mm);
 return w&&h?[x,y,x+w,y+h]:[mm(p[3])-1,mm(p[4])-1,mm(p[3])+1,mm(p[4])+1];
}
function viaBox(v){
 const x=mm(v[1]),y=mm(v[2]),r=Math.max(...v[7].map(mm),.6);
 return [x-r,y-r,x+r,y+r];
}
const pinLabel=(p,i)=>p[1]||((p[5]===3?'Hole':'Pad')+' '+(i+1));
export function layerCode(d,key){const j=d.copper.indexOf(key);return j===-1?key:'L'+(j+1)}
export function getIndex(board,raw){
 const {nets,parts,pads,vias,tracks,shapes,zones,partsMPN={}}=raw;
 const shapePath=shapes.map((loops,i)=>precisePath(raw.styles?.[i],loops));
 const extents=shapes.map(loops=>{
  const points=loops.flat(2);return pathExtent(points);
 });
 const byNet=nets.map((name,i)=>({i,name,pads:[],vias:[],tracks:[],zones:[],graphics:[],layers:new Set(),spans:new Set()}));
 const graphics=(raw.graphics||[]).map(([net,l,owner,label,paths])=>{
  const g={net,l,owner,label,paths:paths.map(poly=>outlinePath([poly]))};
  if(net>=0){byNet[net].graphics.push(g);byNet[net].layers.add(l)}
  return g;
 });
 const byPart=parts.map((p,i)=>({i,ref:refName(p),mpn:partsMPN[p[0]]||'',p,pads:[],box:partBox(p),name:p[1]}));
 const bits=board.copper.map((_,i)=>1<<i);
 const padBoxes=pads.map((p,i)=>{
  byPart[p[0]].pads.push(i);
  const rec=byNet[p[2]];rec.pads.push(i);
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const [shape,mask]of p[10]){
   const [a,b,c,d]=extents[shape];
   x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,c);y1=Math.max(y1,d);
   bits.forEach((bit,j)=>{if(mask&bit)rec.layers.add(j)});
  }
  if(!Number.isFinite(x0)){
   const a=p[8]*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
   x1=(p[6]*c+p[7]*s)/2;y1=(p[6]*s+p[7]*c)/2;x0=-x1;y0=-y1;
  }
  return [x0+p[3],y0+p[4],x1+p[3],y1+p[4]].map(mm);
 });
 vias.forEach((v,i)=>{
  const rec=byNet[v[0]];rec.vias.push(i);
  for(let j=v[3];j<=v[4];j++){if(v[7][j])rec.layers.add(j);rec.spans.add(j)}
 });
 tracks.forEach((t,i)=>{byNet[t[0]].tracks.push(i);byNet[t[0]].layers.add(t[1])});
 zones.forEach((z,i)=>{byNet[z[0]].zones.push(i);if(z[3])byNet[z[0]].layers.add(z[1])});
 const refMap=new Map(byPart.map(t=>[t.p[0],t.i]));
 const named=byNet.filter(n=>n.name).sort((a,b)=>sort(a.name,b.name));
 const order=[...byPart].sort((a,b)=>sort(a.ref,b.ref));
 const pinSort=(a,b)=>sort(pads[a][1]||'~',pads[b][1]||'~')||a-b;
 for(const part of byPart){
  part.pads.sort(pinSort);part.search=[part.p[0],part.p[1],part.p[12],part.mpn,sideName(part.p[2]),part.p[6]?'DNP':''].join(' ').toLowerCase();
 }
 for(const item of named){
  item.pads.sort((a,b)=>sort(byPart[pads[a][0]].ref,byPart[pads[b][0]].ref)||pinSort(a,b));
  item.search=[item.name,...item.pads.map(i=>byPart[pads[i][0]].ref+'.'+pads[i][1])].join(' ').toLowerCase();
 }
 function findNet(s){
  if(!s)return -1;
  const exact=nets.indexOf(s);if(exact>=0)return exact;
  const matches=named.filter(t=>normalized(t.name)===normalized(s));
  return matches.length===1?matches[0].i:-1;
 }
 function resolve(q){
  if(q.has('via')){
   const i=idx(q.get('via'),vias.length);
   if(i>=0)return {type:'via',i};
  }
  if(q.has('part')||q.has('pad')){
   const pi=refMap.get(q.get('part'));
   const override=idx(q.get('pad'),pads.length);
   if(override>=0&&(!q.has('part')||pads[override][0]===pi)&&(!q.has('pin')||pads[override][1]===q.get('pin')))return {type:'pad',i:override};
   if(pi!==undefined){
    if(q.has('pin')){
     const candidates=byPart[pi].pads.filter(i=>pads[i][1]===q.get('pin'));
     if(!candidates.length)return null;
     if(candidates.length>1)return {type:'pin',i:pi,number:q.get('pin'),group:candidates};
     return {type:'pad',i:candidates[0]};
    }
    return {type:'part',i:pi};
   }
  }
  const j=findNet(q.get('net'));if(j>=0)return {type:'net',i:j};
  return null;
 }
 function serialize(sel,q){
  const {type,i}=sel;
  if(type==='net'){q.set('net',nets[i]);return}
  if(type==='via'){q.set('via',i);return}
  if(type==='part'||type==='pin'){
   q.set('part',parts[i][0]);if(type==='pin')q.set('pin',sel.number);return;
  }
  const pad=pads[i];
  q.set('part',parts[pad[0]][0]);
  if(pad[1])q.set('pin',pad[1]);
  if(!pad[1]||byPart[pad[0]].pads.filter(j=>pads[j][1]===pad[1]).length>1)q.set('pad',i);
 }
 function detail(sel){
  const {type,i}=sel;
  if(type==='part'){
   const part=byPart[i];return {title:part.ref,part,pins:part.pads,box:part.box,side:part.p[2]};
  }
  if(type==='pin'){
   const part=byPart[i],pins=sel.group;
   const netNames=new Set(pins.map(k=>pads[k][2])),net=netNames.size===1?byNet[netNames.values().next().value]:null;
   const sides=pins.map(j=>padSide(pads[j],part.p[2],bits.length,raw.apertures[j]));
   const side=sides.every(s=>s===sides[0])?sides[0]:part.p[2];
   return {title:part.ref+'.'+sel.number,part,pins,net,box:joinBoxes(pins.map(k=>padBoxes[k])),side};
  }
  if(type==='pad'){
   const pad=pads[i],part=byPart[pad[0]],net=byNet[pad[2]];
   const stack=net.vias.filter(k=>vias[k][1]===pad[3]&&vias[k][2]===pad[4]).map(k=>({i:k,via:vias[k]}));
   const side=padSide(pad,part.p[2],bits.length,raw.apertures[i]);
   const title=pad[1]?part.ref+'.'+pad[1]:part.pads.length===1?part.ref:part.ref+' · '+pinLabel(pad,i);
   return {title,part,pad,pins:[i],net,box:padBoxes[i],side,point:pad.slice(3,5).map(mm),stack};
  }
  if(type==='via'){
   const via=vias[i],net=byNet[via[0]];
   const stack=net.vias.filter(k=>vias[k][1]===via[1]&&vias[k][2]===via[2]).map(k=>({i:k,via:vias[k]}));
   return {title:via[6],net,via,pins:[],box:viaBox(via),point:via.slice(1,3).map(mm),stack};
  }
  const net=byNet[i],boxes=net.pads.map(k=>padBoxes[k]);
  for(const k of net.vias)boxes.push(viaBox(vias[k]));
  for(const k of net.tracks){
   const t=tracks[k],r=mm(t[2])*.5,box=pathExtent(t.slice(3).map(mm));
   boxes.push([box[0]-r,box[1]-r,box[2]+r,box[3]+r]);
  }
  return {title:net.name,net,pins:net.pads,box:net.graphics.length||net.zones.some(j=>zones[j][3])?null:joinBoxes(boxes)};
 }
 function preferLayer(sel,current){
  const {type,i}=sel,l=board.copper.indexOf(current);
  if(type==='net'){
   const net=byNet[i];if(net.layers.has(l))return current;
   return board.copper[Math.min(...net.layers)]||'F.Cu';
  }
  if(type==='via')return l>=0&&onLayer(vias[i],l)?current:board.copper[vias[i][3]];
  if(type==='pad'&&!pads[i][9]&&!pads[i][6]){
   const allowed=apertureNames.filter((k,j)=>raw.apertures[i]&(1<<j));
   if(allowed.length)return allowed.includes(current)?current:allowed[0];
  }
  const {side}=detail(sel),home=side?'B.Cu':'F.Cu';
  if(type==='pad'&&l>=0&&padLayer(pads[i],l))return current;
  if(type==='pin'&&l>=0&&sel.group.some(k=>padLayer(pads[k],l)))return current;
  return home;
 }
 function pick(xy,pixelsPerMM,key,contactsOnly=false){
  const l=board.copper.indexOf(key);if(l<0)return null;
  const [x,y]=xy,tol=Math.min(.18,5/pixelsPerMM);
  let best=Infinity,hit=null;
  function candidate(type,i,score){if(score<best){best=score;hit={type,i}}}
  for(let i=0;i<pads.length;i++){
   const p=pads[i];if(!padLayer(p,l))continue;
   const [x0,y0,x1,y1]=padBoxes[i];
   if(x<x0-tol||x>x1+tol||y<y0-tol||y>y1+tol)continue;
   const dx=x-mm(p[3]),dy=y-mm(p[4]);
   const shape=p[10].find(t=>t[1]&bits[l]);
   const inside=shape?test.isPointInPath(shapePath[shape[0]],dx,dy,'evenodd'):Math.hypot(dx,dy)<=mm(Math.max(p[6],p[7]))*.5;
   const distance=Math.hypot(dx,dy);
   if(inside||distance<=tol)candidate('pad',i,(inside?0:1)+Math.min(.89,distance));
  }
  for(let i=0;i<vias.length;i++){
   const v=vias[i];if(!onLayer(v,l))continue;
   const distance=Math.hypot(x-mm(v[1]),y-mm(v[2])),radius=mm(v[7][l]||v[5])/2;
   if(distance<=radius+tol)candidate('via',i,distance+(distance<=radius?0:1));
  }
  if(hit||contactsOnly)return hit;
  for(const t of tracks){
   if(t[1]!==l||!nets[t[0]])continue;
   const a=mm(t[3]),b=mm(t[4]),dx=mm(t[5])-a,dy=mm(t[6])-b;
   const q=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
   const dist=Math.hypot(x-(a+q*dx),y-(b+q*dy));
   if(dist<=mm(t[2])*.5+tol*.56)candidate('net',t[0],dist);
  }
  if(hit)return hit;
  for(const graphic of graphics){
   if(graphic.l!==l||!graphic.paths.some(p=>test.isPointInPath(p,x,y,'evenodd')))continue;
   if(graphic.owner&&refMap.has(graphic.owner))return {type:'part',i:refMap.get(graphic.owner)};
   if(graphic.net>=0)return {type:'net',i:graphic.net};
  }
  if(l===0||l===bits.length-1)for(const part of byPart){
   if(part.p[2]!==Number(l!==0))continue;
   const [a,b,c,d]=part.box;
   if(a<=x&&x<=c&&b<=y&&y<=d)candidate('part',part.i,(c-a)*(d-b));
  }
  return hit;
 }
 const test=document.createElement('canvas').getContext('2d');
 const drillCache=new Map();
 function openings(l){
  if(!drillCache.has(l)){
   const path=new Path2D();
   for(const v of vias)if(onLayer(v,l))circle(path,mm(v[1]),mm(v[2]),mm(v[5])*.5);
   for(const p of pads)if(p[6])drill(path,new DOMMatrix().translateSelf(mm(p[3]),mm(p[4])),p[6],p[7],p[8]);
   drillCache.set(l,path);
  }
  return drillCache.get(l);
 }
 function view(sel,fillRecords=[]){
  const rec=detail(sel),{type,i}=sel;
  const drawnNets=type==='net',material=rec.net;
  const pins=rec.pins;
  const outline=physicalOutline(board);
  const fillPaths=drawnNets?fillRecords.filter(f=>f[0]===i).map(f=>[f[1],outlinePath(f[2])]):[];
  const rows=board.copper.map((key,l)=>{
   const strokes=new Map(),areas=[],drills=new Path2D(),lands=new Path2D(),padPaths=new Path2D();
   const selectedPins=pins.filter(p=>padLayer(pads[p],l));
   const viaIndices=drawnNets?material.vias:type==='via'?[i]:[];
   const selectedVias=viaIndices.filter(k=>onLayer(vias[k],l));
   if(type==='part'){
    for(const g of graphics)if(g.owner===rec.part.p[0]&&g.l===l)areas.push(...g.paths);
   }
   if(drawnNets){
    for(const g of material.graphics)if(g.l===l)areas.push(...g.paths);
    for(const [layer,path]of fillPaths)if(layer===l)areas.push(path);
    for(const ti of material.tracks){
     const t=tracks[ti];if(t[1]!==l)continue;
     const width=mm(t[2]);if(!strokes.has(width))strokes.set(width,new Path2D());
     const stroke=strokes.get(width);
     stroke.moveTo(mm(t[3]),mm(t[4]));
     if(t.length===9)arc(stroke,...t.slice(3).map(mm));
     else stroke.lineTo(mm(t[5]),mm(t[6]));
    }
   }
   for(const pi of selectedPins){
    const p=pads[pi],at=new DOMMatrix().translateSelf(mm(p[3]),mm(p[4]));
    const shapes=p[10].filter(t=>t[1]&bits[l]);
    for(const [shape]of shapes)padPaths.addPath(shapePath[shape],at);
    if(p[6])drill(drills,at,p[6],p[7],p[8]);
   }
   for(const vi of selectedVias){
    const v=vias[vi],x=mm(v[1]),y=mm(v[2]),diam=v[7][l];
    if(diam)circle(lands,x,y,mm(diam)*.5);
    circle(drills,x,y,mm(v[5])*.5);
   }
   // A via in a pad is still a hole when only the footprint or pad is selected.
   // Include drill openings under planes and overlapping, stacked lands as well.
   const extras=openings(l);
   return {strokes,areas,drills,extras,lands,padPaths,ink:!!(strokes.size||areas.length||selectedPins.length||selectedVias.length)};
  });
  return {sel,rec,rows,
   paint(c,key,scale,stack){
    const l=board.copper.indexOf(key);if(l<0)return;
    const row=rows[l],{strokes,areas,drills,lands,padPaths}=row;
    c.save();c.clip(outline,'evenodd');c.lineJoin='round';c.lineCap='round';
    c.fillStyle=stack?'rgba(2,12,22,.62)':'rgba(1,13,24,.60)';c.fill(outline,'evenodd');
    c.fillStyle='#36d2ff';
    for(const shape of areas)c.fill(shape,'evenodd');
    c.strokeStyle='#46daff';
    for(const [width,path]of strokes){c.lineWidth=width;c.stroke(path)}
    c.fillStyle='#67e2ff';c.fill(lands);c.fillStyle=drawnNets?'#c1f6ff':'#53dcff';c.fill(padPaths);
    c.fillStyle='#0b2229';c.fill(row.extras);c.fill(drills);
    if(type==='via'||!drawnNets&&row.ink){
     c.strokeStyle='#d2f7ff';c.lineWidth=.8/scale;c.stroke(drills);
    }
    c.restore();
    if(!stack&&type==='part'&&key===(rec.side?'B.Cu':'F.Cu')){
     const [x0,y0,x1,y1]=rec.box;
     c.save();c.lineWidth=1.4/scale;c.strokeStyle=light;c.setLineDash([5/scale,4/scale]);
     c.strokeRect(x0,y0,x1-x0,y1-y0);c.restore();
    }
   },
   marker(c,m,W,H,key){
    if(!rec.point)return;
    const [x,y]=rec.point,px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f;
    const n=board.copper.indexOf(key),row=rows[n],scale=Math.hypot(m.a,m.b);
    // A large circle can cover both rows of a fine-pitch connector. Once
    // resolved, outline the actual selected land (or bare drill) on this layer.
    const box=rec.box;
    const via=rec.via,diam=via&&(via[7][n]||via[5]);
    const size=via?mm(diam):Math.max(box[2]-box[0],box[3]-box[1]);
    if(row?.ink&&size*scale>=14){
     const kind=via?(via[7][n]?'lands':'drills'):(rec.pad[9]&bits[n]?'padPaths':'drills');
     c.save();c.transform(m.a,m.b,m.c,m.d,m.e,m.f);c.lineJoin='round';
     c.lineWidth=4.2/scale;c.strokeStyle='#fff';c.stroke(row[kind]);
     c.lineWidth=1.9/scale;c.strokeStyle=markerColor;c.stroke(row[kind]);
     c.restore();return;
    }
    if(px<-14||px>W+14||py<-14||py>H+14)return;
    // An off-layer coordinate gets a dashed locator, never a copper outline.
    c.save();c.beginPath();c.arc(px,py,11,0,Math.PI*2);
    if(!row?.ink)c.setLineDash([4,3]);
    c.lineWidth=4.4;c.strokeStyle='#fff';c.stroke();
    c.lineWidth=2.2;c.strokeStyle=row?.ink?markerColor:'#53586a';c.stroke();c.restore();
   }
  };
 }
 return {raw,byNet,byPart,order,named,resolve,serialize,detail,preferLayer,pick,view,findNet,padBoxes,graphics};
}
function joinBoxes(boxes){
 if(!boxes.length)return null;
 return boxes.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]);
}
function circle(p,x,y,r){p.moveTo(x+r,y);p.arc(x,y,r,0,Math.PI*2);p.closePath()}
function drill(path,placement,w,h,degrees){
 const p=new Path2D(),r=mm(Math.min(w,h))/2,d=mm(Math.abs(w-h))/2;
 if(!d)circle(p,0,0,r);
 else{
  p.arc(-d,0,r,Math.PI/2,Math.PI*1.5);p.arc(d,0,r,-Math.PI/2,Math.PI/2);p.closePath();
  placement.rotateSelf(-degrees+(h>w?90:0));
 }
 path.addPath(p,placement);
}
function arc(path,x0,y0,x1,y1,xm,ym){
 const a=xm-x0,b=ym-y0,c=x1-x0,d=y1-y0,det=2*(a*d-c*b);
 if(Math.abs(det)<1e-14){path.lineTo(x1,y1);return}
 const s=a*a+b*b,t=c*c+d*d,x=x0+(s*d-t*b)/det,y=y0+(t*a-s*c)/det;
 path.arc(x,y,Math.hypot(x0-x,y0-y),Math.atan2(y0-y,x0-x),Math.atan2(y1-y,x1-x),det<0);
}
