// Small enhancements for the public worked example, byte fields and pad
// counts. The site keeps its original downloads and static captions offline.
import {updateAddress} from '../studio/location.mjs?v=5';
const $=sel=>document.querySelector(sel),list=sel=>[...document.querySelectorAll(sel)];
const query=()=>new URL(location.href).searchParams;
function write(hash,values){
 const url=new URL(location.href);
 for(const [k,v]of Object.entries(values))if(v==null)url.searchParams.delete(k);else url.searchParams.set(k,v);
 url.hash=hash;updateAddress(url);
}
function segmented(field,fn){
 const nodes=list('[data-nr-'+field+']'),options=nodes.map(n=>n.getAttribute('data-nr-'+field));
 const select=(option,remember=false,focus=false)=>{
  const i=Math.max(0,options.indexOf(option));
  nodes.forEach((button,j)=>{
   button.setAttribute('aria-pressed',String(i===j));
   button.tabIndex=i===j?0:-1;
  });
  if(focus)nodes[i].focus({preventScroll:true});
  fn(options[i],i,remember);
 };
 nodes.forEach((button,i)=>{
  button.onclick=()=>select(options[i],true);
  button.onkeydown=e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   const to={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:options.length-1}[e.key];
   if(to==null)return;
   e.preventDefault();
   select(options[(to+options.length)%options.length],true,true);
  };
 });
 nodes[0].parentElement.hidden=false;
 return select;
}
function story(){
 const slides=list('[data-nr-frame]'),back=$('[data-nr-shift="-1"]'),next=$('[data-nr-shift="1"]');
 let current=0;
 const select=segmented('step',(step,i,remember)=>{
  current=i;
  slides.forEach((slide,j)=>{slide.hidden=j!==i});
  const text=(i+1)+' of '+slides.length;
  $('#nr-stage-count').textContent=text;
  $('#nr-spoken').textContent=text+'. '+slides[i].querySelector('h3').textContent+' '+slides[i].querySelector('.nr-unit').textContent;
  back.disabled=i===0;
  next.disabled=i===slides.length-1;
  if(remember)write('event',{step:i?step:null});
 });
 for(const button of [back,next])button.onclick=()=>{
  const n=current+Number(button.dataset.nrShift);
  if(slides[n])select(slides[n].dataset.nrFrame,true);
  if(button.disabled)(button===next?back:next).focus({preventScroll:true});
 };
 $('.nr-steps').hidden=false;
 const read=()=>select(query().get('step'));
 read();addEventListener('popstate',read);
}
function outlines(){
 let width,group;
 const sync=()=>write('pads',{die:width==='2.0'?null:width,group:group==='function'?null:group});
 const selectDie=segmented('width',(v,i,remember)=>{
  width=v;
  for(const entry of list('[data-nr-die]'))entry.hidden=entry.dataset.nrDie!==v;
  $('#nr-shift').textContent=i
   ?'The 1.8 mm trial has 36 sites on each long edge and 14 each on the north and south edges.'
   :'The 2.0 mm trial has 32 sites on the west edge and 36 on the east. The north and south edges each have 16.';
  if(remember)sync();
 });
 const selectGroup=segmented('group',(v,i,remember)=>{
  group=v;
  for(const table of list('[data-nr-budget]'))table.hidden=table.dataset.nrBudget!==v;
  if(remember)sync();
 });
 const read=()=>{selectDie(query().get('die'));selectGroup(query().get('group'))};
 read();addEventListener('popstate',read);
}
const upper=v=>v.toString(16).padStart(2,'0').toUpperCase();
const parseBytes=s=>{
 const raw=s.trim().replace(/\s+/g,'');
 if(!/^[a-f0-9]{6}$/i.test(raw))return null;
 const [lo,middle,hi]=raw.match(/../g).map(v=>parseInt(v,16));
 return lo|middle<<8|hi<<16;
};
function packet(){
 const channel=$('#nr-channel'),depth=$('#nr-depth'),hex=$('#nr-hex'),form=$('#nr-form');
 const copy=$('#nr-copy'),message=$('#nr-invalid'),status=$('#nr-status');
 const bits=list('[data-nr-bit]'),titles=list('.nr-octet strong'),fields=[channel,depth,hex],example=parseBytes(hex.defaultValue);
 let word=example,token=0,timer,pending=false;
 function clearCopy(){
  token++;clearTimeout(timer);copy.textContent='Copy bytes';
 }
 function clear(){
  message.hidden=true;copy.disabled=false;pending=false;
  fields.forEach(n=>n.removeAttribute('aria-invalid'));
 }
 function error(target,note,feedback){
  pending=true;copy.disabled=true;
  if(feedback){
   target.setAttribute('aria-invalid','true');
   message.textContent=note;message.hidden=false;
  }
 }
 function paint(value,active=null,remember=true){
  clearCopy();clear();
  word=value;
  const ch=value&4095;
  // Sign-extend the high twelve bits of this 24-bit little-endian word.
  const d=(value<<8)>>20;
  const values=[0,8,16].map(shift=>upper((value>>shift)&255));
  if(channel!==active)channel.value=String(ch);
  if(depth!==active)depth.value=String(d);
  if(hex!==active)hex.value=values.join(' ');
  bits.forEach(bit=>{
   const on=(value>>Number(bit.dataset.nrBit))&1;
   bit.textContent=String(on);bit.setAttribute('aria-pressed',String(!!on));
  });
  titles.forEach((label,i)=>label.textContent=values[i]);
  status.textContent='Channel '+ch+', depth '+d+', bytes '+values.join(' ');
  if(remember)write('packet',{bytes:value===example?null:values.join('').toLowerCase()});
 }
 function edit(field,finish){
  clearCopy();clear();
  let value;
  if(field===hex){
   value=parseBytes(hex.value);
   if(value==null)return error(hex,'Use three hex bytes, for example 2C 21 F8.',finish);
  }else{
   const ch=channel.value.trim(),d=depth.value.trim().replace(/^−/,'-');
   if(!/^\d+$/.test(ch)||+ch>4095)return error(channel,'Enter a whole channel number from 0 to 4,095.',finish);
   if(!/^[+-]?\d+$/.test(d)||+d< -2048||+d>2047)return error(depth,'Enter a whole depth from −2,048 to 2,047.',finish);
   value=((Number(d)&4095)<<12)|Number(ch);
  }
  paint(value,finish?null:field);
 }
 for(const field of fields){
  field.disabled=false;
  field.addEventListener('input',()=>edit(field,false));
  field.addEventListener('change',()=>edit(field,true));
  field.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();paint(word)}
   if(e.key==='Enter'){e.preventDefault();edit(field,true)}
  });
 }
 function tab(i){
  bits.forEach((el,j)=>el.tabIndex=i===j?0:-1);
 }
 for(const [i,bit]of bits.entries()){
  bit.disabled=false;
  bit.onclick=()=>{tab(i);paint(word^(1<<Number(bit.dataset.nrBit)))};
  bit.onkeydown=e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   const to={Home:0,End:23,ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-8,ArrowDown:i+8}[e.key];
   if(to===undefined)return;
   e.preventDefault();const j=(to+24)%24;tab(j);bits[j].focus({preventScroll:true});
  };
 }
 tab(0);
 form.onsubmit=e=>{e.preventDefault();if(fields.includes(document.activeElement))edit(document.activeElement,true)};
 form.onreset=e=>{e.preventDefault();paint(example)};
 $('#nr-default').disabled=false;
 copy.onclick=async()=>{
  if(pending)return;
  clearCopy();const job=token;
  const text=titles.map(el=>el.textContent).join(' ');
  try{
   await navigator.clipboard.writeText(text);
   if(job!==token)return;
   copy.textContent='Copied';status.textContent='Copied '+text;
   timer=setTimeout(clearCopy,1600);
  }catch{
   if(job!==token)return;
   hex.value=text;hex.focus();hex.select();
   message.textContent='The bytes are selected. Use the copy command on your device.';message.hidden=false;
  }
 };
 const read=()=>paint(parseBytes(query().get('bytes')||'')??example,null,false);
 read();addEventListener('popstate',read);
}
if($('.nr-story'))story();
if($('.nr-pads'))outlines();
if($('.nr-packet'))packet();
