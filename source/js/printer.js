/* Bluetooth connection and ESC/POS printing */
const Printer=(()=>{
  const full=n=>typeof n==='number'?'0000'+n.toString(16).padStart(4,'0')+'-0000-1000-8000-00805f9b34fb':n;
  /* services used by common thermal printers */
  const SERVICES=[0x18f0,0xff00,0xffe0,0xffe5,0xfff0,0xff12,0xae30,0xfee7,0x1101,'e7810a71-73ae-499d-8c15-faa9aef0c3f2','49535343-fe7d-4ae5-8fa9-9fafd205e455'].map(full);
  let dev=null,ch=null,busy=false;

  async function findWriter(srv){
    let svcs=[];
    try{svcs=await srv.getPrimaryServices();log('Found '+svcs.length+' services')}
    catch(e){log('Listing services failed ('+errMsg(e)+'), trying one by one');
      for(const u of SERVICES){try{svcs.push(await srv.getPrimaryService(u))}catch(_){}}}
    for(const s of svcs){
      let cs=[];try{cs=await s.getCharacteristics()}catch(e){log('Service '+String(s.uuid).slice(0,8)+': '+errMsg(e))}
      for(const c of cs)log('  '+String(c.uuid).slice(0,8)+(c.properties.write?' write':'')+(c.properties.writeWithoutResponse?' writeNoResp':''));
      const c=cs.find(c=>c.properties.write||c.properties.writeWithoutResponse);if(c)return c;
    }
    return null;
  }

  async function connect(){
    if(!navigator.bluetooth){status('This browser can\u2019t use Bluetooth. Use Chrome or Edge on a computer, or Bluefy on iPhone/iPad.','bad');return false}
    let stage='choosing printer';
    try{
      if(!dev||!dev.gatt){
        log('Opening printer list\u2026');
        dev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:SERVICES});
        log('Chose: '+(dev.name||'(no name)'));
        try{dev.addEventListener('gattserverdisconnected',()=>{ch=null;status('Disconnected');log('Disconnected');$('bt').textContent='Connect printer'})}catch(_){}
      }
      stage='connecting';status('Connecting\u2026');
      let srv;try{srv=await dev.gatt.connect()}catch(e){log('Connect failed ('+errMsg(e)+'), retrying');await sleep(800);srv=await dev.gatt.connect()}
      stage='finding how to send';ch=await findWriter(srv);
      if(!ch){status('Connected, but couldn\u2019t find how to send. See the connection log.','bad');return false}
      log('Using '+String(ch.uuid).slice(0,8));
      status('Connected to '+(dev.name||'printer'),'ok');$('bt').textContent='Reconnect';return true;
    }catch(e){
      log('Error while '+stage+': '+errMsg(e));
      const cancelled=e&&e.name==='NotFoundError';if(!cancelled)dev=null;
      status(cancelled?'No printer chosen':'Couldn\u2019t connect while '+stage+': '+errMsg(e),'bad');return false;
    }
  }

  /* Quick no-wait writes, with a confirmed write every few pieces so data never piles up and gets dropped */
  async function send(bytes){
    const mode=$('sc').value,n=180,every={turbo:12,fast:6,normal:3,safe:1}[mode]||3,pause={turbo:3,fast:6,normal:12,safe:25}[mode]||12;
    const canC=!!ch.properties.write,canN=!!ch.properties.writeWithoutResponse;
    const wc=ch.writeValueWithResponse||ch.writeValue,wn=ch.writeValueWithoutResponse||ch.writeValue;
    log('Sending '+bytes.length+' bytes ('+mode+')');
    const pg=$('pg');pg.hidden=false;pg.max=bytes.length;const t0=Date.now();
    for(let i=0,k=0;i<bytes.length;i+=n,k++){
      const part=bytes.slice(i,i+n),last=i+n>=bytes.length;
      if(canC&&(!canN||k%every===every-1||last))await wc.call(ch,part);
      else{await wn.call(ch,part);if(!canC)await sleep(pause)}
      pg.value=i+n;
    }
    log('Sent in '+((Date.now()-t0)/1000).toFixed(1)+' s');pg.hidden=true;
  }

  /* feed paper past the cutter, then cut */
  function ending(){const out=[0x1b,0x64,+$('sf').value],c=$('cu').value;if(c!=='off')out.push(0x1d,0x56,c==='full'?65:66,0);return out}

  function packRows(d,w,y0,bh,out){
    const bw=Math.ceil(w/8);
    for(let y=y0;y<y0+bh;y++)for(let bx=0;bx<bw;bx++){let b=0;
      for(let k=0;k<8;k++){const x=bx*8+k;if(x<w){const i=(y*w+x)*4;if(.299*d[i]+.587*d[i+1]+.114*d[i+2]<128)b|=0x80>>k}}
      out.push(b)}
  }
  /* where to end a piece: at a blank row if there is one nearby, so a join never runs through a picture */
  function pieceEnd(d,w,y0,h,max){
    if(h-y0<=max)return h;
    for(let y=y0+max;y>y0+max*.6;y--){let i=(y-1)*w*4,e=i+w*4;while(i<e&&d[i]>127)i+=4;if(i>=e)return y}
    return y0+max;
  }
  function rasterize(c){
    const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,bw=Math.ceil(w/8),out=[0x1b,0x40];
    if($('bf').checked){
      /* GS 8 L loads the picture into printer memory, GS ( L prints it in one smooth run */
      const PIECE=1000;
      for(let y0=0,y1;y0<h;y0=y1){y1=pieceEnd(d,w,y0,h,PIECE);const bh=y1-y0,p=10+bw*bh;
        out.push(0x1d,0x38,0x4c,p&255,(p>>8)&255,(p>>16)&255,(p>>24)&255,48,112,48,1,1,49,w&255,w>>8,bh&255,bh>>8);
        packRows(d,w,y0,bh,out);out.push(0x1d,0x28,0x4c,2,0,48,50)}
    }else{out.push(0x1d,0x76,0x30,0,bw&255,bw>>8,h&255,h>>8);packRows(d,w,0,h,out)}
    out.push(...ending());return new Uint8Array(out);
  }

  /* ----- home print server (Raspberry Pi) ----- */
  let server=false; /* true when this page was opened from the Pi */
  const useServer=()=>{const m=$('conn').value;return m==='server'||(m==='auto'&&server)};
  async function checkServer(quiet){
    if(location.protocol!=='http:'&&$('conn').value!=='server')return null; /* the Pi serves the app over plain http at home */
    try{
      const r=await fetch('/api/status',{cache:'no-store'}),j=await r.json();server=!!j.server;
      if(useServer()){$('bt').textContent='Check printer';
        status(j.printer?'Home printer ready':'Home server found, but the printer isn\u2019t plugged in',j.printer?'ok':'bad')}
      return j;
    }catch(e){server=false;if(!quiet&&$('conn').value==='server')status('Can\u2019t reach the home print server. Open the app from printer.local.','bad');return null}
  }
  async function sendToServer(bytes){
    status('Printing\u2026','ok');log('Sending '+bytes.length+' bytes to the home print server');
    const t0=Date.now(),r=await fetch('/api/print',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:bytes});
    let j={};try{j=await r.json()}catch(_){}
    if(!r.ok||!j.ok)throw new Error(j.error||('HTTP '+r.status));
    log('Printed in '+((Date.now()-t0)/1000).toFixed(1)+' s');status('Printed!','ok');
  }

  async function print(bytes){
    if(busy)return;
    if(useServer()){busy=true;try{await sendToServer(bytes)}catch(e){log('Print error: '+errMsg(e));status('Printing stopped: '+errMsg(e),'bad')}busy=false;return}
    if(!ch&&!(await connect()))return;
    busy=true;status('Printing\u2026','ok');
    try{await send(bytes);status('Printed! Connected to '+(dev.name||'printer'),'ok')}
    catch(e){log('Print error: '+errMsg(e));status('Printing stopped: '+errMsg(e)+'. Try a slower send speed.','bad');$('pg').hidden=true}
    busy=false;
  }

  $('bt').addEventListener('click',()=>{if(useServer()){checkServer();return}dev=null;connect()});
  $('conn').addEventListener('change',()=>{if(useServer())checkServer();else{$('bt').textContent=ch?'Reconnect':'Connect printer';status(ch?'Connected to '+(dev.name||'printer'):'Not connected',ch?'ok':'')}});
  $('tp').addEventListener('click',()=>{const t=new TextEncoder().encode('Hello from\nNina\'s Magic Printer!\nIf you can read this,\nwe are connected.\n');print(new Uint8Array([0x1b,0x40,0x1b,0x61,1,...t,...ending()]))});
  $('cp').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('log').textContent);$('cp').textContent='Copied'}catch(e){const r=document.createRange();r.selectNodeContents($('log'));getSelection().removeAllRanges();getSelection().addRange(r);$('cp').textContent='Selected, now copy'}});
  return{printCanvas:c=>print(rasterize(c)),checkServer};
})();
