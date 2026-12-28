// All playback, timing and variation stay independent of the simulation RNG.
let sound=false,mixer=null;
const audioPrefs={on:true,music:42,effects:86};
const audioKey='foundry.mix.v1';
try{
 const saved=JSON.parse(localStorage.getItem(audioKey));
 if(typeof saved?.on==='boolean')audioPrefs.on=saved.on;
 for(const key of ['music','effects'])if(Number.isFinite(saved?.[key]))audioPrefs[key]=clamp(saved[key],0,100)
}catch{}
function saveMix(){try{localStorage.setItem(audioKey,JSON.stringify(audioPrefs))}catch{}}
const soundBank=JSON.parse($('soundBank').textContent);
$('soundBank').remove();
class ValleyAudio {
 constructor(context,clock=()=>context.currentTime){
  this.ctx=context;this.now=clock;this.offline=!!context.startRendering;
  this.samples={};this.active=new Set();this.counts={};this.last={};
  const gain=(level,to)=>{const node=context.createGain();node.gain.value=level;node.connect(to);return node};
  const output=gain(.84,context.destination);
  this.bus=context.createDynamicsCompressor();
  this.bus.threshold.value=-11;this.bus.knee.value=10;this.bus.ratio.value=8;
  this.bus.attack.value=.003;this.bus.release.value=.19;this.bus.connect(output);
  this.fx=gain(audioPrefs.effects/100,this.bus);
  this.music=gain(audioPrefs.music*.0056,this.bus);
  this.duck=gain(1,this.music);
  // Two short, muffled outdoor reflections on opposite sides. No feedback.
  this.send=context.createBiquadFilter();
  this.send.type='lowpass';this.send.frequency.value=1950;
  for(const [time,pan,level] of [[.156,-.74,.12],[.284,.7,.074]]){
   const delay=context.createDelay(1),place=context.createStereoPanner();
   delay.delayTime.value=time;place.pan.value=pan;
   this.send.connect(delay).connect(place).connect(gain(level,this.fx))
  }
  this.loaded=Promise.all(Object.entries(soundBank).map(async([key,bytes])=>{
   const data=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
   const b=await context.decodeAudioData(data.buffer);
   if(key==='score'){
    // The supplied music is 96 BPM. Wrap on beat 100 before the MP3 padding.
    const end=Math.min(b.length,round(b.sampleRate*62.5)),fade=round(b.sampleRate*.023);
    for(let k=0;k<b.numberOfChannels;k++){
     const a=b.getChannelData(k);
     for(let i=0;i<fade;i++){
      a[end-1-i]*=i/fade;
      if(i<fade/8)a[i]*=i*8/fade
     }
    }
    this.loopEnd=end/b.sampleRate
   }
   this.samples[key]=b
  })).then(()=>this.gate())
 }
 mix(){
  const t=this.now();
  this.fx.gain.setTargetAtTime(audioPrefs.effects/100,t,.018);
  this.music.gain.setTargetAtTime(audioPrefs.music*.0056,t,.018)
 }
 score(){
  const t=this.now();
  if(phase==='ready'||phase==='lost'||phase==='won'){
   if(this.track){
    const {node,level}=this.track;
    level.gain.setTargetAtTime(0,t,.12);node.stop(t+.7);this.track=null
   }
   return
  }
  if(!sound||!this.samples.score)return;
  if(!this.track&&phase==='live'&&!inspect&&!previewSite){
   const node=this.ctx.createBufferSource(),level=this.ctx.createGain();
   node.buffer=this.samples.score;node.loop=true;node.loopEnd=this.loopEnd;
   level.gain.value=0;node.connect(level).connect(this.duck);node.start(t);
   node.onended=()=>{node.disconnect();level.disconnect()};
   this.track={node,level};this.counts.score=(this.counts.score||0)+1
  }
  if(this.track)this.track.level.gain.setTargetAtTime(inspect?0:phase==='between'?.67:1,t,.07)
 }
 silence(){
  for(const v of this.active)this.cut(v);
  this.active.clear();this.last={}
 }
 gate(){
  this.score();
  if(this.offline)return;
  const stop=!sound||document.hidden||(simPaused()&&(!recap||recap.paused)&&!previewSite);
  if(stop===this.suspended)return;
  this.suspended=stop;
  (stop?this.ctx.suspend():this.ctx.resume()).catch(()=>{this.suspended=null})
 }
 permitted(key,interval){
  const now=this.now();
  if(now-(this.last[key]??-10)<interval)return false;
  this.last[key]=now;return true
 }
 softenMusic(factor){
  if(!this.track||!audioPrefs.effects)return;
  const t=this.now(),g=this.duck.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(1-(1-factor)*audioPrefs.effects/100,t,.02);
  g.setTargetAtTime(1,t+.15,.19)
 }
 spatial(p){
  if(!p)return {pan:0,gain:1,cutoff:15400};
  const screen=p.clone().project(cam);
  const far=clamp((focus.z-p.z)*cos(yaw)/110+(focus.x-p.x)*sin(yaw)/110,-.25,.5);
  const off=clamp((max(abs(screen.x),abs(screen.y))-.94)/1.6);
  return {pan:clamp(screen.x*.9,-.9,.9),gain:(1-.53*far)*(1-.72*off),
          cutoff:clamp(14800-far*18500-off*9600,2200,15600)}
 }
 cut(voice){
  if(!voice||!this.active.has(voice))return;
  const t=this.now(),g=voice.level.gain;
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);
  else{const level=g.value;g.cancelScheduledValues(t);g.setValueAtTime(level,t)}
  g.setTargetAtTime(0,t,.008);
  voice.node.stop(t+.04);this.active.delete(voice)
 }
 sample(name,p,gain,rate=1,wait=0,opts={}){
  const b=this.samples[name];if(!b||!sound||this.suspended)return;
  const ctx=this.ctx,t=this.now()+wait;
  for(const v of this.active)if(v.until<=this.now())this.active.delete(v);
  // Leave room for the player's launcher and major impacts in a dense volley.
  if(this.active.size>=(opts.primary?34:24))return;
  const node=ctx.createBufferSource(),pan=ctx.createStereoPanner(),level=ctx.createGain(),eq=ctx.createBiquadFilter();
  const pos=this.spatial(p),dur=b.duration/rate;
  node.buffer=b;node.playbackRate.setValueAtTime(rate,t);pan.pan.setValueAtTime(pos.pan,t);
  eq.type='lowpass';eq.frequency.setValueAtTime(opts.cutoff||pos.cutoff,t);eq.Q.value=-3;
  const amp=gain*pos.gain;
  level.gain.setValueAtTime(amp,t);
  if(opts.end)pan.pan.linearRampToValueAtTime(this.spatial(opts.end).pan,t+dur);
  if(opts.bend){
   node.playbackRate.setValueAtTime(rate*(1+opts.bend),t);
   node.playbackRate.linearRampToValueAtTime(rate*(1-opts.bend),t+dur)
  }
  if(opts.approach){
   level.gain.setValueAtTime(amp*.16,t);
   level.gain.linearRampToValueAtTime(amp,t+dur*.76);
   eq.frequency.exponentialRampToValueAtTime(10600,t+dur*.8)
  }
  if(opts.highpass){
   const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=opts.highpass;
   node.connect(hp).connect(eq)
  }else node.connect(eq);
  eq.connect(pan).connect(level).connect(this.fx);
  if(opts.echo)level.connect(this.send);
  const voice={node,level,until:t+dur+.02};
  this.active.add(voice);
  node.onended=()=>{this.active.delete(voice);node.disconnect();level.disconnect();pan.disconnect();eq.disconnect()};
  node.start(t);this.counts[name]=(this.counts[name]||0)+1;
  return voice
 }
 launch(shot){
  const a=cradles[shot.cell],end=inSky(shot.p),rate=.98+Math.random()*.17;
  this.sample('plate',a,.22,rate*1.29);
  this.sample('launch',a,.76,rate,.008,{primary:true,echo:true,end,bend:.17});
  this.sample('flyby',a,.32,clamp(.60/max(.23,shot.delay-.12),.69,1.65),.082,{end,bend:-.22});
  this.softenMusic(.68)
 }
 emergence(e){
  if(!this.permitted('crest',.43))return;
  const p=pathPoint(e,e.reveal);
  this.sample('launch',p,e.heavy?.38:.27,e.heavy?.79:1.04,0,{echo:true,cutoff:2200,bend:-.13})
 }
 approach(e){
  const lead=e.life-e.t;
  if(lead<.18||!this.permitted('dive',.21))return;
  const p=pathPoint(e,e.t/e.life);
  e.pass=this.sample('flyby',p,e.heavy?.54:.38,.60/(lead+.08),0,
    {end:e.contact,cutoff:1250,approach:true,bend:.29,highpass:155})
 }
 airburst(b){
  const p=inSky(b.p);
  this.sample('blast',p,.83,1.32+.10*sin(b.serial),0,{primary:true,echo:true,highpass:98});
  this.sample('thud',p,.52,1.21,.015);
  this.softenMusic(.55)
 }
 interception(e,p,hits){
  this.cut(e.pass);
  if(e.heavy||e.carrier||this.permitted('spark',.09)){
   const big=e.heavy||e.carrier;
   this.sample('blast',p,big?.83:.4,big?.89:1.68,.018,{echo:big});
   this.sample('metal',p,.3,1.27+.045*hits,.063);
   this.sample('glass',p,.14,1.31,.129)
  }
 }
 impact(f){
  const p=f.end,big=f.family.blast,dart=f.kind==='dart'||f.kind==='warhead';
  if(!big&&!this.permitted('impact',.065))return;
  this.sample('blast',p,big?1.13:dart?.67:.93,(big?.69:dart?1.21:.99)*(.92+.15*Math.random()),0,{echo:true,primary:true});
  this.sample('thud',p,big?.82:.5,big?.64:.87,.021);
  if(big)this.sample('stone',p,.59,.62,.13);
  this.softenMusic(big?.27:.48)
 }
 debris(f){
  if(!f.damage||!this.permitted('chips',.085))return;
  const kind=f.landing.o?.type,wood=kind==='house'||kind==='shop',hard=kind==='castle'||kind==='villa';
  const pos=f.end,rate=.78+Math.random()*.4;
  const level=(f.secondary?.75:1)*(f.kills?1.31:1);
  this.sample(wood?'timber':hard?'stone':'metal',pos,.53*level,rate*.84,.16);
  this.sample(wood||hard?'glass':'plate',pos,.42*level,rate,.32);
  if(f.kills||f.damage>85000){
   this.sample('clunk',pos,.59*level,.71,.43);
   this.sample(wood?'timber':'stone',pos,.46*level,.72,.58);
   this.sample('glass',pos,.29*level,1.13,.81)
  }
 }
}
async function startAudio(){
 if(!audioPrefs.on||sound)return;
 try{
  if(!mixer)mixer=new ValleyAudio(new AudioContext({latencyHint:'interactive'}));
  sound=true;mixer.gate();await mixer.loaded;
 }catch(error){
  sound=false;audioPrefs.on=false;mixer?.ctx.close().catch(()=>{});mixer=null;
  $('sound').title='Audio unavailable. Press M to try again.';
  console.error('Audio unavailable',error);syncHud()
 }
}
function toggleSound(){
 audioPrefs.on=!audioPrefs.on;saveMix();
 if(audioPrefs.on)startAudio();
 else{sound=false;mixer?.silence();mixer?.gate()}
 syncHud()
}
function setupAudio(){
 $('start').addEventListener('click',e=>{if(e.isTrusted)startAudio()},true);
 for(const key of ['effects','music']){
  const slider=$(key+'Volume');
  slider.value=audioPrefs[key];put(key+'Value',slider.value+'%');
  slider.oninput=()=>{
   audioPrefs[key]=Number(slider.value);put(key+'Value',slider.value+'%');
   mixer?.mix();saveMix()
  }
 }
}
