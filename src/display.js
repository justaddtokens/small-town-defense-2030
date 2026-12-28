const aqua='#72fff0',coral='#ff674b';
function circle(x,y,R,c,w=0){
 if(R<=0)return;
 ctx.beginPath();ctx.arc(x,y,R,0,tau);
 if(w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}
}
function halo(x,y,r,c,a='94'){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c+a);g.addColorStop(1,c+'00');circle(x,y,r,g)
}
function line(a,b,c,w){
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
}
function threat(e){
 if(e.t<e.reveal*e.life)return;
 if(e.drone||e.kind==='split'||e.kind==='armored'||(!stage&&e.n===0&&e.t<4)){
  const {x,y}=head(e),k=clamp(8.65/K,1,2.05);
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  if(e.carrier){
   halo(0,.4,9.4,'#ff3d92','54');
   ctx.fillStyle='#071321ed';ctx.fillRect(-6.82,-6.19,13.64,2.99);
   ctx.textAlign='center';ctx.font='800 1.21px Segoe UI,Arial';ctx.fillStyle='#ffe3ff';
   ctx.fillText('CARRIER',0,-4.76);
   for(let j=0;j<6;j++){
    ctx.fillStyle=j<e.hull?'#fc72c7':'#4d4056';ctx.fillRect(-6.47+j*2.19,-4.34,1.95,.69)
   }
  }else if(e.drone){
   halo(0,0,3.6,'#bc28ff','53');
   for(const side of [-1,1]){
    line({x:side*3.1,y:-.62},{x:side*3.1,y:.58},'#fdd2ff',.151);
    line({x:side*3.1,y:-.62},{x:side*2.62,y:-.62},'#f997ff',.19)
   }
   // Each pink mini-rocket disappears when its corresponding pod fires.
   for(let j=e.fired;j<2;j++){
    ctx.save();ctx.translate(j?.64:-.64,-2.47);
    const charged=droneTimes[j]*e.life-e.t<.48;
    if(charged)halo(0,0,1.7,'#ffaf56','e8');
    ctx.beginPath();ctx.moveTo(0,.86);ctx.lineTo(-.29,.34);ctx.lineTo(-.29,-.33);
    ctx.lineTo(-.5,-.7);ctx.lineTo(.5,-.7);ctx.lineTo(.29,-.33);ctx.lineTo(.29,.34);ctx.closePath();
    ctx.lineWidth=.33;ctx.strokeStyle='#160f28';ctx.stroke();
    ctx.fillStyle=charged?'#fff7bc':'#faacff';ctx.fill();ctx.restore()
   }
   if(e.fired){
    const elapsed=e.t-droneTimes[e.fired-1]*e.life;
    if(elapsed<.35){
     ctx.globalAlpha=1-smooth(.05,.35,elapsed);
     halo(e.fired===1?-1.13:1.13,.86,2.63,'#ff9126','f9');
     halo(e.fired===1?-1.13:1.13,.98,1.12,'#fff9cd','ff')
    }
   }
  }else if(e.kind==='split'){
   const f=clamp((e.t/e.life-e.reveal)/(splitAt-e.reveal));
   halo(0,0,3.8,'#b6ff44','57');
   ctx.fillStyle='#0a1924fc';ctx.fillRect(-1.78,-4.57,3.56,1.95);
   ctx.fillStyle='#c3ff81';ctx.font='900 1.48px Segoe UI,Arial';ctx.textAlign='center';
   ctx.fillText('×3',0,-3.16);
   ctx.fillRect(-1.64,-2.99,3.28*(1-f),.21)
  }else if(e.kind==='armored'){
   ctx.fillStyle='#091122f2';
   ctx.fillRect(-1.94,-3.78,3.88,1.05);
   for(const s of [-1,1]){
    ctx.fillStyle=s>0&&!e.armor?'#495366':'#ffd054';
    ctx.fillRect(s>0?.13:-1.71,-3.55,1.58,.59)
   }
  }else{
   ctx.setLineDash([.76,.43]);circle(0,0,3.1+.32*sin(e.t*5),'#ffe6ba',.142)
  }
  ctx.restore()
 }
 const end=project(e.contact);
 if(!down(0)&&!e.drone&&e.kind!=='split'&&e.life-e.t<1.05&&e.t>0&&phase==='live'){
  ctx.save();ctx.translate(end.x,end.y);ctx.scale(1,.52);
  circle(0,0,1.31,'#ff8d50',.15);circle(0,0,.52,'#ffcd79');ctx.restore()
 }
}
function leadMark(b){
 if(b.popped)return;
 const p=b.p;ctx.save();ctx.translate(p.x,p.y);
 for(let i=0;i<4;i++){
  ctx.rotate(PI*.5);line({x:.48,y:0},{x:1.07,y:0},'#b0eaff',.142)
 }
 ctx.restore()
}
function overlay(){
 ctx.clearRect(0,0,W,H);if(inspect){filmOverlay();return}
 ctx.save();ctx.translate(.5*W,CY);ctx.scale(K,K);
 drawEmbers();drawObjective();
 for(const e of threats)threat(e);
 if(!down(0))for(const b of pulses)leadMark(b);
 for(const s of sparks){
  const {x,y}=s.p;const j=1-(1-clamp(s.t/.71))**3;
  ctx.globalAlpha=1-smooth(.05,.69,s.t);
  if(!s.caption&&(!s.impact||!s.word)){
   circle(x,y,3.2*j,s.c,.2);
   for(let i=0;i<12;i++){
    let k=i*2.4,d=j*(1.8+.67*sin(i*5.7));
    line({x:x+d*cos(k),y:y+d*sin(k)},{x:x+1.35*d*cos(k),y:y+1.35*d*sin(k)},s.c,.24)
   }
  }
  if(s.word){
   ctx.globalAlpha=1-smooth(.72,1.26,s.t);
   const font=clamp(1.58*K,11,18)/K;
   ctx.lineJoin='round';ctx.lineWidth=.42*font;ctx.textAlign='center';ctx.font='900 '+font+'px Segoe UI,Arial';
   ctx.strokeStyle='#061126';ctx.fillStyle=s.c;
   const X=clamp(x,-W*.5/K+font*3.5,W*.5/K-font*3.5),Y=y-(s.impact?5.65:5.76)-s.t*2.87;
   ctx.strokeText(s.word,X,Y);ctx.fillText(s.word,X,Y)
  }
  ctx.globalAlpha=1
 }
 if(phase==='live'&&pointer){
  const p=down(0)?pointer:assist(pointer,false),c=loaded()?aqua:coral;
  ctx.setLineDash([.7,.7]);circle(p.x,p.y,strength(),c+'d1',.17);ctx.setLineDash([]);
  circle(p.x,p.y,.55,c,.16);
  if(p!==pointer)line(pointer,p,c,.16)
 }
 ctx.restore()
}
function percent(hp){const value=round(hp*1000)/10;return hp<GOAL?min(value,74.9):value}
function syncHud(){
 syncServices();updateOps();document.body.classList.toggle('drill',ops.drill);if(previewSite)showPreviewStats();
 $('inspect').disabled=!!(pending||impacts.length);
 const hp=integrity(),count=battery.slice(0,tubes()).filter(c=>!c).length;
 put('healthText',hp===1?'100%':percent(hp).toFixed(1)+'%');$('health').style.width=hp*100+'%';
 $('health').style.background=hp<.9?'#ff8667':'#7aefb3';
 put('inflight',threats.length+' inbound');put('ammo',count+' / '+tubes());put('points',String(points).padStart(6,'0'));
 put('clock',clockText(remaining()));
 $('track').style.setProperty('--progress',(phase==='ready'?100:100*clamp(waveTime/waves[stage].seconds))+'%');
 if(phase==='between')syncBreak();
 put('wave',waveNumber());put('waveTotal',mode==='survival'?'/ ∞':'/ 05');[...$('track').children].forEach((e,i)=>e.className=i<stage?'past':i===stage?'now':'');
 if($('cells').children.length!==battery.length)$('cells').innerHTML='<i><em></em></i>'.repeat(battery.length);
 battery.forEach((c,i)=>{let e=$('cells').children[i].firstChild;e.parentNode.hidden=i>=tubes();e.style.width=(1-c/reloadTime)*100+'%';e.style.opacity=c?.52:1});
 $('soundPath').setAttribute('d',audioPrefs.on?'M16 8q4 4 0 8M19 5q7 7 0 14':'m16 9 6 6m-6 0 6-6');
 $('sound').classList.toggle('on',audioPrefs.on);$('sound').setAttribute('aria-label',audioPrefs.on?'Mute sound':'Enable sound');
 $('note').classList.toggle('hint',phase!=='ready');
 const label=phase==='ready'?'<b>5 minutes</b> to defend the city. Click to intercept.'+(ops.best?'  ·  Best '+fmt(ops.best):''):
  phase!=='live'?'':until>battleTime?notify:fires.length?'<b style="color:#ffb275">'+fires.length+(fires.length===1?' fire':' fires')+'</b>   ·   '+fmt(burnedCells)+' voxels lost to fire':missionHint();
 if($('note').innerHTML!==label)$('note').innerHTML=label
}
function syncBreak(){
 const w=waves[min(4,stage+1)];
 if(!w)return;
 put('nextWave','Wave '+waveNumber(1)+'  /  '+(stage===4?'Overtime '+(cycle+1):w.name));
 put('waveBrief',w.brief);
 put('heading',breakHeld?'Refit paused':'Next wave in '+Math.ceil(breakLeft)+'s');
 put('holdRefit',breakHeld?'Resume countdown':'Pause countdown');
 for(const [id,selected] of [['action',choice==='repair'||(!repairTarget&&choice==='charge')],['bonus',choice==='charge'],['wide',choice==='wide']]){
  $(id).classList.toggle('primary',selected);$(id).setAttribute('aria-pressed',String(selected))
 }
}
function setPhase(next){
 phase=next;pointer=null;held=false;
 const live=phase==='live',ready=phase==='ready',between=phase==='between',pause=phase==='pause';
 document.body.classList.toggle('live',live);
 $('mixControls').hidden=!pause;
 $('phoneIntro').hidden=!ready;$('pause').disabled=!live;$('start').hidden=!ready;$('modal').hidden=live||ready;
 phasePanel();mixer?.gate();syncHud();
 if(live||ready)return;
 const pct=percent(integrity());
 $('briefing').hidden=!between;$('panel').classList.toggle('refit',between);$('holdRefit').hidden=!between;
 put('eyebrow',modeInfo[mode][0]+'   /   Wave '+waveNumber()+'   /   '+(cycle?'Overtime':waves[stage].name));
 if(!between){
  put('heading',pause?'Defense paused':phase==='won'?'Town secured':'Town lost');
  $('action').classList.add('primary');$('action').removeAttribute('aria-pressed');
 }
 put('report',pause?'Protect the site marked in gold. Click or hold to intercept. Every four consecutive stops raise your score multiplier. A full charge gives you five seconds of Overdrive (E) or fire crews (F) to restore one burning site.':
    between?(ops.bonus?ops.site.name+' secured  ·  +1,500 points  ·  +50% power':ops.site.name+' took a hit  ·  '+(leaks-firstLeak)+' impacts'):
    fmt(points)+' points  ·  '+pct+'% integrity  ·  '+stops+' stopped  ·  '+ops.badges+'/'+actualWave()+' sites protected  ·  Best streak '+ops.bestChain);
 if(between&&!film.count&&!ops.drill)put('report','Perfect defense  ·  No damage this wave  ·  +1,500 points');
 const canRepair=between&&repairTarget;
 $('wide').hidden=!between;$('action').disabled=false;
 put('action',pause?'Resume defense':canRepair?'Repair '+repairTarget.name+' ('+round(100*repairTarget.left/repairTarget.v.all)+'%)':between?upgradeName():'Main menu');
 $('bonus').hidden=!canRepair;put('bonus',upgradeName());
 $('again').hidden=!pause&&!between&&!ops.drill;put('again',ops.drill?'Main menu':'Main menu');
 put('fine',pause?'Keep at least 75% integrity. Space to resume. M for sound.':between?'Choose one upgrade before the countdown ends.':(ops.record?'New personal best':'Best '+fmt(ops.best))+'  ·  '+ops.rescues+' rebuilt  ·  '+ops.uses+' Overdrives');
 if(ops.drill){
  put('eyebrow','Carrier drill');
  put('heading',pause?'Drill paused':departed?'Carrier escaped':ops.breached?'Tower hit':'Tower secured');
  put('report',pause?'Hold fire on the carrier for six hits. Stop any rockets heading for the radar tower. E activates Overdrive.':(departed?'The carrier got through.':'Carrier destroyed.')+' '+stops+' stopped · '+leaks+' impacts');
  put('action',pause?'Resume drill':'Try again');put('fine','Practice does not change your personal best.')
 }
}
let damaged=[],selected=0;
function examine(index){
 selected=(index+damaged.length)%damaged.length;
 const o=damaged[selected],span=max(o.w,o.h,o.d);
 focus.set(o.x,o.y+o.h*.35,o.z);
 zoom=clamp(range/max(1.93*span,W/H*max(13,span*1.58)),1.05,10);
 yaw=o.angle+(o.type==='warehouse'?.56:.39);el=.63;camera();
 put('building',o.name+'   ·   '+(selected+1)+' / '+damaged.length);
 put('damage',o.dead?'Collapsed  ·  '+fmt(o.v.all)+' voxels lost':o.v.all===o.left?'Intact  ·  '+fmt(o.left)+' voxels':(100*o.left/o.v.all).toFixed(1)+'% intact  ·  '+fmt(o.v.all-o.left)+' voxels lost')
}
function inspectMode(active,{townReplay=false}={}){
 closeRecap();inspect=active;drag=null;document.body.classList.toggle('inspect',active);$('modal').hidden=active;$('leave').hidden=!active;
 shards.visible=!active;for(const {m} of particles)m.visible=!active;
 if(active)cam.clearViewOffset();
 if(active&&!townReplay){
  range=W/K;
  damaged=targets.filter(o=>o.left<o.v.all).sort((a,b)=>(+a.dead- +b.dead)||((b.type==='warehouse')-(a.type==='warehouse'))||b.hitCount-a.hitCount||a.left/a.v.all-b.left/b.v.all);
  if(!damaged.length)damaged=sites.slice();
  $('next').disabled=$('prev').disabled=damaged.length===1;
  examine(0)
 }else if(!active)home();
 mixer?.gate()
}
function pauseGame(){if(previewSite)exitPreview();else if(inspect)inspectMode(false);else if(phase==='between'){breakHeld=!breakHeld;syncBreak();mixer?.gate()}else if(phase==='live')setPhase('pause');else if(phase==='pause')setPhase('live')}
let held=false,isTouch=false,repeatAt=0;
function inputs(){
 setupAudio();initPresentation();
 $('demo').onclick=$('repeatDemo').onclick=firePreview;
 $('practice').onclick=startDrill;
 $('begin').onclick=()=>beginWave();$('pause').onclick=pauseGame;$('sound').onclick=toggleSound;
 $('action').onclick=()=>{if(phase==='pause')pauseGame();else if(ops.drill)startDrill();else if(phase==='between'){choice=repairTarget?'repair':'charge';syncBreak()}else restart()};
 $('drive').onclick=()=>power('drive');$('crew').onclick=()=>power('crew');
 $('wide').onclick=()=>{choice='wide';syncBreak()};
 $('bonus').onclick=()=>{choice='charge';syncBreak()};$('holdRefit').onclick=pauseGame;$('again').onclick=restart;
 $('prev').onclick=()=>examine(selected-1);$('next').onclick=()=>examine(selected+1);
 $('inspect').onclick=()=>inspectMode(true);$('back').onclick=()=>previewSite?exitPreview():inspectMode(false);
 hud.onpointerdown=e=>{
  if(recap)return;
  if(inspect){drag={x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey};hud.setPointerCapture(e.pointerId);return}
  if(e.button!==0)return;
  if(phase!=='live')return;
  pointer=pos(e.clientX,e.clientY);isTouch=e.pointerType!=='mouse';held=true;
  fire(pointer,isTouch);repeatAt=battleTime+.28;hud.setPointerCapture(e.pointerId)
 };
 hud.onpointermove=e=>{
  if(drag&&inspect){
   const a=(drag.x-e.clientX)/(K*zoom),b=(drag.y-e.clientY)/(K*zoom*sin(el));
   if(drag.pan){focus.x+=a*cos(yaw)+b*sin(yaw);focus.z+=b*cos(yaw)-a*sin(yaw);bounds(focus)}
   else{yaw+=(drag.x-e.clientX)*.007;el=clamp(el+(e.clientY-drag.y)*.006,.15,1.46)}
   drag.x=e.clientX;drag.y=e.clientY;camera()
  }else if(held||e.pointerType==='mouse')pointer=pos(e.clientX,e.clientY)
 };
 hud.onpointerup=hud.onpointercancel=hud.onlostpointercapture=()=>{drag=null;held=false;if(isTouch)pointer=null};
 hud.onpointerleave=()=>{if(!held)pointer=null};
 window.addEventListener('blur',()=>{held=false;pointer=null});
 hud.oncontextmenu=e=>{if(inspect)e.preventDefault()};
 hud.onwheel=e=>{if(inspect&&!recap){e.preventDefault();zoomTo(zoom*Math.exp(-clamp(e.deltaY,-180,180)*.0018),e.clientX,e.clientY)}};
 window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  if($('debrief').classList.contains('expanded')&&e.code==='Escape'){$('expand').click();return}
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(inspect&&!previewSite&&!recap&&e.code==='ArrowLeft')examine(selected-1);
  if(inspect&&!previewSite&&!recap&&e.code==='ArrowRight')examine(selected+1);
  if(recap&&e.code==='Space'){e.preventDefault();pauseRecap();return}
  if(e.code==='KeyM')toggleSound();
  if(e.code==='KeyE')power('drive');
  if(e.code==='KeyF')power('crew');
  if(e.code==='Escape'||e.code==='Space'){
   e.preventDefault();
   if(e.code==='Space'&&phase==='ready'){startAudio();beginWave()}else pauseGame()
  }
 });
 document.addEventListener('visibilitychange',()=>{lastRender=0;if(document.hidden&&phase==='live')pauseGame();
 if(document.hidden&&phase==='between')breakHeld=true;mixer?.gate()});
 window.addEventListener('resize',resize)
}
function draw(){mistScale.value=clamp((inspect?K*zoom:cityPixels)*renderer.getPixelRatio()/8.5,.22,2.75);render(ambience);syncHud()}
function loop(ms){
 const delta=lastRender?clamp((ms-lastRender)/1000,0,.15):0;lastRender=ms;
 if(!document.hidden){if(!simPaused())ambience+=delta;advance(delta);advanceRecap(delta);shakeFrame(delta);if(phase!=='ready')draw()}
 requestAnimationFrame(loop)
}
async function boot(){
 await make();await loadSolids();presentation();resize();inputs();selectMode('normal');setPhase('ready');draw();$('status').hidden=true;
 const params=new URLSearchParams(location.search);
 if(params.has('test'))window.qa={async offline(ctx,t){sound=true;mixer=new ValleyAudio(ctx,t);await mixer.loaded;syncHud()},frame(dt){if(!simPaused())ambience+=dt;advance(dt);advanceRecap(dt);shakeFrame(dt);draw()},get state(){return mixer?.ctx.state},beginWave,step,advance,draw,fire,head,pathPoint,visibleBeyondRidge,cue,interceptorPoint,blasts,cradles,project,targets,sites,threats,pulses,integrity,inspectMode,restart,
  waves,rounds,profiles,remaining,power,ops,selectMode,showTownReplay,actualWave,down,repair,tubes,get mode(){return mode},get spread(){return spreadCount},get repairs(){return repairs},get medal(){return lastRecord?.medal},get elapsed(){return waveTime},get cooldown(){return reloadTime},filmInfo,get busy(){return !!waiting()},streetStats,get worker(){return !!worker},get phase(){return phase},get level(){return stage},get fix(){return repairTarget?.id},get time(){return battleTime},get audio(){return mixer?.counts},
  fires,snapshot:()=>({burned:burnedCells,phase,stage,points,stops,leaks,created,splits,departed,combos,launched,battery,hp:integrity(),hits:targets.filter(o=>o.left<o.v.all).length,removed:targets.reduce((t,o)=>t+o.v.all-o.left,0)}),
  pixel:p=>[W*.5+p.x*K,CY+p.y*K]};
 window.ready=true;
 if(!window.qa||!params.has('manual'))requestAnimationFrame(loop)
}
boot().catch(e=>{$('status').textContent='Could not prepare the city. '+e.message;console.error(e.stack)})
