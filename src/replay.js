// Temporary models and particles for the town-wide wave replay.
function cloneForReplay(o){
 const g=o.g.clone(true),skin=[],extra=[];
 g.traverse(m=>{
  if(m.userData.cut){extra.push(m);return}
  if(!m.isMesh)return;
  let original=o.skin[skin.length];
  m.material=original.original;m.customDepthMaterial=original.depth;
  skin.push({...original,m})
 });
 for(let m of extra)m.removeFromParent();
 const copy={...o,g,skin,charred:false,scorchZones:null,mask:null,cross:null,tex:null,left:o.v.all,isReplay:true};
 g.visible=true;g.scale.y=o.startScale;copy.dead=false;copy.rubble=null;
 o.g.visible=false;if(o.rubble)o.rubble.visible=false;scene.add(g);
 return copy
}
const matChips=new T.MeshLambertMaterial(),stageChip=new T.Object3D();
function fxMat(c){
 if(!fxMats.has(c))fxMats.set(c,new T.MeshBasicMaterial({color:'#'+c}));
 return fxMats.get(c)
}

function hitEffects(R,o,{p,kind,heavy},audible=true){
   const tint=o.type==='warehouse'?(o.s>0?'c9201e':'1555be'):oak;
   for(let i=0;i<(kind==="fire"?9:198);i++){
    const a=r(0,tau),u=V(cos(a),0,sin(a)),b=r(.17,1.16);
    R.fragments.push({floorY:o.y+.099,age:0,p:p.clone().addScaledVector(u,b),v:u.multiplyScalar(r(.7,6.3)).add(V(0,r(-1,6),0)),
     size:r(.048,.171),spin:r(-12,12),c:col(pick([tint,tint,tint,slate,ink,stone,oak,snow]))})
   }
   for(let j=0;j<(kind==="fire"?6:22);j++){
    const hot=j<11,m=new T.Mesh(ball,fxMat(hot?pick(['ff9836','ffdb83','ff6528']):pick(['8b7765','786459','575157'])));
    m.position.copy(p);m.scale.setScalar(.04);R.fx.add(m);
    R.flashes.push({m,v:V(r(-3.41,3.41),r(.71,4.3),r(-3.41,3.41)),age:0,life:hot?.23:r(.39,.83),size:r(.53,1.27)})
   }
   if(kind!=="fire"&&audible&&sound){mixer.impact({end:p,kind,family:{blast:heavy}});mixer.sample('metal',p,.56,.97,.09);mixer.sample('glass',p,.44,.87,.21)}
}
function stepFragments(R,dt){
 if(R.fragments.length>720)R.fragments.splice(0,R.fragments.length-720);
 let i=0;
 for(let s of R.fragments){
  s.age+=dt;s.v.y-=19*dt;s.p.addScaledVector(s.v,dt);
  if(s.p.y<s.floorY){s.p.y=s.floorY;s.v.y=abs(s.v.y)*.27;s.v.x*=.73;s.v.z*=.73;s.spin*=.71}
  stageChip.position.copy(s.p);stageChip.rotation.set(s.age*s.spin,s.age*4.2,0);
  stageChip.scale.setScalar(s.size*clamp((3-s.age)*2));stageChip.updateMatrix();
  R.cloud.setMatrixAt(i,stageChip.matrix);R.cloud.setColorAt(i++,s.c)
 }
 R.fragments=R.fragments.filter(s=>s.age<3);
 R.cloud.count=i;R.cloud.instanceMatrix.needsUpdate=true;if(R.cloud.instanceColor)R.cloud.instanceColor.needsUpdate=true;
 for(let f of R.flashes){
  f.age+=dt;f.m.position.addScaledVector(f.v,dt);f.m.scale.setScalar(f.size*clamp(1-f.age/f.life));
  if(f.age>=f.life)f.m.removeFromParent()
 }
 R.flashes=R.flashes.filter(f=>f.age<f.life);
}
