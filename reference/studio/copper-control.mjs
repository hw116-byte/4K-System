// Both physical viewers keep the image available behind the plot. Load
// drawing code and geometry only when someone asks to inspect the copper.
export function copperControl({button,db,image,host,changed,fail}){
 let layer=null,ticket=0,pending=false;
 const controller=new AbortController();
 const sync=()=>{
  const on=!!host.dataset.copper;
  button.setAttribute('aria-pressed',String(on));
  button.title=on?'Show parts (C)':'Show copper (C)';
  button.removeAttribute('aria-busy');
 };
 const cancel=()=>{pending=false;++ticket;layer?.hide();sync()};
 async function show(side){
  const token=++ticket;
  pending=true;button.setAttribute('aria-busy','true');
  try{
   if(!layer){
    const {loadPlate}=await import('./plate-copper.mjs?v=5.6');
    if(token!==ticket)return;
    const next=await loadPlate({db,image,host,signal:controller.signal,valid:()=>ticket===token});
    if(!next||token!==ticket)return;
    layer=next;
   }
   await layer.show(side);
  }catch{
   if(ticket!==token)return;
   layer?.hide();fail('Copper unavailable. Select Copper to retry.');
  }
  if(ticket!==token)return;
  pending=false;sync();changed(!!host.dataset.copper);
 }
 function toggle(side){
  if(!pending&&!host.dataset.copper){show(side);return}
  cancel();changed(false);
 }
 return {show,toggle,cancel,draw:()=>layer?.draw(),close(){
  cancel();controller.abort();layer?.close();layer=null;
 }};
}
