/* Draw tab: pen, words and stickers on a paper strip */
const Draw=(()=>{
  const dc=$('dc'),dx=dc.getContext('2d',{willReadFrequently:true}),ov=$('ov');
  const undo=[];let erase=false,drawing=false,last=null,stk=null,drag=null,panY=null;const pts=new Map();

  function size(w,h,mode){ /* mode: 'copy' keeps the drawing, 'scale' stretches it to the new width */
    let old=null;
    if(mode){old=document.createElement('canvas');old.width=dc.width;old.height=dc.height;old.getContext('2d').drawImage(dc,0,0)}
    dc.width=w;dc.height=h;dx.fillStyle='#fff';dx.fillRect(0,0,w,h);
    if(old){const k=mode==='scale'?w/old.width:1;dx.drawImage(old,0,0,old.width*k,old.height*k)}
    if(mode!=='copy')undo.length=0;overlay();
  }
  const snap=()=>{undo.push(dx.getImageData(0,0,dc.width,dc.height));if(undo.length>25)undo.shift()};
  const pos=e=>{const r=dc.getBoundingClientRect();return[(e.clientX-r.left)*dc.width/r.width,(e.clientY-r.top)*dc.height/r.height]};
  /* ----- pattern brushes: each paints a fixed, hidden pattern into the paper ----- */
  const BRUSHES=[
    ['ink','Ink',1,1,()=>{}],
    ['shade','Gray shading',2,2,(x)=>{x.fillRect(0,0,1,1);x.fillRect(1,1,1,1)}],
    ['light','Light shading',4,4,(x)=>{x.fillRect(0,0,1,1);x.fillRect(2,2,1,1)}],
    ['stripes','Stripes',8,8,(x,s)=>x.fillRect(0,0,s,3)],
    ['vstripes','Up-and-down stripes',8,8,(x,s)=>x.fillRect(0,0,3,s)],
    ['diag','Diagonal lines',10,10,(x)=>{x.lineWidth=2.6;x.beginPath();x.moveTo(-2,12);x.lineTo(12,-2);x.moveTo(-2,2);x.lineTo(2,-2);x.moveTo(8,12);x.lineTo(12,8);x.stroke()}],
    ['checkers','Checkers',16,16,(x)=>{x.fillRect(0,0,8,8);x.fillRect(8,8,8,8)}],
    ['dots','Polka dots',12,12,(x)=>{x.beginPath();x.arc(3,3,2.4,0,7);x.arc(9,9,2.4,0,7);x.fill()}],
    ['grid','Grid',12,12,(x)=>{x.fillRect(0,0,12,1.5);x.fillRect(0,0,1.5,12)}],
    ['bricks','Bricks',16,10,(x)=>{x.fillRect(0,0,16,1.5);x.fillRect(0,5,16,1.5);x.fillRect(0,0,1.5,5);x.fillRect(8,5,1.5,5)}],
    ['waves','Waves',16,8,(x)=>{x.lineWidth=1.8;x.beginPath();for(let i=0;i<=16;i++)x.lineTo(i,4+2.5*Math.sin(i/16*Math.PI*2));x.stroke()}],
    ['hearts','Hearts',16,16,(x)=>{x.beginPath();x.moveTo(8,13);x.bezierCurveTo(1,8,2,2,8,5.5);x.bezierCurveTo(14,2,15,8,8,13);x.fill()}],
    ['stars','Stars',16,16,(x)=>{x.beginPath();for(let i=0;i<10;i++){const r=i%2?2.6:6.2,a=-Math.PI/2+i*Math.PI/5;x.lineTo(8+r*Math.cos(a),8.5+r*Math.sin(a))}x.closePath();x.fill()}]
  ];
  let brush=store.get('brush','ink');if(!BRUSHES.some(b=>b[0]===brush))brush='ink';
  const patCache={};
  function tile(id,k){const B=BRUSHES.find(b=>b[0]===id),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(B[2]*k));c.height=Math.max(1,Math.round(B[3]*k));const x=c.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';x.strokeStyle='#000';x.scale(c.width/B[2],c.height/B[3]);B[4](x,B[2]);
    /* keep tiles pure black and white so they print crisply */
    const d=x.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4){const v=d.data[i]<140?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);return c}
  function inkStyle(){
    if(brush==='ink')return'#000';
    const k=Math.max(1,Math.round(+$('bsz').value*sc())),key=brush+k;
    return patCache[key]||(patCache[key]=dx.createPattern(tile(brush,k),'repeat'));
  }
  for(const B of BRUSHES){
    const b=document.createElement('button');b.type='button';b.title=B[1];b.setAttribute('aria-label',B[1]);b.setAttribute('aria-pressed',B[0]===brush);
    const c=document.createElement('canvas');c.width=72;c.height=48;const x=c.getContext('2d');
    if(B[0]==='ink'){x.fillStyle='#000';x.beginPath();x.arc(36,24,13,0,7);x.fill()}else{x.fillStyle=x.createPattern(tile(B[0],2),'repeat');x.fillRect(0,0,72,48)}
    b.appendChild(c);b.addEventListener('click',()=>{brush=B[0];store.set('brush',brush);erase=false;$('er').setAttribute('aria-pressed',false);for(const o of $('brushes').children)o.setAttribute('aria-pressed',o===b)});
    $('brushes').appendChild(b);
  }

  /* pen size: the slider is curved so small sizes stay easy to pick, up to 90 at the far end */
  const penSize=()=>Math.round(1+Math.pow(+$('pen').value/100,2)*89);
  const showPen=()=>$('pens').textContent='('+penSize()+')';
  $('pen').addEventListener('input',showPen);showPen();
  function stroke(a,b){dx.strokeStyle=erase?'#fff':inkStyle();dx.lineWidth=(erase?Math.min(150,penSize()*3):penSize())*sc();dx.lineCap='round';dx.lineJoin='round';dx.beginPath();dx.moveTo(a[0],a[1]);dx.lineTo(b[0],b[1]);dx.stroke()}
  const avgY=()=>{let t=0;for(const p of pts.values())t+=p;return t/pts.size};

  /* one finger draws (or drags a sticker); two fingers scroll the page */
  for(const c of[dc,ov])c.addEventListener('contextmenu',e=>e.preventDefault()); /* no 'Save image as' on long press */
  const handleR=()=>7*dc.width/dc.getBoundingClientRect().width;
  dc.addEventListener('pointerdown',e=>{e.preventDefault();try{dc.setPointerCapture(e.pointerId)}catch(_){}
    pts.set(e.pointerId,e.clientY);
    if(pts.size===1){const p=pos(e);
      if(stk&&stk.kind==='figure'){const j=Figures.hit(stk,p,handleR()*3);drag=j?{joint:j}:null;return}
      if(stk){drag={off:[stk.x-p[0],stk.y-p[1]]};return}
      snap();drawing=true;last=p;stroke(p,p)}
    else{drag=null;if(drawing){const s0=undo.pop();if(s0)dx.putImageData(s0,0,0)}drawing=false;panY=avgY()}});
  dc.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,e.clientY);
    if(panY!==null){const y=avgY();window.scrollBy(0,panY-y);panY=y;return}
    if(drag&&stk){const p=pos(e);if(drag.joint)Figures.drag(stk,drag.joint,p);else{stk.x=p[0]+drag.off[0];stk.y=p[1]+drag.off[1]}overlay();return}
    if(drawing){const p=pos(e);stroke(last,p);last=p}});
  const lift=e=>{pts.delete(e.pointerId);drawing=false;drag=null;if(panY!==null)panY=pts.size?avgY():null};
  for(const t of['pointerup','pointercancel'])dc.addEventListener(t,lift);

  $('er').addEventListener('click',()=>{erase=!erase;$('er').setAttribute('aria-pressed',erase)});
  $('un').addEventListener('click',()=>{const s=undo.pop();if(s)dx.putImageData(s,0,0)});
  $('cl').addEventListener('click',()=>{snap();dx.fillStyle='#fff';dx.fillRect(0,0,dc.width,dc.height)});
  $('lg').addEventListener('click',()=>{size(dc.width,dc.height+Math.round(W/2),'copy');dc.scrollIntoView({block:'end',behavior:'smooth'})});

  /* Pen / Words / Stickers switch */
  const modes=[...document.querySelectorAll('#modes button')];
  function setMode(m){for(const b of modes)b.setAttribute('aria-pressed',b.dataset.m===m);for(const el of document.querySelectorAll('[data-mode]'))el.hidden=el.dataset.mode!==m;store.set('dmode',m)}
  modes.forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.m)));
  setMode(store.get('dmode','pen'));

  /* ----- placing a sticker or words before stamping ----- */
  function overlay(stamp){
    const c=(stamp?dc:ov).getContext('2d');if(!stamp){ov.width=dc.width;ov.height=dc.height}
    if(!stk)return;
    if(stk.kind==='figure'){stk.k=Figures.scaleFor(dc.width*$('ssz').value/100*1.3);stk.rot=+$('srt').value;Figures.render(c,stk,{handles:!stamp,hr:handleR()});return}
    const w=stk.kind==='words'?stk.img.width*stk.img.k:dc.width*$('ssz').value/100,h=w*stk.img.height/stk.img.width;
    c.save();c.translate(stk.x,stk.y);c.rotate($('srt').value*Math.PI/180);if(stk.flip)c.scale(-1,1);
    c.drawImage(stk.img,-w/2,-h/2,w,h);
    if(!stamp){c.setLineDash([10,7]);c.strokeStyle='#e5352a';c.lineWidth=3*sc();c.strokeRect(-w/2-8,-h/2-8,w+16,h+16)}
    c.restore();
  }
  function startPlacing(img,kind,startSize){
    stk={img,kind,x:dc.width/2,y:Math.min(dc.height/2,W*.7),flip:false};
    $('srt').value=0;$('ssz').value=startSize;$('place').hidden=false;overlay();
    $('place').scrollIntoView({block:'start',behavior:'smooth'});
  }
  const endPlacing=()=>{stk=null;$('place').hidden=true;overlay()};
  for(const id of['ssz','srt'])$(id).addEventListener('input',()=>overlay());
  $('sfl').addEventListener('click',()=>{if(stk){stk.flip=!stk.flip;overlay()}});
  $('sok').addEventListener('click',()=>{if(!stk)return;snap();overlay(true);endPlacing()});
  $('sno').addEventListener('click',endPlacing);

  /* ----- posable figures ----- */
  const figOpts=()=>({style:$('fst').value,hair:$('fha').value,outfit:$('fou').value});
  function syncKidOnly(){for(const el of document.querySelectorAll('.kidonly'))el.hidden=$('fst').value!=='kid'}
  function addFigure(pose){
    stk={kind:'figure',fig:Figures.make(figOpts(),pose),x:dc.width/2,y:Math.min(dc.height*.55,dc.height-W*.45),flip:false,rot:0,k:1};
    $('srt').value=0;$('ssz').value=65;$('place').hidden=false;overlay();$('place').scrollIntoView({block:'start',behavior:'smooth'});
  }
  for(const pose of Figures.poses)$('fposes').appendChild(chip(pose,()=>{if(stk&&stk.kind==='figure'){Figures.setPose(stk.fig,pose);overlay()}else addFigure(pose)}));
  $('fadd').addEventListener('click',()=>addFigure('Standing'));
  for(const id of['fst','fha','fou'])$(id).addEventListener('change',()=>{syncKidOnly();if(stk&&stk.kind==='figure'){Object.assign(stk.fig,figOpts());overlay()}});

  /* ----- words -----
     Size sets the letter height; the words wrap to fit the paper. The text is drawn large on its
     own canvas, then trimmed to exactly the inked area so no blank space is left around it. */
  const WPX=120; /* letter size the words are drawn at before scaling */
  const letterPx=()=>(10+$('ssz').value*1.2)*sc(); /* Size slider 8-100 -> about 20-130 dots tall */
  async function wordsImage(){
    const t=$('dt').value.replace(/\s+$/,'');if(!t.trim())return null;
    const fam=$('dtf').value,font='700 '+WPX+'px '+fam,al=$('dal').value;await loadFont(fam,WPX);
    const m=document.createElement('canvas').getContext('2d');m.font=font;
    /* shrink if needed so the longest single word still fits across the paper */
    const longest=Math.max(1,...t.split(/\s+/).filter(Boolean).map(w=>m.measureText(w).width));
    const k=Math.min(letterPx()/WPX,dc.width*.94/longest),maxW=dc.width*.94/k;
    const lines=[];
    for(const para of t.split('\n')){
      if(!para.trim()){lines.push('');continue}
      let cur='';
      for(const w of para.trim().split(/\s+/)){const tt=cur?cur+' '+w:w;if(m.measureText(tt).width>maxW&&cur){lines.push(cur);cur=w}else cur=tt}
      lines.push(cur);
    }
    const lh=WPX*1.2,pad=WPX,wide=Math.max(maxW,...lines.map(l=>m.measureText(l).width));
    const c=document.createElement('canvas');c.width=Math.ceil(wide+pad*2);c.height=Math.ceil(lines.length*lh+pad*2);
    const x=c.getContext('2d',{willReadFrequently:true});x.font=font;x.fillStyle='#000';x.textBaseline='middle';x.textAlign=al;
    const ax=al==='left'?pad:al==='right'?pad+wide:pad+wide/2;
    lines.forEach((l,n)=>x.fillText(l,ax,pad+lh*n+lh/2));
    /* trim to the ink, keeping blank lines' height */
    const d=x.getImageData(0,0,c.width,c.height).data;let x0=c.width,x1=-1;
    for(let yy=0;yy<c.height;yy++)for(let xx=0;xx<c.width;xx++)if(d[(yy*c.width+xx)*4+3]>40){if(xx<x0)x0=xx;if(xx>x1)x1=xx}
    if(x1<0)return null;
    const y0=Math.floor(pad*.85),y1=Math.ceil(pad+lines.length*lh+pad*.15),o=document.createElement('canvas');
    o.width=x1-x0+1+8;o.height=y1-y0;o.getContext('2d').drawImage(c,x0-4,y0,o.width,o.height,0,0,o.width,o.height);
    o.k=k;return o;
  }
  /* make the paper longer if the words wouldn't fit, and keep them on the paper */
  function fitWords(){const h=stk.img.height*stk.img.k;if(h+40>dc.height)size(dc.width,Math.ceil(h+40),'copy');
    stk.y=Math.max(h/2+12,Math.min(stk.y,dc.height-h/2-12))}
  async function refreshWords(){if(!(stk&&stk.kind==='words'))return;const c=await wordsImage();if(c&&stk&&stk.kind==='words'){stk.img=c;fitWords();overlay()}}
  $('dta').addEventListener('click',async()=>{$('ssz').value=Math.max(8,Math.min(100,+store.get('wsz',35)));const c=await wordsImage();if(!c){$('dt').focus();return}
    startPlacing(c,'words',$('ssz').value);fitWords();overlay()});
  for(const id of['dt','dtf','dal'])$(id).addEventListener('input',refreshWords);
  $('ssz').addEventListener('input',()=>{if(stk&&stk.kind==='words'){store.set('wsz',$('ssz').value);refreshWords()}});

  /* ----- stickers from Iconify (fetched in batches, with mirrors) ----- */
  const HOSTS=['https://api.iconify.design/','https://api.simplesvg.com/','https://api.unisvg.com/'];
  const COLORFUL=/^(noto|noto-v1|twemoji|emojione|emojione-v1|fxemoji|fluent-emoji|fluent-emoji-flat|fluent-color|logos|flag|flagpack|circle-flags|cif|vscode-icons|skill-icons|devicon|devicon-plain|openmoji|streamline-emojis|token|token-branded|unjs|meteocons|marketeq|flat-color-icons|icon-park|catppuccin|material-icon-theme|arcticons)$/;
  const ICONS=new Map();
  function svgFor(id,color,px){const d=ICONS.get(id);if(!d)return null;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+d.left+' '+d.top+' '+d.width+' '+d.height+'" width="'+px+'" height="'+Math.round(px*d.height/d.width)+'" style="color:'+color+'">'+d.body.replace(/currentColor/g,color)+'</svg>'}
  const svgURL=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  async function loadSet(pre,names){
    const j=await getJSON(encodeURIComponent(pre)+'.json?icons='+names.map(encodeURIComponent).join(','),HOSTS),icons=j.icons||{},aliases=j.aliases||{};
    for(const n of names){let ic=icons[n],a=aliases[n],hops=0;while(!ic&&a&&hops++<5){ic=icons[a.parent];a=aliases[a.parent]}
      if(ic&&typeof ic.body==='string')ICONS.set(pre+':'+n,{body:ic.body,left:ic.left??j.left??0,top:ic.top??j.top??0,width:ic.width??j.width??16,height:ic.height??j.height??16})}
  }
  function pickSticker(id){const svg=svgFor(id,'#000000',600);if(!svg)return;
    const im=new Image();im.onload=()=>{startPlacing(im,'sticker',45);$('smsg').textContent='Drag the sticker on the paper, then tap \u201cStamp it\u201d.'};
    im.onerror=()=>{$('smsg').textContent='That sticker couldn\u2019t be drawn. Try another.'};im.src=svgURL(svg)}
  async function searchStickers(q){
    q=q.trim();if(!q)return;const box=$('sres');box.textContent='';$('smsg').textContent='Searching\u2026';
    try{
      const ids=((await getJSON('search?query='+encodeURIComponent(q)+'&limit=150',HOSTS)).icons||[]).filter(id=>id.includes(':')&&!COLORFUL.test(id.split(':')[0])).slice(0,90);
      const groups={};for(const id of ids){const [pre,n]=id.split(':');(groups[pre]=groups[pre]||[]).push(n)}
      await Promise.all(Object.entries(groups).map(([pre,ns])=>loadSet(pre,ns.filter(n=>!ICONS.has(pre+':'+n))).catch(()=>{})));
      let shown=0;
      for(const id of ids){const svg=svgFor(id,'#1e2656',48);if(!svg)continue;
        const b=document.createElement('button');b.type='button';b.title=id.split(':')[1].replace(/-/g,' ');
        const im=document.createElement('img');im.alt=b.title;im.src=svgURL(svg);b.appendChild(im);b.addEventListener('click',()=>pickSticker(id));box.appendChild(b);shown++}
      $('smsg').textContent=shown?shown+' stickers for \u201c'+q+'\u201d. Tap one to place it.':'No stickers found for \u201c'+q+'\u201d. Try a simpler word.';
    }catch(e){$('smsg').textContent='Search didn\u2019t work ('+errMsg(e)+'). Are you online?'}
  }
  for(const w of['star','heart','snowflake','christmas tree','gift','cat','dog','dragon','unicorn','dinosaur','rocket','robot','crown','sword','dice','castle','flower','sun','moon','ghost','planet','spaceship','astronaut','alien','wizard','fairy','elf'])
    $('chips').appendChild(chip(w,()=>{$('sq').value=w;searchStickers(w)}));
  $('skf').addEventListener('submit',e=>{e.preventDefault();$('sq').blur();searchStickers($('sq').value)});

  registerTab('draw',{canvas:dc,render(){},resize(nw,ow){size(nw,Math.round(dc.height*nw/ow),'scale')}});
  return{
    init(){size(W,Math.round(W*1.25));syncKidOnly()},
    loadPicture(c){size(W,c.height);dx.drawImage(c,0,0);setMode('pen')}
  };
})();
