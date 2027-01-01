import {Vector3 as Point} from 'three';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
export function makeMarkers(ctx,ui){
 const labels=document.getElementById('markers'),lines=document.getElementById('leaders');
 const three=ctx.key==='three',isB=ctx.key==='b';
 let data=[],state={};
 function clear(){data=[];labels.replaceChildren();lines.replaceChildren()}
 function hover(key){
  for(const item of data){
   const active=item.id===key;
   item.el.classList.toggle('hl',active);item.group.classList.toggle('hl',active);
  }
 }
 function load(current,parts,cable){
  state=current;clear();if(state.board||!state.labels)return;
  const offset=(key,x,y,z)=>new Point(x,y,z).add(parts.get(key).node.position);
  const center=key=>parts.get(key).box.getCenter(new Point());
  const add=(id,name,pos,side,dx=0,mini='')=>{
   const el=document.createElement('button'),group=svg('g'),line=svg('path'),dot=svg('circle');
   el.type='button';el.textContent=name;el.dataset.point=id;
   el.setAttribute('aria-label',(id.startsWith('@')?'Show ':id==='lead'?'Trace ':'Inspect ')+name);
   el.addEventListener('click',()=>ui.click(id));
   el.addEventListener('pointerenter',()=>ui.hover(id));
   el.addEventListener('pointerleave',()=>ui.hover(''));
   el.addEventListener('focus',()=>ui.hover(id));el.addEventListener('blur',()=>ui.hover(''));
   labels.append(el);dot.setAttribute('r','4.1');group.append(line,dot);lines.append(group);
   data.push({id,el,group,line,dot,pos,side,dx,name,mini});
  };
  // A label identifies a complete physical board, never an inferred track or pad.
  if(state.chip){
   const path=ctx.signals[state.chip-1].lines[state.line];
   path.forEach(([id],i)=>{
    const part=ctx.boards.find(t=>t.key===id);
    const title=({'frontend':'Frontend', 'ldo-a':'LDO V51','ldo-b':'LDO V22',
     'site-ldo':'LDO V5','direct-4k':'Carrier V18','direct-g':'Carrier V6',
     'daughter':'512 LDO','radio-logic':'Logic', 'site-flex':'Flex V4','pcb512':'PCB 512',
     'asic-bottom':'Inner','asic-top':'Outer'})[part.part]||part.name;
    const side=ctx.key==='direct'?(i===0?'right':'left'):ctx.key==='wireless'?(i?'right':'left'):
     id.startsWith('j')||id.startsWith('chip')?'right':id.startsWith('flex')?'top':'left';
    const at=id==='direct-g'?offset(id,12,1.6,16):center(id);
    if(id.startsWith('flex'))at.y=parts.get(id).box.max.y-1;
    add(id,(i+1)+' · '+title,at,side,0,(i+1)+' · '+title.replace(/ V\d+$/,''));
   });
   return;
  }
  if(!ctx.tethered){
   const label=(id,title,side,dy=0,small='',at=center(id))=>{
    if(parts.get(id).node.visible)add(id,title,at,side,dy,small);
   };
   if(ctx.key==='direct4k'){
    label('direct-4k','Carrier V18','left',54,'V18',offset('direct-4k',14,0,29));
    label('router','Router V6','left',-56);
    if(state.spread>=18){
     for(const [id,title,dy] of [['j3-outer','J3 · Outer',-22],['j3-inner','J3 · Inner',-9],
        ['j4-inner','J4 · Inner',9],['j4-outer','J4 · Outer',22]])label(id,title,'right',dy);
    }else if(state.view!=='carrier')add('@separate','4 ASIC boards',center('j3-outer'),'right',-20,'4 boards');
   }else if(ctx.key==='direct'){
    label('direct-g','Carrier V6','right',-20,'V6',offset('direct-g',12,1.6,16));
    label('daughter','512 LDO','left',-48);
    label('pcb512','PCB 512','left',54);
   }else{
    label('radio-logic','Logic board','left',-28,'Logic',offset('radio-logic',-3,1,-8));
    label('card-a','J2 · Card A','right',-42,'Card A');
    label('card-b','J3 · Card B','right',42,'Card B');
   }
   return;
  }
  const port=cable.j3.clone().add(parts.get('frontend').node.position);
  switch(state.view){
   case 'system':
   case 'host':{
    add('xem8310','XEM8310',offset('xem8310',-242,11,-36),'top',-24);
    add('hdmi','HDMI Extension Board',offset('hdmi',-186,-4,-6),'bottom',-30,'HDMI Extension');
    if(state.view==='host')break;
    add('lead','Type D · P3 → J3',cable.mid,'top',-28,'P3 → J3');
    add('frontend','Frontend FPGA',offset('frontend',-15,-1.55,11.18),'bottom',-12,'FPGA V29');
    add('@head',three?'Three sites':'4K headstage',three?center('chip2'):center('j4-outer'),'top',16,three?'3 sites':'4K stack');
    break;
   }
   case 'link':
    add('hdmi','P3 · J612',cable.p3,'top',12,'P3');
    add('frontend','J3 · Frontend FPGA',port,'bottom',17,'J3 · FPGA');
    add('@pins','Type D cable pins',cable.mid,'bottom',-96,'Cable pins');
    break;
   case 'head':
   case 'stack':{
    const front=offset('frontend',-18,-1.63,11.1);
    const power=three?'site-ldo':'ldo-'+ctx.key;
    add('frontend','Frontend FPGA',front,'left',50,'FPGA V29');
    add(power,three?'LDO V5':isB?'LDO V22':'LDO V51',offset(power,-16,2.8,-5),'left',-55);
    if(state.view==='stack')break;
    if(three){
     for(const [i,name] of [[3,'Spinal cord 2'],[2,'Spinal cord 1'],[1,'Brain']]){
      add('chip'+i,'J'+(i+2)+' · '+name,center('chip'+i),'right',(2-i)*16,'J'+(i+2));
     }
     add('flex2','Direct flex',new Point(29,28,0),'top',0,'Flex V4');
    }else{
     if(isB)add('router','Router V6',offset('router',8,0,6),'left',92);
     if(state.spread>=18){
      for(const [key,title,dy]of [['j4-outer','J4 · Outer',-26],['j4-inner','J4 · Inner',-8],['j3-inner','J3 · Inner',8],['j3-outer','J3 · Outer',26]])
       add(key,title,center(key),'right',dy);
     }else add('@separate','4 ASIC boards',center('j4-outer'),'right',-40,'4 boards');
    }
   }
  }
 }
 function place(w,h,project,vertical,visible){
  if(!data.length)return;
  const small=w<560||h<250;
  const pad=small?6:11;
  const spots=[];
  for(const item of data){
   const txt=small&&item.mini?item.mini:item.name;
   if(item.el.textContent!==txt)item.el.textContent=txt;
  }
  for(const item of data){
   const target=({'@pins':'lead','@head':three?'chip2':'j4-outer','@separate':ctx.tethered?'j4-outer':'j3-outer'})[item.id]||item.id;
   const point=project(item.pos);
   const p=visible?visible(target,point):point;
   if(!p){item.el.hidden=true;item.group.style.display='none';continue}
   const outside=p.x<-1||p.x>w+1||p.y<-1||p.y>h+1;
   const side=vertical?({top:'right',bottom:'left'}[item.side]||item.side):item.side;
   if(outside){item.el.hidden=true;item.group.style.display='none';continue}
   item.el.hidden=false;
   const width=item.el.offsetWidth,height=item.el.offsetHeight;
   const dy=clamp(h*.276,55,185);
   const margin=clamp(w*.025,10,48);
   let x=p.x+item.dx*(small?.46:1),y=p.y;
   if(side==='top')y=Math.min(h*.15,p.y-dy);
   if(side==='bottom')y=Math.max(h*.85,p.y+dy);
   if(side==='left'||side==='right'){
    const left=side==='left';
    x=left?width*.5+margin:w-width*.5-margin;
    y=p.y+item.dx*(small?.52:1);
    if(vertical){
     y=p.y-item.dx*(small?.32:.62);
     if(state.view==='link'&&item.id==='@pins')x=w-width*.5-margin;
    }
   }
   spots.push({...item,p,side,width,height,x,y});
  }
  // Portrait leaves more room above and below the stack. Sort the actual
  // projected centres, then split the label rows by available space.
  if(w<560&&h>=235&&!vertical&&!(state.spread>=18&&!state.chip&&['a','b','direct4k'].includes(ctx.key))&&(state.chip||!ctx.tethered||state.view==='head'||state.view==='stack')){
   const ordered=[...spots].sort((a,b)=>a.p.y-b.p.y);
   const need=items=>items.reduce((sum,item)=>sum+item.width+7,2*pad-7);
   let best=Infinity,split=0;
   for(let i=0;i<=ordered.length;i++){
    const up=ordered.slice(0,i),down=ordered.slice(i);
    const widthCost=100*(Math.max(need(up)-w,0)+Math.max(need(down)-w,0));
    const score=widthCost+Math.abs(i-ordered.length/2)*h*.25+up.reduce((s,item)=>s+item.p.y,0)+down.reduce((s,item)=>s+h-item.p.y,0);
    if(score<best){best=score;split=i}
   }
   ordered.forEach((o,i)=>{
    o.side=i<split?'top':'bottom';
    o.x=o.p.x;
    o.y=i<split?pad+o.height*.5+2:h-pad-o.height*.5-2;
   });
  }
  // Pack each edge in projection order. Shorter labels and a collision check
  // keep links tappable as the model is turned, panned or viewed in portrait.
  for(const edge of ['left','right','top','bottom']){
   const key=edge==='top'||edge==='bottom'?'x':'y';
   const measure=key==='x'?'width':'height',length=key==='x'?w:h;
   const pile=spots.filter(s=>s.side===edge).sort((a,b)=>a.p[key]-b.p[key]);
   let prior=pad;
   for(const o of pile){
    const r=o[measure]*.5;o[key]=Math.max(o[key],prior+r);
    prior=o[key]+r+7;
   }
   prior=length-pad;
   for(const o of pile.reverse()){
    const r=o[measure]*.5;o[key]=Math.min(o[key],prior-r);prior=o[key]-r-7;
   }
  }
  const taken=[];
  for(const {el,group,dot,line,p,side,width,height,x,y}of spots){
   const x0=Math.round(clamp(x-width*.5,pad,w-width-pad));
   const y0=Math.round(clamp(y-height*.5,pad,h-height-pad));
   const onLabel=(p.x>x0-3&&p.x<x0+width+3&&p.y>y0-3&&p.y<y0+height+3);
   const collides=taken.some(a=>!(a[0]>x0+width+4||a[2]<x0-4||a[1]>y0+height+5||a[3]<y0-5));
   if(collides||onLabel||width>w-pad*2||height>h-pad*2){
    el.hidden=true;group.style.display='none';continue;
   }
   taken.push([x0,y0,x0+width,y0+height]);
   group.style.display='';
   el.style.transform='translate('+x0+'px,'+y0+'px)';
   line.setAttribute('d','M'+p.x.toFixed(1)+' '+p.y.toFixed(1)+' L'+(x0+width/2).toFixed(1)+' '+(y0+height/2).toFixed(1));
   dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);
  }
 }
 return {load,place,hover,clear};
}
