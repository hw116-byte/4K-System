// Face images use the same orthographic scale and a common front origin.
// Use the transformed <img> rectangle, including object-fit letterboxing,
// so the inverse still works after a pinch, pan or viewport resize.
export function plane(image,frame,side){
 const r=image.getBoundingClientRect();
 if(!r.width||!r.height||!frame?.ppm)return null;
 const factor=Math.min(r.width/frame.width,r.height/frame.height);
 const ppm=factor*frame.ppm,sign=side?-1:1;
 const x0=r.left+r.width/2+sign*(frame.x-frame.width/2)*factor;
 const y0=r.top+r.height/2+(frame.y-frame.height/2)*factor;
 const point=([x,y])=>[x0+sign*x*ppm,y0+y*ppm];
 const inverse=(x,y)=>[(x-x0)/(sign*ppm),(y-y0)/ppm];
 const area=([x,y,a,b])=>{
  const [u,v]=point([x,y]),[j,k]=point([a,b]);
  return [Math.min(u,j),Math.min(v,k),Math.abs(j-u),Math.abs(k-v)];
 };
 return {ppm,point,inverse,area,side};
}
export function projectedPick(book,xy,side){
 const {index,raw}=book;
 const [x,y]=xy;
 const hit=index.pick(xy,Infinity,side?'B.Cu':'F.Cu',true);
 const matches=index.byPart.filter(obj=>{
  const [u,v,a,b]=obj.box;
  return obj.p[2]===side&&a>u&&b>v&&x>=u&&y>=v&&x<=a&&y<=b;
 }).map(obj=>({type:'part',i:obj.i}));
 // A still image cannot describe which enclosed contact is actually
 // visible. Offer the exact point separately from the footprint origin.
 if(matches.length>1)return {choices:matches.concat(hit?[hit]:[])};
 if(matches.length&&hit?.type==='pad'&&raw.pads[hit.i][0]!==matches[0].i)return {choices:[hit,...matches]};
 if(matches.length){
  const ref=book.description(matches[0]).model;
  if(hit?.type==='pad'&&/^(?:Footprint|Bond pads) only/.test(ref))return {choices:[hit]};
  return {choices:matches,under:hit};
 }
 return {choices:hit?[hit]:[]};
}
export function locateOnImage({host,image,frame,side,zoom,turn,enter,scale,disposed}){
 const area=document.createElement('div');
 area.className='unit-boundary';area.setAttribute('aria-hidden','true');area.hidden=true;
 host.append(area);
 const projection=()=>plane(image,frame,side);
 const measure=()=>{
  const m=projection();
  if(m)scale?.(m.ppm);
 };
 const hide=()=>{area.hidden=true};
 function draw(marker,choice){
  const m=projection(),r=host.getBoundingClientRect();
  hide();
  if(!m){marker.hidden=true;return}
  const [cx,cy]=m.point(choice.xy),x=cx-r.left,y=cy-r.top;
  marker.hidden=x<0||x>r.width||y<0||y>r.height;
  if(marker.hidden)return;
  marker.style.left=x+'px';marker.style.top=y+'px';
  if(choice.type==='part'){
   const [u,v,w,h]=m.area(choice.box);
   if(w>24&&h>10||h>24&&w>10){
    area.hidden=false;
    Object.assign(area.style,{left:u-r.left+'px',top:v-r.top+'px',width:w+'px',height:h+'px'});
   }
  }
 }
 function hit(event){
  const m=projection();
  return m?.inverse(event.clientX,event.clientY);
 }
 function center(record){
  if(disposed?.())return;
  const m=projection();if(!m)return;
  zoom(record,m);
 }
 return {draw,hide,hit,center,turn,enter,side,measure,dispose:()=>area.remove()};
}
