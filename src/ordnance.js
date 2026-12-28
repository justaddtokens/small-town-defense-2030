// Two silhouettes share the same construction routines. Local +Y runs along each model.
function munition(friendly,heavy=false){
 const m=new T.Group(),color=friendly?'1378bb':heavy?'f99c17':'e83618',stripe=friendly?'71efff':heavy?'ffed5a':'ff8734';
 cyl(0,-.92,0,.169,.145,'252933',12,.128);
 cyl(0,-.793,0,.163,.152,'464d56',12,.202);
 cyl(0,-.652,0,.202,1.165,friendly?'f8fdff':heavy?'edbb42':'e9e4d8',12,.19);
 cyl(0,.51,0,.192,.25,color,12,.154);
 cyl(0,.753,0,.155,.295,color,12,.069);
 cyl(0,1.043,0,.07,.164,'f4e2bf',12,.003);
 for(const [h,c,k] of [[-.65,color,.323],[-.326,'222932',.091],[.211,ink,.072],[.295,stripe,.111]])cyl(0,h,0,.205,k,c,12);
 if(friendly){
  cyl(0,.48,0,.214,.065,'13253d',12);
  cyl(0,-.49,0,.221,.115,'112238',12)
 }
 for(let j=0;j<4;j++){
  const a=(j+.5)*PI/2;
  const f=(x,y,z)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)];
  for(let k of [-.024,.024])q(f(.156,-.79,k),f(.471,-.879,k),f(.436,-.625,k),f(.156,-.18,k),color);
  q(f(.436,-.625,-.024),f(.436,-.625,.024),f(.156,-.18,.024),f(.156,-.18,-.024),snow);
  tri(f(.191,.096,0),f(.331,.044,0),f(.192,.319,0),'354353')
 }
 flush(m,shiny,false);
 cyl(0,-.963,0,.145,.095,'fff0ab',10,.16);
 flush(m,unlit,false);
 return m
}
const hostileModel=munition(false),heavyModel=munition(false,true),defenderModel=munition(true);
const cradles=[],loadedRockets=[],bayIndicators=[];
function marker(){
 const platform=group();platform.position.set(0,.15,34.5);
 cyl(0,0,0,3.71,.37,ink,16,3.53);
 cyl(0,.37,0,3.48,.18,'b7ada0',16);
 cyl(0,.55,0,3.27,.48,'495668',16,3.08);
 box(0,1.11,.08,5.68,.41,3.06,'252f3b');
 for(let side of [-1,1]){
  box(side*2.77,1.31,.07,.27,.76,3.26,'999f9a');
  box(side*2.77,1.69,.07,.32,.139,3.31,'dad8c9');
  for(let j=0;j<6;j++)box(side*2.77,1.776,-1.18+j*.47,.327,.054,.211,'d58219');
  box(side*1.76,1.13,1.92,1.43,.832,.78,'485768');
  for(let v=0;v<5;v++)box(side*1.76,.89+v*.119,2.321,1.14,.044,.05,'1c2930')
 }
 for(let j=0;j<7;j++){
  const x=j<5?(j-2)*1.039:j===5?-1.27:1.27,z=j<5?.26:-.92;
  cyl(x,1.24,z,.46,1.21,'334657',8);
  for(const y of [1.36,2.16,2.4])cyl(x,y,z,.501,.12,'a7acaa',8);
  cyl(x,2.47,z,.398,.081,'111821',10);
  box(x,1.43,z+.56,.714,.41,.23,'171e2d');
  const marker=new T.Mesh(new T.BoxGeometry(.491,.131,.082),new T.MeshBasicMaterial({color:0x6efcec}));
  marker.position.set(x,1.47,z+.692);platform.add(marker);bayIndicators.push(marker);
  cradles.push(V(x,3.52,34.5+z));
  const rocket=defenderModel.clone();rocket.position.copy(cradles[j]);rocket.scale.setScalar(1.14);scene.add(rocket);loadedRockets.push(rocket)
 }
 // Rotating radar on the rear mast.
 cyl(0,1,-2.15,.22,3.72,'bcc6cd',8);
 cyl(0,4.69,-2.15,.43,.26,'173e57',10);
 flush(platform);
 const radar=group(platform);radar.position.set(0,4.98,-2.15);
 for(let i=-4;i<=4;i++){
  box(i*.309,.64,.048*i*i, .296,1.22-.033*i*i,.138,i%2?'e9e3ca':'9faeae',-i*.218);
 }
 bar([-.82,.495,.196],[0,1.17,1.32],.06,white);bar([.82,.495,.196],[0,1.17,1.32],.06,white);
 cyl(0,1.09,1.32,.131,.206,'ff6a31',7);
 flush(radar,shiny,false);spinners.push(t=>radar.rotation.y=t*1.74);
 for(let j=0;j<8;j++){
  const a=tau*j/8;
  cyl(3.55*sin(a),.36,3.55*cos(a),.14,.119,'66edee',6)
 }
 flush(platform,unlit,false)
}
function updateBattery(){
 for(let i=0;i<cradles.length;i++){
  const wait=i<tubes()?battery[i]:undefined,m=loadedRockets[i];
  m.visible=wait!==undefined&&wait<.27;
  if(m.visible)m.position.y=cradles[i].y-2.37*smooth(0,.27,wait);
  bayIndicators[i].material.color.setHex(wait===undefined?0x353e45:wait>0?0xff8428:0x5cffee)
 }
}
// Reproject a position in the aim overlay onto a plane in the playable sky.
// Nearby clicks stay between the camera and the town.
function inSky(p,out=V()){
 const dist=orbitDist-clamp((p.y-4)*1.84,0,67);
 return screenAtDepth(p.x,p.y,dist,out)
}
function interceptorPoint(b,t,out=V()){
 const start=cradles[b.cell],u=clamp(t),k=u*(.065+.935*pow(u,.365));
 const shoulder=clamp(distance(anchorPoint,b.p)*.18,4.6,14);
 inSky(b.p,out).sub(start).multiplyScalar(k*k).add(start);
 out.y+=2*k*(1-k)*shoulder;
 return out
}

// Distinguish an armored round from the amber heavy by its black jacket and bands.
const armoredModel=hostileModel.clone();
cyl(0,-.64,0,.249,1.07,'252336',12);
for(const y of [-.55,-.23,.19])cyl(0,y,0,.253,.128,'ffd779',12);
flush(armoredModel,shiny,false);
// A three-lobed silhouette and lime nose distinguish the splitting carrier.
const splitModel=new T.Group();
cyl(0,-.89,0,.202,1.25,'243240',12,.283);
for(const y of [-.81,-.18,.21])cyl(0,y,0,.288,.124,'80e644',12);
for(let i=-1;i<=1;i++){
 const y=i?.03:.224,x=.227*i;
 cyl(x,y,0,.125,.63,'e7f4d7',8);
 cyl(x,y+.62,0,.127,.36,'96ff2f',8,.01);
 box(i*.287,-.58,0,.216,.425,.085,'c4f377')
}
flush(splitModel,shiny,false);
cyl(0,-.98,0,.165,.14,'ffdc82',10);
cyl(0,-.355,0,.295,.115,'adff57',12);
flush(splitModel,unlit,false);
function quadcopter(parent){
 const rig=group(parent),fans=[];
 box(0,0,0,1.64,.66,1.19,'211c3d');
 box(0,.28,0,1.35,.293,1.07,'decaff');
 box(0,-.43,.16,.94,.38,.71,'3c305d');
 for(const x of [-1,1])for(const z of [-1,1]){
  const X=x*1.49,Z=z*1.06;
  bar([.41*x,0,.38*z],[X,.19,Z],.22,'312541');
  cyl(X,.09,Z,.252,.36,'8756f5',8);
  cyl(X,.44,Z,.156,.15,'211e30',8);
 }
 flush(rig,shiny,false);
 for(const x of [-1,1]){
  box(x*.54,.05,.62,.382,.172,.057,'f4eaff');
  box(x*.898,.11,0,.166,.318,.884,'ce62ff');
  for(const z of [-1,1])cyl(x*1.49,.14,z*1.06,.264,.139,'ffc2ff',9)
 }
 box(0,-.38,.55,.512,.21,.14,'ff59e0');
 flush(rig,unlit,false);
 for(const x of [-1,1])for(const z of [-1,1]){
  const fan=group(rig);fan.position.set(x*1.49,.61,z*1.06);
  box(0,0,0,1.85,.087,.177,'222938');
  box(0,0,0,.17,.085,1.85,'202634');
  for(const side of [-1,1])box(side*.845,.015,0,.158,.105,.218,'d6b1ff');
  flush(fan,shiny,false);fans.push(fan)
 }
 const pods=[-1,1].map(side=>{
  const pod=hostileModel.clone();
  pod.scale.setScalar(.79);pod.position.set(side*1.04,-.51,.3);
  pod.rotation.set(1.83,0,0);rig.add(pod);
  return pod
 });
 return {rig,fans,pods}
}
function spinFans(drone,t){
 drone.fans.forEach((m,i)=>m.rotation.y=(i===1||i===2?-1:1)*t*42+i*2.3)
}


// The carrier has a single reusable rig. Each of its six models disappears
// at the same animation sample from which the detached rocket departs.
const sortie=[.18,.238,.41,.468,.65,.708];
function carrierSlot(j){return V((j%2?1:-1)*(3.49-floor(j/2)*.88),-.65,.95)}
function airCarrier(parent){
 const rig=group(parent),fans=[],pods=[];
 box(0,.15,-.3,8.5,.85,2.44,'241c3b');
 box(0,.46,.28,5.23,.52,2.35,'735098');
 box(0,0,0,2.72,1.5,5.91,'281e39');box(0,.46,.02,2.32,1.01,4.42,'dacfe7');
 box(0,.21,2.34,1.91,1.03,1.98,'432658');
 for(const s of [-1,1]){
  bar([s*1.45,.64,.64],[s*4.46,.44,-.33],.94,'b1a4d2',.71);
  bar([s*1.21,.12,-2.1],[s*3.51,1.93,-3.1],.38,'725795',1.44);
  for(const a of [-1,1]){
   const x=s*4.41,z=a*1.43;
   cyl(x,-.42,z,1.42,.83,'231830',12);
   cyl(x,.43,z,1.45,.17,'c7b9e0',12);cyl(x,.61,z,1.23,.11,'1b1531',12)
  }
 }
 flush(rig,shiny,false);
 box(0,.42,3.37,1.83,.41,.14,'ff4b89');
 for(const s of [-1,1]){
  box(s*.89,.9,2.34,.25,.14,1.45,'ed82fd');
  for(let i=0;i<5;i++)box(s*(1.65+i*.46),.05,1.01,.27,.29,.26,'f590ff');
  for(const a of [-1,1])cyl(s*4.41,-.12,a*1.43,1.46,.18,'ff53cf',12)
 }
 flush(rig,unlit,false);
 for(const s of [-1,1])for(const a of [-1,1]){
  const fan=group(rig);fan.position.set(s*4.41,.82,a*1.43);
  for(let j=0;j<3;j++)box(0,0,0,2.23,.13,.17,'b48cd3',j*PI/3);
  cyl(0,0,0,.21,.25,'fbceff',7);flush(fan,unlit,false);fans.push(fan)
 }
 for(let i=0;i<6;i++){
  const pod=hostileModel.clone();pod.position.copy(carrierSlot(i));pod.rotation.x=1.96;pod.scale.setScalar(.87);rig.add(pod);pods.push(pod)
 }
 return {rig,fans,pods}
}
let carrierRig;
