// Voxel damage for the harbor. The layout and packed model solids are baked
// from the same target meshes used here, in the local frame of each target.
let layout,solids,worker=null,pending=null,jobSerial=0;

const fmt=n=>n.toLocaleString('en-US');
async function loadSolids(){
 const shells=await loadCityShells();let cursor=0;
 const volumes=JSON.parse($('volumes').textContent);
 layout=targets.map(o=>({...volumes[o.id],id:o.id}));
 const raw=Uint8Array.from(atob($('solids').textContent),c=>c.charCodeAt(0));
 solids=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 $('volumes').remove();$('solids').remove();
 if(layout.length!==targets.length)throw Error('Outdated voxel layout');
 for(let o of targets){
  let v=layout[o.id];
  if(v.kind!==o.type||v.offset+v.size[0]*v.size[1]*v.size[2]/8>solids.length)throw Error('Invalid solid '+o.id);
  o.v=v;o.left=v.all;o.voxelMin=V(...v.min);o.step=V(v.pitch,v.pitch/v.scale,v.pitch);
  cursor=voxelMesh(o,shells,cursor);
  o.skin=[];o.g.traverse(m=>{
   if(m.isMesh)o.skin.push({m,original:m.material,depth:m.customDepthMaterial,
    local:o.g.matrixWorld.clone().invert().multiply(m.matrixWorld)})
  });
 }
 if(cursor!==shells.length)throw Error('Incomplete surface data');
 // The worker retains only read-only solids. Every request carries the latest
 // masks for the few affected targets, so a reset never leaves stale worker state.
 try{
  const js='const solve=('+fracture.toString()+');let base;self.onmessage=e=>{const m=e.data;if(m.layout){base=m;return}const results=solve(base.layout,base.solids,m.jobs);self.postMessage({id:m.id,results},results.flatMap(r=>r.mask?[r.mask.buffer,r.faces.buffer,r.patch.buffer,r.fresh.buffer]:[r.faces.buffer]))}';
  const url=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
  worker=new Worker(url);URL.revokeObjectURL(url);
  worker.onmessage=e=>receiveDamage(e.data);
  worker.onerror=e=>{e.preventDefault();localDamage()};
  worker.postMessage({layout,solids})
 }catch{localDamage()}
}
function localDamage(){
 worker?.terminate();worker=null;
 if(pending){
  for(const j of pending.jobs)if(j.mask)j.mask=j.mask.slice();
  resolveDamage({id:pending.id,results:fracture(layout,solids,pending.jobs)})
 }
}
function gridPoint(o,p){
 return o.g.worldToLocal(p.clone()).sub(o.voxelMin).divide(o.step)
}
function worldPoint(o,c){
 return o.g.localToWorld(V(...c).multiply(o.step).add(o.voxelMin))
}
function missing(o,p){
 if(!o.mask)return false;
 const a=gridPoint(o,p),[X,Y,Z]=o.v.size,x=floor(a.x),y=floor(a.y),z=floor(a.z);
 if(x<0||y<0||z<0||x>=X||y>=Y||z>=Z)return false;
 const i=x+(y+z*Y)*X;
 return !!(o.mask[i>>3]&(1<<(i&7)))
}
function maskedMaterial(o,entry,depth){
 const m=depth?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}):entry.original.clone();
 m.side=T.DoubleSide;
 m.onBeforeCompile=shader=>{
  if(!depth)finishVoxelSurface(shader);
  if(!depth)shader.uniforms.scorchZones={value:o.scorchZones};
  Object.assign(shader.uniforms,{excavation:{value:o.tex},objectToGrid:{value:entry.local},lower:{value:o.voxelMin},pitch:{value:o.step}});
  shader.vertexShader='centroid varying vec3 vCell;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCell=position-normal*.03;');
  shader.fragmentShader='centroid varying vec3 vCell; uniform highp sampler3D excavation;uniform vec4 scorchZones[12];\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   ivec3 cell=ivec3(floor(vCell));
   ivec3 addr=ivec3(cell.x>>3,cell.y,cell.z);
   if(all(greaterThanEqual(addr,ivec3(0))) && all(lessThan(addr,textureSize(excavation,0)))){
    int bits=int(texelFetch(excavation,addr,0).r*255.+.5);
    if((bits & (1<<(cell.x&7)))!=0) discard;
   }`)
  if(!depth)shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
    float rim=1000.;
    for(int i=0;i<12;i++){
      vec4 zone=scorchZones[i];
      rim=min(rim,length(floor(vCell)+.5-zone.xyz)-zone.w);
    }
    float charring=1.-smoothstep(.0,8.0,rim+3.*noise);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.011,.007)+diffuseColor.rgb*.055,charring);`);
 };
 m.customProgramCacheKey=()=>depth?'cascade-depth-cut-2':'cascade-cut-2';
 return m
}
const crossMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function releaseCross(o){
 if(!o.cross)return;
 o.cross.removeFromParent();o.cross.geometry.dispose();
 const k=pickables.indexOf(o.cross);if(k>=0)pickables.splice(k,1);
 o.cross=null
}
function crossSection(o,faces){
 releaseCross(o);if(!faces.length)return;
 const [X,Y]=o.v.size,n=faces.length;
 const pos=new Uint16Array(n*12),normal=new Int8Array(n*12),colors=new Uint8Array(n*12);
 const idx=n*4<65535?new Uint16Array(n*6):new Uint32Array(n*6);
 const chalet=o.type==='house'||o.type==='shop';
 const plaster=chalet||o.type==='castle'||o.type==='villa';
 const stoneTint=[118,69,44],woodTint=[89,47,22],steelTint=[41,47,53],beamTint=[55,33,19];
 const plateTint=[71,65,61];
 for(let i=0;i<n;i++){
  let id=floor(faces[i]/6),k=faces[i]%6,axis=k>>1,a=(axis+1)%3,b=(a+1)%3,sign=(k&1)?1:-1;
  let x=id%X,y=floor(id/X)%Y,z=floor(id/(X*Y));
  const f=(o.charred?.61:1)*(.48+.46*((Math.imul(id,2654435761)>>>0)/4294967296));
  const h=y*o.step.y+o.voxelMin.y;
  const roof=chalet?h>o.h-1.75:o.type==='warehouse'?h>5.45:false;
  const tint=roof?(chalet?(y%6?woodTint:beamTint):y%3?steelTint:plateTint):
   (plaster?(chalet&&h%(o.h*.334)<.18?beamTint:stoneTint):steelTint);
  for(let j=0;j<4;j++){
   let t=12*i+3*j;
   pos[t]=x;pos[t+1]=y;pos[t+2]=z;
   if(sign>0)pos[t+axis]++;
   if(j===1||j===2)pos[t+a]++;
   if(sign>0?j>=2:j<2)pos[t+b]++;
   normal[t+axis]=sign*127;
   colors[t]=tint[0]*f;colors[t+1]=tint[1]*f;colors[t+2]=tint[2]*f
  }
  const q=4*i;idx.set([q,q+1,q+2,q+2,q+3,q],i*6)
 }
 const g=new T.BufferGeometry();
 g.setIndex(new T.BufferAttribute(idx,1));
 g.setAttribute('position',new T.BufferAttribute(pos,3));
 g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
 g.setAttribute('color',new T.BufferAttribute(colors,3,true));
 let m=o.cross=new T.Mesh(g,crossMaterial);m.position.copy(o.voxelMin);m.scale.copy(o.step);
 m.userData.tid=o.id;m.userData.cut=true;m.castShadow=m.receiveShadow=true;
 o.g.add(m);m.updateWorldMatrix(true,false);pickables.push(m)
}
function recordScorch(o,cuts){
 if(!o.scorchZones)o.scorchZones=Array.from({length:12},()=>new T.Vector4(0,0,0,-1e4));
 for(const cut of cuts)o.scorchZones.push(o.scorchZones.shift().set(...cut))
}
function carve(o,change,side=0){
 o.left=change.left;o.mask=change.mask;
 if(!o.isReplay)o.liveFaces=change.dead?null:change.faces;
 if(!o.tex){
  const [x,y,z]=o.v.size;
  o.tex=new T.Data3DTexture(o.mask,x>>3,y,z);o.tex.format=T.RedFormat;o.tex.unpackAlignment=1;
  for(let entry of o.skin){
   const m=entry.m;
   m.material=maskedMaterial(o,entry,false);m.customDepthMaterial=maskedMaterial(o,entry,true)
  }
 }else o.tex.image.data=o.mask;
 o.tex.needsUpdate=true;
 crossSection(o,change.faces);
 if(change.dead){ruin(o,side,change.failure);return}
 if(o.type==='stack')o.g.traverse(m=>{if(m.isPoints&&missing(o,o.g.localToWorld(V(0,11.8,0))))m.visible=false});
 if(!o.isReplay&&change.dropped>100)scatter(worldPoint(o,change.detached),o,35);
 renderer.shadowMap.needsUpdate=true
}
function restoreSolids(){
 pending=null;jobSerial++;
 for(const o of targets){
  freeDamage(o);o.left=o.v.all
 }
 clearShards()
}
function freeDamage(o){
  releaseCross(o);
  if(o.tex){
   for(let {m,original,depth} of o.skin){
    m.material.dispose();m.customDepthMaterial.dispose();m.material=original;m.customDepthMaterial=depth
   }
   o.tex.dispose()
  }
  o.mask=o.tex=o.scorchZones=o.liveFaces=null
}
function applyBlasts(f){
 const jobs=[];
 for(let o of targets.filter(o=>!o.dead)){
  if(f.burn&&o!==f.burn.o)continue;
  const cuts=[];
  for(const b of f.bursts){
   if(b.internal&&b.direct!==o)continue;
   const c=b.direct===o&&b.local?b.local.clone().sub(o.voxelMin).divide(o.step):gridPoint(o,b.p),R=b.radius/o.v.pitch,[x,y,z]=o.v.size;
   if(c.x< -R||c.y< -R||c.z< -R||c.x>x+R||c.y>y+R||c.z>z+R)continue;
   cuts.push([c.x,c.y,c.z,R])
  }
  if(cuts.length)jobs.push({id:o.id,left:o.left,mask:o.mask,film:!previewSite&&!ops.drill,cuts})
 }
 f.jobs=jobs;pending={id:++jobSerial,jobs,f};
 if(!jobs.length)return resolveDamage({id:pending.id,results:[]});
 if(worker){try{worker.postMessage({id:pending.id,jobs});return}catch{}}
 localDamage()
}
function resolveDamage({id,results}){
 if(!pending||pending.id!==id)return;
 const f=pending.f;pending=null;
 for(const change of results){
  const o=targets[change.id],count=o.left-change.left;
  f.damage+=count*(o.v.pitch>.07?8:1);
  f.cells+=count;
  if(change.dead){
   f.kills++;f.collapseLifts=streetPulse(V(o.x,.72,o.z),true,true,o.id+leaks*43)
  }else f.collapseLifts=null;
  const job=f.jobs.find(a=>a.id===o.id);
  if(count>0)o.hitCount++;
  if(job.film&&count>0)logWaveDamage(o,f,change,count,job.cuts);
  onStrike(o,f,count);dropMasonry(o,change,f);
  recordScorch(o,job.cuts);
  if(f.burn&&count)o.charred=true;
  carve(o,change,f.side);onDamage(f,o,change,count);
  const nearest=f.bursts.find(b=>b.direct===o)||f.bursts[0];
  scatter(nearest.p,o,change.dead?83:f.burn?5:42)
 }

 finishShot(f)
}
// A single recyclable instanced draw handles the small fragments from all strikes.
const shards=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),640),chips=[],chipPose=new T.Object3D();
shards.frustumCulled=false;shards.count=0;scene.add(shards);
function scatter(p,o,n,team=0){
 const base=o?max(.07,o.y+.11):p.y-1.44;
 for(let i=0;i<n;i++){
  const c=pick(o?[slate,stone,snow,oak,ink,flagColor(o.s)]:[skyColor[team].slice(1),snow,ink,honey]);
  chips.push({p:p.clone(),v:V(r(-6,6),r(1,10),r(-6,6)),base,t:0,size:r(.066,.34),life:r(1.1,3.4),color:col(c),roll:r(-8,8)})
 }
 if(chips.length>640)chips.splice(0,chips.length-640)
}
function clearShards(){chips.length=shards.count=0}
function shiftShards(dt){
 if(!chips.length)return;
 for(let i=chips.length-1;i>=0;i--){
  const c=chips[i];c.t+=dt;
  if(c.t>=c.life){chips.splice(i,1);continue}
  c.v.y-=21*dt;c.p.addScaledVector(c.v,dt);
  if(c.p.y<c.base){c.p.y=c.base;c.v.y=abs(c.v.y)*.24;c.v.x*=.62;c.v.z*=.62;c.roll*=.76}
 }
 for(let i=0;i<chips.length;i++){
  let c=chips[i];chipPose.position.copy(c.p);chipPose.rotation.set(c.roll*c.t,c.t*2,0);
  chipPose.scale.setScalar(c.size*min(1,(c.life-c.t)*2.5));chipPose.updateMatrix();
  shards.setMatrixAt(i,chipPose.matrix);shards.setColorAt(i,c.color)
 }
 shards.count=chips.length;shards.instanceMatrix.needsUpdate=true;
 if(shards.instanceColor)shards.instanceColor.needsUpdate=true
}
