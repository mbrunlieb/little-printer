/* Songs tab: built-in public-domain songs plus classic poems from PoetryDB */
const Songs=(()=>{
  const sh=sheet($('sgc')),PDB='https://poetrydb.org/';let piece=null,job=0;
  const XMAS=/Jingle|Deck the|Merry Christmas|Joy to|Silent Night|Housetop|Saint Nicholas|Auld Lang|Wenceslas|Faithful|Herald|First Noel|Manger|Bethlehem|God Rest|Midnight Clear|Three Kings|Angels We|Holy Night|Twelve Days|Wassail|Three Ships|What Child|Ding Dong|Christmas Tree|Tell It on|Over the River|Toyland/;
  const KIDS=/Twinkle|Row, Row|Mary Had|Itsy|This Old Man|MacDonald|London Bridge|Rosie|Hickory|Humpty|Baa|Diddle|Muffet|Jack and Jill|Hush|Weasel|Farmer in|Mulberry|Pat-a|Blind Mice|Rock-a|Sleeping|Old King|Sixpence|Pease|Bingo|Hot Cross|Bear Went|Skip to|Coming 'Round/;
  const tags=t=>(XMAS.test(t)?'christmas carol carols holiday winter ':'')+(KIDS.test(t)?'kids children nursery rhyme lullaby ':'folk ')+'song songs';
  const songRow=s=>resultButton(s[0],'Song \u00b7 '+s[1],()=>show({title:s[0],by:s[1],body:s[2]}));

  async function search(q){
    q=q.trim();const box=$('lres'),msg=$('lmsg');box.textContent='';if(!q)return;
    const ql=q.toLowerCase(),songs=SONGS.filter(s=>(s.join(' ')+' '+tags(s[0])).toLowerCase().includes(ql));
    songs.forEach(s=>box.appendChild(songRow(s)));
    msg.textContent='Searching classic poems\u2026';
    const enc=encodeURIComponent(q),get=async u=>{const j=await getJSON(u,[PDB]);return Array.isArray(j)?j:[]};
    const [a,b]=await Promise.all([get('title/'+enc+'/title,author,linecount').catch(()=>[]),get('author/'+enc+'/title,author,linecount').catch(()=>[])]);
    const seen=new Set(),poems=[...a,...b].filter(p=>{const k=p.title+'|'+p.author;return !seen.has(k)&&seen.add(k)}).slice(0,60);
    for(const p of poems)box.appendChild(resultButton(p.title,'Poem \u00b7 '+p.author+' \u00b7 '+p.linecount+' lines',async()=>{
      msg.textContent='Loading poem\u2026';
      try{const list=await get('title/'+encodeURIComponent(p.title)+':abs'),hit=list.find(x=>x.author===p.author)||list[0];if(!hit)throw 0;
        show({title:hit.title,by:hit.author,body:hit.lines.join('\n')})}
      catch(e){msg.textContent='Couldn\u2019t load that poem. Try again in a moment.'}}));
    const n=songs.length+poems.length;
    msg.textContent=n?n+' found. Tap one to see it on the paper.':'Nothing found for \u201c'+q+'\u201d. Try a word from the title, or a poet\u2019s name.';
  }
  function show(p){piece=p;$('lmsg').textContent='\u201c'+p.title+'\u201d is ready to print.';render();$('sgc').scrollIntoView({block:'start',behavior:'smooth'})}
  const asText=p=>p.title+'\n'+p.by+'\n\n'+p.body.trim();
  async function render(){
    if(!piece)return sh.placeholder('Find a song or poem');
    const j=++job,fam=$('sgf').value,size=+$('sgs').value;await loadFont(fam,size*sc());if(j!==job)return;
    layoutText(sh,asText(piece),{fam,size,bigTitle:true,subtitle:1});
  }
  $('lf').addEventListener('submit',e=>{e.preventDefault();$('lq').blur();search($('lq').value)});
  for(const [label,q] of [['Carols','carol'],['Kids\u2019 songs','kids'],['Folk songs','folk'],['Emily Dickinson','Dickinson'],['Shakespeare','Shakespeare'],['Robert Frost','Frost'],['Emily Bront\u00eb','Emily Bronte'],['Edgar Allan Poe','Poe']])
    $('lchips').appendChild(chip(label,()=>{$('lq').value=q;search(q)}));
  for(const id of['sgf','sgs'])$(id).addEventListener('input',render);
  $('sg2t').addEventListener('click',()=>{if(!piece)return;TextTab.setText(asText(piece));showTab('text')});
  registerTab('songs',{canvas:$('sgc'),render});
})();
