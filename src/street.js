// Metre-scale street models. Only objects reached by a pressure pulse become dynamic.
const streetSpecs=[],streetPart=new T.Object3D(),streetPose=new T.Object3D();
const streetMesh=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),3000);
streetMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);streetMesh.frustumCulled=false;
streetMesh.count=0;streetMesh.receiveShadow=true;scene.add(streetMesh);
function streetWorld(time=0){
 return {time,dust:[],bodies:new Map(),cars:0,people:0,bounces:0,peak:0}
}
let traffic=streetWorld();
const carPaint=['eab04b','c2482b','c5ccca','237e98','b3a38a','4289b9','e5dfc8','a43829'];
const coatPaint=['ffc349','da5140','3db4c7','f6e8c2','6b94cc','c7794d','82b49d'];
function populateStreets(){
 const lanes=[-10,5,19.5,35];
 // Two directions on each road. The pad stays clear at the front.
 function add(car,x,z,dir,speed,lane=-1){
  const id=streetSpecs.length,palette=car?carPaint:coatPaint;
  const half=car?V(1.37,.58,.63):V(.25,.85,.19),mass=car?1120:72;
  const {x:a,y:b,z:c}=half;
  streetSpecs.push({car,x,z,dir,speed,lane,id,half,mass,color:palette[floor(hash2(id,416)*palette.length)],
   invI:V(3/(mass*(b*b+c*c)),3/(mass*(a*a+c*c)),3/(mass*(a*a+b*b)))})
 }
 for(let l=0;l<4;l++)for(const s of [-1,1])for(let i=0;i<5;i++)
  add(true,(i*36.4+hash2(10*l+s,i)*11+14*l+s*6+182)%182,lanes[l],s,4.45+.37*l,l);
 for(const [x,z] of [[-47,32],[-35,32],[31,31.5],[36,31.6],[40,31.6],[-14,31],[-8,31],[13,31],[-52,32],[-37,16.54],[39,16.25],[21,2.08],[12,1.95],[-21,1.95],[-47,-6.85],[53,2.1],[59,16.42],[-31,8.18],[34,8.03],[-57,-6.91]])
  add(true,x,z,x>0?1:-1,0);
 for(const o of targets){
  if(o.z<-27||o.type==='crane'||o.type==='silo'||abs(o.x)>69)continue;
  const n=o.type==='warehouse'?6:o.w>13?5:3;
  for(let j=0;j<n;j++){
   const side=(j%2?1:-1),z=o.z+o.d*.5+1.42+hash2(o.id,j)*.24;
   add(false,o.x+((j+.5)/n-.5)*o.w*.88,z,side,.64+.33*hash2(j,o.id))
  }
 }
}
function streetAt(s,t,out){
 if(s.car){
  const x=s.speed?s.dir*((s.x+s.speed*t)%182-91):s.x;
  const bend=s.lane===0?abs(x)-25:s.lane===1?x:50;
  out.set(x,.79,s.z+(s.speed?s.dir*(.91+1.81*max(0,1-abs(bend)/6)):0));
  return abs(x)<83&&!(s.lane===3&&abs(x)<6.55)
 }
 out.set(s.x+s.dir*1.02*sin(t*s.speed+s.id*2.7),1.06,s.z);
 return true
}
const atStreet=V(),streetQ=new T.Quaternion(),upStreet=V(0,1,0);
function newBody(s,p){
 const q=new T.Quaternion().setFromAxisAngle(upStreet,s.dir===1?0:PI);
 return {p:p.clone(),q,v:V(s.speed*(s.car?s.dir:0),0,0),w:V(),age:0,s}
}
// Transform torque to the local inertia frame, then back to world space.
function kick(b,impulse,arm){
 b.v.addScaledVector(impulse,1/b.s.mass);
 const torque=arm.clone().cross(impulse).applyQuaternion(streetQ.copy(b.q).invert());
 b.w.add(torque.multiply(b.s.invI).applyQuaternion(b.q)).clampLength(0,10)
}
function streetPulse(p,heavy,collapse,serial){
 const record=[],reach=collapse?15:heavy?20:12.8;
 for(const s of streetSpecs){
  let b=traffic.bodies.get(s.id);
  if(!b&&!streetAt(s,traffic.time,atStreet))continue;
  const pos=b?b.p:atStreet,dx=pos.x-p.x,dz=pos.z-p.z;
  const distance=hypot(dx,dz,(pos.y-p.y)*.78);
  if(distance>=reach)continue;
  const strength=(1-(distance/reach)**2)**2;
  const speed=(collapse?15:heavy?21:16)*strength*(s.car?.82:1.14);
  if(speed<2.5)continue;
  if(!b){b=newBody(s,pos);traffic.bodies.set(s.id,b)}
  const noise=hash2(serial+1,s.id+261);
  const push=V(dx,0,dz).normalize().multiplyScalar(speed*(.49+.16*noise));
  push.y=speed*(.91+.26*noise);
  const arm=V(s.half.x*(noise-.5),-s.half.y*.58,s.half.z*(hash2(s.id,serial)-.5));
  kick(b,push.multiplyScalar(s.mass),arm);
  b.v.clampLength(0,22);b.age=0;
  if(s.car)traffic.cars++;else traffic.people++;
  record.push({id:s.id,time:traffic.time,p:b.p.toArray(),q:b.q.toArray(),v:b.v.toArray(),w:b.w.toArray()})
 }
 return record
}
function replayStreet(world,list){
 for(const a of list||[]){
  const b=newBody(streetSpecs[a.id],V().fromArray(a.p));
  b.v.fromArray(a.v);b.w.fromArray(a.w);b.q.fromArray(a.q);world.bodies.set(a.id,b)
 }
}
const streetAxis=V(),corner=V(),normalStreet=V(),velocityStreet=V(),streetTurn=new T.Quaternion();
function moveStreetBody(b,h,world){
 const {s,p,v,q,w}=b,prevY=p.y;
 b.age+=h;
 v.y-=9.81*h;v.multiplyScalar(1/(1+.008*v.length()*h));p.addScaledVector(v,h);
 b.roof=null;
 const spin=w.length();
 if(spin>.0001)q.premultiply(streetTurn.setFromAxisAngle(streetAxis.copy(w).multiplyScalar(1/spin),spin*h)).normalize();
 // Lowest oriented box corner, including rotation about the centre of mass.
 normalStreet.copy(upStreet).applyQuaternion(streetQ.copy(q).invert());
 corner.set(-Math.sign(normalStreet.x)*s.half.x,-Math.sign(normalStreet.y)*s.half.y,-Math.sign(normalStreet.z)*s.half.z).applyQuaternion(q);
 if(p.y+corner.y<.2){
  p.y=.2-corner.y;
  const vy=velocityStreet.crossVectors(w,corner).add(v).y;
  if(vy<0){
   const lever=streetAxis.crossVectors(corner,upStreet).applyQuaternion(streetQ);
   const eff=1/s.mass+lever.x**2*s.invI.x+lever.y**2*s.invI.y+lever.z**2*s.invI.z;
   const normalImpulse=-(1+(vy< -2?.24:0))*vy/eff;
   const friction=min(.54*normalImpulse,hypot(v.x,v.z)*s.mass);
   const j=V(-v.x,0,-v.z).normalize().multiplyScalar(friction);j.y=normalImpulse;
   kick(b,j,corner);
   if(vy< -2)world.bounces++;
   w.multiplyScalar(.85);
  }
 }
 // Resolve horizontal contact with the nearest wall. Keep roof impacts above the deck.
 const radius=s.car?.86:.24;
 for(const o of targets){
  const top=o.y+o.h;
  if(p.y+corner.y>=top||(recap?.models.get(o)||o).dead)continue;
  const x=p.x-o.x,z=p.z-o.z,a=o.w*.5+radius-abs(x),c=o.d*.5+radius-abs(z);
  if(a<=0||c<=0)continue;
  if(prevY+corner.y>=top-.13&&v.y<=0){
   p.y=top-corner.y;
   if(v.y< -2)world.bounces++;
   v.y*=-.18;v.x*=.91;v.z*=.91;w.multiplyScalar(.82);
   b.roof=o;continue
  }
  const k=a<c?'x':'z',d=Math.sign(k==='x'?x:z)||1;
  p[k]+=d*min(a,c);if(v[k]*d<0)v[k]*=-.31
 }
 world.peak=max(world.peak,p.y)
}
function tickStreet(world,dt){
 world.time+=dt;
 for(let i=world.dust.length-1;i>=0;i--){
  const d=world.dust[i];d.t+=dt;if(d.t>=d.life)world.dust.splice(i,1)
 }
 // 120 Hz maximum step, with accelerated world time for the miniature scene.
 const elapsed=dt*1.55,n=Math.ceil(elapsed*120);
 for(const [id,b] of world.bodies){
  if(b.age>3&&b.v.lengthSq()<.19&&b.w.lengthSq()<.75){
   // A sleeping body must wake up when the roof beneath it collapses.
   if(b.roof?!(recap?.models.get(b.roof)||b.roof).dead:b.p.y<1.95)continue;
   b.roof=null;b.age=0
  }
  for(let i=0;i<n;i++)moveStreetBody(b,elapsed/n,world)
 }
}
let streetN=0;
function streetBox(x,y,z,w,h,d,color,tilt=0){
 streetPart.position.set(x,y,z);streetPart.scale.set(w,h,d);streetPart.rotation.set(0,0,tilt);
 streetPart.updateMatrix();streetPart.matrix.premultiply(streetPose.matrix);
 streetMesh.setMatrixAt(streetN,streetPart.matrix);streetMesh.setColorAt(streetN++,col(color))
}
function drawStreet(){
 const world=recap?.traffic||traffic;
 streetN=0;
 for(const s of streetSpecs){
  const b=world.bodies.get(s.id),t=world.time+(world.offsets?.get(s.id)||0);
  if(!b&&!streetAt(s,t,atStreet))continue;
  streetPose.position.copy(b?b.p:atStreet);
  if(b)streetPose.quaternion.copy(b.q);
  else streetPose.rotation.set(0,s.dir>0?0:PI,0);
  streetPose.updateMatrix();
  const c=s.color;
  if(s.car){
   streetBox(0,-.1,0,2.75,.55,1.24,c);
   streetBox(-.12,.32,0,1.68,.41,1.13,'253444');
   streetBox(-.14,.54,0,1.65,.1,1.18,c);
   streetBox(0,.31,0,.12,.48,1.16,c);
   for(const side of [-1,1]){
    streetBox(1.38,-.04,.4*side,.091,.15,.29,'fff4ab');
    streetBox(-1.38,-.04,.4*side,.091,.14,.25,'ff4424');
    for(const x of [-.84,.84])streetBox(x,-.37,side*.599,.48,.47,.18,'1a2331')
   }
  }else{
   const stride=b?.7:.32*sin(6*t+s.id*2.1);
   streetBox(0,.04,0,.33,.65,.51,c);
   streetBox(0,.54,0,.38,.39,.37,'d99e73');
   streetBox(-.02,.75,0,.44,.15,.42,s.id%4?'392e2a':c);
   for(const side of [-1,1]){
    streetBox(-side*stride*.31,-.558,.14*side,.2,.58,.21,'243248',-side*stride);
    streetBox(side*(b?.36:stride*.35),b?.21:.005,.316*side,.15,.57,.18,c,side*(b?1.78:stride))
   }
  }
 }
 streetMesh.count=streetN;streetMesh.instanceMatrix.needsUpdate=true;
 if(streetMesh.instanceColor)streetMesh.instanceColor.needsUpdate=true
}
function streetStats(){
 return {cars:traffic.cars,people:traffic.people,active:traffic.bodies.size,bounces:traffic.bounces,
  peak:traffic.peak,actors:streetSpecs.length,falling:falling.length,
  airborne:[...traffic.bodies.values()].filter(b=>b.p.y>2).length,
  collapsed:targets.filter(o=>o.dead&&o.v.floors).length}
}
