/* Posable figures for the Draw tab: people (kids, castle folk, space heroes) and creatures (wolf, dragon).
   A figure is a skeleton of bones with fixed lengths. Each bone stores its absolute angle
   (degrees, 0 = right, 90 = down). Positions are worked out from the hip outward. */
const Figures=(()=>{
  const L={torso:62,head:22,upper:32,fore:30,thigh:44,shin:42},SH=.86,SW=13,HW=6,HR=18,OL=2.4,TALL=192;
  /* ----- rigs -----
     TURN: joints that swing around a parent (everything listed under `down` swings along).
     LIMBS: two-bone arms and legs: [root point, elbow/knee, hand/foot, upper length, lower length]. */
  const human=L=>({L,
    turn:{neck:{from:'pelvis',down:['head','rElbow','rHand','lElbow','lHand']},head:{from:'neck',down:[]}},
    limbs:[['rSh','rElbow','rHand',L.upper,L.fore],['lSh','lElbow','lHand',L.upper,L.fore],['rHip','rKnee','rFoot',L.thigh,L.shin],['lHip','lKnee','lFoot',L.thigh,L.shin]],
    dots:['pelvis','neck','head','rElbow','rHand','lElbow','lHand','rKnee','rFoot','lKnee','lFoot'],
    body:[['pelvis','neck',14],['neck','head',20]],tall:TALL
  });
  const HUMAN=human(L),SMALL={elder:human({torso:42,head:20,upper:22,fore:20,thigh:24,shin:23})}; /* small folk have shorter bones, so they stay short next to the others */
  /* Creatures are seen from the side, facing right. The pelvis is the middle of the hips.
     n = near legs, f = far legs; F = front, H = hind. */
  function beast(o){
    const legs=['nF','fF','nH','fH'].flatMap(k=>[k+'Knee',k+'Foot']),front=legs.slice(0,4),neck=o.neck.map((_,i)=>'neck'+(i||'')),tail=o.tail.map((_,i)=>'tail'+i),wing=o.wing?['wing0','wing1']:[];
    const turn={chest:{from:'pelvis',len:o.back,down:[...neck,'head',...front,...wing]}};
    neck.forEach((n,i)=>turn[n]={from:i?neck[i-1]:'chest',len:o.neck[i],down:[...neck.slice(i+1),'head']});
    turn.head={from:neck[neck.length-1],len:o.head,down:[]};
    tail.forEach((n,i)=>turn[n]={from:i?tail[i-1]:'pelvis',len:o.tail[i],down:tail.slice(i+1)});
    const limbs=['nF','fF','nH','fH'].map(k=>[k,k+'Knee',k+'Foot',o.leg[0],o.leg[1]]);
    if(o.wing)limbs.push(['wing','wing0','wing1',o.wing[0],o.wing[1]]);
    return{creature:true,turn,limbs,neck,tail,dots:['pelvis',...Object.keys(turn),...legs,...wing],
      body:[['pelvis','chest',18],...neck.map((n,i)=>[turn[n].from,n,12]),[neck[neck.length-1],'head',12],...tail.map(n=>[turn[n].from,n,8])],tall:o.tall};
  }
  const RIGS={wolf:beast({back:62,neck:[27],head:27,tail:[26,26],leg:[27,28],tall:176}),
    dragon:beast({back:58,neck:[30,28],head:28,tail:[36,34,32],leg:[24,24],wing:[48,56],tall:205})};
  const rigOf=st=>RIGS[st]||SMALL[st]||HUMAN,isCreature=st=>!!RIGS[st];
  const stand={rKnee:97,rFoot:92,lKnee:83,lFoot:88};
  const POSES={
    'Standing':{neck:-90,head:-90,rElbow:105,rHand:95,lElbow:75,lHand:85,...stand},
    'Waving':{neck:-90,head:-96,rElbow:-150,rHand:-100,lElbow:75,lHand:85,...stand},
    'Cheering':{neck:-90,head:-90,rElbow:-125,rHand:-110,lElbow:-55,lHand:-70,rKnee:102,rFoot:96,lKnee:78,lFoot:84},
    'Hands on hips':{neck:-90,head:-90,rElbow:145,rHand:35,lElbow:35,lHand:145,rKnee:102,rFoot:96,lKnee:78,lFoot:84},
    'Running':{neck:-78,head:-82,rElbow:135,rHand:65,lElbow:45,lHand:-35,rKnee:140,rFoot:100,lKnee:45,lFoot:120},
    'Jumping':{neck:-90,head:-90,rElbow:-140,rHand:-140,lElbow:-40,lHand:-40,rKnee:125,rFoot:125,lKnee:55,lFoot:55},
    'Sitting':{neck:-90,head:-90,rElbow:100,rHand:40,lElbow:80,lHand:20,rKnee:5,rFoot:90,lKnee:-5,lFoot:85},
    'Dancing':{neck:-95,head:-100,rElbow:-150,rHand:-50,lElbow:30,lHand:-25,rKnee:100,rFoot:95,lKnee:40,lFoot:125},
    'Thinking':{neck:-90,head:-82,rElbow:110,rHand:10,lElbow:120,lHand:-75,...stand}
  };
  const legs=(a,b,c,d,e,f,g,h)=>({nFKnee:a,nFFoot:b,fFKnee:c,fFFoot:d,nHKnee:e,nHFoot:f,fHKnee:g,fHFoot:h});
  const allFours=legs(96,90,78,84,62,112,84,120);
  const BEASTPOSES={
    wolf:{
      'Standing':{chest:-3,neck:-48,head:14,tail0:150,tail1:118,...allFours},
      'Howling':{chest:-8,neck:-68,head:-62,tail0:140,tail1:112,...allFours},
      'Running':{chest:-4,neck:-28,head:8,tail0:186,tail1:172,...legs(25,40,50,62,125,160,105,150)},
      'Sitting':{chest:-52,neck:-62,head:8,tail0:172,tail1:190,...legs(84,88,72,84,8,150,20,150)},
      'Pouncing':{chest:-28,neck:-32,head:12,tail0:160,tail1:140,...legs(-12,20,8,38,112,140,95,132)},
      'Sniffing':{chest:6,neck:22,head:42,tail0:165,tail1:140,...legs(112,74,92,70,62,112,84,120)}
    },
    dragon:{
      'Standing':{chest:-6,neck:-62,neck1:-52,head:12,tail0:158,tail1:172,tail2:205,wing0:-112,wing1:-142,...allFours},
      'Flying':{chest:-8,neck:-28,neck1:-20,head:12,tail0:172,tail1:190,tail2:172,wing0:-82,wing1:-128,...legs(70,150,58,140,118,168,104,158)},
      'Roaring':{chest:-30,neck:-62,neck1:-22,head:-16,tail0:150,tail1:178,tail2:205,wing0:-104,wing1:-128,...legs(20,70,-4,46,62,112,84,120)},
      'Walking':{chest:-4,neck:-52,neck1:-40,head:14,tail0:164,tail1:186,tail2:168,wing0:-138,wing1:-166,...legs(66,84,108,112,82,128,52,92)},
      'Sitting':{chest:-58,neck:-72,neck1:-40,head:12,tail0:170,tail1:184,tail2:215,wing0:-150,wing1:-170,...legs(84,88,70,84,8,150,20,150)}
    }
  };
  const posesOf=st=>BEASTPOSES[st]||POSES;
  const rad=a=>a*Math.PI/180,deg=r=>r*180/Math.PI;
  const dir=a=>[Math.cos(rad(a)),Math.sin(rad(a))];
  const add=(p,a,l)=>{const d=dir(a);return[p[0]+d[0]*l,p[1]+d[1]*l]};
  const ang=(p,q)=>deg(Math.atan2(q[1]-p[1],q[0]-p[0]));
  const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];

  function beastJoints(f){
    const a=f.a,R=RIGS[f.style],P={pelvis:[0,0]};
    for(const [id,b] of Object.entries(R.turn))P[id]=add(P[b.from],a[id],b.len);
    const d=dir(a.chest),dn=[-d[1],d[0]];P.d=d;P.dn=dn; /* along the back, and toward the belly */
    const at=(p,x,y)=>[p[0]+d[0]*x+dn[0]*y,p[1]+d[1]*x+dn[1]*y];
    P.nF=at(P.chest,-3,6);P.fF=at(P.chest,5,5);P.nH=at(P.pelvis,-2,4);P.fH=at(P.pelvis,6,4);P.wing=at(P.chest,-12,-10);
    for(const [r,m,e,A,B] of R.limbs){P[m]=add(P[r],a[m],A);P[e]=add(P[m],a[e],B)}
    return P;
  }
  function joints(f){
    if(isCreature(f.style))return beastJoints(f);
    const L=rigOf(f.style).L,a=f.a,d=dir(a.neck),pp=[-d[1],d[0]],P={pelvis:[0,0]};
    P.neck=add(P.pelvis,a.neck,L.torso);P.head=add(P.neck,a.head,L.head);
    const sh=[d[0]*L.torso*SH,d[1]*L.torso*SH];P.sh=sh;
    P.rSh=[sh[0]-pp[0]*SW,sh[1]-pp[1]*SW];P.lSh=[sh[0]+pp[0]*SW,sh[1]+pp[1]*SW];
    P.rHip=[-pp[0]*HW,-pp[1]*HW];P.lHip=[pp[0]*HW,pp[1]*HW];
    for(const s of'rl'){P[s+'Elbow']=add(P[s+'Sh'],a[s+'Elbow'],L.upper);P[s+'Hand']=add(P[s+'Elbow'],a[s+'Hand'],L.fore);
      P[s+'Knee']=add(P[s+'Hip'],a[s+'Knee'],L.thigh);P[s+'Foot']=add(P[s+'Knee'],a[s+'Foot'],L.shin)}
    P.d=d;P.pp=pp;return P;
  }

  /* moving between the screen and the figure's own coordinates (it can be moved, scaled, turned, flipped) */
  function toCanvas(s,p){const fx=s.flip?-1:1,x=p[0]*s.k*fx,y=p[1]*s.k,r=rad(s.rot);return[s.x+x*Math.cos(r)-y*Math.sin(r),s.y+x*Math.sin(r)+y*Math.cos(r)]}
  function toLocal(s,c){const r=-rad(s.rot),dx=c[0]-s.x,dy=c[1]-s.y,fx=s.flip?-1:1;return[(dx*Math.cos(r)-dy*Math.sin(r))/(s.k*fx),(dx*Math.sin(r)+dy*Math.cos(r))/s.k]}

  /* two-bone reach: put the hand (or foot) at the target and let the elbow (or knee) bend naturally */
  function reach(f,P,s,m,e,A,B,t){
    const S=P[s],dx=t[0]-S[0],dy=t[1]-S[1];let d=Math.hypot(dx,dy);d=Math.min(A+B-.01,Math.max(Math.abs(A-B)+.01,d));
    const base=Math.atan2(dy,dx),cur=Math.atan2(P[e][1]-S[1],P[e][0]-S[0]),side=Math.sin(rad(f.a[m])-cur)>=0?1:-1;
    const u=base+side*Math.acos((A*A+d*d-B*B)/(2*A*d)),E=[S[0]+A*Math.cos(u),S[1]+A*Math.sin(u)];
    f.a[m]=deg(u);f.a[e]=ang(E,t);
  }
  /* pushing an elbow or knee bends it: the joint goes where you drag it,
     and the hand or foot stays as close to where it was as it can */
  function bend(a,P,root,mid,end,len,t){
    const up=ang(P[root],t),E=add(P[root],up,len);a[mid]=up;
    if(Math.hypot(P[end][0]-E[0],P[end][1]-E[1])>1)a[end]=ang(E,P[end]);
  }
  function drag(s,j,c){
    if(j==='pelvis'){s.x=c[0]-s.grab[0];s.y=c[1]-s.grab[1];return}
    const f=s.fig,a=f.a,P=joints(f),t=toLocal(s,c);
    const R=rigOf(f.style),T=R.turn[j];
    if(T){const n=ang(P[T.from],t),dl=n-a[j];a[j]=n;for(const k of T.down)a[k]+=dl;return}
    for(const [r,m,e,A,B] of R.limbs){if(j===m)bend(a,P,r,m,e,A,t);else if(j===e)reach(f,P,r,m,e,A,B,t)}
  }
  /* which dot (or the body) is under a finger at canvas point c; r is the touch radius in canvas pixels */
  function hit(s,c,r){
    const P=joints(s.fig),R=rigOf(s.fig.style);let best=null,bd=r;
    for(const j of R.dots){const q=toCanvas(s,P[j]),dd=Math.hypot(q[0]-c[0],q[1]-c[1]);if(dd<bd){bd=dd;best=j}}
    if(best){if(best==='pelvis')s.grab=[c[0]-s.x,c[1]-s.y];return best}
    const t=toLocal(s,c),segs=[...R.body.map(([p,q,w])=>[P[p],P[q],w]),...R.limbs.flatMap(([r,m,e])=>[[P[r],P[m],10],[P[m],P[e],10]])];
    const near=([p,q])=>{const vx=q[0]-p[0],vy=q[1]-p[1],w=Math.max(0,Math.min(1,((t[0]-p[0])*vx+(t[1]-p[1])*vy)/(vx*vx+vy*vy)));return Math.hypot(p[0]+vx*w-t[0],p[1]+vy*w-t[1])};
    if(segs.some(sg=>near(sg)<sg[2]+6)){s.grab=[c[0]-s.x,c[1]-s.y];return'pelvis'}
    return null;
  }

  /* ---------- drawing tools ---------- */
  /* Clothes patterns are lined up with the paper's own dots, never scaled or tilted with the figure,
     so they print as crisply as the pattern brushes do. */
  const tiles={};
  function fillFor(c,s,id){
    if(id==='plain')return'#fff';if(id==='ink')return'#000';
    const k=Math.max(1,Math.round(s.k*.75)),key=id+k,p=c.createPattern(tiles[key]||(tiles[key]=patternTile(id,k)),'repeat');
    try{const m=c.getTransform();p.setTransform(m.inverse().multiply(new DOMMatrix([1,0,0,1,Math.round(m.e),Math.round(m.f)])))}catch(e){}
    return p;
  }
  function path(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))c.lineTo(p[0],p[1])}
  function limb(c,pts,w,fill,edge='#000'){c.lineCap='round';c.lineJoin='round';path(c,pts);c.strokeStyle=edge;c.lineWidth=w+OL*2;c.stroke();path(c,pts);c.strokeStyle=fill;c.lineWidth=w;c.stroke()}
  function blob(c,p,r,fill,outline=true,edge='#000'){c.beginPath();c.arc(p[0],p[1],r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(outline){c.lineWidth=OL;c.strokeStyle=edge;c.stroke()}}
  function ink(c,fill,edge='#000'){c.fillStyle=fill;c.fill();c.lineWidth=OL;c.strokeStyle=edge;c.lineJoin='round';c.stroke()}
  function poly(c,pts,fill,edge){path(c,pts);c.closePath();ink(c,fill,edge)}
  function line(c,pts,w=OL,col='#000'){path(c,pts);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.stroke()}
  const off=(p,d,a,pp,b)=>[p[0]+d[0]*a+pp[0]*b,p[1]+d[1]*a+pp[1]*b];

  /* Shapes that melt into one: every part is drawn fat in black, then again in the fill color on top.
     A part is a function that adds its shape, grown by g. */
  function union(c,parts,fill){for(const g of[OL,0]){c.fillStyle=c.strokeStyle=g?'#000':fill;c.lineJoin='round';for(const p of parts)p(c,g)}}
  const round=(p,r)=>(c,g)=>{c.beginPath();c.arc(p[0],p[1],r+g,0,Math.PI*2);c.fill()};
  const shape=pts=>(c,g)=>{path(c,pts);c.closePath();c.fill();if(g){c.lineWidth=g*2;c.stroke()}};
  const taper=(p,q,r1,r2)=>(c,g)=>{const a=Math.atan2(q[1]-p[1],q[0]-p[0]);c.beginPath();c.arc(p[0],p[1],r1+g,a+Math.PI/2,a+Math.PI*1.5);c.arc(q[0],q[1],r2+g,a-Math.PI/2,a+Math.PI/2);c.closePath();c.fill()};
  /* a smooth curve through the points: [x, y, radius, direction x, direction y] at each step */
  function curve(pts,radii,n=7){
    const out=[],g=i=>pts[Math.max(0,Math.min(pts.length-1,i))];
    for(let i=0;i<pts.length-1;i++)for(let k=0;k<=n;k++){if(k===n&&i<pts.length-2)break;
      const t=k/n,[a,b,c,d]=[g(i-1),g(i),g(i+1),g(i+2)],f=m=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t);
      out.push([f(0),f(1),radii[i]+(radii[i+1]-radii[i])*t])}
    out.forEach((p,i)=>{const a=out[Math.max(0,i-1)],b=out[Math.min(out.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;p[3]=(b[0]-a[0])/l;p[4]=(b[1]-a[1])/l});
    return out;
  }
  const tube=cv=>cv.slice(1).map((p,i)=>taper(cv[i],p,cv[i][2],p[2]));
  /* pointed tufts along the sides of a curve; side 1, -1 or 0 for both */
  function tufts(cv,len,side=0,step=2){
    const out=[];cv.forEach((p,i)=>{if(i%step)return;for(const s of side?[side]:[1,-1]){const nx=-p[4]*s,ny=p[3]*s,r=p[2],b=r-3;
      out.push(shape([[p[0]+nx*b-p[3]*5,p[1]+ny*b-p[4]*5],[p[0]+nx*(r+len)+p[3]*len*1.3,p[1]+ny*(r+len)+p[4]*len*1.3],[p[0]+nx*b+p[3]*5,p[1]+ny*b+p[4]*5]]))}});return out;
  }
  /* short hair strokes scattered inside a curve (always in the same places, so they don't flicker) */
  function hairs(c,cv){cv.forEach((p,i)=>{if(i%2===0)return;for(const o of[-.55,.05,.6]){const w=o+((i*7)%5-2)*.07,x=p[0]-p[4]*p[2]*w,y=p[1]+p[3]*p[2]*w;line(c,[[x,y],[x+p[3]*5-p[4]*w*2,y+p[4]*5+p[3]*w*2]],1.4)}})}

  /* ---------- people ---------- */
  /* What each character wears. main = the piece the pattern menu changes, and its usual pattern. */
  const OUTFITS={
    dress:{main:'dots',torso:'main',skirt:'short',sleeve:'puff'},
    gown:{main:'hearts',torso:'ink',skirt:'ball',sleeve:'puff',trim:true},
    tutu:{main:'ink',torso:'main',skirt:'tutu'},
    shirt:{main:'stripes',torso:'main',sleeve:'short',legs:'diag'},
    shorts:{main:'waves',torso:'main',sleeve:'short',shorts:'ink'},
    overalls:{main:'light',torso:'plain',sleeve:'short',sleeveFill:'plain',legs:'main',bib:true},
    cape:{main:'ink',cape:'main',belt:true},
    wizard:{main:'stars',torso:'main',skirt:'robe',sleeve:'wide',belt:true,hat:'wizard'},
    astro:{main:'plain',torso:'main',legs:'main',sleeve:'suit',boots:'plain',suit:true,hat:'bubble'}
  };
  const LOOKS={
    hero:{main:'plain',torso:'main',skirt:'tunic',sleeve:'wide',boots:'light',wrap:true,belt:true,hair:'shaggy'},
    lord:{main:'ink',torso:'ink',legs:'ink',sleeve:'full',sleeveFill:'ink',cape:'main',skirt:'tunic',skirtFill:'ink',belt:true,panel:true,gloves:true,edge:'#fff',hat:'dark'},
    pilot:{main:'ink',torso:'plain',legs:'shade',sleeve:'full',sleeveFill:'plain',boots:'ink',vest:true,holster:true,hair:'tousled',smirk:true},
    hermit:{main:'shade',torso:'plain',skirt:'robe',skirtFill:'plain',sleeve:'wide',cape:'main',wrap:true,belt:true,cloak:true,hood:true,hair:'none',goatee:true},
    leader:{main:'plain',torso:'main',skirt:'robe',drape:true,folds:true,shoes:'light',silver:true,hair:'updo'},
    trooper:{main:'plain',torso:'ink',legs:'ink',sleeve:'full',sleeveFill:'ink',gloves:true,plates:true,hat:'trooper'},
    elder:{main:'light',torso:'main',skirt:'robe',sleeve:'wide',wrap:true,belt:true,cane:true,hat:'elder'},
    king:{main:'diag',torso:'main',skirt:'robe',sleeve:'wide',cape:'ink',fur:true,belt:true,hat:'crown',hair:'none',beard:true},
    queen:{main:'dots',torso:'main',skirt:'ball',sleeve:'wide',cape:'ink',fur:true,trim:true,hat:'crown',hair:'bun'},
    prince:{main:'checkers',torso:'main',skirt:'tunic',sleeve:'puff',legs:'light',cape:'ink',boots:'ink',belt:true,hat:'circlet',hair:'short'},
    princess:{main:'stars',torso:'plain',skirt:'ball',sleeve:'wide',sleeveFill:'plain',sash:true,trim:true,hat:'cone',hair:'long'},
    knight:{main:'vstripes',torso:'main',skirt:'tunic',armor:true,belt:true,hat:'helm'}
  };

  /* the way a long skirt or cape hangs: down from the hips, swinging toward the feet */
  function hang(P){
    const m=mix(P.rFoot,P.lFoot,.5),x=m[0]*.8-P.d[0]*22,y=m[1]*.8-P.d[1]*22,l=Math.hypot(x,y)||1,u=[x/l,y/l],v=[u[1],-u[0]];
    return{u,v,len:Math.max(46,Math.min(86,Math.hypot(...m))),spread:Math.abs((P.lFoot[0]-P.rFoot[0])*v[0]+(P.lFoot[1]-P.rFoot[1])*v[1])/2};
  }
  function skirt(c,P,kind,fill,o,edge){
    const {d,pp}=P,h=hang(P),up=[0,0];
    if(kind==='short'){poly(c,[off(up,d,22,pp,-12),off(up,d,22,pp,12),off(up,d,-28,pp,31),off(up,d,-28,pp,-31)],fill);return}
    if(kind==='tunic'){poly(c,[off(up,d,14,pp,-14),off(up,d,14,pp,14),off(up,d,-24,pp,20),off(up,d,-24,pp,-20)],fill,edge);return}
    if(kind==='tutu'){ /* three stiff ruffles */
      for(const [y,w] of[[-13,40],[-6,37],[1,32]]){const n=8;c.beginPath();c.moveTo(...off(up,d,12,pp,-10));c.lineTo(...off(up,d,y,pp,-w));
        for(let i=0;i<n;i++){const a=-w+2*w*(i+.5)/n,b=-w+2*w*(i+1)/n;c.quadraticCurveTo(...off(up,d,y-9,pp,a),...off(up,d,y,pp,b))}
        c.lineTo(...off(up,d,12,pp,10));c.closePath();ink(c,'#fff')}
      return}
    const ball=kind==='ball',len=h.len+(ball?4:0),w=Math.max(ball?46:27,h.spread+(ball?12:9)),A=off(up,d,20,pp,-12),B=off(up,d,20,pp,12),at=(a,b)=>off(up,h.u,a,h.v,b),n=ball?7:4;
    c.beginPath();c.moveTo(...A);c.bezierCurveTo(...at(ball?-4:8,ball?-w*.8:-16),...at(len*.5,-w*.96),...at(len,-w));
    for(let i=0;i<n;i++){const a=-w+2*w*(i+.5)/n,b=-w+2*w*(i+1)/n,sag=x=>(ball?7:3)*(1-(x/w)**2);c.quadraticCurveTo(...at(len+sag(a)+(ball?8:3),a),...at(len+sag(b),b))}
    c.bezierCurveTo(...at(len*.5,w*.96),...at(ball?-4:8,ball?w*.8:16),...B);c.closePath();ink(c,fill,edge);
    if(o.trim){ /* a white ruffle around the bottom */
      const y=len-13,q=w*.99,m=9;c.beginPath();c.moveTo(...at(y,-q));for(let i=0;i<m;i++){const a=-q+2*q*(i+.5)/m,b=-q+2*q*(i+1)/m;c.quadraticCurveTo(...at(y+7*(1-(a/q)**2)-6,a),...at(y+7*(1-(b/q)**2),b))}
      c.lineTo(...at(len,w));for(let i=n;i>0;i--){const a=-w+2*w*(i-.5)/n,b=-w+2*w*(i-1)/n,sag=x=>7*(1-(x/w)**2);c.quadraticCurveTo(...at(len+sag(a)+8,a),...at(len+sag(b),b))}
      c.closePath();ink(c,'#fff')}
  }
  function capeShape(c,P,fill){
    const {d,pp}=P,h=hang(P),len=h.len-6,w=Math.max(34,h.spread+12),at=(a,b)=>off([0,0],h.u,a,h.v,b);
    c.beginPath();c.moveTo(...off(P.sh,d,3,pp,-15));c.lineTo(...off(P.sh,d,3,pp,15));c.quadraticCurveTo(...at(0,24),...at(len,w));
    c.quadraticCurveTo(...at(len+9,w*.5),...at(len,0));c.quadraticCurveTo(...at(len+9,-w*.5),...at(len,-w));c.quadraticCurveTo(...at(0,-24),...off(P.sh,d,3,pp,-15));c.closePath();ink(c,fill);
  }

  /* a floaty sleeve that falls from the shoulder and elbow almost to the floor */
  function drape(c,P,sd,fill){
    const h=hang(P),z=sd==='l'?1:-1,S=P[sd+'Sh'],E=P[sd+'Elbow'],top=off(S,P.d,4,P.pp,z*3),end=(p,x)=>{const y=(p[0]*h.u[0]+p[1]*h.u[1]),v=p[0]*h.v[0]+p[1]*h.v[1];return off([0,0],h.u,Math.max(y+26,h.len-8),h.v,v+x)};
    const A=end(S,-z*4),B=end(E,z*19),out=off(E,h.u,2,h.v,z*7);
    c.beginPath();c.moveTo(...top);c.quadraticCurveTo(...off(mix(S,E,.5),h.u,-3,h.v,z*7),...out);c.lineTo(...B);
    c.quadraticCurveTo(...off(mix(A,B,.7),h.u,7,h.v,0),...mix(A,B,.45));c.quadraticCurveTo(...off(mix(A,B,.2),h.u,7,h.v,0),...A);c.closePath();ink(c,fill);
    for(const t of[.35,.7])line(c,[off(mix(S,E,.55+t*.45),h.u,16,h.v,0),off(mix(A,B,t),h.u,-6,h.v,0)],1.5);
  }

  function drawHead(c,P,f,o){
    const h=f.a.head,u=dir(h),rv=[-u[1],u[0]],C=P.head,hair=o.hair,hat=o.hat,at=(a,b)=>[C[0]+u[0]*a+rv[0]*b,C[1]+u[1]*a+rv[1]*b];
    const to=(a,b)=>c.lineTo(...at(a,b)),bend=(a,b,x,y)=>c.quadraticCurveTo(...at(a,b),...at(x,y)),start=(a,b)=>{c.beginPath();c.moveTo(...at(a,b))};
    if(hat==='dark'){ /* smooth black helmet that slopes out over the shoulders */
      start(-HR-3,-HR-9);bend(-4,-HR-3,4,-HR);bend(HR+6,-HR+1,HR+6,0);bend(HR+6,HR-1,4,HR);bend(-4,HR+3,-HR-3,HR+9);bend(-HR-9,0,-HR-3,-HR-9);c.closePath();ink(c,'#000','#fff');
      poly(c,[at(4,-12),at(1,-2),at(1,2),at(4,12),at(-3,10),at(-5,3),at(-5,-3),at(-3,-10)],'#fff','#fff');
      for(const b of[-5,0,5])line(c,[at(-11,b*.8),at(-18,b*1.3)],1.8,'#fff');
      line(c,[at(8,0),at(HR+3,0)],1.5,'#fff');return}
    if(hat==='trooper'){ /* white space helmet: dark band, slanted goggles, breathing grille */
      start(-HR+2,-13);bend(-6,-HR-5,4,-HR-1);bend(HR+7,-HR,HR+7,0);bend(HR+7,HR,4,HR+1);bend(-6,HR+5,-HR+2,13);bend(-HR-6,0,-HR+2,-13);c.closePath();ink(c,'#fff');
      start(8,-HR-1);bend(13,0,8,HR+1);to(5,HR+1);bend(9.5,0,5,-HR-1);c.closePath();c.fillStyle='#000';c.fill();
      for(const b of[-1,1]){poly(c,[at(4,b*3.5),at(5,b*14),at(-2,b*14.5),at(-4,b*6)],'#000');blob(c,at(-10.5,b*13),2.2,'#000',false)}
      poly(c,[at(-8,-6),at(-8,6),at(-14,9),at(-14,-9)],'#000');for(const b of[-4.5,0,4.5])line(c,[at(-9.5,b*.8),at(-12.5,b*1.15)],1.6,'#fff');
      line(c,[at(-1,0),at(-5,0)],2);return}
    if(hat==='elder'){ /* small, old and wise, with great big ears */
      for(const b of[-1,1]){start(8,b*13);bend(17,b*28,9,b*50);bend(-5,b*36,-7,b*15);c.closePath();ink(c,'#fff');start(4,b*19);bend(9,b*30,7,b*41);bend(-1,b*32,-2,b*19);c.closePath();c.fillStyle=o.shade;c.fill()}
      for(const b of[-9,-4,4,9])line(c,[at(14,b),at(22-Math.abs(b)*.3,b*1.5)],1.4);
      start(HR-1,0);c.bezierCurveTo(...at(HR-1,16),...at(3,23),...at(-7,17));bend(-HR,11,-HR,0);bend(-HR,-11,-7,-17);c.bezierCurveTo(...at(3,-23),...at(HR-1,-16),...at(HR-1,0));c.closePath();ink(c,'#fff');
      for(const [a,w] of[[11.5,6],[7.5,8]]){start(a,-w);bend(a+2.5,0,a,w);c.lineWidth=1.5;c.strokeStyle='#000';c.stroke()}
      for(const b of[-1,1]){blob(c,at(-1,b*7.5),2.8,'#000',false);start(1,b*3.5);bend(6,b*8,1,b*12.5);c.lineWidth=2;c.strokeStyle='#000';c.stroke();line(c,[at(-5,b*11),at(-6.5,b*14)],1.4)}
      line(c,[at(-5,-1.6),at(-5.6,0),at(-5,1.6)],1.6);start(-9.5,-7);bend(-13.5,0,-9.5,7);c.lineWidth=1.8;c.strokeStyle='#000';c.stroke();return}
    if(hat==='helm'){ /* knight's helmet with a plume */
      const cv=curve([at(HR-2,0),at(HR+13,-3),at(HR+15,-15),at(HR+2,-27)],[4,7,7,2]);union(c,[...tube(cv),...tufts(cv,3,0,3)],'#000');
      start(-HR+1,-10);to(-2,-HR);bend(HR+4,-HR,HR+3,0);bend(HR+4,HR,-2,HR);to(-HR+1,10);bend(-HR-6,0,-HR+1,-10);c.closePath();ink(c,'#fff');
      poly(c,[at(5,-HR-1),at(5,HR+1),at(-1,HR+1),at(-3,0),at(-1,-HR-1)],'#000');line(c,[at(HR+2,0),at(6,0)],2);
      for(const b of[-9,-4.5,4.5,9])line(c,[at(-8,b),at(-14,b*.85)],2);return}
    if(hair==='long'){ /* hair falling past the shoulders, with a wavy bottom edge */
      const R=HR+4,bot=-(HR+12),p0=at(0,R);c.beginPath();c.arc(C[0],C[1],R,rad(h-90),rad(h+90));
      c.lineTo(...at(bot,R));
      for(let i=0;i<3;i++){const x0=R-i*2*R/3,x1=R-(i+1)*2*R/3,cp=at(bot-8,(x0+x1)/2),e=at(bot,x1);c.quadraticCurveTo(cp[0],cp[1],e[0],e[1])}
      c.closePath();c.fillStyle='#000';c.fill()}
    if(hair==='ponytail'){blob(c,at(6,HR+8),7,'#000',false);limb(c,[at(6,HR+8),at(-10,HR+12)],7,'#000')}
    if(hair==='pigtails'){blob(c,at(2,-HR-6),7,'#000',false);blob(c,at(2,HR+6),7,'#000',false)}
    if(hair==='bun')blob(c,at(HR+5,0),8,'#000',false);
    if(o.hood){ /* a deep hood, up around the head and down onto the shoulders */
      start(-HR-6,-HR-3);bend(-4,-HR-12,12,-HR-3);bend(HR+9,-13,HR+13,0);bend(HR+9,13,12,HR+3);bend(-4,HR+12,-HR-6,HR+3);bend(-HR-11,0,-HR-6,-HR-3);c.closePath();ink(c,o.fill);
      c.beginPath();c.arc(C[0],C[1],HR+3,0,7);c.fillStyle='#000';c.fill()}
    if(!o.doll)blob(c,C,HR,'#fff');else{c.save();c.translate(C[0],C[1]);c.rotate(rad(h+90));c.beginPath();c.ellipse(0,0,HR*.82,HR,0,0,Math.PI*2);ink(c,'#fff');c.restore();return}
    if(o.beard){ /* a big wavy beard, with the smile drawn on top */
      start(-3,-HR);bend(-HR-2,-HR-3,-HR-3,-9);bend(-HR-12,-7,-HR-13,0);bend(-HR-12,7,-HR-3,9);bend(-HR-2,HR+3,-3,HR);bend(-12,13,-7.5,4);bend(-9,0,-7.5,-4);bend(-12,-13,-3,-HR);c.closePath();ink(c,'#fff');
      for(const b of[-9,-3.5,3.5,9])line(c,[at(-14,b),at(-21+Math.abs(b)*.5,b*.75)],1.5)}
    if(o.goatee){ /* trimmed white beard and mustache, swept-back white hair */
      start(3,-HR);bend(-HR+1,-HR-1,-HR-4,-6);bend(-HR-13,0,-HR-4,6);bend(-HR+1,HR+1,3,HR);c.bezierCurveTo(...at(-3,14),...at(-8,11),...at(-8,0));c.bezierCurveTo(...at(-8,-11),...at(-3,-14),...at(3,-HR));c.closePath();ink(c,o.shade);
      c.beginPath();c.arc(C[0],C[1],HR,rad(h-72),rad(h+72));bend(13,9,14.5,0);bend(13,-9,5.5,-HR+1);c.closePath();ink(c,o.shade);
      start(-6,0);bend(-6,-6,-11.5,-9);bend(-11,-3,-9.5,0);bend(-11,3,-11.5,9);bend(-6,6,-6,0);c.closePath();ink(c,'#fff');
      for(const b of[-1,1])line(c,[at(6,b*3.5),at(6.5,b*9)],1.8)}
    if(hair==='tousled'){ /* side-parted, a bit messy */
      c.beginPath();c.arc(C[0],C[1],HR+2,rad(h-100),rad(h+100));to(1,HR-3);bend(9,12,8,5);bend(12,2,13,-6);bend(9,-11,0,-HR+3);c.closePath();c.fillStyle='#000';c.fill();
      poly(c,[at(HR-1,-8),at(HR+6,4),at(HR-1,8)],'#000');poly(c,[at(HR-5,5),at(HR+1,17),at(7,17)],'#000');poly(c,[at(13,3),at(5,9),at(12,13)],'#000')}
    else if(hair==='updo'){ /* hair swept up into a big braided bun */
      c.beginPath();c.arc(C[0],C[1],HR+1.5,rad(h-94),rad(h+94));bend(9,13,13,0);bend(9,-13,-1,-HR-1);c.closePath();c.fillStyle='#000';c.fill();
      union(c,[-9,-3,3,9].map(b=>round(at(HR+6-Math.abs(b)*.25,b),6.5)).concat([round(at(HR+12,-4),6),round(at(HR+12,4),6)]),'#000');
      for(const [a,b,k] of[[HR+4,-9,1],[HR+4,-2,1],[HR+4,5,1],[HR+12,-6,1],[HR+12,1,1]])line(c,[at(a-2.5,b),at(a+1,b+1.5*k),at(a+3,b+4.5*k)],1.5,'#fff')}
    else if(hair!=='none'){c.beginPath();c.arc(C[0],C[1],HR+1,rad(h-78),rad(h+78));c.closePath();c.fillStyle='#000';c.fill()}
    if(hair==='shaggy')for(const b of[-1,1]){poly(c,[at(12,b*13),at(-7,b*(HR+4)),at(3,b*10)],'#000');poly(c,[at(HR-2,b*3),at(1,b*7),at(6,b*14)],'#000')}
    const ey=o.goatee?.5:-3;blob(c,at(ey,-6),2.3,'#000',false);blob(c,at(ey,6),2.3,'#000',false); /* face */
    if(o.smirk){line(c,[at(-8.5,-5),at(-9,1),at(-6.5,7)],1.9);line(c,[at(2,-9),at(2,-3.5)],2);line(c,[at(3.5,3.5),at(5.5,9)],2);return}
    if(o.goatee){line(c,[at(-13.5,-3),at(-14.3,0),at(-13.5,3)],1.8);return}
    const m=at(o.beard?-8:-6,0);c.beginPath();c.arc(m[0],m[1],5,rad(h+180-55),rad(h+180+55));c.lineWidth=1.8;c.strokeStyle='#000';c.lineCap='round';c.stroke();
    if(hat==='crown'){poly(c,[at(8,-16),at(28,-20),at(20,-9),at(33,0),at(20,9),at(28,20),at(8,16),at(10,0)],'#fff');for(const [a,b] of[[29,-20],[34,0],[29,20]])blob(c,at(a,b),2.6,'#000',false);for(const b of[-8,0,8])blob(c,at(14.5,b),2,'#000',false)}
    if(hat==='circlet'){poly(c,[at(7,-16),at(16,-17),at(13,-8),at(21,0),at(13,8),at(16,17),at(7,16),at(9,0)],'#fff')}
    if(hat==='cone'){ /* tall pointed princess hat with a floating veil */
      start(58,0);bend(56,24,30,34);bend(16,38,2,46);bend(8,30,20,24);bend(40,14,58,0);c.closePath();ink(c,'#fff');
      start(9,-16);to(60,0);to(9,16);bend(13,0,9,-16);c.closePath();ink(c,o.fill);line(c,[at(9,-16),at(12,0),at(9,16)],4)}
    if(hat==='wizard'){start(12,-15);bend(34,-10,58,-12);bend(38,4,12,15);c.closePath();ink(c,o.fill);
      start(8,-27);bend(17,0,8,27);bend(4,0,8,-27);c.closePath();ink(c,o.fill)}
    if(hat==='bubble'){c.beginPath();c.arc(C[0],C[1],HR+7,0,7);c.lineWidth=OL;c.strokeStyle='#000';c.stroke();c.beginPath();c.arc(C[0],C[1],HR+3,rad(h+28),rad(h+62));c.lineWidth=2;c.stroke()}
  }

  function person(c,s,P){
    const f=s.fig,{d,pp}=P,doll=f.style==='doll',o=doll?{}:LOOKS[f.style]||OUTFITS[f.outfit]||OUTFITS.dress,edge=o.edge||'#000';
    const main=fillFor(c,s,!f.pattern||f.pattern==='own'?o.main||'plain':f.pattern),F=id=>id==='main'?main:fillFor(c,s,id||'plain'),hip=[0,0];
    if(o.cape)capeShape(c,P,F(o.cape));
    if(o.drape)for(const sd of'rl')drape(c,P,sd,main);
    if(o.hat==='bubble')poly(c,[off(hip,d,18,pp,-19),off(P.sh,d,2,pp,-19),off(P.sh,d,2,pp,19),off(hip,d,18,pp,19)],'#fff'); /* backpack */
    for(const sd of'rl'){
      const H=P[sd+'Hip'],K=P[sd+'Knee'],T=P[sd+'Foot'],lf=o.legs?F(o.legs):'#fff';
      limb(c,[H,K,T],doll?10:o.suit?14:11,lf,edge);
      if(o.shorts)limb(c,[H,mix(H,K,.62)],13,F(o.shorts));
      if(o.boots)limb(c,[mix(K,T,.4),T],12.5,F(o.boots));
      if(o.armor){limb(c,[mix(K,T,.2),T],11,'#fff');blob(c,K,7.5,'#fff')}
      if(doll)blob(c,T,5.5,'#fff');else if(o.armor||o.suit)blob(c,T,8,'#fff');else blob(c,T,6.5,F(o.shoes||'ink'),!!(o.edge||o.shoes),edge);
      if(o.plates){limb(c,[mix(H,K,.25),mix(H,K,.74)],11,main);limb(c,[mix(K,T,.24),mix(K,T,.8)],11,main);blob(c,K,5,main);blob(c,T,7.5,'#fff')}}
    limb(c,[P.sh,P.head],8,'#fff');
    limb(c,[off(hip,d,5,pp,0),off(P.sh,d,-2,pp,0)],doll?24:27,F(o.torso),edge);
    if(o.skirt)skirt(c,P,o.skirt,o.skirtFill?F(o.skirtFill):main,o,edge);
    if(o.bib){limb(c,[off(hip,d,3,pp,0),off(hip,d,4,pp,0)],27,main);poly(c,[off(hip,d,-2,pp,-14),off(hip,d,18,pp,-14),off(hip,d,18,pp,-9),off(hip,d,36,pp,-9),off(hip,d,36,pp,9),off(hip,d,18,pp,9),off(hip,d,18,pp,14),off(hip,d,-2,pp,14)],main);
      for(const b of[-8,8]){line(c,[off(hip,d,35,pp,b),off(P.sh,d,8,pp,b*1.1)],4);blob(c,off(hip,d,34,pp,b),2.4,'#fff')}}
    if(o.folds){const h=hang(P);for(const b of[-.5,0,.5])line(c,[off(hip,h.u,20+Math.abs(b)*14,h.v,b*24),off(hip,h.u,h.len-10,h.v,b*30)],1.5)}
    if(o.silver){ /* wide silver belt, scoop neck and chunky necklace */
      const q=(a,b)=>off(hip,d,a,pp,b);poly(c,[q(23,-14),q(20,0),q(23,14),q(13,14.5),q(7,0),q(13,-14.5)],F('light'));for(const b of[-9,0,9])blob(c,q(b?17:14,b),2.7,'#fff');
      const g=(a,b)=>off(P.sh,d,a,pp,b);c.beginPath();c.moveTo(...g(9,-9));c.quadraticCurveTo(...g(-19,0),...g(9,9));c.closePath();c.fillStyle='#fff';c.fill();line(c,[g(7,-9),g(0,-6.5),g(-4,0),g(0,6.5),g(7,9)],1.8);
      for(const b of[-8,-4,0,4,8])blob(c,g(3.5+Math.abs(b)*.45,b),2.3,F('shade'))}
    if(o.plates){ /* white armor over a black suit */
      const q=(a,b)=>off(hip,d,a,pp,b);poly(c,[q(56,-12),q(56,12),q(44,15),q(31,12),q(29,0),q(31,-12),q(44,-15)],main);line(c,[q(44,-9),q(41,-3),q(41,3),q(44,9)],1.8);
      poly(c,[q(26,-11),q(26,11),q(17,12),q(17,-12)],main);for(const b of[-5,0,5])blob(c,q(21.5,b),1.5,'#000',false);
      poly(c,[q(7,-14),q(7,14),q(-3,12),q(-10,0),q(-3,-12)],main);poly(c,[q(14,-15),q(14,15),q(6,15),q(6,-15)],'#fff');for(const b of[-9,0,9])line(c,[q(14,b),q(6,b)],1.8)}
    if(o.vest){limb(c,[off(hip,d,2,pp,0),off(hip,d,3,pp,0)],27,F(o.legs)); /* open vest over a loose shirt with a V neck */
      const q=(a,b)=>off(hip,d,a,pp,b);for(const b of[-1,1]){poly(c,[q(59,b*8),q(57,b*15),q(14,b*15.5),q(14,b*7),q(40,b*5)],main);poly(c,[q(38,b*7.5),q(38,b*13),q(31,b*13),q(31,b*7.5)],'#fff')}
      line(c,[q(58,-6),q(46,0),q(58,6)],1.8);line(c,[q(46,0),q(16,0)],1.5)}
    if(o.holster){ /* belt, a second belt slung low, and a holster on the leg */
      const q=(a,b)=>off(hip,d,a,pp,b),t=dir(f.a.lKnee),n=[t[1],-t[0]],g=(a,b)=>off(P.lHip,t,a,n,b);
      line(c,[q(12,-14),q(12,14)],5);blob(c,q(12,0),3,'#fff');line(c,[q(7,-14),q(1,3),q(-6,15)],4.5);
      poly(c,[g(9,1),g(9,11),g(29,9),g(31,3)],'#fff');line(c,[g(16,-6),g(16,11)],2.5);blob(c,g(13,6),1.5,'#000',false)}
    if(o.wrap)for(const b of[-1,1])line(c,[off(P.sh,d,8,pp,8*b),off(hip,d,18,pp,-7*b)]);
    if(o.sash)limb(c,[off(hip,d,20,pp,-10),off(hip,d,20,pp,10)],4,'#000');
    if(o.cloak){const h=hang(P);for(const b of[-1,1])poly(c,[off(P.sh,d,7,pp,b*6),off(P.sh,d,3,pp,b*17),off(hip,d,10,pp,b*18),off(hip,h.u,h.len-3,h.v,b*(Math.max(27,h.spread+9)+4)),off(hip,h.u,h.len-3,h.v,b*15),off(hip,d,10,pp,b*9)],main)}
    if(o.belt){const w=o.cloak?8:14;line(c,[off(hip,d,16,pp,-w),off(hip,d,16,pp,w)],o.edge?4:5.5,o.edge||'#000');if(!o.edge)blob(c,off(hip,d,16,pp,0),3.4,'#fff')}
    if(o.panel||o.suit){const q=[[36,-8],[36,8],[25,8],[25,-8]].map(([a,b])=>off(hip,d,a,pp,b));poly(c,q,'#fff');for(const b of[-4,0,4])blob(c,off(hip,d,30.5,pp,b),1.6,'#000',false)}
    for(const sd of'rl'){
      const S=P[sd+'Sh'],E=P[sd+'Elbow'],N=P[sd+'Hand'],sf=o.sleeveFill?F(o.sleeveFill):main;
      if(o.armor&&sd==='r'){ /* sword */
        const a=dir(f.a.rHand+58),b=[-a[1],a[0]],q=(x,y)=>off(N,a,x,b,y);poly(c,[q(9,-3.2),q(56,-3.2),q(64,0),q(56,3.2),q(9,3.2)],'#fff');line(c,[q(12,0),q(54,0)],1.2);limb(c,[q(8,-9),q(8,9)],2,'#000');limb(c,[q(8,0),q(-9,0)],2,'#000')}
      limb(c,[S,E,N],doll?8:o.suit?12:9,o.sleeve==='full'||o.suit?sf:'#fff',edge);
      if(o.sleeve==='short')limb(c,[S,mix(S,E,.6)],10,sf);
      if(o.sleeve==='puff')blob(c,S,o.trim?9:7,main);
      if(o.sleeve==='wide'){limb(c,[S,E],10,sf);const u=dir(f.a[sd+'Hand']),v=[-u[1],u[0]],w=mix(E,N,.8);union(c,[round(E,5),shape([off(E,u,0,v,-5),off(w,u,0,v,-9.5),off(w,u,2,v,9.5),off(E,u,0,v,5)])],sf)}
      if(o.armor){blob(c,E,6,'#fff');blob(c,S,9,'#fff')}
      if(o.drape)limb(c,[S,mix(S,E,.75)],11,main);
      if(o.plates){limb(c,[mix(S,E,.42),mix(S,E,.72)],9.5,main);limb(c,[mix(E,N,.25),mix(E,N,.7)],9.5,main);blob(c,S,8.5,main)}
      if(o.cane&&sd==='r'){const y=a=>[N[0]+(a>30?-3:0),N[1]+a];limb(c,[y(-11),y(12),y(40)],2.6,'#fff');limb(c,[[N[0]-3,N[1]-12],[N[0]+4,N[1]-12]],3,'#fff')}
      blob(c,N,o.suit||o.gloves?6.5:5.5,o.gloves?'#000':'#fff',true,edge);
      if(o.armor&&sd==='l'){ /* shield */
        const q=(x,y)=>off(N,d,-x,pp,y);c.beginPath();c.moveTo(...q(-20,-17));c.quadraticCurveTo(...q(-15,0),...q(-20,17));c.quadraticCurveTo(...q(14,20),...q(27,0));c.quadraticCurveTo(...q(14,-20),...q(-20,-17));c.closePath();ink(c,main);
        blob(c,N,6.5,'#fff')}
    }
    if(o.fur){ /* white fur collar with little black specks */
      const pts=[off(P.sh,d,0,pp,-19),off(P.sh,d,1,pp,-10),off(P.sh,d,-5,pp,0),off(P.sh,d,1,pp,10),off(P.sh,d,0,pp,19)];union(c,pts.map(p=>round(p,7.5)),'#fff');for(const p of pts)line(c,[p,off(p,d,-3.5,pp,0)],2)}
    if(doll)for(const j of['rSh','lSh','rElbow','lElbow','rHip','lHip','rKnee','lKnee'])blob(c,P[j],2.6,'#000',false);
    drawHead(c,P,f,{doll,hair:f.style==='kid'?((o.hat==='wizard'&&f.hair==='bun')||(o.hat==='bubble'&&f.hair!=='none')?'short':f.hair):o.hair,hat:o.hat,beard:o.beard,goatee:o.goatee,hood:o.hood,smirk:o.smirk,fill:main,shade:fillFor(c,s,'light')});
  }

  /* a big shaggy walking carpet of our own */
  function furry(c,s,P){
    const f=s.fig,{d,pp}=P,own=!f.pattern||f.pattern==='own',fill=own?'#fff':fillFor(c,s,f.pattern);
    const fur=(pts,r,n)=>{const cv=curve(pts,r,n);union(c,[...tube(cv),...tufts(cv,5)],fill);if(own)hairs(c,cv)};
    for(const sd of'rl'){fur([P[sd+'Hip'],P[sd+'Knee'],P[sd+'Foot']],[11,9.5,8.5],5);const T=P[sd+'Foot'];union(c,[round(T,8.5),round(off(T,d,-2,pp,sd==='l'?6:-6),6.5)],fill)}
    fur([off(P.sh,d,6,pp,0),off([0,0],d,26,pp,0),off([0,0],d,-2,pp,0)],[17,21,18],5);
    for(const sd of'rl'){fur([P[sd+'Sh'],P[sd+'Elbow'],P[sd+'Hand']],[10,8.5,7],5);blob(c,P[sd+'Hand'],6.5,'#fff')}
    const u=dir(f.a.head),v=[-u[1],u[0]],C=P.head,at=(a,b)=>off(C,u,a,v,b),parts=[round(C,HR+1)];
    for(let i=0;i<15;i++){const a=(i+.5)/15*Math.PI*2,x=Math.cos(a),y=Math.sin(a),l=x<-.2?13:6;parts.push(shape([at(x*HR-y*5,y*HR+x*5),at(x*(HR+l)-3,y*(HR+l)),at(x*HR+y*5,y*HR-x*5)]))}
    union(c,parts,fill);
    c.save();c.translate(...C);c.rotate(rad(f.a.head+90));c.beginPath();c.ellipse(0,3,12.5,13.5,0,0,7);c.fillStyle='#fff';c.fill();c.beginPath();c.ellipse(0,5,5,3.6,0,0,7);c.fillStyle='#000';c.fill();c.restore();
    for(const b of[-6,6]){blob(c,at(2,b),2.4,'#000',false);line(c,[at(8,b*1.3),at(6.5,b*.5)],2)}
    line(c,[at(-8,0),at(-11,0)],1.8);line(c,[at(-10,-6),at(-12,0),at(-10,6)],1.8);
    for(const b of[-9,-4.5,0,4.5,9])line(c,[at(HR+3,b*.6),at(HR-6,b)],1.6);
  }

  /* ---------- creatures ---------- */
  function legParts(P,k,r){return[taper(P[k],P[k+'Knee'],r[0],r[1]),taper(P[k+'Knee'],P[k+'Foot'],r[1],r[2]),round(P[k+'Foot'],r[3]),round([P[k+'Foot'][0]+4,P[k+'Foot'][1]+1],r[3]-1)]}
  function headFrame(P,base,f){const u=dir(f.a.head),v=u[0]<-.2?[-u[1],u[0]]:[u[1],-u[0]];return(a,b)=>off(P[base],u,a,v,b)} /* a = toward the nose, b = up */

  function wolf(c,s,P){
    const f=s.fig,own=!f.pattern||f.pattern==='own',fill=fillFor(c,s,own?'light':f.pattern),R=[11,6,4.2,6];
    union(c,[...legParts(P,'fF',[9,5.5,4,5.5]),...legParts(P,'fH',R)],fillFor(c,s,'shade'));
    const tail=curve([P.pelvis,P.tail0,P.tail1],[8,10,2.5],5),back=curve([P.pelvis,mix(P.pelvis,P.chest,.5),P.chest],[14,14,18]),neck=curve([P.chest,P.neck],[17,12],5);
    union(c,[...tube(tail),...tufts(tail.slice(2),5),...tube(back),...tube(neck),...tufts(neck,6,1),...tufts(back.slice(9),5,1),...legParts(P,'nF',[11,6,4.4,6]),...legParts(P,'nH',[14,6.5,4.4,6])],fill);
    for(const k of['nF','nH']){const T=P[k+'Foot'];union(c,[round(T,5.2),round([T[0]+4,T[1]+1],4.4)],'#fff');line(c,[[T[0]+5,T[1]+1],[T[0]+5,T[1]+5]],1.4)}
    const h=P.nH,q=dir(f.a.nHKnee);c.beginPath();c.arc(h[0],h[1],14,Math.atan2(q[1],q[0])-2.6,Math.atan2(q[1],q[0])-1);c.lineWidth=2;c.strokeStyle='#000';c.stroke();
    const at=headFrame(P,'neck',f);
    poly(c,[at(-2,8),at(-1,27),at(9,10)],'#000');
    union(c,[round(at(0,0),13),taper(at(6,-1),at(26,-4),9.5,5.5),shape([at(-4,-8),at(-16,-13),at(-9,-1)]),shape([at(2,-10),at(-8,-20),at(-6,-7)]),shape([at(-11,3),at(-9,27),at(4,11)])],'#fff');
    poly(c,[at(-7,10),at(-7.5,20),at(-1,12)],'#000');
    c.beginPath();c.moveTo(...at(-2,13));c.quadraticCurveTo(...at(8,13),...at(24,3));c.lineTo(...at(10,5));c.quadraticCurveTo(...at(0,6),...at(-10,5));c.closePath();c.fillStyle=fill;c.fill();
    blob(c,at(30,-1.5),3.6,'#000',false);line(c,[at(28,-7),at(18,-7.5),at(11,-5)],1.8);
    poly(c,[at(4,4),at(9,3.5),at(10,1),at(5,1)],'#000');
  }

  function wing(c,P,a0,a1,S,fill){
    const R=RIGS.dragon.limbs[4],E=add(S,a0,R[3]),T=add(E,a1,R[4]);
    /* long finger bones fan from the wrist, between the wing tip and the back */
    const tips=[T,add(E,a1-34,50),add(E,a1-68,44)],end=off(S,P.d,-26,P.dn,2);
    c.beginPath();c.moveTo(...S);c.lineTo(...E);c.lineTo(...tips[0]);
    for(const [p,q] of[[tips[0],tips[1]],[tips[1],tips[2]],[tips[2],end]]){const m=mix(mix(p,q,.5),E,.34);c.quadraticCurveTo(...m,...q)}
    c.closePath();ink(c,fill);for(const t of tips.slice(1))line(c,[E,t],2);limb(c,[S,E,T],3,'#fff');
    poly(c,[off(E,dir(a0),1,dir(a0+90),-3),off(E,dir(a0),11,dir(a0+90),2),off(E,dir(a0),1,dir(a0+90),4)],'#fff');
  }
  function dragon(c,s,P){
    const f=s.fig,a=f.a,own=!f.pattern||f.pattern==='own',fill=own?'#fff':fillFor(c,s,f.pattern),shade=fillFor(c,s,'light');
    wing(c,P,a.wing0+16,a.wing1+16,off(P.wing,P.d,8,P.dn,0),shade);
    union(c,[...legParts(P,'fF',[8,6,5,6]),...legParts(P,'fH',[10,6.5,5,6])],shade);
    const spine=curve([P.tail2,P.tail1,P.tail0,P.pelvis,P.chest,P.neck,P.neck1],[1.5,4.5,9,16,17,10,8.5]);
    union(c,spine.filter((_,i)=>i%3===1).map(p=>{const n=[p[4],-p[3]],t=[p[3],p[4]],r=p[2],k=4+r*.45;return shape([off(p,n,r-2,t,-k*.7),off(p,n,r+k,t,-k*.8),off(p,n,r-2,t,k*.7)])}),'#000'); /* spikes along the back */
    const e=spine[0],q=[-e[3],-e[4]],z=[-q[1],q[0]];poly(c,[off(e,q,-3,z,0),off(e,q,3,z,8),off(e,q,15,z,0),off(e,q,3,z,-8)],'#000');
    union(c,[...tube(spine),...legParts(P,'nF',[10,6.5,5.5,6.5]),...legParts(P,'nH',[14,7.5,5.5,6.5])],fill);
    /* belly plates run from the chest up the neck */
    const under=spine.slice(23);c.beginPath();
    under.forEach((p,i)=>{const w=off(p,[-p[4],p[3]],p[2]*.35,[0,0],0);i?c.lineTo(...w):c.moveTo(...w)});for(const p of [...under].reverse())c.lineTo(p[0]-p[4]*p[2],p[1]+p[3]*p[2]);c.closePath();c.fillStyle='#fff';c.fill();
    line(c,under.map(p=>off(p,[-p[4],p[3]],p[2]*.35,[0,0],0)),1.8);under.forEach((p,i)=>{if(i%2===0)line(c,[off(p,[-p[4],p[3]],p[2]*.35,[0,0],0),off(p,[-p[4],p[3]],p[2],[0,0],0)],1.6)});
    union(c,legParts(P,'nF',[8.5,6.5,5.5,6.5]),fill);
    for(const k of['nF','nH']){const T=P[k+'Foot'];for(const x of[1,6,11])poly(c,[[T[0]+x-3,T[1]+3],[T[0]+x+2.5,T[1]+7],[T[0]+x,T[1]]],'#fff')}
    const h=P.nH,g=Math.atan2(P.nHKnee[1]-h[1],P.nHKnee[0]-h[0]);c.beginPath();c.arc(h[0],h[1],13.5,g-2.5,g-.9);c.lineWidth=2;c.strokeStyle='#000';c.stroke();
    wing(c,P,a.wing0,a.wing1,P.wing,own?shade:'#fff');
    const at=headFrame(P,'neck1',f);
    for(const x of[4,-2]){const cv=curve([at(x,8),at(x-11,17),at(x-25,18)],[4,3,.8],5);union(c,tube(cv),x>0?'#000':'#fff')}
    poly(c,[at(-6,-3),at(-19,-8),at(-10,-9),at(-15,-17),at(-1,-10)],'#fff');
    union(c,[round(at(0,0),12),taper(at(6,0),at(27,-1),9,6.5),round(at(28,2),5.5),round(at(5,6),7)],fill);
    line(c,[at(32,-4),at(24,-3.5),at(16,-5.5),at(7,-3)],2);poly(c,[at(25,-4),at(22.5,-10),at(20,-4.5)],'#fff');
    blob(c,at(30,4),1.7,'#000',false);blob(c,at(6,5),4.6,'#fff');c.beginPath();c.ellipse(...at(7,5),1.5,3.6,rad(a.head),0,7);c.fillStyle='#000';c.fill();line(c,[at(1,11),at(11,8.5)],2.4);
  }

  /* ---------- the outside world ---------- */
  function render(c,s){
    const P=joints(s.fig),st=s.fig.style;
    c.save();c.translate(s.x,s.y);c.rotate(rad(s.rot));c.scale(s.k*(s.flip?-1:1),s.k);
    (st==='wolf'?wolf:st==='dragon'?dragon:st==='furry'?furry:person)(c,s,P);
    c.restore();
  }
  function handles(c,s,hr){
    const P=joints(s.fig),R=rigOf(s.fig.style);if(R.creature)hr*=.85;
    for(const j of R.dots){const q=toCanvas(s,P[j]),col=j==='pelvis'?'43,151,212':'229,53,42';
      c.beginPath();c.arc(q[0],q[1],hr,0,Math.PI*2);c.fillStyle='rgba('+col+',.25)';c.fill();
      c.lineWidth=hr*.32;c.strokeStyle='rgba('+col+',.95)';c.stroke();
      c.beginPath();c.arc(q[0],q[1],hr*.28,0,Math.PI*2);c.fillStyle='rgba('+col+',1)';c.fill()}
  }
  function make(opts,pose){const all=posesOf(opts.style);return{...opts,a:{...(all[pose]||all.Standing)}}}
  function setPose(fig,pose){const all=posesOf(fig.style);fig.a={...(all[pose]||all.Standing)}}
  return{make,setPose,render,handles,hit,drag,isCreature,rigOf,posesFor:st=>Object.keys(posesOf(st)),
    scaleFor:(fig,h)=>h/rigOf(fig.style).tall};
})();
