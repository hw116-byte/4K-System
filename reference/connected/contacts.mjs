// The two ends of a connector can number the same contact differently.
// Always address the contact table by its left pin, even from the right.
export function contactBook(ctx,base){
 const instances=new Map(ctx.boards.map(b=>[b.key,b]));
 const connectors=new Map();
 for(const [number,{count,ends,kind}]of (ctx.interfaces||[]).entries()){
  for(const [side,end]of ends.entries()){
   const other=ends[1-side],peer=instances.get(other.instance);
   const pins=index=>ends.map(v=>v.ref+'.'+(v.order?.[index]??index+1));
   function match(pin){
    const all=pin==null;
    const i=all?0:end.order?end.order.indexOf(Number(pin)):Number(pin)-1;
    if(!Number.isInteger(i)||i<0||i>=count)return;
    const ids=pins(i);
    if(!all&&ids[side]!==end.ref+'.'+pin)return;
    const url=new URL(ctx.path+'connections/',base);
    url.searchParams.set('interface',number);
    url.searchParams.set('contact',ids[0]);
    url.searchParams.set('reveal','38');
    url.hash='contact-map';
    const query=new URLSearchParams({part:other.ref});
    if(!all)query.set('pin',String(other.order?.[i]??i+1));
    return {url:url.href,query,local:all?end.ref:ids[side],target:all?other.ref:ids[1-side],
     count,kind,peer,side:other.side?'Back':'Front'};
   }
   if(!connectors.has(end.instance))connectors.set(end.instance,new Map());
   connectors.get(end.instance).set(end.ref,{number,count,kind,peer,side:end.side?'Back':'Front',ref:end.ref,match});
  }
 }
 return {
  between:(key,peer)=>Array.from(connectors.get(key)?.values()||[]).filter(c=>c.peer.key===peer),
  at:(key,ref,pin)=>connectors.get(key)?.get(ref)?.match(pin)
 };
}
