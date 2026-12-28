// One five-minute match. All timers use the simulation clock, including refits.
const refitDuration=6;
const waves=[
 {seconds:38,name:'First contact',brief:'Click a red rocket to intercept it.'},
 {seconds:48,name:'Heavy arrivals',brief:'Amber rockets tear out larger sections of a building.'},
 {seconds:56,name:'Crosswinds',brief:'Each violet drone fires twice as it crosses the city. Stop it early to prevent both launches.'},
 {seconds:64,name:'Heavy armor',brief:'Gold bars mean two hits. A green triple rocket splits into three warheads.'},
 {seconds:70,name:'Last stand',brief:'A six-hit carrier arrives near the end. Save power for Overdrive.'}
];
const totalTime=waves.reduce((sum,w)=>sum+w.seconds,0)+(waves.length-1)*refitDuration;
const profiles={
 light:  {size:1,damage:1.26,points:100},
 heavy:  {size:1.56,damage:3.1,points:200},
 carrier:{size:1,damage:0,points:1500},
 drone:  {size:1,damage:0,points:225},
 dart:   {size:.92,damage:1.41,points:125},
 split:  {size:1.74,damage:0,points:375},
 warhead:{size:1.04,damage:1.88,points:150},
 armored:{size:1.86,damage:3.89,points:350}
};
// Keep schedules independent of effects, frame rate, and how much rubble was made.
function raid(level){
 const entries=[];
 const push=(time,id,x,life,kind='light',lead=0)=>entries.push([time,id,x,life,kind,lead]);
 const duration=waves[level].seconds;
 const sorted=()=>entries.sort((a,b)=>a[0]-b[0]);
 if(!level){
  // Teach one click, then two spaced targets, then grouped catches.
  push(0,39,-21,8.6,'light',.72);
  push(3.95,39,46,8.25);
  push(7.41,10,12,7.96);
  push(10.4,0,-52,7.91);
  for(const [at,x,a,b] of [[13.1,29,18,47],[16.55,-38,13,42],[19.9,4,39,17],[23.1,55,30,1],[26.6,-28,21,27],[30,12,49,20]]){
   push(at,a,x-1.94,7.1);push(at+.21,b,x+1.94,7.27)
  }
  return sorted()
 }
 const groups=[
  [39,39,40,17,46],[13,42,14,43,49],[30,1,44,15,10],[53,54,55,56,57],[0,23,48,20,19],
  [46,28,13,17,39],[10,11,15,44,10],[18,47,57,43,56],[21,27,50,51,22],
  [49,20,0,52,27],[45,16,30,1,10],[23,48,19,20,30],[54,24,25,26,53],[17,39,39,45,28]
 ];
 let seed=82498+level*33;
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const count=[0,20,26,34,43][level],span=duration-[0,7.68,7.19,6.85,6.53][level];
 const pattern=[[],[1,2,2,3,1,2],[2,2,3,2,3],[3,2,3,3,2],[3,3,2,4,3,2]][level];
 for(let i=0;i<count;i++){
  const group=groups[(i*5+level*3)%groups.length],x=-57+114*roll();
  const frac=i/(count-1);
  // Build pressure in the finale while preserving breathing room between groups.
  const surge=level===4?.34*(frac-frac*frac):0;
  const start=(frac+surge)*span+(i&&i<count-1?.58*sin(i*1.17+level):0);
  const size=pattern[i%pattern.length];
  const flight=7.12-level*.53+roll()*.28;
  for(let j=0;j<size;j++){
   const triple=!j&&((level===3&&(i===11||i===24))||(level===4&&(i===0||i%6===3)));
   const armor=!triple&&level>=3&&!j&&i%(level===3?5:4)===0;
   const heavy=(level===1?i%3===0:i%(level===4?2:3)===1)&&j===size-1;
   const kind=triple?'split':armor?'armored':heavy?'heavy':'light';
   const t=start+.14*j,life=flight+(triple?1.09:armor?.83:heavy?.31:0)+.09*j;
   push(t,group[j],x+(j-(size-1)*.5)*(level===4?4.6:3.6),min(life,duration-.42-t),kind,t===0?.78:0)
  }
 }
 if(level>=2){
  const n=[0,0,8,12,18][level];
  for(let k=0;k<n;k++){
   const t=(duration-8.6)*k/(n-1);
   const flight=8.02-(level-2)*.65+roll()*.18;
   if(level===4&&k===14)push(49.4,0,1,15.1,'carrier');
   else push(t,groups[(k*3+4)%groups.length][k%3],k%2?1:-1,flight,'drone')
  }
 }
 return sorted()
}
const rounds=waves.map((_,i)=>raid(i)),campaign=rounds.slice();
function missionHint(){
 if(ops.drill)return threats.some(e=>e.carrier)?'Hit the carrier <b>six times</b>. Hold to fire.':'Intercept any remaining rockets.';
 if(!stage){
  if(waveTime<8)return stops?'Nice shot. <b>Each tube reloads</b> on its own.':'<b>Click the red rocket</b> as it clears the peaks.';
  if(waveTime<13.65)return 'Stop <b class="amber">gold diamonds</b> to protect the depot.';
  if(waveTime<19.6)return 'Catch a pair with <b>one blast.</b>';
  if(waveTime<27)return '<b>Keep a streak</b> for up to 4× points.';
  if(waveTime<32)return 'Keep the city at <b>'+GOAL*100+'% integrity</b> or higher.'
 }
 if(stage===3&&waveTime>firstSplitAt&&waveTime<firstSplitAt+5)return '<b class="lime">Green rockets</b> split into three. Catch them early!';
 if(waveTime<6)return ['','<b class="amber">Amber rockets</b> do more damage.','<b class="violet">Drones fire twice.</b> Stop them early.','<b class="amber">Two gold bars</b> mean two hits.','<b class="lime">Green rockets</b> split into three.'][stage];
 if(stage===4&&waveTime>46&&waveTime<49.4)return '<b class="violet">Carrier approaching</b> · Save your charge.';
 if(waveTime>waves[stage].seconds-6&&!threats.length)return stage===waves.length-1?'Checking city integrity…':'Sector clear. <b>Refit incoming.</b>';
 return ''
}
function clockText(t){
 const s=Math.max(0,Math.ceil(t-1e-5));return floor(s/60)+':'+String(s%60).padStart(2,'0')
}
function remaining(){
 if(mode==='survival'&&!ops.drill)return max(0,waves[stage].seconds-waveTime);
 if(ops.drill)return max(0,17-waveTime);
 if(phase==='won')return 0;
 const elapsed=waves.slice(0,stage).reduce((s,w)=>s+w.seconds+refitDuration,0)+min(waveTime,waves[stage].seconds);
 return max(0,totalTime-elapsed-(phase==='between'?refitDuration-breakLeft:0))
}
