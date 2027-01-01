// Calibrated visibility map shared by assembly and enclosure photographs.
export function release(map){
 map.canvas.hidden=true;
 map.canvas.width=map.canvas.height=0;
 delete map.shot.dataset.maskReady;
}
export function fade(map,key){
 if(map.key===key)return;
 map.key=key;
 const rank=map.rank.indexOf(key);
 if(rank<=0){map.canvas.hidden=true;return}
 const {canvas,ctx,rgba,ids,width,height}=map;
 // Draw a translucent veil over unselected objects, leaving the selected
 // surface untouched. A compressed byte per pixel is sufficient for identity.
 const pixels=rgba.data;
 const W=canvas.width,H=canvas.height;
 for(let y=0,p=3;y<H;y++){
  const row=Math.floor((y+.5)*height/H)*width;
  for(let x=0;x<W;x++,p+=4){
   const id=ids[row+Math.floor((x+.5)*width/W)];
   pixels[p]=id===rank?0:id===0?78:151;
  }
 }
 ctx.putImageData(rgba,0,0);
 canvas.hidden=false;
}
export async function readMask(shot,signal){
 const plane=shot.querySelector('.instance-plane'),canvas=plane.querySelector('canvas');
 const [width,height]=plane.dataset.size.split(' ').map(Number);
 const rank=[''];
 for(const b of shot.querySelectorAll("[data-instance]"))rank[Number(b.dataset.number)]=b.dataset.instance;
 const res=await fetch(shot.dataset.mask,{signal});
 if(!res.ok)throw Error('Map unavailable');
 let bytes=await res.arrayBuffer();
 const header=new Uint8Array(bytes,0,2);
 if(header[0]===31&&header[1]===139){
  const expanded=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'));
  bytes=await new Response(expanded).arrayBuffer();
 }
 if(signal.aborted||bytes.byteLength!==width*height)throw Error('Map size changed');
 const ids=new Uint8Array(bytes);
 let seen=0;
 for(let i=0;i<ids.length;i++){
  if(ids[i]>=rank.length)throw Error('Unknown part');
  seen|=1<<ids[i];
 }
 if(rank.includes(undefined)||seen!==(1<<rank.length)-1)throw Error('Wrong part set');
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('2D canvas unavailable');
 const factor=Math.min(1,1560/Math.max(width,height),Math.sqrt(1550000/(width*height)));
 const w=canvas.width=Math.round(width*factor),h=canvas.height=Math.round(height*factor);
 const rgba=ctx.createImageData(w,h);
 for(let i=0;i<rgba.data.length;i+=4){
  rgba.data[i]=245;rgba.data[i+1]=245;rgba.data[i+2]=247;
 }
 return {shot,canvas,ctx,ids,rank,width,height,rgba,key:null};
}
export function pixelAt(cached,e,plane){
 const box=plane.getBoundingClientRect(),x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
 if(x<0||x>=1||y<0||y>=1)return '';
 const i=Math.floor(y*cached.height)*cached.width+Math.floor(x*cached.width);
 return cached.rank[cached.ids[i]]||'';
}
