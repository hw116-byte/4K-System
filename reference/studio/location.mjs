// A held arrow key or pointer drag can generate hundreds of events. Apply
// changes to the model immediately and coalesce address changes in a burst.
// Keep headroom for native back/forward and separate history entries.
let pending=0,last=0,available=35;
function cancel(){
 clearTimeout(pending);pending=0;
}
export function updateAddress(value,{commit=false}={}){
 cancel();
 const url=new URL(value,location.href);
 if(url.href===location.href)return;
 const started=location.href;
 // Reserve a write for a deliberate menu selection immediately following
 // a long key repeat. It stays available even during a pending update.
 const need=commit?0:1;
 const write=()=>{
  pending=0;
  if(location.href!==started)return;
  const time=performance.now();
  available=Math.min(35,available+(time-last)/200);
  last=time;
  if(available<need){pending=setTimeout(write,Math.ceil(1+(need-available)*200));return}
  try{
   history.replaceState(history.state,'',url);
   available--;
  }catch(error){
   if(error.name!=='SecurityError'||url.origin!==location.origin)throw error;
   // Some embedded WebKit contexts share their limit with the parent.
   available=0;
  }
 };
 write();
}
window.addEventListener('popstate',cancel);
window.addEventListener('pagehide',cancel);
