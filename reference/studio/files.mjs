import {showPhotos} from './gallery.mjs?v=5';
const photos=Array.from(document.querySelectorAll('.file-preview'));
if(window.HTMLDialogElement?.prototype.showModal){
 for(const [index,a]of photos.entries()){
  a.setAttribute('aria-haspopup','dialog');
  a.onclick=e=>{
   if(e.button!==0||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
   e.preventDefault();
   const slides=photos.map(link=>{
    const img=link.querySelector('img');
    return {
     preview:img.currentSrc||img.src,full:link.href,alt:img.alt,
     title:img.dataset.caption,note:img.alt,href:link.dataset.view||null,
     w:Number(img.getAttribute('width')),h:Number(img.getAttribute('height'))
    };
   });
   showPhotos(a,document.querySelector('.kit-gallery h2').textContent,slides,index);
  };
 }
}
for(const button of document.querySelectorAll('button[data-hash]')){
 const label=button.querySelector('span'),code=button.parentElement.querySelector('code');
 let timer;
 button.hidden=false;
 button.onclick=async()=>{
  try{
   await navigator.clipboard.writeText(code.textContent);
   label.textContent='Copied';
  }catch{
   const range=document.createRange();range.selectNodeContents(code);
   const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
   label.textContent='Selected';
  }
  clearTimeout(timer);
  timer=setTimeout(()=>{label.textContent='Copy'},1700);
 };
}
