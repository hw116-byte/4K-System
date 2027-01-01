'use strict';
(()=>{
 // WebKit can cancel the document before inserting a body on legacy deep links.
 if(!document.body)return;
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const base=new URL(document.body.dataset.base||'./',location.href);
const addr=p=>new URL(p,base).href;
const query=new URLSearchParams(location.search);
const replace=(k,s)=>{let u=new URL(location.href);if(s)u.searchParams.set(k,s);else u.searchParams.delete(k);history.replaceState(null,'',u)};
const choose=(select,value)=>{if([...select.options].some(o=>o.value===value))select.value=value};
const node=(tag,txt)=>{let el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el};
const fmt=s=>String(s).toLowerCase().trim().replace(/[\s\-·_\/]+/g,' ');
const matches=(q,s)=>{const txt=fmt(s);return fmt(q).split(' ').every(t=>txt.includes(t))};
// A full pin or reference names one contact. Partial net names still work.
const partMatches=(s,contact,text)=>{
 const terms=fmt(s).split(' '),full=fmt(contact),line=fmt(text);
 return terms.every(t=>/^(?:j|mc|u|tp|p|cn|sw|led)\d+\.[a-z]*\d+$/.test(t)?t===full:line.includes(t))
};
const bind=(selectors,cb)=>selectors.forEach(s=>$(s).addEventListener('input',cb));
const more=$('.more');
document.addEventListener('click',e=>{if(!more.contains(e.target))more.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&more.open){more.open=false;$('summary',more).focus()}});
async function data(url){
 const r=await fetch(url);if(!r.ok)throw Error('File unavailable');return r.json()
}
function error(el){el.textContent='The interactive table could not load. Download the corresponding CSV or reload the page.'}
function tabGroup(sel,change){
 const btns=$$(sel);
 btns.forEach((b,n)=>{
  b.addEventListener('click',()=>change(b));
  b.addEventListener('keydown',e=>{
   const idx={ArrowRight:(n+1)%btns.length,ArrowLeft:(n-1+btns.length)%btns.length,Home:0,End:btns.length-1}[e.key];
   if(idx!==undefined){e.preventDefault();btns[idx].focus();change(btns[idx])}
  })
 })
}
if($('#systems')){
 const show=(b,set=true)=>{
  for(let a of $$('[data-route]')){
   a.setAttribute('aria-selected',a===b);a.tabIndex=a===b?0:-1;
   document.getElementById(a.getAttribute('aria-controls')).hidden=a!==b
  }
  if(set)replace('path',b.dataset.route)
 };
 tabGroup('[data-route]',show);
 const selected=$$('[data-route]').find(b=>b.dataset.route===query.get('path'));if(selected)show(selected,false)
}
if($('#filter')&&!$('#library-v5')){
 const search=$('#filter'),group=$('#role'),system=$('#system'),sets=JSON.parse($('#systems-data').textContent);
 search.value=query.get('q')||'';choose(group,query.get('group'));choose(system,query.get('system'));
 let extended={};
 function filter(update=true){
  let total=0;
  for(const wrap of $$('[data-family]')){
   const family=wrap.dataset.family;
   let count=0;
   for(const card of $$('.card',wrap)){
    const k=card.dataset.key;
    const libraryEntry=extended[k]||['',''],s=search.value.trim();
    let direct='',list='';
    if(s.length>=2){
     if(libraryEntry[1].split(' • ').some(line=>matches(s,line))) {list='parts';direct='Find component'}
     if(libraryEntry[0].split(' • ').some(line=>matches(s,line))&&(!list||s.includes('.'))) {list='pins';direct='Locate pin'}
    }
    let match=$('.hit',card);
    if(direct){
     if(!match){match=node('a');match.className='hit';card.append(match)}
     match.textContent=direct+' →';
     match.href=$('.cardlink',card).href+'?'+new URLSearchParams({list,find:s})+'#contacts'
    }else if(match)match.remove();
    card.hidden=!((group.value==='all'||group.value===family)&&
     (system.value==='all'||sets[system.value].includes(k))&&matches(search.value,card.dataset.search+' '+libraryEntry.join(' ')));
    if(!card.hidden)count++;
   }
   total+=count;wrap.hidden=!count;
   $('h2 span',wrap).textContent=count;
   $('.jumpto[href="#'+family+'"]').hidden=!count
  }
  $('#results').textContent=total+(total===1?' entry':' entries');
  $('.nothing').hidden=total!==0;$('.jumplist').hidden=total===0;
  if(update){replace('q',search.value||'');replace('group',group.value==='all'?'':group.value);replace('system',system.value==='all'?'':system.value)}
 }
 $('#clear').onclick=()=>{search.value='';group.value=system.value='all';filter();search.focus()};
 bind(['#filter','#role','#system'],()=>filter());
 filter(false);
 data(addr('reference/files/search.json')).then(d=>{extended=d;if(search.value)filter(false)}).catch(()=>{})
}
if($('#file-search')){
 const form=$('#file-search'),group=$('#file-group'),type=$('#file-type');
 const filenames=new Set($$('.entry [data-filename] a[download]').map(a=>a.download.toLowerCase()));
 form.value=query.get('q')||'';choose(group,query.get('group'));choose(type,query.get('type'));
 function filter(update=true){
  // An exact filename contains punctuation that the general word search
  // ignores. Preserve it to distinguish a board from its matching frame.
  const exact=form.value.toLowerCase().split(/\s+/).find(word=>filenames.has(word));
  let n=0;
  for(const card of $$('.entry')){
   let all=group.value===''||card.dataset.category===group.value;
   let any=false;
   for(const list of $$('[data-filegroup]',card)){
    let ok=false;
    for(const line of $$('[data-filename]',list)){
     line.hidden=!matches(form.value,card.dataset.name+' '+line.dataset.filename)||
      !!exact&&$('a[download]',line)?.download.toLowerCase()!==exact;
     if(!line.hidden)ok=true
    }
    list.hidden=!ok||(type.value!==''&&type.value!==list.dataset.filegroup);
    if(!list.hidden)any=true
   }
   card.hidden=!all||!any;
   if(!card.hidden)n++;
   $('.directpdf',card).hidden=!!(type.value&&type.value!=='sheet');
   const len=$$('[data-filegroup]:not([hidden]) [data-filename]:not([hidden])',card).length;
   $('em',card).textContent=len+(len===1?' file':' files');
   $('details',card).open=!card.hidden&&(!!type.value||!!form.value.trim()||location.hash==='#'+card.id)
  }
  $('#file-count').textContent=n+(n===1?' entry':' entries');
  $('.nothing').hidden=!!n;
  if(update){replace('q',form.value);replace('group',group.value);replace('type',type.value)}
 }
 bind(['#file-search','#file-group','#file-type'],()=>filter());
 $('#file-clear').onclick=()=>{form.value=group.value=type.value='';filter();form.focus()};
 filter(false);
}
if($('#locator')){
 function drawLocation(b,edit=true){
  const label=b.dataset.spot;
  for(const item of $$('[data-spot]'))item.setAttribute('aria-pressed',String(item.dataset.spot===label));
  for(const note of $$('[data-desc]'))note.hidden=note.dataset.desc!==label;
  $('.negpoint').hidden=label!=='J921';if(edit)replace('locate',label)
 }
 tabGroup('.loc-item',drawLocation);tabGroup('.loc-marker',drawLocation);
 const target=$$('.loc-item').find(b=>b.dataset.spot===query.get('locate'));if(target)drawLocation(target,false)
}
const tests=$$('[data-check]');
if(tests.length){
 function progress(){
  let count=tests.filter(b=>b.checked).length;
  $('#progress').textContent=count+' of '+tests.length+' checked';
  $('progress').value=count;
 }
 tests.forEach(t=>t.onchange=progress);
 $('#reset-tests').onclick=()=>{tests.forEach(t=>t.checked=false);progress()};
 progress()
}
function table(el,heads,rows,selection){
 const head=$('thead',el),body=$('tbody',el);
 if(heads){
  const header=node('tr');heads.forEach(k=>{const th=node('th',k);th.scope='col';header.append(th)});head.replaceChildren(header)
 }
 const frag=document.createDocumentFragment();
 for(const [index,values]of rows){
  const row=node('tr');row.dataset.index=index;
  values.forEach((v,i)=>{
   const td=node('td');if(!i){let b=node('button',v);b.setAttribute('aria-label','Locate '+values.slice(0,2).join(' '));td.append(b)}
   else td.textContent=v;
   row.append(td)
  });frag.append(row)
 }
 body.replaceChildren(frag);el.closest('.scrolltable').scrollTop=0;
 function select(idx,scroll=false){
  const next=$('tr[data-index="'+idx+'"]',body);
  const prev=$('tr[aria-selected="true"]',body);if(prev)prev.setAttribute('aria-selected','false');
  if(next){
   next.setAttribute('aria-selected','true');
   if(scroll){const view=el.closest('.scrolltable');view.scrollTop+=next.getBoundingClientRect().top-view.getBoundingClientRect().top-view.clientHeight*.5}
   selection(+idx)
  }
 }
 body.onclick=e=>{const r=e.target.closest('tr');if(r)select(r.dataset.index)};
 if(rows.length)select(rows[0][0]);
 return select
}
if($('[data-alias]')){
 const stack=$('#stack'),search=$('#signal-search'),kind=$('#kind');
 choose(stack,query.get('stack'));search.value=query.get('q')||'';choose(kind,query.get('kind'));
 data(addr('reference/files/assignments.json')).then(db=>{
  function render(update=true){
   const k=stack.value,rows=db[k];
   const candidates=rows.map((r,i)=>[i,r]).filter(([i,r])=>partMatches(search.value,r[0],r.join(' '))&&(!kind.value||r[4]===kind.value));
   candidates.sort(([,a],[,b])=>Number(b.some(x=>fmt(x)===fmt(search.value)))-Number(a.some(x=>fmt(x)===fmt(search.value))));
   const anchor=$('#assignment-file');
   anchor.href=addr('reference/'+k+'/frontend-map.csv');anchor.download=k+'-frontend-map.csv';
   $('#assign-note').textContent=k.startsWith('site')?'This board repurposes the Frontend pins. Match the stack function before assigning I/O direction.':k==='ldo-a'?'Two DATA1 signals cross the Frontend labels. Select Different labels to isolate both.':'All 121 interface signal labels agree. Power and return contacts are shown separately.';
   const trace=$('.trace');trace.hidden=!candidates.length;
   const nav=$('#assigned-path');
   if(nav)nav.hidden=!candidates.length;
   const show=i=>{
    const [pin,sig,fe,ball]=rows[i];
    for(const [id,label] of Object.entries({pin,src:sig,label:fe,ball:ball||'—'}))$('#net-'+id).textContent=label;
    if(nav)nav.dispatchEvent(new CustomEvent('assign-contact',{detail:{key:k,pin}}));
   };
   const select=table($('#assignments'),null,candidates.map(([i,r])=>[i,r.map(e=>e||'—')]),show);
   if(!search.value&&!kind.value)select(k.startsWith('site')?15:0,true);
   $('#count-alias').textContent=candidates.length?candidates.length+' of 140 contacts':'No contacts match. Clear the search or change the comparison.';
   if(update){replace('stack',k);replace('q',search.value);replace('kind',kind.value)}
  }
  bind(['#stack','#signal-search','#kind'],()=>render());
  $('#reset-alias').onclick=()=>{search.value=kind.value='';render()};
  render(false)
 }).catch(()=>error($('#count-alias')));
 const showPort=(button,update=true)=>{
  let n=Number(button.dataset.port);
  for(const b of $$('[data-port]'))b.setAttribute('aria-pressed',b===button);
  for(const r of $$('[data-portrow]'))r.hidden=+r.dataset.portrow!==n;
  $('#cabletitle').textContent='P'+n+' · J'+(609+n)+' → Frontend J3 · SW600 position '+(n+1);
  if(update)replace('port',n)
 };
 tabGroup('[data-port]',showPort);
 let port=$$('[data-port]').find(b=>b.dataset.port===query.get('port'));if(port)showPort(port,false)
}
const lookup=$('[data-lookup]'),probe=$('[data-probe]');
if(lookup||probe){
 const q=$('#partsearch'),box=$('#map'),body=$('#maptable'),status=$('#rowcount'),readout=$('#location');
 const svg=(t,attrs)=>{const a=document.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v]of Object.entries(attrs))a.setAttribute(k,v);return a};
 const draw=svg('svg',{viewBox:'0 0 600 488',role:'img','aria-label':probe?'Recording sites by shank':'Front projection of the PCB outline and selected location'});
 const axes=svg('g',{}),cloud=svg('g',{}),point=svg('g',{'pointer-events':'none'});
 draw.append(axes,cloud,point);box.append(draw);
 let pos,select,dots=[];
 function drawPoint(idx){
  let [x,y]=pos[idx];point.replaceChildren(
   svg('circle',{cx:x,cy:y,r:17,fill:'#fcbe46','fill-opacity':.35,stroke:'#fff','stroke-width':3}),
   svg('circle',{cx:x,cy:y,r:9,fill:'none',stroke:'#f69b21','stroke-width':3}),
   svg('circle',{cx:x,cy:y,r:3.7,fill:'#ef780d',stroke:'#fff','stroke-width':1.4}));
 }
 function dot(i,r,desc,color){
  let [x,y]=pos[i];const c=svg('circle',{cx:x,cy:y,r,fill:color,'data-index':i});
  const t=svg('title',{});t.textContent=desc;c.append(t);dots.push(c);cloud.append(c)
 }
 function highlight(indices){
  const hits=new Set(indices);dots.forEach((c,i)=>{
   const match=hits.has(i);c.style.opacity=match?1:.11;
   if(lookup)c.toggleAttribute('data-hit',match);
  });
  if(!hits.size){point.replaceChildren();readout.textContent='No matching rows. Try a different pin, channel or reference.'}
 }
 cloud.addEventListener('click',e=>{if(e.target.dataset.index!==undefined)select(+e.target.dataset.index,true)});
 data(probe?'contacts.json':'map.json').then(d=>{
  if(probe){
   const axis=$('#probeaxis');q.value=query.get('contact')||query.get('channel')||'';
   if(query.has('channel'))axis.value='ch';
   // Coordinates in the device export share one physical scale. The OASIS
   // openings use a different pitch, so there's no guessed shank silhouette.
   const open=$('#open-contact'),scale=.209,left=300-750*scale,bottom=456;
   for(let j=0;j<4;j++){
    const x=left+500*scale*j;
    const label=svg('text',{x:x,y:23,'text-anchor':'middle',fill:'#424952','font-size':18});
    label.textContent='Shank '+(j+1);axes.append(label)
   }
   pos=d.map(([n,_,ch,x,y])=>[left+x*scale,bottom-y*scale]);
   d.forEach(([n,c,ch],i)=>dot(i,10*scale,'Contact '+c+' · Channel '+ch,'#225a61'));
   axes.append(svg('path',{d:'M'+left+' 471v5h'+(scale*500)+'v-5',fill:'none',stroke:'#53606b','stroke-width':1.5}));
   const ruler=svg('text',{x:left+scale*500+11,y:481,fill:'#53606b','font-size':16});
   ruler.textContent='500 µm';axes.append(ruler);
   function render(change=true){
    const k=axis.value==='id'?1:2;
    const rows=d.map((r,i)=>[i,r]).filter(([i,r])=>q.value.trim()===''||String(r[k])===q.value.trim());
    highlight(rows.map(r=>r[0]));
    status.textContent=rows.length+' of 512 contacts';
    if(open)open.hidden=!rows.length;
    select=table(body,['Contact','Channel','Shank','X (µm)','Y (µm)'],rows.map(([i,[n,c,ch,x,y]])=>[i,[c,ch,n,x,y]]),i=>{
     let [n,c,ch,x,y]=d[i];readout.textContent='Shank '+n+' · Contact '+c+' → Channel '+ch+' · '+x+', '+y+' µm';drawPoint(i);
     if(open)open.href=addr('reference/probe/layout/?contact='+c);
    });
    if(change){replace('contact',k===1?q.value:'');replace('channel',k===2?q.value:'')}
   }
   bind(['#partsearch','#probeaxis'],()=>render());render(false);
   return
  }
  const connector=$('#connector');
  const contactChange=detail=>lookup.dispatchEvent(new CustomEvent('pcb-contact',{detail}));
  const manifest=$('#board-bridge'),bridge=manifest?JSON.parse(manifest.textContent):null;
  if(bridge?.points){
   [d.w,d.h]=bridge.size.map(n=>n/1e6);
   for(const [i,face] of Object.entries(bridge.faces))d.pins[i][3]=face;
   for(const mode of ['parts','pins']){
    for(const [i,xy] of Object.entries(bridge.points[mode]))d[mode][i].splice(-2,2,...xy.map(n=>n/1e6));
   }
  }
  const isHole=i=>bridge&&Object.hasOwn(bridge.holes,i);
  const selection=detail=>lookup.dispatchEvent(new CustomEvent('pcb-selection',{detail}));
  const ratio=Math.min(550/d.w,430/d.h),project=([x,y])=>[300+(x-d.w/2)*ratio,244+(y-d.h/2)*ratio];
  for(const path of d.edges){
   const points=path.map(pt=>project(pt).join(',')).join(' ');
   axes.append(svg('polygon',{points,fill:'#18564f',stroke:'#143d3b','stroke-width':2.4,'stroke-linejoin':'round'}))
  }
  let mode=query.get('list')==='parts'?'parts':'pins';
  q.value=query.get('find')||'';
  function groupKey(r){return mode==='pins'?r[0]:r[0].replace(/[0-9].*$/,'')}
  function drawBoard(){
   const src=d[mode];
   for(const b of $$('[data-list]'))b.setAttribute('aria-pressed',b.dataset.list===mode);
   const refs=[...new Set(src.map(groupKey))];
   connector.replaceChildren(new Option('All',''));
   for(const k of refs)connector.add(new Option(k,k));
   choose(connector,query.get('ref'));
   pos=src.map(row=>project(row.slice(-2)));
   cloud.replaceChildren();dots=[];
   src.forEach((r,i)=>{
    const hole=mode==='pins'&&isHole(i);
    const label=hole?' · Non-plated mounting hole':mode==='pins'?'.'+r[1]+' '+r[2]:' '+r[1];
    dot(i,mode==='pins'?Math.max(1.9,Math.min(4,ratio*.14)):4.6,r[0]+label,r[mode==='pins'?3:2]==='Front'?'#e8c77e':'#a9ded4');
   });
  }
  function render(update=true){
   const src=d[mode],isPin=mode==='pins';
   const rows=[];
   const onePart=!isPin&&/^[a-z]+\d+$/i.test(q.value.trim())&&src.some(a=>fmt(a[0])===fmt(q.value));
   for(const [i,r] of src.entries()){
    if(connector.value&&groupKey(r)!==connector.value)continue;
    const hole=isPin&&isHole(i);
    const name=r[0]+(isPin&&!hole?'.'+r[1]:'');
    const keywords=hole?name+'.1 non-plated mounting hole':name+' '+r.slice(0,-2).join(' ');
    if(!partMatches(q.value,name,keywords))continue;
    if(onePart&&fmt(name)!==fmt(q.value))continue;
    let entry=hole?[name,'Mounting hole',r[3]]:isPin?[name,r[2],r[3]]:[name,r[1],r[2],r[3]];
    rows.push([i,entry,Number(fmt(name)===fmt(q.value)||r.slice(1,-2).some(a=>fmt(a)===fmt(q.value)))])
   }
   if(q.value)rows.sort((a,b)=>b[2]-a[2]);
   highlight(rows.map(r=>r[0]));
   if(!rows.length){contactChange(null);selection(null)}
   status.textContent=rows.length+' of '+src.length+(isPin?' contact rows':' component entries');
   select=table(body,isPin?['Contact','Board net','Face']:['Ref','Value','Face','CAD'],rows,i=>{
    let r=src[i];const [x,y]=r.slice(-2);
    const hole=isPin&&isHole(i);
    const label=hole?' · Non-plated mounting hole':isPin?'.'+r[1]+' · '+r[2]:' · '+r[1]+(r[4]&&r[4]!==r[1]?' · '+r[4]:'');
    readout.textContent=r[0]+label+' · '+r[isPin?3:2]+' · X '+x+' / Y '+y+' mm';
    drawPoint(i)
    contactChange(isPin&&!hole?{pin:r[0]+'.'+r[1],net:r[2],index:i,ratio,face:r[3]}:null);
    selection({mode,index:i,row:r,hole,x,y,ratio,width:d.w,height:d.h});
   });
   if(update){replace('list',isPin?'':'parts');replace('find',q.value);replace('ref',connector.value)}
  }
  tabGroup('[data-list]',b=>{mode=b.dataset.list;q.value='';query.delete('ref');drawBoard();render()});
  bind(['#partsearch','#connector'],()=>render());
  drawBoard();render(false)
 }).catch(()=>error(status))
}

const viewer=$('.viewer');
if(viewer){
 const stage=$('#stage'),model=$('#model'),layout=$('#layout'),tools=$('.modeltools'),cap=$('#cap'),big=$('#expand');
 const drawing=$('.magnify'),img=$('.mainimg'),original={src:img.src,alt:img.alt,cap:cap.textContent,set:img.srcset,full:img.dataset.hd,studio:img.classList.contains('studio')};
 const id=viewer.dataset.id,buttons=$$('[data-view]',viewer),poses=$$('[data-pose]',viewer);
 const dialog=$('#zoom'),zoom=$('#zoomspace'),large=$('img',zoom);
 let loader,engine,active='iso',scale=1;
 function expand(open){
  viewer.classList.toggle('big',open);big.setAttribute('aria-pressed',String(open));
  const label=open?'Exit enlarged view':'Enlarge current view';big.title=label;big.setAttribute('aria-label',label);
  big.innerHTML=open?'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="2"/></svg>':bigIcon;
  for(const section of document.querySelectorAll('body > *, main > *')){
   if(section===viewer||section.contains(viewer)||section.nodeName==='SCRIPT')continue;
   if(open&&!section.inert){section.inert=true;section.dataset.expandedBlock='1'}
   else if(!open&&section.dataset.expandedBlock){section.inert=false;delete section.dataset.expandedBlock}
  }
  for(const el of $$('#zoom,[data-hold]',document))el.inert=false;
  if(!open)big.focus({preventScroll:true})
 }
 const bigIcon=big.innerHTML;
 big.onclick=()=>expand(!viewer.classList.contains('big'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&viewer.classList.contains('big')&&!dialog.open)expand(false)});
 window.addEventListener('message',e=>{
  if(e.origin===location.origin&&e.source===$('iframe',layout)?.contentWindow&&e.data?.type==='native-pcb-key'&&e.data.key==='Escape'&&viewer.classList.contains('big'))expand(false)
 });
 function resize(n,x=.5,y=.5){
  const w=zoom.clientWidth,h=zoom.clientHeight;
  const cx=(zoom.scrollLeft+x*w)/Math.max(1,zoom.scrollWidth),cy=(zoom.scrollTop+y*h)/Math.max(1,zoom.scrollHeight);
  scale=n===0?1:Math.max(1,Math.min(8,scale*(n>0?Math.SQRT2:Math.SQRT1_2)));
  large.style.width=large.style.height=(100*scale)+'%';large.style.cursor=scale>7.99?'zoom-out':'zoom-in';
  zoom.scrollLeft=cx*zoom.scrollWidth-x*w;zoom.scrollTop=cy*zoom.scrollHeight-y*h;
  $('[data-scale="-1"]').disabled=scale<=1.001;$('[data-scale="1"]').disabled=scale>=7.999
 }
 drawing.onclick=()=>{
  const source=active==='iso'&&original.full?original.full:img.src;
  large.src=source;large.alt=img.alt;$('#original').href=source;$('.zoomtools strong').textContent=img.alt;
  dialog.showModal();resize(0);$('#close').focus()
 };
 $('#close').onclick=()=>dialog.close();
 for(const b of $$('[data-scale]'))b.onclick=()=>resize(+b.dataset.scale);
 large.onclick=e=>{let b=zoom.getBoundingClientRect();resize(scale>7.99?0:1,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)};
 let drag;
 large.ondragstart=e=>e.preventDefault();
 large.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&scale>1)drag={x:e.clientX,y:e.clientY,dx:zoom.scrollLeft,dy:zoom.scrollTop}});
 large.addEventListener('pointermove',e=>{
  if(!drag||!(e.buttons&1))return;
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3)drag.moved=true;
  if(drag.moved){large.setPointerCapture(e.pointerId);zoom.scrollLeft=drag.dx+drag.x-e.clientX;zoom.scrollTop=drag.dy+drag.y-e.clientY}
 });
 large.addEventListener('click',e=>{if(drag?.moved)e.stopImmediatePropagation();drag=null},true);
 dialog.addEventListener('keydown',e=>{if('+-=0'.includes(e.key)){resize(e.key==='0'?0:e.key==='-'?-1:1);e.preventDefault()}});
 const poseStatus=()=>{
  if(active==='3d')cap.textContent=engine.exploded?'Parts separated for inspection. Offsets are illustrative.':help3D();
  for(const t of poses)if(t.dataset.pose==='explode'){t.textContent=engine.exploded?'Reassemble':'Separate parts';t.setAttribute('aria-pressed',String(engine.exploded))}
 };
 const poseTool=b=>{
  const mode=b.dataset.pose;
  if(!engine)return;
  engine.pose(mode);
  if(mode==='explode'||mode==='iso')replace('split',engine.exploded?'1':'');
  poseStatus();
 };
 const help3D=()=>model.querySelector('[data-probe="ready"]')?'Select a part · Drag to turn · Pinch or scroll to zoom':'Drag to turn · Pinch or scroll to zoom · Right-drag to pan.';
 poses.forEach(b=>b.onclick=()=>poseTool(b));
 async function change(button,edit=true){
  let mode=button.dataset.view;
  if(mode==='pins'){
   if(viewer.classList.contains('big'))expand(false);
   location.hash='contacts';$('#contacts').scrollIntoView({block:'start'});$('#partsearch').focus({preventScroll:true});return
  }
  active=mode;
  if(mode!=='3d')model.dispatchEvent(new CustomEvent('model-deactivate'));
  const splitLink=$('.separate-link',viewer);if(splitLink)splitLink.hidden=mode==='3d';
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  if(edit)replace('face',mode==='iso'?'':mode);
  drawing.hidden=['3d','pcb'].includes(mode);model.hidden=mode!=='3d';layout.hidden=mode!=='pcb';tools.hidden=true;
  if(!drawing.hidden){
   const meta=button.dataset,first=mode==='iso';
   const old=addr('reference/'+id+'/'+mode+'.webp');
   const source=first?original.src:meta.art?addr(meta.art):old;
   const roll=first?original.set:meta.medium?addr(meta.medium)+' '+(+meta.width/2)+'w, '+source+' '+meta.width+'w':'';
   img.classList.toggle('studio',first?original.studio:!!meta.art);
   img.onerror=meta.fallback?()=>{
    if(active!==mode)return;
    img.onerror=null;img.removeAttribute('srcset');img.src=addr(meta.fallback);
    img.classList.remove('studio');
    cap.textContent=meta.recovery||'Original drawing · Select to enlarge.';
   }:null;
   if(roll)img.srcset=roll;else img.removeAttribute('srcset');
   img.src=source;
   img.alt=meta.alt||original.alt+(first?'':mode==='top'?' · Front':' · Back');
   cap.textContent=meta.caption||(first?original.cap:(mode==='top'?'Front':'Back')+' · Viewed from this face. Select to enlarge.');
  }else if(mode==='pcb'){
   cap.textContent='Select layers or isolate a net in the PCB viewer.';
   if(!layout.children.length){const f=node('iframe');f.title=original.alt+' · PCB layout';f.src=viewer.dataset.pcb;f.allowFullscreen=true;layout.append(f)}
  }else{
   cap.textContent=help3D();
   try{
    if(!loader){
     model.textContent='Loading the 3D model…';
     loader=import(addr('reference/three-view.mjs?v=5.5')).then(m=>m.show(model,id,viewer.dataset.model))
    }
    engine=await loader;
    if(query.get('split')==='1'&&$('[data-pose=explode]')){query.delete('split');if(!engine.exploded)poseTool($('[data-pose=explode]'))}
    if(active==='3d'){tools.hidden=false;engine.resize();poseStatus()}
   }catch{
    model.textContent='3D is unavailable here. Use the overview or download the model.';model.dataset.ready='error';
    if(active==='3d')cap.textContent='Check WebGL support and your connection.';loader=null
   }
  }
 }
 tabGroup('[data-view]',change);
 let start=buttons.find(b=>b.dataset.view===query.get('face'));if(start)change(start,false)
}
})();
