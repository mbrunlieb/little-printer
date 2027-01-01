/* Recipes tab. Recipes come from four places, and all end up as the same kind of card:
   Nina's cookbook (data/cookbook.js), TheMealDB, the Wikibooks Cookbook, and recipes pasted or typed in and saved in this browser.
   A card is {title, sub, ings[], steps[], thumb, credit}. An ingredient ending in ":" prints as a small heading. */
const Recipes=(()=>{
  const MDB='https://www.themealdb.com/api/json/v1/1/',WB='https://en.wikibooks.org/w/api.php?format=json&formatversion=2&origin=*&';
  const sh=sheet($('rc')),MEALS=new Map();let recipe=null,job=0,easy=false,lastList=null;
  const msg=t=>{$('rmsg').textContent=t};
  const uniq=(list,key)=>{const seen=new Set();return list.filter(r=>{const k=key(r);return !seen.has(k)&&seen.add(k)})};

  /* ---- Results: each row is {title, sub, open} ---- */
  function list(rows,label,note=''){
    const box=$('rres');box.textContent='';box.scrollTop=0;
    for(const r of rows)box.appendChild(resultButton(r.title,r.sub,r.open));
    msg((rows.length?rows.length+(rows.length===1?' recipe ':' recipes ')+label+'. Tap one to make a recipe card.':'No recipes found '+label+'. Try one simple word, like \u201cchicken\u201d or \u201ccake\u201d.')+note);
  }
  /* Show what is built in straight away, then add the websites' recipes when they arrive. A newer search wins. */
  async function gather(label,local,remote,again){
    const j=++job;lastList=again;list(local,label);
    if(!remote.length)return;
    msg('Searching\u2026');
    const got=await Promise.allSettled(remote);if(j!==job)return;
    const lists=got.map(g=>g.status==='fulfilled'?g.value:[]),mixed=[];
    for(let i=0;lists.some(l=>i<l.length);i++)for(const l of lists)if(l[i])mixed.push(l[i]);
    const failed=got.filter(g=>g.status==='rejected').map(g=>errMsg(g.reason)),all=[...local,...mixed];
    if(!all.length&&failed.length){$('rres').textContent='';return msg(failed.join(' '))}
    list(all,label,failed.length?' '+failed.join(' '):'');
  }

  /* ---- Nina's cookbook ---- */
  const HEAT={none:'No cooking',microwave:'Microwave',stove:'Stove',oven:'Oven'};
  const isEasy=r=>r.heat==='none'||r.heat==='microwave'||(r.steps.length<=4&&r.ings.length<=6);
  const ninaRow=r=>({title:r.title,sub:['Nina\u2019s cookbook',r.time,HEAT[r.heat]].join(' \u00b7 '),
    open:()=>use({title:r.title,sub:[r.makes,r.time,HEAT[r.heat]].join(' \u00b7 '),ings:r.ings,steps:r.steps})});
  const nina=test=>COOKBOOK.filter(r=>(!easy||isEasy(r))&&test(r)).map(ninaRow);
  const stem=w=>w.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]/g,'').replace(/ies$/,'y').replace(/(o|ch|sh|ss|x)es$/,'$1').replace(/([^s])s$/,'$1');
  const stems=t=>t.split(/[\s-]+/).map(stem).filter(Boolean);
  function matcher(q){const need=stems(q);return r=>{const have=stems([r.title,r.section||'',...r.ings].join(' '));return need.every(n=>have.some(h=>h===n||(n.length>3&&h.startsWith(n))))}}

  /* ---- My own recipes, kept in this browser ---- */
  const mine=()=>{try{const a=JSON.parse(store.get('rmine','[]'));return Array.isArray(a)?a:[]}catch(e){return[]}};
  const ownRow=r=>({title:r.title,sub:['My recipe',r.sub].filter(Boolean).join(' \u00b7 '),open:()=>{fill(r);setMode('paste',true);use(r)}});

  /* ---- TheMealDB (free test key "1") ---- */
  const meals=async path=>{let j;try{j=await getJSON(path,[MDB])}catch(e){throw new Error('TheMealDB didn\u2019t answer.')}return Array.isArray(j.meals)?j.meals:[]};
  const mealRow=m=>{MEALS.set(m.idMeal,Object.assign(MEALS.get(m.idMeal)||{},m));
    return{id:m.idMeal,title:m.strMeal,sub:['TheMealDB',m.strCategory,m.strArea].filter(Boolean).join(' \u00b7 '),open:()=>openMeal(m.idMeal)}};
  const mealFilter=async(k,v)=>(await meals('filter.php?'+k+'='+encodeURIComponent(v))).map(mealRow);
  async function mealSearch(q){
    const [a,b]=await Promise.allSettled([meals('search.php?s='+encodeURIComponent(q)).then(l=>l.map(mealRow)),mealFilter('i',q.replace(/\s+/g,'_'))]);
    if(a.status==='rejected'&&b.status==='rejected')throw a.reason;
    return uniq([...(a.value||[]),...(b.value||[])],r=>r.id).slice(0,60);
  }
  async function openMeal(id){
    const j=++job;msg('Loading recipe\u2026');
    try{let m=MEALS.get(id);if(!m||!m.strInstructions){m=(await meals('lookup.php?i='+encodeURIComponent(id)))[0];if(!m)throw new Error('not found');MEALS.set(id,m)}
      if(j===job)use(mealCard(m))}
    catch(e){if(j===job)msg('Couldn\u2019t load that recipe. '+errMsg(e))}
  }
  function mealCard(m){
    const ings=[];
    for(let i=1;i<=20;i++){const ing=(m['strIngredient'+i]||'').trim(),mea=(m['strMeasure'+i]||'').trim();
      if(ing)ings.push(!mea?ing:/^[\d\u00bc-\u00be\u2150-\u215e]/.test(mea)?mea+' '+ing:ing+' ('+mea+')')}
    return{title:m.strMeal,sub:[m.strCategory,m.strArea].filter(Boolean).join(' \u00b7 '),ings,steps:steps(m.strInstructions),thumb:m.strMealThumb};
  }

  /* ---- Wikibooks Cookbook (MediaWiki API, text is CC BY-SA 4.0 so the card carries a credit) ---- */
  const LEVELS=['Very Easy','Easy','Medium','Difficult','Very Difficult'],EASYCAT='incategory:"Very Easy recipes|Easy recipes"';
  const quote=q=>q.replace(/["\\:|~*?!()[\]{}<>]/g,' ').replace(/(^|\s)-+/g,' ').trim();
  const levelOf=names=>LEVELS.find(l=>names.some(n=>n.replace(/_/g,' ').replace(/^Category:/,'').toLowerCase()===l.toLowerCase()+' recipes'));
  /* This is a family printer: leave out the cannabis and cocktail pages */
  const FAMILY=' -cannabis -marijuana -cocktail -vodka -tequila',SOFT=FAMILY+' -rum -gin -whiskey -whisky -liqueur -beer -wine -brandy';
  /* Wikibooks limits how often it can be asked (error 429), so remember answers and don't retry */
  const SEEN=new Map();
  async function wikiGet(p){const k=String(p),keep=!/sort=random/.test(k);if(SEEN.has(k))return SEEN.get(k);
    try{const j=await getJSON(WB+k);if(keep&&!j.error)SEEN.set(k,j);return j}
    catch(e){throw new Error('Wikibooks didn\u2019t answer. It may be busy, so try again in a minute.')}}
  async function wiki(search,{sort='relevance',n=50}={}){
    const p=new URLSearchParams({action:'query',generator:'search',gsrnamespace:'102',gsrlimit:String(n),gsrsort:sort,
      gsrsearch:'hastemplate:"Recipe summary" '+(easy?EASYCAT+' ':'')+search+(/beverages/.test(search)?SOFT:FAMILY),prop:'categories',cllimit:'max',clcategories:LEVELS.map(l=>'Category:'+l+' recipes').join('|')});
    const j=await wikiGet(p);if(j.error)throw new Error(j.error.info||j.error.code);
    return((j.query&&j.query.pages)||[]).sort((a,b)=>a.index-b.index).filter(w=>/^Cookbook:(?!Policy)/.test(w.title)).map(w=>{
      const title=w.title.replace(/^Cookbook:/,''),lv=levelOf((w.categories||[]).map(c=>c.title));
      return{title,sub:['Wikibooks',lv].filter(Boolean).join(' \u00b7 '),page:w.title,open:()=>openWiki(w.title)}});
  }
  async function wikiCard(page){
    const j=await wikiGet(new URLSearchParams({action:'parse',page,prop:'text|categories',redirects:'1',disableeditsection:'1',disabletoc:'1'}));
    if(j.error)throw new Error(j.error.info||j.error.code);
    return readWiki(j.parse.title,j.parse.text,(j.parse.categories||[]).map(c=>c.category||''));
  }
  async function openWiki(page){
    const j=++job;msg('Loading recipe\u2026');
    try{const r=await wikiCard(page);if(j!==job)return;
      if(!r.ings.length||!r.steps.length)return msg('That page doesn\u2019t have a full recipe on it. Please try another one.');use(r)}
    catch(e){if(j===job)msg('Couldn\u2019t load that recipe. '+errMsg(e))}
  }
  /* Turn a Wikibooks page into a card. The page is parsed but never added to the app. */
  function readWiki(page,html,cats){
    const title=page.replace(/^Cookbook:/,''),doc=new DOMParser().parseFromString(html,'text/html');
    const clean=t=>t.replace(/\[(\d+|note \d+|citation needed)\]/gi,'').replace(/\s+/g,' ').replace(/\s+([,.;:!?)])/g,'$1').replace(/\(\s+/g,'(').trim();
    /* summary box: servings, time and photo */
    const facts={};let thumb=null;
    const box=doc.querySelector('.infobox,table[class*=recipe],[class*=recipe-summary]');
    if(box)for(const tr of box.querySelectorAll('tr')){const c=[...tr.children];if(c.length===2)facts[clean(c[0].textContent).toLowerCase().replace(/:$/,'')]=clean(c[1].textContent)}
    for(const im of (box||doc).querySelectorAll('img')){const w=+im.getAttribute('width')||0,h=+im.getAttribute('height')||0,src=im.getAttribute('src')||'';
      if(w>=120&&h>=80&&/^(https:)?\/\/(upload|thumb)\.wikimedia\.org\//.test(src)){thumb=src.replace(/^\/\//,'https://');break}}
    doc.querySelectorAll('style,script,sup.reference,.reference,.noprint,.mw-editsection,.navbox,.toc,figure,.thumb,.gallery,.infobox').forEach(e=>e.remove());if(box)box.remove();
    const ings=[],step=[];let part=null,ingLv=0,skip=0,name='',paras=[];
    const flush=()=>{if(part==='s'&&paras.length)step.push(...steps(paras.join('\n')));paras=[]};
    const own=li=>{const c=li.cloneNode(true);c.querySelectorAll('ul,ol,dl').forEach(e=>e.remove());return clean(c.textContent)};
    for(const e of doc.body.querySelectorAll('h2,h3,h4,h5,li,p,dt,dd,table')){
      if(/^H\d$/.test(e.tagName)){
        const lv=+e.tagName[1],t=clean(e.textContent);if(skip&&lv>skip)continue;
        flush();skip=0;
        if(/^(variation|alternat|optional|note|tip|see also|reference|source|external|nutrition|history|serving sugg|warning|gallery|similar|conversion|equipment)/i.test(t)){skip=lv;part=null;continue}
        if(/ingredient/i.test(t)){part='i';ingLv=lv;if(ings.length){const n=clean(t.replace(/ingredients?( for| list)?/i,''))||name;if(n)ings.push(n+':')}}
        else if(part==='i'&&lv>ingLv)ings.push(t.replace(/:$/,'')+':');
        else if(/^(procedure|direction|method|preparation|instruction|step|cooking|how to|making|assembl|baking|to (make|serve|cook))/i.test(t))part='s';
        else if(part&&lv>2){if(part==='i')ings.push(t.replace(/:$/,'')+':')}
        else{part=null;name=t}
        continue}
      if(skip||!part||e.parentElement.closest('table'))continue;
      if(e.tagName==='TABLE'){if(part==='i')ings.push(...tableRows(e,clean));continue}
      if(e.tagName==='LI'){
        if(part==='i'){const t=own(e);if(t)ings.push(e.querySelector('ul,ol')?t.replace(/:$/,'')+':':t)}
        else if(!e.parentElement.closest('li')){flush();const parts=[own(e),...[...e.querySelectorAll('li')].map(own)].filter(Boolean),t=parts.join(' ');if(t.length>220)step.push(...parts);else if(t)step.push(t)}
        continue}
      if(e.closest('li'))continue;
      const t=clean(e.textContent);if(!t)continue;
      if(part==='i'){if(t.length<50&&(/:$/.test(t)||e.tagName==='DT'||(e.querySelector('b')&&clean(e.querySelector('b').textContent)===t)))ings.push(t.replace(/:$/,'')+':');else if(e.tagName==='DD')ings.push(t)}
      else if(!/:$/.test(t))paras.push(t);
    }
    flush();
    const lv=levelOf(cats),raw=facts.servings||facts.yield,time=facts.time,serves=raw&&/^\d/.test(raw)&&!/serving/i.test(raw)?(facts.servings?'Serves ':'Makes ')+raw:raw;
    return{title,sub:[serves&&serves.length<40?serves:'',time&&time.length<50?time:'',lv].filter(Boolean).join(' \u00b7 '),
      ings:ings.filter((t,i)=>!/:$/.test(t)||(i+1<ings.length&&!/:$/.test(ings[i+1]))),steps:step,thumb,credit:['From the Wikibooks Cookbook','en.wikibooks.org \u00b7 CC BY-SA 4.0']};
  }
  function tableRows(table,clean){
    const rows=[...table.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>clean(c.textContent))),out=[];if(!rows.length)return out;
    let head=rows[0].map(t=>t.toLowerCase()),at=head.findIndex(t=>/ingredient|item|name/.test(t));if(at>=0)rows.shift();else{head=[];at=0}
    for(const r of rows){const n=r[at];if(!n||/^total/i.test(n))continue;
      if(r.length===1){out.push(n.replace(/:$/,'')+':');continue}
      const amt=r.find((t,i)=>i!==at&&/\d|[\u00bc-\u00be\u2150-\u215e]/.test(t)&&!/%|percent|note|baker/.test(head[i]||'')&&!/%$/.test(t));out.push(amt?amt.replace(/ ?\bea\.?$/,'')+' '+n:n)}
    return out;
  }

  /* ---- Steps: one per line, or pairs of sentences when it is one long paragraph ---- */
  const unnumber=t=>t.replace(/^(step\s*\d+\s*[-:.)]?\s*|\d+\s*[.)]\s+|[\u2022\u25cf\u25aa\u2013*-]\s+)/i,'').trim();
  function steps(text){
    let parts=String(text||'').split(/\r?\n+/).map(t=>t.trim()).filter(t=>t&&!/^(step\s*)?\d+[.):]?$/i.test(t)).map(unnumber).filter(Boolean);
    if(parts.length<3&&parts.join(' ').length>160){const sent=parts.join(' ').match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g)||[];parts=[];for(let i=0;i<sent.length;i+=2)parts.push(sent.slice(i,i+2).map(t=>t.trim()).join(' '))}
    return parts;
  }

  /* ---- Paste any recipe: sort pasted text into a name, ingredients and steps ---- */
  const FR='\u00bc-\u00be\u2150-\u215e',ITEM=new RegExp('^(\\d|['+FR+']|(a|an|one|two|three|four|half|some)\\s|pinch|dash|handful|salt\\b|pepper\\b)','i');
  const H_ING=/^(the\s+)?(ingredients?|what you.{0,4} need|you.{0,4} need|shopping list)\b[^.]{0,30}$/i;
  const H_STEP=/^(the\s+)?(instructions?|directions?|method|steps?|preparation|procedure|what to do|how to (make|cook|prepare)\b[^.]{0,40}|cooking instructions)\s*:?$/i;
  const H_END=/^(notes?|recipe notes|tips?( and tricks)?|nutrition(al)?\b.{0,30}|video|comments?|reviews?|did you make this.*|you may also like.*|more recipes.*|related.*|equipment|storage|faqs?|leave a (comment|reply).*|keywords?\b.*|tried this recipe.*)\s*:?$/i;
  const JUNK=/^(print( recipe)?|pin( recipe| it)?|save( recipe)?|share|rate( this)?( recipe)?|jump to (recipe|video).*|advertisement|ad|cook mode.*|prevent your screen.*|us customary.*|metric|([\d.]+\s*)?x|(1x\s*)?2x(\s*3x)?|1x2x3x|scale|email|facebook|pinterest|by .{0,40}|[\d.]+ from \d+ .*|[\u2605\u2606\s]+|deselect all|select all|https?:\/\/\S+)$/i;
  const FACT=/^(serves|servings?|makes|yields?|prep(aration)? time|cook(ing)? time|total time|time|active time|ready in)\b\s*[:\-]?\s*(.*)$/i;
  function sortOut(raw){
    const lines=String(raw).replace(/\u00a0/g,' ').split(/\r?\n/).map(t=>t.replace(/^#+\s*|\*\*/g,'').replace(/^[\s\u2022\u25cf\u25e6\u25aa\u25a2\u25a1\u2610\u2611\u2713\u2714\u00b7*]+/,'').replace(/^-\s+/,'').replace(/^\[[ x]?\]\s*/i,'').trim()).filter(t=>t&&!JUNK.test(t));
    const facts={},body=[];
    for(let i=0;i<lines.length;i++){const m=lines[i].match(FACT);
      if(m&&lines[i].length<60&&!/^(time|makes|serves)\s+(to|the|a)\b/i.test(lines[i])){let v=m[4]||'';if(!v&&lines[i+1]&&/^\d/.test(lines[i+1])&&lines[i+1].length<30)v=lines[++i];
        if(v){const k=m[1].toLowerCase();facts[/^(serv|make|yield)/.test(k)?'serves':/^(total|time|ready)/.test(k)?'total':/^prep/.test(k)?'prep':'cook']=[k,v];continue}}
      body.push(lines[i])}
    /* blogs say "ingredients" more than once: use the heading followed by the most ingredient-looking lines */
    let best=-1,score=0;
    body.forEach((t,i)=>{if(!H_ING.test(t))return;let n=0;for(let k=i+1;k<body.length&&!H_STEP.test(body[k])&&!H_ING.test(body[k])&&!H_END.test(body[k]);k++)if(ITEM.test(body[k])&&body[k].length<120)n++;if(n>=score){score=n;best=i}});
    const ings=[],st=[];let part=best>=0?'i':null;
    const numbered=t=>/^(step\s*)?\d+\s*[.)]\s+\D/i.test(t),amount=t=>ITEM.test(t)&&!numbered(t)&&t.length<100&&!/[.!]$/.test(t);
    const first=best>=0?body.slice(0,best):body;
    let title=first.find(t=>!H_ING.test(t)&&!H_STEP.test(t)&&!H_END.test(t)&&!amount(t)&&t.length<90)||'';
    for(let i=best>=0?best+1:0;i<body.length;i++){const t=body[i];
      if(H_ING.test(t)){if(best<0||st.length)continue;part='i';continue}
      if(H_STEP.test(t)){part='s';continue}
      if(H_END.test(t)){if(st.length)break;part=null;continue}
      if(best<0&&part!=='s'){ /* no "Ingredients" heading: amounts first, then everything after is steps */
        if(t===title&&!ings.length)continue;
        if(amount(t)||(ings.length&&t.length<30&&/:$/.test(t))){ings.push(t);continue}
        if(!ings.length&&!numbered(t))continue;part='s'}
      if(part==='i'){if(numbered(t)&&ings.length){part='s';st.push(t)}else ings.push(t)}
      else if(part==='s')st.push(t)}
    title=title.replace(/^(recipe|title|name)\s*:\s*/i,'');
    const s=facts.serves,time=facts.total||facts.cook||facts.prep,cap=w=>w[0].toUpperCase()+w.slice(1);
    return{title,ings,steps:steps(st.join('\n')),sub:[s&&(/^\d+([\s\u2013-]+\d+)?$/.test(s[1])?'Serves '+s[1]:/^(serves|makes)/.test(s[0])?cap(s[0])+' '+s[1]:s[1]),time&&time[1]].filter(Boolean).join(' \u00b7 ')};
  }
  const rows=id=>$(id).value.split('\n').map(t=>t.trim()).filter(Boolean);
  const typed=()=>({title:$('rpn').value.trim()||'My recipe',sub:$('rpu').value.trim(),ings:rows('rpi'),steps:rows('rps').map(unnumber)});
  function fill(r){$('rpn').value=r.title;$('rpu').value=r.sub||'';$('rpi').value=r.ings.join('\n');$('rps').value=r.steps.join('\n');
    for(const id of OWN)store.set(id,$(id).value)}
  const OWN=['rpn','rpu','rpi','rps'];
  const hasTyped=()=>rows('rpi').length||rows('rps').length;
  $('rpgo').addEventListener('click',async()=>{
    if(!$('rpa').value.trim())return msg('Paste a recipe into the big box first.');
    const r=sortOut($('rpa').value);
    if(!r.ings.length&&!r.steps.length)return msg('I couldn\u2019t find ingredients or steps in that. You can copy them into the boxes below.');
    if(hasTyped()&&!mine().some(m=>m.title===$('rpn').value.trim())&&!await askSure('Replace the recipe in the boxes below?','Yes, replace it'))return;
    fill(r);use(typed());
    msg(r.ings.length&&r.steps.length?'Check the boxes and fix anything that looks wrong. The card changes as you type.':'I only found the '+(r.ings.length?'ingredients':'steps')+'. Add the rest in the boxes below.');
  });
  for(const id of OWN)$(id).addEventListener('input',()=>{if(hasTyped()){recipe=typed();render()}});
  $('rpsv').addEventListener('click',()=>{
    if(!hasTyped())return msg('Paste or type a recipe first.');
    const r=typed(),all=mine().filter(m=>m.title.toLowerCase()!==r.title.toLowerCase());all.push(r);all.sort((a,b)=>a.title.localeCompare(b.title));
    store.set('rmine',JSON.stringify(all));$('rpn').value=r.title;store.set('rpn',r.title);use(r);showMine();
    msg(mine().some(m=>m.title===r.title)?'Saved \u201c'+r.title+'\u201d in this browser.':'This browser wouldn\u2019t save it. You can still print it.');
  });
  $('rpdl').addEventListener('click',async()=>{
    const t=$('rpn').value.trim(),hit=mine().find(m=>m.title===t);
    if(hit&&!await askSure('Delete \u201c'+t+'\u201d from your recipes?','Yes, delete it'))return;
    if(!hit&&hasTyped()&&!await askSure('Empty the recipe boxes?','Yes, empty them'))return;
    if(hit)store.set('rmine',JSON.stringify(mine().filter(m=>m.title!==t)));
    fill({title:'',ings:[],steps:[]});$('rpa').value='';recipe=null;render();showMine();msg(hit?'Deleted \u201c'+t+'\u201d.':'Ready for a new recipe.');
  });
  function showMine(){++job;list(mine().map(ownRow),'saved');if(!mine().length)msg('Your saved recipes will show up here. They stay in this browser.')}

  /* ---- Searching and browsing ---- */
  function search(q){
    q=q.trim();if(!q)return easy?browseEasy():undefined;
    const has=matcher(q),w=quote(q);
    return gather('for \u201c'+q+'\u201d',[...(easy?[]:mine().filter(has).map(ownRow)),...nina(has)],[...(easy?[]:[mealSearch(q)]),...(w?[wiki(w)]:[])],()=>search(q));
  }
  function browseEasy(){return gather('marked easy',shuffle(nina(()=>true)).slice(0,12),[wiki('',{sort:'random'})],browseEasy)}
  const kind=(label,cat,wk,section)=>gather('in '+label,nina(section?r=>r.section===section:matcher(label)),
    [...(easy||!cat?[]:[mealFilter('c',cat)]),wiki(wk,{sort:'random'})],()=>kind(label,cat,wk,section));
  async function surprise(){
    const j=++job;msg('Picking a surprise\u2026');
    const own=()=>{const l=COOKBOOK.filter(r=>!easy||isEasy(r));ninaRow(l[rnd(l.length)]).open()};
    const fromWiki=async()=>{for(const w of (await wiki('',{sort:'random',n:5})).slice(0,3)){const r=await wikiCard(w.page);if(r.ings.length>1&&r.steps.length)return r}throw new Error('no recipe')};
    const pick=rnd(3);
    if(pick===0)return own();
    try{const r=easy||pick===1?await fromWiki():mealCard((await meals('random.php'))[0]);if(j===job)use(r)}catch(e){if(j===job)own()}
  }
  $('rf').addEventListener('submit',e=>{e.preventDefault();$('rq').blur();search($('rq').value)});
  $('rrand').addEventListener('click',surprise);
  $('reasy').addEventListener('click',()=>{easy=!easy;$('reasy').setAttribute('aria-pressed',easy);
    if(lastList&&$('rres').childElementCount)lastList();else if(easy)browseEasy()});
  const cat=(...names)=>'incategory:"'+names.join('|')+'"';
  for(const k of [['Breakfast','Breakfast',cat('Breakfast recipes'),'Breakfast'],['Dessert','Dessert',cat('Dessert recipes','Recipes for cake'),'No-bake treats'],['Cake',null,cat('Recipes for cake'),'Mug cakes'],['Cookies',null,cat('Recipes for cookies')],
    ['Bread',null,cat('Recipes for bread')],['Soup',null,cat('Recipes for soup','Soup recipes')],['Pasta','Pasta','pasta'],['Chicken','Chicken','intitle:chicken'],['Vegetarian','Vegetarian',cat('Vegetarian recipes')],
    ['Sides','Side',cat('Side dish recipes')],['Starters','Starter',cat('Appetizer recipes','Snack recipes'),'Snacks'],['Seafood','Seafood','intitle:/fish|shrimp|salmon|tuna|prawn|crab/i'],['Drinks',null,cat('Recipes for beverages'),'Drinks']])
    $('rchips').appendChild(chip(k[0],()=>kind(...k)));

  const SECTIONS=[...new Set(COOKBOOK.map(r=>r.section))];
  const section=s=>{++job;lastList=()=>section(s);list(nina(r=>!s||r.section===s),s?'in '+s:'in Nina\u2019s cookbook')};
  $('rnina').appendChild(chip('All',()=>section('')));
  for(const s of SECTIONS)$('rnina').appendChild(chip(s,()=>section(s)));
  $('rnina').appendChild(chip('No cooking needed',()=>{++job;list(COOKBOOK.filter(r=>r.heat==='none').map(ninaRow),'with no cooking')}));

  /* ---- Countries ---- */
  /* button (and Wikibooks category), then TheMealDB's name for the country if it has recipes from there */
  const LANDS=[['American','United States'],['Argentine','Argentina'],['Australian','Australia'],['Brazilian','Brazil'],['British','United Kingdom'],['Canadian','Canada'],['Chinese','China'],['Dutch','Netherlands'],['Egyptian','Egypt'],['Ethiopian'],['Filipino','Philippines'],['French','France'],['German'],['Greek','Greece'],['Indian','India'],['Irish','Ireland'],['Italian','Italy'],['Jamaican','Jamaica'],['Japanese','Japan'],['Kenyan','Kenya'],['Korean'],['Malaysian','Malaysia'],['Mexican','Mexico'],['Moroccan','Morocco'],['Nigerian'],['Norwegian','Norway'],['Polish','Poland'],['Portuguese','Portugal'],['Russian','Russia'],['Spanish','Spain'],['Swedish'],['Thai','Thailand'],['Turkish','Turkey'],['Ukrainian','Ukraine'],['Vietnamese','Vietnam']];
  const land=(l,c)=>gather('that are '+l,[],[...(easy||!c?[]:[mealFilter('a',c)]),wiki('incategory:"'+l+' recipes"',{sort:'random'})],()=>land(l,c));
  for(const [l,c] of LANDS)$('rlands').appendChild(chip(l,()=>land(l,c)));

  /* ---- What's in the fridge? ---- */
  const FOODS=['Chicken','Ground beef','Eggs','Cheese','Milk','Bread','Rice','Pasta','Potatoes','Tomatoes','Carrots','Broccoli','Beans','Peppers','Apples','Bananas','Berries','Yogurt','Peanut butter','Chocolate','Oats','Tuna'];
  /* names TheMealDB uses for the same thing */
  const MDBNAME={'Ground beef':['Minced Beef','Ground Beef'],Chicken:['Chicken','Chicken Breast','Chicken Thighs'],Cheese:['Cheese','Cheddar Cheese','Parmesan'],Pasta:['Spaghetti','Penne Rigate','Macaroni'],Peppers:['Red Pepper','Green Pepper'],Beans:['Kidney Beans','Black Beans'],Bananas:['Banana'],Berries:['Strawberries','Blueberries','Raspberries'],Chocolate:['Dark Chocolate','Milk Chocolate','Chocolate Chips'],Yogurt:['Yogurt','Greek Yogurt']};
  /* so "cheese" doesn't find cream cheese, and "peppers" doesn't find salt and pepper */
  const NOTFOOD=/cream cheese|salt and pepper|crispy rice cereal|pita bread|chicken broth|or chicken/gi;
  const picked=new Set(),foodChips=new Map(),CACHE=new Map();
  function addFood(f){if(foodChips.has(f))return foodChips.get(f);
    const b=chip(f,()=>{picked.has(f)?picked.delete(f):picked.add(f);b.setAttribute('aria-pressed',picked.has(f));store.set('rfridge',JSON.stringify([...picked]))});
    b.setAttribute('aria-pressed','false');foodChips.set(f,b);$('rfoods').appendChild(b);return b}
  FOODS.forEach(addFood);
  try{for(const f of JSON.parse(store.get('rfridge','[]')))if(typeof f==='string'&&f.length<40)addFood(f).click()}catch(e){}
  const mealsWith=f=>{if(!CACHE.has(f)){const p=Promise.all((MDBNAME[f]||[f]).map(n=>meals('filter.php?i='+encodeURIComponent(n.replace(/\s+/g,'_'))))).then(l=>uniq(l.flat(),m=>m.idMeal));p.catch(()=>CACHE.delete(f));CACHE.set(f,p)}return CACHE.get(f)};
  function fridge(){
    const foods=[...picked];if(!foods.length)return msg('Tap the foods you have first.');
    const tests=foods.map(f=>[f,matcher(f)]),uses=l=>'Uses '+l.map(f=>f.toLowerCase()).join(', ');
    const local=COOKBOOK.filter(r=>!easy||isEasy(r)).map(r=>({r,hit:tests.filter(([,t])=>t({title:'',ings:r.ings.map(t=>t.replace(NOTFOOD,''))})).map(([f])=>f)})).filter(x=>x.hit.length).sort((a,b)=>b.hit.length-a.hit.length)
      .filter((x,i,a)=>x.hit.length===a[0].hit.length||i<10).map(x=>({...ninaRow(x.r),sub:'Nina\u2019s cookbook \u00b7 '+uses(x.hit)}));
    const fromMeals=async()=>{const all=new Map();
      for(const [f,l] of await Promise.all(foods.map(async f=>[f,await mealsWith(f)])))for(const m of l){if(!all.has(m.idMeal))all.set(m.idMeal,{m,hit:[]});all.get(m.idMeal).hit.push(f)}
      return[...all.values()].sort((a,b)=>b.hit.length-a.hit.length).slice(0,40).map(x=>({...mealRow(x.m),sub:'TheMealDB \u00b7 '+uses(x.hit)}))};
    const fromWiki=async()=>(await wiki(foods.map(quote).filter(Boolean).join(' '),{n:30})).map(r=>({...r,sub:r.sub+' \u00b7 '+uses(foods)}));
    return gather('for what you have',local,[...(easy?[]:[fromMeals()]),fromWiki()],fridge);
  }
  $('rff').addEventListener('submit',e=>{e.preventDefault();const f=$('rfq').value.trim().slice(0,39);$('rfq').value='';$('rfq').blur();
    if(f){const name=f[0].toUpperCase()+f.slice(1),b=addFood(name);if(!picked.has(name))b.click()}});
  $('rfgo').addEventListener('click',fridge);
  $('rfcl').addEventListener('click',()=>{for(const f of [...picked])foodChips.get(f).click();$('rres').textContent='';msg('Tap the foods you have.')});

  /* ---- The five ways to find a recipe ---- */
  const HELLO={find:'Searches Nina\u2019s cookbook, TheMealDB and the Wikibooks Cookbook together.',nina:'',land:'Pick a country to see what people cook there.',fridge:'Tap the foods you have, then find recipes that use them.',paste:''};
  function setMode(m,quiet){
    for(const b of document.querySelectorAll('#rmodes [data-m]'))b.setAttribute('aria-pressed',b.dataset.m===m);
    for(const p of document.querySelectorAll('#recipe [data-rmode]'))p.hidden=p.dataset.rmode!==m;
    $('reasy').hidden=m==='paste';
    if(quiet)return;
    ++job;lastList=null;$('rres').textContent='';msg(HELLO[m]);if(m==='nina')section('');if(m==='paste')showMine()}
  for(const b of document.querySelectorAll('#rmodes [data-m]'))b.addEventListener('click',()=>setMode(b.dataset.m));
  setMode('find');

  /* ---- The card ---- */
  function use(r){recipe={...r,img:null};msg('\u201c'+r.title+'\u201d is ready to print.');render();$('rc').scrollIntoView({block:'start',behavior:'smooth'});loadPhoto()}
  function loadPhoto(){
    if(!recipe||recipe.img||recipe.noPic||!$('rpic').checked||!recipe.thumb)return;
    const mine=recipe,im=new Image();im.crossOrigin='anonymous';im.onload=()=>{if(recipe===mine){recipe.img=im;render()}};im.src=recipe.thumb;
  }
  function render(){
    if(!recipe)return sh.placeholder('Find a recipe to start');
    const R=recipe,s=sc(),pad=16*s,max=W-pad*2,tPx=26*s,hPx=19*s,bPx=15*s,uPx=13*s,cPx=11*s,box=$('rbox').checked,pic=$('rpic').checked&&R.img,x=sh.x;
    const tl=sh.wrap(R.title,max,tPx,800),sub=R.sub?sh.wrap(R.sub,max,uPx,500):[],ing=R.ings.map(t=>{const hd=/:$/.test(t);return{hd,l:sh.wrap(t,max-(hd?0:box?24*s:14*s),bPx,hd?800:500)}}),st=R.steps.map(t=>sh.stepWrap(t,bPx));
    const credit=R.credit||[];
    const picH=pic?Math.round(max*R.img.height/R.img.width):0;
    const h=pad+tl.length*tPx*1.1+(sub.length?sub.length*uPx*1.3+6*s:6*s)+(pic?picH+14*s:0)+(ing.length?hPx*1.8+ing.reduce((a,g)=>a+g.l.length*bPx*1.35+5*s,0)+14*s:0)+(st.length?hPx*1.8+sh.stepsHeight(st,bPx):0)+50*s+credit.length*cPx*1.4+pad;
    sh.start(h);let y=pad;
    tl.forEach(l=>{sh.font(tPx,800);x.fillText(l,W/2,y+tPx*.55);y+=tPx*1.1});
    sub.forEach(l=>{sh.font(uPx,500);x.fillText(l,W/2,y+uPx*.7);y+=uPx*1.3});y+=6*s;
    if(pic){
      try{x.drawImage(R.img,pad,y,max,picH);toInk(x,Math.round(pad),Math.round(y),Math.round(max),picH,{brightness:20});y+=picH+14*s}
      catch(e){R.img=null;R.noPic=true;msg('This recipe\u2019s photo can\u2019t be printed, so it\u2019s left out.');return render()}
    }
    const head=t=>{x.textAlign='left';sh.font(hPx,800);x.fillText(t,pad,y+hPx*.6);y+=hPx*1.1;sh.line(pad,y,W-pad,y,2*s);y+=hPx*.7};
    if(ing.length)head('Ingredients');
    for(const {hd,l:lines} of ing){const x0=hd?pad:pad+(box?24*s:14*s);
      if(!hd){if(box){x.lineWidth=1.5*s;x.strokeRect(pad,y+bPx*.15,bPx*.85,bPx*.85)}else{x.beginPath();x.arc(pad+4*s,y+bPx*.6,3*s,0,Math.PI*2);x.fill()}}
      x.textAlign='left';sh.font(bPx,hd?800:500);lines.forEach((l,j)=>x.fillText(l,x0,y+bPx*.6+j*bPx*1.35));y+=lines.length*bPx*1.35+5*s}
    if(ing.length)y+=14*s;
    if(st.length){head('Steps');y=sh.steps(st,y,bPx)}
    x.textAlign='center';sh.font(16*s,700);x.fillText('\u2605 Cook with a grown-up! \u2605',W/2,y+22*s);y+=42*s;
    credit.forEach(l=>{sh.font(cPx,500);x.fillText(l,W/2,y+cPx*.7);y+=cPx*1.4});
  }
  $('rpic').addEventListener('change',()=>{loadPhoto();render()});
  $('rbox').addEventListener('change',render);
  registerTab('recipe',{canvas:$('rc'),render});
  return{sortOut,readWiki};
})();
