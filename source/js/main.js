/* Start-up: tabs, saved settings, paper width, print and save buttons */
fillFontMenus();
persist(['dal','pen','bsz','conn','fst','fha','fou','fpa','tx','tf','ta','ts','tl','tb','tz','dtf','pm','pb','pc','pt','pr90','sgf','sgs','rpic','rbox','rpn','rpu','rpi','rps',
  'zy','zt','zw','zn','zh','zm','zms','zb','zk','zf','zrc','zop','zl','zmc','zu','sw','sc','sf','cu','bf']);
W=+$('sw').value;
$('th').value=document.documentElement.dataset.theme;
$('th').addEventListener('change',()=>{document.documentElement.dataset.theme=$('th').value;store.set('th',$('th').value)});

let tab='draw';
function showTab(name){
  if(!TABS[name])name='draw';tab=name;store.set('tab',name);
  for(const b of document.querySelectorAll('#tabs button'))b.setAttribute('aria-selected',b.dataset.t===name);
  for(const p of document.querySelectorAll('main .pane'))p.hidden=p.id!==name;
}
for(const b of document.querySelectorAll('#tabs button'))b.addEventListener('click',()=>showTab(b.dataset.t));

$('sw').addEventListener('change',()=>{const ow=W;W=+$('sw').value;
  for(const t of Object.values(TABS)){if(t.resize)t.resize(W,ow);else t.render()}});

const current=()=>TABS[tab].canvas;
$('pr').addEventListener('click',()=>Printer.printCanvas(TABS[tab].printCanvas||current()));
$('sv').addEventListener('click',()=>{const a=document.createElement('a');a.href=current().toDataURL('image/png');a.download=tab+'-print.png';document.body.appendChild(a);a.click();a.remove()});

Draw.init();
for(const [name,t] of Object.entries(TABS))if(name!=='draw')t.render();
if(document.fonts)document.fonts.ready.then(()=>{TABS.text.render();TABS.songs.render()});
showTab(store.get('tab','draw'));
Printer.checkServer(true);
