/* Puzzles tab: word search, maze, bingo, riddles, math and game rules */
const Puzzles=(()=>{
  const sh=sheet($('zc')),x=sh.x;let puzzle=null;
  const msg=t=>$('zmsg').textContent=t;
  const title=d=>$('zt').value.trim()||d;
  function heading(t,pad){sh.font(26*sc(),800);x.textAlign='center';x.fillText(t,W/2,pad+16*sc());return pad+40*sc()}
  function upsideDown(lines,y0){ /* answers rotated 180 degrees, so you flip the strip to read them */
    const s=sc(),px=12*s,h=lines.length*px*1.4;
    sh.line(16*s,y0,W-16*s,y0,s,[4*s,4*s]);
    x.save();x.translate(W/2,y0+12*s+h/2);x.rotate(Math.PI);x.textAlign='center';sh.font(px,500);
    lines.forEach((l,i)=>x.fillText(l,0,-h/2+px*.7+i*px*1.4));x.restore();
  }
  const upsideHeight=lines=>24*sc()+lines.length*12*sc()*1.4;

  /* ---- word search ---- */
  const words={
    make(){
      const n=+$('zn').value,hard=$('zh').checked;
      const list=[...new Set($('zw').value.split(/[\n,]+/).map(w=>w.toUpperCase().replace(/[^A-Z]/g,'')).filter(w=>w.length>1&&w.length<=n))].sort((a,b)=>b.length-a.length);
      const dirs=hard?[[1,0],[0,1],[1,1],[1,-1],[-1,0],[0,-1],[-1,-1],[-1,1]]:[[1,0],[0,1],[1,1]],g=Array(n*n).fill(''),placed=[];
      for(const w of list)for(let t=0;t<300;t++){const [dX,dY]=dirs[rnd(dirs.length)],x0=rnd(n),y0=rnd(n),x1=x0+dX*(w.length-1),y1=y0+dY*(w.length-1);
        if(x1<0||x1>=n||y1<0||y1>=n)continue;
        let ok=true;for(let i=0;i<w.length;i++){const c=g[(y0+dY*i)*n+x0+dX*i];if(c&&c!==w[i]){ok=false;break}}
        if(!ok)continue;for(let i=0;i<w.length;i++)g[(y0+dY*i)*n+x0+dX*i]=w[i];placed.push({w,x0,y0,x1,y1});break}
      const AZ='ABCDEFGHIJKLMNOPRSTUVWY';for(let i=0;i<g.length;i++)if(!g[i])g[i]=AZ[rnd(AZ.length)];
      msg(placed.length<list.length?'Fit '+placed.length+' of '+list.length+' words. Try a bigger grid.':'Fit all '+placed.length+' words.');
      return{n,g,placed:placed.sort((a,b)=>a.w.localeCompare(b.w))};
    },
    draw({n,g,placed}){
      const s=sc(),pad=14*s,cell=(W-pad*2)/n,t=$('zt').value.trim(),listPx=15*s,rows=Math.ceil(placed.length/2);
      const top=pad+(t?40*s:0),gridH=cell*n,listTop=top+gridH+24*s;
      sh.start(listTop+rows*listPx*1.5+pad);if(t)heading(t,pad);
      if($('za').checked)for(const p of placed){const ax=pad+(p.x0+.5)*cell,ay=top+(p.y0+.5)*cell,bx=pad+(p.x1+.5)*cell,by=top+(p.y1+.5)*cell;
        x.lineCap='round';x.strokeStyle='#000';sh.line(ax,ay,bx,by,cell*.8);x.strokeStyle='#fff';sh.line(ax,ay,bx,by,cell*.8-3*s);x.strokeStyle='#000'}
      sh.font(cell*.62);x.textAlign='center';
      for(let r=0;r<n;r++)for(let c=0;c<n;c++)x.fillText(g[r*n+c],pad+(c+.5)*cell,top+(r+.5)*cell+cell*.04);
      x.lineWidth=2*s;x.strokeRect(pad-4*s,top-4*s,gridH+8*s,gridH+8*s);
      sh.font(listPx,600);x.textAlign='left';
      placed.forEach((p,i)=>{const cx=pad+(i%2)*(W-pad*2)/2,cy=listTop+Math.floor(i/2)*listPx*1.5;x.lineWidth=1.5*s;x.strokeRect(cx,cy-listPx*.4,listPx*.8,listPx*.8);x.fillText(p.w,cx+listPx*1.3,cy)});
    }
  };

  /* ---- maze ---- */
  const maze={
    make(){
      const c=+$('zm').value,r=Math.round(c*1.4),N=c*r,style=$('zms').value,right=new Uint8Array(N).fill(1),down=new Uint8Array(N).fill(1),seen=new Uint8Array(N);
      const open=(i,j)=>{if(j===i+1)right[i]=0;else if(j===i-1)right[j]=0;else if(j===i+c)down[i]=0;else down[j]=0};
      const nbrs=i=>{const x=i%c,y=(i/c)|0,o=[];if(x>0)o.push(i-1);if(x<c-1)o.push(i+1);if(y>0)o.push(i-c);if(y<r-1)o.push(i+c);return o};
      if(style==='winding'){ /* recursive backtracker: long twisty corridors */
        const stack=[0];seen[0]=1;
        while(stack.length){const i=stack[stack.length-1],nb=nbrs(i).filter(j=>!seen[j]);if(!nb.length){stack.pop();continue}const j=nb[rnd(nb.length)];open(i,j);seen[j]=1;stack.push(j)}
      }else{ /* randomized Prim's: lots of forks and short dead ends */
        const s0=rnd(N),front=[];seen[s0]=1;for(const j of nbrs(s0))front.push([s0,j]);
        while(front.length){const k=rnd(front.length),[i,j]=front[k];front[k]=front[front.length-1];front.pop();if(seen[j])continue;seen[j]=1;open(i,j);for(const q of nbrs(j))if(!seen[q])front.push([j,q])}
        if(style==='loops'){const extra=Math.max(2,Math.round(N*.05));let done=0,tries=0;
          while(done<extra&&tries++<N*20){const i=rnd(N),x=i%c,y=(i/c)|0;if(rnd(2)){if(x<c-1&&right[i]){right[i]=0;done++}}else if(y<r-1&&down[i]){down[i]=0;done++}}}
      }
      const prev=new Int32Array(N).fill(-1),q=[0];prev[0]=0; /* shortest route for the answer key */
      while(q.length){const i=q.shift(),x=i%c,y=(i/c)|0,go=j=>{if(prev[j]<0){prev[j]=i;q.push(j)}};
        if(x<c-1&&!right[i])go(i+1);if(x>0&&!right[i-1])go(i-1);if(y<r-1&&!down[i])go(i+c);if(y>0&&!down[i-c])go(i-c)}
      const path=[];for(let i=N-1;i!==0;i=prev[i])path.push(i);path.push(0);
      msg('A fresh '+c+' \u00d7 '+r+' maze.');return{c,r,right,down,path};
    },
    draw({c,r,right,down,path}){
      const s=sc(),pad=14*s,cell=(W-pad*2)/c,t=$('zt').value.trim(),top=pad+(t?40*s:0)+22*s;
      sh.start(top+cell*r+30*s+pad);if(t)heading(t,pad);
      sh.font(14*s);x.textAlign='left';x.fillText('\u2193 Start',pad,top-12*s);x.textAlign='right';x.fillText('Finish \u2193',W-pad,top+cell*r+14*s);
      x.lineCap='square';x.lineWidth=Math.max(2,cell*.14);x.beginPath();
      x.moveTo(pad+cell,top);x.lineTo(W-pad,top);x.moveTo(pad,top);x.lineTo(pad,top+cell*r);
      for(let y=0;y<r;y++)for(let xx=0;xx<c;xx++){const i=y*c+xx,X=pad+xx*cell,Y=top+y*cell;
        if(right[i]){x.moveTo(X+cell,Y);x.lineTo(X+cell,Y+cell)}
        if(down[i]&&!(y===r-1&&xx===c-1)){x.moveTo(X,Y+cell);x.lineTo(X+cell,Y+cell)}}
      x.stroke();
      if($('za').checked){x.lineWidth=Math.max(2,cell*.25);x.lineCap='round';x.lineJoin='round';x.setLineDash([cell*.3,cell*.35]);x.beginPath();
        path.forEach((i,k)=>{const X=pad+(i%c+.5)*cell,Y=top+(((i/c)|0)+.5)*cell;k?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke();x.setLineDash([])}
    }
  };

  /* ---- bingo ---- */
  const bingo={
    make(){
      const items=[...new Set($('zb').value.split(/\n|,/).map(t=>t.trim()).filter(Boolean))],free=$('zf').checked,need=free?24:25,k=+$('zk').value;
      if(items.length<need){msg('Bingo needs at least '+need+' squares. You have '+items.length+'.');return null}
      const cards=[];for(let i=0;i<k;i++){const pick=shuffle(items.slice()).slice(0,need);if(free)pick.splice(12,0,'FREE');cards.push(pick)}
      msg(k+' bingo card'+(k>1?'s':'')+' from '+items.length+' squares.');return{cards};
    },
    draw({cards}){
      const s=sc(),pad=12*s,cell=(W-pad*2)/5,head=44*s,cardH=head+cell*5,gap=40*s;
      sh.start(pad+cards.length*cardH+(cards.length-1)*gap+pad);
      cards.forEach((card,ci)=>{const top=pad+ci*(cardH+gap);
        if(ci)sh.line(pad,top-gap/2,W-pad,top-gap/2,1.5*s,[8*s,6*s]);
        x.textAlign='center';sh.font(34*s,800);'BINGO'.split('').forEach((L,i)=>x.fillText(L,pad+(i+.5)*cell,top+head/2));
        x.lineWidth=2*s;
        card.forEach((t,i)=>{const cx=pad+(i%5)*cell,cy=top+head+((i/5)|0)*cell;x.strokeRect(cx,cy,cell,cell);
          let px=cell*.2,lines;do{lines=sh.wrap(t,cell-6*s,px,600);px-=1}while((lines.length*px*1.15>cell-6*s||lines.some(l=>x.measureText(l).width>cell-4*s))&&px>7*s);
          lines.forEach((l,j)=>x.fillText(l,cx+cell/2,cy+cell/2+(j-(lines.length-1)/2)*px*1.15))})});
    }
  };

  /* ---- riddles: deal from a shuffled deck so none repeat until all have been seen ---- */
  function dealRiddles(k){
    let deck=[];try{deck=JSON.parse(store.get('riddleDeck','[]')).filter(i=>i<RIDDLES.length)}catch(e){}
    const out=[];while(out.length<k){if(!deck.length)deck=shuffle([...RIDDLES.keys()]);out.push(deck.pop())}
    store.set('riddleDeck',JSON.stringify(deck));return{out,left:deck.length};
  }
  const riddles={
    make(){const k=+$('zrc').value,{out,left}=dealRiddles(k);msg(left+' of '+RIDDLES.length+' riddles still to come before any repeat.');return{list:out.map(i=>RIDDLES[i])}},
    draw({list}){
      const s=sc(),pad=16*s,max=W-pad*2,qPx=18*s,up=$('zu').checked;
      const qs=list.map(r=>sh.wrap(r[0],max-28*s,qPx,600)),ans=up?list.flatMap((r,i)=>sh.wrap((i+1)+'. '+r[1],max,12*s,500)):[];
      sh.start(pad+40*s+qs.reduce((h,q)=>h+q.length*qPx*1.3+50*s,0)+(up?upsideHeight(ans):0)+pad);
      let y=heading(title('Riddles'),pad);
      qs.forEach((q,i)=>{x.textAlign='left';sh.font(qPx,800);x.fillText((i+1)+'.',pad,y+qPx*.6);
        sh.font(qPx,600);q.forEach((l,j)=>x.fillText(l,pad+28*s,y+qPx*.6+j*qPx*1.3));
        y+=q.length*qPx*1.3+14*s;sh.line(pad+28*s,y+14*s,W-pad,y+14*s,1.5*s);y+=36*s});
      if(up)upsideDown(ans,y);
    }
  };

  /* ---- math ---- */
  function problem(op,L){
    if(op==='add'){const R=[[1,10,1,10],[10,99,1,9],[10,99,10,99],[100,999,100,999]][L],a=ri(R[0],R[1]),b=ri(R[2],R[3]);return{a,b,s:'+',ans:a+b}}
    if(op==='sub'){const R=[[2,10],[10,50],[20,99],[100,999]][L],a=ri(R[0],R[1]),b=[ri(0,a),ri(1,Math.min(20,a)),ri(10,a),ri(100,a)][L];return{a,b,s:'\u2212',ans:a-b}}
    if(op==='mul'){const R=[[0,5,1,5],[2,10,2,10],[2,12,2,12],[11,99,11,99]][L],a=ri(R[0],R[1]),b=ri(R[2],R[3]);return{a,b,s:'\u00d7',ans:a*b}}
    if(op==='div'){const R=[[1,5,1,5],[2,10,2,10],[2,12,2,20],[3,25,10,99]][L],d=ri(R[0],R[1]),q=ri(R[2],R[3]);return{a:d*q,b:d,s:'\u00f7',ans:q}}
    return problem(['add','sub','mul','div'][rnd(4)],L);
  }
  const NAMES=['Mia','Leo','Ava','Sam','Zoe','Max','Lily','Ben','Ruby','Theo','Nora','Eli'];
  const THINGS=['stickers','marbles','cookies','apples','trading cards','books','seashells','crayons','acorns','buttons','cupcakes','pennies'];
  const pickOne=a=>a[rnd(a.length)];
  function wordProblem(L){
    const op=L===0?pickOne(['add','sub']):pickOne(['add','sub','mul','div']),n=pickOne(NAMES),t=pickOne(THINGS);
    let m=pickOne(NAMES);while(m===n)m=pickOne(NAMES);
    let p;do{p=problem(op,Math.min(L,2))}while(p.a<1||p.b<1||p.ans<1);
    const T={
      add:[`${n} has ${p.a} ${t}. ${m} gives ${n} ${p.b} more. How many ${t} does ${n} have now?`,`${n} found ${p.a} ${t} on Monday and ${p.b} on Tuesday. How many ${t} did ${n} find in all?`,`There are ${p.a} ${t} in one box and ${p.b} in another. How many ${t} are there altogether?`],
      sub:[`${n} had ${p.a} ${t} and gave ${p.b} to ${m}. How many ${t} does ${n} have left?`,`There were ${p.a} ${t} on the table. ${n} took ${p.b} of them. How many are still on the table?`,`${n} has ${p.a} ${t}. ${m} has ${p.b}. How many more ${t} does ${n} have than ${m}?`],
      mul:[`There are ${p.a} bags with ${p.b} ${t} in each bag. How many ${t} are there in all?`,`${n} makes ${p.a} rows of ${t} with ${p.b} in each row. How many ${t} is that?`,`Each of ${p.a} friends brings ${p.b} ${t} to the party. How many ${t} come to the party?`],
      div:[`${n} shares ${p.a} ${t} equally among ${p.b} friends. How many ${t} does each friend get?`,`${p.a} ${t} are packed into boxes of ${p.b}. How many boxes are filled?`,`${n} puts ${p.a} ${t} into ${p.b} equal piles. How many ${t} are in each pile?`]
    }[op];
    return{text:pickOne(T),ans:p.ans};
  }
  const math={
    make(){const op=$('zop').value,L=+$('zl').value||0,k=+$('zmc').value,list=[];
      for(let i=0;i<k;i++)list.push(op==='word'?wordProblem(L):problem(op,L));
      msg(k+' new '+$('zl').selectedOptions[0].textContent.toLowerCase()+' problems.');return{op,list}},
    draw({op,list}){
      const s=sc(),pad=16*s,max=W-pad*2,up=$('zu').checked,ans=up?sh.wrap(list.map((p,i)=>(i+1)+') '+p.ans).join('   '),max,12*s,500):[];
      let y;
      if(op==='word'){
        const bPx=16*s,blocks=list.map(p=>sh.wrap(p.text,max-26*s,bPx,500));
        sh.start(pad+40*s+blocks.reduce((h,b)=>h+b.length*bPx*1.35+46*s,0)+(up?upsideHeight(ans):0)+pad);
        y=heading(title('Math practice'),pad);
        blocks.forEach((b,i)=>{x.textAlign='left';sh.font(bPx,800);x.fillText((i+1)+'.',pad,y+bPx*.7);
          sh.font(bPx,500);b.forEach((l,j)=>x.fillText(l,pad+26*s,y+bPx*.7+j*bPx*1.35));
          y+=b.length*bPx*1.35+10*s;sh.font(bPx,600);x.fillText('Answer:',pad+26*s,y+bPx*.7);
          sh.line(pad+26*s+x.measureText('Answer: ').width,y+bPx*1.1,W-pad,y+bPx*1.1,1.5*s);y+=36*s});
      }else{ /* worksheet style: two per row, numbers stacked like on paper */
        const cw=max/2,nPx=(list.some(p=>String(p.a).length>2||String(p.b).length>2)?26:30)*s,rowH=nPx*3.9,rows=Math.ceil(list.length/2);
        sh.start(pad+40*s+rows*rowH+(up?upsideHeight(ans):0)+pad);
        y=heading(title('Math practice'),pad);
        list.forEach((p,i)=>{const cx=pad+(i%2)*cw,cy=y+Math.floor(i/2)*rowH;
          x.textAlign='left';sh.font(13*s);x.fillText((i+1)+')',cx+4*s,cy+8*s);sh.font(nPx);
          if(p.s==='\u00f7'){x.textAlign='center';x.fillText(p.a+' \u00f7 '+p.b+' =',cx+cw/2,cy+nPx*1.2);sh.line(cx+cw*.25,cy+nPx*2.9,cx+cw*.75,cy+nPx*2.9,2*s);return}
          const rt=cx+cw*.72,wid=Math.max(x.measureText(String(p.a)).width,x.measureText(String(p.b)).width)+nPx*1.1;
          x.textAlign='right';x.fillText(String(p.a),rt,cy+nPx*.9);x.fillText(String(p.b),rt,cy+nPx*2);
          x.textAlign='left';x.fillText(p.s,rt-wid,cy+nPx*2);sh.line(rt-wid,cy+nPx*2.65,rt+2*s,cy+nPx*2.65,2.5*s)});
        y+=rows*rowH;
      }
      if(up)upsideDown(ans,y);
    }
  };

  /* ---- game rules ---- */
  let gameTag='';
  function listGames(){
    const q=$('gq').value.trim().toLowerCase(),box=$('gres');box.textContent='';
    const hits=GAMES.filter(g=>(!gameTag||g.t.includes(gameTag))&&(!q||(g.n+' '+g.t.join(' ')+' '+g.need+' '+g.how.join(' ')).toLowerCase().includes(q)));
    for(const g of hits)box.appendChild(resultButton(g.n,g.p+' players \u00b7 '+g.t.join(', '),()=>{puzzle={kind:'games',data:{g}};draw();$('zc').scrollIntoView({block:'start',behavior:'smooth'})}));
    msg(hits.length+' of '+GAMES.length+' games. Tap one to see its rules page.');
  }
  for(const t of['outdoor','indoor','party','car','quiet','cards','paper','little ones'])
    $('gtags').appendChild(chip(t,()=>{gameTag=gameTag===t?'':t;for(const b of $('gtags').children)b.setAttribute('aria-pressed',b.textContent===gameTag);listGames()}));
  $('gq').addEventListener('input',listGames);
  const games={
    make(){if(!$('gres').children.length)listGames();return{g:GAMES[rnd(GAMES.length)]}},
    draw({g}){
      const s=sc(),pad=16*s,max=W-pad*2,tPx=30*s,mPx=14*s,bPx=16*s;
      const tl=sh.wrap(g.n,max,tPx,800),meta=['Players: '+g.p,'You need: '+g.need,'Good for: '+g.t.join(', ')].flatMap(m=>sh.wrap(m,max,mPx,500)),st=g.how.map(h=>sh.stepWrap(h,bPx));
      sh.start(pad+tl.length*tPx*1.1+10*s+meta.length*mPx*1.4+18*s+sh.stepsHeight(st,bPx)+40*s+pad);
      let y=pad;x.textAlign='center';
      tl.forEach(l=>{sh.font(tPx,800);x.fillText(l,W/2,y+tPx*.55);y+=tPx*1.1});
      y+=10*s;sh.font(mPx,500);meta.forEach(l=>{x.fillText(l,W/2,y+mPx*.6);y+=mPx*1.4});
      y+=6*s;sh.line(pad,y,W-pad,y,2*s);y+=12*s;y=sh.steps(st,y,bPx);
      x.textAlign='center';sh.font(18*s,700);x.fillText('\u2605 Have fun! \u2605',W/2,y+18*s);
    }
  };

  const KINDS={words,maze,bingo,riddles,math,games};
  const BUTTON={games:'Random game',riddles:'New riddles',math:'New problems'};
  function draw(){if(!puzzle||!puzzle.data)return sh.placeholder('Add more squares to make a card');KINDS[puzzle.kind].draw(puzzle.data)}
  function render(fresh){
    const k=$('zy').value,answersKey=k==='words'||k==='maze',upside=k==='riddles'||k==='math';
    for(const el of document.querySelectorAll('[data-z]'))el.hidden=el.dataset.z!==k;
    $('zaw').hidden=!answersKey;$('zuw').hidden=!upside;$('ztw').hidden=k==='games'||k==='bingo';$('znew').textContent=BUTTON[k]||'New puzzle';
    if(fresh===true||!puzzle||puzzle.kind!==k)puzzle={kind:k,data:KINDS[k].make()};
    draw();
  }
  for(const id of['zy','zn','zh','zm','zms','zk','zf','zrc','zop','zl','zmc','zw','zb'])$(id).addEventListener('change',()=>render(true));
  for(const id of['za','zt','zu'])$(id).addEventListener('input',()=>render(false));
  $('znew').addEventListener('click',()=>render(true));
  registerTab('puzzle',{canvas:$('zc'),render:()=>render(false)});
})();
