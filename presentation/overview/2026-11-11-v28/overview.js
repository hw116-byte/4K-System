// Site root overview: copy of the 11 Nov deck overview.js with repo-root asset paths and ?approach=.
(() => {
  const frame = document.getElementById('overview-frame');
  const printFrame = document.getElementById('print-frame');
  const overviewBox = frame.closest('.overview-3d'), printBox = printFrame.closest('.overview-3d');
  // Wireless approach (3 Dec 2026): its own 3D page (head, lead, backpack board, cell), loaded on first use.
  const wFrame = document.getElementById('wireless-frame'), wBox = wFrame.closest('.overview-3d');
  const postW = msg => wFrame.contentWindow && wFrame.contentWindow.postMessage(msg, location.origin);
  const buttons = [...document.querySelectorAll('.approach-switch button')];
  let approach = 'custom', printModel = 'stack';
  const full = overviewBox.querySelector('.open-model');
  const query = new URLSearchParams(location.search);
  let focus = query.get('focus')==='box' ? 'box' : null;
  function share(){
    const u=new URL(location.href), f=new URL(full.href);
    if(focus)u.searchParams.set('focus',focus);else u.searchParams.delete('focus');
    history.replaceState(null,'',u);
    f.searchParams.set('approach',approach);
    if(focus)f.searchParams.set('focus',focus);else f.searchParams.delete('focus');
    full.href=f;
  }
  const post = msg => frame.contentWindow && frame.contentWindow.postMessage(msg, location.origin);
  const postPrint = msg => printFrame.contentWindow && printFrame.contentWindow.postMessage(msg, location.origin);
  function markPrint(key) { document.querySelectorAll('.name-list button[data-print]').forEach(b => b.classList.toggle('active', b.dataset.print === key)); }
  function setApproach(next) {
    approach = next;
    if(!['custom','head'].includes(next))focus=null;
    share();
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.approach === next)));
    document.querySelectorAll('.name-list').forEach(l => l.hidden = l.dataset.list !== next);
    document.querySelectorAll('.name-list button[data-key]').forEach(b => b.classList.remove('active'));
    const print = next === 'print', wireless = next === 'wireless';
    overviewBox.hidden = print || wireless; printBox.hidden = !print; wBox.hidden = !wireless;
    document.querySelectorAll('.name-list button[data-wview]').forEach(b => b.classList.remove('active'));
    if (wireless) {
      if (!wFrame.getAttribute('src')) wFrame.src = 'wireless/system3d.html?embed=1&v=20261212r4';
      return;
    }
    if (print) {
      // Printable actual-size models: separate viewer, loaded on first use.
      if (!printFrame.getAttribute('src')) printFrame.src = 'presentation/meetings/2026-11-11-v1/assets/print-models/index.html?embed=1&v=20261212-v9&model=' + printModel;
      markPrint(printModel);
      return;
    }
    if (!frame.getAttribute('src')) frame.src = 'presentation/meetings/2026-11-11-v1/assets/overview-3d/index-20261213.html?embed=1&approach=' + next;
    else post({type: 'overview-set-approach', value: next});
  }
  buttons.forEach(b => b.onclick = () => {
    if(focus||b.dataset.approach===approach)post({type:'overview-fit'});
    focus=null;
    setApproach(b.dataset.approach);
    const u = new URL(location.href); u.searchParams.set('approach', b.dataset.approach); history.replaceState(null, '', u);
  });
  document.querySelectorAll('.name-list button[data-key]').forEach(b => b.onclick = () => {
    document.querySelectorAll('.name-list button[data-key]').forEach(x => x.classList.toggle('active', x === b));
    post({type: 'overview-focus', key: b.dataset.key});
    if(innerWidth<=925)overviewBox.scrollIntoView({block:'center'});
  });
  document.querySelectorAll('.name-list button[data-wview]').forEach(b => b.onclick = () => {
    document.querySelectorAll('.name-list button[data-wview]').forEach(x => x.classList.toggle('active', x === b));
    postW({type: 'wireless-set-view', value: b.dataset.wview});
  });
  document.querySelectorAll('.name-list button[data-print]').forEach(b => b.onclick = () => {
    printModel = b.dataset.print; markPrint(printModel);
    postPrint({type: 'print-set-model', key: printModel});
  });
  window.addEventListener('message', e => {
    if (e.origin !== location.origin) return;
    const d = e.data || {};
    if (e.source === printFrame.contentWindow) {
      if (d.type === 'print-model') { printModel = d.key; markPrint(d.key); }
      return;
    }
    if (e.source !== frame.contentWindow) return;
    if (d.type === 'overview-select') {focus=d.key==='box'?'box':null;share()}
    if (d.type === 'overview-approach' && d.value===approach && focus && ['custom','head'].includes(approach))post({type:'overview-focus',key:focus});
    if (d.type === 'overview-select') document.querySelectorAll('.name-list button[data-key]').forEach(b => b.classList.toggle('active', b.dataset.key === d.key));
    if (d.type === 'overview-hello' || (d.type === 'overview-approach' && d.value !== approach)) post({type: 'overview-set-approach', value: approach});
  });
  // ?approach=head|direct|wireless|print preselects that view; custom is the default.
  const initial = query.get('approach');
  if (['head', 'direct', 'wireless', 'print'].includes(initial)) setApproach(initial);
})();
