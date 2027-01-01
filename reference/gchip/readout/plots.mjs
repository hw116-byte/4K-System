import {channel,position,clocks} from './record.mjs?v=5';
const NS='http://www.w3.org/2000/svg',fmt=v=>v.toLocaleString('en-US');
function node(name,cls,text){
 const e=document.createElement(name);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;
}
function svg(parent,tag,props={},label){
 const e=document.createElementNS(NS,tag);
 for(const [key,val]of Object.entries(props))e.setAttribute(key,val);
 if(label!=null)e.textContent=label;parent.append(e);return e;
}
const clamp=(n,a,b)=>Math.min(b,Math.max(n,a));
const stops=[[32,83,150],[96,162,203],[209,227,230],[247,203,119],[181,88,34]];
export function color(v){
 const x=clamp((v-1984)/32,0,4),a=Math.min(3,Math.floor(x)),f=x-a;
 return 'rgb('+stops[a].map((k,i)=>Math.round(k*(1-f)+stops[a+1][i]*f)).join(',')+')';
}
export function matrix(root,choose){
 const cells=new Array(512);
 let compact=null,prev=null,target=0,press=null;
 function build(small){
  root.replaceChildren();compact=small;
  const cols=small?8:16;
  for(let start=0;start<16;start+=cols){
   const section=node('div','adc-grid-block');
   section.setAttribute('aria-hidden','true');
   section.style.setProperty('--groups',cols);
   const labels=node('div','adc-line adc-labels');
   labels.append(node('span','adc-lane','G'));
   labels.firstChild.title='Group number';
   for(let g=start;g<start+cols;g++)labels.append(node('span','adc-column',g));
   section.append(labels);
   for(let line=0;line<8;line++){
    const lane=node('div','adc-line');lane.dataset.lane=line;
    lane.append(node('span','adc-lane','D'+(line+1)));
    for(let group=start;group<start+cols;group++){
     const set=node('div','adc-group');
     for(let word=0;word<4;word++){
      const ch=channel(line,group,word);
      const box=node('i','adc-cell');box.dataset.ch=ch;box.append(node('i'));set.append(box);cells[ch]=box;
     }
     lane.append(set);
    }
    section.append(lane);
   }
   root.append(section);
  }
  prev=null;
 }
 function plot(row,ch){
  const small=root.clientWidth<565;
  if(compact!==small)build(small);
  if(prev!==row){
   for(const [i,box]of cells.entries()){
    box.firstChild.style.backgroundColor=color(row[i]);
    box.title='Channel '+i+' · '+fmt(row[i]);
   }
   prev=row;
  }
  cells[target]?.classList.remove('selected');target=ch;cells[ch].classList.add('selected');
  const {line,group,word}=position(ch);
  root.setAttribute('aria-valuenow',ch);
  root.setAttribute('aria-valuetext','Channel '+ch+', code '+row[ch]+', D'+(line+1)+', group '+group+', word '+word);
 }
 function pick(e){
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-ch]');
  return hit&&root.contains(hit)?Number(hit.dataset.ch):null;
 }
 root.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const id=pick(e);
  if(id==null)return;
  press={id,x:e.clientX,y:e.clientY,kind:e.pointerType};
  root.setPointerCapture(e.pointerId);
  if(e.pointerType==='mouse'){root.focus({preventScroll:true});choose(id)}
 });
 root.addEventListener('pointermove',e=>{
  if(!press||!root.hasPointerCapture(e.pointerId))return;
  if(press.kind!=='mouse'&&Math.abs(e.clientX-press.x)<4)return;
  const id=pick(e);
  if(id!=null&&id!==target)choose(id);
 });
 root.addEventListener('pointerup',e=>{
  if(press&&root.hasPointerCapture(e.pointerId)){
   const id=pick(e);if(id!=null&&id!==target)choose(id);
  }
  press=null;
 });
 root.addEventListener('pointercancel',()=>press=null);
 root.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const deltas={ArrowUp:-64,ArrowDown:64,ArrowLeft:-1,ArrowRight:1,PageUp:-4,PageDown:4,Home:-target,End:511-target};
  if(!Object.hasOwn(deltas,e.key))return;
  e.preventDefault();choose(clamp(target+deltas[e.key],0,511));
 });
 return plot;
}
export function spark(root,rows,ch,frame,choose){
 const vs=rows.map(r=>r[ch]),min=Math.min(...vs),max=Math.max(...vs),delta=Math.max(1,max-min);
 const y=v=>max===min?32:50-36*(v-min)/delta;
 const width=Math.max(150,root.clientWidth);
 root.replaceChildren();
 const chart=svg(root,'svg',{viewBox:'0 0 '+width+' 64','aria-hidden':'true',preserveAspectRatio:'none'});
 const line=vs.map((v,i)=>(i?'L':'M')+((i+.5)*width/8)+' '+y(v)).join('');
 svg(chart,'path',{d:line,fill:'none',stroke:'#9ea9b6','stroke-width':1.65,'stroke-linejoin':'round'});
 for(const [i,v]of vs.entries()){
  const btn=node('button','adc-node');btn.dataset.frame=i+1;
  btn.setAttribute('aria-label','Frame '+(i+1)+', code '+v);btn.title='Frame '+(i+1)+' · '+fmt(v);
  btn.setAttribute('aria-pressed',String(frame===i));btn.style.setProperty('--y',y(v)+'px');
  btn.append(node('i'),node('span','',i+1));btn.onclick=()=>{choose(i);root.querySelector('[data-frame="'+(i+1)+'"]')?.focus({preventScroll:true})};root.append(btn);
 }
 return [min,max];
}

export function scope(root,rec,row,ch,frame,bit,choose){
 const timeline=clocks(rec,row,ch,frame),{line,word}=position(ch);
 const focus=rec.start+word+bit*4;
 const width=Math.max(218,root.clientWidth),left=46,right=8,inner=width-left-right;
 const count=width<565?32:64,height=count===32?153:170;
 root.replaceChildren();
 const step=inner/count;
 const color=['#b4c6d8','#b4c6d8','#66e0df'];
 const stream=['read','sync','value'];
 const labels=['READ','SYNC','D'+(line+1)];
 const base=count===32?28:34;
 for(let from=0;from<64;from+=count){
  const to=from+count;
  const rows=timeline.slice(from,to);
  const plot=svg(root,'svg',{width:'100%',height,viewBox:'0 0 '+width+' '+height,role:'img',
   'aria-label':'Clock offsets '+from+' through '+(to-1)+' for READ, SYNC and D'+(line+1)+'. The selected bit is at offset '+focus+'.'});
  const x=i=>left+step*(i-from);
  const box=svg(plot,'g',{});
  for(let i=from;i<to;i++){
   const v=timeline[i];
   if(!v)svg(box,'rect',{x:x(i),y:5,width:step,height:height-28,fill:'#8892a0',opacity:.19});
   if(v?.word===word){
    const isFocus=i===focus;
    svg(box,'rect',{x:x(i)+.35,y:5,width:Math.max(1,step-.7),height:height-28,rx:Math.min(3,step/4),fill:isFocus?'#54baff':'#6c9bc0',opacity:isFocus?.59:.18});
   }
  }
  for(let i=from;i<=to;i+=4){
   const xx=x(i);
   svg(plot,'path',{d:'M'+xx+' 3V'+(height-24),stroke:'#99aaba','stroke-width':1,opacity:i%16?.12:.27});
   if(i<to&&(step>6||i%8===0))svg(plot,'text',{x:xx+step/2,y:height-6,fill:'#bbc4d1','text-anchor':'middle'},i);
  }
  for(let j=0;j<3;j++){
   const y=base+j*(count===32?40:44),rise=19,signal=stream[j];
   svg(plot,'text',{x:1,y:y-rise/2+4,fill:color[j]},labels[j]);
   let d='',last=null;
   for(let i=from;i<to;i++){
    const v=timeline[i];if(!v){last=null;continue}
    const level=y-v[signal]*rise;
    if(last===null)d+='M'+x(i)+' '+level;
    else if(last!==level)d+='V'+level;
    d+='H'+x(i+1);last=level;
   }
   svg(plot,'path',{d,fill:'none',stroke:color[j],'stroke-width':j===2?2.45:1.75,'stroke-linejoin':'round'});
  }
  for(const v of rows){
   if(!v||v.bit===null)continue;
   const hit=svg(plot,'rect',{x:x(v.i),y:1,width:step,height:height-23,fill:'transparent','data-clock':v.i});
   const label='Clock '+v.i+' · Channel '+v.ch+' · Bit '+v.bit+' = '+v.value;
   svg(hit,'title',{},label);
   hit.addEventListener('click',()=>choose(v.ch,v.bit));
  }
 }
 return timeline[focus];
}
