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
  function filter(){
   const q=norm(box.value),terms=q.split(' '),hits=entries.map(([name,url,rev,info],i)=>{
    let title=norm(name),label=norm(name+' '+rev),desc=norm(label+' '+info);
    const found=terms.every(v=>desc.includes(v))||desc.replaceAll(' ','').includes(q.replaceAll(' ',''));
    return {name,url,rev,i,score:!found?-1:!q?0:title===q?6:title.startsWith(q)?5:title.includes(q)?4:label.includes(q)?3:1}
   }).filter(k=>k.score>=0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,q?9:6);
   const frag=document.createDocumentFragment();
   if(!q)hint.textContent='Quick links';
   else if(hits.length)hint.textContent='Results';
   else hint.textContent='Search the board files for a part number, pin or net';
   if(q)hits.push({name:'Search all hardware',url:'reference/?q='+encodeURIComponent(box.value.trim()),rev:'Parts and signals'});
   for(const {name,url,rev}of hits){
    const a=document.createElement('a'),t=document.createElement('span'),who=document.createElement('small');
    a.href=route(url).href;t.textContent=name;who.textContent=rev;a.append(t,who);frag.append(a)
   }
   results.replaceChildren(frag);results.parentElement.scrollTop=0
  }
  const open=()=>{
   if(document.querySelector('dialog[open],.viewer.big'))return;
   one('.more').open=false;box.value='';filter();finder.showModal();box.focus({preventScroll:true})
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
   if(e.key==='Enter'&&e.target===box&&links.length){e.preventDefault();links[0].click();return}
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
