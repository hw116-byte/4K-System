'use strict';
(()=>{
 // WebKit can cancel the document before inserting a body on legacy deep links.
 if(!document.body)return;
 const one=s=>document.querySelector(s),list=s=>[...document.querySelectorAll(s)];
 const base=new URL(one('#finder')?.dataset.base||document.body.dataset.base||'./',location.href);
 const route=dest=>new URL(dest,base);
 const finder=one('#finder'),box=one('#quickquery'),results=one('#quicklinks'),hint=one('#findhint');
 if(finder){
  const entries=JSON.parse(results.dataset.index);
  const norm=s=>s.normalize('NFKD').toLowerCase().replace(/[\W_]+/g,' ').trim();
  // Keep design-relative line names separate from printed board labels.
  // Load only when the search dialog opens, never during a normal page visit.
  let index,loading;
  const special=[
   ['Compare 4K A and B','systems/?left=a&right=b','Signals and hardware','differences DATA1 compare 4k designs A B'],
   ['Signal map','reference/pins/#signal-map','FPGA balls and connectors','signals matrix ASIC lookup READ contact pins'],
   ['Trace a signal','systems/4k-a/3d/?chip=8&line=D1','4K A · ASIC 8 D1','pin net ASIC path data1 connections'],
   ['Under the FPGA','?pad=V16&split=50#under','324 pads · Frontend V29','BGA microvias FPGA balls package U1.V16'],
   ['Inside the board','#inside','ASIC Top · 10 layers','stackup cutaway dielectric copper foils stack-up inside the PCB'],
   ['Layer viewer','reference/layers/?board=frontend&reveal=48','Compare the model with copper','slide reveal layers overlay PCB pads artwork'],
   ['Cross-section','reference/layers/?board=frontend&measure=p835~p836&cut=1&at=0.8&depth=7&drills=1','Under U1 · Frontend V29','PCB section through balls drill depth vias measure spacing'],
   ['3D copper','reference/traces/?board=frontend&net=%2FASIC6_DATA1&at=p836','Frontend V29 · U1.V16','follow nets trace routes vias planes'],
   ['Match connector pins','systems/4k-a/connections/?interface=4&contact=J4.1&reveal=38#contact-map','4K A · Outer and inner boards','paired contacts J3 J4 stack connectors mating zoom'],
   ['Compare board sizes','reference/boards/#dimensions','Drawings at the same scale','physical dimensions PCB width length footprints'],
   ['Compare V19 enclosures','reference/case-v19/#orientations','Flat and stepped floors','housings case bench backend box clearance'],
   ['XEM8305 carrier pins','reference/xem8305/?mc=MC1.85#interfaces','260 contacts · Four carriers','MC1 MC2 MC3 FPGA map Direct 512 4K'],
   ['SC512 probe drawing','reference/probe/layout/?zone=tip','18 layers · Tip','probe shank electrode geometry layout OASIS'],
   ['G-chip readout','reference/gchip/#readout','96 frames · 512 channels','ADC readout recording samples frames'],
   ['NR22 event bytes','reference/nr22/#packet','Channel and depth','packet decoder binary hex hexadecimal'],
   ['NR22 event example','systems/nr22/#event','Simulated event','digital walkthrough SPU4K example'],
   ['CAD tables','reference/downloads/#layout-data','27 boards · CSV','download PCB pads BOM vias components layers drill'],
   ...[['4K Headstage A','4k-a'],['4K Headstage B','4k-b'],['Three-site','three-site'],['Direct 4K','direct-4k'],['Direct 512','direct-512'],['Wireless 2K','wireless-2k']].map(([title,id])=>[title+' in 3D','systems/'+id+'/3d/','Assembly','rotate separate explode layout model interactive'])
  ];
  const queryKind=raw=>/^(?:\/?asic[\s_-]*[1-8]|(?:u1[. ]?)?[a-z]{1,2}\d{1,2}$|(?:j|mc)\d+[. ]\d+|brain |spinal |card [ab] |pcb ?512 (?:d|read)|[td]_?d?<)/i.test(raw);
  function loadIndex(){
   if(index||loading)return loading;
   loading=fetch(route('reference/connected/signal-index-v4.json')).then(r=>{
    if(!r.ok)throw Error('index');
    return r.json();
   }).then(data=>{
    index=data;
    if(finder.open&&document.activeElement===box&&queryKind(box.value.trim()))filter();
   }).catch(()=>{loading=null});
   return loading;
  }
  function signalHits(raw){
   if(!index||!queryKind(raw))return [];
   const clean=norm(raw).replace(/\s+/g,''),q=raw.toUpperCase().replace(/^\//,'').trim();
   const logical=clean.match(/^(asic[1-8]|brain|spinal(?:cord)?[12]|pcb512|card[ab](?:chip)?[12])(d(?:ata)?[1-8]|read)$/);
   const terms=logical?[logical[1].replace('cord','').replace('chip',''),logical[2].replace('data','d').toUpperCase()]:[];
   const exactNet=q.includes('_')||q.includes('<');
   const locations=[],paths=[],nets=[];
   for(const [design,prefix,boards,rows] of index){
    for(const [i,[name,lines]] of rows.entries()){
     let same=norm(name).replace(/\s+/g,'').replace('cord','').replace('chip','')===terms[0];
     for(const [key,steps] of Object.entries(lines)){
      const title=design+' · '+name+' '+key,path=prefix+'?chip='+(i+1)+'&line='+key;
      if(same&&key===terms[1]){
       const first=steps[0].slice(2).reverse().join(' · ');
       paths.push({name:title,url:path,rev:first});
      }
      for(const [board,label,...pins]of steps){
       const pin=pins.find(p=>p===q||p==='U1.'+q||p===q.replace(' ','.'));
       const url=path+'&board='+board+'&face=pcb';
       if(pin)locations.push({name:title,url,rev:boards[board]+' · '+pin,rank:board==='frontend'||board==='direct-4k'?0:1});
       else if(exactNet&&label.toUpperCase()===q)nets.push({name:title,url,rev:boards[board]+' · '+label,rank:board==='frontend'?0:1});
      }
     }
    }
   }
   if(paths.length===3){
    paths.unshift({name:'Compare '+paths[0].name.split(' · ')[1],url:'systems/?left=a&right=b&chip='+terms[0].slice(-1)+'&line='+terms[1]+'#signal-comparison',rev:'4K A and B'});
   }
   locations.sort((a,b)=>a.rank-b.rank);nets.sort((a,b)=>a.rank-b.rank);
   // Exact net searches show the native PCB before related logical assignments.
   return [...locations,...nets,...paths].slice(0,9);
  }
  box.placeholder='Search hardware, ASIC 8 D1 or J1.1';
  entries.push(...special);
  function filter(){
   const q=norm(box.value),terms=q.split(' '),hits=entries.map(([name,url,rev,info],i)=>{
    let title=norm(name),label=norm(name+' '+rev),desc=norm(label+' '+info);
    const found=terms.every(v=>desc.includes(v))||desc.replaceAll(' ','').includes(q.replaceAll(' ',''));
    return {name,url,rev,i,score:!found?-1:!q?0:title===q?6:title.startsWith(q)?5:title.includes(q)?4:label.includes(q)?3:1}
   }).filter(k=>k.score>=0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,q?9:6);
   const raw=box.value.trim().replace(/\s*\.\s*/g,'.');
   const component=/^(?:c|r|tp|u|j|d|l|h|fb|fid|mc|y|jp|q|nt|mb|th|sw|rn|mh|ae)\d+$/i.test(raw);
   const signals=component?[]:signalHits(raw);
   const carrier=raw.match(/^MC([123])[. ]([1-9]\d{0,2})$/i);
   const ball=!component&&raw.match(/^(?:U1[. ])?([A-HJ-NPRTUV](?:1[0-8]|[1-9]))$/i);
   const targets=[];
   if(ball){
    const pad=ball[1].toUpperCase();
    targets.push({name:'See U1.'+pad+' under the FPGA',url:'?pad='+pad+'&split=50#under',rev:'Frontend V29 · Ball grid'});
   }
   if(carrier&&Number(carrier[2])<=(carrier[1]==='1'?100:80)){
    const id='MC'+carrier[1]+'.'+carrier[2];
    targets.push({name:id+' on XEM8305 carriers',url:'reference/xem8305/?mc='+id+'#interfaces',rev:'Four layouts'});
   }
   if(signals.length)hits.splice(0,hits.length,...signals);
   if(targets.length)hits.splice(signals.length?1:0,0,...targets);
   const frag=document.createDocumentFragment();
   if(!q)hint.textContent='Quick links';
   else if(signals.length)hint.textContent='Signal paths';
   else if(hits.length)hint.textContent='Results';
   else hint.textContent='Search the board files for a part number, pin or net';
   if(q){
    const term=ball?'U1.'+ball[1].toUpperCase():raw;
    const library={name:'Search all hardware',url:'reference/?q='+encodeURIComponent(term),rev:'Parts, pins and nets'};
    if(component)hits.unshift(library);
    else if(signals.length||targets.length)hits.splice(2,0,library);
    else hits.push(library);
   }
   for(const {name,url,rev}of hits){
    const a=document.createElement('a'),t=document.createElement('span'),who=document.createElement('small');
    a.href=route(url).href;t.textContent=name;who.textContent=rev;a.append(t,who);frag.append(a)
   }
   results.replaceChildren(frag);results.parentElement.scrollTop=0
  }
  const open=()=>{
   if(document.querySelector('dialog[open],.viewer.big'))return;
   one('.more').open=false;box.value='';filter();finder.showModal();box.focus({preventScroll:true});loadIndex()
  };
  one('#quickopen').onclick=open;
  one('#quickclose').onclick=()=>finder.close();
  finder.addEventListener('click',e=>{
   const r=finder.getBoundingClientRect();
   if(e.target.closest('a')||e.target===finder&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))finder.close()
  });
  document.addEventListener('keydown',e=>{
   if((e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'))&&!e.target.matches('input,select,textarea,[contenteditable]')&&!finder.open&&!document.querySelector('#zoom[open],.viewer.big')){e.preventDefault();open()}
  });
  finder.addEventListener('keydown',e=>{
   const links=list('#quicklinks a');
   if(e.key==='Enter'&&e.target===box&&links.length){
    e.preventDefault();const previous=box.value;
    if(!index&&loading&&queryKind(previous.trim())){
     loading.then(()=>{if(finder.open&&previous===box.value&&document.activeElement===box)one('#quicklinks a')?.click()});
    }else links[0].click();
    return;
   }
   if(!['ArrowDown','ArrowUp'].includes(e.key))return;
   e.preventDefault();const n=links.indexOf(document.activeElement);
   if(e.key==='ArrowDown')links[(n+1)%links.length]?.focus();
   else if(n<0)links.at(-1)?.focus();else if(!n)box.focus();else links[n-1].focus()
  });
  box.oninput=filter
 }
 const oldMenu=one('#site-nav details.more');
 if(oldMenu){
  document.addEventListener('click',e=>{if(oldMenu.open&&(!oldMenu.contains(e.target)||e.target.closest('a')))oldMenu.open=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&oldMenu.open){oldMenu.open=false;oldMenu.querySelector('summary').focus()}})
 }
 const hero=one('#hero-figure');
 if(hero){
  const buttons=list('[data-hero]');
  function choose(b){
   let curr=b.dataset.hero;const head=curr==='head';
   for(const el of list('[data-shot]'))el.hidden=el.dataset.shot!==curr;
   for(const x of buttons)x.setAttribute('aria-pressed',x===b);
   const url=route('three-site/assembly.html'+(head?'?view=sites':'')).href;
   hero.href=url;one('#hero-3d').href=url;
   hero.setAttribute('aria-label',head?'Inspect the three-site assembly in 3D':'Inspect the full cable connection in 3D')
  }
  for(const b of buttons){
   b.onclick=()=>choose(b);
   b.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const a=buttons[Number(b===buttons[0])];a.focus();choose(a)}}
  }
 }
})();
