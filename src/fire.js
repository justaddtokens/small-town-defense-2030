// Local fire follows the newly exposed surface of the same brick or roof.
// Simulated on the wave clock. All damage, including collapse, goes through fracture().
let burnedCells=0,previewSite=null;
const fires=[],firePool=[];
function clearFires(){fires.length=0}
function burnSurface(o,faces,p){
 const c=gridPoint(o,p),[X,Y]=o.v.size;
 let best=Infinity,pick=null;
 for(let k=0;k<faces.length;k+=max(1,floor(faces.length/800))){
  const id=floor(faces[k]/6),x=id%X+.5,y=floor(id/X)%Y+.5,z=floor(id/(X*Y))+.5;
  const dx=x-c.x,dy=y-c.y,dz=z-c.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);
  const score=d-.42*dy-.26*dz;
  if(score<best){best=score;pick=[x,y,z]}
 }
 return pick?worldPoint(o,pick):null
}
function onDamage(f,o,change,count){
 if(f.burn)burnedCells+=count;
 if(!count||o.dead||f.landing.o!==o)return;
 const edge=burnSurface(o,change.faces,f.end);
 if(!edge)return;
 if(f.burn){
  f.burn.p.copy(edge);return
 }
 const heavy=f.family.blast;
 const old=fires.findIndex(b=>b.o===o);
 if(old>=0)fires.splice(old,1);
 fires.push({o,p:edge,center:f.end.clone(),display:f.end.clone(),start:battleTime,next:battleTime+.91,expires:battleTime+(heavy?6.6:4.9),
  size:heavy?1.42:1,queued:false,step:0})
}
function advanceFires(){
 for(let k=fires.length-1;k>=0;k--){
  const b=fires[k],o=b.o;
  if(o.dead||battleTime>b.expires){fires.splice(k,1);continue}
  spread(b);
  if(b.queued||battleTime<b.next||b.expires-battleTime<.45)continue;
  b.queued=true;b.next=battleTime+(down(10)?.74:1.08);
  const p=b.p.clone(),radius=b.size*(.54+.08*hash2(o.id,++b.step));
  impacts.push({burn:b,kind:'fire',family:{blast:false},side:0,end:p,landing:{o,s:o.s},
   bursts:[{direct:o,p,radius}],cells:0,kills:0,damage:0});
  dispatch()
 }
}
// A camera-facing volume with a noisy flame core and an advected smoke plume.
// Recycle materials across sites and share one noise atlas with sky effects.
const burnVS=`
 varying vec2 coords;
 void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const burnFS=`
 precision highp sampler3D;
 uniform sampler3D fieldMap;
 varying vec2 coords;
 uniform float clock,fade,seed;
 float N(vec3 p){return texture(fieldMap,p).r;}
 void main(){
  float v=coords.y;
  float x=(coords.x-.5)*2.;
  float h=v-.115;
  float t=clock+seed;
  float plume=h*h*.53+.073*sin(10.*h-t*2.6);
  vec4 acc=vec4(0.);
  float rim=1.-smoothstep(.76,1.,abs(x));
  float foot=smoothstep(.005,.12,v);
  for(int i=0;i<14;i++){
   float z=(float(i)-6.5)*.075;
   vec3 q=vec3(x-plume,h,z);
   vec3 uvw=q*vec3(.87,.98,1.)+vec3(seed,-t*.47,.047*t);
   float a=N(uvw),b=N(uvw*2.7+vec3(0.,-.15*t,0.));
   float n=a*.72+b*.28;
   float smokeW=.19+.44*h;
   float d=length(q.xz);
   float smoke=smoothstep(-.10,.23,smokeW-d+(n-.49)*.59)*smoothstep(.12,.34,h);
   float hot=1.15-d*2.51-h*2.95+(n-.49)*1.61+(b-.5)*.47;
   hot+=.12*sin(29.*x+t*4.+n*6.);
   float flame=smoothstep(.04,.33,hot);
   float alpha=flame*.54+smoke*.36;
   vec3 fire=mix(vec3(1.65,.047,.003),vec3(2.,.54,.014),smoothstep(.21,.68,hot));
   fire=mix(fire,vec3(2.1,1.58,.54),smoothstep(.49,.83,hot));
   vec3 soot=mix(vec3(.005,.004,.006),vec3(.084,.077,.075),clamp(.29+.60*n-z*.67,0.,1.));
   soot+=vec3(.30,.043,.003)*(1.-smoothstep(.17,.49,h));
   vec3 c=mix(soot,fire,flame);
   acc+=vec4(c,1.)*alpha*(1.-acc.a);
  }
  float glow=exp(-7.*x*x-29.*(h-.10)*(h-.10));
  vec3 rgb=acc.rgb/max(.001,acc.a)+vec3(.67,.071,.001)*glow;
  float alpha=min(1.,acc.a+.32*glow)*rim*foot*(1.-smoothstep(.53,.99,v))*fade;
  for(int i=0;i<12;i++){
   float r=fract(float(i)*.618+seed),u=fract(t*.54+float(i)*.195);
   vec2 d=vec2(x-(r-.5)*.64-plume-.045*sin(t*6.+r*84.),(h-u*.62)*2.35);
   float ember=(1.-smoothstep(.002,.014,length(d)))*(1.-u)*fade;
   rgb+=ember*vec3(4.,1.,.03);alpha=max(alpha,ember);
  }
  if(alpha<.003)discard;
  gl_FragColor=vec4(rgb,alpha);
  #include <colorspace_fragment>
 }`;
function newFire(){
 const uniforms={fieldMap:{value:smokeField},clock:{value:0},seed:{value:0},fade:{value:0}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:burnVS,fragmentShader:burnFS,
  transparent:true,depthWrite:false});
 const mesh=new T.Mesh(puffQuad,material);mesh.renderOrder=8;scene.add(mesh);
 return mesh
}
function drawFires(){
 let k=0;
 const now=recap?recap.time:battleTime;
 for(const b of recap?recap.flames.values():fires){
  if(now>b.expires||!recap&&(b.o.dead||inspect&&!previewSite&&b.o!==damaged[selected]))continue;
  const mesh=firePool[k]??(firePool[k]=newFire());k++;
  const u=mesh.material.uniforms,t=now-b.start;
  u.clock.value=t;u.seed.value=b.o.id*.317;
  u.fade.value=.998*smooth(0,.18,t)*smooth(0,recap?.39:.75,b.expires-now);
  const s=b.size*(inspect?1.26:1.88)*(.84+.18*smooth(0,.63,t));
  mesh.visible=true;mesh.quaternion.copy(cam.quaternion);
  mesh.scale.set(5.1*s,6.85*s,1);
  b.display.copy(b.center).lerp(b.p,.19+.39*smooth(0,4,t));
  mesh.position.copy(b.display).addScaledVector(V(0,1,0).applyQuaternion(cam.quaternion),2.54*s)
   .addScaledVector(V(0,0,1).applyQuaternion(cam.quaternion),s*.31);
 }
 for(;k<firePool.length;k++)firePool[k].visible=false
}

// Use the same impact queue, voxel worker and physics as a campaign wave.
const previewMissile=group(),demoBody=armoredModel.clone(),demoJet=group(previewMissile);
previewMissile.add(demoBody);previewMissile.visible=false;
cyl(0,-2.7,0,.024,1.89,'ff6423',8,.139);cyl(0,-1.64,0,.055,.91,'fff4a2',8,.149);
flush(demoJet,unlit,false);
let demoShots=[];
function firePreview(){
 if(previewSite)exitPreview();
 if(phase!=='ready')return;
 beginWave();previewSite=threats[0].o;
 const a=lotMap.get(49),b=lotMap.get(44);
 function shot(o,at,dx,kind){
  const contact=surface(o,1),start=contact.clone().add(V(dx,43,5));
  return {at,e:{o,contact,heavy:true,kind,x0:start.x,start,bow:0,lift:0,n:0,released:true}}
 }
 demoShots=[{at:.55,e:threats[0]},shot(a,3.26,-13,'armored'),shot(b,5.91,17,'heavy')];
 threats.length=0;
 inspectMode(true,{townReplay:true});shards.visible=true;
 damaged=[previewSite,a,b];selected=0;
 focus.set(35,5.1,13.9);yaw=.66;el=.46;zoom=1;range=max(46,W/H*36);camera();
 $('prev').hidden=$('next').hidden=true;
 $('repeatDemo').hidden=false;
 put('building','Foundry Heights  /  Impact demo');
 updatePreview(0)
}
function updatePreview(dt){
 battleTime+=dt;
 previewMissile.visible=false;
 const shot=demoShots[0];
 if(shot){
  const {at,e}=shot,left=at-battleTime;
  if(left<=0){impact(e);demoShots.shift()}
  else if(left<.86){
   const m=previewMissile;
   const dir=(e.released?e.start.clone().sub(e.contact):V(-12,43,-5)).normalize();
   m.position.copy(e.contact).addScaledVector(dir,53*left);
   m.quaternion.setFromUnitVectors(V(0,1,0),dir.negate());
   m.visible=true;demoJet.scale.y=1+.16*sin(110*battleTime);
   if(sound&&left<.61&&!shot.heard){shot.heard=true;mixer.sample('flyby',e.contact,.45,1.08)}
  }
 }
 ageBursts();advanceFires();animateDebris(dt)
}
function showPreviewStats(){
 const n=targets.filter(o=>o.dead).length;
 const lost=targets.reduce((sum,o)=>sum+o.v.all-o.left,0);
 put('damage',!lost?'Watch the depot and the apartments behind it':fmt(lost)+' voxels lost   /   '+(n?n+(n===1?' collapse':' collapses'):fmt(burnedCells)+' lost to fire'))
}
function exitPreview(){
 previewSite=null;demoShots=[];previewMissile.visible=false;
 $('prev').hidden=$('next').hidden=false;$('repeatDemo').hidden=true;
 inspectMode(false);restart()
}
