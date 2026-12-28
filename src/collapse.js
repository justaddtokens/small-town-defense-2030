// Split the actual merged voxel quads at storey boundaries. Keep grid coordinates
// for the cut-mask shader, so existing holes travel with the falling floors.
function splitStoreys(o){
 const skin=o.skin[0].m,g=skin.geometry,src=g.attributes;
 const pos=src.position.array,normal=src.normal.array,color=src.color.array;
 const pitch=o.step.y,step=o.v.slab||3.2;
 const count=o.v.floors||Math.ceil(o.h/step);
 const levels=Array.from({length:count},(_,i)=>({a:round(i*step/pitch),b:i+1===count?o.v.size[1]:round((i+1)*step/pitch),p:[],c:[],n:[],ix:[]}));
 for(let k=0;k<pos.length;k+=12){
  const lo=min(pos[k+1],pos[k+4],pos[k+7],pos[k+10]),hi=max(pos[k+1],pos[k+4],pos[k+7],pos[k+10]);
  const middle=lo-normal[k+1]*.05;
  for(const l of levels){
   if(lo===hi?middle<l.a||middle>=l.b:hi<=l.a||lo>=l.b)continue;
   const j=l.p.length/3;l.ix.push(j,j+1,j+2,j+2,j+3,j);
   for(let v=k;v<k+12;v+=3){
    l.p.push(pos[v],clamp(pos[v+1],l.a,l.b),pos[v+2]);
    l.n.push(normal[v],normal[v+1],normal[v+2]);l.c.push(color[v],color[v+1],color[v+2])
   }
  }
 }
 const parts=[];
 for(const l of levels){
  if(!l.ix.length)continue;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Uint16Array(l.p),3));
  geo.setAttribute('normal',new T.BufferAttribute(new Int8Array(l.n),3));
  geo.setAttribute('color',new T.BufferAttribute(new Uint8Array(l.c),3,true));
  geo.setIndex(l.ix);parts.push({geo,base:l.a*pitch})
 }
 return parts
}
function startFall(o,side,world,failure=-1){
 const original=targets[o.id];
 const slices=original.storeys??(original.storeys=splitStoreys(original));
 const root=group();root.position.set(o.x,o.y,o.z);o.g.visible=false;
 // The first failed storey gives way in place. The unsupported floors above
 // it fall, crushing each lower level as the leading deck reaches its top.
 const broken=clamp(failure,0,slices.length-1);
 const dropFrom=slices[broken+1]?.base??o.h;
 const floors=slices.map(({geo,base},i)=>{
  const pivot=group(root),piece=new T.Mesh(geo,o.skin[0].m.material);
  piece.scale.copy(o.step);piece.position.copy(o.voxelMin);piece.position.y-=base;
  piece.receiveShadow=true;pivot.add(piece);pivot.position.y=base;
  const lean=side*.52+hash2(i+o.id,19)-.5;
  const crushed=i<=broken;
  const delay=crushed?Math.sqrt(2*max(0,dropFrom-(slices[i+1]?.base??o.h))/9.81):.043*(i-broken-1);
  return {pivot,base,crushed,delay,lean,spin:hash2(i,o.id)-.5,landed:false}
 });
 dustBurst(world,V(o.x,o.y+slices[broken].base+.5,o.z),o.w*.68,13);
 if(sound&&mixer.permitted('collapse',.23)){
  const p=V(o.x,o.h*.4,o.z);
  mixer.sample('stone',p,.91,.57,.03,{echo:true});mixer.sample('metal',p,.53,.48,.31);
  mixer.sample('thud',p,.78,.57,.52)
 }
 return {o,root,floors,age:0}
}
function stepFall(f,dt,world){
 f.age+=dt;
 let left=0;
 for(const [i,l] of f.floors.entries()){
  const t=f.age-l.delay;
  if(l.landed)continue;
  if(t<=0){left++;continue}
  // Free fall down to the accumulated rubble. The floor disintegrates on impact.
  const base=l.crushed?l.base:.11*i,y=l.crushed?base:l.base-.5*9.81*t*t;
  l.pivot.position.set(l.lean*t*.94,y,l.spin*t*.86);
  l.pivot.rotation.set(l.spin*t*.24,l.spin*t*.15,-l.lean*t*.22);
  if(y>base){left++;continue}
  l.landed=true;l.pivot.visible=false;
  const o=f.o,p=V(o.x+l.lean*t,o.y+base,o.z+l.spin*t);
  if(i%2===0||i+1===f.floors.length)dustBurst(world,p,min(9,o.w*.56+t*1.35),7);
  if(!o.isReplay&&i%2===0){
   scatter(p,o,23);
   if(i>1&&i+2>=f.floors.length)tremor()
  }
  if(sound&&i>1&&mixer.permitted('slab',.17))mixer.sample('thud',p,.5,.64+.09*l.spin);
  if(i===0&&targets[o.id].rubble)targets[o.id].rubble.visible=true
 }
 if(left)return false;
 f.root.removeFromParent();renderer.shadowMap.needsUpdate=true;return true
}
// Billowing, depth-tested concrete dust. Share one batch for all active sites.
const dustMat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{plume:{value:smokeField}},
 vertexShader:`varying vec2 st;varying vec3 data;
 void main(){
  st=uv*2.-1.;data=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
 fragmentShader:`uniform highp sampler3D plume;varying vec2 st;varying vec3 data;
 void main(){
  vec3 p=vec3(st*.38+data.y, data.z*.23+data.y);
  float n=.73*texture(plume,p).r+.27*texture(plume,p*2.71).r;
  float edge=length(st)+(.5-n)*.66;
  float a=(1.-smoothstep(.31,.99,edge))*data.x;
  if(a<.01)discard;
  vec3 c=mix(vec3(.105,.09,.086),vec3(.62,.48,.35),clamp(n+st.y*.29,0.,1.));
  gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
 }`
});
const dustBillboards=new T.InstancedMesh(new T.PlaneGeometry(1,1),dustMat,192);
dustBillboards.frustumCulled=false;dustBillboards.count=0;dustBillboards.renderOrder=3;
dustBillboards.setColorAt(0,new T.Color());scene.add(dustBillboards);
function dustBurst(world,p,radius,count){
 const list=world.dust;
 for(let j=0;j<count;j++){
  const a=2.4*j+p.x,b=hash2(j,round(p.z*100));
  const r=radius*(.62+.72*b);
  list.push({x:p.x,y:p.y,z:p.z,t:0,b,r,dx:cos(a)*r,dz:sin(a)*r,life:1.14+.94*b})
 }
 if(list.length>192)list.splice(0,list.length-192)
}
const ashPose=new T.Object3D(),ashParam=new T.Color();
function drawDust(){
 const list=(recap?.traffic||traffic).dust;
 let i=0;
 for(const d of list){
  const k=d.t/d.life,l=1-Math.exp(-4.8*k),size=d.r*(.36+1.09*l);
  ashPose.position.set(d.x+d.dx*l,d.y+size*(.12+k*.38),d.z+d.dz*l);
  ashPose.quaternion.copy(cam.quaternion);
  ashPose.scale.set(size,size*(.61+.23*d.b),1);ashPose.updateMatrix();
  dustBillboards.setMatrixAt(i,ashPose.matrix);
  dustBillboards.setColorAt(i++,ashParam.setRGB(.76*(1-smooth(.14,1,k)),d.b,k))
 }
 dustBillboards.count=i;dustBillboards.instanceMatrix.needsUpdate=true;dustBillboards.instanceColor.needsUpdate=true
}
