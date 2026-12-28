// Run in a fresh ?test&manual tab. Does not publish scores to the host.
(async q=>{
 const test=(condition,label)=>{if(!condition)throw Error(label)};
 const el=id=>document.getElementById(id);
 const wait=t=>new Promise(r=>setTimeout(r,t));
 async function settle(){
  for(let i=0;q.busy&&i<1500;i++){q.advance(1/60);await wait(8)}
  test(!q.busy,'Damage worker idle')
 }
 q.restart();q.selectMode('daily');
 const pattern=JSON.stringify(q.rounds);
 q.selectMode('hard');test(pattern!==JSON.stringify(q.rounds),'Hard changes timing');
 q.selectMode('daily');test(pattern===JSON.stringify(q.rounds),'UTC daily repeatability');
 q.selectMode('normal');
 const serviceIds=[0,1,10,30];
 q.rounds[0]=serviceIds.map((id,i)=>[i*.12,id,-15,6,'heavy',0]);
 q.restart();q.beginWave();q.advance(6.6);await settle();q.draw();
 test(serviceIds.every(id=>q.down(id)),'Service outages');
 test(q.tubes()===3,'Factory limits tubes');
 for(let k=0;k<6;k++)q.fire({x:k,y:0});
 test(q.snapshot().launched===3,'Disabled tubes cannot fire');
 q.advance(2.7);await settle();test(q.spread>0,'Fire crosses lots');
 test(q.snapshot().battery[0]>.3,'Slow reload');
 for(const id of serviceIds)q.repair(q.targets.find(o=>o.template===id));
 test(serviceIds.every(id=>!q.down(id))&&q.tubes()===5,'Restored services');
 q.restart();q.selectMode('hard');
 q.rounds[0]=[0,1,2,3].map(i=>[i*3,39,-8,6,'light',0]);q.restart();q.beginWave();
 for(let i=0;i<4;i++){
  q.advance(i?3:6.1);await settle();q.ops.energy=100;q.power('crew')
 }
 test(q.repairs===3&&q.ops.energy===100&&q.fires.length,'Hard repair limit');
 test(q.filmInfo().repairs===3,'Preserve previously repaired hits');
 while(q.phase==='live'){q.advance(.2);if(q.busy)await wait(10)}
 el('highlight').click();
 const town=q.filmInfo();
 test(town.view==='town'&&town.repairs===3,'Show all repairs in the town view');
 q.frame(town.duration-.15);
 test(q.filmInfo().matches&&q.filmInfo().lost>q.snapshot().removed,'Wave reconstruction includes repairs');
 el('filmSkip').click();
 // An impact right before refit has no time to start a second fire.
 q.restart();q.selectMode('normal');q.rounds[0]=[[31.6,39,0,6,'light',0]];
 q.restart();q.beginWave();
 while(q.phase==='live'){q.advance(.13);if(q.busy)await wait(8)}
 el('highlight').click();
 test(q.filmInfo().view==='town'&&q.filmInfo().totals.length===1,'One damaged site still uses the town view');
 el('filmSkip').click();
 q.restart();q.selectMode('normal');q.beginWave();
 while(q.phase==='live'){q.advance(.13);if(q.busy)await wait(8)}
 test(q.phase==='between'&&!el('highlight').hidden,'Wave replay available at refit');
 const before=JSON.stringify(q.snapshot()),left=q.remaining();
 const ledger=q.filmInfo();
 test(ledger.count===q.snapshot().removed&&ledger.fire===q.snapshot().burned,'Record every lost voxel once');
 test(ledger.totals.length>1&&ledger.totals.every(([id,n])=>q.targets[id].v.all-q.targets[id].left===n),'Full damage by site');
 test(!el('filmSite')&&!el('filmTown')&&!el('replay'),'No building replay controls');
 el('highlight').click();q.frame(.12);
 test(q.filmInfo().view==='town','Town playback starts immediately');
 el('filmPlay').click();q.frame(3);test(q.filmInfo().elapsed===.12,'Pause playback');el('filmPlay').click();
 q.frame(.9);el('filmRestart').click();
 test(q.filmInfo().view==='town'&&q.filmInfo().elapsed===0&&!q.filmInfo().lost,'Restart at the beginning of town playback');
 for(let i=0;i<90;i++){
  const f=q.filmInfo();test(f.view==='town','Only the town view plays');
  if(f.duration-f.elapsed<.26)break;
  q.frame(.2)
 }
 const f=q.filmInfo();
 test(f.matches&&f.lost===ledger.count&&f.next===ledger.events,'Recreated every cut across town');
 q.frame(.35);
 test(!q.filmInfo().view&&q.phase==='between'&&!el('modal').hidden,'Automatic return to refit');
 el('highlight').click();q.frame(.9);el('filmSkip').click();
 test(!q.filmInfo().view&&before===JSON.stringify(q.snapshot())&&left===q.remaining(),'Playback and skipping leave timers and game state intact');
 q.advance(6.01);
 test(q.level===1&&q.phase==='live'&&!q.filmInfo().events,'New wave starts with an empty damage timeline');
 q.restart();q.selectMode('normal');
 return 'Daily schedule, service failures, fire spread, repairs and town replay isolation passed'
})(window.qa)
