// Read the archived public CSV in its original decoder order. No live inputs.
const origin=new URL('../../../direct-ldo/bench-report/files/',import.meta.url);
const cache=new Map();
export const file=rec=>new URL('fpga_snapshot_20261130_'+rec.stamp+'.csv',origin);
function valid(v){if(!v)throw Error('The archived data did not match the capture record.')}
async function read(src){
 const r=await fetch(src);if(!r.ok)throw Error('Could not open this capture.');return r;
}
export async function inventory(){
 const data=await (await read(new URL('./captures.json',import.meta.url))).json();
 valid(data.snapshots.length===12&&new Set(data.snapshots.map(r=>r.stamp)).size===12);
 valid(data.lines.length===8&&data.lines.every((r,i)=>r.line==='D'+(i+1)&&/^J1\.\d+$/.test(r.j)&&/^MC1\.\d+$/.test(r.mc)&&/^[A-Z]{1,2}\d+$/.test(r.ball)));
 valid(data.snapshots.every(r=>/^\d{6}$/.test(r.stamp)&&[13,15].includes(r.start)&&[0,1].includes(r.skip)));
 return data;
}
export async function load(rec){
 if(cache.has(rec.stamp))return cache.get(rec.stamp);
 const bytes=await (await read(file(rec))).arrayBuffer();
 if(globalThis.crypto?.subtle){
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  valid(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')===rec.sha256);
 }
 const [header,...data]=new TextDecoder().decode(bytes).trim().split(/\r?\n/);
 valid(data.length===8&&header===Array.from({length:512},(_,i)=>'ch'+i).join(','));
 const rows=data.map(line=>{
  const fields=line.split(',');
  valid(fields.length===512&&fields.every(v=>/^\d+$/.test(v)&&+v<4096));
  return fields.map(Number);
 });
 valid(Math.min(...rows.flat())===rec.min&&Math.max(...rows.flat())===rec.max);
 cache.set(rec.stamp,rows);return rows;
}
export const position=ch=>({line:ch>>6,group:ch>>2&15,word:ch&3});
export const channel=(line,group,word)=>line*64+group*4+word;
export function clocks(rec,row,ch,frame){
 const {line,group}=position(ch);
 const base=channel(line,group,0);
 return Array.from({length:64},(_,i)=>{
  if(!frame&&!group&&i<rec.skip)return null;
  const k=i-rec.start,active=k>=0&&k<48;
  const word=active?k%4:null,bit=active?k>>2:null;
  const value=active?(row[base+word]>>bit)&1:0;
  return {i,bit,word,ch:active?base+word:null,value,sync:+(!group&&i<30),read:+(i<2)};
 });
}
export const time=stamp=>stamp.slice(0,2)+':'+stamp.slice(2,4)+':'+stamp.slice(4,6);
