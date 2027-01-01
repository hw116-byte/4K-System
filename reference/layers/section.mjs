import {cleanNum,mm} from './vectors.mjs?v=5';

export const micron=nm=>cleanNum(nm/1000,3)+' µm';
export const mmLabel=nm=>cleanNum(mm(nm),6)+' mm';
export const titleCase=s=>s.charAt(0).toUpperCase()+s.slice(1);
export function materials(board){
 return board.stack?.layers||board.copper.map(key=>({key,kind:'copper'}));
}
export function materialName(board,row){
 if(row.kind==='copper')return 'L'+(board.copper.indexOf(row.key)+1)+' copper';
 if(row.kind==='mask')return (row.key[0]==='F'?'Front':'Back')+' solder mask';
 return titleCase(row.type)+(row.ply?' · ply '+row.ply:'');
}
export function materialType(row){
 return row.kind==='dielectric'?row.type.toLowerCase():(row.kind==='mask'?'mask':'copper');
}
const colors={
 copper:['#ab572d','#edb489','#c87b4f','#f7c19a','#ad5b37'],
 mask:['#0b3932','#296956','#145140','#266351','#083d35'],
 core:['#626f73','#859394','#839194','#879494','#617174'],
 prepreg:['#adbdbe','#dae0df','#c5d1d0','#d7dfdd','#a5b5b6']
};
function bar(ctx,x,y,w,h,kind){
 const g=ctx.createLinearGradient(x,y,x+w,y);
 (colors[kind]||colors.prepreg).forEach((c,i)=>g.addColorStop([0,.24,.65,.9,1][i],c));
 ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
 if(h>3){
  const v=ctx.createLinearGradient(x,y,x,y+h);
  v.addColorStop(0,'rgba(255,255,255,.26)');v.addColorStop(.16,'rgba(255,255,255,.03)');
  v.addColorStop(1,'rgba(0,0,0,.115)');ctx.fillStyle=v;ctx.fillRect(x,y,w,h);
 }
}
// Space annotations away from closely spaced plies. Their leaders still meet
// the centre of the actual material band, even for the thinnest mask.
function arrange(rows,top,bottom,maxGap){
 const gap=Math.min(maxGap,(bottom-top)/Math.max(1,rows.length-1));
 let min=top;
 for(const row of rows){row.y=Math.max(row.mid,min);min=row.y+gap}
 let max=bottom;
 for(let i=rows.length-1;i>=0;i--){rows[i].y=Math.min(rows[i].y,max);max=rows[i].y-gap}
}
function viaSection(ctx,rows,width,x,board,overlay,hover){
 const box=[],cx=x+width*.5,perCopper=rows.filter(r=>r.material.kind==='copper');
 const pixelsPerNM=board.stack?rows[0].size/rows[0].material.t:0;
 const broadest=Math.max(...overlay.rec.stack.flatMap(t=>[t.via[5],...t.via[7]]));
 const xScale=Math.min(pixelsPerNM,width*.86/broadest);
 // This overlay indicates design span and drill. A via's CAD layer pair
 // does not specify laser taper, pad copper growth or finished hole size.
 for(const {i,via}of overlay.rec.stack){
  const top=perCopper[via[3]],bottom=perCopper[via[4]];
  const start=top.mid,end=bottom.mid,selected=i===overlay.sel.i,active=i+1000===hover;
  const dw=board.stack?via[5]*xScale:Math.min(29,width*.12),left=cx-dw/2;
  const col=selected?'#0066cc':active?'#3b8de3':'#5c6b79';
  ctx.save();
  ctx.fillStyle=selected?'#cde8ff':'#eff3f8';ctx.fillRect(left,start,dw,end-start);
  ctx.strokeStyle=col;ctx.lineWidth=selected?2:1.15;
  ctx.beginPath();ctx.moveTo(left,start);ctx.lineTo(left,end);
  ctx.moveTo(left+dw,start);ctx.lineTo(left+dw,end);ctx.stroke();
  for(let layer=via[3];layer<=via[4];layer++){
   const row=perCopper[layer],y=row.mid,diam=via[7][layer];
   if(!diam)continue;
   const edge=board.stack?diam*xScale/2:dw/2+5;
   const endpoint=layer===via[3]||layer===via[4];
   ctx.beginPath();ctx.moveTo(cx-edge,y);ctx.lineTo(left,y);
   ctx.moveTo(left+dw,y);ctx.lineTo(cx+edge,y);
   ctx.lineWidth=Math.max(1,Math.min(row.size*.66,selected?5:3));ctx.stroke();
   if(endpoint){
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+dw,y);ctx.lineWidth=selected?1.5:1;ctx.stroke();
   }
  }
  ctx.restore();
  box.push([left-5,start,left+dw+5,end,1000+i]);
 }
 return box;
}
const typecss='-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
export function section(ctx,W,H,d,state,hover){
 const list=materials(d),n=list.length,measured=!!d.stack;
 const tiny=W<495||H<385,narrow=W<720;
 const outside=tiny?12:narrow?18:34,side=W<360?68:W<425?79:W<510?92:W<640?123:W<760?157:207;
 const width=Math.min(Math.max(56,W-2*(side+outside)),Math.max(300,H*1.03),580);
 const x=(W-width)/2;
 const margin=Math.min(H*.128,tiny?31:54),height=Math.min(H-2*margin,measured?790:n*66),y=(H-height)/2;
 const sign=tiny?11:13,rows=[],boxes=[];
 let sum=0;
 for(let i=0;i<n;i++){
  const material=list[i],{key,t,kind}=material;
  const pos=measured?y+sum/d.stack.sum*height:y+(i+.38)/n*height;
  const size=measured?height*t/d.stack.sum:height/n*.24;
  const side=kind==='copper'?-1:1;
  rows.push({i,key,material,side,pos,size,mid:pos+size/2});
  sum+=t||0;
 }
 ctx.save();ctx.textBaseline='middle';
 ctx.font='500 '+sign+'px '+typecss;
 ctx.textAlign='center';ctx.fillStyle='#636870';
 ctx.fillText('Front',W/2,y-(tiny?16:25));
 ctx.fillText('Back',W/2,y+height+(tiny?17:25));
 if(measured){
  ctx.save();ctx.shadowColor='rgba(14,24,33,.26)';ctx.shadowBlur=32;
  ctx.shadowOffsetY=13;ctx.fillStyle='#bbc3c3';ctx.fillRect(x,y,width,height);ctx.restore();
 }
 for(const row of rows)bar(ctx,x,row.pos,width,row.size,materialType(row.material));
 const rowsOn=side=>rows.filter(row=>row.side===side);
 const left=rowsOn(-1),right=rowsOn(1);
 for(const group of [left,right])arrange(group,Math.max(11,y-margin*.5),H-Math.max(11,y-margin*.5),tiny?21:34);
 const font=tiny?11:narrow?12:14;
 const anchor=narrow?Math.max(10,Math.min(28,side*.16)):38;
 const pos0=rows.length&&Math.min(...[left,right].filter(g=>g.length>1).map(g=>Math.min(...g.slice(1).map((r,i)=>r.y-g[i].y))));
 const dense=pos0<14.4;
 const focus=state.section;
 for(const row of rows){
  const {i,material:m,pos,size,mid,y:ty,side:s}=row;
  const on=focus===i,over=i===hover;
  const start=x+(s===1?width:0),tx=start+s*anchor,edge=s<0?outside:W-outside;
  const available=Math.abs(edge-tx);
  if(on||over){
   ctx.save();ctx.lineWidth=on?2:1.15;ctx.strokeStyle=on?'#0066d7':'#60a4e7';
   ctx.strokeRect(x-1,pos,width+2,size);
   ctx.restore();
  }
  const labelName=m.kind==='copper'?'L'+(d.copper.indexOf(m.key)+1):
    m.kind==='mask'?'Mask':(m.ply&&tiny?'P'+m.ply:titleCase(m.type)+(m.ply?' '+m.ply:''));
  const textT=measured?(tiny?cleanNum(m.t/1000,3):micron(m.t)):m.key;
  ctx.strokeStyle=on||over?'#0071e3':'#a3a9ad';ctx.lineWidth=on?1.4:.8;
  ctx.beginPath();ctx.moveTo(start,mid);ctx.lineTo(start+s*anchor*.77,ty);
  ctx.lineTo(tx-4*s,ty);ctx.stroke();
  const bx=Math.min(tx,edge),bw=available;
  ctx.fillStyle=on?'#0066c9':'#222628';
  ctx.textAlign='left';ctx.font=(on?'660 ':'550 ')+font+'px '+typecss;
  const labelWidth=ctx.measureText(labelName).width;
  ctx.font='400 '+font+'px '+typecss;
  const valWidth=ctx.measureText(textT).width;
  const canFit=labelWidth+valWidth+6<=bw;
  const single=canFit?labelName:(m.kind==='copper'||!measured?labelName:textT);
  const inColumn=(s<0?left:right).indexOf(row);
  if(!dense||inColumn%2===0||on||over){
   ctx.font=(on?'660 ':'550 ')+font+'px '+typecss;
   ctx.textAlign=canFit?'left':s>0?'left':'right';ctx.fillText(single,canFit?bx:tx,ty);
   if(canFit){
    ctx.fillStyle=on?'#0066c9':'#555b61';ctx.textAlign='right';ctx.font='400 '+font+'px '+typecss;
    ctx.fillText(textT,bx+bw,ty);
   }
  }
  const half=Math.min(16,(pos0||24)*.5);
  boxes.push(s<0?[0,ty-half,x,ty+half,i]:[x+width,ty-half,W,ty+half,i]);
 }
 if(state.overlay?.rec.via)boxes.push(...viaSection(ctx,rows,width,x,d,state.overlay,hover));
 for(const row of rows)boxes.push([x,row.pos,x+width,row.pos+row.size,row.i]);
 ctx.restore();
 return boxes;
}
