let beforeImage='',beforeRatio=0;
function captureTown(pristine){
 // Capture identical camera poses from the actual meshes. No fog, HUD, or moving projectiles.
 const hidden=[flights,shards,...ridges,...particles.map(o=>o.m),...firePool];
 const visible=hidden.map(m=>m.visible);
 try{
  for(const m of hidden)m.visible=false;
  cam.clearViewOffset();yaw=.075;el=.96;zoom=1;focus.set(0,3,1);range=143;
  cam.aspect=1.94;cam.fov=360/PI*Math.atan(range/(2*orbitDist*cam.aspect));
  cam.position.copy(focus).add(V(sin(yaw)*cos(el),sin(el),cos(yaw)*cos(el)).multiplyScalar(orbitDist));
  cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const target=new T.WebGLRenderTarget(1400,720,{samples:2});
  target.texture.colorSpace=T.SRGBColorSpace;
  const data=new Uint8Array(1400*720*4);
  renderer.setRenderTarget(target);
  try{renderer.render(scene,cam);renderer.readRenderTargetPixels(target,0,0,1400,720,data)}
  finally{renderer.setRenderTarget(null);target.dispose()}
  const out=document.createElement('canvas');out.width=1400;out.height=720;
  const c=out.getContext('2d'),pixels=c.createImageData(1400,720);
  for(let y=0;y<720;y++)pixels.data.set(data.subarray(y*5600,(y+1)*5600),(719-y)*5600);
  c.putImageData(pixels,0,0);
  const url=out.toDataURL('image/jpeg',.94);
  if(pristine){beforeImage=url;beforeRatio=W/H;$('before').src=url}else $('after').src=url
 }finally{hidden.forEach((m,i)=>m.visible=visible[i]);home()}
}
function fitTitle(){
 if(phase!=='ready'||$('start').hidden)return;
 for(const el of document.querySelectorAll('#wordmark div>span')){
  const scale=el.parentNode.offsetWidth*.84/el.offsetWidth;
  if(Number.isFinite(scale))el.style.transform='scaleX('+scale+')'
 }
}
function syncMenu(){
 fitTitle();
 for(const button of document.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',button.dataset.mode===mode);
 $('survival').classList.toggle('locked',!unlocked);
 $('survival').title=unlocked?'Endless defense':'Complete five waves to unlock Survival';
 put('modeDesc',modeInfo[mode][1]+(mode==='daily'?'  '+day:''));
 put('playText',mode==='daily'?'Play daily':mode==='survival'?'Start survival':'Start defense')
}
function announceWave(){
 if(ops.drill||previewSite)return;
 put('introLabel',modeInfo[mode][0].toUpperCase()+'   /   WAVE '+waveNumber());
 put('introName',cycle?'Overtime '+cycle:waves[stage].name);
 $('waveIntro').hidden=true;void $('waveIntro').offsetWidth;$('waveIntro').hidden=false;
 if(sound){mixer.sample('plate',null,.19,.8);mixer.sample('tap',null,.33,1.33,.16)}
}
function initPresentation(){
 initRecords();window.addEventListener('resize',fitTitle);
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
  if(b.dataset.mode==='survival'&&!unlocked){put('modeDesc','Survive all five waves in Casual, Normal, Hard or Daily to unlock Survival.');return}
  selectMode(b.dataset.mode)
 };
 $('retry').onclick=()=>{restart();beginWave()};
 $('guide').onclick=()=>$('manual').showModal();$('guideBack').onclick=()=>$('manual').close();
 $('guideSites').innerHTML=services.map(([,name,,effect])=>'<b>'+name+'</b><span>'+effect+'</span>').join('');
 $('highlight').onclick=showTownReplay;
 initRecap();
 $('wipe').oninput=()=>$('compare').style.setProperty('--cut',$('wipe').value+'%');
 $('expand').onclick=()=>{const open=$('debrief').classList.toggle('expanded');put('expand',open?'Close aerial view':'Aerial view')};
 for(let n=0;n<32;n++){
  const i=document.createElement('i');
  i.style.cssText='left:'+hash2(n,43)*100+'%;animation-delay:-'+hash2(n,65)*10+'s;animation-duration:'+(4+hash2(n,84)*7)+'s';
  $('embers').append(i)
 }
 document.body.classList.toggle('cover',new URLSearchParams(location.search).has('cover'))
}
function syncServices(){
 const broken=offlineList(),text=broken.map(([,name,short,effect])=>short+'   /   '+effect).join('\n');
 const left=mode==='hard'?'Repairs left   '+(3-repairs):'';
 $('outages').hidden=phase!=='live'||ops.drill||!(text||left);
 if(!$('outages').hidden)put('outages',[text,left].filter(Boolean).join('\n'));
 if(phase!=='live'&&phase!=='ready'){
  $('serviceReport').hidden=!(text||left)||ops.drill;
  put('serviceReport',[...broken.map(([,name,,effect])=>name+' offline — '+effect),left].filter(Boolean).join('  ·  '))
 }
}
function phasePanel(){
 const ready=phase==='ready',done=(phase==='lost'||phase==='won')&&!ops.drill;
 document.body.classList.toggle('menu',ready);
 if(ready)syncMenu();
 $('waveIntro').hidden=true;
 $('panel').classList.toggle('final',done);
 $('highlight').hidden=!film.count||ops.drill||!(done||phase==='between');
 $('retry').hidden=!done;
 $('debrief').hidden=!done;$('debrief').classList.remove('expanded');put('expand','Aerial view');
 $('wide').disabled=ops.radius>=10.46;
 if(done){
  captureTown(false);$('wipe').value=45;$('wipe').oninput();
  $('medal').dataset.rank=lastRecord.medal;
  put('medal',lastRecord.medal?lastRecord.medal+' medal':'Watch ended');
  put('unlock',newUnlock?'Survival unlocked':modeInfo[mode][0]+'  /  Wave '+waveNumber());
 }
}
