const lotMap=new Map(),ridges=[];
// Keep the occlusion mesh in source-image coordinates. It follows the same
// crop as the panorama, including the lower pass above the power station.
const skyline=[
 [0,422],[15,408],[31,410],[46,404],[59,394],[86,377],[109,386],[115,385],[143,403],[172,416],
 [190,407],[205,402],[222,387],[242,380],[251,365],[266,353],[285,333],[313,340],[344,322],[358,333],
 [365,331],[376,344],[388,346],[398,354],[410,355],[427,368],[450,382],[463,390],[486,421],[504,431],
 [521,433],[542,450],[548,468],[563,465],[578,480],[602,497],[615,495],[630,504],[647,509],[672,498],
 [692,505],[704,501],[721,485],[734,482],[754,461],[774,462],[794,448],[803,446],[821,429],[831,435],
 [842,431],[855,441],[872,436],[890,421],[904,403],[921,393],[936,393],[950,379],[970,388],[983,392],
 [1003,411],[1016,406],[1031,415],[1050,419],[1065,438],[1078,449],[1106,439],[1127,448],[1141,457],
 [1156,461],[1173,445],[1186,444],[1205,426],[1219,426],[1232,412],[1238,414],[1251,397],[1276,408],
 [1291,420],[1303,421],[1317,433],[1333,436],[1348,430],[1365,416],[1376,413],[1399,384],[1412,387],
 [1422,375],[1434,361],[1450,355],[1469,337],[1484,338],[1508,327],[1520,316],[1549,298],[1572,309],
 [1594,321],[1612,329],[1624,342],[1640,353],[1653,355],[1672,368]
];
function horizonFit(){
 const width=max(W,1.39*H);
 // A little extra clearance above the peaks on short landscape screens.
 const compact=clamp((625-H)/235);
 const height=H*mix(1.036,.86,compact);
 return {width,height,left:(W-width)/2,top:H-height}
}
function fitRidge(){
 const {width,height,left,top}=horizonFit();
 const at=(x,y)=>{
  const d=V(2*(left+width*x/1672)/W-1,1-2*(top+height*y/941)/H,0).unproject(cam).sub(cam.position);
  return d.multiplyScalar((-64-cam.position.z)/d.z).add(cam.position).toArray()
 };
 for(let i=1;i<skyline.length;i++){
  const [x,a]=skyline[i-1],[y,b]=skyline[i];
  if(left+width*y/1672<0||left+width*x/1672>W)continue;
  q(at(x,a+1),at(x,941),at(y,941),at(y,b+1),ink)
 }
 const m=ridges[0];
 if(m){m.geometry.dispose();m.removeFromParent();m.material.dispose()}
 ridges[0]=flush(scene,new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide}),false);
 ridges[0].renderOrder=-5
}
function nightSky(){
 const c=sky.getContext('2d');
 const {width,height,left,top}=horizonFit();
 // Only stretch sky above the highest peak. The rock faces run down
 // to the city trees without any extra scenery between them.
 const band=210,seam=top+height*band/941;
 c.drawImage(panorama,0,0,1672,band,left,0,width,seam+1);
 c.drawImage(panorama,0,band,1672,941-band,left,seam,width,H-seam);
 const g=c.createLinearGradient(0,0,0,H);
 for(const [t,color] of [[0,'#081b3966'],[.32,'#1a2f4600'],[.56,'#1a2f4600'],[.8,'#152f4140'],[.97,'#0d242ed6']])g.addColorStop(t,color);
 c.fillStyle=g;c.fillRect(0,0,W,H)
}
function freightCar(x,z,c,engine=false){
 box(x,.65,z,8.3,.54,2.51,ink);
 box(x,1.74,z,7.86,1.86,2.45,c);
 for(const s of [-1,1]){
  box(x+s*2.67,.43,z,1.53,.61,2.28,'20222a');
  for(const k of [-1,1])box(x,1.77+k*.83,z+s*1.26,7.96,.105,.103,paint(c,.58));
  for(let i=-4;i<=4;i++)box(x+i*.89,1.79,z+s*1.28,.086,1.72,.11,paint(c,.65));
  if(!engine)box(x,1.08,z+1.29,1.33,.17,.06,TRAIL_WHITE)
 }
 if(engine){
  box(x,2.75,z,8.1,.31,2.51,slate);box(x+2.11,2.46,z,2.22,1.7,2.68,'ac3722');
  box(x+2.11,2.77,z,2.29,.69,2.72,'262c3c');box(x,1.21,z,8.22,.13,2.68,CAP_BEIGE);
  box(x+2.11,3.31,z,2.49,.21,2.87,ironRail);box(x+3.94,1.74,z,.13,.31,1.17,'fff9af')
 }else box(x,2.69,z,8.03,.16,2.52,paint(c,1.36))
}
const ironRail='2d3848',TRAIL_WHITE='eddfc0',CAP_BEIGE='ded1b9';
function railway(){
 for(const z of [40,44]){
  box(0,.09,z,235,.15,3.94,'554d47');
  for(let i=-146;i<=146;i++)box(i*.72,.167,z,.31,.18,2.98,'724b39');
  for(const s of [-1,1])box(0,.33,z+s*.97,238,.15,.17,'b8b3a7')
 }
 for(const x of [-25,25]){
  for(const d of [-1,1])box(x,.299,42+d*2,4.9,.21,2.34,'816250');
  for(const s of [-1,1]){
   cyl(x+s*3,.16,37,.107,3.3,TRAIL_WHITE,6);
   for(let i of [-1,1])bar([x+s*3-.62,2.85+i*.43,37],[x+s*3+.62,2.85-i*.43,37],.16,white)
  }
 }
 flush();
 const palette=['7b3223','5e3831','803c2f','354a57','a67528','98503b','5b3c34'];
 for(let k=0;k<2;k++){
  const train=group();
  for(let j=0;j<10;j++)freightCar(-8.64*j,0,j?pick(palette):'bd3425',j===0);
  flush(train,mat,false);
  spinners.push(t=>{train.position.set(((t*5.4+k*132+171)%266)-99,0,40)})
 }
}
function roads(){
 const streetsX=[-62,-25,0,25,62],streetsZ=[-10,5,19.5,35];
 for(let x of streetsX){
  let w=x?4.76:3.58;
  box(x,.056,10,w,.114,104,'434250');
  for(let d of [-1,1]){
   box(x+d*(w/2+.42),.091,7,.88,.185,99,'aba08b');
   box(x+d*(w/2-.2),.125,7,.084,.03,99,TRAIL_WHITE);
   box(x+d*.13,.124,8,.073,.036,100,'d1984e')
  }
 }
 for(let z of streetsZ){
  box(0,.113,z,204,.093,3.97,'484654');
  for(let i=-51;i<52;i++)box(i*2,.17,z,1.1,.017,.084,'c59154');
  for(let s of [-1,1])box(0,.168,z+s*1.74,203,.024,.092,'f0e4bf');
  for(let x of streetsX){
   box(x,.16,z,5.93,.055,4.39,'474453');
   if((abs(x)===25&&z===-10)||(!x&&z===5)){
    cyl(x,.189,z,4.26,.036,TRIM_LIGHT,36);
    cyl(x,.23,z,4.01,.05,ironRail,36);
    cyl(x,.29,z,2.12,.18,CAP_BEIGE,28);
    cyl(x,.48,z,1.94,.1,'60642c',28);
    tree(x,.56,z,1.12,1)
   }else for(let s of [-1,1])for(let i=-3;i<=3;i++){
    box(x+.49*i,.203,z+s*2.16,.259,.025,.76,TRAIL_WHITE);
    box(x+s*2.83,.204,z+.445*i,.71,.025,.224,TRAIL_WHITE)
   }
  }
 }
 for(let o of targets){
  box(o.x,.092,o.z,o.w+1.84,.164,o.d+1.87,pick(['8f857c','9e8f80','9a9189']));
  if(o.type==='shop'||o.type==='house'){
   for(let s of [-1,1]){let v=o.z+o.d/2+.85,u=o.x+s*(o.w*.5-.51);
    box(u,.32,v,1.52,.34,.73,'53483a');
    for(let j=0;j<3;j++)lump(u-.45+.44*j,.57,v,.37,.3,.43,pick(['47743a','777324','5e6b36']))
   }
  }
 }
 for(let x of streetsX)for(let z of [-14.1,-5.4,.36,9.5,15.7,23.5,30.94]){
  if(!x&&z>28||x===62&&z>=23)continue;
  for(let s of [-1,1]){
   const X=x+s*(x?2.95:2.11);
   if(hash2(round(X*8),round(z*8))>.31)tree(X,.17,z,r(.84,1.36),1);
   else lamp(X,.19,z)
  }
 }
 for(let z of streetsZ)for(let x=-69;x<72;x+=5.21){
  if(streetsX.some(v=>abs(x-v)<3.9)||z>30&&(abs(x)<7||abs(x-35)<7||abs(x+40)<7)||(z>14&&x>43))continue;
  const side=pick([-1,1]);
  if(r()<.51)lamp(x,.14,z+side*2.31);
  else tree(x,.14,z+side*2.34,r(.55,1.08),1)
 }
 cyl(0,.217,34.5,5.36,.084,TRIM_LIGHT,36);cyl(0,.307,34.5,4.99,.04,ironRail,36);
 for(let j=0;j<16;j++){const a=j*tau/16;box(4.44*cos(a),.36,34.5+4.44*sin(a),.18,.05,.92,'e9b650',-a)}
 flush();
 populateStreets()
}
const TRIM_LIGHT='c3b49c';


function yards(){
 box(53,.064,27,16,.134,13,'78706a');box(51,.064,12.14,17,.136,9.55,'7b7064');
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){
  const x=47.15+i*5.24,z=22.85+j*2.73;
  const count=i===0?1:1+round(r());
  for(let n=0;n<count;n++){
   const c=pick(['99422a','384f59','884531','24566b','b26342','9e3c28']),y=1.14+2.04*n;
   box(x,y,z,4.99,2,2.26,c);
   for(let k=-6;k<=6;k++)box(x+k*.37,y,z+1.13,.131,1.86,.081,paint(c,.61));
   box(x,y+1,z,5.02,.12,2.26,paint(c,1.35))
  }
 }
 for(const X of [-40,35]){
  box(X,.075,30.96,15.4,.119,4.4,'878178');
  for(const d of [-1,1])for(let i=0;i<2;i++)box(X+3.81*d+i*2.3-1.11,.15,31,.087,.035,3.73,'cec187');
  const x=X-3.56;
  box(x,.86,30.5,1.73,1.54,3.04,'c8b688');
  box(x,.65,32.21,1.71,1.23,1.21,'974026');
  box(x,1.42,32.21,1.71,.53,1.21,ink);
  box(x,1.71,32.21,1.82,.16,1.34,'b4532c');
  for(const s of [-1,1]){
   box(x+s*.51,.68,32.88,.27,.24,.08,'ffc977');
   for(let z of [29.53,32.13])box(x+s*.76,.44,z,.24,.61,.62,ink)
  }
  for(let i=0;i<5;i++)crate(X+4.45+i%3*.91,.18+floor(i/3)*.87,30.44,.86)
 }
 for(const x of [52])freightCar(x,12.1,pick(['9d5031','6e3026','33586a']));
 for(let z of [11.1,13.1])box(52,.25,z,19,.17,.16,TRIM_LIGHT);
 // Elevated expressway, lattice piers and city buses above the west rail spur.
 const at=(j,u,h)=>[-60.4-.0058*(max(0,j-8))**2+u,1.2+6.1*smooth(-28,-7,j)+h,j-25];
 for(let j=-26;j<108;j+=2){
  let road=(u,v,y,c)=>q(at(j,u,y),at(j+2,u,y),at(j+2,v,y),at(j,v,y),c);
  road(-2.86,2.86,0,'545360');
  for(let a of [-1,1]){
   road(a*.05,a*.13,.01,'ffca66');road(a*2.31,a*2.4,.013,'e6dfc9');
   bar(at(j,a*2.78,-.31),at(j+2,a*2.78,-.31),.46,'536356',1.09);
   bar(at(j,a*2.78,.32),at(j+2,a*2.78,.32),.14,'bab18c');
   bar(at(j,a*2.61,-.4),at(j+2,a*2.61,-1.26),.175,'546b5b');
   bar(at(j,a*2.61,-1.26),at(j+2,a*2.61,-.4),.175,'435748')
  }
  if(j%8===0){
   const [x,h,z]=at(j,0,0);box(x,h/2,z,1.21,max(.5,h-1),1.36,'948a78');box(x,h-1.16,z,5.61,.92,1.48,'a79c88');lamp(x-2.62,h,z)
  }
 }
 flush();
 for(let j=0;j<4;j++){
  const bus=group();
  box(0,.74,0,1.52,1.25,4.9,'cc4827');box(0,1.49,0,1.52,.81,4.9,TRAIL_WHITE);
  for(let s of [-1,1])for(let i=-2;i<=2;i++)box(s*.772,1.47,i*.91,.09,.57,.76,'253243');
  for(let s of [-1,1])box(0,1.32,2.47*s,1.34,.79,.08,'273346');
  flush(bus,mat,false);const d=j%2?1:-1;
  spinners.push(t=>{let f=(j*26+t*4.4)%132;if(d===-1)f=132-f;
   bus.position.set(...at(f-26,d*1.27,0));bus.rotation.y=Math.atan2(d*(-.0116*max(0,f-34)),d);
   bus.visible=f>3&&f<129
  })
 }
}
function stacks(){
 const o=lotMap.get(1);
 for(const x of [-8.1,-2.7,2.7,8.1]){
  const geo=new T.BufferGeometry(),a=new T.Float32BufferAttribute(new Float32Array(46*3),3);
  geo.setAttribute('position',a);
  const steam=new T.Points(geo,new T.ShaderMaterial({uniforms:{mistScale},transparent:true,depthWrite:false,
   vertexShader:`uniform float mistScale;varying float heat;
   void main(){heat=clamp((position.y-20.75)/6.5,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(15.+heat*26.)*mistScale;}`,
   fragmentShader:`varying float heat;void main(){gl_FragColor=vec4(1.,.86,.76,(1.-smoothstep(.02,.5,length(gl_PointCoord-.5)))*(1.-heat)*.25);}`}));
  o.g.add(steam);steam.frustumCulled=false;
  spinners.push(t=>{
   steam.visible=!o.dead&&(!o.mask||!missing(o,V(o.x+x,o.y+20.59,o.z-.56)));
   for(let j=0;j<a.count;j++){
    const f=(t*.328+j/a.count)%1;
    a.setXYZ(j,x+.63*sin(j*29+2*t)+f*f*4,20.74+f*6.6,-1.67+.64*cos(j+t))
   }a.needsUpdate=true
  })
 }
}
// Extend the forest around the rail corridor beyond the original view.
function outerFirs(){
 const shades=['103b2b','0f3528','164333','153527','22452a','304f2c'];
 for(let s of [-1,1])for(let i=0;i<3300;i++){
  const z=124*hash2(i,51+s)-51;
  if(z>36&&z<47)continue;
  const x=s*(mix(z>46?89:103,286,hash2(i,61+s)));
  const k=terrainNoise(x*.044,z*.044);
  const h=3+5*hash2(i,71+s)+k*4;
  const col=shades[floor(hash2(i,91+s)*shades.length)];
  cyl(x,-.3,z,h*.22,h*.84,col,5,0);
  cyl(x,h*.37,z,h*.16,h*.63,col,5,0)
 }
 flush(scene,mat,false)
}
function buildPlain(){
 outerFirs();
 quadFloor(0,-.04,78,560,249,'5f6b39');occluders.push(flush(scene,groundMaterial,false));
 roads();yards();railway();stacks();
 for(let i=0;i<84;i++)tree(r(-65.2,-56.2),0,r(-51,-48.5),r(1.62,2.61),0);
 for(let i=0;i<1380;i++){
  const x=r(-102,102),z=r(-52,-38.4),s=r(.59,2.36);
  tree(x,-.3,z,s,r()<.94?0:1);
  if(P.length>270000)flush(scene,mat,false)
 }
 for(let i=0;i<580;i++){
  const x=r(-96,96),z=r(47,75);
  if(abs(x)>4&&abs(abs(x)-25)>3)tree(x,.1,z,r(.6,1.78),r()<.57?0:1);
  if(P.length>240000)flush()
 }
 for(let i=0;i<985;i++){
  tree(pick([-1,1])*r(73,130),.1,r(-44,35),r(.95,2.28),0);
  if(P.length>250000)flush(scene,mat,false)
 }
 flush()
}
