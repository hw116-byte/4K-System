/** Each path uses the checked contact pairs and the saved net name on each PCB. */
const byId=id=>document.getElementById(id);
const make=(tag,text,cls)=>{
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(cls)node.className=cls;
 return node;
};
const stepName=(b)=>{
 if(b.key.startsWith('j'))return b.position.replace(' face','');
 return ({'direct-4k':'4K carrier V18','direct-g':'Carrier V6','site-ldo':'LDO V5','site-flex':'Flex V4',
  'ldo-a':'Integrated LDO','ldo-b':'Separate LDO','daughter':'512 LDO','radio-logic':'Logic board'})[b.part]||b.name;
};

export function makeSignals(ctx,{addr,part,openState,highlight,layerLink,getState}){
 const chip=byId('trace-chip'),line=byId('trace-line'),steps=byId('steps');
 const signals=ctx.signals;
 const start=signals.length===8?8:1;
 const rows=s=>s.chip?signals[s.chip-1].lines[s.line]:[];
 const at=s=>rows(s).find(t=>t[0]===s.board);
 const title=s=>signals[s.chip-1].name+' · '+s.line;
 const address=s=>addr(ctx.path+'connections/?chip='+s.chip+'&line='+s.line+'#signal-route');
 const read=q=>{
  const value=q.get('chip'),key=q.get('line');
  const valid=/^[1-8]$/.test(value)&&Number(value)<=signals.length;
  const exact=Object.hasOwn(signals[0].lines,key);
  return {chip:valid?Number(value):(!value&&exact?start:0),line:exact?key:'D1'};
 };
 let before=history.state?.signalOrigin||null;
 function open(initial=start,signal='D1'){
  const s=getState();
  before={spread:s.spread,board:s.board,face:s.face,pick:s.pick||'',scroll:document.querySelector('aside').scrollTop};
  openState({chip:initial,line:signal,spread:s.spread||70,board:'',face:'3d'},true,true);
  chip.disabled?line.focus({preventScroll:true}):chip.focus({preventScroll:true});
 }
 function close(all=false){
  const board=all?'':before?.board||'';
  openState({chip:0,line:'D1',spread:before?.spread??0,board,face:board?before.face:'3d',pick:board?before.pick||'':''},false,true);
  const aside=document.querySelector('aside');
  aside.scrollTop=all?0:before?.scroll||0;before=null;
  (board?byId('through-board'):byId('trace'))?.focus({preventScroll:true});
 }
 function pinName(s){
  const q=new URLSearchParams(s.pick);
  return q.has('part')&&q.has('pin')?q.get('part')+'.'+q.get('pin'):'';
 }
 function pinQuery(name){
  const dot=name.lastIndexOf('.');
  return new URLSearchParams({part:name.slice(0,dot),pin:name.slice(dot+1)});
 }
 function atPin(s,j){
  const name=at(s)?.[2][j];
  return name?pinQuery(name):null;
 }
 function endpoint(s){
  return at(s)?.[2].indexOf(pinName(s))??-1;
 }
 function matchPin(board,ref){
  const matches=[];
  for(const [i,device]of signals.entries()){
   for(const [line,steps]of Object.entries(device.lines)){
    if(steps.some(step=>step[0]===board.key&&step[2].includes(ref)))matches.push([i,line]);
   }
  }
  return matches.length===1?matches[0]:null;
 }
 function shortcut(board){
  const index=signals.findIndex(d=>d.lines.D1.some(step=>step[0]===board.key));
  if(index<0)return null;
  const button=make('button');
  button.id='through-board';button.type='button';
  const label=make('span');button.append(label);
  button.update=s=>{
   const ref=pinName(s);
   const hit=ref?matchPin(board,ref):s.pick?null:[index,'D1'];
   button.hidden=!hit;
   if(!hit)return;
   const [i,signal]=hit;
   label.textContent='Trace '+signals[i].name+' '+signal;
   button.setAttribute('aria-label',label.textContent+' through '+board.name+(ref?' at '+ref:''));
   button.onclick=()=>open(i+1,signal);
  };
  button.update(getState());
  return button;
 }
 function pins(s,select,visible){
  const bar=byId('path-pads');
  if(!s.chip&&s.board)byId('through-board')?.update(s);
  if(!bar)return;
  const row=s.chip&&s.board&&s.face==='3d'&&visible?at(s):null;
  bar.hidden=!row;
  if(!row)return;
  const used=pinName(s),signature=[s.board,s.chip,s.line,...row[2]].join('/');
  if(bar.dataset.assignment!==signature){
   bar.replaceChildren();bar.dataset.assignment=signature;
   for(const name of row[2]){
    const button=make('button',name);
    const info='Show '+name+' · '+row[1]+' on '+stepName(part.get(s.board))+' in 3D';
    button.title=info;button.setAttribute('aria-label',info);button.dataset.contact=name;
    button.type='button';button.onclick=()=>select(pinQuery(name));
    bar.append(button);
   }
  }
  for(const button of bar.children)button.setAttribute('aria-pressed',String(button.dataset.contact===used));
 }
 function inspect(id,face){
  const s=getState();
  if(!rows(s).some(t=>t[0]===id))return;
  if(id===s.board&&face===s.face){
   if(face==='pcb')applyNet(byId('layout').firstChild);
   else openState({board:'',face:'3d'},false,true);
   return;
  }
  openState({board:id,face},!s.board,true);
 }
 function change(){
  const s=getState(),next={chip:Number(chip.value),line:line.value};
  if(s.board&&!rows(next).some(t=>t[0]===s.board)){
   const same=rows(next).find(t=>part.get(t[0]).part===part.get(s.board).part);
   next.board=(same||rows(next).at(-1))[0];
  }
  // Follow the same endpoint on the newly selected line when the reader
  // has already chosen one of the pins in this board's signal path.
  if(s.face==='3d'){
   const current=new URLSearchParams(s.pick),q=atPin({...s,...next},endpoint(s));
   if(q){
    if(current.get('bare')==='0')q.set('bare','0');
    next.pick=q.toString();
   }
  }
  openState(next,false);
 }
 function note(s){
  if(ctx.key==='a'&&s.line==='D1'&&[6,8].includes(s.chip)){
   const [first]=rows(s);
   return 'V29 labels '+first[2][1]+' as '+first[1]+'. V51 maps that contact to ASIC '+s.chip+' D1.';
  }
  if(ctx.key==='three')return 'Proposed V5 assignments. V29 labels refer to the original headstage.';
  if(ctx.key==='wireless')return 'Net assignments only. The logic board still has 22 open connections.';
  if(ctx.key==='direct')return 'J2 numbering reverses between the 512 LDO and PCB 512.';
  if(ctx.key==='direct4k')return 'MC pin numbers refer to the V18 carrier. The XEM8305 is omitted.';
  const last=part.get(rows(s).at(-1)[0]);
  return last.position.replace(' face · ',' · ')+' board. '+(ctx.key==='b'?'V29 labels match Option B.':'Option A uses the V51 assignment.');
 }
 function render(s,prev){
  byId('signal').hidden=!s.chip;
  if(!s.chip)return;
  chip.value=String(s.chip);line.value=s.line;
  byId('trace-table').href=address(s);
  byId('trace-map').href=addr('reference/pins/?design='+ctx.key+'&chip='+s.chip+'&line='+s.line+'#signal-map');
  const compare=byId('trace-compare');
  if(compare){
   const other=ctx.key==='a'?'b':'a';
   compare.href=addr('systems/?left='+ctx.key+'&right='+other+'&chip='+s.chip+'&line='+s.line+'#signal-comparison');
  }
  if(s.chip!==prev.chip||s.line!==prev.line){
   byId('trace-note').textContent=note(s);
   const content=document.createDocumentFragment();
   for(const [i,[key,net,pins,saved]] of rows(s).entries()){
    const b=part.get(key);
    const step=make('li'),name=stepName(b),thumbnail=make('img');
    step.dataset.step=key;
    thumbnail.src=addr(b.thumb);thumbnail.alt='';thumbnail.width=44;thumbnail.height=34;
    const board=make('button',undefined,'step-board'),label=make('span');
    label.append(make('strong',name),make('code',net));
    board.append(make('span',i+1,'ordinal'),thumbnail,label);
    board.setAttribute('aria-label','Inspect '+name+' in 3D, '+net);
    board.onclick=()=>inspect(key,'3d');
    const layout=make('button','Layout','step-layout');
    layout.setAttribute('aria-label','Show '+net+' in the '+name+' KiCad layout');
    layout.onclick=()=>inspect(key,'pcb');
    const links=make('div',undefined,'step-pins');
    for(const pin of pins){
     const a=make('a',pin);
     a.href=addr(b.href+'?find='+encodeURIComponent(pin)+'&list=pins#contacts');
     a.setAttribute('aria-label','Locate '+pin+' on '+name);
     if(links.childElementCount)links.append(make('span','·'));
     links.append(a);
    }
    for(const event of ['pointerenter','focusin'])step.addEventListener(event,()=>highlight(key));
    for(const event of ['pointerleave','focusout'])step.addEventListener(event,()=>highlight(''));
    const layers=make('a','Layers','step-layers'),actions=make('div',undefined,'step-actions');
    layerLink(layers,b,saved);
    actions.append(layout,layers);
    const area=make('div',undefined,'step-links'),copper=make('a','3D copper','step-copper');
    layerLink(copper,b,saved,false,true);
    area.append(links,copper);
    step.append(board,actions,area);
    content.append(step);
   }
   steps.replaceChildren(content);
  }
  for(const item of steps.children){
   const active=s.board===item.dataset.step;
   item.classList.toggle('chosen',active);
   item.querySelector('.step-board').setAttribute('aria-pressed',String(active&&s.face!=='pcb'));
   item.querySelector('.step-layout').setAttribute('aria-pressed',String(active&&s.face==='pcb'));
  }
 }
 // The underlying native page checks the source hash and loads KiCanvas before
 // sending its ready message. Never send a user-supplied string to the renderer.
 function applyNet(frame){
  const s=getState(),step=at(s);
  if(!frame||!step||s.face!=='pcb'||frame.src!==addr(part.get(s.board).layout))return;
  const api=frame.contentWindow?.nativePcbViewer;
  if(!api?.getState().ready)return;
  if(api.focusNet)api.focusNet(step[3]);
  else {api.choosePreset('all');api.selectNet(step[3])}
  const ok=api.getState().selectedNet===step[3];
  frame.dataset.activeNet=ok?step[3]:'';
  if(!ok)byId('trace-note').textContent='Automatic highlighting is unavailable. Find '+step[1]+' in Nets.';
 }
 window.addEventListener('message',e=>{
  const frame=byId('layout').firstChild;
  if(e.origin!==location.origin||!frame||frame.contentWindow!==e.source)return;
  if(e.data?.type==='native-pcb-ready')applyNet(frame);
 });
 byId('trace').hidden=false;
 byId('trace').onclick=()=>open();
 byId('end-trace').onclick=()=>close();
 byId('show-all').onclick=()=>close(true);
 byId('path-layout').onclick=()=>inspect(rows(getState())[0][0],'pcb');
 chip.onchange=line.onchange=change;
 return {read,rows,at,atPin,endpoint,title,render,close,applyNet,shortcut,pins,origin:()=>before,restore:value=>{before=value||null}};
}
