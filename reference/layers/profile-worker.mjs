// Keep parsing, path projection and boolean operations off the drawing thread.
import {packet} from './vectors.mjs?v=5';
import {profile} from './profile.mjs?v=5';
export async function calculate({board,raw,a,b},progress,signal){
 if(!board.sha256||board.sha256!==raw.sha256)throw Error('These drawings belong to a different revision.');
 const inputs=new Map();
 const art=async key=>{
  const id=board.artwork[key];
  if(!inputs.has(id))inputs.set(id,packet(id,signal));
  const drawing=(await inputs.get(id))[key];
  if(!Array.isArray(drawing))throw Error('The plot for '+key+' is missing.');
  return drawing;
 };
 return profile(board,raw,a,b,art,progress);
}
if(typeof window==='undefined')self.onmessage=async e=>{
 try{
  const model=await calculate(e.data,(n,total)=>postMessage({n,total}));
  postMessage({model});
 }catch(e){postMessage({error:e.message||'The cross section is unavailable.'})}
};
