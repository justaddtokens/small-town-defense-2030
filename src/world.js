import * as T from 'three';
const $=s=>document.getElementById(s), V=(...a)=>new T.Vector3(...a), PI=Math.PI, tau=PI*2;
const {sin,cos,abs,min,max,hypot,sqrt,floor,round,pow,atan2}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,f)=>a+(b-a)*f, smooth=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
let seed=4721;function r(a=0,b=1){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return mix(a,b,seed/4294967296)}
const pick=a=>a[floor(r(0,a.length))], scene=new T.Scene(),cam=new T.PerspectiveCamera(19,1,1,650);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('test')});
renderer.setPixelRatio(min(devicePixelRatio,1.5));document.body.prepend(renderer.domElement);const canvas=renderer.domElement;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const sun=new T.DirectionalLight(0xffefd6,3.24);sun.position.set(-77,91,53);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-85,right:85,top:78,bottom:-78,near:5,far:245});sun.shadow.mapSize.setScalar(min(4096,renderer.capabilities.maxTextureSize));sun.shadow.normalBias=.015;sun.shadow.bias=-.000365;
scene.add(sun,new T.HemisphereLight(0xd8edff,0xffe7dc,1.43));const rim=new T.DirectionalLight(0xffeccd,.68);rim.position.set(10,8,-35);scene.add(rim);
const colorCache=new Map();function col(c){if(typeof c!=='string')return c;if(!colorCache.has(c))colorCache.set(c,new T.Color('#'+c));return colorCache.get(c)}
const paint=(c,k)=>col(c).clone().multiplyScalar(k);
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
// Terrain contact shading for architecture, rocks and foliage.
const groundMaterial=mat.clone(),shade=new Uint8Array(768*768).fill(255);
const shadeTex=new T.DataTexture(shade,768,768,T.RedFormat);shadeTex.magFilter=shadeTex.minFilter=T.LinearFilter;
function contact(x,z,u,v,amount){
 let a=(x+80)*4.8,b=(z+80)*4.8,w=(u+1.45)*4.8,d=(v+1.45)*4.8;
 for(let i=max(0,floor(a-w));i<=min(767,a+w);i++)for(let j=max(0,floor(b-d));j<=min(767,b+d);j++){
 let q=max(0,abs(i-a)-max(0,u-.62)*4.8),t=max(0,abs(j-b)-max(0,v-.62)*4.8);
 let k=1-smooth(0,10,hypot(q,t));shade[j*768+i]=min(shade[j*768+i],255*(1-k*amount))}
}
groundMaterial.onBeforeCompile=s=>{
 s.uniforms.shadeTex={value:shadeTex};s.vertexShader='varying vec3 gWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gWorld=position;');
 s.fragmentShader='varying vec3 gWorld; uniform sampler2D shadeTex;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float mask=texture2D(shadeTex,(gWorld.xz+80.)/160.).r;
 float grain=fract(sin(dot(floor(gWorld.xz*10.+gWorld.y*5.),vec2(12.9898,78.233)))*43758.5453);
 diffuseColor.rgb*=mask*(.89+.18*grain);
 `)};
const shiny=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:38,specular:0x32333c});
const unlit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const group=(to=scene)=>{let g=new T.Group();to.add(g);return g};
const stone='89929c',slate='47505c',ink='263344',dark='172434',snow='fff6de',white='fffdf2',oak='8e492d',pine='ce7836',honey='f6b84f',pane='ffbd4e',leaf='6da038',grass='90bb43';
const red='e62829',blue='1766dc',flagColor=s=>s===1?red:blue,trim=s=>s>0?'a32223':'204387',tile=s=>pick(['a43125','0a828f','20649b','d9552d','307e7f','a64331','3272b7','b3392c','e58634']);
const targets=[],pickables=[],occluders=[],blocks=[],spinners=[];
let P=[],C=[];function flush(parent=scene,material=mat,shadow=true){
 if(!P.length)return;
 let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(P,3));geom.setAttribute('color',new T.Float32BufferAttribute(C,3));geom.computeVertexNormals();geom.computeBoundingSphere();P=[];C=[];
 let obj=new T.Mesh(geom,material);obj.castShadow=shadow;obj.receiveShadow=true;parent.add(obj);return obj;
}
function tri(a,b,c,t,t2=t,t3=t){P.push(...a,...b,...c);for(let k of [t,t2,t3]){let x=col(k);C.push(x.r,x.g,x.b)}}
function q(a,b,c,d,t,h=t,j=t,k=t){tri(a,b,c,t,h,j);tri(c,d,a,j,k,t)}
function prism(origin,i,j,k,c){
 const v=(a,b,d)=>[origin[0]+a*i[0]+b*j[0]+d*k[0],origin[1]+a*i[1]+b*j[1]+d*k[1],origin[2]+a*i[2]+b*j[2]+d*k[2]];
 const A=v(-1,-1,-1),B=v(1,-1,-1),D=v(-1,-1,1),F=v(1,-1,1),a=v(-1,1,-1),b=v(1,1,-1),d=v(-1,1,1),f=v(1,1,1);
 q(a,d,f,b,c);q(A,B,F,D,c);q(A,a,b,B,c);q(D,F,f,d,c);q(A,D,d,a,c);q(B,b,f,F,c);
}
function box(x,y,z,w,h,d,c,ang=0){let a=cos(ang)*.5,b=sin(ang)*.5;prism([x,y,z],[w*a,0,-w*b],[0,h*.5,0],[d*b,0,d*a],c)}
function bar(a,b,w,c,d=w){
 let A=V(...a),B=V(...b),v=B.clone().sub(A).multiplyScalar(.5),u=V().crossVectors(v,Math.abs(v.y)>v.length()*.997?V(0,0,1):V(0,1,0)).normalize(),k=V().crossVectors(u,v).normalize();
 prism(A.add(v).toArray(),u.multiplyScalar(w*.5).toArray(),v.toArray(),k.multiplyScalar(d*.5).toArray(),c)
}
function cyl(x,y,z,R,h,c,n=10,top=R,cap=true){
 let pt=(i,w,l)=>[x+sin(i*tau/n)*w,l,z+cos(i*tau/n)*w];
 for(let i=0;i<n;i++){let a=pt(i,R,y),b=pt(i+1,R,y),e=pt(i+1,top,y+h),d=pt(i,top,y+h);if(top===0)tri(a,b,d,c);else q(a,b,e,d,c);if(top&&cap)tri(d,e,[x,y+h,z],c)}
}
const ico=new T.DodecahedronGeometry(1,0).attributes.position;
function lump(x,y,z,w,h,d,c,det=0){
 let n=det?ico:rockGeo;
 let u=r(-.42,.42),a=cos(u),b=sin(u);
 for(let i=0;i<n.count;i+=3){
 const p=k=>{let X=n.getX(k)*w,Z=n.getZ(k)*d;return [x+X*a-Z*b,y+n.getY(k)*h+.12*X,z+Z*a+X*b]};
 tri(p(i),p(i+1),p(i+2),paint(c,r(.86,1.1)))
 }}
const rockGeo=new T.IcosahedronGeometry(1,0).attributes.position;
function quadFloor(x,y,z,w,d,c){q([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],c)}
function fence(x1,z1,x2,z2,y,n=4,c=oak){
 let path=[];for(let i=0;i<=n;i++){let x=mix(x1,x2,i/n),z=mix(z1,z2,i/n),h=typeof y==='number'?y:y(x,z);path.push([x,h,z]);box(x,h+.5,z,.138,1.1,.138,c)}
 for(let i=0;i<n;i++)for(let dy of [.4,.86])bar(path[i].map((k,j)=>k+(j===1?dy:0)),path[i+1].map((k,j)=>k+(j===1?dy:0)),.093,c)
}
function lamp(x,y,z){cyl(x,y,z,.115,2.2,ink,6,.055);cyl(x,y,z,.18,.37,slate,8,.13);cyl(x,y+2.18,z,.167,.46,'ffcd59',6,.235);cyl(x,y+2.64,z,.34,.23,ink,6,.05)}
function anchor(g,s,u,z,y,ang=0){g.position.set(s*u,y,z);g.rotation.y=ang*s;return g}
function target(s,u,z,y,name,type,w,d,h,hp,ang=0){
 let g=anchor(group(),s,u,z,y,ang),o={s,u,x:s*u,z,y,h,w,d,name,type,g,id:targets.length,dead:false,angle:ang*s};
 g.name=name;targets.push(o);g.userData.target=o.id;
 blocks.push(o);return o
}
function finish(o){o.g.traverse(m=>{if(m.isMesh){m.userData.tid=o.id;pickables.push(m)}});return o}
function hash2(x,y){let j=Math.imul(x,374761393)+Math.imul(y,668265263);j=Math.imul(j^(j>>>13),1274126177);return ((j^(j>>>16))>>>0)/4294967295}
function terrainNoise(x,y){
 let i=floor(x),j=floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
 return mix(mix(hash2(i,j),hash2(i+1,j),u),mix(hash2(i,j+1),hash2(i+1,j+1),u),v)
}
const clock={value:0},mistScale={value:1};
function tree(x,y,z,k,type){
 // Broken tips and shaped branch tiers give each fir a distinct edge.
 const c=type===0?pick(['0a3625','113c26','17492b','09412e','335e28','265733']):pick(['bf621a','ae431e','ea9f28','d89627','77802f','926e32','9e3525','e29c22']);
 cyl(x,y-.39,z,.092*k,k*1.45,'68462d',5,.058*k);
 if(type===0){
 let lean=r(-.094,.094),scale=r(.83,1.146);
 for(let j=0;j<7;j++){
 let rr=(.803-j*.097)*k*scale,h=y+(.316+j*.386)*k;
 let tip=[x+lean*k*(j+1)/7,h+(1.368-.096*j)*k,z+.019*j*k];
 let bottom=paint(c,.43+j*.114),top=paint(c,1.06+j*.183);
 let v=[];for(let a=0;a<11;a++){let u=a*tau/11+j*.52,b=rr*r(.72,1.135);v.push([x+b*cos(u)+lean*k*j/7,h+r(-.125,.26)*k,z+b*sin(u)])}
 for(let i=0;i<v.length;i++)tri(v[i],v[(i+1)%v.length],tip,bottom,paint(bottom,r(.72,1.32)),top)
 }}
 else{
 for(let j=0;j<8;j++){
 let a=j*2.399,dx=cos(a)*.71*k,dz=sin(a)*.71*k,h=y+(1.38+j*.126)*k;
 if(j<5)bar([x,y+.71*k,z],[x+dx,h,z+dz],.094*k,'60412b');
 let color=paint(c,.67+j*.086);
 lump(x+dx,h,z+dz,k*.67,k*.64,k*.63,color);
 for(let m=0;m<2;m++)lump(x+dx+r(-.43,.43)*k,h+r(.14,.67)*k,z+dz+r(-.47,.47)*k,.363*k,.367*k,.35*k,paint(color,r(.94,1.43)))
 }
 lump(x,y+2.4*k,z,.734*k,.69*k,.653*k,paint(c,1.43),1)
 }
}
function crate(x,y,z,k){
 box(x,y+k*.5,z,k,k,k,pick(['c5762d','dd903e','ecaa58']));
 for(let a of [-1,1]){
 box(x,y+k*.5,z+.5*k,.986*k,.088*k,.076*k,'f7c575',0);
 box(x+a*k*.432,y+k*.5,z+.505*k,.116*k,k,.057*k,honey);
 box(x,y+k*(.5+a*.435),z+.525*k,k,.116*k,.068*k,'ffe097')}
 bar([x-k*.403,y+.108*k,z+k*.542],[x+k*.403,y+.882*k,z+k*.542],.087*k,'ffe6a1')
}
const panorama=new Image();
async function make(){
 panorama.src='data:image/png;base64,'+$('horizon').textContent;
 await panorama.decode();$('horizon').remove();
 const models=JSON.parse($('volumes').textContent);
 for(const m of models){
  const o=target(Math.sign(m.x)||1,abs(m.x),m.z,.18,m.name,m.kind,m.w,m.d,m.h,1);
  o.template=m.template;lotMap.set(o.template,o)
 }
 buildPlain();
 for(const o of blocks)contact(o.x,o.z,o.w*.5,o.d*.5,.63);
 shadeTex.needsUpdate=true;scene.updateMatrixWorld(true)
}
const viewY=6.6, viewAngle=.368, orbitDist=244;
let yaw=0,el=viewAngle,zoom=1,focus=V(0,viewY,0),to=focus.clone(),range=160,winner=-1;
// Paired depth samples shade creases without darkening a continuous incline.
// The plain forward pass remains available for devices with limited framebuffer support.
let beauty;
function prepareFrame(){
 if(renderer.capabilities.maxSamples<4||new URLSearchParams(location.search).has('lite'))return;
 const target=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),colorSpace:T.SRGBColorSpace});
 const composite=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const shader=new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{albedo:{value:target.texture},depthMap:{value:target.depthTexture},pixel:{value:new T.Vector2()},pixelSize:{value:1}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D albedo,depthMap;uniform vec2 pixel;uniform float pixelSize;varying vec2 v;
 float depth(vec2 uv){return 650./(650.-649.*texture2D(depthMap,uv).x);}
 float side(float z,vec2 off,float r){
 float dz=z-depth(v+off);
 return clamp(dz/r,-1.,1.)*(1.-smoothstep(2.8,7.,abs(dz)/r));}
 void main(){
 vec4 c=texture2D(albedo,v);
 float z=depth(v);
 if(z<530.&&c.a>.01){
 float cavity=0.;
 vec2 axis=vec2(.793,.609);
 for(int i=0;i<9;i++){
 float k=float(i);
 float rad=1.65+k*k*.21;
 float reach=max(.101,rad*pixelSize*z/244.);
 vec2 off=axis*pixel*rad;
 float pair=side(z,off,reach)+side(z,-off,reach);
 cavity+=clamp(pair-.063,-.163,1.43);
 axis=mat2(.3624,.932,-.932,.3624)*axis;
 }
 float value=clamp(cavity/9.,-.12,.88);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))));
 c.rgb*=vec3(1.026)-vec3(.951,.921,.838)*value+.044*(grain-.5);
 c.rgb=mix(c.rgb,vec3(.369,.524,.671),smoothstep(293.,362.,z)*.13);
 }
 gl_FragColor=c;
 #include <colorspace_fragment>
 }`});
 composite.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
 beauty={target,composite,lens,shader};
}
prepareFrame();
function size(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h);
 if(beauty){let {target,shader}=beauty;target.setSize(canvas.width,canvas.height);beauty.checked=false;
 shader.uniforms.pixel.value.set(1/canvas.width,1/canvas.height)}
 range=max(143,81.5*w/h);camera()}
function camera(){
 let span=range/zoom;cam.aspect=innerWidth/innerHeight;cam.fov=360/PI*Math.atan(span/(2*orbitDist*cam.aspect));
 cam.position.copy(focus).add(V(sin(yaw)*cos(el),sin(el),cos(yaw)*cos(el)).multiplyScalar(orbitDist));cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function render(t){
 clock.value=t;
 for(let fn of spinners)fn(t);
 camera();
 drawFlights();overlay();
 if(beauty){
 const {target,composite,lens,shader}=beauty;
 renderer.setRenderTarget(target);
 if(!beauty.checked&&renderer.getContext().checkFramebufferStatus(36160)!==36053){
 renderer.setRenderTarget(null);target.dispose();beauty=null;renderer.render(scene,cam);return
 }
 beauty.checked=true;renderer.render(scene,cam);renderer.setRenderTarget(null);
 shader.uniforms.pixelSize.value=range/(zoom*canvas.width);
 renderer.render(composite,lens)
 }else renderer.render(scene,cam)
}

const ray=new T.Raycaster(),mouse=new T.Vector2(),flat=new T.Plane(V(0,1,0),-5);
let lock=false,particles=[],falling=[],lastRender=0;
function pointRay(x,y){mouse.set(2*x/innerWidth-1,1-2*y/innerHeight);ray.setFromCamera(mouse,cam)}
function terrainPoint(x,y){pointRay(x,y);let hits=ray.intersectObjects(occluders,false);return hits.length?hits[0].point:ray.ray.intersectPlane(flat,V())}
function zoomTo(k,x,y){
 let a=terrainPoint(x,y);zoom=clamp(k,.77,8.8);camera();if(lock||!a)return;
 pointRay(x,y);let b=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-a.y),V());if(!b)return;
 focus.add(a.sub(b));bounds(focus);to.copy(focus)
}
function bounds(p){p.x=clamp(p.x,-67,67);p.z=clamp(p.z,-49,46);p.y=clamp(p.y,1.15,21);return p}
const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(.68),fxMats=new Map();
function spawn(p,vel,radius,c,duration,gravity,smoke=false){
 if(!fxMats.has(c))fxMats.set(c,new T.MeshBasicMaterial({color:'#'+c}));
 let m=new T.Mesh(smoke?ball:cube,fxMats.get(c));m.position.copy(p);m.scale.setScalar(radius);scene.add(m);
 particles.push({m,vel,radius,duration,gravity,smoke,t:0})
}
function ruin(o,side,failure){
 if(o.dead)return;
 const p=V(o.x,o.y+.47*o.h,o.z);
 o.dead=true;falling.push(startFall(o,side,traffic,failure));for(let light of o.g.children)light.traverse(m=>{if(m.isPointLight)m.intensity=0});
 let rock=group();rock.position.set(o.x,max(.1,o.y-.15),o.z);for(let j=0;j<22;j++){let k=r(.37,1.1),dx=r(-o.w*.4,o.w*.4),dz=r(-o.d*.38,o.d*.38);lump(dx,o.type==='warehouse'||o.type==='crane'?.52:.21,dz,k,k*.83,k*.86,pick([stone,slate,oak,ink,flagColor(o.s)]))}
 for(let i=0;i<29;i++){
  const x=r(-.45,.45)*o.w,z=r(-.45,.45)*o.d;
  box(x,r(.28,1.24),z,r(.5,2.61),r(.27,.74),r(.41,1.46),pick([slate,stone,'99867c','704d40']),r(-.86,.86))
 }
 flush(rock);o.rubble=rock;rock.visible=false;
 for(let j=0;j<23;j++)spawn(p,V(r(-8,8),r(2,13),r(-8,8)),r(.21,.83),pick([flagColor(o.s),pine,slate,snow,'ff862c']),r(.55,1.25),21);
 renderer.shadowMap.needsUpdate=true
}
function animateDebris(dt){
 shiftShards(dt);
for(let i=particles.length-1;i>=0;i--){
 let a=particles[i];a.t+=dt;let k=a.t/a.duration;if(k>=1){scene.remove(a.m);particles.splice(i,1);continue}
 a.vel.y-=dt*a.gravity;a.m.position.addScaledVector(a.vel,dt);a.m.scale.setScalar(a.radius*(1-k*k));a.m.rotation.x+=dt*3;a.m.rotation.z+=dt*5
 }
 for(let i=falling.length-1;i>=0;i--){
  const f=falling[i];
  if(stepFall(f,dt*2.22,traffic)){freeDamage(f.o);falling.splice(i,1)}
 }

}
