// All animated rocket geometry shares the mountain depth buffer.
const flights=group(),flightMeshes=[];
// Traverse the visible part of a curve by its length. This keeps the vehicle
// gaining speed through the turn even on arcs aimed straight at the camera.
const arcSamples=88;
function measurePath(e){
 const lut=e.lengths||(e.lengths=new Float32Array(arcSamples+1));
 const p=arcPoint(e,e.reveal),q=V();
 for(let i=1;i<=arcSamples;i++){
  arcPoint(e,mix(e.reveal,1,i/arcSamples),q);
  lut[i]=lut[i-1]+p.distanceTo(q);p.copy(q)
 }
}
function flightPhase(e,t){
 if(t<e.reveal){
  const f=t/e.reveal;
  return t*(1+.82*(1-f))
 }
 if(t>=1)return 1;
 const f=(t-e.reveal)/(1-e.reveal);
 const d=f*(.19+f*(1.19-.38*f))*e.lengths[arcSamples];
 let a=0,b=arcSamples;
 while(b>a+1){
  let k=(a+b)>>1;
  if(e.lengths[k]<d)a=k;else b=k
 }
 return mix(e.reveal,1,(a+(d-e.lengths[a])/(e.lengths[b]-e.lengths[a]))/arcSamples)
}
// Aircraft cross the skyline and depart. Launched rockets remain independent.
const droneTimes=[.30,.535],splitAt=.575;
function dronePoint(e,t,out=V()){
 out.lerpVectors(e.start,e.perch,t*(.95+.05*t));
 out.y+=1.88*sin(t*11+e.n)+.33*sin(19*t);
 out.x+=e.x0*2.35*sin(t*10.6);
 return out
}
function dronePose(e,t,rot){
 return rot.set(.14+.074*cos(11*t),e.x0*-.51,.127*e.x0+.18*sin(11*t+e.n))
}
function droneScale(){return 1.21*skyScale*clamp(8.65/K,1,2.05)}
function podPoint(e,index){
 const t=(e.carrier?sortie:droneTimes)[index];
 const offset=(e.carrier?carrierSlot(index):V(index?1.04:-1.04,-.51,.3)).multiplyScalar(droneScale()).applyEuler(dronePose(e,t,new T.Euler()));
 return dronePoint(e,t).add(offset)
}
// A fast initial spread gives each of the three tips its own readable trail.
function releasedPoint(e,t,out=V()){
 const dart=e.kind==='dart',u=t*(dart?.38+.62*t:.73+.27*t);
 out.lerpVectors(e.start,e.contact,u);
 const spread=(1-t)*(1-Math.exp(-t*7));
 out.x+=e.bow*spread*skyScale;
 out.y+=e.lift*spread*skyScale;
 return out
}
function pathPoint(e,t,out){
 if(e.released)return releasedPoint(e,t,out);
 return e.drone?dronePoint(e,t,out):arcPoint(e,flightPhase(e,t),out)
}
const tailSegments=32,flightUp=V(0,1,0);
const trailVertex=`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const trailPixel=`
 precision highp sampler3D;
 uniform sampler3D fieldMap;
 uniform float time;
 uniform float key;
 uniform float heat;
 uniform float friendly;
 uniform float fade;
 varying vec2 st;
 void main(){
  float age=1.-st.y;
  vec3 samp=vec3(st.x*.37,age*1.88+key-time*.77,key+time*.07);
  float n=texture(fieldMap,samp).r;
  float detail=texture(fieldMap,samp.zxy*3.04).r;
  float across=abs((st.x-.5)*2.+(n-.5)*.45*age);
  float width=.41+(n-.42)*.65+detail*.15;
  float smoke=(1.-smoothstep(.06,width+.16,across))*smoothstep(.0,.13,age);
  float k=mix(.39,.82,friendly);
  vec3 vapor=mix(vec3(.14,.135,.148),vec3(.83,.84,.88),n*.64+detail*.24+.10*friendly);
  float core=exp(-across*across*23.-age*12.);
  float burn=clamp(core*heat*2.7,0.,1.);
  vec3 tint=mix(vec3(1.25,.135,.016),vec3(.37,.82,1.),friendly);
  vec3 c=mix(vapor,tint,burn);
  c+=vec3(1.62,.99,.44)*exp(-across*across*71.-age*22.)*heat;
  float alpha=clamp(burn+smoke*k*(.51+.68*n),0.,1.)*smoothstep(.0,.68,st.y)*fade;
  if(alpha<.004)discard;
  gl_FragColor=vec4(c,alpha);
  #include <colorspace_fragment>
 }`;
const glowMat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,
 vertexShader:trailVertex,
 fragmentShader:`varying vec2 st;
 void main(){float d=length(st-.5);gl_FragColor=vec4(vec3(1.,.109,.008),exp(-d*d*39.)*.68);}`
});
const defenderGlow=glowMat.clone();
defenderGlow.fragmentShader=glowMat.fragmentShader.replace('1.,.109,.008','.12,.59,1.');
const flamePlane=new T.PlaneGeometry(4.76,4.76);
function createFlight(friendly){
 const body=new T.Group(),standard=(friendly?defenderModel:hostileModel).clone(),heavy=friendly?null:heavyModel.clone();
 body.add(standard);if(heavy)body.add(heavy);
 const geo=new T.PlaneGeometry(1,1,1,tailSegments);
 const exhaust=group(body);
 cyl(0,-1.41,0,.003,1.405,friendly?'51c1ff':'ff8c17',8,.132);
 cyl(0,-.94,0,.012,.939,friendly?'edffff':'fff2ab',8,.154);
 flush(exhaust,unlit,false);exhaust.position.y=-.903;
 const uniforms={time:{value:0},friendly:{value:+friendly},heat:{value:1},key:{value:0},fieldMap:{value:smokeField},fade:{value:1}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:trailVertex,fragmentShader:trailPixel});
 const trail=new T.Mesh(geo,material),glow=new T.Mesh(flamePlane,friendly?defenderGlow:glowMat);
 trail.frustumCulled=false;trail.renderOrder=4;glow.renderOrder=5;
 geo.attributes.position.setUsage(T.DynamicDrawUsage);
 const flash=new T.Mesh(flamePlane,glowMat);
 flash.renderOrder=3;
 const g=group(flights);g.add(trail,body,glow,flash);
 return {body,standard,heavy,trail,glow,flash,g,exhaust,uniforms}
}
function arcPoint(e,t,point=V()){
 const start=e.start;
 point.lerpVectors(start,e.contact,t);
 const u=4*t*(1-t);
 point.x+=u*(e.bow+(t*2-1)*e.sweep);point.y+=u*e.lift;
 return point
}
function head(e,a=e.t){return project(pathPoint(e,a/e.life))}
const horizonRay=new T.Raycaster();
function visibleBeyondRidge(e,t){
 const d=arcPoint(e,t).sub(cam.position);
 horizonRay.far=d.length();horizonRay.set(cam.position,d.normalize());
 return !horizonRay.intersectObjects(ridges,false).length
}
function fitFlight(e){
 if(e.released)return;
 if(e.drone){
  e.reveal=0;
  const half=W*.5/K,alt=(e.carrier?.289:.227+.057*hash2(e.n,28))*H/K;
  e.start=inSky({x:e.x0*(half-2.6),y:-alt});
  e.perch=inSky({x:-e.x0*(half+3.5),y:-alt+1.5});
  return
 }
 // Choose a projected apex within the available sky, while leaving the
 // launch site and the chosen roof fixed. Use the same camera after a resize.
 const minY=clamp(98/H,.158,.262);
 const target=(mix(minY,minY+.082,hash2(e.n+stage,51))-CY/H)*H/K;
 e.start.x=e.x0*1.24*skyScale;
 let a=24,b=max(210,1.56*H/cityPixels);
 for(let i=0;i<12;i++){
  e.lift=(a+b)*.5;
  if(project(arcPoint(e,.551)).y<target)b=e.lift;else a=e.lift
 }
 let low=0,high=.42;
 for(let i=0;i<8;i++){
  const mid=(low+high)*.5;
  if(visibleBeyondRidge(e,mid))high=mid;else low=mid
 }
 e.reveal=high;measurePath(e);
}
function spawnFlight(e){
 if(e.drone){e.fired=0;e.initialTime=()=>0;fitFlight(e);return e}
 e.start=V(e.x0*1.24,-13.2,-141-3.6*hash2(e.n,53));
 const delta=e.contact.x-e.start.x;
 const side=abs(delta)<9?(e.n%2?1:-1):Math.sign(delta);
 e.bow=-delta*.08+6*(hash2(e.n+stage,14)-.5);
 e.sweep=side*max(0,39-abs(delta))*.55;
 fitFlight(e);
 const lead=e.t;
 e.initialTime=()=>lead?max(0,e.reveal*e.life-(1-lead)*.84):0;
 e.t=e.initialTime();
 return e
}
const defenses=[];
function drawFlights(){
 if(carrierRig)carrierRig.rig.visible=false;
 updateBattery();drawStreet();drawBursts();drawDust();drawFires();flights.visible=!inspect;
 if(inspect)return;
 const p=V(),d=V(),radial=V(),u=V(),eye=V();
 const scale=skyScale*clamp(8.65/K,1,2.05);
 for(let pool of [flightMeshes,defenses]){
  const friendly=pool===defenses,list=friendly?pulses:threats;
  const position=friendly?interceptorPoint:pathPoint;
  for(let i=0;i<list.length;i++){
   const e=list[i],life=friendly?e.delay:e.life,elapsed=e.t/life,t=clamp(elapsed);
   const m=pool[i]||(pool[i]=createFlight(friendly));
   const {body,trail,glow,flash,g,exhaust,uniforms}=m;
   g.visible=true;
   if(m.drone)m.drone.rig.visible=false;
   trail.visible=true;
   if(e.drone){
    body.visible=glow.visible=flash.visible=trail.visible=false;
    const drone=e.carrier?(carrierRig??=airCarrier(flights)):(m.drone??=quadcopter(g)),rig=drone.rig;
    rig.visible=true;dronePoint(e,t,rig.position);rig.scale.setScalar(droneScale());
    dronePose(e,t,rig.rotation);
    for(let j=0;j<drone.pods.length;j++)drone.pods[j].visible=j>=e.fired;
    spinFans(drone,e.t);continue
   }
   const after=max(0,e.t-life);
   if(after>.45){g.visible=false;continue}
   const glowTime=friendly||e.released?9:e.t-e.reveal*life;
   flash.visible=glowTime>-.83&&glowTime<.64;
   if(flash.visible){
    pathPoint(e,e.reveal,flash.position);flash.position.y-=2.3;
    flash.quaternion.copy(cam.quaternion);
    flash.scale.setScalar(5.84*skyScale*(1-smooth(.02,.7,abs(glowTime))*.84))
   }
   position(e,t,body.position);
   d.subVectors(position(e,min(t+.001,1),u),position(e,max(t-.001,0),p)).normalize();
   if(!friendly){
    if(e.armor&&!m.armored){m.armored=armoredModel.clone();body.add(m.armored)}
    if(m.armored)m.armored.visible=!!e.armor;
    const split=e.kind==='split';
    if(split&&!m.split){m.split=splitModel.clone();body.add(m.split)}
    if(m.split)m.split.visible=split;
    m.heavy.visible=e.kind==='heavy';m.standard.visible=!e.armor&&!m.heavy.visible&&!split
   }
   const boost=friendly?smooth(0,.69,t):smooth(e.reveal,.73,t);
   const size=scale*(friendly?1.14+.42*smooth(0,.31,t):profiles[e.kind].size*(1.23+.16*t));
   const hot=friendly?1:1-.58*smooth(.63,.85,t);
   const jitter=sin(39*ambience+e.t*7);
   body.visible=glow.visible=after<=0;
   body.scale.setScalar(size);body.quaternion.setFromUnitVectors(flightUp,d);
   exhaust.scale.y=(.78+.71*boost+.15*jitter)*hot*(friendly?1.55:1.15);
   glow.position.copy(body.position).addScaledVector(d,-(1.33+.39*boost)*size);
   glow.scale.setScalar(size*((friendly?.89:.77)+.073*jitter)*hot);glow.quaternion.copy(cam.quaternion);
   const attr=trail.geometry.attributes.position;
   const duration=friendly?.88:e.released?.78:1.16;
   uniforms.time.value=battleTime;uniforms.heat.value=hot*(1-smooth(.0,.14,after));
   uniforms.key.value=(friendly?e.serial:e.n)*.614;
   uniforms.fade.value=(1-smooth(0,.45,after))*smooth(0,friendly?.067:.14,e.t);
   const oldest=max(0,(e.t-duration)/life);
   for(let j=0;j<=tailSegments;j++){
    let f=j/tailSegments;
    const tt=mix(t,oldest,f);
    position(e,tt,p);
    u.subVectors(position(e,min(1,tt+.002),radial),position(e,max(0,tt-.001),eye)).normalize();
    p.addScaledVector(u,-size*.913*(1-f));
    eye.subVectors(cam.position,p).normalize();
    radial.crossVectors(u,eye).normalize().multiplyScalar((.293+f*(friendly?1.21:.97))*size);
    p.x+=f*(friendly?.25:.52)*sin(tt*57+uniforms.key.value)+f*f*.54;
    p.y+=f*f*.34;
    attr.setXYZ(2*j,p.x-radial.x,p.y-radial.y,p.z-radial.z);
    attr.setXYZ(2*j+1,p.x+radial.x,p.y+radial.y,p.z+radial.z)
   }
   attr.needsUpdate=true
  }
  for(let i=list.length;i<pool.length;i++)pool[i].g.visible=false
 }
}
