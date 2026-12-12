for (const group of document.querySelectorAll('.fold')) group.addEventListener('toggle',()=>{
 if(group.open)group.scrollIntoView({block:'nearest'})
})
const printer=document.querySelector('#print-frame')
if(printer&&new URLSearchParams(location.search).get('approach')==='print'&&!printer.src)printer.src=printer.dataset.src
