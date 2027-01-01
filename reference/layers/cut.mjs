// Only the geometry and chart modules are loaded on demand.
const $=q=>document.querySelector(q);
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const share=icon('M7 9H4v12h16V9h-3M12 15V3M8 7l4-4 4 4');
const down=icon('M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5');
const cross=icon('M6 6l12 12M18 6 6 18');
const retry=icon('M20 12a8 8 0 1 1-2.3-5.7M18 2v5h-5');
const marker=icon('M9 3h6M12 3v4M8 7h8v4l3 4H5l3-4zM12 15v6');
const script=new URL('profile-worker.mjs?v=5',import.meta.url);
const endpoint=i=>'<button type="button" data-limit="'+i+'"><i>'+(i?'B':'A')+'</i><span></span></button>';
const legendItem=(title,style)=>'<span><i style="--chip:'+style+'"></i>'+title+'</span>';
function mount(){
 document.body.insertAdjacentHTML('beforeend','<dialog id="line-section" aria-labelledby="cut-title">'+
 '<div class="cut-header"><div><h2 id="cut-title" tabindex="-1">Cross section</h2><p id="cut-source"></p></div>'+
 '<div class="cut-share"><button id="cut-copy" type="button" title="Copy link" aria-label="Copy link to this cross section">'+share+'<span>Copy link</span></button>'+
 '<button type="button" class="close icon" aria-label="Close cross section">'+cross+'</button></div></div>'+
 '<input readonly id="cut-url" aria-label="Cross section link" hidden>'+
 '<div id="cut-pending" role="status"><progress id="cut-progress"></progress><span></span><button id="cut-retry" hidden type="button">'+retry+'Try again</button></div>'+
 '<div id="cut-frame" hidden><div class="cut-controls"><div class="cut-path">'+endpoint(0)+icon('M4 12h16m-5-5 5 5-5 5')+endpoint(1)+'<b id="cut-length"></b></div>'+
 '<div class="cut-tools"><div class="cut-presets" role="group" aria-label="Section proportions"><button id="cut-fit" type="button">Fit</button><button id="cut-true" type="button" title="Use the same scale horizontally and vertically">Equal scales</button></div>'+
 '<div class="cut-zoom"><button type="button" id="cut-less" title="Zoom out" aria-label="Zoom out horizontally">'+icon('M5 12h14')+'</button>'+
 '<button type="button" id="cut-more" title="Zoom in" aria-label="Zoom in horizontally">'+icon('M5 12h14M12 5v14')+'</button></div></div></div>'+
 '<div class="cut-grid"><div class="cut-field">'+
 '<canvas id="cut-plot" role="slider" tabindex="0" aria-label="Position on cross section" aria-describedby="cut-help" aria-orientation="horizontal"></canvas>'+
 '<div id="cut-pan" hidden><span></span><input type="range" min="0" max="1000000" step="100" aria-label="Pan along cross section"><span></span></div>'+
 '<div class="cut-under"><div id="cut-legend">'+legendItem('Copper','#c47b49')+legendItem('Mask','#277567')+legendItem('Core','#98b9c6')+
 legendItem('Prepreg','#cee3e9')+legendItem('Drill','#fff')+'</div><p id="cut-scale"></p></div></div>'+
 '<div class="cut-probe"><div class="cut-browse"><select id="cut-layer" aria-label="Inspect a layer"></select>'+
 '<button type="button" id="cut-lock" class="icon" aria-pressed="false" title="Pin reading" aria-label="Pin reading">'+marker+'</button></div>'+
 '<div class="cut-finding"><h3 id="cut-feature"></h3><p id="cut-feature-note"></p></div>'+
 '<dl id="cut-readout">'+['From A','Front XY','Layer depth','Layer thickness','Along cut'].map((l,i)=>'<div><dt>'+l+'</dt><dd id="cut-stat-'+i+'"></dd></div>').join('')+'</dl>'+
 '<div class="cut-exit"><a id="cut-open-layer" href="#"></a><a id="cut-hole" href="#" hidden></a><button type="button" aria-controls="cut-drills" id="cut-list" aria-expanded="false" hidden></button></div>'+
 '<span class="visually-clipped" id="cut-help">Use left and right to move. Up and down change layers. Press Enter to pin the reading.</span></div></div>'+
 '<section id="cut-drills" aria-labelledby="cut-drill-heading" hidden><div><h3 id="cut-drill-heading"></h3><p></p></div><div id="cut-spans"></div></section>'+
 '<div class="cut-bottom"><div><p id="cut-guidance"></p><p id="cut-foot"></p></div><button id="cut-table" type="button">'+down+'Section CSV</button></div></div></dialog>');
}
export function crossSection(changed){
 mount();
 const dialog=$('#line-section'),wait=$('#cut-pending'),frame=$('#cut-frame'),progress=$('#cut-progress');
 const button=$('#cut-retry'),copy=$('#cut-copy'),field=$('#cut-url');
 let state=null,work=null,controller=null,viewer=null,epoch=0,timer,copyJob=0;
 function clearShare(){
  copyJob++;clearTimeout(timer);
  field.hidden=true;copy.classList.remove('copied');
  copy.querySelector('span').textContent='Copy link';
 }
 const cancel=()=>{
  epoch++;work?.terminate();work=null;controller?.abort();controller=null;
  viewer?.destroy();viewer=null;clearShare();
 };
 function close(){
  cancel();state=null;
  if(dialog.open)dialog.close();
 }
 function refresh(){
  if(!state||!dialog.open)return;
  cancel();
  const id=epoch;
  controller=new AbortController();
  const signal=controller.signal;
  const {board,a,b,raw}=state;
  const payload={board,a,b,raw:{sha256:raw.sha256,vias:raw.vias,pads:raw.pads}};
  wait.hidden=false;button.hidden=true;frame.hidden=true;
  dialog.dataset.status='busy';
  progress.removeAttribute('value');progress.hidden=false;
  wait.querySelector('span').textContent='Reading the drawings…';
  const current=()=>epoch===id&&dialog.open;
  function fail(e){
   if(!current())return;
   work?.terminate();work=null;
   frame.hidden=true;wait.hidden=false;
   wait.querySelector('span').textContent=e.message||'This cross section could not be opened.';
   progress.hidden=true;button.hidden=false;dialog.dataset.status='failed';
  }
  function step(n,total){
   if(!current())return;
   progress.max=total;progress.value=n;
   wait.querySelector('span').textContent='Intersecting layer '+n+' of '+total+'…';
  }
  async function render(model){
   if(!current())return;
   work?.terminate();work=null;
   try{
    const {inspect}=await import('./cut-view.mjs?v=5');
    if(!current())return;
    wait.hidden=true;frame.hidden=false;
    viewer=inspect(model,state,()=>{
     const old=location.href;
     changed();
     if(location.href!==old&&(copy.classList.contains('copied')||!field.hidden))clearShare();
    });
    dialog.dataset.status='ready';
    changed();
   }catch(e){fail(e)}
  }
  async function fallback(){
   if(!current())return;
   work?.terminate();work=null;
   try{
    const {calculate}=await import('./profile-worker.mjs?v=5');
    if(current())render(await calculate(payload,step,signal));
   }catch(e){fail(e)}
  }
  try{
   work=new Worker(script,{type:'module'});
   work.onmessage=e=>{
    if(!current())return;
    const {n,total,model,error}=e.data;
    if(error)fail(Error(error));
    else if(model)render(model);
    else step(n,total);
   };
   work.onerror=e=>{e.preventDefault();fallback()};
   work.postMessage(payload);
  }catch{fallback()}
 }
 function open(args){
  const {a,b,board}=args;
  if(!a||!b||a.x===b.x&&a.y===b.y)return;
  state=args;
  $('#cut-source').textContent=board.name+' · '+board.revision;
  dialog.showModal();dialog.scrollTop=0;$('#cut-title').focus({preventScroll:true});
  refresh();changed();
 }
 button.onclick=refresh;
 copy.onclick=async()=>{
  clearShare();
  const url=location.href,id=copyJob;
  const current=()=>id===copyJob&&dialog.open&&url===location.href;
  try{
   await navigator.clipboard.writeText(url);
   if(!current())return;
   copy.querySelector('span').textContent='Copied';
   copy.classList.add('copied');
   timer=setTimeout(clearShare,1800);
  }catch{if(current()){field.value=url;field.hidden=false;field.select()}}
 };
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  copy.classList.remove('copied');
  close();changed();
 });
 addEventListener('pagehide',e=>{if(!e.persisted)close()});
 function write(q){
  if(!dialog.open||!state)return;
  q.set('cut','1');
  if(viewer)viewer.write(q);
  else for(const key of ['at','depth','scale','center','drills'])if(state.query.has(key))q.set(key,state.query.get(key));
 }
 return {open,close,write};
}
