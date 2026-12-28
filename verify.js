// Open the offline game with ?test&manual and run in the browser console.
(async q=>{
 const test=(x,s)=>{if(!x)throw Error(s)};
 const click=id=>document.getElementById(id).click();
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const close=(x,y,tol=.001)=>Math.abs(x-y)<tol;
 const results=[];
 async function settle(){
  for(let i=0;q.busy&&i<600;i++){await wait(12);q.advance(.02)}
  test(!q.busy,'Unresolved impact')
 }
 test(q&&q.phase==='ready','Start on a fresh page with ?test&manual');
 q.selectMode('casual');
 test(q.targets.length===55&&q.sites.length===53&&q.targets.every(o=>o.type!=='boat'&&o.y<=.25&&o.y>=0),'City');
 test(q.targets.every(o=>o.skin.length===1&&o.skin[0].m.userData.voxels) &&
  q.targets.reduce((s,o)=>s+o.skin[0].m.geometry.index.count/6,0)===206700, 'All targets render from voxel surfaces');
 click('demo');q.advance(.63);await settle();
 const first=q.snapshot();test(first.leaks===1&&first.removed>0&&!first.burned&&q.fires.length===1,'Preview warehouse');
 q.advance(1.51);await settle();
 const mid=q.snapshot();
 test(mid.burned>0&&mid.leaks===1&&mid.hits===1&&mid.removed===first.removed+mid.burned,'Localized fire damage');
 for(let i=0;i<6;i++){q.frame(.91);await settle()}
 const demo=q.snapshot();
 test(demo.leaks===3&&q.streetStats().collapsed>0&&q.streetStats().bounces>0,'Apartment collapse and street physics');
 const cold=q.snapshot(),warehouse=q.targets.find(o=>o.template===39);
 test(warehouse.charred&&cold.removed>mid.removed,'Preview includes the depot and apartments');
 click('repeatDemo');q.advance(.65);click('back');await settle();
 test(!q.snapshot().removed&&!q.snapshot().burned&&q.phase==='ready'&&!q.fires.length,'Cancel preview with a pending impact');
 const opening=q.rounds[0];
 try{
  q.rounds[0]=[opening[0]];q.restart();q.beginWave();q.advance(8.7);await settle();
  click('pause');const frozen=q.snapshot().removed;q.advance(9);
  test(q.snapshot().removed===frozen&&q.fires.length===1,'Fire pauses');
  click('action');for(let i=0;i<6;i++){q.advance(1.09);await settle()}
  test(q.snapshot().burned>0&&q.snapshot().removed===first.removed+q.snapshot().burned&&warehouse.charred,'Gameplay matches initial depot hit');
  click('pause');click('inspect');
  test(q.filmInfo().fire===q.snapshot().burned&&!document.getElementById('replay'),'Inspect fire loss without a single-site replay');
  click('back')
 }finally{q.rounds[0]=opening;q.restart()}
 q.beginWave();q.advance(8.7);await settle();q.draw();
 test(q.ops.breached&&q.fires.length&&q.ops.energy===0,'Marked target damaged');
 q.power("crew");test(q.fires.length===1,'Power required');
 q.ops.energy=100;q.draw();click('crew');q.draw();
 test(!q.fires.length&&warehouse.left===warehouse.v.all&&q.ops.rescues===1&&!q.ops.energy&&q.ops.breached,'Crew restores fire damage without undoing the breach');
 q.restart();q.beginWave();q.ops.energy=100;q.power('crew');
 test(q.ops.energy===100,'No fire, no charge spent');
 q.fire({x:36,y:10});q.draw();click('drive');
 test(q.ops.uses===1&&q.ops.surge===5&&q.snapshot().battery.every(t=>!t),'Drive refills battery');
 q.fire({x:24,y:8});q.frame(.9);test(q.pulses[1].range>8.5&&q.snapshot().battery.every(t=>!t),'Overdrive range and reload');
 click('pause');const boost=q.ops.surge;q.advance(9);test(boost===q.ops.surge,'Overdrive pauses');click('action');
 q.advance(4.3);test(q.ops.surge===0,'Overdrive expires');
 q.restart();q.beginWave();for(let k=0;k<410&&q.phase==='live';k++){
  if(k%6===0){const v=q.threats.find(e=>e.t/e.life>e.reveal+.05);if(v)q.fire(q.head(v))}
  q.advance(.1);if(q.busy)await settle()
 }
 test(q.phase==='between'&&q.ops.badges===1&&q.ops.energy===100&&q.ops.bestChain>=4,'Protect a site and charge power with intercepts');
 click('wide');q.advance(6.1);test(q.ops.radius>7&&q.ops.site.template===1&&q.ops.energy===100,'Refit and new objective');
 q.restart();
 const best=q.ops.best;
 click('practice');q.advance(1.76);
 const carrier=q.threats[0];
 test(carrier.carrier&&carrier.hull===6&&q.ops.energy===100,'Carrier drill');
 q.fire(q.head(carrier));q.frame(1.34);test(carrier.hull===5&&carrier.fired===1,'Only one hit per blast');
 q.power('drive');for(let i=0;i<5;i++){q.fire(q.head(carrier));q.advance(.17)}
 // Carrier darts can leave the blast radius on wide screens. Protect the site until the drill resolves.
 for(let i=0;i<95&&q.phase==='live';i++){
  const dart=q.threats.find(e=>e.kind==='dart'&&e.t>.25);
  if(dart&&i%4===0)q.fire(q.head(dart));
  q.advance(.1);await settle()
 }
 test(q.phase==='won'&&!q.threats.length&&q.ops.best===best,'Six hits, isolated drill score');
 click('action');q.advance(12.3);test(q.threats.find(e=>e.carrier).fired===6,'Six carrier launches');
 for(let i=0;i<100&&q.phase==='live';i++){q.advance(.1);await settle()}
 test(q.phase==='lost'&&q.ops.best===best,'Carrier escape');
 click('again');test(q.phase==='ready'&&!q.ops.drill&&q.snapshot().removed===0,'Leave drill');
 test(q.waves.length===5&&q.remaining()===300,'Five minute clock');
 test(q.threats.length===1&&q.rounds[0].every(t=>t[4]==='light'),'Training wave');
 test(q.rounds.every((a,i)=>a.length===[16,36,70,101,140][i]&&a.every(t=>t[0]+t[3]<q.waves[i].seconds)),'Schedule');
 for(const [k,i] of Object.entries({light:0,heavy:1,drone:2,armored:3,split:3})){
  test(q.rounds.findIndex(a=>a.some(t=>t[4]===k))===i,'Introduction of '+k)
 }
 const e=q.threats[0],path=t=>q.pathPoint(e,e.reveal+t*(1-e.reveal));
 const run=t=>path(t).distanceTo(path(t+.08));
 test(e.t/e.life<e.reveal&&!q.visibleBeyondRidge(e,0)&&q.visibleBeyondRidge(e,e.reveal),'Launch cover');
 test(run(.28)>1.7*run(0)&&run(.8)>1.22*run(.28),'Incoming speed ramp');
 test(q.project(path(.5)).y<q.project(path(0)).y-5&&path(1).distanceTo(e.contact)<.001,'Ascent and roof contact');
 click('begin');q.advance(1.8);q.fire(q.head(e));
 const b=q.pulses[0],p=t=>q.interceptorPoint(b,t),aim=q.project(p(1));
 test(p(0).distanceTo(q.cradles[b.cell])<.001&&p(.1).y>p(0).y,'Launcher exit');
 test(p(.2).distanceTo(p(.4))>p(0).distanceTo(p(.2))&&p(.8).distanceTo(p(1))>p(.4).distanceTo(p(.6)),'Interceptor speed ramp');
 test(Math.hypot(aim.x-b.p.x,aim.y-b.p.y)<.01,'Aim');
 q.frame(b.delay+.36);
 test(q.snapshot().stops===1&&q.blasts.some(b=>b.air)&&q.blasts.some(b=>b.kind==='fragment'),'Airburst');
 click('pause');const paused=q.remaining();q.frame(9);test(q.remaining()===paused,'Pause clock');click('action');
 q.frame(.83);test(!q.pulses.length&&q.blasts.some(b=>b.air),'Visual smoke');
 q.advance(1.32);test(!q.blasts.some(b=>b.air),'Smoke cleared');
 for(let i=0;i<7;i++)q.fire({x:0,y:-20});
 test(q.snapshot().launched===6,'Five tube limit');q.advance(2.65);
 test(q.snapshot().battery.every(t=>t===0),'Reload');
 click('pause');click('again');test(q.remaining()===300&&q.snapshot().launched===0,'Restart');

 // Controlled comparisons on a fresh copy of the same warehouse.
 const orig=q.rounds[0],damage={};
 try{
  for(const kind of ['light','heavy','armored']){
   q.rounds[0]=[[0,39,-1,7,kind,0]];
   q.restart();q.beginWave();const target=q.threats[0],o=target.o;
   q.advance(7.12);await settle();damage[kind]=o.v.all-o.left
  }
  test(damage.light>0&&damage.heavy>128612&&damage.armored>249142&&damage.armored>damage.heavy&&damage.heavy>damage.light,'Increased large rocket damage');
  q.restart();q.beginWave();q.advance(2.12);
  let armored=q.threats[0];q.fire(q.head(armored));
  q.frame(q.pulses[0].delay+.97);
  test(q.threats.includes(armored)&&armored.armor===0&&!q.snapshot().stops,'One blast strips armor once');
  q.fire(q.head(armored));q.frame(q.pulses[0].delay+.4);
  test(q.snapshot().stops===1&&!q.threats.length,'Second blast destroys armored rocket');
  q.rounds[0]=[[0,39,-1,8,'drone',0]];
  q.restart();q.beginWave();q.frame(.69);let drone=q.threats[0];
  test(q.head(drone,7).x>q.head(drone,1).x+55,'Drone crosses skyline');
  q.fire(q.head(drone));q.frame(q.pulses[0].delay+.42);q.advance(7);
  test(q.snapshot().stops===1&&q.snapshot().points===225&&q.snapshot().created===1&&!q.threats.length,'Prevent both launches');
  q.restart();q.beginWave();q.frame(2.6);
  drone=q.threats.find(e=>e.drone);
  const dart=q.threats.find(e=>e.kind==='dart');
  test(drone.fired===1&&dart&&dart.start.distanceTo(q.pathPoint(drone,.30))<3.5,'One drone launch');
  q.fire(q.head(drone));q.frame(q.pulses[0].delay+.45);q.advance(.9);
  test(!q.threats.includes(drone)&&q.threats.includes(dart)&&q.snapshot().created===2,'One rocket survives its drone');
  q.restart();q.beginWave();q.frame(4.48);
  const darts=q.threats.filter(e=>e.kind==='dart');
  test(darts.length===2&&darts[0].o!==darts[1].o&&q.threats[0].fired===2,'Both pods fire');
  q.advance(3.7);await settle();
  test(!q.threats.length&&q.snapshot().departed===1&&q.snapshot().leaks===2&&q.snapshot().removed>0,'Aircraft departs, rockets damage two lots');
  q.restart();q.beginWave();q.frame(2.85);q.fire(q.head(q.threats.find(e=>e.kind==='dart')));
  q.frame(q.pulses[0].delay+.4);test(q.snapshot().stops===1&&q.threats[0].drone,'Intercept a launched dart');

  q.rounds[0]=[[0,39,2,6.35,'split',0]];
  q.restart();q.beginWave();q.frame(1.58);q.fire(q.head(q.threats[0]));q.advance(6);
  test(q.snapshot().stops===1&&!q.snapshot().splits&&q.snapshot().created===1&&q.snapshot().points===375,'Prevent split');
  q.restart();q.beginWave();q.frame(3.86);
  test(q.threats.length===3&&q.threats.every(e=>e.kind==='warhead'&&e.start.distanceTo(q.threats[0].start)<.001),'Three warheads from one position');
  test(new Set(q.threats.map(e=>e.o.id)).size===3,'Distinct lots');
  q.frame(.7);
  const middle=q.threats[1];
  q.fire(q.head(middle));q.frame(q.pulses[0].delay+.41);
  test(!q.threats.includes(middle)&&q.snapshot().stops===1,'Separate warhead interception');
  q.advance(3);await settle();
  test(q.snapshot().leaks===2&&q.snapshot().removed>0&&!q.threats.length&&q.snapshot().splits===1&&q.snapshot().created===4,'Independent warhead damage');
 }finally{q.rounds[0]=orig;q.restart()}
 console.log('Voxels removed',JSON.stringify(damage));
 click('begin');q.advance(12.27);await settle();q.draw();
 const o=q.targets.find(o=>o.template===39);
 test(q.snapshot().leaks===2&&q.snapshot().hits===1&&o.hitCount>=2&&o.mask&&o.cross&&o.left>o.v.all*.9,'Two small roof hits');
 click('pause');click('inspect');const snap=JSON.stringify(q.snapshot());
 q.frame(3.7);
 test(!q.filmInfo().view&&JSON.stringify(q.snapshot())===snap,'Inspection leaves simulation paused');
 click('back');click('action');
 for(let i=0;i<340&&q.phase==='live';i++){q.advance(.1);if(q.busy)await wait(25)}
 test(q.phase==='between'&&q.fix!==undefined,'Repair available');
 const repaired=q.targets[q.fix];click('holdRefit');let left=q.remaining();q.frame(7);
 test(q.remaining()===left,'Refit pause');click('holdRefit');
 click('inspect');q.frame(7);test(q.remaining()===left,'Inspection pauses refit');click('back');
 click('action');q.advance(6.01);
 test(q.level===1&&repaired.left===repaired.v.all&&!repaired.mask&&!repaired.hitCount,'Repair applied');

 async function play(active){
  q.restart();q.beginWave();let i=0,armor=0,drones=0;
  while(['live','between'].includes(q.phase)&&i<3070){
   const phase=q.phase;
   if(active&&phase==='live'&&i%8===0){
    const weight=e=>e.drone?(2-e.fired)*2.8:({split:7,armored:4,heavy:3,warhead:2,dart:1,light:1}[e.kind]);
    const t=q.threats.slice().sort((a,b)=>weight(b)-weight(a)).find(e=>e.life-e.t>.83&&e.t>e.life*e.reveal+.43&&!q.pulses.some(b=>Math.hypot(b.p.x-q.cue(e).x,b.p.y-q.cue(e).y)<6.9));
    if(t)q.fire(q.head(t))
   }
   if(phase==='live'){armor+=+q.threats.some(e=>e.armor);drones+=+q.threats.some(e=>e.drone)}
   if(phase==='between'&&active)click('bonus');
   q.advance(.1);i++;
   if(i%200===0)q.draw();
   if(q.busy||i%20===0)await wait(q.busy?18:1);
   if(phase==='live'&&phase!==q.phase){
    const s=q.snapshot();
    results.push({active,wave:s.stage+1,seconds:i/10,stops:s.stops,leaks:s.leaks,hp:s.hp});
    if(active)test(close(i/10,[38,92,154,224,300][q.level],.55),'Round duration')
   }
  }
  if(active){
   const s=q.snapshot();
   test(q.phase==='won'&&q.remaining()===0&&s.hp>=.75&&s.combos>0&&s.created>=363&&s.stops+s.leaks+s.departed+s.splits===s.created&&armor&&drones,'Victory');
   test(s.battery.length===7&&close(q.cooldown,2.55*.85*.85),'Capped launcher and faster reload')
  }else test(q.phase==='lost'&&q.integrity()<.75,'Idle loss');
  click('action');q.draw();
  test(q.phase==='ready'&&q.targets.every(o=>!o.mask&&!o.dead&&!o.hitCount)&&q.snapshot().battery.length===5&&q.remaining()===300,'Clean reset')
 }
 await play(false);await play(true);
 console.table(results);return results
})(window.qa)
