/* Recipes tab: TheMealDB (free test key "1") turned into printable recipe cards */
const Recipes=(()=>{
  const API='https://www.themealdb.com/api/json/v1/1/',sh=sheet($('rc')),MEALS=new Map();let recipe=null;
  const meals=async path=>(await getJSON(path,[API])).meals||[];
  function list(items,label){
    const box=$('rres');box.textContent='';
    for(const m of items){MEALS.set(m.idMeal,Object.assign(MEALS.get(m.idMeal)||{},m));
      box.appendChild(resultButton(m.strMeal,[m.strCategory,m.strArea].filter(Boolean).join(' \u00b7 ')||'Tap to see the recipe',()=>open(m.idMeal)))}
    $('rmsg').textContent=items.length?items.length+' recipes '+label+'. Tap one to make a recipe card.':'No recipes found '+label+'. Try one simple word, like \u201cchicken\u201d or \u201ccake\u201d.';
  }
  async function search(q){
    q=q.trim();if(!q)return;$('rmsg').textContent='Searching\u2026';
    const [a,b]=await Promise.all([meals('search.php?s='+encodeURIComponent(q)).catch(()=>[]),meals('filter.php?i='+encodeURIComponent(q.replace(/\s+/g,'_'))).catch(()=>[])]);
    const seen=new Set();list([...a,...b].filter(m=>!seen.has(m.idMeal)&&seen.add(m.idMeal)).slice(0,60),'for \u201c'+q+'\u201d');
  }
  async function open(id){
    $('rmsg').textContent='Loading recipe\u2026';
    try{let m=MEALS.get(id);if(!m||!m.strInstructions){m=(await meals('lookup.php?i='+encodeURIComponent(id)))[0];if(!m)throw new Error('not found');MEALS.set(id,m)}use(m)}
    catch(e){$('rmsg').textContent='Couldn\u2019t load that recipe ('+errMsg(e)+'). Are you online?'}
  }
  function steps(text){
    let parts=String(text||'').split(/\r?\n+/).map(t=>t.trim()).filter(t=>t&&!/^(step\s*)?\d+[.):]?$/i.test(t))
      .map(t=>t.replace(/^(step\s*\d+\s*[-:.)]?\s*|\d+\s*[.)]\s+|[\u2022\-]\s+)/i,'').trim()).filter(Boolean);
    if(parts.length<3){const sent=parts.join(' ').match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g)||[];parts=[];for(let i=0;i<sent.length;i+=2)parts.push(sent.slice(i,i+2).join(' ').trim())}
    return parts;
  }
  function use(m){
    const ings=[];
    for(let i=1;i<=20;i++){const ing=(m['strIngredient'+i]||'').trim(),mea=(m['strMeasure'+i]||'').trim();
      if(ing)ings.push(!mea?ing:/^[\d\u00bc-\u00be\u2150-\u215e]/.test(mea)?mea+' '+ing:ing+' ('+mea+')')}
    recipe={m,title:m.strMeal,sub:[m.strCategory,m.strArea].filter(Boolean).join(' \u00b7 '),ings,steps:steps(m.strInstructions),img:null};
    $('rmsg').textContent='\u201c'+m.strMeal+'\u201d is ready to print.';render();$('rc').scrollIntoView({block:'start',behavior:'smooth'});
    loadPhoto();
  }
  function loadPhoto(){
    if(!recipe||recipe.img||recipe.noPic||!$('rpic').checked||!recipe.m.strMealThumb)return;
    const mine=recipe,im=new Image();im.crossOrigin='anonymous';im.onload=()=>{if(recipe===mine){recipe.img=im;render()}};im.src=recipe.m.strMealThumb;
  }
  function render(){
    if(!recipe)return sh.placeholder('Find a recipe to start');
    const R=recipe,s=sc(),pad=16*s,max=W-pad*2,tPx=26*s,hPx=19*s,bPx=15*s,box=$('rbox').checked,pic=$('rpic').checked&&R.img,x=sh.x;
    const tl=sh.wrap(R.title,max,tPx,800),ing=R.ings.map(t=>sh.wrap(t,max-(box?24*s:14*s),bPx,500)),st=R.steps.map(t=>sh.stepWrap(t,bPx));
    const picH=pic?Math.round(max*R.img.height/R.img.width):0;
    const h=pad+tl.length*tPx*1.1+(R.sub?22*s:6*s)+(pic?picH+14*s:0)+hPx*1.8+ing.reduce((a,l)=>a+l.length*bPx*1.35+5*s,0)+14*s+hPx*1.8+sh.stepsHeight(st,bPx)+50*s+pad;
    sh.start(h);let y=pad;
    tl.forEach(l=>{sh.font(tPx,800);x.fillText(l,W/2,y+tPx*.55);y+=tPx*1.1});
    if(R.sub){sh.font(13*s,500);x.fillText(R.sub,W/2,y+9*s);y+=22*s}else y+=6*s;
    if(pic){
      try{x.drawImage(R.img,pad,y,max,picH);toInk(x,Math.round(pad),Math.round(y),Math.round(max),picH,{brightness:20});y+=picH+14*s}
      catch(e){R.img=null;R.noPic=true;$('rmsg').textContent='This recipe\u2019s photo can\u2019t be printed, so it\u2019s left out.';return render()}
    }
    const head=t=>{x.textAlign='left';sh.font(hPx,800);x.fillText(t,pad,y+hPx*.6);y+=hPx*1.1;sh.line(pad,y,W-pad,y,2*s);y+=hPx*.7};
    head('Ingredients');
    for(const lines of ing){const x0=pad+(box?24*s:14*s);
      if(box){x.lineWidth=1.5*s;x.strokeRect(pad,y+bPx*.15,bPx*.85,bPx*.85)}else{x.beginPath();x.arc(pad+4*s,y+bPx*.6,3*s,0,Math.PI*2);x.fill()}
      x.textAlign='left';sh.font(bPx,500);lines.forEach((l,j)=>x.fillText(l,x0,y+bPx*.6+j*bPx*1.35));y+=lines.length*bPx*1.35+5*s}
    y+=14*s;head('Steps');y=sh.steps(st,y,bPx);
    x.textAlign='center';sh.font(16*s,700);x.fillText('\u2605 Cook with a grown-up! \u2605',W/2,y+22*s);
  }
  $('rf').addEventListener('submit',e=>{e.preventDefault();$('rq').blur();search($('rq').value)});
  $('rrand').addEventListener('click',async()=>{$('rmsg').textContent='Picking a surprise\u2026';try{use((await meals('random.php'))[0])}catch(e){$('rmsg').textContent='Couldn\u2019t get a recipe ('+errMsg(e)+'). Are you online?'}});
  for(const [label,cat] of [['Breakfast','Breakfast'],['Dessert','Dessert'],['Pasta','Pasta'],['Chicken','Chicken'],['Vegetarian','Vegetarian'],['Sides','Side'],['Starters','Starter'],['Seafood','Seafood']])
    $('rchips').appendChild(chip(label,async()=>{$('rmsg').textContent='Loading '+label.toLowerCase()+'\u2026';try{list(await meals('filter.php?c='+encodeURIComponent(cat)),'in '+label)}catch(e){$('rmsg').textContent='Couldn\u2019t load '+label+' ('+errMsg(e)+').'}}));
  $('rpic').addEventListener('change',()=>{loadPhoto();render()});
  $('rbox').addEventListener('change',render);
  registerTab('recipe',{canvas:$('rc'),render});
})();
