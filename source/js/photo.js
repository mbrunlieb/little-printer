/* Photo tab: turn a picture into printable dots, outlines or bold black and white */
const Photo=(()=>{
  const cv=$('pcv'),sh=sheet(cv);let img=null;
  $('pf').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const im=new Image();
    im.onload=()=>{img=im;render()};im.onerror=()=>status('That picture could not be opened','bad');im.src=URL.createObjectURL(f)});
  for(const id of['pm','pb','pc','pt','pr90'])$(id).addEventListener('input',render);
  function render(){
    if(!img)return sh.placeholder('Choose a photo');
    const rot=$('pr90').checked,iw=rot?img.height:img.width,ih=rot?img.width:img.height,h=Math.round(ih*W/iw);
    sh.start(h);const x=sh.x;
    x.save();if(rot){x.translate(W,0);x.rotate(Math.PI/2);x.drawImage(img,0,0,h,W)}else x.drawImage(img,0,0,W,h);x.restore();
    toInk(x,0,0,W,h,{mode:$('pm').value,brightness:+$('pb').value,contrast:+$('pc').value,threshold:+$('pt').value});
  }
  $('p2d').addEventListener('click',()=>{if(!img){$('pf').click();return}Draw.loadPicture(cv);showTab('draw')});
  registerTab('photo',{canvas:cv,render});
})();
