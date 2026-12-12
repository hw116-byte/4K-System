(()=>{
'use strict';
const root=document.querySelector('.boxpage'),by=id=>root.querySelector('#'+id),all=q=>[...root.querySelectorAll(q)];
const press=(e,value)=>e.setAttribute('aria-pressed',String(value));
const view=window.mountModel(by('cad'),({view,ppm})=>{
 all('[data-angle]').forEach(b=>press(b,b.dataset.angle===view));
 const n=[.05,.1,.2,.5,1,2,5,10,20,50,100].filter(n=>n*ppm<Math.min(by('cad').clientWidth*.25,112)).pop()||.05;
 by('scale').style.width=n*ppm+'px';by('scale').firstElementChild.textContent=n+' mm';
});
let stepped=false;
function travel(){
 const offset=Number(by('travel').value),gap=(stepped?35:196)-offset;
 const mm=v=>(v<0?'−':'')+(Math.abs(v)/1000).toFixed(3)+' mm';
 by('gap').textContent=mm(gap);by('motion').value=mm(offset);
 by('travel').setAttribute('aria-valuetext',mm(offset));
 by('gap').classList.toggle('collision',gap<=0);
 by('reason').textContent=gap<0?'The strip overlaps the dummy. Stop and check the fit.':gap===0?'The two surfaces touch at this displacement.':stepped?'Contact starts at 0.035 mm, within the 0.250 mm travel range.':'At full travel (0.150 mm) the dummy has 0.046 mm left.';
}
function mode(v){
 stepped=v==='step';view.setVariant(v);all('[data-mode]').forEach(b=>press(b,b.dataset.mode===v));
 const page=stepped?14:12;
 by('drawing').href='https://hw116-byte.github.io/backend-box/?view=drawings&sheet='+page;
 by('drawing').textContent='Drawing '+page+' ↗';
 by('height').textContent=stepped?'15.62':'15.87';
 by('feature').textContent=stepped?'Strip C to ASIC 2':'Strip A to HDMI';
 by('travel').max=stepped?250:150;by('travel').value=0;travel();
}
function split(n){
 by('amount').value=n;by('amount').setAttribute('aria-valuetext',n+'%');
 press(by('joined'),n===0);press(by('apart'),n===100);view.explode(n);
}
function parts(show){
 const checks=all('[data-layer]');
 checks.forEach(c=>{if(show)c.checked=true;view.show(c.dataset.layer,c.checked)});
 by('empty').hidden=checks.some(c=>c.checked);
}
all('[data-layer]').forEach(c=>c.onchange=()=>parts(false));
all('[data-angle]').forEach(b=>b.onclick=()=>view.preset(b.dataset.angle));
all('[data-mode]').forEach(b=>b.onclick=()=>mode(b.dataset.mode));
by('travel').oninput=travel;by('amount').oninput=e=>split(+e.target.value);
by('restore').onclick=by('showall').onclick=()=>parts(true);
by('joined').onclick=()=>split(0);by('apart').onclick=()=>split(100);
by('zin').onclick=()=>view.zoom(1.25);by('zout').onclick=()=>view.zoom(.8);by('fit').onclick=()=>view.fit();
by('reset').onclick=()=>{view.reset();split(0);parts(true);by('travel').value=0;travel()};
function expand(on){
 by('boxstage').classList.toggle('expanded',on);press(by('enlarge'),on);
 const label=on?'Exit expanded view':'Expand model';
 by('enlarge').setAttribute('aria-label',label);by('enlarge').title=label;
 by('enlarge').focus({preventScroll:true});view.redraw();
}
by('enlarge').onclick=()=>expand(!by('boxstage').classList.contains('expanded'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&by('boxstage').classList.contains('expanded'))expand(false)});
mode('flat');parts(true);split(0);
})();
