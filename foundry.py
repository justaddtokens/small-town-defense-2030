"""Bake Foundry Heights in local voxel coordinates. Run from the project root."""
import numpy as np, random, math, json, gzip, struct
from numba import njit
from pathlib import Path
@njit(cache=True)
def mesh(solid,colors,axis):
    # input indexed along the face normal, then v and u
    D,H,W=solid.shape
    result=[]
    mask=np.zeros((H,W),np.int64)
    for k in range(D):
        for sign in range(2):
            neighbor=k+2*sign-1
            for y in range(H):
                for x in range(W):
                    if solid[k,y,x] and (neighbor<0 or neighbor>=D or not solid[neighbor,y,x]):
                        color=colors[k,y,x]
                        if color==0:color=0x715949
                        mask[y,x]=color
            for y in range(H):
                for x in range(W):
                    color=mask[y,x]
                    if color==0:continue
                    w=1
                    while x+w<W and mask[y,x+w]==color:w+=1
                    h=1
                    while y+h<H:
                        ok=True
                        for ix in range(x,x+w):
                            if mask[y+h,ix]!=color:
                                ok=False;break
                        if not ok:break
                        h+=1
                    mask[y:y+h,x:x+w]=0
                    result.append((k+sign,x,y,w,h,2*axis+sign+(color>>16)*256,color&65535))
    return result

IRON=0x313848
ASH=0x535869
TRIM=0xB1A391
CAP=0xDEC59E
GOLD=0xDC9B50
TILE=0x3D897C
BRICKS=[0x904739,0x9A5540,0x84423B,0x9F644B,0x794540,0x9C5945,0x71504B]
GLASS=[0xFFD175,0xE59047,0xFFAF4A,0xFFCA62,0x384353,0x4D5768,0x343B48]
layout={}
class Plot:
 def __init__(self,k,x,z,w,d,h,name,kind='house',resolution=12):
  self.id=k; self.r=resolution
  random.seed(k+871)
  X,Y,Z=[8*math.ceil((a*resolution+extra)/8) for a,extra in [(w,30),(h,8),(d,36)]]
  self.arr=np.zeros((Z,Y,X),np.uint32)
  self.X,self.Z=X//2,Z//2
  self.w=w;self.d=d
  layout[k]=dict(x=x,z=z,w=w,d=d,h=h,name=name,kind=kind,size=[X,Y,Z],pitch=1/resolution,scale=1,min=[-self.X/resolution,0,-self.Z/resolution])
 def box(self,x,y,z,w,h,d,c):
  # bottom-center box, half-open. Flat metal trims are at least one cell thick.
  R=self.r
  a,b,e=round((x-w/2)*R)+self.X,round(y*R),round((z-d/2)*R)+self.Z
  assert min(a,b,e)>=0,(self.id,a,b,e)
  self.arr[e:max(e+1,round((z+d/2)*R)+self.Z),b:max(b+1,round((y+h)*R)),a:max(a+1,round((x+w/2)*R)+self.X)]=c
 def shell(self,x,y,w,d,h,c,z=0,t=.32):
  f=self.box
  f(x,y,z,w,h,d,c)
  f(x,y+t,z,w-2*t,h-2*t,d-2*t,0)
 def vent(self,x,y,z,w=1.48):
  f=self.box
  f(x,y,z,w,.48,.96,0x85888D); f(x,y+.48,z,w+.08,.12,1.04,0xC5BFB3)
  for i in range(4):f(x-.3+i*.2,y+.6,z,.09,.1,.63,IRON)
  f(x,y+.11,z+.5,w*.72,.23,.08,IRON)
 def tower(self):
  f=self.box; w=self.w;d=self.d;y=0
  s={0:1.81,2:1.22,3:1.42}[self.id]
  for i,(k,hh) in enumerate([(1,4.45),(.8,6),(.59,5.65),(.45,2.8),(.33,2),(.21,1.8)]):
   W=w*k;D=d*k;h=hh*s
   self.shell(0,y,W,D,h,0xA88159 if i<4 else TILE)
   n=9-i if self.id==0 else 8-i
   for side in [-1,1]:
    for j in range(n):
     x=((j+.5)/n-.5)*W
     f(x,y+.18,side*D/2,W/n*.58,h-.23,.12,IRON if i<4 else 0x265B55)
     for t in np.arange(.4,h-.35,1.07):
      f(x,y+t,side*(D/2+.08),W/n*.39,.53,.08,random.choice(GLASS))
     f((j/n-.5)*W,y,side*(D/2+.1),.24,h+.25,.36,CAP if i<4 else 0x72B4A1)
    for j in range(5):
     f(side*W/2,y,((j+.5)/5-.5)*D,.15,h,D*.1,IRON)
   f(0,y+h-.19,0,W+.48,.23,D+.48,GOLD if i<3 else 0x8AC6A2)
   y+=h
  f(0,y,0,.19,1.67,.19,TRIM);f(0,y+1.67,0,.19,.24,.19,0xFF6435)
 def highrise(self,n,office):
  # Each storey has a concrete deck, a lift core, and its own perimeter frame.
  f=self.box;w=self.w;d=self.d;R=self.r;step=2.35 if office else 2.5
  meta=layout[self.id]
  meta.update(floors=n,slab=step,style='tower' if office else 'apartments')
  theme=self.id%4
  stone=[0xBDB3A2,0x935040,0xB86A48,0xD8BB92][theme]
  metal=[0x308792,0x4F657C,0x356A77,0x755544][theme]
  concrete=0x716E70;rail=0x405263
  if office:stone=[0x688296,0x487184,0x538886,0x807877][theme]
  glass=[0x284358,0x2F5369,0x426982,0x578699,0xFFCD78,0xFFC454,0xED984D,0xFFE69F]
  trim=0xE4C7A0 if theme!=1 else 0xE7DCC3
  f(0,0,0,w+.28,.42,d+.28,concrete)
  for j in range(n):
   y=j*step
   # Offset mechanical storeys and terraces break up the office skyline.
   roof=j>=n-2 and office
   W=w-(1.48 if roof else 0);D=d-(1.07 if roof else 0)
   f(0,y,0,W+.18,.23,D+.18,concrete)
   self.shell(0,y+.19,W,D,step-.16,stone,t=.24)
   self.shell(0,y+.16,2.15,1.91,step,0x605A56,-.36,.27)
   for side in (-1,1):
    for lr in (-1,1):
     f(lr*(W*.5-.24),y,side*(D*.5-.24),.57,step,.57,stone)
    # Side ribbons, spandrels and stairwell windows.
    for k in range(3):
     z=(k-1)*D*.28
     f(side*W*.5,y+.38,z,.12,1.74,D*.244,IRON)
     f(side*(W*.5+.08),y+.53,z,.1,1.42,D*.196,random.choice(glass))
    f(side*(W*.5+.04),y+.08,0,.21,.2,D+.28,trim if not office or j%4==0 else metal)
    m=5 if office else 4
    span=(W-.55)/m
    warm=random.random()>.64
    for i in range(m):
     x=(i-(m-1)/2)*span;z=D/2
     f(x,y+.19,side*z,span*.96,step-.27,.18,IRON)
     c=random.choice(glass[4:] if warm or random.random()>.51 else glass[:4])
     f(x,y+.36,side*(z+.12),span*.78,step-.67,.105,c)
     f(x,y+step-.53,side*(z+.21),span*.83,.11,.14,rail)
     if not office:
      f(x,y+.33,side*(z+.19),.105,step-.55,.12,rail)
    f(0,y+.07,side*(D*.5+.07),W+.32,.18,.36,trim if (not office or j%4==0) else metal)
    if office:
     for k in [-1,1]:
      f(k*(W/2-.29),y,side*(D/2+.16),.37,step,.46,trim if theme%2 else metal)
     if j%4==0:f(0,y+.29,side*(D/2+.25),W*.83,.13,.13,0x8AD6CF)
   if j and not office:
    # Cantilevered balconies, balustrades, privacy screens and little planters.
    direction=1 if (j//3+theme)%2 else -1
    width=W*.56;xx=W*.163*direction;z=D/2+.61
    f(xx,y+.07,z,width,.18,1.14,trim)
    f(xx,y+.91,z+.52,width,.12,.12,rail)
    f(xx,y+.28,z+.52,width,.23,.15,metal)
    for k in range(6):f(xx+width*(k/5-.5),y+.19,z+.5,.1,.74,.13,rail)
    for k in [-1,1]:f(xx+k*width*.49,y+.23,z,.15,.77,1.01,metal)
    if j%3!=1:
     f(xx+.64,y+.22,z,.89,.39,.46,0x975342)
     f(xx+.64,y+.61,z,.98,.23,.52,0x5F7B41)
   if j==0:
    f(0,.17,D*.5+.22,1.67,1.96,.41,IRON)
    for k in [-1,1]:f(k*.34,.43,D*.5+.43,.55,1.45,.12,0xFFD27B)
    f(0,2.13,D*.5+.61,3.26,.21,1.4,metal)
    f(0,2.04,D*.5+1.28,3.28,.11,.09,0xFFB447)
  y=n*step
  f(0,y,0,W+.33,.26,D+.38,trim)
  f(0,y+.24,0,W,.11,D,ASH)
  for k in [-1,1]:
   f(0,y+.33,k*(D/2-.11),W,.47,.21,metal)
   f(k*(W/2-.11),y+.33,0,.22,.47,D,metal)
  self.shell(-.49,y+.34,2.87,2.32,1.56,metal,-.54)
  f(-.49,y+1.85,-.54,3.11,.17,2.57,trim)
  for k in [-1,1]:self.vent(k*W*.26,y+.32,D*.274,1.65)
  if office:
   for k in [-1,1]:
    h=3.1+k*.81
    f(k*.66,y+1.92,-.54,.17,h,.17,TRIM)
    f(k*.66,y+1.92+h,-.54,.24,.3,.24,0xff9829)
   for k in range(4):f(-.5,y+.56+k*.32,.65,2.15,.13,.13,0x9AF2E8)
 def brick(self,n,shop):
  w,d=self.w,self.d;f=self.box;c=random.choice(BRICKS);h=2.26*n+.48
  self.shell(0,0,w,d,h,c)
  f(0,0,0,w+.28,.45,d+.28,0x67626A)
  f(0,h-.25,0,w+.46,.18,d+.46,IRON)
  f(0,h-.07,0,w+.53,.21,d+.53,TRIM)
  f(0,h+.14,0,w,.13,d,ASH)
  for sign in [-1,1]:
   f(0,h+.23,sign*(d/2-.11),w,.32,.22,c)
   f(sign*(w/2-.11),h+.23,0,.22,.32,d,c)
   f(0,h+.55,sign*(d/2-.11),w+.17,.11,.32,TRIM)
   f(sign*(w/2-.11),h+.55,0,.32,.11,d,TRIM)
   for x in (-w/2+.19,w/2-.19): f(x,.46,sign*d/2,.42,h-.72,.32,random.choice([c,0xAB7153]))
  for level in range(n):
   y=level*2.26+.45
   f(0,y-.12,0,w+.16,.18,d+.16,TRIM if level==1 else 0x683E36)
   if level:f(0,y,0,w,.14,d,0x574B40)
   for side in (-1,1):
    for j in range(max(2,round(d/1.88))):
     z=((j+.5)/max(2,round(d/1.88))-.5)*(d-.57)
     f(side*w/2,y+.3,z,.16,1.44,1.06,IRON)
     f(side*(w/2+.09),y+.45,z,.09,1.12,.74,random.choice(GLASS))
     f(side*(w/2+.13),y+.27,z,.28,.13,1.18,TRIM)
   m=round(w/1.73);span=(w-.74)/m
   for j in range(m):
    x=(j-(m-1)/2)*span;z=d/2
    a=span*(.9 if shop and not level else .71)
    f(x,y+.15,z,a+.18,1.67,.21,0x523938)
    f(x,y+.28,z+.12,a,1.42,.13,IRON)
    for u in [-.233,.233]:
     f(x+u*a,y+.41,z+.19,.4*a,1.16,.12,random.choice(GLASS if level else GLASS[:5]))
    f(x,y+1.17,z+.23,a,.106,.11,IRON)
    f(x,y+1.77,z+.09,a+.25,.12,.32,TRIM if self.id%2 else 0xBE8661)
    f(x,y+.17,z+.14,a+.26,.15,.41,TRIM)
    if j<m-1:f(x+span/2,y,z+.046,.17,2.1,.16,c)
  f(0,0,d/2+.23,1.34,2.13,.25,0x362C29)
  f(0,.15,d/2+.38,1.08,1.8,.1,0x86563A)
  f(0,.79,d/2+.46,.74,.87,.07,0xFFC96D)
  for u in [-1,1]:f(u*.78,.27,d/2+.18,.21,1.95,.48,TRIM)
  if shop:
   for i in range(17):
    for v in range(3):
     f((i-8)*w/18,1.96-v*.16,d/2+.34+v*.29,w/18+.024,.22,.39,0xFFE6B1 if i%2 else [0xB84124,0x255753,0xB25E29][self.id%3])
  elif n>2:
   for k in range(1,n):
    xx=-w*.28;z=d/2+.52
    f(xx,k*2.26,z,2.35,.15,1.05,IRON)
    for i in range(6):f(xx-1.06+i*.42,k*2.26,z+.47,.11,.72,.09,IRON)
    f(xx,k*2.26+.7,z+.47,2.35,.11,.09,IRON)
    for i in range(10):f(xx+(1-i/5)*(-1)**k,k*2.26-i*.22,z,.23,.096,.64,IRON)
  r=random.Random(241+self.id)
  # Vary the street fronts and parapets. All ducts, vents and loading
  # docks share the wall volume, so damage can remove them individually.
  if self.id in [10,39]:
   for side in (-1,1):
    x=side*w*.256;z=d/2
    f(x,.07,z+.15,3.71,2.51,.83,0x753E31)
    f(x,.37,z+.64,3.21,1.91,.16,IRON)
    for j in range(8):f(x,.46+j*.21,z+.75,2.97,.15,.09,0x837D74)
    f(x,2.52,z+.44,4.32,.27,1.64,ASH)
    f(x,.09,z+.55,4.1,.41,1.72,0x9D9484)
    for k in (-1,1):
     f(x+k*1.83,.41,z+1.23,.12,2.15,.12,GOLD)
     f(x+k*1.66,.34,z+.71,.15,.83,.21,0xffb227)
   for j in range(2):
    f(w*.21,h+.24,-1.69+j*1.68,5.21,.38,1.38,0x7495A0)
    for k in range(9):f(w*.21-2.45+k*.6,h+.6,-1.69+j*1.68,.12,.12,1.45,TRIM)
  if self.id%3==0 and self.id not in [39,10]:
   f(0,h+.25,.18,w*.59,.36,d*.34,0x72757A)
   for k in range(8):
    f((k-3.5)*w*.065,h+.59,.18,w*.059,.1,d*.33,0x404E63)
  if self.id%4!=3:
   self.vent(-w*.23,h+.21,-d*.19,1.33+r.random()*.54)
  if self.id%2 and self.id!=39:
   self.vent(w*.21,h+.22,d*.21,2.13)
   self.vent(.05,h+.22,d*.21,.94)
  x=(-w*.14 if self.id in (39,10) else w*r.uniform(-.14,.19));z=-d*.26
  if self.id%4!=2:
   f(x,h+.25,z,1.64,1.17,1.65,c);f(x,h+1.39,z,1.91,.15,1.85,TRIM)
   f(x,h+.45,z+.85,.91,.84,.11,IRON)
  for i in range(2+self.id%3):
   x=-w*.38+i*.31
   f(x,h+.26,d*.27,.18,.89,.18,0x93897F)
   f(x,h+1.15,d*.27,.25,.12,.25,IRON)
  if self.id%3 and self.id!=10:
   for i in range(2):f(-w*.21+i*.3,h+.31,.26,.15,.19,d*.61,0x969499)
  if self.id in [15,17,21,46,52,43,27,9,48,26,34]:
   x=w*.21
   f(x,h+.26,-.79,1.72,.85,1.71,IRON)
   self.barrel(x,-.79,h+1.09,1.81,1.07,False)
   f(x,h+2.89,-.79,.92,.16,.92,IRON)
 def barrel(self,x,z,y,h,r,stack):
  step=self.r
  R=round(r*step)+2
  u,v=np.mgrid[-R:R+1,-R:R+1];dist=np.hypot(u,v)/step
  x0=self.X+round(x*step);z0=self.Z+round(z*step)
  for j in range(round(h*step)):
   t=j/(h*step);b=r*(1-.26*t if stack else min(1,7*(1-t)))
   band=any(abs(t-k)<.016 for k in ([.06,.49,.78,.94,.991] if stack else [.04,.41,.82,.87]))
   c=(CAP if t>.89 else IRON) if band and stack else 0x8D4431 if stack else ASH if band else 0xB6B4B3
   grid=self.arr[z0-R:z0+R+1,round(y*step)+j,x0-R:x0+R+1]
   grid[(dist<=b+.14*band)&(dist>=b-.29)]=c
 def foundry(self):
  w,d=self.w,self.d;f=self.box
  plant=self.id==1;h=10 if plant else 7.5
  self.shell(0,0,w,d,h,0x944B35,t=.5)
  for y in [.5,1.75,h-.68,h-.15]:f(0,y,0,w+.49,.33,d+.46,TRIM)
  f(0,h+.19,0,w,.33,d,ASH)
  bays=3 if plant else 5;span=w/bays
  for i in range(bays):
   x=(i-(bays-1)*.5)*span;z=d/2
   for side in [-1,1]:
    f(x+side*(span/2-.36),.27,z+.15,.84,h-.28,.62,0xAE6241)
    for y in [.55,h-.86]:f(x+side*(span/2-.36),y,z+.17,1.19,.53,.88,CAP)
   for j in range(11):
    u=(j-5)/5;top=(6.35+2.28*math.sqrt(1-u*u)) if plant else 5.63
    xp=x+u*span*.291
    f(xp,1.76,z+.16,span*.066,top-1.76,.22,0x372834)
    f(xp,top,z+.26,span*.076,.38,.36,CAP)
    f(xp,2.03,z+.31,span*.044,top-2.29,.08,random.choice(GLASS[:4]))
   for j in range(4 if plant else 2):f(x,3+j*1.01,z+.41,span*.671,.13,.12,IRON)
   if plant:
    self.vent(x,h+.52,4.51,3.31)
   else:
    for j in range(22):
     t=j/21
     f(x+(t-.5)*span,h+.37,0,span/21+.05,.38+2.01*t,d,0x5A5860)
     f(x+(t-.5)*span,h+.75+2.01*t,0,span/21+.05,.15,d+.38,0x908982)
     if 6<j<18:
      f(x+(t-.5)*span,h+.92+2.01*t,0,span/21+.02,.09,d*.82,0x758DA8)
    for k in range(-6,7,2):
     for j in range(22):f(x+(j/21-.5)*span,h+.94+2.01*j/21,k,span/21+.03,.12,.13,IRON)
  if plant:
   for x in [-8.1,-2.7,2.7,8.1]:
    f(x,h+.4,-1.67,4,.8,4,0x904530)
    self.barrel(x,-1.67,h+1.19,9.62,1.67,True)
    f(x+1.77,h+.52,1,.34,1.93,.34,TRIM)
   for j in range(2):f(0,h+1.33+j*.47,1,22,.36,.36,0xBA784B)
  for side in [-1,1]:
   for j in range(5):
    z=(j-2)*2.37
    f(side*w/2,.67,z,.31,h-1.61,.52,0xAC684F)
    f(side*w/2,2.01,z+1.12,.14,3.3,1.41,0xE49049)
    for y in [3.1,4.2]:f(side*w/2,y,z+1.12,.2,.11,1.5,IRON)
 def silo(self):
  f=self.box
  f(0,0,0,12,1.25,8,0x706967)
  for x in [-4,0,4]:
   for z in [-2,2]:
    self.barrel(x,z,1.24,10.85,1.91,False)
    f(x,11.9,z,.55,1.11,.55,ASH)
  f(0,12.69,0,11.4,.51,5.14,IRON)
  for j in range(14):f(-5+j*.78,13.13,2.23,.12,.76,.13,TRIM)
  f(0,13.88,2.23,10.89,.12,.13,TRIM)
 def crane(self):
  f=self.box
  for sign in [-1,1]:
   for a in [-1,1]:
    f(sign*4.45,0,a*2.24,2.1,.61,1.16,IRON)
    f(sign*4.45,.61,a*2.24,.56,7.8,.62,0xE3921F)
    for j in range(20):f(sign*4.45,.76+j*.37,a*(2.25-j*.105),.22,.43,.26,0xE99C26)
   f(sign*4.45,8,0,1.36,.85,6,0xFCB327)
   f(0,8.76,sign*1.36,11.4,.9,.72,0xE59C24)
   for j in range(18):f(-5.1+j*.61,9.61,sign*1.53,.12,.62,.11,GOLD)
   f(0,10.17,sign*1.53,11.4,.13,.12,GOLD)
  f(1.44,8.31,0,2.15,1.58,3,IRON)
  f(1.44,3.21,0,.17,5.14,.19,IRON)
  f(1.44,2.91,0,3.88,.44,1.34,GOLD)
def city():
 for i,x,w in [(0,0,10.6),(2,-10.9,7.84),(3,10.9,7.84)]:
  a=Plot(i,x,-29.3,w,9,{0:44,2:30,3:35}[i],['Civic Tower','','West Exchange','East Exchange'][i],'castle',10)
  a.tower();yield a
 for i,x,z,w in [(1,-35,-22,23.4),(30,39,-22,23.6)]:
  a=Plot(i,x,z,w,13,22 if i==1 else 12,'Power station' if i==1 else 'Rolling mill','generator',10)
  a.foundry();yield a
 a=Plot(4,58,-24,12,9,15,'Grain silos','silo',10);a.silo();yield a
 a=Plot(40,52,11.86,11.4,6,11,'Freight gantry','crane',12);a.crane();yield a
 rows=[
 (-34.2,[(5,-50),(6,-39),(7,-29),(8,-19),(9,19),(31,29),(32,40),(33,51)]),
 (-19.1,[(34,-54),(35,-16),(36,-6),(37,6),(38,16),(11,58)]),
 (-2.5,[(13,-55),(42,-45),(14,-35),(43,-16),(27,-6),(56,6),(15,16),(44,35),(16,45),(45,55)]),
 (12,[(17,-55),(46,-45),(18,-35),(47,-16),(19,-6),(48,6),(20,16),(49,35)]),
 (26.7,[(21,-54),(10,-40),(50,-16),(22,-6.7),(51,6.7),(23,16),(39,35)]),
 (0,[(52,-69),(53,68)]),(13,[(24,-69),(25,68)]),(27,[(54,-68),(26,69)]),(-17,[(55,69)]),
 (-33,[(28,66),(57,-61)])]
 # Layered skyline with low gaps for the utility landmarks and the center launcher.
 offices={5:12,6:9,7:11,8:8,9:11,31:9,32:14,33:10,28:12,57:9,55:8}
 flats={34:8,35:7,36:5,37:6,38:8,13:9,42:6,14:5,43:6,27:4,56:5,
        15:7,44:8,16:5,45:7,17:5,46:4,18:6,47:5,20:4,49:5,21:4,53:9,52:7,25:6,24:5,26:4}
 for z,locs in rows:
  for i,x in locs:
   cargo=i in [39,10];shop=z>0 and abs(x)<25 or (i%4==2 and not cargo)
   w=14.1 if cargo else 8.1 if abs(x)<20 else 8.61
   d=9.2 if cargo else 6.84 if z==-19.1 else 7.63
   n=2+((i*13+math.floor(abs(x)*3))%3)
   if z<-30:n=2
   if i in [11,45,16,34,35,36,37,38,43,27,56,15,17,19,48,51,22,46,25]:n=2
   if i in [23,21,42,47,50,49,20,14]:n=3
   if i in [13,18,44]:n=4
   if i==11:n=1
   if cargo:
    z-=1.23;d=7.21;n=3 if i==10 else 2
   else:
    w-=(i%5)*.32
    d-=.32*(i%4)
    z+=math.cos(i*2.32)*.76
   if abs(x)>66 and x<0:x-=6.81
   if i in [13,34,17,21]:x+=1.37
   name={39:'East depot',10:'West depot',18:'Union works',19:'Market hall',22:'Clock shop',17:'West terminal'}.get(i,('Arcade ' if shop else 'Loft ')+str(i))
   if i in offices or i in flats:
    office=i in offices
    n=(offices if office else flats)[i]
    addr=['Summit','Alder','Beacon','Cedar','Pierce','Copper','Atlas','Granite','Maple','Union','Franklin','Mill'][i%12]
    name=addr+(' Tower ' if office else ' Apartments ')+str(i)
    a=Plot(i,x,z,w,d,n*(2.35 if office else 2.5)+(6.25 if office else 2.14),name,'house',10)
    a.highrise(n,office);yield a;continue
   a=Plot(i,x,z,w,d,n*2.26+3.25,name,'warehouse' if cargo else 'shop' if shop else 'house',16 if z>19 else 12)
   a.brick(n,shop);yield a
def bake():
 raw=bytearray();total=0;cells=0
 with gzip.open("assets/city-faces.gz","wb",compresslevel=6) as out:
  for p in city():
   m=layout[p.id];color=p.arr;solid=(color!=0).astype(np.uint8)
   m.update(offset=len(raw),all=int(solid.sum()))
   raw.extend(np.packbits(solid.ravel(),bitorder='little').tobytes())
   faces=[]
   for axis in range(3):
    order=(2-axis,2-(axis+2)%3,2-(axis+1)%3)
    faces.extend(mesh(solid.transpose(order).copy(),color.transpose(order).copy(),axis))
   faces=np.array(faces,dtype='<u2')
   area=np.sum(faces[:,3].astype(np.int64)*faces[:,4])
   expected=sum(np.count_nonzero(np.diff(solid,axis=a,prepend=0,append=0)) for a in range(3))
   assert area==expected,(area,expected)
   out.write(struct.pack('<II',p.id,len(faces)));out.write(faces.tobytes())
   total+=len(faces);cells+=m['all']
 assert len(layout)==55 and set(layout)==set(range(58))-{12,29,41},sorted(layout)
 Path('assets/solids.gz').write_bytes(gzip.compress(bytes(raw),compresslevel=7))
 Path('assets/layout.json').write_text(json.dumps(list(dict(v,template=k) for k,v in layout.items()),separators=(',',':')))
 print(len(layout),total,cells)
if __name__=='__main__':bake()
