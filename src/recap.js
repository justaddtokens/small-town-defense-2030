// Each wave has a single timeline shared by every affected site.
// A repair is an event, so it never erases the damage which preceded it.
let film,recap=null;
function resetFilm(){
 film={start:battleTime,tracks:new Map(),events:[],count:0,repairs:0,fire:0}
}
function logWaveDamage(o,f,change,count,cuts){
 let track=film.tracks.get(o);
 if(!track){
  // Masks are immutable outside fracture(). The fallback also works on copies.
  track={o,mask:o.mask,left:o.left,faces:o.liveFaces,scorch:o.scorchZones?.map(v=>v.clone()),
   charred:!!o.charred,events:[],count:0};
  film.tracks.set(o,track)
 }
 const item={o,p:f.end.clone(),cuts,kind:f.kind,heavy:f.family.blast,side:f.side,
  time:waveTime,count,left:change.left,dead:change.dead,failure:change.failure,radius:f.radius,
  lifts:f.lifts,collapseLifts:f.collapseLifts,
  patch:change.patch,faces:change.fresh,primary:f.landing.o===o};
 f.lifts=null;
 film.events.push(item);track.events.push(item);
 track.count+=count;film.count+=count;
 if(f.burn)film.fire+=count
}
function logWaveRepair(o){
 const track=film.tracks.get(o);if(!track)return;
 const event={o,time:waveTime,count:0,repair:true,left:o.v.all,p:V(o.x,o.y+o.h*.7,o.z)};
 film.events.push(event);track.events.push(event);film.repairs++
}
// All the interior faces a building exposes during the wave share one mesh.
// Reveal additional ranges with each cut and discard surfaces that crumble later.
function prepareFilmModel(track){
 const {o}=track,copy=cloneForReplay(o);
 const masks=track.mask?.slice()||new Uint8Array(o.v.size[0]*o.v.size[1]*o.v.size[2]/8);
 const start=track.faces?.length||0;
 const faces=new Uint32Array(track.events.reduce((n,e)=>n+(e.faces?.length||0),start));
 if(start)faces.set(track.faces);
 let size=start;
 for(const e of track.events)if(e.faces){faces.set(e.faces,size);size+=e.faces.length}
 copy.scorchZones=track.scorch?.map(v=>v.clone());recordScorch(copy,[]);
 copy.charred=track.charred;
 carve(copy,{mask:masks,faces,left:track.left});
 copy.nFaces=start;copy.firstFace=0;
 if(copy.cross){
  const m=copy.cross;
  m.castShadow=false;m.material=crossMaterial.clone();
  m.material.onBeforeCompile=s=>{
   s.uniforms.holes={value:copy.tex};
   s.vertexShader='varying vec3 faceCell;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfaceCell=position-normal*.04;');
   s.fragmentShader='uniform highp sampler3D holes; varying vec3 faceCell;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     ivec3 cell=ivec3(floor(faceCell));
     int bits=int(texelFetch(holes,ivec3(cell.x>>3,cell.y,cell.z),0).r*255.+.5);
     if((bits & (1<<(cell.x&7)))!=0)discard;`)
  };
  m.geometry.setDrawRange(0,start*6)
 }
 return copy
}
function applyFilmCut(copy,e){
 copy.left=e.left;
 replayStreet(recap.traffic,e.lifts);replayStreet(recap.traffic,e.collapseLifts);
 if(!e.repair&&e.kind!=='fire'&&e.primary)dustBurst(recap.traffic,e.p,e.heavy?5.6:2.9,e.heavy?9:5);
 if(e.repair){
  copy.mask.fill(0);copy.firstFace=copy.nFaces;
  for(const zone of copy.scorchZones)zone.set(0,0,0,-10000);
  copy.charred=false
 }else if(e.dead){
  for(const packed of e.patch)copy.mask[packed>>>8]=packed&255;
  copy.dead=true;
  copy.fall=startFall(copy,e.side,recap.traffic,e.failure)
 }else{
  for(const packed of e.patch)copy.mask[packed>>>8]=packed&255;
  copy.nFaces+=e.faces.length;recordScorch(copy,e.cuts)
 }
 copy.tex.needsUpdate=true;
 copy.cross?.geometry.setDrawRange(6*copy.firstFace,6*(copy.nFaces-copy.firstFace));
 if(e.kind!=='fire'||e.dead)renderer.shadowMap.needsUpdate=true
}
function closeRecap(){
 if(!recap)return;
 for(const [o,copy] of recap.models){
  copy.fall?.root.removeFromParent();copy.cross?.material.dispose();freeDamage(copy);copy.g.removeFromParent();
  o.g.visible=!o.dead;if(o.rubble)o.rubble.visible=true
 }
 for(const f of recap.flashes)f.m.removeFromParent();
 recap.cloud.dispose();recap.fx.removeFromParent();
 recap=null;renderer.shadowMap.needsUpdate=true;
 document.body.classList.remove('filming');$('recap').hidden=true;
 mixer?.silence();mixer?.gate()
}
function frameRecap(){
 const R=recap,aspect=W/H,k=R.reduced?0:clamp(R.time/R.duration);
 yaw=.085-.08*k;el=.91+.085*k;focus.set(0,3,-1);range=max(146,aspect*(H<500?124:106));zoom=1;
 camera()
}
function showTownReplay(){
 const {events}=film;
 if(!events.length||pending||!['won','lost','between'].includes(phase)||inspect&&!recap)return;
 if(recap)closeRecap();else inspectMode(true,{townReplay:true});
 const first=events[0].time,last=events.at(-1).time;
 const shotCount=events.filter(e=>e.kind!=='fire'&&!e.repair).length;
 const span=events.length===1?0:clamp(1.65+.085*shotCount,2.1,4.65);
 const lead=.48,duration=lead+span+(events.some(e=>e.dead)?1.62:1.12);
 const timeline=events.map((event,i)=>({event,at:lead+span*(last-first>.01?(event.time-first)/(last-first):i/max(1,events.length-1))}));
 const models=new Map();
 for(const [o,t] of film.tracks)models.set(o,prepareFilmModel(t));
 const fx=group(),cloud=new T.InstancedMesh(cube,matChips,720);
 cloud.frustumCulled=false;cloud.count=0;fx.add(cloud);
 recap={traffic:streetWorld(film.start),models,duration,timeline,fx,cloud,time:0,next:0,lost:0,flames:new Map(),
  flashes:[],fragments:[],pings:[],paused:false,lastSound:-1,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
 $('recap').hidden=false;document.body.classList.add('filming');
 put('filmLabel','Wave '+waveNumber()+'   /   Town damage');
 put('filmTitle','Foundry Heights');
 const impacts=events.filter(e=>!e.repair&&e.kind!=='fire'&&e.primary).length;
 const description=impacts?impacts+' direct '+(impacts===1?'hit':'hits'):'Spreading damage';
 put('filmSummary',description+(film.fire?'   \u00b7   '+fmt(film.fire)+' lost to fire':''));
 put('filmPlay','Pause');
 const ticks=$('filmTicks');ticks.replaceChildren();
 // Align each moving actor with its first recorded impulse. The rest of the
 // street can travel at normal speed even as the wave timeline is compressed.
 recap.traffic.offsets=new Map();
 for(const item of timeline){
  for(const list of [item.event.lifts,item.event.collapseLifts]){
   for(const a of list||[])if(!recap.traffic.offsets.has(a.id))
    recap.traffic.offsets.set(a.id,a.time-film.start-item.at)
  }
  if(item.event.kind==='fire'&&!item.event.dead)continue;
  const mark=document.createElement('i');mark.style.left=100*item.at/duration+'%';
  if(item.event.repair)mark.className='rebuilt';ticks.append(mark)
 }
 mixer?.gate();advanceRecap(0)
}
function pauseRecap(){
 if(!recap)return;
 recap.paused=!recap.paused;put('filmPlay',recap.paused?'Resume':'Pause');mixer?.gate()
}
function initRecap(){
 $('filmSkip').onclick=()=>inspectMode(false);
 $('filmRestart').onclick=showTownReplay;
 $('filmPlay').onclick=pauseRecap
}
function advanceRecap(dt){
 const R=recap;if(!R||R.paused)return;
 R.time+=dt;
 tickStreet(R.traffic,dt);
 frameRecap();
 const priorSeed=seed;
 stepFragments(R,dt);
 while(R.next<R.timeline.length&&R.timeline[R.next].at<=R.time){
  const {event:e}=R.timeline[R.next++],copy=R.models.get(e.o);
  applyFilmCut(copy,e);
  R.lost+=e.count;
  if(e.repair||e.dead)R.flames.delete(e.o);
  else if(e.kind==='fire'){
   let burn=R.flames.get(e.o);
   if(!burn||burn.expires<R.time){
    burn={o:e.o,p:e.p,center:e.p,display:e.p.clone(),start:R.time-.09,size:1.46};
    R.flames.set(e.o,burn)
   }
   burn.p=e.p;burn.expires=R.time+.75
  }
  if(e.repair){
   R.pings=R.pings.filter(p=>p.e.o!==e.o);
   if(sound)mixer.sample('plate',e.p,.33,1.6)
  }
  if(e.repair||(e.kind!=='fire'&&e.primary)||e.dead){
   const loud=R.time-R.lastSound>.23;
   if(!e.repair){
    if(e.kind!=='fire'&&loud)R.lastSound=R.time;
    hitEffects(R,e.o,e,loud);
   }
   R.pings.push({e,start:R.time})
  }
 }
 seed=priorSeed;
 for(const [o,copy] of R.models)if(copy.fall&&stepFall(copy.fall,dt*2.9,R.traffic))copy.fall=null;
 R.pings=R.pings.filter(p=>R.time-p.start<1);
 const n=film.tracks.size;
 put('filmStat',n+(n===1?' site':' sites')+' damaged'+(film.repairs?'   /   '+film.repairs+' rebuilt':''));
 put('filmCount',fmt(R.lost));
 $('filmFill').style.width=100*clamp(R.time/R.duration)+'%';
 if(R.time>=R.duration)inspectMode(false)
}
function filmOverlay(){
 const R=recap;if(!R)return;
 ctx.save();ctx.translate(.5*W,CY);ctx.scale(K,K);
 for(let i=R.next;i<R.timeline.length;i++){
  const {event:e,at}=R.timeline[i],left=at-R.time;
  if(left>.36)break;
  if(!e.primary||e.kind==='fire'||e.repair)continue;
  const pt=project(e.p),d=left/.36,side=e.side<0?-1:1;
  const p={x:pt.x-side*d*9,y:pt.y-d*17};
  ctx.globalAlpha=clamp((1-d)*4);
  line({x:p.x-side*4,y:p.y-7},p,'#ff682b97',.43);
  line({x:p.x-side*2,y:p.y-3.5},p,'#ffdb87',.21);
  halo(p.x,p.y,1.7,'#ff6430','da');circle(p.x,p.y,.32,'#fff4c9')
 }
 for(const {e,start} of R.pings){
  const {x,y}=project(e.p),t=R.time-start,fire=e.kind==='fire';
  ctx.globalAlpha=1-smooth(.12,.86,t);
  const color=e.repair?'#5affe6':fire?'#ff702a':'#ffbd72';
  const rad=e.dead?6.7:e.heavy?5.6:3.8;
  if(!fire||e.dead)circle(x,y,.51+rad*(1-(1-t)**3),color,.17);
  halo(x,y,rad*(1-t*.41),color,fire?'97':'ba');
  if(e.repair){
   line({x:x-1.2,y},{x:x+1.2,y},color,.54);
   line({x,y:y-1.2},{x,y:y+1.2},color,.54)
  }
 }
 ctx.restore()
}
function filmInfo(){
 return {view:recap?'town':null,
  collapses:film.events.filter(e=>e.dead).length,impulses:film.events.reduce((n,e)=>n+(e.lifts?.length||0)+(e.collapseLifts?.length||0),0),
  count:film.count,fire:film.fire,repairs:film.repairs,events:film.events.length,lost:recap?.lost,next:recap?.next,
  duration:recap?.duration,elapsed:recap?.time,paused:recap?.paused,
  totals:[...film.tracks.values()].map(t=>[t.o.id,t.count]),
  matches:recap&&[...recap.models].every(([o,c])=>o.left===c.left&&(!o.mask?o.dead||c.mask.every(m=>!m):c.mask.every((m,i)=>o.mask[i]===m)))}
}
// Share the game's fireball volumes. Replay positions are in town coordinates,
// independent of the sky projection used during play.
function drawRecapBlasts(){
 const R=recap;
 blastLayer.visible=true;
 for(const item of blastPool)item.mesh.visible=false;
 const toward=V(0,0,1).applyQuaternion(cam.quaternion);
 for(const {e,start} of R.pings){
  const age=R.time-start,life=.84;
  if(e.repair||e.kind==='fire'||age>=life)continue;
  let obj=blastPool.find(item=>!item.mesh.visible&&item.small);
  if(!obj){obj=newVolume(true);blastPool.push(obj)}
  const {mesh,uniforms}=obj,k=age/life;
  const radius=min(8.6,(e.radius||4.1)*.82);
  uniforms.steam.value=0;uniforms.age.value=.032+k*1.14;
  uniforms.intensity.value=1-smooth(.32,1,k);
  uniforms.offset.value.set(hash2(e.o.id,12),hash2(e.o.id,17),hash2(e.o.id,24));
  mesh.visible=true;mesh.quaternion.copy(cam.quaternion);
  mesh.position.copy(e.p).addScaledVector(toward,radius*.52);
  mesh.position.y+=radius*(.23+k*.87);
  mesh.scale.setScalar(radius*3.54)
 }
}
