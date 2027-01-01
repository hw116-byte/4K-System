// The search document is a compact index of the same native layouts as
// the viewers. A component, pin and net must agree on the *same* row.
export const normalize=text=>String(text||'').normalize('NFKC').toLowerCase()
 .replace(/[µμ]/g,'u').replace(/ω/g,'ohm').replace(/[‐‑–]/g,'-').trim().replace(/\s+/g,' ');
const partID=/^(?:c|r|tp|u|j|d|l|h|fb|fid|mc|y|jp|q|nt|mb|th|sw|rn|mh|ae)\d+(?:_\w+)?$/;
const pinID=/^[a-z]+\d+(?:_\w+)?\.[\w-]+$/;
const revision=/^v\d+$/;
const boardTerm=/^(?:[24]k|asic|top|bottom|frontend|headstage|router|carrier|frame|board|fpga|earlier|wireless|direct|ldo|option [ab]|\d+ layers)$/;
export const tokenize=text=>normalize(text).replace(/\s*\.\s*/g,'.')
 .replace(/\b(\d+)[ -]?layers?\b/g,'$1~layers')
 .replace(/\boption[- ]([ab])\b/g,'option~$1')
 .split(' ').filter(Boolean).map(t=>t.replace('~',' '));
const word=text=>normalize(text).replaceAll('/',' ').replace(/[-_.:]/g,' ').replace(/\s+/g,' ').trim();
const sort=new Intl.Collator('en',{numeric:true,sensitivity:'base'}).compare;
const priority=['frontend','ldo-a','asic-top','asic-bottom','hdmi','router','ldo-b','direct-4k','site-flex','site-ldo','pcb512'];
export function cardFields(element,index){
 const {key,title,search,revision}=element.dataset;
 const simplified=word(search),raw=normalize(search);
 const group=element.closest('[data-family]').dataset.family;
 const order=priority.includes(key)?priority.indexOf(key):priority.length+index;
 const identity=word(element.dataset.identity);
 return {key,title,revision,group,order,element,raw,simplified,identity};
}
const phrase=(value,t)=>(' '+value+' ').includes(' '+t+' ');
const product=(card,t,strict)=>strict?phrase(card.identity,word(t)):card.raw.includes(t)||!!word(t)&&card.simplified.includes(word(t));
export function boardRows(board,card){
 if(card.element.dataset.source!==board.sha)throw Error('Board revision has changed');
 const rows=[],repeats=new Map();
 for(const p of board.pads){
  const key=p[0]+'.'+p[1];repeats.set(key,(repeats.get(key)||0)+1);
 }
 for(const [i,p]of board.parts.entries()){
  const [ref,name,side,flags,mpn,foot]=p;
  const label=mpn||name||foot;
  const keywords=normalize([name,mpn,foot,flags&1?'DNP do not populate':'',flags&2?'excluded from BOM':''].join(' '));
  rows.push({type:'part',i,ref,title:ref||foot||'Unmarked',label,flags,side,keywords,lower:normalize(ref),card});
 }
 for(const [i,[part,num,net,side,x,y,kind]]of board.pads.entries()){
  const p=rows[part],ref=p.ref,group=ref+(num?'.'+num:'');
  const actual=board.nets[net]||'';
  const empty=!actual||actual.startsWith('unconnected-');
  const label=kind===3?'Mounting hole':empty?'Unassigned':actual;
  const repeated=!num||repeats.get(part+'.'+num)>1;
  rows.push({type:'pad',i,ref,num,title:group||p.title,side,label,net:empty?'':actual,lower:normalize(group),part:p,
    keywords:normalize([label,empty?'NC':'',actual].join(' ')),x,y,repeated,card});
 }
 return rows;
}
function grade(row,t){
 if(pinID.test(t))return row.type==='pad'&&row.lower===t?12:0;
 if(partID.test(t))return row.type==='part'?(row.lower===t?12:0):(row.part.lower===t?3:0);
 if(t==='dnp')return row.flags&1?12:0;
 if(row.lower===t)return 12;
 if(row.type==='pad'){
  if(normalize(row.net).replace(/^\//,'')===t.replace(/^\//,''))return 11;
  if(row.num&&t===normalize(row.num)&&/[a-z]\d/.test(t))return 9;
  if(row.part.lower===t)return 3;
 }else if(t===normalize(row.label))return 10;
 if(t.startsWith('/')||t==='gnd'||revision.test(t))return 0;
 if(row.keywords.includes(t))return 6;
 if(row.lower.startsWith(t))return 4;
 return 0;
}
export function matches(card,terms,records){
 const none={found:false,rows:[]};
 const hasRef=terms.some(t=>partID.test(t)||pinID.test(t));
 const required=[];
 let side;
 for(const t of terms){
  if(t==='front'||t==='back'){
   if(side!=null&&side!==Number(t==='back'))return none;
   side=Number(t==='back');continue;
  }
  // V16 alone describes a revision. U1.V16 is a ball. A number followed
  // by "layers" refers to the copper count, never a part value.
  if(revision.test(t)){
   if(!phrase(word(card.revision),t))return none;
  }else if(boardTerm.test(t)){
   if(!product(card,t,true))return none;
  }else if(partID.test(t)||pinID.test(t)||t.startsWith('/')||t==='dnp'||t==='gnd'||!product(card,t,hasRef)){
   required.push(t);
  }
 }
 if(!required.length&&side!=null)return {found:!!card.element.dataset.source,rows:[]};
 if(!required.length)return {found:true,rows:[]};
 if(!records)return none;
 const hits=[];
 for(const row of records){
  if(side!=null&&row.side!==side)continue;
  let rank=0;
  for(const t of required){
   const n=grade(row,t);
   if(!n){rank=0;break}
   rank+=n;
  }
  // A footprint query such as U1 names one item. Include its pads only
  // when another term on the same row narrows the search.
  if(rank&&!(row.type==='pad'&&required.length===1&&row.part.lower===required[0]))
   hits.push({rank,row});
 }
 return {found:!!hits.length,rows:hits};
}
export function order(a,b){
 return b.rank-a.rank||a.row.card.order-b.row.card.order||sort(a.row.title,b.row.title)||a.row.i-b.row.i;
}
export function links(row,base,from){
 const {card,ref,type,num,i,repeated,side,net}=row;
 const q=new URLSearchParams({part:ref});
 if(type==='pad'){
  if(num)q.set('pin',num);
  if(repeated)q.set('pad',i);
 }
 const flat=new URL('reference/layers/',base),unit=new URL('reference/'+card.key+'/',base);
 unit.search=new URLSearchParams({face:'3d'});
 flat.search=new URLSearchParams({board:card.key,view:'flat',layer:side?'B.Cu':'F.Cu',reveal:38,from});
 if(side)flat.searchParams.set('flip','1');
 for(const [key,value]of q){
  unit.searchParams.set(key,value);flat.searchParams.set(key,value);
 }
 const solid=new URL('reference/traces/',base);
 if(net)solid.search=new URLSearchParams({board:card.key,net,at:'p'+i,from});
 return {flat:flat.href,unit:unit.href,solid:net?solid.href:null};
}
