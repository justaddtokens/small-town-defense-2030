// Public services belong to real voxel lots. Damage and repair affect this run only.
const services=[
 [1,'Power station','Power','Slower reloads'],
 [0,'Radar tower','Radar','No guidance'],
 [30,'Factory','Factory','Two tubes offline'],
 [10,'Fire station','Fire','Faster spread']
];
const templates=rounds.map(w=>w.map(e=>e.slice()));
const modeInfo={
 casual:['Casual','Original pace. Learn to intercept with forgiving damage and unlimited refits.'],
 normal:['Normal','Five waves in five minutes. Keep town integrity at 75% or higher.'],
 hard:['Hard','Faster attacks and heavier damage. Only three repairs for the entire run.'],
 daily:['Daily','One shared attack pattern each day. Normal rules, new skies at midnight UTC.'],
 survival:['Survival','Endless waves. Limited upgrades. Hold at least 75% integrity for as long as you can.']
};
let mode='normal',cycle=0,repairs=0,spreadCount=0,shakeLeft=0,day='',runId='',newUnlock=false;
const sandboxTest=new URLSearchParams(location.search).has('manual');
const today=()=>new Date().toISOString().slice(0,10);
function readTown(k,d){try{return JSON.parse(localStorage.getItem('std2030.'+k))??d}catch{return d}}
function saveTown(k,value){try{localStorage.setItem('std2030.'+k,JSON.stringify(value))}catch{}}
let unlocked=readTown('survival',false);
const actualWave=()=>stage+1+cycle;
const waveNumber=(offset=0)=>String(actualWave()+offset).padStart(2,'0');
const category=()=>mode==='daily'?'daily-'+day:mode;
const canFix=()=>mode!=='hard'||repairs<3;
const down=id=>{const o=lotMap.get(id);return !!o&&(o.dead||o.strain>=1)};
const tubes=()=>battery.length-(down(30)?2:0);
const loaded=()=>battery.some((v,i)=>i<tubes()&&!v);
const offlineList=()=>services.filter(([id])=>down(id));
function schedule(index,lap=0){
 let seed=((Number(day.replaceAll('-',''))+lap*17819+index*7613)>>>0);
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const daily=mode==='daily',endless=mode==='survival',fast=mode==='hard';
 const speedFactor=fast?.82:(endless?max(.65,.98-lap*.045):1);
 const entries=templates[index].map(([t,id,x,life,k,lead],n)=>{
  const air=k==='carrier'||k==='drone';
  if((daily||lap)&&!(index===0&&!n)){
   x=air?(random()>.5?-1:1):clamp(x+(random()-.5)*54,-59,59);
   if(t>0)t*=.974+random()*.026;
  }
  return [t,id,x,life*(k==='carrier'?max(.86,speedFactor):speedFactor),k,lead]
 });
 if(lap)for(let j=0;j<min(40,lap*4);j++)
  entries.push([1+j*60/min(40,lap*4),watchList[j%5],random()*106-53,5*speedFactor,j%5?'light':'heavy',0]);
 rounds[index]=campaign[index]=entries.sort((a,b)=>a[0]-b[0])
}
function selectMode(value){
 if(phase!=='ready'||!(value in modeInfo)||(value==='survival'&&!unlocked))return;
 mode=value;day=today();cycle=0;
 for(let i=0;i<waves.length;i++)schedule(i);
 created=0;prepare(0);syncMenu();syncHud()
}
function townStart(){
 if(mode==='daily'&&day!==today())selectMode('daily');
 runId=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
 newUnlock=false;lastRecord=null;ops.best=board()[0]?.score||0;
 if(!beforeImage||beforeRatio!==W/H)captureTown(true)
}
function onStrike(o,f,count){
 if(f.burn||!count||previewSite||ops.drill)return;
 const heavy=f.family.blast,scale=mode==='casual'?.56:mode==='hard'?1.25:1;
 const was=down(o.template);
 o.strain=(o.strain||0)+scale*(heavy?1.1:f.kind==='dart'?.25:.41);
 if(mode!=='casual')o.stress=(o.stress||0)+(heavy?.00255:f.kind==='dart'?.00058:.00116)*scale;
 const svc=services.find(([id])=>id===o.template);
 if(svc&&!was&&down(o.template))say('<b>'+svc[1]+' offline</b> &middot; '+svc[3],2.2);
}
function spread(b){
 if(b.spread||previewSite||ops.drill||fires.length>=10)return;
 const short=down(10);
 if(battleTime-b.start<(short?1.6:mode==='casual'?5.4:3.65))return;
 b.spread=true;
 if((b.hops||0)>=(short?2:1))return;
 const close=o=>hypot(max(0,abs(o.x-b.o.x)-(o.w+b.o.w)*.5),max(0,abs(o.z-b.o.z)-(o.d+b.o.d)*.5));
 const o=sites.filter(o=>!o.dead&&o!==b.o&&close(o)<(short?7:4.8)&&!fires.some(f=>f.o===o)).sort((a,c)=>close(a)-close(c))[0];
 if(!o)return;
 const p=surface(o,b.o.id);
 fires.push({o,p,center:p.clone(),display:p.clone(),start:battleTime,next:battleTime+.45,expires:battleTime+4.7,
  size:short?1.16:.92,queued:false,step:0,hops:(b.hops||0)+1});
 spreadCount++;spark(project(p),'#ffb379','Fire spread',true)
}
function tremor(){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)shakeLeft=.36
}
function shakeFrame(dt){
 if(shakeLeft<=0)return;
 const a=shakeLeft=max(0,shakeLeft-dt);
 canvas.style.transform=hud.style.transform=a?'translate('+a*11*sin(107*a)+'px,'+a*7*sin(82*a)+'px) scale(1.012)':''
}
function structuralHit(f,o,p,radius){
 // A heavy strike can travel down the interior of a high-rise. Follow the
 // cut through the core, without letting a secondary cut hit another lot.
 if(o.v.floors){
  const bottom=o.y+o.v.slab*(o.v.floors*(f.kind==='armored'?.23:.44));
  const length=max(0,p.y-bottom),steps=Math.ceil(length/(radius*.85));
  for(let i=1;i<=steps;i++){
   const t=i/steps;
   const q=V(mix(p.x,o.x+.72*f.side,t*.81),p.y-t*length,mix(p.z,o.z+.4,t*.77));
   f.bursts.push({direct:o,p:q,internal:true,radius:radius*(.57+.41*t**3)})
  }
 }
 // Knock a connected bay out of the building under the point of entry.
 const base=p.clone().lerp(V(o.x,o.y+o.h*.4,o.z),.3);
 for(let j=0;j<3;j++){
  const q=base.clone();q.y=max(o.y+.48,base.y-j*radius*.48);q.x+=f.side*.26*j;
  f.bursts.push({direct:o,p:q,radius:radius*(.76-j*.09)})
 }
 tremor()
}
function dropMasonry(o,change,f){
 if(!f.family.blast||!change.direct)return;
 const p=change.dropped>200?worldPoint(o,change.detached):f.end.clone();
 for(let k=0;k<14;k++){
  const a=k*2.4,u=p.clone().add(V(1.8*cos(a),r(-1.6,.18),1.8*sin(a)));
  spawn(u,V(2*cos(a),r(-3,.55),2*sin(a)),r(.31,.84),pick([stone,oak,slate,ink]),r(.5,1.18),18)
 }
}
