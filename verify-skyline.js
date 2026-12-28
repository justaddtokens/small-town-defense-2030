// Run on a fresh ?test&manual load. Test a real lot at two different impact strengths.
(async q=>{
 const test=(ok,message)=>{if(!ok)throw Error(message)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const click=id=>document.getElementById(id).click();
 const count=style=>q.targets.filter(o=>o.v.style===style).length;
 test(count('apartments')===27&&count('tower')===11,'Skyline volumes');
 test(q.targets.reduce((n,o)=>n+o.v.all,0)===27614560,'Packed city');
 const lot=q.targets.find(o=>o.template===49);
 async function hit(kind){
  q.restart();q.selectMode('normal');
  q.rounds[0]=[[0,49,-21,6,kind,0]];
  q.restart();q.beginWave();q.advance(6.05);
  for(let i=0;i<350&&!lot.mask;i++){await wait(8);q.advance(1/120)}
  test(lot.mask&&lot.left<lot.v.all,'Direct impact removes voxels');
  q.draw()
 }
 await hit('light');
 test(!lot.dead&&lot.g.visible&&lot.left>0,'Light hit leaves the apartments standing');
 await hit('armored');
 test(lot.dead&&q.streetStats().falling&&!lot.g.visible,'Separate moving storeys');
 q.frame(.42);
 const s=q.streetStats();
 test(s.people&&s.cars&&s.airborne&&s.peak>2,'Pedestrians and cars lift off');
 test(s.active<s.actors,'Localized impulses');
 for(let i=0;i<500&&q.phase==='live';i++){q.advance(.12);if(q.busy)await wait(8)}
 const settled=q.streetStats();
 test(q.phase==='between'&&settled.bounces&&!settled.falling&&lot.rubble,'Contact and rubble at refit');
 const before=JSON.stringify(q.snapshot()),clock=q.remaining();
 click('highlight');
 const f=q.filmInfo();
 test(f.view==='town'&&f.collapses&&f.impulses,'Collapse and launch data in town replay');
 for(let t=.04;t<f.duration-.06;t+=.04)q.frame(.04);
 test(q.filmInfo().matches&&q.filmInfo().lost===f.count,'Replay matches live voxel loss');
 click('filmRestart');q.frame(.58);click('filmSkip');
 test(before===JSON.stringify(q.snapshot())&&clock===q.remaining(),'Replay isolated from match');
 q.beginWave('repair');
 test(lot.g.visible&&!lot.dead&&!lot.rubble&&lot.left===lot.v.all,'Rebuilt apartments');
 test(!q.streetStats().active&&!q.filmInfo().events,'Fresh street and wave');
 q.restart();q.selectMode('normal');q.draw();
 return 'Skyline, partial damage, collapse, street physics, replay and repair'
})(window.qa)
