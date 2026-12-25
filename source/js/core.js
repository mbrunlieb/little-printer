/* Shared helpers used by every tab. Loaded before the other scripts. */
'use strict';
const $=id=>document.getElementById(id);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rnd=n=>Math.floor(Math.random()*n);
const ri=(a,b)=>a+rnd(b-a+1);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const errMsg=e=>e==null?'unknown error':(e.message||e.name||String(e));

/* Settings saved in this browser. Keys match earlier versions so saved settings carry over. */
const store={
  key:k=>'lp-'+(k==='sf'?'sf2':k),
  get(k,d){try{const v=localStorage.getItem(this.key(k));return v==null?d:v}catch(e){return d}},
  set(k,v){try{localStorage.setItem(this.key(k),v)}catch(e){}}
};
/* Remember each listed field. Checkboxes default to their HTML "checked" state. */
function persist(ids){
  for(const id of ids){const e=$(id);if(!e)continue;
    if(e.type==='checkbox'){e.checked=store.get(id,e.defaultChecked?'1':'0')==='1';e.addEventListener('change',()=>store.set(id,e.checked?'1':'0'))}
    else{e.value=store.get(id,e.value);
      if(e.tagName==='SELECT'&&!e.value)e.selectedIndex=Math.max(0,[...e.options].findIndex(o=>o.defaultSelected));
      e.addEventListener(e.tagName==='SELECT'?'change':'input',()=>store.set(id,e.value))}}
}

/* Paper width in printer dots (384 = 58 mm). Drawing sizes are written for 384 and scaled. */
let W=384;
const sc=()=>W/384;

/* Status pill and connection log */
function status(msg,cls=''){$('st').textContent=msg;$('st').className=cls}
function log(m){const l=$('log');l.textContent+=new Date().toLocaleTimeString()+'  '+m+'\n';l.scrollTop=l.scrollHeight}

/* Fonts offered in the font menus */
const FONTS=[['Festive','"Mountains of Christmas", cursive'],['Space','Orbitron, sans-serif'],['Storybook','"Uncial Antiqua", serif'],['Clean','"Schibsted Grotesk", sans-serif'],['Classic serif','Georgia, serif'],['Typewriter','"Special Elite", monospace'],['Handwritten','Caveat, cursive'],['Pixel','"Press Start 2P", monospace']];
const PF='"Schibsted Grotesk", system-ui, sans-serif';
function fillFontMenus(){for(const s of document.querySelectorAll('select.fonts, #dtf')){s.textContent='';for(const [n,v] of FONTS){const o=document.createElement('option');o.value=v;o.textContent=n;s.appendChild(o)}}}

/* A "sheet" is a canvas we lay out a printable page on. */
function sheet(cv){
  const x=cv.getContext('2d',{willReadFrequently:true});
  return{cv,x,
    font(px,wt=700,fam=PF){x.font=wt+' '+Math.round(px)+'px '+fam},
    wrap(text,max,px,wt,fam){this.font(px,wt,fam);const out=[];let cur='';
      for(const w of String(text).split(/\s+/).filter(Boolean)){const t=cur?cur+' '+w:w;if(x.measureText(t).width>max&&cur){out.push(cur);cur=w}else cur=t}
      if(cur)out.push(cur);return out},
    start(h,w=W){cv.width=w;cv.height=Math.max(40,Math.ceil(h));x.setLineDash([]);x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#000';x.strokeStyle='#000';x.textAlign='center';x.textBaseline='middle'},
    line(x1,y1,x2,y2,w,dash){x.lineWidth=w;x.setLineDash(dash||[]);x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke();x.setLineDash([])},
    placeholder(text){this.start(W*.5);x.fillStyle='#999';this.font(18*sc(),600);x.fillText(text,W/2,cv.height/2);x.fillStyle='#000'},
    /* numbered steps with black circles: used by game rules and recipes */
    steps(list,y,px){const s=sc(),pad=16*s,num=22*s;
      for(const [i,lines] of list.entries()){x.beginPath();x.arc(pad+num/2,y+num/2,num/2,0,Math.PI*2);x.fill();
        x.fillStyle='#fff';x.textAlign='center';this.font(num*.58,800);x.fillText(String(i+1),pad+num/2,y+num/2+s);x.fillStyle='#000';
        x.textAlign='left';this.font(px,500);lines.forEach((l,j)=>x.fillText(l,pad+num+8*s,y+px*.7+j*px*1.35));
        y+=Math.max(num,lines.length*px*1.35)+10*s}
      return y},
    stepsHeight(list,px){const s=sc();return list.reduce((h,l)=>h+Math.max(22*s,l.length*px*1.35)+10*s,0)},
    stepWrap(t,px){return this.wrap(t,W-32*sc()-30*sc(),px,500)}
  };
}

/* Turn part of a canvas into pure black and white dots for thermal paper. */
function toInk(ctx,x0,y0,w,h,{mode='dither',brightness=0,contrast=0,threshold=128}={}){
  const id=ctx.getImageData(x0,y0,w,h),d=id.data,n=w*h,g=new Float32Array(n),o=new Uint8Array(n);
  const cf=259*(contrast+255)/(255*(259-contrast));
  for(let i=0;i<n;i++)g[i]=(.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2]-128)*cf+128+brightness;
  if(mode==='sketch'){const lim=(260-threshold)*1.4;
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;
      const gx=-g[i-w-1]-2*g[i-1]-g[i+w-1]+g[i-w+1]+2*g[i+1]+g[i+w+1],gy=-g[i-w-1]-2*g[i-w]-g[i-w+1]+g[i+w-1]+2*g[i+w]+g[i+w+1];
      o[i]=Math.hypot(gx,gy)>lim?1:0}}
  else if(mode==='dither'){
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,v=g[i],nv=v<threshold?0:255,e=v-nv;o[i]=nv?0:1;
      if(x+1<w)g[i+1]+=e*7/16;if(y+1<h){if(x>0)g[i+w-1]+=e*3/16;g[i+w]+=e*5/16;if(x+1<w)g[i+w+1]+=e/16}}}
  else for(let i=0;i<n;i++)o[i]=g[i]<threshold?1:0;
  for(let i=0;i<n;i++){const v=o[i]?0:255;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}
  ctx.putImageData(id,x0,y0);
}

/* A tappable result row with a bold title and a smaller second line */
function resultButton(title,sub,fn){
  const b=document.createElement('button');b.type='button';
  const t=document.createElement('strong');t.textContent=title;b.appendChild(t);
  if(sub){const s=document.createElement('span');s.textContent=sub;b.appendChild(s)}
  b.addEventListener('click',fn);return b;
}
function chip(label,fn){const b=document.createElement('button');b.type='button';b.className='small';b.textContent=label;b.addEventListener('click',()=>fn(b));return b}

/* Black and white patterns, used by the pattern brushes and for figures' clothes: id, name, tile width, tile height, painter */
const PATTERNS=[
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
function patternTile(id,k){const B=PATTERNS.find(b=>b[0]===id),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(B[2]*k));c.height=Math.max(1,Math.round(B[3]*k));const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';x.strokeStyle='#000';x.scale(c.width/B[2],c.height/B[3]);B[4](x,B[2]);
  /* keep tiles pure black and white so they print crisply */
  const d=x.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4){const v=d.data[i]<140?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);return c}

/* "Are you sure?" window. Resolves to true only when the yes button is pressed; tapping outside, Escape and No all mean no. */
function askSure(question,yes){
  const d=$('ask');if(!d.showModal)return Promise.resolve(confirm(question)); /* very old browsers */
  if(d.open)return Promise.resolve(false);
  $('askq').textContent=question;$('askyes').textContent=yes;
  return new Promise(done=>{let sure=false;
    $('askyes').onclick=()=>{sure=true;d.close()};$('askno').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};
    d.onclose=()=>done(sure);d.showModal()});
}

/* Fetch JSON, trying each base address in turn (for services with mirrors) */
async function getJSON(path,bases=['']){
  let last;for(const b of bases){try{const r=await fetch(b+path);if(r.ok)return await r.json();last=new Error('HTTP '+r.status)}catch(e){last=e}}
  throw last;
}

/* Tabs register here so printing, saving and width changes work the same everywhere */
const TABS={};
function registerTab(name,t){TABS[name]=t}
