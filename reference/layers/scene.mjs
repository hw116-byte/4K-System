import {paint,plane,outlinePath,physicalOutline,mm,cleanNum} from './vectors.mjs?v=5';
import {section} from './section.mjs?v=5';
import {framePlane,readPlane,frameStack,readStack} from '../studio/framing.mjs?v=5.7';

const rad=Math.PI/180,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const position=(m,x,y)=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f];
const inPlane=(m,x,y)=>position(m.inverse(),x,y);
const mix=(a,b,q)=>a+(b-a)*q;
function gradient(ctx,w,h,colors){
 const g=ctx.createLinearGradient(0,0,w,h*.75);
 colors.forEach(([t,c])=>g.addColorStop(t,c));return g;
}
const foil=[[0,'#e2a275'],[.16,'#f2c597'],[.37,'#d68d61'],[.53,'#f5cb9f'],[.76,'#dd9968'],[1,'#a85e34']];
const mask=[[0,'#1d4d47'],[.34,'#143e37'],[.54,'#23574e'],[1,'#0b322e']];
const core=[[0,'#283333'],[.38,'#384341'],[.77,'#263333'],[1,'#1c2929']];
const cut=[[0,'#87532b'],[.46,'#d69b61'],[1,'#724325']];
const labels=['Front copper','Back copper'];
export const faceName=(d,k)=>{
 if(k==='F.Cu')return labels[0];
 if(k==='B.Cu')return labels[1];
 if(k==='Edge.Cuts')return 'Board outline';
 if(k.startsWith('In'))return 'Inner copper '+parseInt(k.slice(2),10);
 const suffix={Mask:'mask openings',Paste:'paste',Fab:'assembly',Silkscreen:'silkscreen',Courtyard:'courtyard'}[k.split('.')[1]];
 return suffix?(k.startsWith('F.')?'Front ':'Back ')+suffix:k;
};
export const compactName=(d,k)=>d.aliases[k]!==k?d.aliases[k]:faceName(d,k);
export function layerTitle(d,k){
 const i=d.copper.indexOf(k);
 if(i===-1)return faceName(d,k);
 const text=compactName(d,k);
 return new RegExp('^L'+(i+1)+'(?:$|[^0-9])','i').test(text)?text:'L'+(i+1)+' · '+text;
}
function colorFor(ctx,w,h,k){
 if(k.endsWith('.Cu'))return gradient(ctx,w,h,foil);
 if(k.endsWith('Mask'))return '#89dec0';
 if(k.endsWith('Paste'))return '#d3d8df';
 if(k.endsWith('Silkscreen'))return '#f7f5df';
 if(k==='Edge.Cuts')return '#074c93';
 if(k.includes('Courtyard'))return '#73399e';
 return '#25333b';
}
export function artwork(context,p,shape,k,w,h,mini=false,flat=false){
 const c=context,technical=k.includes('Fab')||k.includes('Courtyard')||k==='Edge.Cuts';
 const outer=k.startsWith('F.')||k.startsWith('B.');
 const bg=technical?'#ffffff':gradient(c,w,h,outer?mask:core);
 c.save();
 if(!mini&&flat&&!technical){
  c.shadowColor='rgba(12,22,34,.23)';
  c.shadowBlur=15;c.shadowOffsetY=6;
 }
 c.fillStyle=bg;c.fill(p,'evenodd');
 c.shadowColor='transparent';
 if(!technical){c.clip(p,'evenodd')}
 if(shape)paint(c,shape,colorFor(c,w,h,k),bg);
 c.restore();
 if(technical&&k!=='Edge.Cuts'){
  c.save();c.lineWidth=.052;c.strokeStyle='#a6aeb3';c.stroke(p);c.restore();
 }
}
function cacheTile(path,shape,id,w,h,edge){
 const ratio=edge/Math.max(w,h),{canvas,ctx}=plane(w,h,ratio);
 artwork(ctx,path,shape,id,w,h,true,false);return canvas;
}
// A soft, board-shaped shadow is shared by all sheets. Translate it by
// the projected gap so cutouts and irregular contours follow the pose.
function softProfile(path,w,h,size,blur){
 const px=size/Math.max(w,h),pad=blur*2.4/px;
 const {canvas,ctx}=plane(w+2*pad,h+2*pad,px);
 ctx.save();
 ctx.translate(pad,pad);
 const shift=canvas.width*2;
 ctx.translate(-shift/(canvas.width/(w+2*pad)),0);
 ctx.fillStyle='#061525';ctx.shadowColor='#081b24';ctx.shadowOffsetX=shift;
 ctx.shadowBlur=blur;ctx.fill(path,'evenodd');
 ctx.restore();return {canvas,pad};
}
export function tinyPreview(canvas,board,shape,id){
 const w=mm(board.size[0]),h=mm(board.size[1]);
 const factor=Math.min(canvas.width/w,canvas.height/h);
 const c=canvas.getContext('2d');
 c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height);
 c.setTransform(factor,0,0,factor,(canvas.width-w*factor)/2,(canvas.height-h*factor)/2);
 artwork(c,id.endsWith('.Cu')?physicalOutline(board):outlinePath(board.outline),shape,id,w,h,true);
}
export function drawStage(host,cb){
 const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const pointerMap=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let cast,ground,progress=[],transition=null;
 let d,cache,state,w=0,h=0,W=1,H=1,path,pixelRatio=1,angle=0,pitch=17,zoom=1,pan=[0,0],hover=-1;
 let focusBox=null,flatPose=null,stackPoses=[],sectionBoxes=[],heading=[],perimeter;
 let drawing=new Map(),tiles=new Map(),frame=0,generation=0,pointer=null,activeLayer=0,lockZoom=false;
 let loaded=false;
 let manual=false,restorePose=null,code='',reported='';
 function automatic(){manual=false;restorePose=null;code=''}
 function moved(){manual=true;restorePose=null;focusBox=null}
 function openCamera(value){
  if(!d||!state||state.view==='section')return false;
  const plate=state.view==='flat';
  const pose=plate?readPlane(value,w,h):readStack(value);
  if(!pose)return false;
  moved();restorePose=pose;code=value;
  if(!plate){angle=pose.angle;pitch=pose.pitch;zoom=pose.zoom}
  repaint();return true;
 }
 function camera(flush=false){
  if(flush&&manual&&frame){cancelAnimationFrame(frame);paintScene()}
  return code;
 }
 const annotations=host.querySelector('.labels'),scale=host.querySelector('.ruler'),measure=host.querySelector('.measure');
 const navigator=host.querySelector('#navigator'),map=navigator.querySelector('canvas');
 const mapText=navigator.querySelector('span');
 let navState=null,navTile=null;
 const repaint=()=>{if(!frame)frame=requestAnimationFrame(paintScene)};
 function queue(names){
  if(!cache)return;
  canvas.dataset.drawn='0';
  const step=++generation;
  const pending=names.filter(k=>!drawing.has(k));
  loaded=!pending.length;
  if(loaded){cb.loaded(true);repaint();return}
  cb.loaded(false);
  Promise.all(pending.map(k=>cache.drawing(k))).then(vectors=>{
   if(step!==generation)return;
   pending.forEach((key,i)=>drawing.set(key,vectors[i]));
   loaded=true;cb.loaded(true);repaint();
  }).catch(e=>{if(step===generation&&e.name!=='AbortError')cb.error(e)});
 }
 function close(){
  automatic();reported='';
  generation++;tiles.forEach(t=>{t.width=t.height=1});tiles.clear();drawing.clear();cache=null;
  loaded=false;d=null;state=null;pointerMap.clear();pointer=null;
  for(const surface of [cast,ground])if(surface)surface.canvas.width=0;
  cast=ground=null;transition=null;progress=[];
  navState=null;navigator.hidden=true;if(navTile)navTile.canvas.width=0;navTile=null;
  annotations.replaceChildren();heading=[];focusBox=null;flatPose=null;stackPoses=[];sectionBoxes=[];activeLayer=0;
 }
 function prepare(board,data,view){
  close();d=board;cache=data;state=view;
  [w,h]=d.size.map(mm);path=physicalOutline(d);perimeter=outlinePath(d.outline);
  cast=softProfile(path,w,h,350,24);ground=softProfile(path,w,h,288,41);
  reset();show(state,true);
 }
 function reset(){
  automatic();
  pan=[0,0];zoom=1;angle=w/h<.73?-65:-20;pitch=17;focusBox=null;
  hover=-1;lockZoom=false;pointer=null;repaint();
 }
 const paired=s=>s?.view==='flat'&&s.reveal!=null?s.against:'';
 function show(next,force=false){
  const before=state;
  state=next;
  if(!d)return;
  const mode=before?.view!==state.view;
  if(mode||force){
   if(mode)reset();
   annotations.replaceChildren();heading=[];stackPoses=[];sectionBoxes=[];flatPose=null;hover=-1;
   scale.hidden=true;measure.hidden=true;
  }
  const n=d.copper.indexOf(state.layer);
  if(force||mode||reduced.matches||state.view!=='stack'){
   transition=null;progress=d.copper.map((_,i)=>i===n?1:0);
  }else if(n!==activeLayer&&n>=0){
   transition={start:performance.now(),from:[...progress]};
  }
  if(n>=0&&n!==activeLayer)activeLayer=n;
  if(mode||force||state.view==='flat'&&(before?.layer!==state.layer||paired(before)!==paired(state)))
   queue(state.view==='stack'?d.copper:state.view==='flat'?[state.layer,paired(state)].filter(Boolean):[]);
  if(force||mode||before?.layer!==state.layer||before?.view!==state.view)cb.resetHint();
  repaint();
 }
 function scaleDraw(pxmm){
  if(!Number.isFinite(pxmm)||pxmm<.001){scale.hidden=true;return}
  const ideal=(W>590?90:56)/pxmm;
  const p=10**Math.floor(Math.log10(ideal));
  const value=[5,2,1].find(n=>n*p<=ideal)*p;
  scale.style.setProperty('--bar',Math.round(value*pxmm*100)/100+'px');
  scale.querySelector('span').textContent=cleanNum(value,4)+' mm';
  scale.hidden=false;
 }
 function markLines(){
  if(heading.length===d.copper.length)return;
  annotations.replaceChildren();
  heading=d.copper.map((key,i)=>{
   const b=document.createElement('button');b.type='button';
   b.setAttribute('aria-label','Select '+layerTitle(d,key));b.title=layerTitle(d,key);
   b.textContent='L'+(i+1);b.dataset.number=i;
   b.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=i;repaint()}};
   b.onpointerleave=()=>{hover=-1;repaint()};
   b.onclick=()=>cb.choose(key);b.tabIndex=-1;annotations.append(b);return b;
  });
 }
 function paintStack(){
  const n=d.copper.length,ang=angle*rad,ct=Math.cos(ang),st=Math.sin(ang),ch=Math.cos(pitch*rad),sh=Math.sin(pitch*rad);
  if(transition){
   const t=clamp((performance.now()-transition.start)/360,0,1);
   progress=transition.from.map((v,i)=>mix(v,i===activeLayer?1:0,1-(1-t)**3));
   if(t<1&&!reduced.matches)repaint();else transition=null;
  }
  const ax=Math.abs(w*ct)+Math.abs(h*st),ay=Math.abs(w*st)+Math.abs(h*ct);
  const small=W<650||H<370;
  const dots=state.labels&&zoom<=1.33,side=dots?(small?49:90):0;
  const full=Math.max(w,h),gap=full*(.017+state.spread/100*(n<4?.35:n<=6?.213:n<10?.16:n>10?.103:.119));
  const steps=(n-1)*gap*ch,dy=steps+ay*sh;
  const yPad=Math.min(H*.068,40),xPad=Math.min(W*.06,68);
  const factor=Math.max(.001,Math.min((W-2*xPad-side)/ax,(H-2*yPad)/dy))*zoom;
  if(restorePose?.offset){
   pan=restorePose.offset.map(q=>q*full*factor);restorePose=null;
  }
  if(manual){
   const px=(W*.37+ax*factor*.5),py=(H*.36+dy*factor*.5);
   pan=[clamp(pan[0],-px,px),clamp(pan[1],-py,py)];
   code=frameStack(angle,pitch,zoom,pan,full*factor);
  }
  const cx=W*.5+pan[0]-side*.36,cy=H*.488+pan[1];
  const offset=gap*ch*factor;
  const dw=ax*factor;
  const frame=ctx;
  const picked=!!state.overlay,slides=progress.map((q,i)=>!i||picked?0:-q*Math.min(dw*.15,86,W*.092)*Math.min(1,state.spread/30));
  const shaded=profile=>frame.drawImage(profile.canvas,-profile.pad,-profile.pad,w+2*profile.pad,h+2*profile.pad);
  frame.save();
  frame.translate(cx+dw*.023+slides[n-1],cy+steps*factor/2+Math.min(30,H*.057));
  frame.transform(ct*factor,st*sh*factor,-st*factor,ct*sh*factor,0,0);
  frame.translate(-w/2,-h/2);frame.globalAlpha=.235;shaded(ground);frame.restore();
  stackPoses.length=n;
  // Keep each drawing on its own exact mm plane. Distance between planes is illustrative.
  for(let i=n-1;i>=0;i--){
   const key=d.copper[i],y=cy+(i-(n-1)*.5)*offset;
   const wanted=i===activeLayer;
   const hovering=i===hover&&hover!==activeLayer;
   const xshift=slides[i];
   const m=new DOMMatrix([ct*factor,st*sh*factor,-st*factor,ct*sh*factor,cx+xshift,y]);
   m.translateSelf(-w/2,-h/2);
   const extreme=d.outline[0][0];
   let right=[-Infinity,0];
   for(let j=0;j<extreme.length;j+=2){
    const q=position(m,mm(extreme[j]),mm(extreme[j+1]));
    if(q[0]>right[0])right=q;
   }
   stackPoses[i]={m,key,point:right};
   if(!loaded&&!drawing.has(key))continue;
   if(!tiles.has(key)){
    const edge=n>=12?1240:1450;
    tiles.set(key,cacheTile(path,drawing.get(key),key,w,h,Math.min(edge,Math.max(810,Math.round(W*pixelRatio)))));
   }
   const tile=tiles.get(key);
   frame.save();
   const depth=clamp(factor*full*.005,1.2,4.6);
   const dim=progress.slice(i+1).reduce((a,b)=>a+b,0);
   const alpha=picked?(wanted?.97:.76):1-.68*dim;
   frame.globalAlpha=alpha;
   frame.transform(m.a,m.b,m.c,m.d,m.e,m.f);
   frame.save();frame.translate(st*depth/(factor*sh),ct*depth/(factor*sh));
   frame.fillStyle=gradient(frame,w,h,cut);
   frame.fill(path,'evenodd');frame.restore();
   frame.imageSmoothingEnabled=true;frame.imageSmoothingQuality='high';
   frame.drawImage(tile,0,0,w,h);
   if(i>0&&offset<ay*factor*sh*1.32&&!picked){
    const dx=slides[i-1]-xshift+offset*.11,dy=-offset*.81;
    frame.save();frame.clip(path,'evenodd');
    frame.translate((ct*dx+st*dy/sh)/factor,(-st*dx+ct*dy/sh)/factor);
    frame.globalAlpha=alpha*(.29-.2*dim)*Math.min(1,state.spread/25);
    shaded(cast);frame.restore();
   }
   if(hovering||wanted&&activeLayer>0){
    frame.save();frame.lineJoin='round';frame.lineWidth=(hovering?1.6:1.35)/factor;
    frame.strokeStyle=hovering?'#0071e3':'#1588ed';frame.stroke(path);frame.restore();
   }
   if(picked)state.overlay.paint(frame,key,factor,true);
   frame.restore();
  }
  markLines();
  if(!dots||!loaded){
   annotations.hidden=true;
  }else{
   annotations.hidden=false;
   const sep=innerWidth<=800?24:28;
   const skip=Math.max(1,Math.ceil((sep-1)/Math.max(1,offset)),Math.ceil(n*sep/Math.max(1,H-6)));
   const show=stackPoses.map((_,i)=>i===0||i===n-1||i===activeLayer||i===hover||i%skip===0);
   if(offset<16&&n>5)show.forEach((_,i)=>{show[i]=i===0||i===n-1||i===activeLayer||i===hover});
   for(let i=n-2;i>0&&show.filter(Boolean).length*sep>H-6;i--){
    if(i!==activeLayer&&i!==hover)show[i]=false;
   }
   const ys=stackPoses.map(row=>row.point[1]);
   let ymax=H-15;
   for(let i=n-1;i>=0;i--)if(show[i]){ys[i]=Math.min(ys[i],ymax);ymax=ys[i]-sep}
   let ymin=15;
   for(let i=0;i<n;i++)if(show[i]){ys[i]=Math.max(ys[i],ymin);ymin=ys[i]+sep}
   const lx=Math.min(W-(small?39:48),cx+dw*.5+(small?18:49));
   for(let i=0;i<n;i++){
    const a=heading[i],q=stackPoses[i].point,sy=ys[i];
    a.hidden=!show[i]||sy>H-9||q[0]>lx-4||q[1]<4||q[1]>H-4;
    if(a.hidden)continue;
    a.style.transform='translate('+lx+'px,'+sy+'px) translateY(-50%)';
    a.setAttribute('aria-pressed',String(i===activeLayer));a.classList.toggle('over',hover===i);
    frame.save();frame.lineWidth=i===activeLayer||i===hover?1.35:.85;
    frame.strokeStyle=i===activeLayer||i===hover?'#0071e3':'#a7adb3';
    frame.beginPath();frame.moveTo(q[0]+1,q[1]);frame.lineTo(mix(q[0],lx,.68),sy);frame.lineTo(lx-1,sy);frame.stroke();
    frame.restore();
   }
  }
 }
 function drawSingle(){
  const a=state.rotation*rad,ct=Math.cos(a),st=Math.sin(a),side=state.flip?-1:1;
  const model=cb.comparison?.stage(state),[fw,fh]=model?model.extent:[w,h];
  const aw=Math.abs(fw*ct)+Math.abs(fh*st),ah=Math.abs(fh*ct)+Math.abs(fw*st);
  const pad=W<600?12:28,fit=Math.min((W-2*pad)/aw,(H-2*Math.min(pad,H*.09))/ah);
  // Preserve the physical scale under the cursor at a non-default zoom.
  if(flatPose&&flatPose.mounted!==!!model&&zoom!==1&&fit>.001)zoom=clamp(flatPose.factor/fit,.6,60);
  if(restorePose?.xy){
   const {span,xy:[x,y]}=restorePose;
   const dx=(x-w/2)*side,dy=y-h/2;
   zoom=clamp(Math.min(W,H)/(span*Math.max(fit,.001)),.6,60);
   const step=zoom*Math.max(.001,fit);
   pan=[-(ct*dx-st*dy)*step,H*.017-(st*dx+ct*dy)*step];
   restorePose=null;
  }
  const factor=Math.max(.001,fit)*zoom;
  if(manual){
   const rim=Math.min(W,H)*.43;
   const px=aw*factor*.5+rim,py=ah*factor*.5+rim;
   pan=[clamp(pan[0],-px,px),clamp(pan[1],H*.017-py,H*.017+py)];
  }
  const m=new DOMMatrix([ct*factor*side,st*factor*side,-st*factor,ct*factor,W*.5+pan[0],H*.483+pan[1]]);
  m.translateSelf(-w/2,-h/2);
  flatPose={m,factor,fit,mounted:!!model};
  if(manual)code=framePlane(inPlane(m,W/2,H/2),Math.min(W,H)/factor,w,h);
  if(focusBox&&!lockZoom){
   const [x0,y0,x1,y1]=focusBox;
   const extX=Math.max(1.5,(x1-x0)*1.42),extY=Math.max(1.5,(y1-y0)*1.42);
   const fx=(W-2*pad)/(Math.abs(ct)*extX+Math.abs(st)*extY);
   const fy=(H-2*pad)/(Math.abs(st)*extX+Math.abs(ct)*extY);
   zoom=clamp(Math.min(fx,fy)/fit,1,45);
   const qx=(x0+x1-w)/2,qy=(y0+y1-h)/2;
   pan=[-(ct*side*qx-st*qy)*fit*zoom,-(st*side*qx+ct*qy)*fit*zoom];
   lockZoom=true;return drawSingle();
  }
  const overlay=cb.meter?.active?null:state.overlay;
  const other=paired(state),shape=drawing.get(state.layer);
  // Clip in screen space. Every drawing, mask opening and selected pad
  // uses the exact same board-to-screen matrix, including the mirror.
  function sheet(key,start,end){
   const layer=drawing.get(key);
   if(!layer||start>=end)return;
   ctx.save();
   if(other){
    ctx.beginPath();ctx.rect(start,-1,end-start,H+2);ctx.clip();
   }
   ctx.save();ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
   artwork(ctx,key.endsWith('.Cu')?path:perimeter,layer,key,w,h,false,true);
   overlay?.paint(ctx,key,factor,false);ctx.restore();
   if(other)overlay?.marker(ctx,m,W,H,key);
   ctx.restore();
  }
  if(other){
   const edge=Math.round(W*cb.comparison.fraction*pixelRatio)/pixelRatio;
   sheet(other,-1,edge);sheet(state.layer,edge,W+1);
  }else sheet(state.layer,-1,W+1);
  if(shape&&model)cb.comparison.paint(ctx,m,W,H,zoom,overlay);
  if(cb.meter?.active)cb.meter.visual(m,W,H);
  else if(!other&&overlay?.marker)overlay.marker(ctx,m,W,H,state.layer);
  scaleDraw(factor);
  if(zoom>=1.65&&shape)drawNavigator(m,shape);
 }
 function drawNavigator(m,shape){
  navigator.hidden=false;
  const {width:nw,height:nh}=map.getBoundingClientRect(),ratio=2;
  if(nw<1||nh<1)return;
  const f=Math.min((nw-3)/w,(nh-3)/h),x=(nw-w*f)/2,y=(nh-h*f)/2;
  const geo=ctx=>ctx.setTransform(f*ratio,0,0,f*ratio,x*ratio,y*ratio);
  if(map.width!==Math.round(nw*ratio)||map.height!==Math.round(nh*ratio)){
   map.width=Math.round(nw*ratio);map.height=Math.round(nh*ratio);navTile=null;
  }
  const c=map.getContext('2d',{willReadFrequently:true});
  if(!navTile||navTile.key!==state.layer){
   const cached=document.createElement('canvas');cached.width=map.width;cached.height=map.height;
   const a=cached.getContext('2d',{willReadFrequently:true});geo(a);
   artwork(a,state.layer.endsWith('.Cu')?path:perimeter,shape,state.layer,w,h,true);
   navTile={key:state.layer,canvas:cached};
  }
  c.resetTransform();c.clearRect(0,0,map.width,map.height);c.drawImage(navTile.canvas,0,0);
  const corners=[[0,0],[W,0],[W,H],[0,H]].map(q=>inPlane(m,...q));
  const xx=corners.map(q=>q[0]),yy=corners.map(q=>q[1]);
  const left=Math.min(...xx),top=Math.min(...yy),width=Math.max(...xx)-left,height=Math.max(...yy)-top;
  navState={f,x,y,left,top,width,height};
  geo(c);
  c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
  c.fillStyle='rgba(12,22,32,.4)';c.beginPath();c.rect(0,0,w,h);c.rect(left,top,width,height);c.fill('evenodd');c.restore();
  const l=clamp(left,0,w),t=clamp(top,0,h),r=clamp(left+width,0,w),b=clamp(top+height,0,h);
  if(l<r&&t<b){
   c.strokeStyle='#fff';c.lineWidth=2.6/f;c.strokeRect(l,t,r-l,b-t);
   c.strokeStyle='#0071e3';c.lineWidth=1.24/f;c.strokeRect(l,t,r-l,b-t);
  }
  mapText.textContent=cleanNum(zoom,1)+'×';
 }
 function panTo(x,y){
  if(!flatPose)return;
  const {m}=flatPose;
  const a=clamp(x,0,w)-w/2,b=clamp(y,0,h)-h/2;
  moved();pan=[-m.a*a-m.c*b,-m.b*a-m.d*b];repaint();
 }
 function navigate(e){
  if(!navState)return;
  const b=map.getBoundingClientRect(),{f,x,y}=navState;
  panTo((e.clientX-b.left-x)/f,(e.clientY-b.top-y)/f);
 }
 navigator.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  navigator.setPointerCapture(e.pointerId);navigate(e);
 });
 navigator.addEventListener('pointermove',e=>{if(navigator.hasPointerCapture(e.pointerId))navigate(e)});
 navigator.addEventListener('keydown',e=>{
  if(!navState||!e.key.startsWith('Arrow'))return;
  const {left,top,width,height}=navState;
  const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
  e.preventDefault();panTo(left+width*(.5+dx*.35),top+height*(.5+dy*.35));
 });
 navigator.addEventListener('click',e=>{if(!e.detail)panTo(w/2,h/2)});
 function paintScene(){
  frame=0;
  if(!d||W<2||H<2)return;
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  ctx.clearRect(0,0,W+1,H+1);
  annotations.hidden=state.view!=='stack';scale.hidden=true;
  if(state.view!=='flat'||zoom<1.65||!loaded)navigator.hidden=true;
  if(state.view==='stack')paintStack();
  else if(state.view==='flat')drawSingle();
  else sectionBoxes=section(ctx,W,H,d,state,hover);
  canvas.dataset.drawn=loaded?'1':'0';
  cb.zoomed(zoom);
  if(reported!==code){reported=code;cb.camera?.(code)}
 }
 function resize(){
  const bounds=host.getBoundingClientRect();
  const preserve=manual&&code&&(W!==Math.round(bounds.width)||H!==Math.round(bounds.height));
  W=Math.round(bounds.width);H=Math.round(bounds.height);
  if(W<5||H<5)return;
  const r=Math.min(2.5,Math.max(1.4,devicePixelRatio||1),Math.sqrt(3600000/(W*H)));
  pixelRatio=r;canvas.width=Math.round(W*r);canvas.height=Math.round(H*r);
  if(preserve)openCamera(code);
  if(focusBox)lockZoom=false;
  repaint();
 }
 const observer=new ResizeObserver(resize);observer.observe(host);
 function pick(x,y){
  if(!d||!loaded)return -1;
  if(state.view==='section')return sectionBoxes.find(q=>x>=q[0]&&x<=q[2]&&y>=q[1]&&y<=q[3])?.[4]??-1;
  if(state.view==='flat')return -1;
  ctx.save();ctx.resetTransform();
  for(let i=0;i<stackPoses.length;i++){
   if(!stackPoses[i])continue;
   const [sx,sy]=inPlane(stackPoses[i].m,x,y);
   if(sx>=0&&sx<=w&&sy>=0&&sy<=h&&ctx.isPointInPath(path,sx,sy,'evenodd')){ctx.restore();return i}
  }
  ctx.restore();return -1;
 }
 function setZoom(value,x=W/2,y=H/2){
  if(state?.view==='section')return;
  const next=clamp(value,.6,state?.view==='flat'?60:6);
  const cy=state.view==='flat'?H*.483:H*.488;
  const q=next/zoom;pan=[x-W/2-(x-W/2-pan[0])*q,y-cy-(y-cy-pan[1])*q];
  zoom=next;moved();repaint();
 }
 function zoomTo(box){if(!box)return;automatic();focusBox=box;lockZoom=false;repaint()}
 function point(e){
  const b=canvas.getBoundingClientRect();return[(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height];
 }
 function dragStart(e){
  if(!state||!loaded||e.button===1)return;
  const [x,y]=point(e);
  canvas.setPointerCapture(e.pointerId);
  pointerMap.set(e.pointerId,[x,y]);
  if(cb.meter?.active){cb.meter.hover();measure.hidden=true}
  pointer={x,y,angle,pitch,pan:[...pan],moved:false,time:performance.now(),button:e.button,slide:e.shiftKey};
  if(pointerMap.size>1){
   const [a,b]=[...pointerMap.values()];
   pointer.pinch=Math.hypot(b[0]-a[0],b[1]-a[1]);
   pointer.mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   pointer.zoom=zoom;pointer.moved=true;
  }
  hover=-1;canvas.classList.add('drag');
 }
 function dragMove(e){
  const [x,y]=point(e);
  if(!pointer||!pointerMap.has(e.pointerId)){
   if(e.pointerType==='mouse'&&state?.view!=='flat'){
    const i=pick(x,y);
    if(i!==hover){hover=i;canvas.classList.toggle('pressable',i>=0&&state?.view==='section');repaint()}
   }
   if(state?.view==='flat'&&flatPose&&e.pointerType==='mouse'){
    const [a,b]=inPlane(flatPose.m,x,y);
    const match=cb.meter?.active?cb.meter.hover([a,b],flatPose.factor,e):'';
    measure.hidden=!match&&(a<0||b<0||a>w||b>h);
    if(!measure.hidden)measure.textContent=match||a.toFixed(2)+' × '+b.toFixed(2)+' mm';
   }
   return;
  }
  pointerMap.set(e.pointerId,[x,y]);
  if(pointerMap.size>1&&pointer.pinch&&state.view!=='section'){
   const [a,b]=[...pointerMap.values()];
   const q=Math.hypot(b[0]-a[0],b[1]-a[1])/pointer.pinch;
   zoom=clamp(pointer.zoom*q,.6,state.view==='flat'?60:6);
   const origin=[W/2,state.view==='flat'?H*.483:H*.488];
   pan=[0,1].map(j=>((a[j]+b[j])/2-origin[j])-(pointer.mid[j]-origin[j]-pointer.pan[j])*zoom/pointer.zoom);
   moved();repaint();return;
  }
  if(pointer.pinch)return;
  const dx=x-pointer.x,dy=y-pointer.y;
  if(!pointer.moved&&Math.hypot(dx,dy)<4)return;
  pointer.moved=true;
  if(state.view!=='section')moved();
  if(state.view==='stack'&&!pointer.button&&!pointer.slide){
   angle=pointer.angle+dx*.39;
   pitch=clamp(pointer.pitch-dy*.21,4,79);
  }else if(state.view!=='section')pan=[pointer.pan[0]+dx,pointer.pan[1]+dy];
  repaint();
 }
 function dragEnd(e){
  if(!pointerMap.delete(e.pointerId))return;
  if(pointerMap.size)return;
  const p=pointer;pointer=null;
  canvas.classList.remove('drag');
  if(!p||p.moved||p.button||e.type!=='pointerup')return;
  const [x,y]=point(e);
  if(state.view==='flat'&&flatPose){
   const tap=cb.meter?.active?cb.meter.hit:cb.inspect;
   tap(inPlane(flatPose.m,x,y),flatPose.factor,e);return;
  }
  const hit=pick(x,y);
  if(hit>=0){
   if(state.view==='section'&&hit>=1000)cb.via(hit-1000);
   else if(state.view==='section')cb.section(hit);
   else cb.choose(d.copper[hit]);
  }
 }
 canvas.addEventListener('pointerdown',dragStart);
 canvas.addEventListener('pointermove',dragMove);
 canvas.addEventListener('pointerup',dragEnd);canvas.addEventListener('pointercancel',dragEnd);
 canvas.addEventListener('lostpointercapture',dragEnd);
 canvas.addEventListener('pointerleave',()=>{hover=-1;canvas.classList.remove('pressable');measure.hidden=true;cb.meter?.hover();repaint()});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('wheel',e=>{
  if(!state||state.view==='section'||(innerWidth<=740&&!e.ctrlKey&&!e.metaKey))return;
  e.preventDefault();const [x,y]=point(e);
  setZoom(zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-100,100)*.0032),x,y);
 },{passive:false});
 canvas.addEventListener('dblclick',e=>{
  if(!state||cb.meter?.active)return;
  if(state.view==='flat')setZoom(zoom<3?zoom*2:1,...point(e));
  else if(state.view==='stack')cb.isolate();
 });
 canvas.addEventListener('keydown',e=>{
  if(!state)return;
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();cb.step(e.key==='ArrowDown'?1:-1)}
  else if(e.key==='+'||e.key==='='){e.preventDefault();setZoom(zoom*1.25)}
  else if(e.key==='-'){e.preventDefault();setZoom(zoom/1.25)}
  else if(e.key==='0'){e.preventDefault();reset()}
  else if(e.key==='Enter'&&state.view==='stack'){e.preventDefault();cb.isolate()}
  else if(['ArrowRight','ArrowLeft'].includes(e.key)&&state.view==='stack'){
   e.preventDefault();moved();angle+=(e.key==='ArrowRight'?1:-1)*15;repaint();
  }
 });
 return {prepare,close,show,reset,repaint,resize,zoomTo,camera,openCamera,zoomBy:q=>setZoom(zoom*q),highlight:(i)=>{hover=i;repaint()},
   project:(x,y)=>flatPose&&position(flatPose.m,x,y),resolution:()=>flatPose?.factor||0};
}
