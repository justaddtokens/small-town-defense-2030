// Self-contained so the offline build can run this same kernel in a Blob worker or inline.
// Packed rows are X-fastest. The read-only model is shared by all turns. A removed
// cell never participates in a second blast, including overlapping Split branches.
function fracture(layout,source,jobs){
 const result=[],pop=new Uint8Array(256);
 for(let i=1;i<256;i++)pop[i]=pop[i>>1]+(i&1);
 for(const job of jobs){
  const model=layout[job.id],[X,Y,Z]=model.size, nx=X>>3,ny=Y>>3,nz=Z>>3, slab=X*Y,len=nx*Y*Z;
  const solid=source.subarray(model.offset,model.offset+len),mask=job.mask||new Uint8Array(len);
  // Store only newly exposed faces and changed bytes for the wave film.
  const prior=job.film&&job.mask?mask.slice():null,patch=[],fresh=[];
  let direct=0,dropped=0;
  for(const [cx,cy,cz,r] of job.cuts){
   const bound=r*1.14+1,low=(c)=>Math.max(0,Math.floor(c-bound)),high=(c,end)=>Math.min(end,Math.ceil(c+bound));
   const x0=low(cx),y0=low(cy),z0=low(cz),x1=high(cx,X),y1=high(cy,Y),z1=high(cz,Z);
   for(let z=z0;z<z1;z++)for(let y=y0;y<y1;y++){
    const dy=y+.5-cy,dz=z+.5-cz,l=dy*dy+dz*dz,row=(z*Y+y)*nx;
    if(l>bound*bound)continue;
    for(let a=x0>>3;a<Math.ceil(x1/8);a++){
     let i=row+a,avail=solid[i]&~mask[i];
     if(!avail)continue;
     while(avail){
      let b=avail&-avail;avail^=b;
      const x=(a<<3)+31-Math.clz32(b),dx=x+.5-cx;
      const h=Math.imul(x>>2,73856093)^Math.imul(y>>2,19349663)^Math.imul(z>>2,83492791);
      const n=Math.imul(h^(h>>>13),0x45d9f3b)>>>0;
      const jag=r+(n/4294967296-.5)*1.55+((Math.imul(x+53*y+97*z,2654435761)>>>0)/4294967296-.5)*.68;
      if(l+dx*dx<=jag*jag){mask[i]|=b;direct++}
     }
    }
   }
  }
  if(!direct&&!job.restore)continue;
  // Flood 8-cell blocks from the foundation instead of traversing millions of individual cells.
  const blocks=new Uint8Array(nx*ny*nz),queue=new Int32Array(blocks.length);
  let tail=0;
  for(let z=0;z<Z;z++)for(let y=0;y<Y;y++){
   let row=(z*Y+y)*nx,k=((z>>3)*ny+(y>>3))*nx;
   for(let x=0;x<nx;x++)if(solid[row+x]&~mask[row+x]){
    if(blocks[k+x])continue;
    if(y<8){blocks[k+x]=2;queue[tail++]=k+x}else blocks[k+x]=1
   }
  }
  const add=i=>{if(blocks[i]===1){blocks[i]=2;queue[tail++]=i}};
  for(let j=0;j<tail;j++){
   let i=queue[j],x=i%nx,y=Math.floor(i/nx)%ny;
   if(x)add(i-1);if(x<nx-1)add(i+1);
   if(y)add(i-nx);if(y<ny-1)add(i+nx);
   add(i+nx*ny);add(i-nx*ny)
  }
  let detached=[0,0,0];
  for(let j=0;j<blocks.length;j++)if(blocks[j]===1){
   const x=j%nx,y=(Math.floor(j/nx)%ny)*8,z=Math.floor(j/(nx*ny))*8;
   for(let dz=z;dz<z+8;dz++)for(let dy=y;dy<y+8;dy++){
    const k=(dz*Y+dy)*nx+x,num=pop[solid[k]&~mask[k]];
    if(!num)continue;
    dropped+=num;mask[k]=solid[k];
    detached[0]+=(x*8+4)*num;detached[1]+=(dy+.5)*num;detached[2]+=(dz+.5)*num
   }
  }
  if(dropped)detached=detached.map(t=>t/dropped);
  let left=job.left-direct-dropped,dead=left<=model.all*.24;
  // Floor capacity follows the actual surviving columns, core and facade.
  // Sample between decks so strong slabs cannot support an empty storey.
  let failure=-1;
  if(model.floors){
   for(let floor=0;floor<model.floors-1;floor++){
    const y=Math.round((floor+.53)*model.slab/model.pitch);
    let total=0,gone=0;
    for(let z=0;z<Z;z++){
     const row=(z*Y+y)*nx;
     for(let x=0;x<nx;x++){
      const a=solid[row+x];total+=pop[a];gone+=pop[a&mask[row+x]]
     }
    }
    const load=(model.floors-floor)/model.floors;
    const capacity=(model.style==='tower'?.61:.45)-.19*load;
    if(total&&gone/total>=capacity){failure=floor;dead=true;break}
   }
  }
  if(dead){dropped+=left;left=0}
  // Encode exposed faces as one integer each. Only surfaces beside excavated
  // voxels are added. The detailed intact mesh remains in use everywhere else.
  const faces=[],delta=[-1,1,-X,X,-slab,slab];
  for(let i=0;i<len;i++){
   if(job.film&&mask[i]&&(!prior||prior[i]!==mask[i]))patch.push((i<<8)|mask[i]);
   if(dead)continue;
   let bits=solid[i]&~mask[i];
   if(!bits)continue;
   if(!(mask[i]|mask[i-1]|mask[i+1]|mask[i-nx]|mask[i+nx]|mask[i-Y*nx]|mask[i+Y*nx]))continue;
   while(bits){
    const b=bits&-bits,id=i*8+31-Math.clz32(b);bits^=b;
    for(let k=0;k<6;k++){
     const n=id+delta[k],bit=1<<(n&7);
     if(mask[n>>3]&bit){
      faces.push(id*6+k);
      if(job.film&&(!prior||!(prior[n>>3]&bit)))fresh.push(id*6+k)
     }
    }
   }
  }
  result.push({id:job.id,mask,failure,faces:new Uint32Array(faces),left,dead,direct,dropped,detached,patch:new Uint32Array(patch),fresh:new Uint32Array(fresh)})
 }
 return result
}
