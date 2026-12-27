// Art rig geometry, Y up and Z forward. Slots 5–16 (except 14) and 28–29 use optical shading.
const cinderPalette=['eef1ff','b5c0d7','242943','101426','626d8c','bd0324','0744c6','ff1746','0084ff','ff9f9d','6adcff','20f6ff','073c5b','f3feff','9aabc7','630b2d','102768','1456c3','103177','ed1c31','94152e','ffbe29','1b2842','353f56','ffe593','17182b','fff6f0','b36a14','ffdc85','ff71cb']
function cinderParts(mode){
const V=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],mix=(a,b,t)=>add(mul(a,1-t),mul(b,t))
const {PI,sin,cos,abs,max,min}=Math,zero=[0,0,0]
function rot([x,y,z],[a=0,b=0,c=0]){
 let u=y*cos(a)-z*sin(a),v=y*sin(a)+z*cos(a),k=x*cos(b)+v*sin(b)
 return [k*cos(c)-u*sin(c),k*sin(c)+u*cos(c),v*cos(b)-x*sin(b)]
}

 const air=mode===0,sword=mode===1,blast=mode===2,parts=[]
 let g,side=1,tr=p=>p
 const W=0,I=1,D=2,K=3,G=4,S=14,teal=11,light=sword?7:11,shade=sword?15:12
 const blueShell=17,indigo=18,scarlet=19,wine=20,amber=21,navy=22,steel=23
 function joint(name,parent,p=zero){
  let n={name,parent:parts.indexOf(parent),p:[...p],t:[]};parts.push(n);g=n;return n
 }
 function frame(fn,draw){let old=tr; tr=p=>old(fn(p));draw();tr=old}
 function at(p,r,draw){frame(v=>add(p,rot(v,r)),draw)}
 function tri(c,a,b,d){let pts=[a,b,d].map(p=>V(tr(p),g.p))
  let n=cross(V(pts[1],pts[0]),V(pts[2],pts[0]))
  if(Math.hypot(...n)<1e-8)return
  if(side<0)pts.reverse()
  g.t.push([c,...pts])
 }
 function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,d,e,a)}
 function connect(rings,c,close=true){
  let n=rings[0].length
  for(let j=1;j<rings.length;j++){
   let a=rings[j-1],b=rings[j]
   for(let i=0;i<n;i++){let k=(i+1)%n;quad(typeof c=='function'?c(j,i):c,a[i],a[k],b[k],b[i])}
  }
  if(close)for(let j of [0,rings.length-1]){
   let a=rings[j].slice();if(!j)a.reverse()
   for(let i=1;i<n-1;i++)tri(typeof c=='function'?c(j?999:0,i):c,a[0],a[i],a[i+1])
  }
 }
 // clockwise in XZ when viewed up from below, surface extends upward
 function loft(c,rows,n=12,pow=.72){
  let curve=t=>Math.sign(t)*abs(t)**pow
  connect(rows.map(([y,w,d,z=0,x=0])=>Array.from({length:n},(_,i)=>{let a=(i+.5)*2*PI/n;return [x+curve(sin(a))*w,y,z+curve(cos(a))*d]})),c)
 }
 function pod(c,x,y,z,w,h,d,b=.1,n=12,p=.65){
  loft(c,[[y-h/2,w*.42,d*.42,z,x],[y-h*(.5-b),w*.5,d*.5,z,x],[y+h*(.5-b),w*.5,d*.5,z,x],[y+h/2,w*.42,d*.42,z,x]],n,p)
 }
 function cyl(c,x,y,z,r,h,axis='y',n=16){at([x,y,z],axis=='x'?[0,0,-PI/2]:axis=='z'?[PI/2]:[],()=>pod(c,0,0,0,2*r,h,2*r,.12,n,1))}
 function box(c,x,y,z,w,h,d){pod(c,x,y,z,w,h,d,.1,8,.27)}
 function plate(c,pts,z,t=.05,b=.09,curve=()=>0){
  let pts2=pts.slice(),a=pts2.reduce((s,p,i)=>s+p[0]*pts2[(i+1)%pts2.length][1]-p[1]*pts2[(i+1)%pts2.length][0],0)
  if(a<0)pts2.reverse()
  let mid=mul(pts2.reduce(add),1/pts2.length)
  function ring(f,d){return pts2.map(p=>{let [x,y]=mix(mid,p,f);return [x,y,z+d+curve(x,y)]})}
  let A=ring(1,-t),B=ring(1,-min(t*.4,b*.4)),C=ring(1-b,0)
  connect([A,B,C],c,false)
  let [x,y]=mid,m=[x,y,z+curve(x,y)]
  for(let i=0;i<A.length;i++){let k=(i+1)%A.length;tri(c,C[i],C[k],m);tri(c,A[k],A[i],add(m,[0,0,-t]))}
 }
 function strip(c,a,b,w,t=w*.45){
  let [dx,dy,dz]=V(b,a),l=Math.hypot(dx,dy,dz)
  at(mix(a,b,.5),[Math.asin(dz/l),0,-Math.atan2(dx,dy)],()=>box(c,0,0,0,w,l+.007,t))
 }
 function line(c,p,w,d){for(let i=1;i<p.length;i++)strip(c,p[i-1],p[i],w,d)}
 // Detached jet. Its ventral fuselage uses -Y as forward until the mount rotates it.
 if(mode===3){
  joint('CoreWing',null)
  loft(W,[[-1.31,.178,.095],[-.65,.407,.249],[.477,.491,.267],[1.04,.301,.169]],8,.66)
  pod(D,0,.53,.02,.92,.84,.47)
  for(const s of [-1,1]){
   side=s
   frame(([x,y,z])=>[s*x,y,z],()=>{
    const C=s<0?5:6
    plate(W,[[.18,-.96],[2.25,.59],[2.32,.92],[1.14,.708],[.29,1.04]],.077,.164,.125)
    plate(C,[[.47,-.51],[2.18,.681],[1.966,.686],[.48,-.296]],.084,.183)
    pod(W,.538,.416,0,.462,1.64,.529,.15)
    cyl(D,.54,1.211,0,.224,.33)
    cyl(C,.54,1.392,0,.164,.095)
    at([.523,.708,.175],[0,.43,0],()=>{
     strip(W,[0,-.3,0],[0,.53,.552],.138,.245)
     strip(C,[0,-.017,.303],[0,.49,.614],.071,.117)
    })
   })
  }
  return parts
 }
 // The Blender atlas supplies the rigid body. The flight core and hand weapons use the original action axes.
 const orbit=mode===4,red=scarlet,blue=blueShell,gold=amber,black=25
 const refs={}
 for(const [name,parent,p,entries] of armorJoints[mode]){
  const part=refs[name]=joint(name,refs[parent],p)
  part.entries=entries
 }
 if(mode===5)return parts
 const {Torso:torso,Backpack:pack}=refs
 // A strip of changing width follows a panel surface; it never needs an alpha texture.
 function ribbon(c,pts,z,depth=()=>0){
  let prev
  for(let i=0;i<pts.length;i++){
   const [x,y,w]=pts[i],a=pts[max(i-1,0)],b=pts[min(i+1,pts.length-1)]
   const ang=Math.atan2(b[1]-a[1],b[0]-a[0])
   const pair=[-1,1].map(s=>{
    const u=x-s*w*sin(ang),v=y+s*w*cos(ang)
    return [u,v,z+depth(u,v)]
   })
   if(prev)quad(c,prev[0],pair[0],pair[1],prev[1])
   prev=pair
  }
 }
 function relief(c,points,z,t,curve){plate(c,points,z,t,.105,curve)}
 function jewel(c,x,y,z,w,h){
  plate(c,[[x-w,y],[x,y+h],[x+w,y],[x,y-h]],z,.062,.16)
 }
 const ridge=x=>-.45*abs(x)
 joint('Core_Nose',torso,[0,3.59,.45])
 relief(orbit?steel:I,[[-.201,3.84],[.201,3.84],[.173,3.391],[0,3.195],[-.173,3.391]],.523,.213,ridge)
 relief(orbit?black:navy,[[-.146,3.732],[.146,3.732],[.089,3.45],[0,3.357],[-.089,3.45]],.547,.104,ridge)
 if(!orbit)relief(12,[[-.108,3.68],[.108,3.68],[.07,3.509],[0,3.43],[-.07,3.509]],.558,.053,ridge)
 for(let s of [-1,1]){
  side=s
  const R=sword||(air&&s<0),C=R?red:blue,L=R?7:8,F=R?wine:indigo,lr=s<0?'R':'L'
  const link=(name,parent,x,y,z)=>joint(name+'_'+lr,parent,[s*x,y,z])
  frame(([x,y,z])=>[s*x,y,z],()=>{
   const hand=refs['Wrist_'+lr],elbow=refs['Elbow_'+lr]
   if((air||orbit)&&s<0){
    link('Rifle',hand,1.22,2.483,.46)
    at([1.223,2.513,.484],[-.22,0,0],()=>{
     box(K,0,.03,-.226,.132,.221,.45)
     box(black,0,-.517,0,.32,1.477,.416)
     box(steel,0,-1.397,0,.237,.79,.258)
     box(K,0,-1.742,0,.257,.321,.278)
     box(S,0,-1.875,0,.27,.066,.286)
     box(black,0,-1.927,0,.201,.067,.206)
     plate(W,[[-.171,.229],[.16,.148],[.189,-.681],[.091,-1.296],[-.143,-.965]],.227,.206)
     plate(orbit?gold:blue,[[-.154,-.059],[.144,.118],[.117,-.368],[-.155,-.815]],.249,.087)
     box(K,0,-.098,.251,.134,.449,.131)
     box(teal,0,-.168,.322,.052,.247,.051)
    })
   }else if(air){
    link('Shield',elbow,1.439,3.05,.24)
    at([1.469,2.896,.325],[0,1.29,.123],()=>{
     plate(W,[[-.39,.335],[0,.551],[.391,.335],[.276,-.246],[0,-.786],[-.279,-.246]],.18,.246,.119,ridge)
     plate(blue,[[-.331,.26],[0,.487],[.333,.26],[.222,-.16],[0,-.612],[-.22,-.16]],.206,.139,.1,ridge)
     jewel(gold,0,.125,.239,.115,.267)
    })
   }
   if(sword){
    link('FlameBlade',hand,1.216,2.521,.389)
    at([1.216,2.521,.389],[-.075,0,.605],()=>{
     cyl(black,0,.03,0,.079,.887)
     cyl(red,0,.43,0,.094,.151)
     plate(D,[[-.395,-.091],[-.284,-.417],[0,-.532],[.291,-.419],[.383,-.119],[0,.012]],.164,.321)
     for(const a of [0,PI])at(zero,[0,a,0],()=>{
      plate(red,[[-.441,-.369],[-.38,-.134],[.347,-.122],[.465,-.384],[0,-.287]],.177,.174)
      plate(W,[[0,-2.355],[-.229,-1.136],[-.18,-.395],[0,-.237],[.259,-.386],[.218,-.902]],.103,.114,.213,x=>-.286*abs(x))
      plate(red,[[0,-2.29],[-.158,-1.239],[-.049,-.977],[-.133,-.918],[0,-.373],[.178,-.784],[.129,-1.124]],.127,.092,.119,x=>-.326*abs(x))
      ribbon(28,[[0,-.56,.021],[.065,-.904,.042],[0,-1.102,.066],[.041,-1.32,.041],[0,-2.224,.001]],.136)
      jewel(gold,0,-.239,.201,.09,.187)
     })
    })
   }
   if(orbit){
    link('Saber',hand,1.231,2.452,.348)
    at([1.231,2.452,.348],[],()=>{
     cyl(black,0,.025,0,.082,.677,'z',8)
     cyl(gold,0,.025,.288,.119,.1,'z',8)
     at([0,.025,.32],[PI/2,0,0],()=>{
      loft(29,[[0,.085,.085],[2.7,.06,.06],[3.32,.001,.001]],8,1)
      strip(13,[0,.017,.079],[0,2.68,.056],.062,.025)
     })
    })
   }
   if(blast){
    link('Missiles',pack,1.237,4.04,-.821)
    pod(blue,1.237,4.04,-.821,.596,.614,.811,.17,8)
    box(black,1.237,4.04,-.409,.506,.489,.186)
    for(const u of [-1,1])for(const v of [-1,1]){
     cyl(steel,1.237+.116*u,4.04+.113*v,-.304,.101,.069,'z',8)
     cyl(8,1.237+.116*u,4.04+.113*v,-.256,.068,.048,'z',8)
    }
   }
   // Offset the weapon groups from the new wrist rather than the old world origin.
   for(const [name,parent,dx,dy,dz] of [
    ['Rifle',hand,.01,-.168,.21],['Shield',elbow,.33,-.48,.225],
    ['Saber',hand,0,-.17,.103],['Missiles',pack,1.164,-.029,-.594]
   ]){
    const part=parts.find(p=>p.name===name+'_'+lr)
    if(part)part.p=add(parent.p,[s*dx,dy,dz])
   }
  })
 }
 return parts
}
