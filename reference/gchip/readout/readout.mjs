import {file,load,inventory,position,time} from './record.mjs?v=5';
import {matrix,spark,scope} from './plots.mjs?v=5';
import {updateAddress} from '../../studio/location.mjs?v=5';

const $=id=>document.getElementById('adc-'+id);
const fmt=n=>n.toLocaleString('en-US');
const pressed=(e,v)=>e.setAttribute('aria-pressed',String(v));
const text=(id,t)=>$(id).textContent=t;
const section=document.getElementById('readout');
const address=new URL(location.href).searchParams;
const number=(s,a,b,fallback)=>s!==null&&/^\d+$/.test(s)&&+s>=a&&+s<=b?+s:fallback;
const d=address.get('line');
let frame=number(address.get('frame'),1,8,1)-1,bit=number(address.get('bit'),0,11,0);
let ch=number(address.get('channel'),0,511,/^D[1-8]$/.test(d)?(+d.slice(1)-1)*64:0);
let records,rows,rec,sequence=0,copyID=0,activeLine=null;
let interacted=false;
for(const name of ['wheel','touchstart','keydown','pointerdown'])window.addEventListener(name,()=>{interacted=true},{passive:true,once:true});
function align(){
 const hash=location.hash;
 if(!['#timing','#readout'].includes(hash))return;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(interacted||hash!==location.hash)return;
  const el=document.getElementById(hash.slice(1));
  if(!el?.getClientRects().length)return;
  const gap=hash==='#timing'?17:3;
  window.scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-document.querySelector('.sheetbar').offsetHeight-gap),behavior:'instant'});
 }));
}
const updateMatrix=matrix($('map'),n=>setSample(n));
function viewLink(){
 const url=new URL(location.href),s=url.searchParams;
 s.delete('line');s.set('capture',rec.stamp);s.set('frame',frame+1);s.set('channel',ch);s.set('bit',bit);
 if(!['#timing','#readout'].includes(url.hash))url.hash='#readout';
 return url.href;
}
function setSample(n,b=bit,f=frame,field=false){
 if(!rec||!rows||n<0||n>511||b<0||b>11||f<0||f>7)return;
 ch=n;bit=b;frame=f;render(field);updateAddress(viewLink());
}
function wire(line){
 if(activeLine===line)return;
 activeLine=line;
 const {j,mc,ball,line:name}=records.lines[line];
 const base=new URL('../../',import.meta.url);
 const comparison=$('interface');
 if(comparison){
  comparison.href=new URL('xem8305/?mc='+mc+'#interfaces',base);
  comparison.setAttribute('aria-label','Compare '+mc+' on the four XEM8305 carriers');
 }
 const mpin=mc.split('.')[1];
 const path=[
  [name,'3D copper','traces/?board=direct-g&net='+name],
  [j,'Carrier input','direct-g/?find='+j+'&detail=pin#contacts'],
  [mc,'Module contact','layers/?board=direct-g&part=MC1&pin='+mpin],
  [ball,'FPGA ball','../direct-ldo/datasheet/Direct_LDO_Carrier_V6_pin_map.csv']
 ];
 text('route-title','Follow '+name+' through V6.');
 const holder=$('pins');holder.replaceChildren();
 for(const [key,label,pathName]of path){
  const link=document.createElement('a'),a=document.createElement('strong'),b=document.createElement('span');
  link.href=new URL(pathName,base);a.textContent=key;b.textContent=label;link.append(a,b);
  if(pathName.endsWith('.csv')){
   link.download=pathName.split('/').pop();link.title='Download the V6 pin map';
   link.setAttribute('aria-label',key+' FPGA ball · Download the V6 pin map');
  }
  holder.append(link);
 }
}
function render(typing=false){
 if(!rows||!rec)return;
 const {line,group,word}=position(ch),row=rows[frame],v=row[ch];
 section.dataset.channel=ch;section.dataset.frame=frame+1;section.dataset.bit=bit;section.dataset.stamp=rec.stamp;
 $('url').hidden=true;$('share').querySelector('span').textContent='Copy link';
 $('capture').value=rec.stamp;
 for(const btn of section.querySelectorAll('.adc-stepper [data-frame]'))pressed(btn,+btn.dataset.frame===frame+1);
 for(const btn of section.querySelectorAll('[data-step]'))btn.disabled=!(ch+(+btn.dataset.step)>=0&&ch+(+btn.dataset.step)<=511);
 if(!typing)$('channel').value=ch;
 $('channel').removeAttribute('aria-invalid');$('input-message').hidden=true;
 text('range',fmt(Math.min(...row))+'–'+fmt(Math.max(...row)));
 text('value',fmt(v));text('address','D'+(line+1)+' · Group '+group+' · Word '+word);
 updateMatrix(row,ch);
 const [lo,hi]=spark($('spark'),rows,ch,frame,f=>setSample(ch,bit,f));
 text('span','8 frames · '+fmt(lo)+'–'+fmt(hi));
 text('clock-title','D'+(line+1)+' · Frame '+(frame+1)+' · Group '+group);
 text('clock-window','Data at clocks '+rec.start+'–'+(rec.start+47));
 const sample=scope($('clock'),rec,row,ch,frame,bit,(id,b)=>setSample(id,b));
 $('clipped').hidden=!!(frame||group||!rec.skip);
 text('word-label','Word '+word+' · Channel '+ch);
 for(const btn of $('bits').querySelectorAll('button')){
  const k=+btn.dataset.bit,x=(v>>k)&1;btn.querySelector('b').textContent=x;
  btn.setAttribute('aria-label','Bit '+k+' equals '+x+', clock '+(rec.start+word+4*k));
  pressed(btn,k===bit);
 }
 const power=2**bit;
 text('explain','Clock '+sample.i+' carries bit '+bit+' of word '+word+'. Its value is '+sample.value+', so it contributes '+fmt(sample.value*power)+' to the code of '+fmt(v)+'.');
 wire(line);
 $('download').href=file(rec);$('download').download=file(rec).pathname.split('/').pop();
 $('download').title='Download all 8 frames at '+time(rec.stamp);
}
function message(value){
 const b=$('wait');b.hidden=false;b.replaceChildren();
 const note=document.createElement('span');note.textContent=value;b.append(note);
 return b;
}
async function activate(stamp,initial=false){
 const id=++sequence;section.setAttribute('aria-busy','true');
 if(!initial){
  message('Opening the selected capture…');
  $('view').inert=true;
 }
 try{
  records??=await inventory();
  const next=records.snapshots.find(t=>t.stamp===stamp)||records.snapshots[0];
  const values=await load(next);
  if(id!==sequence)return;
  rec=next;rows=values;
  $('view').hidden=false;$('wait').hidden=true;render();
  if(!initial)updateAddress(viewLink());else align();
  section.dataset.ready='yes';
 }catch(err){
  if(id!==sequence)return;
  if(rec)$('capture').value=rec.stamp;
  const line=message('Could not open this archive.'+(rec?' The last capture is still displayed.':''));
  const retry=document.createElement('button');retry.type='button';retry.textContent='Try again';
  retry.onclick=()=>activate(stamp,initial);line.append(retry);
  section.dataset.ready='error';
 }finally{
  if(id===sequence){$('view').inert=false;section.setAttribute('aria-busy','false')}
 }
}
$('capture').onchange=e=>activate(e.target.value);
for(const el of section.querySelectorAll('.adc-stepper [data-frame]'))el.onclick=()=>setSample(ch,bit,+el.dataset.frame-1);
for(const el of section.querySelectorAll('[data-step]'))el.onclick=()=>setSample(ch+(+el.dataset.step));
for(const el of $('bits').querySelectorAll('button'))el.onclick=()=>setSample(ch,+el.dataset.bit);
const field=$('channel');
field.onfocus=()=>field.select();
field.oninput=()=>{
 const n=number(field.value.trim(),0,511,-1);
 if(n!==-1){setSample(n,bit,frame,true);return}
 field.setAttribute('aria-invalid','true');
 $('input-message').hidden=false;text('input-message','Enter a channel from 0 to 511.');
};
field.onkeydown=e=>{
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  e.preventDefault();setSample(ch+(e.key==='ArrowUp'?1:-1));field.select();
 }
 if(e.key==='Enter'||e.key==='Escape')field.blur();
};
field.onblur=()=>{field.value=ch;field.removeAttribute('aria-invalid');$('input-message').hidden=true};
$('share').onclick=async()=>{
 const link=viewLink();clearTimeout(copyID);
 try{
  await navigator.clipboard.writeText(link);
  $('share').querySelector('span').textContent='Copied';
  copyID=setTimeout(()=>$('share').querySelector('span').textContent='Copy link',2100);
 }catch{
  $('url').hidden=false;$('url').value=link;$('url').select();
 }
};
let lastWidth=0,redraw=0;
new ResizeObserver(()=>{
 if(redraw||section.clientWidth===lastWidth)return;
 // Reflow the split plots outside the observer's delivery cycle.
 redraw=requestAnimationFrame(()=>{
  redraw=0;lastWidth=section.clientWidth;
  if(lastWidth)render(document.activeElement===field);
 });
}).observe(section);
activate(address.get('capture'),true);
