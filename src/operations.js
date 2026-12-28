// A site contract and two mutually exclusive uses of one stored charge.
const watchList=[39,1,30,10,0];
const ops={best:0};
function resetOps(){
 Object.assign(ops,{drill:false,request:null,energy:0,surge:0,chain:0,bestChain:0,deadline:0,badges:0,bonus:0,radius:6.38,uses:0,rescues:0,record:false})
}
resetOps();
function startDrill(){
 if(phase!=='ready')restart();
 ops.drill=true;ops.energy=100;created=0;prepare(4);beginWave()
}
function brief(){
 const candidate=lotMap.get(watchList[stage]);
 const site=!candidate.dead?candidate:sites.find(o=>!o.dead);
 const list=sequence.filter(e=>!['split','drone','carrier'].includes(e[4]));
 // Reuse scheduled rockets, never add a simultaneous salvo to the tutorial.
 const tagged=new Set();
 if(site&&sequence===campaign[stage]){
  const count=stage+3;
  for(let j=0;j<count;j++)tagged.add(list[round((list.length-1)*j/(count-1))])
 }
 Object.assign(ops,{request:null,site,tagged,breached:false,chain:0,deadline:0,bonus:0,surge:0})
}
function newBest(){
 if(ops.best>=points)return;
 ops.best=points;ops.record=true;

}
function settleObjective(lost){
 if(!ops.breached&&!lost&&ops.site&&!ops.site.dead){
  ops.badges++;ops.bonus=1500;points+=ops.bonus;ops.energy=min(100,ops.energy+50)
 }
 ops.surge=0;ops.chain=0;
 if(lost||stage===4&&mode!=='survival')newBest()
}
function markImpact(e){
 if(previewSite)return;
 ops.chain=0;
 if(e.o===ops.site&&!ops.breached){
  ops.breached=true;say(ops.site.name+' took a hit',2)
 }
}
function onCatch(e,b){
 ops.chain=(battleTime<=ops.deadline?ops.chain:0)+1;ops.deadline=battleTime+3.25;
 ops.bestChain=max(ops.chain,ops.bestChain);
 const before=ops.energy;
 if(!ops.surge)ops.energy=min(100,before+12+(b.hits>1?8:0)+(e.o===ops.site?4:0));
 if(before<100&&ops.energy===100){
  say(canFix()?'<b>Power ready</b> · E for Overdrive or F for fire crews':'<b>Power ready</b> · E for Overdrive',2.15);
  if(sound){mixer.sample('plate',null,.22,1.47);mixer.sample('plate',null,.26,1.92,.14)}
 }
 return 1+min(3,floor(ops.chain/4))
}
function tickOps(dt){
 if(battleTime>ops.deadline)ops.chain=0;
 ops.surge=max(0,ops.surge-dt)
}
function strength(){return ops.radius*(ops.surge?1.35:1)}
function firstFire(){
 let o=null;
 for(const fire of fires)if(!fire.o.dead&&(!o||fire.o.left/fire.o.v.all<o.left/o.v.all))o=fire.o;
 return o
}
function power(mode){
 if(phase!=='live'||inspect||ops.energy<100||ops.surge)return;
 if(mode==='crew'){
  if(!canFix()){say('No repairs left',1.5);return}
  const o=firstFire();
  if(!o){say('Fire crews need an active fire',1.18);return}
  // Discard queued heat ticks for this site. Wait out any worker job that
  // already carries its mask to avoid restoring stale damage after a repair.
  if(pending?.jobs.some(j=>j.id===o.id)){
   ops.request=o;return
  }
  fires.splice(fires.findIndex(b=>b.o===o),1);logWaveRepair(o);repair(o);repairs++;ops.rescues++;
  const p=project(V(o.x,o.y+o.h,o.z));
  spark(p,'#98ffb8','Rebuilt',true);
  say('<b>Crews restored</b> '+o.name,1.44)
 }else if(mode==='drive'){
  ops.surge=5;ops.uses++;battery.fill(0);
  spark(project(source),aqua);say('<b>Overdrive</b> · Wider blasts and fast reloads',1.52)
 }else return;
 ops.energy=0;ops.request=null;
 if(sound){mixer.sample('clunk',null,.38,1.13);mixer.sample('tap',null,.44,1.62,.05)}
}
function updateOps(){
 const active=phase==='live'&&!inspect,site=ops.site;
 $('powers').hidden=$('contract').hidden=!active;$('combo').hidden=!active||ops.chain<2;
 document.body.classList.toggle('powered',active&&!!ops.surge);
 if(!active)return;
 const charged=ops.energy>=100,fire=firstFire();
 put('landmark',(ops.breached?'Hit · ':'Protect ')+site.name);
 $('contract').classList.toggle('broken',ops.breached);
 put('chain',ops.chain+' streak  /  ×'+(1+min(3,floor(ops.chain/4))));
 $('lifeBar').style.width=clamp((ops.deadline-battleTime)/3.25)*100+'%';
 $('powers').classList.toggle('full',charged);
 $('powerLine').style.width=(ops.surge?ops.surge*20:ops.energy)+'%';
 put('charge',ops.surge?ops.surge.toFixed(1)+'s':ops.energy+'%');
 $('drive').disabled=!charged;$('crew').disabled=!charged||!fire||!canFix();
 put('crewName',!canFix()?'No repairs':fire?'Save '+fire.name:'Fire crews');
 put('boostName',ops.surge?'Active':'Overdrive')
}
function diamond(p,r,color){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(.7854);ctx.fillStyle='#14212bf1';
 ctx.fillRect(-r,-r,r*2,r*2);ctx.lineWidth=.19;ctx.strokeStyle=color;
 ctx.strokeRect(-r,-r,r*2,r*2);ctx.fillStyle=color;ctx.fillRect(-r*.48,-r*.48,r*.96,r*.96);ctx.restore()
}
function drawObjective(){
 if(phase!=='live'||!ops.site||ops.breached)return;
 const o=ops.site,k=clamp(9/K,1,2.3),base=project(V(o.x,o.h-(o.type==='warehouse'?2.55:1.1),o.z+.22*o.d));
 const p={x:base.x,y:base.y-2.95*k};
 line(base,p,'#111927',.42*k);line(base,p,'#ffdb83',.18*k);
 ctx.save();ctx.translate(base.x,base.y);ctx.scale(1,.43);circle(0,0,.88*k,'#ffda7c',.19*k);ctx.restore();
 if(!down(0))for(const e of threats){
  if(e.o!==o||e.kind==='split'||e.drone||e.t<e.life*e.reveal)continue;
  const h=head(e);
  ctx.save();ctx.setLineDash([.4,.72]);line(h,p,'#101d3396',.27*k);line(h,p,'#ffdf85c4',.13*k);ctx.restore();
  diamond({x:h.x-2.32*k,y:h.y-.65*k},.62*k,'#ffd570')
 }
 diamond({x:p.x,y:p.y+.19*sin(battleTime*4)},.94*k,'#ffd570')
}
