// Surface quads were merged only across coplanar, same-color occupied cells.
// The packed occupancy remains authoritative for cuts and support checks.
async function loadCityShells(){
 const data=$('cityFaces'),bytes=Uint8Array.from(atob(data.textContent),c=>c.charCodeAt(0));
 data.remove();
 return new Uint16Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
const voxelPaint=mat.clone();
function finishVoxelSurface(shader){
 shader.vertexShader='varying vec3 vGrid; varying vec3 vAxis;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGrid=position-normal*.002; vAxis=abs(normal);');
 shader.fragmentShader='varying vec3 vGrid; varying vec3 vAxis;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 gridCell=floor(vGrid);
  vec3 f=fract(vGrid);
  vec3 edge=min(f,1.-f)+vAxis;
  float border=min(edge.x,min(edge.y,edge.z));
  float fade=1.-smoothstep(.28,.96,length(fwidth(vGrid)));
  float noise=fract(dot(fract(gridCell*.1513),vec3(27.17,5.109,11.735)));
  float painted=smoothstep(.13,.42,max(diffuseColor.r,diffuseColor.b)-diffuseColor.g);
  diffuseColor.rgb *= 1.-.1*painted;
  // Staggered courses on masonry, fine aggregate on flat roofs.
  if(diffuseColor.r>diffuseColor.g*1.64 && diffuseColor.r<.54 && vAxis.y<.5){
   vec2 blockUV=vec2(vGrid.x+vGrid.z,vGrid.y)*vec2(.19,.41);
   blockUV.x+=mod(floor(blockUV.y),2.)*.5;
   vec2 joint=abs(fract(blockUV)-.5);
   float seam=smoothstep(.39,.485,max(joint.x,joint.y));
   float grain=fract(sin(dot(floor(blockUV),vec2(12.91,4.731)))*138.33);
   diffuseColor.rgb*=.89+.19*grain+.28*seam*(1.-smoothstep(.3,2.,length(fwidth(blockUV))));
  }else if(vAxis.y>.5) diffuseColor.rgb*=.91+.16*noise;
  diffuseColor.rgb *= 1.+fade*(.08*(noise-.5)-.13*(1.-smoothstep(0.,.072,border)));
 `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  if(diffuseColor.r>.57&&diffuseColor.g>.22&&diffuseColor.b<.225&&diffuseColor.g>diffuseColor.b*2.7)
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.85,.57,.15);
 `)
}
voxelPaint.onBeforeCompile=finishVoxelSurface;
voxelPaint.customProgramCacheKey=()=> 'ridgeline-paint-v1';
function voxelMesh(o,stream,pos){
 const template=stream[pos],n=stream[pos+2]+65536*stream[pos+3];pos+=4;
 if(template!==o.template||!n)throw Error('Unexpected voxel surface '+template);
 const g=new T.BufferGeometry(),p=new Uint16Array(n*12),norm=new Int8Array(n*12);
 const rgb=new Uint8Array(n*12),idx=n<=16383?new Uint16Array(n*6):new Uint32Array(n*6);
 const ramp=Uint8Array.from({length:256},(_,i)=>Math.round(Math.pow(i/255,2.2)*255));
 for(let i=0;i<n;i++){
  const l=stream[pos++],u=stream[pos++],v=stream[pos++],w=stream[pos++],h=stream[pos++];
  const meta=stream[pos++],gb=stream[pos++],d=(meta&255)>>1,s=meta&1,a=(d+1)%3,b=(d+2)%3;
  const r=ramp[meta>>8],green=ramp[gb>>8],blue=ramp[gb&255];
  for(let j=0;j<4;j++){
   const k=i*12+j*3;
   p[k+d]=l;p[k+a]=u+(j===1||j===2?w:0);p[k+b]=v+((s?j>=2:j<2)?h:0);
   norm[k+d]=s?1:-1;
   rgb[k]=r;rgb[k+1]=green;rgb[k+2]=blue
  }
  const k=i*6,t=i*4;
  idx[k]=idx[k+3]=t;idx[k+1]=t+1;idx[k+2]=idx[k+4]=t+2;idx[k+5]=t+3
 }
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(norm,3));
 g.setAttribute('color',new T.BufferAttribute(rgb,3,true));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
 const old=[];o.g.traverse(m=>{if(m.isMesh)old.push(m)});
 for(const m of old){
  const j=pickables.indexOf(m);if(j>=0)pickables.splice(j,1);
  m.removeFromParent();m.geometry.dispose()
 }
 const m=new T.Mesh(g,voxelPaint);
 m.userData.tid=o.id;m.userData.voxels=true;m.castShadow=m.receiveShadow=true;
 m.position.copy(o.voxelMin);m.scale.copy(o.step);o.g.add(m);o.g.updateWorldMatrix(true,true);
 pickables.push(m);
 return pos
}
