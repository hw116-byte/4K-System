import {openLayout,openChannels,order,layers,probeLayers,paint,pick,intersects,center,union,fmt,unit,extent,number} from './oasis.mjs?v=5';
import {viewport,drawChannels,mark} from './viewport.mjs?v=5';
import {updateAddress} from '../../studio/location.mjs?v=5';

const $=s=>document.getElementById(s),all=s=>Array.from(document.querySelectorAll(s));
const pressed=(el,v)=>el.setAttribute('aria-pressed',v?'true':'false');
const show=(id,v)=>$(id).hidden=!v;
const txt=(id,t)=>$(id).textContent=t;
const field=n=>document.createElement(n);
const numberOrNull=s=>s!=null&&s.trim()!==''&&Number.isFinite(+s)?+s:null;
const decimal=s=>s!=null&&/^\d+$/.test(s.trim())?+s:null;
const repeat=(a,b)=>a.size===b.length&&b.every(n=>a.has(n));
const size=b=>[b[2]-b[0],b[3]-b[1]];
const xy=(x,y)=>fmt(x,4)+', '+fmt(y,4)+' µm';
const current=()=>mode==='channels'?map:plan;
const item=()=>current().target;
const plan={zone:'probe',layers:new Set(probeLayers),guides:false,target:null,hits:[],points:[],meter:false,view:null};
const map={shank:0,sort:'contact',target:null,points:[],meter:false,view:null};
let mode=null,drawing=null,mapping=null,ticket=0,timer=0,ready=false;
const zones={
 probe:['Probe outline','Four shanks extend from a common head. The outline on layer 10 sets the dimensions shown here.',['pads','fan','tip']],
 pads:['Bond pads','Layer 18 has 512 pads, each 110 µm across. The pitch is 180 µm within each bank of eight columns. The two inner columns sit 408.885 µm apart.',['pair','bank','fan']],
 fan:['Fan-out','Follow the paths between the pad banks and four shanks. This frame crops the drawing around the transition.',['traces','tip','pads']],
 shanks:['Four shanks','The shanks are 500 µm apart, center to center. Each outline spans 98.497 µm across at its widest point.',['tip','sites','fan']],
 sites:['Site openings','Each shank has 129 small openings on layer 12. The first and last centers span 1,976.251 µm along the shank.',['tip','openings','map']],
 tip:['Shank tip','The small openings are 9 µm across. The file places them in three staggered columns along each shank.',['openings','sites','map']],
 pair:['Adjacent pads','Two 110 µm pads on layer 18 share a 180 µm pitch. Use Measure to snap to the center of each pad.',['spacing','bank','pads']],
 file:['Full drawing','The complete OASIS file extends beyond the device. Select a single layer to fit its geometry in the viewer.',['probe','pads','sites']],
 layer:['Drawing layer','',[]]
};
const jumps={probe:'Probe',pads:'Bond pads',fan:'Fan-out',tip:'Inspect a tip',pair:'Two pads',bank:'Layer 18 only',
 traces:'Layer 8 only',sites:'Openings',openings:'Layer 12 only',map:'Channel map',spacing:'Measure pitch'};
const narrow=()=>matchMedia('(max-width:800px), (max-width:1024px) and (max-height:510px) and (orientation:landscape)').matches;

function toast(message){
 clearTimeout(timer);show('toast',true);txt('toast',message);
 timer=setTimeout(()=>show('toast',false),2400);
}
const viewportUI=viewport($('plan'),{render,select,changed:sync,escape:clear,measure:toggleMeasure});
function render(ctx,cam,dpr){
 if(!ready)return;
 if(mode==='channels')drawChannels(ctx,cam,dpr,mapping.channels,map.shank,map.target,map.sort);
 else paint(ctx,cam,drawing,plan.layers,{guides:plan.guides,target:plan.target,dpr,shadow:cam.scale<.38});
 mark(ctx,cam,dpr,item(),current().points);
}
function sourceBox(){
 if(mode==='channels')return map.shank?union(mapping.channels.filter(r=>r.shank===map.shank).map(r=>r.box)):mapping.box;
 if(plan.zone==='layer')return union([...plan.layers].map(n=>drawing.groups.get(n).box));
 return drawing.zones[plan.zone];
}
function home(angle=null){
 if(!ready)return;
 const range=mode==='channels'?mapping.box:drawing.zones.file;
 const margin=mode==='channels'?(map.shank?1.13:1.15):plan.zone==='pair'?1.22:1.105;
 viewportUI.reset(sourceBox(),range,margin,angle);
}
function ensure(){
 if(mode==='channels'){
  if(map.target&&map.shank&&map.target.shank!==map.shank)map.shank=map.target.shank;
  return;
 }
 if(plan.layers.size===0)plan.layers=new Set(probeLayers);
 if(plan.target&&(!plan.layers.has(plan.target.layer)||(plan.target.line&&!plan.guides)))plan.target=null;
 if(plan.hits.length)plan.hits=plan.hits.filter(r=>plan.layers.has(r.layer)&&(!r.line||plan.guides));
}
function readView(s){
 const angle=numberOrNull(s.get('rot'));
 return {angle:angle!=null&&angle%90===0?angle:null,x:numberOrNull(s.get('x')),y:numberOrNull(s.get('y')),range:numberOrNull(s.get('range'))};
}
function restore(s){
 const c=current();
 if(mode==='channels'){
  map.shank=[1,2,3,4].find(n=>n===decimal(s.get('shank')))||0;
  map.sort=s.get('sort')==='channel'?'channel':'contact';
  map.target=mapping.byId.get(decimal(s.get('contact')))??mapping.byChannel.get(decimal(s.get('channel')))??null;
 }else{
  plan.zone=Object.hasOwn(zones,s.get('zone'))?s.get('zone'):'probe';
  if(s.has('layers'))plan.layers=new Set(s.get('layers').split(',').map(decimal).filter(n=>drawing.groups.has(n)));
  else if(plan.zone==='file')plan.layers=new Set(order);
  plan.guides=s.get('guides')==='1';
  plan.target=drawing.byKey.get(s.get('shape'))||null;
  if(plan.target){plan.layers.add(plan.target.layer);if(plan.target.line)plan.guides=true}
 }
 ensure();
 const p=s.get('measure');
 if(p){
  c.meter=true;
  if(p!=='1')c.points=decode(p);
 }
 c.view=readView(s);
}
function address(){
 const url=new URL(location.href),s=new URLSearchParams(),c=current();
 if(mode==='channels'){
  s.set('view','channels');
  if(map.shank)s.set('shank',map.shank);
  if(map.sort==='channel')s.set('sort','channel');
  if(map.target)s.set('contact',map.target.id);
 }else{
  if(plan.zone!=='probe')s.set('zone',plan.zone);
  if(!repeat(plan.layers,plan.zone==='file'?order:probeLayers))s.set('layers',[...plan.layers].sort((a,b)=>a-b).join(','));
  if(plan.guides)s.set('guides','1');
  if(plan.target)s.set('shape',plan.target.key);
 }
 if(c.meter)s.set('measure',c.points.length?c.points.map(p=>p.key).join('~'):'1');
 for(const [k,v]of Object.entries(viewportUI.view()))s.set(k,v);
 url.search=s;url.hash='';return url.href;
}
function sync(){if(ready)updateAddress(address())}
function focus(){
 const c=current();
 if(c.points.length){
  const b=union(c.points.map(p=>[p.x,p.y,p.x,p.y])),[w,h]=size(b),gap=Math.max(Math.max(w,h)*.16,5);
  viewportUI.focus([b[0]-gap,b[1]-gap,b[2]+gap,b[3]+gap],1.35);
 }else if(c.target)viewportUI.focus(c.target.box,mode==='channels'?7.5:1.68);
}
function overview(){
 const b=sourceBox(),[label,desc,buttons]=zones[plan.zone];
 let title=label,copy=desc,dim=extent(b);
 if(plan.zone==='layer'){
  const g=drawing.groups.get([...plan.layers][0]);
  title=plan.layers.size===1?'Layer '+g.id+' · '+layers[g.id][1]:plan.layers.size+' layers';
  const entries=[...plan.layers].map(n=>drawing.groups.get(n));
  const guides=entries.reduce((n,r)=>n+r.lines,0),count=entries.reduce((n,r)=>n+r.features.length,0);
  copy=number(count)+' shapes'+(guides?', including '+number(guides)+' zero-width paths':'')+'. Dimensions span the complete selection in file coordinates.';
 }else if(plan.zone==='fan')dim='Layer 8 · '+number(drawing.groups.get(8).features.length)+' shapes';
 else if(plan.zone==='shanks')dim=extent(drawing.meta.cad.shafts[0].map(n=>n/1000))+' each';
 else if(plan.zone==='sites')dim='516 openings · 9 µm each';
 else if(plan.zone==='tip')dim='Layer 12 · 9 µm openings';
 else if(plan.zone==='pair')dim='180 µm center to center';
 txt('view-name',title);txt('dimensions',dim);txt('detail',copy);
 $('jumps').replaceChildren();
 for(const key of buttons){
  const btn=field('button');btn.textContent=jumps[key];btn.dataset.jump=key;
  btn.onclick=()=>jump(key);$('jumps').append(btn);
 }
}
function drawingRows(){
 const root=$('layers');
 if(!root.childElementCount)for(const n of [...drawing.groups.keys()].sort((a,b)=>a-b)){
  const g=drawing.groups.get(n),row=field('div'),[color,title]=layers[n];
  row.className='layer';row.dataset.id=n;row.style.setProperty('--tone',color);
  const rgb=color.slice(1).match(/../g).map(k=>parseInt(k,16)/255).map(k=>k<=.04045?k/12.92:((k+.055)/1.055)**2.4);
  if(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.18)row.style.setProperty('--text','#080a0c');
  const btn=field('button');btn.className='visibility';btn.setAttribute('aria-label','Show layer '+n+' · '+title);
  btn.innerHTML='<i aria-hidden="true"><svg><use href="#check"/></svg></i>';
  const label=field('button');label.className='isolate';label.title='Isolate layer '+n;
  label.setAttribute('aria-label','Isolate layer '+n+' · '+title+' · '+number(g.features.length)+' shapes');
  const id=field('b'),name=field('span'),count=field('small');id.textContent=n;name.textContent=title;
  count.textContent=number(g.features.length);
  label.append(id,name,count);
  row.append(btn,label);root.append(row);
  btn.onclick=()=>{
   if(plan.layers.has(n)&&plan.layers.size===1){toast('Keep at least one layer visible.');return}
   if(plan.layers.has(n))plan.layers.delete(n);else plan.layers.add(n);
   if(g.lines===g.features.length&&plan.layers.has(n))plan.guides=true;
   ensure();refresh();
   if(plan.zone==='layer'||!intersects(g.box,viewportUI.current.box)&&plan.layers.has(n)){
    plan.zone='layer';refresh();home();
   }
  };
  label.onclick=()=>isolate(n);
 }
 for(const row of root.children){
  const on=plan.layers.has(+row.dataset.id);
  pressed(row.firstChild,on);pressed(row.lastChild,on&&plan.layers.size===1);
 }
 $('guides').checked=plan.guides;
 pressed($('set-file'),plan.layers.size===order.length);
 pressed($('set-probe'),repeat(plan.layers,probeLayers));
 pressed($('fit-file'),plan.zone==='file');
}
function resetDraw(){
 plan.target=null;plan.hits=[];plan.points=[];plan.meter=false;
}
function isolate(n,region='layer'){
 resetDraw();plan.layers=new Set([n]);plan.zone=region;
 const g=drawing.groups.get(n);
 if(g.lines===g.features.length)plan.guides=true;
 refresh();home();reveal();
}
function jump(key){
 if(key==='map'){switchTo('channels');return}
 if(key==='bank'){isolate(18);return}
 if(key==='traces'){isolate(8,'fan');return}
 if(key==='openings'){isolate(12,plan.zone==='tip'?'tip':'sites');return}
 if(key==='spacing'){
  resetDraw();plan.layers=new Set(probeLayers);plan.zone='pair';
  plan.points=decode('f18.1~f18.33');plan.meter=true;refresh();home();return;
 }
 resetDraw();plan.zone=key;
 if(key==='file')plan.layers=new Set(order);
 else if(!repeat(plan.layers,probeLayers))plan.layers=new Set(probeLayers);
 refresh();home();reveal();
}
function featureDetails(){
 const r=plan.target;show('features',!!r);
 if(!r)return;
 const facts=$('feature-facts');
 const rows=[['Layer',r.layer+'/0 · '+layers[r.layer][1]],['Feature',number(r.i+1)+' of '+number(drawing.groups.get(r.layer).features.length)],
  ['Geometry',r.line?'Zero-width path':r.width>0?'Path · '+unit(r.width/1000)+' wide':'Polygon'],
  ['Vertices',number(r.points)],['Bounds',extent(r.box)],['Min X, Y',xy(...r.box)],['Max X, Y',xy(...r.box.slice(2))]];
 facts.replaceChildren();
 for(const [name,value]of rows){
  const dt=field('dt'),dd=field('dd');dt.textContent=name;dd.textContent=value;facts.append(dt,dd);
 }
 const root=$('coincident');root.replaceChildren();
 if(plan.hits.length>1){
  const sel=field('select');sel.setAttribute('aria-label','Other features near this point');
  for(const v of plan.hits){
   const opt=field('option');opt.value=v.key;
   opt.textContent='L'+v.layer+' · '+layers[v.layer][1]+' · #'+(v.i+1);
   opt.selected=v===r;sel.append(opt);
  }
  sel.onchange=()=>{plan.target=drawing.byKey.get(sel.value);refresh();$('coincident').firstChild?.focus({preventScroll:true})};
  root.append(sel);
 }
}

function reveal(){
 if(narrow()){
  if($('stage').getBoundingClientRect().top<-12)document.querySelector('.top').scrollIntoView({block:'start'});
 }else $('scroll').scrollTop=0;
}
let rowsKey='',lastActive=null;
function updateTable(){
 const key=map.sort+'-'+map.shank,root=$('contacts');
 if(rowsKey!==key){
  const contacts=mapping.channels.filter(r=>!map.shank||map.shank===r.shank);
  contacts.sort((a,b)=>map.sort==='channel'?a.ch-b.ch:a.id-b.id);
  const fragment=document.createDocumentFragment();
  for(const r of contacts){
   const btn=field('button');btn.className='channel-row';btn.dataset.id=r.id;
   btn.setAttribute('aria-label','Contact '+r.id+', channel '+r.ch+', shank '+r.shank+', X '+fmt(r.x)+', Y '+fmt(r.y)+' micrometers');
   for(const val of [r.id,r.ch,r.shank,fmt(r.x)+', '+fmt(r.y)]){
    const s=field('span');s.textContent=val;btn.append(s);
   }
   btn.onclick=()=>choose(r,true);pressed(btn,false);fragment.append(btn);
  }
  root.replaceChildren(fragment);root.scrollTop=0;rowsKey=key;lastActive=null;
  txt('channel-title',(map.shank?'Shank '+map.shank:'All contacts')+' · '+contacts.length);
  txt('sort',map.sort==='channel'?'Sort by contact':'Sort by channel');
 }
 if(lastActive)pressed(lastActive,false);
 lastActive=map.target?root.querySelector('[data-id="'+map.target.id+'"]'):null;
 if(lastActive)pressed(lastActive,true);
}
function lookup(typing){
 const r=map.target;
 for(const name of ['contact','channel']){
  const el=$(name);
  el.removeAttribute('aria-invalid');
  if(name!==typing)el.value=r?String(name==='contact'?r.id:r.ch):'';
 }
 const bad=typing&&!r&&$(typing).value.trim();
 $('explain').classList.toggle('error',!!bad);
 $('center').disabled=!r;
 if(bad){
  $(typing).setAttribute('aria-invalid','true');
  const missing=mapping.meta.mapping.absent.includes(decimal($(typing).value));
  txt('explain',typing==='channel'?'Use a device channel from 0 to 511.':missing?'Contact '+decimal($(typing).value)+' is absent from the source file.':'Use a contact ID from 1 to 516.');
 }else if(r)txt('explain','Shank '+r.shank+' · X '+fmt(r.x)+' µm · Y '+fmt(r.y)+' µm. The circle is 20 µm across.');
 else txt('explain','Use either number to find a contact. IDs 66, 195, 323 and 452 are absent from the file.');
 updateTable();
 document.querySelector('.done').href=r?'../?contact='+r.id+'#contacts':'../#contacts';
}
function choose(r,zoom=false,typing=''){
 const reset=!!map.shank&&!!r&&map.shank!==r.shank;
 map.target=r;map.points=[];map.meter=false;ensure();refresh(typing);
 if(reset)home();
 if(!r)return;
 if(zoom)focus();
 else if(!intersects(viewportUI.current.box,r.box))home();
 if(zoom)reveal();
}
function contactHits(cam,u,v,kind){
 const [x,y]=cam.world(u,v),margin=(kind==='touch'?11:4)/cam.scale;
 return mapping.channels.map(r=>({r,d:Math.hypot(r.x-x,r.y-y)}))
  .filter(({r,d})=>d<=r.radius+margin).sort((a,b)=>a.d-b.d).map(t=>t.r);
}

// Only the two validated sets of circular OASIS features can be used
// as centers. All other vertices and openings use the clicked coordinate.
function drawingCenter(r){
 if(!r)return;
 const [w,h]=size(r.box).map(n=>Math.round(n*1000));
 if(!(r.layer===18&&w===110000&&h===w||r.layer===12&&[9000,100000].includes(w)&&w===h))return;
 const [x,y]=center(r.box);
 return {x,y,key:'f'+r.key,name:'L'+r.layer+' #'+(r.i+1),snap:true};
}
function channelCenter(r){
 return r?{x:r.x,y:r.y,key:'c'+r.id,name:'Contact '+r.id,snap:true}:null;
}
function cursor(x,y){
 x=+fmt(x,3);y=+fmt(y,3);return {x,y,key:'p'+x+','+y,name:'Cursor',snap:false};
}
function decode(str){
 const pieces=str.split('~');if(pieces.length>2)return [];
 const rr=pieces.map(k=>{
  if(mode==='drawing'&&k[0]==='f')return drawingCenter(drawing.byKey.get(k.slice(1)));
  if(mode==='channels'&&k[0]==='c')return channelCenter(mapping.byId.get(decimal(k.slice(1))));
  if(k[0]==='p'){
   const pair=k.slice(1).split(',').map(numberOrNull);
   if(pair.length===2&&pair.every(n=>n!==null&&Math.abs(n)<125000))return cursor(...pair);
  }
 });
 return rr.every(Boolean)?rr:[];
}
function measurePoint(cam,u,v,hits){
 const c=current();
 if(c.points.length===2)c.points=[];
 const nearest=mode==='channels'?channelCenter(hits[0]):hits.map(drawingCenter).filter(Boolean)
  .sort((a,b)=>distance(a)-distance(b))[0];
 function distance(pt){const [px,py]=cam.screen(pt.x,pt.y);return Math.hypot(px-u,py-v)}
 c.points.push(nearest||cursor(...cam.world(u,v)));
 refresh();
}
function select(ctx,cam,u,v,kind){
 if(!ready)return;
 const hits=mode==='channels'?contactHits(cam,u,v,kind):pick(ctx,cam,drawing,plan.layers,plan.guides,u,v);
 if(current().meter){measurePoint(cam,u,v,hits);return}
 if(mode==='channels'){choose(hits[0]??null);return}
 plan.hits=hits;plan.target=hits[0]??null;
 refresh();
 if(!narrow())$('scroll').scrollTop=plan.target?Math.max(0,$('features').getBoundingClientRect().top-$('scroll').getBoundingClientRect().top+$('scroll').scrollTop-16):0;
}
function clear(){
 if(!ready)return;
 const c=current();c.target=null;c.points=[];c.meter=false;
 if(mode==='drawing')plan.hits=[];
 refresh();
 if(!narrow())$('scroll').scrollTop=0;
}
function toggleMeasure(){
 if(!ready)return;
 const c=current();c.meter=!c.meter;c.points=[];c.target=null;
 if(mode==='drawing')plan.hits=[];
 refresh();
}
function selection(){
 const c=current(),r=item(),[a,b]=c.points;
 const sel=$('selection');show('selection',!!(r||c.meter));
 show('focus-shape',!!(r||a));
 pressed($('meter'),c.meter);$('plan').classList.toggle('meter',c.meter);
 const prompt=mode==='channels'?(map.shank?'Select a contact. Zoom for ':'S1–S4 mark the shanks. Zoom for ')+(map.sort==='contact'?'contact IDs.':'device channels.'):'Select a feature. Drag to pan. Scroll to zoom.';
 txt('hint',c.meter?(b?'Select a point to start again.':a?'Select the second point.':'Use two points to measure a straight line.'):prompt);
 let title,caption;
 if(c.meter&&a){
  if(b){
   const dx=b.x-a.x,dy=b.y-a.y;
   title=unit(Math.hypot(dx,dy))+' · '+(a.snap&&b.snap?'Center to center':a.snap||b.snap?'One center':'Cursor to cursor');
   caption='ΔX '+unit(dx)+' · ΔY '+unit(dy);
  }else{
   title=(a.snap?'Center · ':'')+a.name;caption=xy(a.x,a.y);
  }
 }else if(c.meter){
  title='Choose the first point';caption=mode==='channels'?'Contacts snap to their centers.':'Pads and round openings snap to center.';
 }else if(r){
  if(mode==='channels'){title='Contact '+r.id+' · Channel '+r.ch;caption='Shank '+r.shank+' · '+xy(r.x,r.y)}
  else{title='L'+r.layer+' · '+layers[r.layer][1]+' #'+(r.i+1);caption=extent(r.box)+(r.width>0?' · '+unit(r.width/1000)+' path':'')}
 }
 sel.querySelector('b').textContent=title??'';sel.querySelector('small').textContent=caption??'';
 $('focus-shape').setAttribute('aria-label',a?'Zoom to measurement':'Zoom to selection');
}
function refresh(typing=''){
 if(!ready)return;
 const channelMode=mode==='channels';
 show('channel-index',channelMode);show('drawing-index',!channelMode);
 show('zones',!channelMode);show('shanks',channelMode);
 document.querySelector('.intro h1').textContent=channelMode?'SC512 channels':'SC512 probe';
 document.title=(channelMode?'Channel map':'Probe drawing')+' · SC512 · Neural Hardware';
 $('plan').setAttribute('aria-label',channelMode?'SC512 map of 512 contacts':'SC512 OASIS drawing');
 if(channelMode){
  const labelMode=map.sort==='channel'?'Device channels':'Contact IDs';
  txt('description',map.shank?'Shank '+map.shank+' · 128 contacts':labelMode+' · 512 contacts');
  for(const b of all('[data-shank]'))pressed(b,+b.dataset.shank===map.shank);
  lookup(typing);
 }else{
  for(const b of all('[data-zone]'))pressed(b,b.dataset.zone===plan.zone);
  txt('description','OASIS · '+plan.layers.size+' of 18 layers');
  document.querySelector('.done').href='../';drawingRows();overview();featureDetails();
 }
 selection();viewportUI.queue();sync();
}
async function switchTo(name,s){
 if(mode===name&&ready)return;
 if(ready)current().view=readView(new URL(address()).searchParams);
 ready=false;mode=name;const stamp=++ticket;
 for(const btn of all('[data-source]'))pressed(btn,btn.dataset.source===name);
 show('waiting',true);txt('waiting',mode==='channels'?'Reading channel positions…':'Reading geometry…');
 for(const el of ['channel-index','drawing-index','zones','shanks','selection'])show(el,false);
 try{
  if(name==='drawing'){
   drawing??=await openLayout();
   drawing.zones.tip=[636,-8630,793,-8090];drawing.zones.pair=[-55,-55,235,55];
  }else mapping??=await openChannels();
  if(ticket!==stamp)return;
  if(s)restore(s);
  ready=true;home();
  const c=current();
  if(c.view)viewportUI.restore(c.view);
  if(s&&s.has('shape')&&item()&&!s.has('range'))focus();
  if(c.points.length===2&&!s?.has('range')&&c.view?.range==null&&c===plan&&plan.zone==='probe')focus();
  show('waiting',false);show('toast',false);refresh();reveal();
  $('stage').setAttribute('aria-label',mode==='channels'?'SC512 channel map':'SC512 drawing');
  document.body.dataset.sourceReady=name;
 }catch(err){
  if(stamp!==ticket)return;
  ready=false;txt('waiting',err.message+' Select the source to retry.');show('waiting',true);
  document.body.dataset.sourceReady='error';console.error(err);
 }
}

for(const btn of all('[data-source]'))btn.onclick=()=>switchTo(btn.dataset.source);
for(const btn of all('[data-zone]'))btn.onclick=()=>jump(btn.dataset.zone);
for(const btn of all('[data-shank]'))btn.onclick=()=>{
 map.shank=+btn.dataset.shank;map.points=[];map.meter=false;
 if(map.shank&&map.target&&map.target.shank!==map.shank)map.target=null;
 refresh();home();reveal();
};
for(const name of ['contact','channel']){
 $(name).addEventListener('input',()=>{
  const v=decimal($(name).value);
  const r=(name==='contact'?mapping.byId:mapping.byChannel).get(v);
  choose(r??null,false,name);
 });
}
$('lookup').onsubmit=e=>{e.preventDefault();if(map.target){focus();reveal()}};
$('lookup').addEventListener('keydown',e=>{
 if(e.key==='Enter'){e.preventDefault();if(map.target){e.target.blur();focus();reveal()}}
 if(e.key==='Escape'){e.target.blur();clear()}
});
$('center').onclick=()=>{focus();reveal()};
$('sort').onclick=()=>{map.sort=map.sort==='contact'?'channel':'contact';refresh()};
$('clear').onclick=clear;
$('guides').onchange=()=>{plan.guides=$('guides').checked;ensure();refresh()};
$('restore-layers').onclick=()=>{resetDraw();plan.guides=false;plan.layers=new Set(probeLayers);plan.zone='probe';refresh();home();reveal()};
$('set-probe').onclick=()=>{resetDraw();plan.layers=new Set(probeLayers);if(['file','layer'].includes(plan.zone)){plan.zone='probe';home()}refresh()};
$('set-file').onclick=()=>{plan.layers=new Set(order);refresh();if(plan.zone==='layer')home()};
$('fit-file').onclick=()=>jump('file');
$('fit').onclick=()=>home();$('rotate-view').onclick=()=>viewportUI.rotate();
$('out').onclick=()=>viewportUI.zoom(.62);$('in').onclick=()=>viewportUI.zoom(1/.62);
$('meter').onclick=toggleMeasure;$('clear-shape').onclick=clear;
$('dismiss').onclick=clear;$('focus-shape').onclick=focus;
$('wide').onclick=()=>{
 const on=document.body.classList.toggle('wide');
 pressed($('wide'),on);
 $('wide').querySelector('use').setAttribute('href',on?'#shrink':'#expand');
 $('wide').title=on?'Show details':'Expand viewer';$('wide').setAttribute('aria-label',$('wide').title);
 if(narrow())document.querySelector('.top').scrollIntoView({block:'start'});
};
$('about').onclick=()=>$('sources-note').showModal();
for(const btn of all('dialog .close'))btn.onclick=()=>btn.closest('dialog').close();
$('share-link').onclick=async()=>{
 if(!ready)return;
 const url=address();
 try{await navigator.clipboard.writeText(url);toast('Link copied.')}
 catch{$('url').value=url;$('link-dialog').showModal();$('url').select()}
};
const input=new URL(location.href).searchParams;
switchTo(input.get('view')==='channels'||input.has('channel')||input.has('contact')?'channels':'drawing',input);
