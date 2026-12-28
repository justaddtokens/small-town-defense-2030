// Foundry Heights. Project the world-space flight when checking an interception.
const hud=$('glass'),ctx=hud.getContext('2d'),sky=$('sky');
let stars;
const speed=1,following=false,followId=-1,skyColor=['#6affff','#ff704b'];
let W,H,K,CY,anchorPoint,battleTime=0,ambience=0,phase='ready',inspect=false,stage=0;
let points=0,stops=0,launched=0,leaks=0,combos=0,firstStop=0,waveTime=0,nextEvent=0,drain=0;
let created=0,splits=0,departed=0,firstLeak=0,firstSplitAt=Infinity;
let pointer=null,lastHit=null,drag=null,notify='',until=0;
let sequence=[],battery=[0,0,0,0,0],repairTarget=null,reloadTime=2.55;
let breakLeft=0,choice='charge',breakHeld=false;
const threats=[],pulses=[],sparks=[],impacts=[],sites=[],GOAL=.75;
const simPaused=()=>phase==='pause'||inspect||(phase==='between'&&breakHeld);
const put=(id,t)=>{if($(id).textContent!==String(t))$(id).textContent=t};
const integrity=()=>clamp(sites.reduce((n,o)=>n+o.left/o.v.all-(o.stress||0)*sites.length,0)/sites.length);
const waiting=()=>pending||impacts.length||falling.length;
const source=V(0,3.52,34.5);
function project(p){const a=p.clone().project(cam);return {x:a.x*.5*W/K,y:((1-a.y)*.5*H-CY)/K}}
function pos(x,y){return {x:(x-W*.5)/K,y:(y-CY)/K}}
// Keep screen-space aiming units independent of how many city blocks
// fit in the frame. The lens center is near street level during play.
let cityPixels=1,cityCenter=0,skyScale=1;
function screenAtDepth(x,y,depth,out){
 const factor=depth/orbitDist;
 return out.set(x*skyScale*factor,((cityCenter-CY)/cityPixels-y*skyScale)*factor,-depth)
  .applyQuaternion(cam.quaternion).add(cam.position)
}
function home(){
 // Lower the eye and keep the front launch pad above the HUD.
 cam.clearViewOffset();yaw=0;el=9*PI/180;zoom=1;focus.set(0,4,0);range=W/cityPixels;
 cam.setViewOffset(W,H,0,H/2-cityCenter,W,H);camera();fitRidge();anchorPoint=project(source);
 for(const e of threats){fitFlight(e);if(phase==='ready')e.t=e.initialTime()}
}
function resize(){
 W=innerWidth;H=innerHeight;
 K=min(W/149,(H-min(65,.115*H))/86);CY=H*(W<560?.58:.571);
 cityPixels=min(W/152,H/178);cityCenter=H*.909;
 skyScale=K/cityPixels;
 const s=min(devicePixelRatio,2);size();
 for(const c of [hud,sky]){c.width=round(W*s);c.height=round(H*s);c.style.width=W+'px';c.style.height=H+'px';c.getContext('2d').setTransform(s,0,0,s,0,0)}
 nightSky();
 stars?.dispose();
 stars=new T.CanvasTexture(sky);stars.colorSpace=T.SRGBColorSpace;
 stars.minFilter=T.LinearFilter;stars.generateMipmaps=false;scene.background=stars;
 if(!inspect)home();else if(recap)frameRecap();else{range=previewSite?max(46,W/H*36):W/K;camera()}
}
function presentation(){
 // Last violet light on the ridge. Preserve the warm windows above the plain.
 sun.intensity=2.72;sun.color.setHex(0xffce94);sun.position.set(68,65,56);rim.color.setHex(0xe3e1ff);rim.intensity=1.12;
 for(const l of scene.children)if(l.isHemisphereLight){l.color.setHex(0xa6c7ff);l.groundColor.setHex(0xab86af);l.intensity=1.48}
 for(const o of targets){
  o.hitCount=0;o.startScale=o.g.scale.y;o.lights=[];
  o.g.traverse(m=>{if(m.isPointLight)o.lights.push([m,m.intensity])});
  if(['house','shop','castle','warehouse','villa','generator'].includes(o.type))sites.push(o)
 }
 for(const [id,name] of services)lotMap.get(id).name=name;
 marker();scene.updateMatrixWorld(true);renderer.shadowMap.needsUpdate=true
}
function surface(o,i){
 const ray=new T.Raycaster(),meshes=o.skin.map(k=>k.m);if(o.cross)meshes.push(o.cross);
 o.g.updateWorldMatrix(true,true);
 const dock=o.type==='warehouse';
 for(let j=0;j<10;j++){
  const a=i*2.39996+2.13*j;
  // Favor the front roof ribs at the freight yards so the cut is clear in close-up.
  const x=o.w*(dock?.29:.272)*cos(a),z=o.d*((dock?.215:.11)+.207*sin(a));
  const p=o.g.localToWorld(V(x,o.h+12,z));
  ray.set(p,V(0,-1,0));
  const hit=ray.intersectObjects(meshes,false).find(h=>h.object.visible&&(h.object===o.cross||!missing(o,h.point)));
  if(hit)return hit.point
 }
 return V(o.x,o.y+o.h*.54,o.z)
}
function incoming(entry,n){
 const [time,id,x0,life,kind,t]=entry;
 let o=ops.tagged.has(entry)?ops.site:lotMap.get(id);
 if(o.dead)o=sites.filter(v=>!v.dead).sort((a,b)=>b.left/b.v.all-a.left/a.v.all)[0];
 if(!o)return;
 const contact=surface(o,n+stage*11);
 const heavy=kind==='heavy'||kind==='armored',drone=kind==='drone'||kind==='carrier',armor=kind==='armored'?1:0;
 const carrier=kind==='carrier';
 if(carrier)say('<b class="violet">Carrier</b> · Hit it six times before it escapes',2.12);
 created++;threats.push(spawnFlight({o,contact,x0,life,heavy,kind,armor,drone,n,t,carrier,hull:carrier?6:1}));
}
// Every release becomes a regular, separately interceptable in-game threat.
function release(parent,o,origin,kind,index,bow,lift,duration){
 const n=1000+parent.n*4+index;
 const contact=surface(o,n+stage*11);
 const life=min(duration,waves[stage].seconds-waveTime-.18);
 threats.push({n,o,kind,life,t:0,contact,start:origin,x0:origin.x,bow,lift,released:true,reveal:0,armor:0,drone:false,heavy:false});
 created++
}
function droneLaunch(e){
 const index=e.fired++,origin=podPoint(e,index),p=project(origin);
 const available=sites.filter(o=>!o.dead&&o!==e.lastLot);
 if(!available.length)return;
 // Pick a lot within the current portion of the panorama so the shot stays visible.
 const x=p.x+(index?-1:1)*e.x0*13;
 available.sort((a,b)=>abs(a.x-x)-abs(b.x-x));
 const o=e.lastLot=e.carrier&&index%2&&ops.site&&!ops.site.dead?ops.site:available[(e.n+index*3)%min(6,available.length)];
 release(e,o,origin,'dart',index,-e.x0*6.4,-1.7,min(3.6,e.life*.46));
 burst(p,2.71,'launch');
 burst({x:p.x-e.x0*1.02,y:p.y+.44},1.94,'launch');
 if(sound){mixer.sample('launch',origin,.31,1.43);mixer.sample('flyby',o.g.position,.13,1.21,.18)}
}
function separate(e){
 const origin=pathPoint(e,splitAt),p=project(origin);
 const lots=sites.filter(o=>!o.dead).sort((a,b)=>a.x-b.x);
 const third=floor(lots.length/3);
 splits++;
 for(let j=0;j<3&&third;j++){
  const zone=lots.slice(j*third,(j+1)*third);
  const o=zone[(e.n*7+stage+j*3)%third];
  release(e,o,origin.clone(),'warhead',j,(j-1)*13,j===1?-3.9:1.2,e.life*(1-splitAt)+.49+j*.075)
 }
 burst(p,1.88,'fragment');
 if(sound){mixer.sample('clunk',origin,.45,1.58);mixer.sample('flyby',origin,.26,1.3,.08)}
}
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const travel=p=>.279+distance(p,anchorPoint)*.00796;
function cue(e){
 // Fit the visible shot cue to the new game animation and burst delay.
 let a=e.t,b=e.kind==='split'?e.life*splitAt:e.life;
 for(let i=0;i<10;i++){
  const k=(a+b)*.5;
  if(k-e.t<travel(head(e,k))+.175)a=k;else b=k
 }
 return head(e,b)
}
function assist(at,touch){
 let point=at,near=max(3.45,(touch?24:19)/K);
 for(const e of threats){
  if(e.t<e.reveal*e.life)continue;
  const p=cue(e),d=min(distance(at,p),distance(at,head(e)));
  if(d<near){near=d;point=p}
 }
 return point
}
function fire(at,touch=false){
 if(phase!=='live'||inspect)return;
 const cell=battery.findIndex((t,i)=>i<tubes()&&t<=0);
 if(cell===-1){say('Reloading interceptors',.46);return}
 const p=assist(at,touch);
 battery[cell]=reloadTime;launched++;
 const shot={p,range:strength(),t:0,delay:travel(p),hits:0,cell,serial:launched};
 pulses.push(shot);
 burst(project(cradles[cell].clone().add(V(0,-1,0))),3.18,'launch');
 if(sound)mixer.launch(shot)
}
function say(s,d){notify=s;until=battleTime+d}
function spark(p,c,word='',impact=false){sparks.push({p,c,word,t:0,impact})}
function stripArmor(e,b){
 e.armor=0;e.hitBy=b.serial;
 const p=head(e);
 burst(p,2.56,'fragment');
 sparks.push({p:{x:p.x,y:p.y-1},word:'1 HIT LEFT',c:'#ffe7a3',t:0,caption:true});
 if(sound)mixer.sample('metal',inSky(p),.64,.93)
}
function catchThreat(e,b){
 const p=head(e),base=profiles[e.kind].points+100*b.hits++,gain=base*onCatch(e,b);stops++;points+=gain;
 if(b.hits===2)combos++;
 if(b.hits<=5||e.heavy)burst(p,e.heavy?3.3:2.14,'fragment');
 if(b.label)b.label.word='';
 b.total=(b.total||0)+gain;
 b.label={p:b.p,c:'#8bfff6',word:(b.hits>1?'×'+b.hits+'   ':'')+'+'+b.total,t:0,caption:true};
 sparks.push(b.label);
 if(sound)mixer.interception(e,inSky(p),b.hits)
}
function impact(e){
 const p=e.contact,o=e.o;leaks++;lastHit=o;markImpact(e);
 const f={kind:e.kind,side:clamp((p.x-e.x0)/41,-1,1),family:{blast:e.heavy},end:p,landing:{o,s:o.s},team:o.s===1?0:1,bursts:[],damage:0,cells:0,kills:0};
 f.secondary=!e.heavy;
 const scale=profiles[e.kind].damage*(.91+stage*.05)*(o.type==='castle'?1.48:o.type==='warehouse'?1.14:1);
 const radius=scale*(1.06+.24*(.5+.5*sin(e.n*5)));
 const dir=p.clone().sub(pathPoint(e,.997)).normalize();
 for(let k=0;k<(e.heavy?4:3);k++)f.bursts.push({direct:o,p:p.clone().addScaledVector(dir,k*.69*scale),radius:radius*(1-.127*k)});
 if(e.heavy)structuralHit(f,o,p,radius);
 f.lifts=streetPulse(p,e.heavy,false,leaks);
 f.radius=min(14.5,(e.heavy?3.62:3.83)*scale);
 burst(project(p),f.radius,'ground',p);
 dustBurst(traffic,p,e.heavy?5.6:2.9,e.heavy?9:5);
 if(!e.heavy&&!matchMedia('(prefers-reduced-motion: reduce)').matches)shakeLeft=max(shakeLeft,.14);
 if(e.heavy)scatter(p,o,e.kind==='armored'?112:77);
 if(sound){mixer.cut(e.pass);mixer.impact(f)}
 impacts.push(f);dispatch()
}
function dispatch(){if(!pending&&impacts.length){
 const f=impacts.shift();
 if(f.burn&&!fires.includes(f.burn))return dispatch();
 f.before=integrity();applyBlasts(f)
}}
function receiveDamage(data){resolveDamage(data)}
function finishShot(f){
 if(f.burn)f.burn.queued=false;
 else if(sound)mixer.debris(f);
 if(f.kills)spark(project(f.end),'#ffc079','Collapsed',true);
 if(ops.request){ops.request=null;power('crew')}
 dispatch()
}
function repair(o){
 o.stress=o.strain=0;o.g.visible=true;
 for(const f of falling)if(f.o===o)f.root.removeFromParent();
 falling=falling.filter(x=>x.o!==o);
 o.charred=false;o.hitCount=0;freeDamage(o);o.left=o.v.all;o.dead=false;o.g.scale.y=o.startScale;o.g.traverse(m=>m.visible=true);
 for(const [l,v] of o.lights)l.intensity=v;
 if(o.rubble){o.rubble.removeFromParent();o.rubble.traverse(m=>m.geometry?.dispose());o.rubble=null}
 renderer.shadowMap.needsUpdate=true
}
function prepare(n){
 traffic=streetWorld(battleTime);
 resetFilm();lastHit=null;repairTarget=null;
 breakHeld=false;breakLeft=0;stage=n;sequence=ops.drill?[[0,0,1,15.1,'carrier',0]]:rounds[n];waveTime=nextEvent=drain=0;firstStop=stops;firstLeak=leaks;brief();
 firstSplitAt=sequence.find(e=>e[4]==='split')?.[0]??Infinity;
 threats.length=pulses.length=sparks.length=0;clearBursts();
 battery.fill(0);notify='';pointer=null;until=0;
 while(nextEvent<sequence.length&&sequence[nextEvent][0]===0){incoming(sequence[nextEvent],nextEvent);nextEvent++}
}
function restart(){
 shakeLeft=0;canvas.style.transform=hud.style.transform="";
 if(inspect)inspectMode(false);
 cycle=repairs=spreadCount=0;newUnlock=false;
 if(mode==='survival')schedule(4);
 resetOps();clearFires();burnedCells=0;mixer?.silence();restoreSolids();
 for(const o of targets)repair(o);
 for(const j of particles)scene.remove(j.m);
 particles.length=falling.length=impacts.length=0;
 battery=[0,0,0,0,0];reloadTime=2.55;created=splits=departed=0;battleTime=points=stops=leaks=combos=launched=0;lastHit=null;inspect=false;home();prepare(0);setPhase('ready')
}
function upgradeName(){
 if(battery.length===cradles.length&&reloadTime<=1.24)return 'Full power reserve';
 return battery.length<cradles.length?'Add a launcher tube':'Cut reload time by 15%'
}
function beginWave(pick=choice){
 if(inspect||phase!=='ready'&&phase!=='between')return;
 if(phase==='ready'&&!ops.drill)townStart();
 if(phase==='between'){
  if(pick==='repair'&&repairTarget&&canFix()){repair(repairTarget);repairs++}
  else if(pick==='wide')ops.radius=min(10.46,ops.radius+.68);
  else if(battery.length<cradles.length)battery.push(0);
  else if(reloadTime>1.24)reloadTime=max(1.24,reloadTime*.85);
  else ops.energy=100;
  if(stage===4){schedule(4,++cycle);prepare(4)}else prepare(stage+1)
 }
 setPhase('live');announceWave()
}
function endWave(){
 clearFires();
 const lost=integrity()<GOAL;settleObjective(lost);
 const severity=o=>(services.some(s=>s[0]===o.template)&&down(o.template)?2:0)+1-o.left/o.v.all+(o.stress||0)*sites.length;
 repairTarget=canFix()?sites.filter(o=>o.left<o.v.all).sort((a,b)=>severity(b)-severity(a))[0]:null;
 choice=repairTarget&&severity(repairTarget)>.23?'repair':'charge';
 breakLeft=refitDuration;
 const finish=lost||stage===waves.length-1&&mode!=='survival';
 if(finish)recordRun(!lost);
 setPhase(lost?'lost':finish?'won':'between');
 if(film.count&&!sandboxTest&&!matchMedia('(prefers-reduced-motion: reduce)').matches)showTownReplay()
}
function radius(b){
 const t=b.t-b.delay;
 return b.range*min(smooth(0,.23,t),1-smooth(.63,.94,t))
}
function step(dt){
 if(previewSite){tickStreet(traffic,dt);updatePreview(dt);return}
 if(phase==='between'&&!inspect&&!breakHeld&&!document.hidden){
  breakLeft=max(0,breakLeft-dt);if(breakLeft<1e-5)beginWave();
  return
 }
 if(phase!=='live'||inspect)return;
 tickStreet(traffic,dt);
 if(!ops.drill&&drain>.55&&integrity()<GOAL){
  animateDebris(dt);if(!waiting())endWave();return
 }
 if(held&&pointer&&battleTime>=repeatAt&&loaded()){fire(pointer,isTouch);repeatAt=battleTime+(ops.surge?.144:.235)}
 waveTime+=dt;battleTime+=dt;ageBursts();advanceFires();tickOps(dt);
 animateDebris(dt);
 battery=battery.map(c=>max(0,c-dt*(ops.surge?3.6:1)*(down(1)?.68:1)));
 for(let i=sparks.length-1;i>=0;i--){if((sparks[i].t+=dt)>1.26)sparks.splice(i,1)}
 for(let i=pulses.length-1;i>=0;i--){
  const b=pulses[i];b.t+=dt;
  if(b.t>=b.delay&&!b.popped){
   b.popped=true;burst(b.p,b.range);
   if(sound)mixer.airburst(b)
  }
  if(b.t>b.delay+.94)pulses.splice(i,1)
 }
 while(nextEvent<sequence.length&&sequence[nextEvent][0]<=waveTime){incoming(sequence[nextEvent],nextEvent);nextEvent++}
 for(let i=threats.length-1;i>=0;i--){
  const e=threats[i];e.t=min(e.life,e.t+dt);
  if(e.t<e.reveal*e.life)continue;
  if(sound&&!e.drone){
   if(!e.released&&e.t-e.reveal*e.life<dt)mixer.emergence(e);
   const warning=e.heavy?1.19:e.released?.65:.91;
   if(e.kind!=='split'&&e.life-e.t<=warning&&e.life-e.t+dt>warning)mixer.approach(e)
  }
  const p=head(e),b=pulses.find(b=>b.serial!==e.hitBy&&b.t>b.delay&&b.carrierHit!==e&&distance(b.p,p)<radius(b)+.5);
  if(e.carrier&&b){
   b.carrierHit=e;e.hull--;
   if(!e.hull){
    catchThreat(e,b);tremor();threats.splice(i,1);burst(p,7.34);say('<b>Carrier down</b> · +1,500 base points',2);continue
   }
   burst({x:p.x+((e.hull%2)*2-1)*3.3,y:p.y-1},2.25,'fragment');
   if(sound)mixer.sample('metal',inSky(p),.54,1.1+.096*e.hull)
  }
  if(b&&!e.carrier&&e.armor)stripArmor(e,b);
  else if(b&&!e.carrier){catchThreat(e,b);threats.splice(i,1)}
  else if(e.drone){
   const drops=e.carrier?sortie:droneTimes;
   while(e.fired<drops.length&&e.t>=drops[e.fired]*e.life)droneLaunch(e);
   if(e.t>=e.life){departed++;threats.splice(i,1)}
  }else if(e.kind==='split'&&e.t>=splitAt*e.life){
   separate(e);threats.splice(i,1)
  }else if(e.t>=e.life){impact(e);threats.splice(i,1)}
 }
 // Stop a successful wave on its clock even if every threat was caught early.
 if(ops.drill){
  if(!threats.length&&!waiting()&&(drain+=dt)>1.35){
   clearFires();ops.surge=0;setPhase(departed||ops.breached?'lost':'won')
  }
 }else if(integrity()<GOAL){
  drain+=dt
 }else{
  drain=0;
  if(waveTime+1e-6>=waves[stage].seconds&&!waiting()&&!threats.length&&nextEvent===sequence.length)endWave()
 }
}
function advance(delta){while(delta>1e-7){const dt=min(delta,1/60);step(dt);delta-=dt}}
