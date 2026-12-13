(()=>{
 const $=s=>document.querySelector(s), search=$('#search'),items=[...document.querySelectorAll('.card')],btns=[...document.querySelectorAll('[data-filter]')]
 const index=items.map(c=>(c.innerText+' '+c.id+' '+c.dataset.parts).toLowerCase())
 let current
 function update(save=true) {
  const words=search.value.trim().toLowerCase().split(/\s+/)
  const count=items.filter((c,i)=>{
   c.hidden=!(c.dataset.tags.split(' ').includes(current)&&words.every(w=>index[i].includes(w)))
   return !c.hidden
  }).length
  $('.count').textContent=count+(count===1?' board':' boards')
  $('#empty').hidden=count!==0
  btns.forEach(b=>b.setAttribute('aria-pressed',String(current===b.dataset.filter)))
  if(save){
   const u=new URL(location.href);u.hash=''
   if(current==='all')u.searchParams.delete('group');else u.searchParams.set('group',current)
   if(search.value.trim())u.searchParams.set('q',search.value.trim());else u.searchParams.delete('q')
   history.replaceState(null,'',u)
  }
 }
 function initial(){
  const params=new URLSearchParams(location.search)
  const legacy={"frontend-v26": "frontend-v27", "option-b-router-v3-l4": "option-b-router-v6", "option-b-ldo-v20": "option-b-ldo-v22", "4k-direct-ldo-v7-l15": "4k-direct-ldo-v17"}
  const card=legacy[location.hash.slice(1)]
  if(card){history.replaceState(null,'',location.pathname+location.search+'#'+card);requestAnimationFrame(()=>document.getElementById(card)?.scrollIntoView())}
  search.value=params.get('q')||''
  current=location.hash==='#option-b'?'option-b':params.get('group')||'all'
  if(!btns.some(b=>b.dataset.filter===current))current='all'
  update(false)
  const match=items.find(c=>location.hash==='#'+c.id)
  if(match?.hidden){current='all';search.value='';update(false)}
 }
 btns.forEach(b=>b.addEventListener('click',()=>{current=b.dataset.filter;update()}))
 search.addEventListener('input',()=>update())
 $('#empty button').onclick=()=>{search.value='';current='all';update();search.focus()}
 window.addEventListener('hashchange',initial);window.addEventListener('pageshow',initial);initial()
})()
