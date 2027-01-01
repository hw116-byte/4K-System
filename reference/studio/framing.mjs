// Short links carry millimetres, never CSS pixel offsets or matrices from a
// particular device. An orthographic crop names the centre on the PCB and
// the field of view on the shorter screen axis. Stack views carry orbit
// angles and offsets relative to the rendered board size.
const fixed=n=>String(Number(n.toFixed(6)));
const token=(kind,values)=>kind+'_'+values.map(fixed).join('_');
function read(code,kind,length){
 if(typeof code!=='string'||code.length>96||!code.startsWith(kind+'_'))return null;
 const parts=code.slice(2).split('_');
 if(parts.length!==length||!parts.every(s=>/^-?\d{1,5}(?:\.\d{1,6})?$/.test(s)))return null;
 return parts.map(Number);
}
function near(x,y,span,width,height){
 return span>=.001&&span<=5000&&x>=-.48*span&&x<=width+.48*span&&y>=-.48*span&&y<=height+.48*span;
}
export function framePlane(xy,span,width,height){
 return xy?.length===2&&near(xy[0],xy[1],span,width,height)?token('p',[...xy,span]):'';
}
export function readPlane(code,width,height){
 const p=read(code,'p',3);
 return p&&near(...p,width,height)?{xy:p.slice(0,2),span:p[2]}:null;
}
export function frameStack(angle,pitch,zoom,pan,scale){
 if(!(scale>0))return '';
 const azimuth=((angle%360+540)%360)-180;
 const m=[azimuth,pitch,zoom,pan[0]/scale,pan[1]/scale];
 if(!m.every(Number.isFinite)||Math.abs(m[3])>3||Math.abs(m[4])>3)return '';
 return token('s',m);
}
export function readStack(code){
 const m=read(code,'s',5);
 if(!m)return null;
 const [angle,pitch,zoom,x,y]=m;
 if(Math.abs(angle)>180||pitch<4||pitch>79||zoom<.6||zoom>6||Math.abs(x)>3||Math.abs(y)>3)return null;
 return {angle,pitch,zoom,offset:[x,y]};
}
