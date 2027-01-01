import {number,prettySize,mm,cleanNum} from './vectors.mjs?v=5';
import {materials,materialName,materialType,micron,mmLabel,titleCase} from './section.mjs?v=5';
import {faceName,tinyPreview} from './scene.mjs?v=5.8';
import {sideName,spanLabel,pointLabel,padType,padShapeName,apertureNames} from './records.mjs?v=5.4';
import {renderingOf} from '../studio/model-notes.mjs?v=5';

export const $=s=>document.querySelector(s);
export function el(tag,cls,text){
 const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;
}
export function icon(id){
 const s='http://www.w3.org/2000/svg',svg=document.createElementNS(s,'svg'),use=document.createElementNS(s,'use');
 svg.setAttribute('aria-hidden','true');use.setAttribute('href','#'+id);svg.append(use);return svg;
}
function button(label,cls,action,svg=''){
 const b=el('button',cls,label);b.type='button';b.onclick=action;
 if(svg)b.append(icon(svg));return b;
}
function words(title,sub){
 const box=el('span','words');box.append(el('b','',title));if(sub)box.append(el('small','',sub));return box;
}
export function row(title,sub,end,action,on){
 const b=button('','row',action);
 if(on!==undefined)b.setAttribute('aria-pressed',String(on));
 b.append(words(title,sub));if(end)b.append(el('small','',end));
 return b;
}
export function facts(pairs){
 const dl=el('dl','facts');
 for(const [k,v]of pairs){
  if(v===null||v===undefined||v==='')continue;
  const group=el('div');group.append(el('dt','',k),el('dd','',String(v)));dl.append(group);
 }
 return dl;
}
const dot=(...s)=>s.filter(Boolean).join(' · ');
const note=s=>el('p','note',s);
const count=(n,term,plural=term+'s')=>number(n)+' '+(n===1?term:plural);
const tCopper=(d,k)=>d.stack?.layers.find(m=>m.key===k)?.t;
const alias=(d,k)=>d.aliases[k]&&d.aliases[k]!==k?d.aliases[k]:k;
const realAlias=(d,k)=>d.aliases[k]!==k?d.aliases[k]:'';
function hasFlag(d){return d.stack?.layers.some(m=>/provisional|placeholder|confirm with|trial/i.test(m.material))}
function cap(container,eyebrow,title,sub,close){
 const hd=el('div','focus-top'),main=el('div');
 if(eyebrow)main.append(el('p','eyebrow',eyebrow));
 main.append(el('h2','',title));
 hd.append(main);
 if(close){
  const clear=button('','icon',close,'cross');clear.title='Clear selection';clear.setAttribute('aria-label',clear.title);clear.id='clear';
  hd.append(clear);
 }
 container.append(hd);if(sub)container.append(el('p','meta',sub));
}
const keyText={Mask:'Solder mask openings',Silkscreen:'Silkscreen',Paste:'Paste apertures',Fab:'Assembly drawing',Courtyard:'Component courtyard'};
const kindText={Mask:'Light areas show openings in the solder mask.',Paste:'The drawing shows paste apertures at their saved dimensions.',Silkscreen:'The lettering and graphics come from the saved silkscreen plot.',Fab:'The fabrication drawing includes outlines and part references.',Courtyard:'These boundaries mark the space reserved around footprints.'};
export function detailsContent(d){
 const box=$('#specs');box.replaceChildren();$('#details-title').textContent=d.name;
 const {counts:c,stack:s}=d;
 const title=t=>box.append(el('h3','',t));
 const para=t=>box.append(el('p','',t));
 title(d.revision);
 box.append(facts([['Status',d.status],['Board outline',d.size.map(t=>cleanNum(mm(t),6)).join(' × ')+' mm'],['Board setting',mmLabel(d.t)],
 ['Copper layers',d.copper.length],['Stack with masks',s&&mmLabel(s.sum)],['Stack without masks',s&&mmLabel(s.body)],['Finish',s?.finish]]));
 if(!s)para('This revision lists copper order and nominal board thickness. Individual material thicknesses were not saved.');
 else if(d.t!==s.sum){
  if(d.t===s.body)para('The nominal board thickness matches the listed stack excluding solder masks.');
  else para('The nominal thickness differs from both material totals. The section shows the thickness of each saved ply.');
 }
 if(hasFlag(d))box.append(el('p','notice','Some dielectric materials are marked provisional or placeholder in this revision. Check the selected ply for the original note.'));
 title('Layout inventory');
 box.append(facts([['Footprints',dot(count(c.side.F,'front','front'),count(c.side.B,'back','back'))],['Do not populate',number(c.dnp)],
 ['Pad objects',number(c.pads)],['Non-plated holes',d.holes?.length||'0'],['Named nets',number(c.net)],['Track segments',number(c.track)],['Copper zones',number(c.zone)],['Copper graphics',c.graphics||'0'],
 ...Object.entries(c.viaTypes).map(([k,v])=>[k+(v===1?'':'s'),number(v)])]));
 para('Footprints include mechanical items and positions marked do not populate. Pad objects include unnumbered holes and paste apertures. The drawing uses saved zone fills.');
 const files=el('div','options'),tables=el('a','','Layout tables · ZIP'),browse=el('a','','Individual CSVs');
 tables.href='./tables/'+d.key+'/'+d.key+'-tables.zip';tables.download=d.key+'-tables.zip';
 browse.href='../'+d.key+'/#cad-tables';files.append(tables,browse);box.append(files);
 title('Inspect a layer');
 para('Choose a copper layer to highlight it in the stack. Open Single layer to inspect traces, pads and vias. Use the mirror control for the view from the back. Coordinates always start at the top-left of the front projection.');
 para('Drag to rotate the stack, or shift-drag to pan. Pinch or scroll to zoom. With the drawing focused, use ↑ and ↓ for the next layer, + and − to zoom, and 0 to reset. Press Enter to open one layer.');
 para('The assembly spacing and display colors are illustrative. Section follows the saved material thicknesses where available. It shows a continuous material stack, with circuit artwork shown separately.');
 title('Compare two drawings');
 para('In Single layer, choose Compare or press C. Select the assembly or a drawing on the left and any drawing on the right. Drag the divider to see how they line up. Both use the same board coordinates. Flipping or rotating the view moves both together.');
 para('Pick the drawing on the other side to swap two layers. The inspector and overview follow the right drawing. On a copper drawing, Measure snaps to the pads and vias on the side you touch. A matching position on two layers alone cannot establish a connection.');
 para('On the assembled side, select a footprint by its placement box. On a copper drawing, select a pad, via or trace. A dashed ring marks a position on another layer. Some packages are absent from the model. A modeled package does not establish that it was fitted.');
 title('Measure two points');
 para('In Single layer, choose Measure or press M. Select a pad or via first to use it as A. Choose A or B to find a contact by name, via index or net, or enter millimeter coordinates. The pad and via indexes match the CSV tables.');
 para('Snap uses pad anchors and via centers on this layer. A gray endpoint belongs to another layer. Free points are approximate. Select the distance to change units or see the X and Y offsets. The result is a straight planar distance, independent of layer depth and trace length.');
 title('Source');
 para('KiCad '+String(d.version).split('-')[0]+' · CAD review only. Confirm the fitted revision and manufacturing stack before use.');
 para('Board file SHA-256');box.append(el('code','',d.sha256));
 const links=el('div','options');
 const a=el('a','','Open board details');a.href='../'+d.key+'/';
 const b=el('a','','Native layout');b.href='../../'+d.layout;b.target='_blank';b.rel='noopener';b.append(icon('link'));
 links.append(a,b);box.append(links);box.scrollTop=0;
}
export function createInspector(cb){
 const list=$('#list'),focus=$('#focus'),search=$('#search-panel'),filter=$('#filter'),matches=$('#matches');
 let d,cache,index,state,signature='',filterMode='',generation=0,thumbObserver;
 const items=new Map();
 const waitForIdle=cb=>window.requestIdleCallback?requestIdleCallback(cb,{timeout:320}):setTimeout(cb,28);
 let tasks=[],scheduled=false,paused=false;
 function process(){
  if(scheduled||paused||!tasks.length)return;
  scheduled=true;
  waitForIdle(async()=>{
   scheduled=false;
   if(paused)return;
   const task=tasks.shift();
   if(task&&task.generation===generation&&task.canvas.isConnected){
    try{
     const plot=await cache.drawing(task.key);
     if(task.generation===generation&&task.canvas.isConnected){
      tinyPreview(task.canvas,d,plot,task.key);task.canvas.dataset.ready='1';
     }
    }catch(e){if(e.name!=='AbortError')task.canvas.hidden=true}
   }
   process();
  });
 }
 // A queued thumbnail must not start a request after the document is retired.
 // On back/forward cache restoration the pending drawings can resume normally.
 window.addEventListener('pagehide',()=>{paused=true});
 window.addEventListener('pageshow',()=>{paused=false;process()});
 function thumbnails(){
  thumbObserver?.disconnect();
  const gen=generation;
  function add(canvas){tasks.push({canvas,key:canvas.dataset.thumbnail,generation:gen});process()}
  const canvases=list.querySelectorAll('[data-thumbnail]');
  if(!canvases.length)return;
  if(!window.IntersectionObserver){canvases.forEach(add);return}
  thumbObserver=new IntersectionObserver(entries=>{
   if(gen!==generation)return;
   for(const entry of entries)if(entry.isIntersecting){thumbObserver.unobserve(entry.target);add(entry.target)}
  },{rootMargin:'100px'});
  canvases.forEach(canvas=>thumbObserver.observe(canvas));
 }
 function reset(container=list){
  generation++;thumbObserver?.disconnect();tasks=[];items.clear();container.replaceChildren();
 }
 function selected(key){
  items.forEach((b,k)=>b.setAttribute('aria-pressed',String(key===k)));
 }
 function keepVisible(key){
  const b=items.get(key);if(!b||innerWidth<=800||document.body.classList.contains('wide'))return;
  requestAnimationFrame(()=>{
   if(!b.isConnected)return;
   const a=list.getBoundingClientRect(),t=b.getBoundingClientRect();
   if(t.top<a.top+6)list.scrollTop+=t.top-a.top-12;
   else if(t.bottom>a.bottom-6)list.scrollTop+=t.bottom-a.bottom+12;
  });
 }
 function group(title){list.append(el('h3','',title))}
 function layerRow(key,opts={}){
  const {mini=false,signal=false,description='',end=''}=opts;
  const n=d.copper.indexOf(key);
  const detail=d.stats[key];
  const t=tCopper(d,key);
  const sub=description||(n>=0?alias(d,key):d.hasDrawings[key]?alias(d,key):'Empty plot');
  const tail=end||(!signal&&t?micron(t):'');
  const name=opts.name||faceName(d,key);
  const b=row(name,sub,tail,()=>cb.layer(key),state.layer===key);
  b.dataset.layer=key;
  if(mini){
   const thumb=el('canvas');thumb.width=144;thumb.height=108;thumb.dataset.thumbnail=key;thumb.setAttribute('aria-hidden','true');
   b.prepend(thumb);
  }
  if(n>=0){
   const code=el('span','','L'+(n+1));code.dataset.code='';b.prepend(code);
   b.title=dot(code.textContent,alias(d,key),count(detail.paths,'track segment'));
   b.onpointerenter=e=>{if(e.pointerType==='mouse'&&state.view==='stack')cb.highlight(n)};
   b.onpointerleave=()=>cb.highlight(-1);
  }
  items.set(key,b);list.append(b);
 }
 function layerList(){
  group('Copper · '+d.copper.length);
  for(const key of d.copper)layerRow(key,{mini:true});
  for(const [kind,text]of Object.entries(keyText)){
   group(text);
   for(const prefix of ['F.','B.'])layerRow(prefix+kind,{mini:true});
  }
  group('Mechanical');layerRow('Edge.Cuts',{mini:true});
  thumbnails();
 }
 function sectionList(){
  group(d.stack?'Front to back':'Copper order');
  materials(d).forEach((m,i)=>{
   const j=d.copper.indexOf(m.key);
   const label=m.kind==='dielectric'?titleCase(m.key)+(m.ply?' · '+m.ply:''):alias(d,m.key);
   const b=row(materialName(d,m),label,m.t?micron(m.t):'',()=>cb.section(i),state.section===i);
   b.dataset.section=i;
   const color=el('span','material-swatch');color.dataset.band=materialType(m);b.prepend(color);
   b.onpointerenter=e=>{if(e.pointerType==='mouse')cb.highlight(i)};
   b.onpointerleave=()=>cb.highlight(-1);
   if(j>=0)b.dataset.copper=d.copper[j];
   items.set(i,b);list.append(b);
  });
 }
 function layerFocus(){
  const key=state.layer,n=d.copper.indexOf(key),stats=d.stats[key],t=tCopper(d,key);
  if(n>=0){
   cap(focus,'Layer '+(n+1)+' of '+d.copper.length,faceName(d,key),dot(realAlias(d,key),key,t?micron(t):''));
   focus.append(facts([['Track segments',number(stats.paths)],['Pads',number(stats.pads)],['Via lands',number(stats.lands)],['Filled zones',number(stats.fills)],['Copper graphics',stats.graphics?number(stats.graphics):null]]));
   const tools=el('div','options');
   if(state.view==='stack')tools.append(button('Isolate layer','action',()=>cb.mode('flat')));
   else tools.append(button('Show in stack','action',()=>cb.mode('stack')));
   tools.append(button('See section','',()=>cb.mode('section'),'forward'));
   focus.append(tools);
  }else{
   const short=key.split('.')[1];
   cap(focus,'Drawing',faceName(d,key),dot(realAlias(d,key),key));
   focus.append(note(d.hasDrawings[key]?kindText[short]||'The outline includes the saved perimeter and internal cutouts.':'This layer has no plotted objects in the saved layout.'));
   const tools=el('div','options');tools.append(button('Copper stack','',()=>cb.mode('stack'),'layers'));
   focus.append(tools);
  }
 }
 function sectionFocus(){
  const m=materials(d)[state.section],type=m.kind==='dielectric',isCu=m.kind==='copper';
  cap(focus,d.stack?'Material section':'Copper order',materialName(d,m),
     dot(type?titleCase(m.key):alias(d,m.key),m.t?micron(m.t):''));
  if(m.material)focus.append(el('p',/provisional|placeholder|confirm with/i.test(m.material)?'note notice':'note',m.material));
  if(type){
   focus.append(facts([['Relative permittivity',m.epsilon_r],['Loss tangent',m.loss_tangent]]));
  }
  const s=d.stack;
  if(!s)focus.append(note('This layout records copper order only. Individual material thicknesses are unavailable.'));
  else if(hasFlag(d)&&!type)focus.append(el('p','note notice','The layout marks some materials as provisional.'));
  focus.append(facts([['Board setting',mmLabel(d.t)],['Stack with masks',s&&mmLabel(s.sum)],['Stack without masks',s&&mmLabel(s.body)]]));
  if(s&&d.t!==s.sum&&d.t!==s.body)focus.append(note('The saved board setting differs from both material totals.'));
  const tools=el('div','options');
  if(!type)tools.append(button(isCu?'Isolate layer':'Mask openings','action',()=>cb.layer(m.key,true)));
  tools.append(button('Source details','',cb.info,'forward'));focus.append(tools);
 }
 function inputMode(){
  if(state.tab===filterMode)return;
  filterMode=state.tab;filter.value='';
  filter.placeholder=state.tab==='nets'?'Find a net or pin, e.g. J1.1':'Find a part, value or package';
  filter.setAttribute('aria-label',filter.placeholder);
 }
 function records(){
  if(!index)return;
  const terms=filter.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const part=state.tab==='parts',all=part?index.order:index.named;
  const entries=terms.length?all.filter(t=>terms.every(term=>t.search.includes(term))):all;
  matches.textContent=count(entries.length,part?'footprint':'net');
  const fragment=document.createDocumentFragment();
  for(const entry of entries){
   const name=part?entry.ref:entry.name;
   const desc=part?(entry.name||entry.p[12]||'Footprint'):dot(count(entry.pads.length,'pad'),count(entry.vias.length,'via'));
   const end=part?dot(sideName(entry.p[2]),entry.p[6]?'DNP':''):count(entry.layers.size,'layer');
   const b=row(name,desc,end,()=>cb.choose({type:part?'part':'net',i:entry.i}));
   b.dataset.item=entry.i;fragment.append(b);
  }
  if(!entries.length)fragment.append(el('p','empty','No matches in this revision. Try a shorter name.'));
  list.replaceChildren(fragment);list.scrollTop=0;
 }
 filter.oninput=records;
 filter.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&list.querySelectorAll('.row').length===1){
   e.preventDefault();e.stopPropagation();list.querySelector('.row').click();
  }
 };
 function focusRecord(){
  const {sel,rec,rows}=state.overlay,{type,i}=sel,{part,net,via,pad,title,box}=rec;
  const netView=type==='net',pin=type==='pin',l=d.copper.indexOf(state.layer);
  if(netView){
   cap(focus,'Net',title,dot(count(net.pads.length,'pad'),count(net.tracks.length,'segment'),count(net.vias.length,'via'),net.graphics.length?count(net.graphics.length,'copper shape'):''),cb.clear);
  }else if(via){
   cap(focus,spanLabel(via[3],via[4]),title,net.name||'Unassigned',cb.clear);
   const m=materials(d)[state.section],detail=state.view==='section'?materialName(d,m):'Layer land';
   const value=state.view==='section'?(m.t?micron(m.t):m.key):via[7][l]?micron(via[7][l]):'None';
   focus.append(facts([['Nominal drill',micron(via[5])],['Position',pointLabel(via[1],via[2])],[detail,value]]));
   if(state.view==='section'&&m.material)focus.append(note(m.material));
  }else if(pad){
   const artworkOnly=!pad[9]&&!pad[6],apertures=index.raw.apertures[i];
   const style=pad[10].find(q=>q[1]&(1<<l))||pad[10][0];
   const primitive=style?index.raw.styles[style[0]]:null;
   const kind=artworkOnly?(apertures&3?'Paste aperture':'Mask opening'):padType(pad);
   cap(focus,kind,title,net.name||(artworkOnly?'No copper land':'No assigned net'),cb.clear);
   const measurable=primitive&&primitive[0]!==6;
   const outer=1|(1<<(d.copper.length-1));
   const face=(pad[9]&outer)===outer||pad[5]===3?'Front and back':pad[9]&outer||artworkOnly?sideName(rec.side):null;
   focus.append(facts([['Footprint',part.name],['Face',face],['Position',pointLabel(pad[3],pad[4])],
     ['Land shape',primitive?padShapeName[primitive[0]]:null],
     ['Land size',measurable?prettySize(primitive.slice(1,3)):null],
     ['Drill',pad[6]?prettySize(pad.slice(6,8)):null]]));
  }else if(pin){
   cap(focus,'Shared pin number',title,count(rec.pins.length,'pad')+(net?.name?' · '+net.name:''),cb.clear);
  }else{
   const p=part.p;
   cap(focus,dot(sideName(p[2]),p[6]?'Do not populate':'',p[7]?'Excluded from BOM':''),title,part.name,cb.clear);
   focus.append(facts([['Package',p[12]],['Part number',part.mpn],['Origin',pointLabel(p[3],p[4])],['Rotation',p[5]+'°']]));
  }
  if(part){
   const model=renderingOf(d,part.p[0]);
   const population=type!=='part'&&part.p[6]?'Do not populate':'';
   if(model||population)focus.append(el('p','note model-status',dot(model?.label,population)));
  }
  if(l>=0&&state.view==='flat'){
   if(!rows[l].ink&&type!=='part')focus.append(note('No selected copper is drawn on this layer.'));
   if(netView&&net.zones.some(j=>index.raw.zones[j][1]===l&&!index.raw.zones[j][3]))
    focus.append(note('At least one zone has no saved fill on this layer.'));
   if(type==='part'&&part.p[2]!==Number(l===d.copper.length-1)&&!rows[l].ink)focus.append(note('The footprint is on the '+sideName(part.p[2]).toLowerCase()+' face.'));
  }
  const tools=el('div','options');
  if(net?.name&&!netView)tools.append(button('Trace net','action',()=>cb.choose({type:'net',i:net.i})));
  if(net?.name){
   const copper=el('a','trace-3d-link'+(netView?' action':''),'3D copper');
   const url=new URL('../traces/',import.meta.url),q=url.searchParams;
   q.set('board',d.key);q.set('net',net.name);
   if(pad||via)q.set('at',(pad?'p':'v')+i);
   copper.href=url.href;
   copper.setAttribute('aria-label','Inspect '+net.name+' in 3D');
   tools.append(copper);
  }
  if(pad||pin)tools.append(button('All pads','',()=>cb.choose({type:'part',i:part.i})));
  if(state.view==='section'||state.view==='stack')tools.append(button('Single layer','',()=>cb.mode('flat'),'target'));
  else{
   if(rec.stack?.length)tools.append(button('Via section','',()=>cb.mode('section'),'forward'));
   if(box)tools.append(button('Locate','',cb.locate,'target'));
   if(netView||via)tools.append(button('Stack','',()=>cb.mode('stack'),'layers'));
  }
  focus.append(tools);
 }
 function recordList(){
  const {sel,rec,rows}=state.overlay,{type,i}=sel,{net,part,via,pins}=rec;
  const {pads,nets,vias,tracks,zones}=index.raw;
  if(type==='net'||via){
   const keys=d.copper.filter((_,j)=>rows[j].ink);
   if(via&&state.view==='section'){
    group('At this position · '+rec.stack.length);
    for(const viaRec of rec.stack)viaRow(viaRec.i,true);
    list.append(note(d.stack?'Blue marks the selected via and its copper lands. The outline shows the nominal drill between copper centerlines. Other vias at the same position appear in gray.':'Blue marks the selected via. Only layer order is available. Spacing and width are illustrative.'));
    group('Via lands');
    for(const key of keys){
     const j=d.copper.indexOf(key);
     const label=via[7][j]?micron(via[7][j])+' land':'Drill only';
     layerRow(key,{signal:true,name:alias(d,key),description:label});
    }
    return;
   }
   if(type==='net'&&net.pads.length>0&&net.pads.length<=8)pinRows();
   group('Layers · '+keys.length);
   for(const key of keys){
    const j=d.copper.indexOf(key);
    const a=net.tracks.filter(k=>tracks[k][1]===j).length,b=net.pads.filter(k=>pads[k][9]&(1<<j)).length;
    const v=net.vias.filter(k=>vias[k][7][j]).length,z=net.zones.filter(k=>zones[k][1]===j&&zones[k][3]).length;
    const description=via?(via[7][j]?micron(via[7][j])+' land':'Drill only'):dot(a?count(a,'segment'):'',b?count(b,'pad'):'',v?count(v,'land'):'',z?count(z,'fill'):'')||'Drill only';
    layerRow(key,{signal:true,description,name:alias(d,key)});
   }
   if(!keys.length)list.append(note('No routed copper or saved zone fill is available for this net.'));
   if(via){
    if(net.name){
     group('On this net');
     for(const k of net.vias.filter(k=>k!==i))if(Math.hypot(vias[k][1]-via[1],vias[k][2]-via[2])<=2)viaRow(k);
     list.append(row(net.name,count(net.pads.length,'pad'),count(net.vias.length,'via'),()=>cb.choose({type:'net',i:net.i})));
    }
    return;
   }
  }
  if(type==='pad'){
   group('On this pad');
   for(const key of d.copper.filter((_,j)=>rows[j].ink))layerRow(key,{signal:true});
   if(!rows.some(r=>r.ink)){
    for(const [j,key]of apertureNames.entries())if(index.raw.apertures[i]&(1<<j))layerRow(key,{signal:true});
    list.append(note('No copper lands are recorded for this pad.'));
   }
   if(rec.stack.length){group('Vias at the pad center');rec.stack.forEach(k=>viaRow(k.i))}
  }
  function pinRows(){
   group('Pad objects · '+number(pins.length));
   if(!pins.length)list.append(note('This record has no pads.'));
   for(const id of pins){
    const p=pads[id],fp=index.byPart[p[0]];
    const heading=fp.ref+(p[1]?'.'+p[1]:' · '+(p[5]===3?'Hole':'Unnumbered'));
    const duplicate=fp.pads.filter(j=>pads[j][1]===p[1]).length>1;
    const second=type==='net'?fp.name:nets[p[2]]||padType(p);
    const r=row(heading,duplicate?dot(second,pointLabel(p[3],p[4])):second,sideName(fp.p[2]),()=>cb.choose({type:'pad',i:id}));
    r.dataset.pad=id;list.append(r);
   }
  }
  if(type!=='pad'&&(type!=='net'||!net.pads.length||net.pads.length>8))pinRows();
  function viaRow(id,sectionView=false){
   const v=vias[id];
   const b=row(v[6],dot(sectionView?'':pointLabel(v[1],v[2]),'Ø '+micron(v[5])),spanLabel(v[3],v[4]),()=>cb.choose({type:'via',i:id},{view:sectionView?'section':'flat'}),sectionView?id===i:undefined);
   if(sectionView){
    b.onpointerenter=e=>{if(e.pointerType==='mouse')cb.highlight(id+1000)};
    b.onpointerleave=()=>cb.highlight(-1);
   }
   b.dataset.via=id;list.append(b);
  }
  if(type==='net'&&net.vias.length){
   group('Vias · '+number(net.vias.length));
   for(const id of net.vias)viaRow(id);
  }
  if(type==='part'&&part.p[6])list.append(note('This footprint is marked do not populate in the CAD file.'));
 }
 function update(next,source,ix,force=false){
  state=next;index=ix;
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===state.tab)));
  const {view,tab,overlay}=state;
  const active=overlay?'record':tab!=='layers'?tab:view==='section'?'section':'layers';
  const sig=overlay?[active,overlay.sel.type,overlay.sel.i,overlay.sel.number,view==='section'].join('-'):active;
  const rebuild=force||signature!==sig||d!==source;
  signature=sig;d=source;
  if(rebuild){reset();list.scrollTop=0;$('.rail-top').scrollTop=0}
  focus.replaceChildren();search.hidden=!['nets','parts'].includes(active);
  if(active==='layers'){
   layerFocus();if(rebuild)layerList();selected(state.layer);keepVisible(state.layer);
  }else if(active==='section'){
   sectionFocus();if(rebuild)sectionList();selected(state.section);keepVisible(state.section);
  }else if(active==='record'){
   focusRecord();if(rebuild)recordList();selected(state.layer);
   if(!rebuild)keepVisible(state.layer);
  }else{
   inputMode();
   if(index)records();
   else{matches.textContent='Reading the layout…';list.replaceChildren()}
  }
 }
 function prepare(source,dat){cache=dat;d=source;filter.value='';filterMode='';signature='';reset()}
 return {prepare,update};
}
