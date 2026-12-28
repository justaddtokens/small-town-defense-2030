// A seamless scalar field shared by the exhaust and the volume renderer.
// Generate once without consuming the city's seeded random stream.
function makeNoise(){
 const n=64,values=new Float32Array(n*n*n);
 let seed=0x754fbf;
 for(const [grid,weight] of [[4,.50],[8,.245],[16,.14],[32,.075],[64,.04]]){
  const cells=new Float32Array(grid*grid*grid);
  for(let i=0;i<cells.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;cells[i]=seed/4294967296
  }
  let offset=0;
  const lo=[],hi=[],alpha=[];
  for(let i=0;i<n;i++){
   const x=i/n*grid;lo.push(floor(x));hi.push((floor(x)+1)%grid);alpha.push(smooth(0,1,x%1))
  }
  for(let z=0;z<n;z++)for(let y=0;y<n;y++){
   const a=(lo[z]*grid+lo[y])*grid,b=(lo[z]*grid+hi[y])*grid;
   const c=(hi[z]*grid+lo[y])*grid,d=(hi[z]*grid+hi[y])*grid;
   for(let x=0;x<n;x++){
    let j=lo[x],k=hi[x],t=alpha[x];
    const p=mix(mix(cells[a+j],cells[a+k],t),mix(cells[b+j],cells[b+k],t),alpha[y]);
    const q=mix(mix(cells[c+j],cells[c+k],t),mix(cells[d+j],cells[d+k],t),alpha[y]);
    values[offset++]+=weight*mix(p,q,alpha[z])
   }
  }
 }
 const tex=new T.Data3DTexture(Uint8Array.from(values,v=>clamp((v-.5)*1.77+.5)*255),n,n,n);
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;
 tex.format=T.RedFormat;tex.unpackAlignment=1;tex.needsUpdate=true;
 return tex
}
const smokeField=makeNoise(),blasts=[],blastPool=[],blastLayer=group(),puffQuad=new T.PlaneGeometry(1,1);
let blastSerial=0;
const volumeVS=`varying vec2 field;
 void main(){field=(uv-.5)*3.28;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const volumeFS=`
precision highp sampler3D;
uniform sampler3D fieldMap;
uniform vec3 offset;
uniform float age;
uniform float steam;
uniform float intensity;
varying vec2 field;
float cloud(vec3 a){return texture(fieldMap,a).r;}
void main(){
 float t=age;
 float f=1.-smoothstep(.09,.61,t);
 float d=length(field);
 float flash=exp(-t*13.);
 float expand=1.-exp(-t*9.8);
 float r=.14+.63*expand+.20*sqrt(t);
 float alpha=0.;
 vec3 sum=vec3(0.);
 float span=1.42*r;
 if(d>1.62)discard;
 float shift=.32+.36*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 float stepZ=span*2./float(STEPS);
 vec3 move=offset+vec3(-.073*t,-t*.21,.083*t);
 vec3 lit=vec3(-.32,.63,.51);
 for(int i=0;i<STEPS;i++){
  vec3 p=vec3(field,span-(float(i)+shift)*stepZ);
  vec3 local=p/r;
  float l=length(local);
  if(l>1.38)continue;
  vec3 sampleAt=local*.41+move;
  float n=cloud(sampleAt);
  float b=cloud(sampleAt.zxy*2.53+vec3(.3,.15*t,.07));
  float fractal=n*.73+b*.27;
  float edge=.757-l+1.28*(fractal-.48);
  if(edge<-.11)continue;
  float fine=cloud(sampleAt.yzx*5.31+offset+vec3(.11,t*.18,.21));
  edge+=.17*(fine-.5);
  float den=smoothstep(-.093,.205,edge)*(1.-smoothstep(1.02,1.38,l));
  float light=clamp(.48+.38*dot(local,lit)+1.55*(n-cloud(sampleAt+lit*.133)),.04,1.);
  vec3 ash=mix(vec3(.013,.014,.02),vec3(.246,.244,.243),light*light);
  ash=mix(ash,vec3(.26,.273,.305),.26*smoothstep(.58,1.9,t)+.16*steam);
  float heat=1.44-1.69*t-.69*l+.94*(b-.49)+.52*(fine-.47)-.74*(n-.48);
  heat*=1.-steam;
  float fire=smoothstep(.03,.32,heat);
  vec3 hot=mix(vec3(.47,.013,.001),vec3(1.8,.168,.002),smoothstep(.03,.5,heat));
  hot=mix(hot,vec3(2.24,.82,.087),smoothstep(.39,.86,heat));
  hot=mix(hot,vec3(2.61,1.97,1.36),smoothstep(.72,1.16,heat));
  vec3 color=mix(ash,hot,fire);
  color+=vec3(.45,.072,.003)*f*(1.-steam)*(.44+.56*light);
  float absorb=1.-exp(-den*stepZ*(10.2-3.1*t));
  sum+=(1.-alpha)*absorb*color;
  alpha+=(1.-alpha)*absorb;
  if(alpha>.982)break;
 }
 float glow=(1.-steam)*alpha*(flash*exp(-d*d*2.2)+f*.19*exp(-d*d*1.98));
 float opacity=alpha*mix(1.,.55,smoothstep(.33,.95,t));
 float a=clamp(opacity+glow,0.,1.)*intensity*(1.-smoothstep(1.16,1.61,d));
 if(a<.002)discard;
 vec3 rgb=(sum*(opacity/max(.001,alpha))+vec3(1.65,.46,.066)*glow)/max(.002,min(1.,opacity+glow));
 gl_FragColor=vec4(rgb,a);
 #include <colorspace_fragment>
}`;
function newVolume(small){
 const uniforms={fieldMap:{value:smokeField},offset:{value:V()},age:{value:0},steam:{value:0},intensity:{value:1}};
 const lite=new URLSearchParams(location.search).has('lite');
 const mat=new T.ShaderMaterial({uniforms,defines:{STEPS:lite?(small?9:15):(small?14:25)},vertexShader:volumeVS,fragmentShader:volumeFS,
   transparent:true,depthTest:true,depthWrite:false,side:T.FrontSide});
 const mesh=new T.Mesh(puffQuad,mat);
 mesh.frustumCulled=false;mesh.renderOrder=2;blastLayer.add(mesh);
 return {mesh,uniforms,small}
}
function burst(p,radius,kind='sky',origin=null){
 const id=++blastSerial,steam=kind==='launch',air=kind==='sky',ground=kind==='ground';
 const life=steam?1.07:air?2.35:ground?1.85:1.09;
 const b={origin,p:{x:p.x,y:p.y},r:radius,kind,id,birth:battleTime,life,steam,air,ground,
  direction:hash2(id,57),embers:[]};
 if(!steam){
  const count=air?35:ground?32:10;
  for(let j=0;j<count;j++){
   const a=tau*hash2(id,j),s=.46+hash2(id+1,j)*1.24;
   b.embers.push({dx:cos(a)*s,dy:sin(a)*s*.89,v:.34+.76*hash2(id+2,j),w:.049+.103*hash2(id+3,j)})
  }
 }
 if(blasts.length>=54)blasts.splice(max(0,blasts.findIndex(s=>!s.air)),1);
 blasts.push(b)
}
function clearBursts(){blasts.length=blastSerial=0}
function ageBursts(){
 for(let i=blasts.length-1;i>=0;i--)if(battleTime-blasts[i].birth>blasts[i].life)blasts.splice(i,1)
}
function drawBursts(){
 if(recap)return drawRecapBlasts();
 blastLayer.visible=!inspect||!!previewSite;
 if(!blastLayer.visible)return;
 for(let item of blastPool)item.mesh.visible=false;
 for(const b of blasts){
  const small=!b.air;
  let obj=blastPool.find(q=>!q.mesh.visible&&q.small===small);
  if(!obj){obj=newVolume(small);blastPool.push(obj)}
  const {mesh,uniforms}=obj,t=battleTime-b.birth,s=t/b.life;
  const age=b.steam?s*1.61+.12:b.air?t:b.ground?t:t*1.37;
  mesh.visible=true;
  uniforms.age.value=age;uniforms.steam.value=+b.steam;
  uniforms.intensity.value=(1-smooth(.23,.998,s))*(b.steam?.78:b.air?1:b.ground?1:.91);
  uniforms.offset.value.set(hash2(b.id,11),hash2(b.id,12),hash2(b.id,13));
  const drift=b.r*(b.ground?.12:.24+.12*b.direction)*t;
  const elev=b.r*(b.steam?.61:.33)*t;
  if(previewSite&&b.origin){
   mesh.position.copy(b.origin).addScaledVector(V(0,0,1).applyQuaternion(cam.quaternion),1.74);
   mesh.position.x+=drift*.55;mesh.position.y+=elev*.74;
   mesh.quaternion.copy(cam.quaternion);mesh.scale.setScalar(min(22,b.r*2.41));
   continue
  }
  const px=b.p.x+drift,py=b.p.y-elev;
  // Place clouds slightly toward the camera to clear the roof and launcher.
  const depth=orbitDist-clamp((py-1)*1.84,0,71)-9;
  screenAtDepth(px,py,depth,mesh.position);
  mesh.quaternion.copy(cam.quaternion);mesh.scale.setScalar(b.r*3.28*depth/orbitDist*skyScale)
 }
}
function drawEmbers(){
 ctx.save();ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
 for(const b of blasts){
  if(b.steam)continue;
  const t=battleTime-b.birth,fall=b.ground?3.1:1.74;
  if(t>1.1)continue;
  const hot=1-smooth(.01,.32,t),x=b.p.x,y=b.p.y;
  if(b.ground&&t<.56){
   ctx.save();ctx.translate(x,y);ctx.scale(1,.32);
   const ring=b.r*(.12+1.57*(1-Math.exp(-5.6*t)));
   ctx.globalAlpha=.68*(1-smooth(.03,.5,t));circle(0,0,ring,'#ffedc7',.13+.47*t);
   halo(0,0,b.r*1.86,'#ff8827','cc');ctx.restore()
  }
  if(b.air&&t<.66){
   ctx.globalAlpha=.17*(1-smooth(.14,.66,t));
   halo(x+b.r*t*.3,y-b.r*t*.33,b.r*1.82,'#ff8c30','e9')
  }
  if(hot>0){
   ctx.globalAlpha=hot*.64;
   halo(x,y,b.r*(.95+2.41*t),'#ff751b','c9');
   if(b.air){ctx.save();ctx.translate(x,y);ctx.scale(1,.099);halo(0,0,b.r*2.05,'#ffe2a1','b6');ctx.restore()}
  }
  for(let p of b.embers){
   if(t>=p.v)continue;
   const h=t/p.v,L=b.r*(1.14-Math.exp(-t*5.7)),old=max(0,t-.058),l=b.r*(1.14-Math.exp(-old*5.7));
   const a={x:x+l*p.dx,y:y+l*p.dy+b.r*old*old*fall},c={x:x+L*p.dx,y:y+L*p.dy+b.r*t*t*fall};
   ctx.globalAlpha=1-h*h;
   line(a,c,'#ff6c0c',p.w);
   line({x:mix(a.x,c.x,.48),y:mix(a.y,c.y,.48)},c,'#ffedb0',p.w*.48)
  }
 }
 ctx.restore()
}
