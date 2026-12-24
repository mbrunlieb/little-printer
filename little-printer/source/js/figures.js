/* Posable doll figures for the Draw tab.
   A figure is a skeleton of bones with fixed lengths. Each bone stores its absolute angle
   (degrees, 0 = right, 90 = down). Positions are worked out from the hip outward. */
const Figures=(()=>{
  const L={torso:62,head:22,upper:32,fore:30,thigh:44,shin:42},SH=.86,SW=13,HW=6,HR=18,OL=2.4,TALL=192;
  /* turning a bone also turns everything attached below it */
  const DESC={neck:['head','rElbow','rHand','lElbow','lHand'],rElbow:['rHand'],lElbow:['lHand'],rKnee:['rFoot'],lKnee:['lFoot']};
  const HANDLES=['pelvis','neck','head','rElbow','rHand','lElbow','lHand','rKnee','rFoot','lKnee','lFoot'];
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
  const rad=a=>a*Math.PI/180,deg=r=>r*180/Math.PI;
  const dir=a=>[Math.cos(rad(a)),Math.sin(rad(a))];
  const add=(p,a,l)=>{const d=dir(a);return[p[0]+d[0]*l,p[1]+d[1]*l]};
  const ang=(p,q)=>deg(Math.atan2(q[1]-p[1],q[0]-p[0]));
  const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];

  function joints(f){
    const a=f.a,d=dir(a.neck),pp=[-d[1],d[0]],P={pelvis:[0,0]};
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
    const turn=(id,n)=>{const dl=n-a[id];a[id]=n;for(const k of DESC[id]||[])a[k]+=dl};
    if(j==='neck')turn('neck',ang(P.pelvis,t));
    else if(j==='head')a.head=ang(P.neck,t);
    else if(/Elbow$/.test(j))bend(a,P,j[0]+'Sh',j,j[0]+'Hand',L.upper,t);
    else if(/Knee$/.test(j))bend(a,P,j[0]+'Hip',j,j[0]+'Foot',L.thigh,t);
    else if(/Hand$/.test(j))reach(f,P,j[0]+'Sh',j[0]+'Elbow',j,L.upper,L.fore,t);
    else if(/Foot$/.test(j))reach(f,P,j[0]+'Hip',j[0]+'Knee',j,L.thigh,L.shin,t);
  }
  /* which dot (or the body) is under a finger at canvas point c; r is the touch radius in canvas pixels */
  function hit(s,c,r){
    const P=joints(s.fig);let best=null,bd=r;
    for(const j of HANDLES){const q=toCanvas(s,P[j]),dd=Math.hypot(q[0]-c[0],q[1]-c[1]);if(dd<bd){bd=dd;best=j}}
    if(best){if(best==='pelvis')s.grab=[c[0]-s.x,c[1]-s.y];return best}
    const t=toLocal(s,c),segs=[[P.pelvis,P.neck],[P.neck,P.head],[P.rSh,P.rElbow],[P.rElbow,P.rHand],[P.lSh,P.lElbow],[P.lElbow,P.lHand],[P.rHip,P.rKnee],[P.rKnee,P.rFoot],[P.lHip,P.lKnee],[P.lKnee,P.lFoot]];
    const near=([p,q])=>{const vx=q[0]-p[0],vy=q[1]-p[1],w=Math.max(0,Math.min(1,((t[0]-p[0])*vx+(t[1]-p[1])*vy)/(vx*vx+vy*vy)));return Math.hypot(p[0]+vx*w-t[0],p[1]+vy*w-t[1])};
    if(segs.some(sg=>near(sg)<18)||Math.hypot(t[0]-P.head[0],t[1]-P.head[1])<HR+4){s.grab=[c[0]-s.x,c[1]-s.y];return'pelvis'}
    return null;
  }

  /* ---------- drawing ---------- */
  function pattern(c,kind){
    const p=document.createElement('canvas'),x=p.getContext('2d');p.width=p.height=8;x.fillStyle='#fff';x.fillRect(0,0,8,8);x.fillStyle='#000';
    if(kind==='stripes')x.fillRect(0,0,8,3);
    else if(kind==='dots'){x.beginPath();x.arc(2,2,1.4,0,7);x.arc(6,6,1.4,0,7);x.fill()}
    else if(kind==='hatch'){x.strokeStyle='#000';x.lineWidth=2;x.beginPath();x.moveTo(-2,10);x.lineTo(10,-2);x.moveTo(-2,2);x.lineTo(2,-2);x.moveTo(6,10);x.lineTo(10,6);x.stroke()}
    return c.createPattern(p,'repeat');
  }
  function path(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))c.lineTo(p[0],p[1])}
  function limb(c,pts,w,fill){c.lineCap='round';c.lineJoin='round';path(c,pts);c.strokeStyle='#000';c.lineWidth=w+OL*2;c.stroke();path(c,pts);c.strokeStyle=fill;c.lineWidth=w;c.stroke()}
  function blob(c,p,r,fill,outline=true){c.beginPath();c.arc(p[0],p[1],r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(outline){c.lineWidth=OL;c.strokeStyle='#000';c.stroke()}}
  function poly(c,pts,fill){path(c,pts);c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=OL;c.strokeStyle='#000';c.lineJoin='round';c.stroke()}
  const off=(p,d,a,pp,b)=>[p[0]+d[0]*a+pp[0]*b,p[1]+d[1]*a+pp[1]*b];

  function drawHead(c,P,f,kid){
    const h=f.a.head,u=dir(h),rv=[-u[1],u[0]],C=P.head,hair=kid?f.hair:'none',at=(a,b)=>[C[0]+u[0]*a+rv[0]*b,C[1]+u[1]*a+rv[1]*b];
    if(hair==='long'){ /* hair falling past the shoulders, with a wavy bottom edge */
      const R=HR+4,bot=-(HR+12),p0=at(0,R);c.beginPath();c.arc(C[0],C[1],R,rad(h-90),rad(h+90));
      c.lineTo(...at(bot,R));
      for(let i=0;i<3;i++){const x0=R-i*2*R/3,x1=R-(i+1)*2*R/3,cp=at(bot-8,(x0+x1)/2),e=at(bot,x1);c.quadraticCurveTo(cp[0],cp[1],e[0],e[1])}
      c.closePath();c.fillStyle='#000';c.fill()}
    if(hair==='ponytail'){blob(c,at(6,HR+8),7,'#000',false);limb(c,[at(6,HR+8),at(-10,HR+12)],7,'#000')}
    if(hair==='pigtails'){blob(c,at(2,-HR-6),7,'#000',false);blob(c,at(2,HR+6),7,'#000',false)}
    if(hair==='bun')blob(c,at(HR+5,0),8,'#000',false);
    if(kid)blob(c,C,HR,'#fff');else{c.save();c.translate(C[0],C[1]);c.rotate(rad(h+90));c.beginPath();c.ellipse(0,0,HR*.82,HR,0,0,Math.PI*2);c.fillStyle='#fff';c.fill();c.lineWidth=OL;c.strokeStyle='#000';c.stroke();c.restore()}
    if(hair!=='none'){c.beginPath();c.arc(C[0],C[1],HR+1,rad(h-78),rad(h+78));c.closePath();c.fillStyle='#000';c.fill()}
    if(kid){ /* face */
      blob(c,at(-3,-6),2.3,'#000',false);blob(c,at(-3,6),2.3,'#000',false);
      const m=at(-6,0);c.beginPath();c.arc(m[0],m[1],5,rad(h+180-55),rad(h+180+55));c.lineWidth=1.8;c.strokeStyle='#000';c.lineCap='round';c.stroke();
    }
  }
  function render(c,s,{handles=false,hr=10}={}){
    const f=s.fig,P=joints(f),d=P.d,pp=P.pp,kid=f.style==='kid',out=kid?f.outfit:'none';
    c.save();c.translate(s.x,s.y);c.rotate(rad(s.rot));c.scale(s.k*(s.flip?-1:1),s.k);
    const stripes=pattern(c,'stripes'),dots=pattern(c,'dots'),hatch=pattern(c,'hatch');
    if(out==='cape')poly(c,[off(P.sh,d,0,pp,-15),off(P.sh,d,0,pp,15),off([0,0],d,-44,pp,28),off([0,0],d,-44,pp,-28)],'#000');
    const legFill=out==='shirt'?hatch:'#fff';
    for(const sd of'rl'){limb(c,[P[sd+'Hip'],P[sd+'Knee'],P[sd+'Foot']],kid?11:10,legFill);
      if(kid)blob(c,P[sd+'Foot'],6.5,'#000',false);else blob(c,P[sd+'Foot'],5.5,'#fff')}
    limb(c,[P.sh,P.head],8,'#fff');
    limb(c,[off([0,0],d,5,pp,0),off(P.sh,d,-2,pp,0)],kid?27:24,out==='shirt'?stripes:out==='dress'?dots:'#fff');
    if(out==='dress')poly(c,[off([0,0],d,22,pp,-12),off([0,0],d,22,pp,12),off([0,0],d,-28,pp,31),off([0,0],d,-28,pp,-31)],dots);
    if(out==='cape'){const a=off([0,0],d,16,pp,-13),b=off([0,0],d,16,pp,13);c.lineWidth=4;c.strokeStyle='#000';c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
    for(const sd of'rl'){
      limb(c,[P[sd+'Sh'],P[sd+'Elbow'],P[sd+'Hand']],kid?9:8,'#fff');
      if(out==='shirt')limb(c,[P[sd+'Sh'],mix(P[sd+'Sh'],P[sd+'Elbow'],.6)],10,stripes);
      if(out==='dress')blob(c,P[sd+'Sh'],7,dots);
      blob(c,P[sd+'Hand'],5.5,'#fff');
    }
    if(!kid)for(const j of['rSh','lSh','rElbow','lElbow','rHip','lHip','rKnee','lKnee'])blob(c,P[j],2.6,'#000',false);
    drawHead(c,P,f,kid);
    c.restore();
    if(handles)for(const j of HANDLES){const q=toCanvas(s,P[j]);
      const col=j==='pelvis'?'43,151,212':'229,53,42';
      c.beginPath();c.arc(q[0],q[1],hr,0,Math.PI*2);c.fillStyle='rgba('+col+',.25)';c.fill();
      c.lineWidth=hr*.32;c.strokeStyle='rgba('+col+',.95)';c.stroke();
      c.beginPath();c.arc(q[0],q[1],hr*.28,0,Math.PI*2);c.fillStyle='rgba('+col+',1)';c.fill()}
  }
  function make(opts,pose){return{style:opts.style,hair:opts.hair,outfit:opts.outfit,a:{...POSES[pose]||POSES.Standing}}}
  function setPose(fig,pose){fig.a={...POSES[pose]}}
  return{make,setPose,render,hit,drag,poses:Object.keys(POSES),scaleFor:h=>h/TALL};
})();
