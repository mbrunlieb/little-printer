/* Draw tab: pen, words and stickers on a paper strip */
const Draw=(()=>{
  const dc=$('dc'),dx=dc.getContext('2d',{willReadFrequently:true}),ov=$('ov');
  const undo=[];let erase=false,drawing=false,last=null,stk=null,drag=null,pan=null;const pts=new Map();
  /* The drawing canvas is see-through wherever nothing has been drawn (the white paper is just its
     background). That is what lets a new sticker slide in behind things that are already there.
     wide = sideways paper: the canvas is long left to right on screen, and turned when it prints. */
  let wide=false;
  const newCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const paperLen=()=>wide?dc.width:dc.height;
  const setLen=n=>wide?size(n,dc.height,'copy'):size(dc.width,n,'copy');
  const startLen=()=>Math.round(W*(wide?2.2:1.25));
  function showWide(){$('draw').classList.toggle('wide',wide);$('ori').setAttribute('aria-pressed',wide)}
  let hintT;const hint0=$('phint').textContent;
  function hint(m){$('phint').textContent=m;clearTimeout(hintT);hintT=setTimeout(()=>{$('phint').textContent=hint0},5000)}

  function size(w,h,mode){ /* mode: 'copy' keeps the drawing, 'scale' stretches it to the new width */
    let old=null;
    if(mode){old=document.createElement('canvas');old.width=dc.width;old.height=dc.height;old.getContext('2d').drawImage(dc,0,0)}
    dc.width=w;dc.height=h;
    if(old){const k=mode==='scale'?w/old.width:1;dx.drawImage(old,0,0,old.width*k,old.height*k)}
    if(mode==='scale')undo.length=0;overlay();
  }
  /* undo remembers the paper's size and direction too; long papers keep fewer steps to save memory */
  const snap=()=>{undo.push({wide,img:dx.getImageData(0,0,dc.width,dc.height)});
    let n=0;for(const s of undo)n+=s.img.data.length;while(undo.length>25||(undo.length>3&&n>9e7))n-=undo.shift().img.data.length};
  function restore(s){if(!s)return;if(s.wide!==wide){wide=s.wide;showWide()}
    if(s.img.width!==dc.width||s.img.height!==dc.height)size(s.img.width,s.img.height);dx.putImageData(s.img,0,0);overlay()}
  const pos=e=>{const r=dc.getBoundingClientRect();return[(e.clientX-r.left)*dc.width/r.width,(e.clientY-r.top)*dc.height/r.height]};
  /* ----- pattern brushes (PATTERNS in core.js): each paints a fixed, hidden pattern into the paper ----- */
  let brush=store.get('brush','ink');if(!PATTERNS.some(b=>b[0]===brush))brush='ink';
  const patCache={};
  function inkStyle(){
    if(brush==='ink')return'#000';
    const k=Math.max(1,Math.round(+$('bsz').value*sc())),key=brush+k;
    return patCache[key]||(patCache[key]=dx.createPattern(patternTile(brush,k),'repeat'));
  }
  for(const B of PATTERNS){
    const b=document.createElement('button');b.type='button';b.title=B[1];b.setAttribute('aria-label',B[1]);b.setAttribute('aria-pressed',B[0]===brush);
    const c=document.createElement('canvas');c.width=72;c.height=48;const x=c.getContext('2d');
    if(B[0]==='ink'){x.fillStyle='#000';x.beginPath();x.arc(36,24,13,0,7);x.fill()}else{x.fillStyle=x.createPattern(patternTile(B[0],2),'repeat');x.fillRect(0,0,72,48)}
    b.appendChild(c);b.addEventListener('click',()=>{brush=B[0];store.set('brush',brush);erase=false;$('er').setAttribute('aria-pressed',false);for(const o of $('brushes').children)o.setAttribute('aria-pressed',o===b)});
    $('brushes').appendChild(b);
  }

  /* pen size: the slider is curved so small sizes stay easy to pick, up to 90 at the far end */
  const penSize=()=>Math.round(1+Math.pow(+$('pen').value/100,2)*89);
  const showPen=()=>$('pens').textContent='('+penSize()+')';
  $('pen').addEventListener('input',showPen);showPen();
  function stroke(a,b){dx.globalCompositeOperation=erase?'destination-out':'source-over';dx.strokeStyle=erase?'#000':inkStyle();dx.lineWidth=(erase?Math.min(150,penSize()*3):penSize())*sc();dx.lineCap='round';dx.lineJoin='round';dx.beginPath();dx.moveTo(a[0],a[1]);dx.lineTo(b[0],b[1]);dx.stroke();dx.globalCompositeOperation='source-over'}
  const mid=()=>{let x=0,y=0;for(const p of pts.values()){x+=p[0];y+=p[1]}return[x/pts.size,y/pts.size]};

  /* one finger draws (or drags a sticker); two fingers scroll the page */
  for(const c of[dc,ov])c.addEventListener('contextmenu',e=>e.preventDefault()); /* no 'Save image as' on long press */
  const handleR=()=>7*dc.width/dc.getBoundingClientRect().width;
  dc.addEventListener('pointerdown',e=>{e.preventDefault();try{dc.setPointerCapture(e.pointerId)}catch(_){}
    pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===1){const p=pos(e);
      if(stk&&stk.kind==='figure'){const j=Figures.hit(stk,p,handleR()*3);drag=j?{joint:j}:null;return}
      if(stk){drag={off:[stk.x-p[0],stk.y-p[1]]};return}
      snap();drawing=true;last=p;stroke(p,p)}
    else{drag=null;if(drawing)restore(undo.pop());drawing=false;pan=mid()}});
  dc.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pan){const m=mid();window.scrollBy(0,pan[1]-m[1]);$('cvs').scrollLeft+=pan[0]-m[0];pan=m;return}
    if(drag&&stk){const p=pos(e);if(drag.joint)Figures.drag(stk,drag.joint,p);else{stk.x=p[0]+drag.off[0];stk.y=p[1]+drag.off[1]}overlay();return}
    if(drawing){const p=pos(e);stroke(last,p);last=p}});
  const lift=e=>{pts.delete(e.pointerId);drawing=false;if(drag&&stk)fitPaper();drag=null;if(pan)pan=pts.size?mid():null};
  for(const t of['pointerup','pointercancel'])dc.addEventListener(t,lift);

  $('er').addEventListener('click',()=>{erase=!erase;$('er').setAttribute('aria-pressed',erase)});
  $('un').addEventListener('click',()=>restore(undo.pop()));
  $('cl').addEventListener('click',async()=>{if(inkBox()&&!await askSure('Are you sure you want to clear your drawing?','Yes, clear it'))return;snap();dx.clearRect(0,0,dc.width,dc.height);overlay()});
  /* ----- paper length and direction ----- */
  function inkBox(){ /* the area that has ink on it, or null when the paper is blank */
    return boxOf(dx.getImageData(0,0,dc.width,dc.height));
  }
  function boxOf(img){
    const w=img.width,h=img.height,d=img.data;let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
      if(d[i+3]>60&&d[i]+d[i+1]+d[i+2]<600){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    return x1<0?null:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
  }
  function showEnd(){if(wide)$('cvs').scrollTo({left:1e6,behavior:'smooth'});else dc.scrollIntoView({block:'end',behavior:'smooth'})}
  $('lg').addEventListener('click',()=>{snap();setLen(paperLen()+Math.round(W/2));showEnd()});
  $('sh').addEventListener('click',()=>{ /* trims blank paper from the end, but never cuts into the drawing */
    const b=inkBox(),end=b?(wide?b.x+b.w:b.y+b.h)+Math.round(12*sc()):0,n=Math.max(Math.round(W/2),end,paperLen()-Math.round(W/2));
    if(n>=paperLen()){hint(b&&end>W/2?'That\u2019s as short as it goes without cutting off your drawing.':'That\u2019s as short as the paper goes.');return}
    snap();setLen(n);if(stk){stk.x=Math.min(stk.x,dc.width);stk.y=Math.min(stk.y,dc.height);overlay()}});
  $('rs').addEventListener('click',async()=>{if((stk||inkBox())&&!await askSure('Are you sure you want to start over?','Yes, start over'))return;endPlacing();snap();const n=startLen();size(wide?n:W,wide?W:n);$('cvs').scrollLeft=0;hint('Fresh paper! Tap Undo to get the old one back.')});
  $('ori').addEventListener('click',()=>{
    snap();const b=inkBox();let keep=null;if(b){keep=newCanvas(b.w,b.h);keep.getContext('2d').drawImage(dc,-b.x,-b.y)}
    wide=!wide;showWide();let n=startLen();const m=Math.round(12*sc());
    if(!keep)size(wide?n:W,wide?W:n);
    else{ /* bring the drawing along, shrinking it only if it is too big to fit across */
      const k=Math.min(1,(W-m)/(wide?b.h:b.w)),w=b.w*k,h=b.h*k;n=Math.max(n,Math.ceil((wide?w:h)+m*2));size(wide?n:W,wide?W:n);
      dx.drawImage(keep,Math.round(wide?m:(W-w)/2),Math.round(wide?(W-h)/2:m),w,h)}
    if(stk){stk.x=Math.min(dc.width/2,W);stk.y=dc.height/2;refreshWords()}overlay();$('cvs').scrollLeft=0});

  /* Pen / Words / Stickers switch */
  const modes=[...document.querySelectorAll('#modes button')];
  function setMode(m){for(const b of modes)b.setAttribute('aria-pressed',b.dataset.m===m);for(const el of document.querySelectorAll('[data-mode]'))el.hidden=el.dataset.mode!==m;store.set('dmode',m)}
  modes.forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.m)));
  setMode(store.get('dmode','pen'));

  /* ----- placing a sticker, words or a figure before stamping ----- */
  const across=()=>W*$('ssz').value/100;
  function itemSize(){const w=stk.kind==='words'?stk.img.width*stk.img.k:across();return[w,w*stk.img.height/stk.img.width]}
  function inItem(c,fn){c.save();c.translate(stk.x,stk.y);c.rotate($('srt').value*Math.PI/180);if(stk.flip)c.scale(-1,1);fn(...itemSize());c.restore()}
  /* draw the item being placed, exactly as it will be stamped */
  function drawItem(c){
    if(stk.kind==='figure'){stk.k=Figures.scaleFor(stk.fig,across()*1.3);stk.rot=+$('srt').value;Figures.render(c,stk);return}
    const pic=x=>inItem(x,(w,h)=>x.drawImage(stk.img,-w/2,-h/2,w,h));
    if(!stk.img.tones){pic(c);return}
    /* gray or colored stickers become black dots at their final size, so the screen matches the print */
    const t=newCanvas(c.canvas.width,c.canvas.height),x=t.getContext('2d',{willReadFrequently:true});pic(x);
    const [w,h]=itemSize(),r=Math.hypot(w,h)/2+2,x0=Math.max(0,Math.floor(stk.x-r)),y0=Math.max(0,Math.floor(stk.y-r)),x1=Math.min(t.width,Math.ceil(stk.x+r)),y1=Math.min(t.height,Math.ceil(stk.y+r));
    if(x1<=x0||y1<=y0)return;
    const id=x.getImageData(x0,y0,x1-x0,y1-y0),d=id.data,B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    for(let i=0,p=0;i<d.length;i+=4,p++){const a=d[i+3];if(a<26){d[i+3]=0;continue}
      const v=255-(255-(d[i]*.3+d[i+1]*.59+d[i+2]*.11))*a/255,px=p%id.width+x0,py=Math.floor(p/id.width)+y0;
      const ink=v<100||(v<236&&v<B[(py&3)*4+(px&3)]*8.5+100);d[i]=d[i+1]=d[i+2]=ink?0:255;d[i+3]=255}
    x.putImageData(id,x0,y0);c.drawImage(t,0,0);
  }
  function overlay(){
    const c=ov.getContext('2d');ov.width=dc.width;ov.height=dc.height;if(!stk)return;
    drawItem(c);if(stk.back)c.drawImage(dc,0,0); /* "Behind": show the drawing on top of the item */
    if(stk.kind==='figure')Figures.handles(c,stk,handleR());
    else inItem(c,(w,h)=>{c.setLineDash([10,7]);c.strokeStyle='#e5352a';c.lineWidth=3*sc();c.strokeRect(-w/2-8,-h/2-8,w+16,h+16)});
  }
  /* if the item hangs off the end of the paper, make the paper longer so nothing gets cut off */
  function fitPaper(){
    const more=Math.round(W*1.5),t=newCanvas(dc.width+(wide?more:0),dc.height+(wide?0:more)),x=t.getContext('2d',{willReadFrequently:true});drawItem(x);
    const w=wide?more:dc.width,h=wide?dc.height:more,d=x.getImageData(wide?dc.width:0,wide?0:dc.height,w,h).data;let far=-1;
    for(let i=3,p=0;i<d.length;i+=4,p++)if(d[i]>60){const at=wide?p%w:Math.floor(p/w);if(at>far)far=at}
    if(far>=0)setLen(paperLen()+far+1+Math.round(10*sc()));
  }
  function stampItem(){
    if(!stk)return;snap();fitPaper();
    const t=newCanvas(dc.width,dc.height);drawItem(t.getContext('2d'));
    dx.globalCompositeOperation=stk.back?'destination-over':'source-over';dx.drawImage(t,0,0);
    /* outline stickers (speech bubbles!) get a white middle under everything, so things placed behind them later stay hidden */
    if(stk.img&&stk.img.inside){dx.globalCompositeOperation='destination-over';inItem(dx,(w,h)=>dx.drawImage(stk.img.inside,-w/2,-h/2,w,h))}
    dx.globalCompositeOperation='source-over';endPlacing();
  }
  /* the middle of the part of the paper you can see right now */
  function spot(){
    const r=dc.getBoundingClientRect(),b=$('cvs').getBoundingClientRect(),k=dc.width/r.width;
    const l=Math.max(r.left,b.left,0),rt=Math.min(r.right,b.right,innerWidth),t=Math.max(r.top,0),bt=Math.min(r.bottom,innerHeight);
    const m=W*.3,cl=(v,n)=>Math.max(Math.min(m,n/2),Math.min(v,n-Math.min(m,n/2)));
    if(rt-l<60||bt-t<60)return[wide?Math.min(dc.width/2,W*.8):dc.width/2,Math.min(dc.height/2,W*.7)];
    return[wide?cl(((l+rt)/2-r.left)*k,dc.width):dc.width/2,wide?dc.height/2:cl(((t+bt)/2-r.top)*k,dc.height)];
  }
  function openPlacing(item,startSize){
    /* going from, say, a sticker to words keeps the sticker instead of losing it */
    if(stk&&stk.kind!==item.kind)stampItem();
    const [x,y]=spot();stk={x,y,flip:false,back:false,...item};
    $('srt').value=0;$('ssz').value=startSize;$('sbk').setAttribute('aria-pressed',false);$('place').hidden=false;$('draw').classList.add('placing');overlay();
    if(matchMedia('(max-width:760px)').matches)$('place').scrollIntoView({block:'start',behavior:'smooth'});
  }
  const endPlacing=()=>{stk=null;$('place').hidden=true;$('draw').classList.remove('placing');overlay()};
  for(const id of['ssz','srt'])$(id).addEventListener('input',()=>overlay());
  $('sfl').addEventListener('click',()=>{if(stk){stk.flip=!stk.flip;overlay()}});
  $('sbk').addEventListener('click',()=>{if(stk){stk.back=!stk.back;$('sbk').setAttribute('aria-pressed',stk.back);overlay()}});
  $('sok').addEventListener('click',stampItem);
  $('sno').addEventListener('click',endPlacing);

  /* ----- posable figures ----- */
  for(const [id,name] of [['own','The outfit\u2019s own'],['plain','Plain white'],...PATTERNS.map(p=>[p[0],p[0]==='ink'?'Solid black':p[1]])]){const o=document.createElement('option');o.value=id;o.textContent=name;$('fpa').appendChild(o)}
  const figOpts=()=>({style:$('fst').value,hair:$('fha').value,outfit:$('fou').value,pattern:$('fpa').value||'own'});
  const placingFigure=()=>stk&&stk.kind==='figure';
  function syncFigureMenus(){const st=$('fst').value;
    for(const el of document.querySelectorAll('.kidonly'))el.hidden=st!=='kid';$('fpaw').hidden=st==='doll';
    $('fpal').textContent=Figures.isCreature(st)?'Pattern':'Outfit pattern';
    $('fposes').textContent='';for(const p of Figures.posesFor(st))$('fposes').appendChild(chip(p,()=>{if(placingFigure()){Figures.setPose(stk.fig,p);overlay()}else addFigure(p)}))}
  /* how much room the figure really takes up, measured from a drawing of it */
  function figureBox(){
    const n=W*2,t=newCanvas(n,n),x=t.getContext('2d',{willReadFrequently:true}),px=stk.x,py=stk.y;stk.x=stk.y=W;drawItem(x);stk.x=px;stk.y=py;
    const b=boxOf(x.getImageData(0,0,n,n));return{x:b.x-W+px,y:b.y-W+py,w:b.w,h:b.h};
  }
  function addFigure(pose){
    if(stk)stampItem(); /* adding another one keeps the one you were posing */
    openPlacing({kind:'figure',fig:Figures.make(figOpts(),pose),rot:0,k:1},65);
    const m=Math.round(10*sc()),x=stk.x,y=stk.y;let b=figureBox();
    if(b.w>dc.width-m*2||b.h>dc.height-m*2){$('ssz').value=Math.floor(65*Math.min((dc.width-m*2)/b.w,(dc.height-m*2)/b.h));b=figureBox()}
    /* center it, hat, wings, tail and all, without hanging off the paper */
    const fit=(v,size,n)=>Math.max(size/2+m,Math.min(v,n-size/2-m));
    stk.x+=fit(x,b.w,dc.width)-(b.x+b.w/2);stk.y+=fit(y,b.h,dc.height)-(b.y+b.h/2);overlay();
  }
  $('fadd').addEventListener('click',()=>addFigure('Standing'));
  for(const id of['fst','fha','fou','fpa'])$(id).addEventListener('change',()=>{syncFigureMenus();
    if(placingFigure()){const was=stk.fig.style;Object.assign(stk.fig,figOpts());if(Figures.posesFor(was).join()!==Figures.posesFor(stk.fig.style).join())Figures.setPose(stk.fig,'Standing');overlay()}});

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
    const room=wide?Math.min(dc.width*.94,W*1.6):dc.width*.94; /* on sideways paper, wrap into caption-sized blocks */
    let k=Math.min(letterPx()/WPX,room/longest),maxW,lines;
    for(;;){
    maxW=room/k;lines=[];
    for(const para of t.split('\n')){
      if(!para.trim()){lines.push('');continue}
      let cur='';
      for(const w of para.trim().split(/\s+/)){const tt=cur?cur+' '+w:w;if(m.measureText(tt).width>maxW&&cur){lines.push(cur);cur=w}else cur=tt}
      lines.push(cur);
    }
    if(!wide||k<.05||lines.length*1.2*WPX*k<=W*.92)break;k*=.92; /* sideways paper can't get taller, so shrink to fit */
    }
    const lh=WPX*1.2,pad=WPX,textW=Math.max(maxW,...lines.map(l=>m.measureText(l).width));
    const c=document.createElement('canvas');c.width=Math.ceil(textW+pad*2);c.height=Math.ceil(lines.length*lh+pad*2);
    const x=c.getContext('2d',{willReadFrequently:true});x.font=font;x.fillStyle='#000';x.textBaseline='middle';x.textAlign=al;
    const ax=al==='left'?pad:al==='right'?pad+textW:pad+textW/2;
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
  function fitWords(){const h=stk.img.height*stk.img.k;if(!wide&&h+40>dc.height)size(dc.width,Math.ceil(h+40),'copy');
    stk.y=Math.max(h/2+12,Math.min(stk.y,dc.height-h/2-12))}
  async function refreshWords(){if(!(stk&&stk.kind==='words'))return;const c=await wordsImage();if(c&&stk&&stk.kind==='words'){stk.img=c;fitWords();overlay()}}
  $('dta').addEventListener('click',async()=>{if(stk&&stk.kind!=='words'&&$('dt').value.trim())stampItem(); /* before Size changes */
    $('ssz').value=Math.max(8,Math.min(100,+store.get('wsz',35)));const c=await wordsImage();if(!c){$('dt').focus();return}
    openPlacing({img:c,kind:'words'},$('ssz').value);fitWords();overlay()});
  for(const id of['dt','dtf','dal'])$(id).addEventListener('input',refreshWords);
  $('ssz').addEventListener('input',()=>{if(stk&&stk.kind==='words'){store.set('wsz',$('ssz').value);refreshWords()}});

  /* ----- stickers from Iconify (fetched in batches, with mirrors) ----- */
  const HOSTS=['https://api.iconify.design/','https://api.simplesvg.com/','https://api.unisvg.com/'];
  const COLORFUL=/^(noto|noto-v1|twemoji|emojione|emojione-v1|fxemoji|fluent-emoji|fluent-emoji-flat|fluent-color|logos|flag|flagpack|circle-flags|cif|vscode-icons|skill-icons|devicon|devicon-plain|openmoji|streamline-emojis|token|token-branded|unjs|meteocons|marketeq|flat-color-icons|icon-park|catppuccin|material-icon-theme|arcticons)$/;
  const ICONS=new Map();
  function svgFor(id,color,px){const d=ICONS.get(id);if(!d)return null;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+d.left+' '+d.top+' '+d.width+' '+d.height+'" width="'+px+'" height="'+Math.round(px*d.height/d.width)+'" style="color:'+color+'">'+d.body.replace(/currentColor/g,color)+'</svg>'}
  /* Some icons are little animations that start out invisible, and a canvas only sees that first
     moment. Skip to the finished picture: apply where each animation ends, then remove it. */
  function settle(body){
    if(!/<(animate|set)/i.test(body))return body;
    const doc=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">'+body+'</svg>','image/svg+xml');
    if(doc.querySelector('parsererror'))return body;
    for(const a of [...doc.querySelectorAll('animate,set,animateTransform,animateMotion')]){
      const el=a.parentNode,at=a.getAttribute('attributeName'),vals=(a.getAttribute('values')||a.getAttribute('to')||'').split(';').map(v=>v.trim()).filter(Boolean);
      if(at&&vals.length){const loops=a.getAttribute('repeatCount')==='indefinite',num=vals.map(Number);
        if(/opacity$/.test(at)&&loops)el.setAttribute(at,Math.max(...num));
        else if(at==='stroke-dashoffset'&&loops)el.setAttribute(at,num.reduce((m,v)=>Math.abs(v)<Math.abs(m)?v:m));
        else if(a.getAttribute('fill')==='freeze'&&!loops)el.setAttribute(at,a.localName==='animateTransform'?(a.getAttribute('type')||'translate')+'('+vals[vals.length-1]+')':vals[vals.length-1])}
      a.remove()}
    return new XMLSerializer().serializeToString(doc.documentElement).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
  }
  const svgURL=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  async function loadSet(pre,names){
    const j=await getJSON(encodeURIComponent(pre)+'.json?icons='+names.map(encodeURIComponent).join(','),HOSTS),icons=j.icons||{},aliases=j.aliases||{};
    for(const n of names){let ic=icons[n],a=aliases[n],hops=0;while(!ic&&a&&hops++<5){ic=icons[a.parent];a=aliases[a.parent]}
      if(ic&&typeof ic.body==='string')ICONS.set(pre+':'+n,{body:settle(ic.body),left:ic.left??j.left??0,top:ic.top??j.top??0,width:ic.width??j.width??16,height:ic.height??j.height??16})}
  }
  /* Get a sticker ready for black-and-white paper. Too-light ones are darkened so they show up,
     and closed outlines get a matching white middle (.inside). Returns null if nothing would print. */
  function prepSticker(im){
    const w=im.naturalWidth||600,h=im.naturalHeight||600,c=newCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);
    const id=x.getImageData(0,0,w,h),d=id.data,n=w*h,v=new Uint8Array(n);let some=0,dark=0,grays=0;const count=new Uint32Array(256);
    for(let i=0;i<n;i++){const a=d[i*4+3];v[i]=255-(255-(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11))*a/255;if(a>40){some++;count[v[i]]++;if(v[i]<128)dark++}}
    if(some<n*.0004)return null;
    if(dark<some*.03){ /* white or very pale: stretch the darkest shade down to black, or use a solid black shape */
      let lo=0,t=0;while(lo<255&&(t+=count[lo])<some*.02)lo++;
      for(let i=0;i<n;i++)if(d[i*4+3]>40){const g=lo>240?0:Math.max(0,255-(255-v[i])*255/(255-lo));d[i*4]=d[i*4+1]=d[i*4+2]=v[i]=g;d[i*4+3]=lo>240?d[i*4+3]:255}
      x.putImageData(id,0,0)}
    /* more mid-gray than smooth edges would explain? look for gray pixels whose neighbors match them */
    for(let y=1;y<h-1;y++)for(let q=1;q<w-1;q++){const i=y*w+q,g=v[i];if(g>40&&g<250&&Math.abs(g-v[i-1])<6&&Math.abs(g-v[i+1])<6&&Math.abs(g-v[i-w])<6&&Math.abs(g-v[i+w])<6)grays++}
    c.tones=grays>n*.002;
    /* flood in from the edges; clear areas the flood can't reach are inside the outline */
    const seen=new Uint8Array(n),st=[],go=i=>{if(!seen[i]&&d[i*4+3]<128){seen[i]=1;st.push(i)}};
    for(let q=0;q<w;q++){go(q);go(n-w+q)}for(let y=0;y<h;y++){go(y*w);go(y*w+w-1)}
    while(st.length){const i=st.pop(),q=i%w;if(q)go(i-1);if(q<w-1)go(i+1);if(i>=w)go(i-w);if(i<n-w)go(i+w)}
    const o=newCanvas(w,h),ox=o.getContext('2d'),od=ox.createImageData(w,h);let any=0;
    for(let i=0;i<n;i++)if(!seen[i]){if(d[i*4+3]<128)any++;od.data[i*4]=od.data[i*4+1]=od.data[i*4+2]=od.data[i*4+3]=255}
    if(any){ox.putImageData(od,0,0);c.inside=o}
    return c;
  }
  function pickSticker(id){const svg=svgFor(id,'#000000',600);if(!svg)return;const sorry='That sticker can\u2019t be printed. Try another.';
    const im=new Image();im.onload=()=>{let c=null;try{c=prepSticker(im)}catch(e){}
      if(!c){$('smsg').textContent=sorry;return}
      openPlacing({img:c,kind:'sticker'},45);$('smsg').textContent='Drag the sticker on the paper, then tap \u201cStamp it\u201d.'};
    im.onerror=()=>{$('smsg').textContent=sorry};im.src=svgURL(svg)}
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
  for(const w of['speech bubble','star','heart','snowflake','christmas tree','gift','cat','dog','dragon','unicorn','dinosaur','rocket','robot','crown','sword','dice','castle','flower','sun','moon','ghost','planet','spaceship','astronaut','alien','wizard','fairy','elf'])
    $('chips').appendChild(chip(w,()=>{$('sq').value=w;searchStickers(w)}));
  $('skf').addEventListener('submit',e=>{e.preventDefault();$('sq').blur();searchStickers($('sq').value)});

  /* the finished page on white paper; sideways drawings are turned so they run along the roll */
  function page(turn){
    const o=turn&&wide?newCanvas(dc.height,dc.width):newCanvas(dc.width,dc.height),x=o.getContext('2d',{willReadFrequently:true});
    x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height);if(turn&&wide){x.translate(o.width,0);x.rotate(Math.PI/2)}x.drawImage(dc,0,0);return o;
  }
  /* on wider screens the paper stays in view while you scroll through the tools; if it is taller
     than the screen it scrolls just far enough to show its end */
  if(window.ResizeObserver){const p=$('draw').querySelector('.pw'),f=()=>p.style.setProperty('--stick',Math.min(12,innerHeight-p.offsetHeight-12)+'px');new ResizeObserver(f).observe(p);addEventListener('resize',f)}

  registerTab('draw',{
    /* anything still being placed is stamped first, so what you see is what prints */
    get canvas(){stampItem();return page(false)},get printCanvas(){stampItem();return page(true)},
    render(){},resize(nw,ow){const k=nw/ow;if(stk){stk.x*=k;stk.y*=k}size(wide?Math.round(dc.width*k):nw,wide?nw:Math.round(dc.height*k),'scale')}});
  return{
    init(){size(W,startLen());syncFigureMenus()},
    loadPicture(c){endPlacing();snap();wide=false;showWide();size(W,c.height);dx.drawImage(c,0,0);setMode('pen')}
  };
})();
