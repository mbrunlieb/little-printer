/* Text tab, plus the shared text layout used by the Songs tab */
function layoutText(sh,text,{fam,size,align='center',spacing=1.25,bold=false,bigTitle=false,subtitle=0}){
  const s=sc(),px=size*s,wt=bold?700:400,pad=Math.round(W/40),max=W-pad*2,lines=[];
  String(text).split('\n').forEach((para,pi)=>{
    const big=bigTitle&&pi===0,small=pi>0&&pi<=subtitle;const p=big?px*1.6:small?px*.75:px;
    if(!para.trim()){lines.push({t:'',p});return}
    for(const l of sh.wrap(para.trim(),max,p,big?700:wt,fam))lines.push({t:l,p,w:big?700:wt});
  });
  const h=lines.reduce((a,l)=>a+l.p*spacing,0)+pad*2;
  sh.start(h);sh.x.textAlign=align;
  const ax=align==='left'?pad:align==='right'?W-pad:W/2;
  let y=pad;for(const l of lines){sh.font(l.p,l.w||wt,fam);sh.x.fillText(l.t,ax,y+l.p*spacing/2);y+=l.p*spacing}
}
async function loadFont(fam,px){try{await document.fonts.load('400 '+Math.round(px)+'px '+fam);await document.fonts.load('700 '+Math.round(px)+'px '+fam)}catch(e){}}

const TextTab=(()=>{
  const sh=sheet($('tc'));let job=0;
  async function render(){
    const j=++job,fam=$('tf').value,size=+$('ts').value;
    await loadFont(fam,size*sc());if(j!==job)return;
    layoutText(sh,$('tx').value,{fam,size,align:$('ta').value,spacing:+$('tl').value,bold:$('tb').checked,bigTitle:$('tz').checked});
  }
  for(const id of['tx','tf','ts','ta','tb','tl','tz'])$(id).addEventListener('input',render);
  registerTab('text',{canvas:$('tc'),render});
  return{render,setText(t){$('tx').value=t;store.set('tx',t);$('tz').checked=true;store.set('tz','1');render()}};
})();
