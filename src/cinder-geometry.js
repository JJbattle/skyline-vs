const orbitSpan=[3.64,4.228,3.982,3.617]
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
 // Rigid shells use the same pivots in all suits. mode 4 is Orbit.
 const orbit=mode===4,red=scarlet,blue=blueShell,gold=amber,sun=24,black=25,pearl=26
 const chest=orbit?black:blast?blue:red,trim=orbit?gold:blast?blue:red
 const shell=orbit?pearl:W,under=orbit?black:D
 const root=joint(orbit?'AX06_Orbit':'CR17_'+['Air','Sword','Blast'][mode],null)
 const body=joint('Pelvis',root,[0,2.71,0]),torso=joint('Torso',body,[0,3.01,0])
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
 // Swept keel seen both in front projection and in profile.
 function crest(c,sections){
  for(let i=1;i<sections.length;i++){
   const ring=([y,front,back,w])=>[[0,y,front],[w,y,front-.1],[w*.65,y,back],[0,y,back-.055]]
   const a=ring(sections[i-1]),b=ring(sections[i])
   for(let j=0;j<3;j++)quad(j===1?c:c===red?wine:27,a[j],a[j+1],b[j+1],b[j])
  }
 }
 // Tapered abdominal plates and the dark border beneath the pectorals.
 loft(under,[[2.668,.398,.307],[3.22,.448,.345],[3.55,.508,.381],[3.8,.623,.389]],10,.61)
 loft(chest,[[3.69,.455,.36],[3.87,.715,.463],[4.37,.844,.44],[4.572,.543,.331]],10,.65)
 cyl(K,0,4.76,0,.223,.51)
 cyl(orbit?wine:navy,0,4.663,0,.399,.254,'y',10)
 const ridge=x=>-.45*abs(x)
 relief(orbit?red:chest,[[-.392,4.473],[0,4.569],[.392,4.473],[.267,4.157],[0,3.939],[-.267,4.157]],.718,.36,ridge)
 relief(orbit?wine:blast?indigo:wine,[[-.29,4.158],[0,4.011],[.29,4.158],[.18,3.913],[0,3.747],[-.18,3.913]],.688,.309,ridge)
 relief(orbit?pearl:gold,[[-.174,4.55],[.174,4.55],[.099,4.439],[-.099,4.439]],.703,.21,ridge)
 if(orbit)jewel(gold,0,3.95,.716,.078,.235)
 else relief(blast?W:gold,[[-.193,4.492],[.193,4.492],[.122,4.406],[0,4.374],[-.122,4.406]],.747,.113,ridge)
 joint('Core_Nose',torso,[0,3.59,.45])
 relief(orbit?steel:I,[[-.201,3.84],[.201,3.84],[.173,3.391],[0,3.195],[-.173,3.391]],.523,.213,ridge)
 relief(orbit?black:navy,[[-.146,3.732],[.146,3.732],[.089,3.45],[0,3.357],[-.089,3.45]],.547,.104,ridge)
 if(!orbit)relief(12,[[-.108,3.68],[.108,3.68],[.07,3.509],[0,3.43],[-.07,3.509]],.558,.053,ridge)
 g=body
 pod(under,0,2.786,0,1.034,.67,.748)
 relief(orbit?black:W,[[-.168,3.132],[.168,3.132],[.192,2.734],[0,2.39],[-.192,2.734]],.613,.293,ridge)
 relief(orbit?red:sword?red:steel,[[-.168,3.123],[.168,3.123],[.108,2.968],[-.108,2.968]],.631,.104,ridge)
 const head=joint('Helmet',torso,[0,4.799,0])
 loft(orbit?black:shell,[[4.847,.235,.255],[4.977,.393,.439],[5.294,.504,.554],[5.784,.555,.545],[5.995,.486,.471],[6.172,.269,.32],[6.204,.097,.121]],12,.8)
 const visor=(x,y)=>-.58*x*x+.086*(y-5.36)
 relief(K,[[-.49,5.736],[.49,5.736],[.45,5.354],[0,5.184],[-.45,5.354]],.64,.416,visor)
 const mask=(x,y)=>-.51*abs(x)-.39*max(0,5.253-y)
 relief(shell,[[-.297,5.397],[0,5.31],[.297,5.397],[.234,5.063],[.085,4.886],[-.085,4.886],[-.234,5.063]],.719,.231,mask)
 relief(orbit?gold:G,[[-.088,4.905],[0,5.041],[.088,4.905],[0,4.86]],.623,.128,ridge)
 // Thin comb at the rear avoids a featureless back when the camera is low.
 at([0,5.503,-.573],[0,PI,0],()=>{
  plate(under,[[-.25,.232],[.25,.232],[.209,-.061],[0,-.235],[-.209,-.061]],.02,.14)
  box(orbit?gold:teal,0,.069,.033,.197,.04,.036)
 })
 const pack=joint('Backpack',torso,[0,4.128,-.48])
 pod(under,0,4.07,-.692,.954,1.09,.72,.18,10)
 plate(black,[[-.25,4.674],[.25,4.674],[.253,3.83],[0,3.18],[-.253,3.83]],-.867,.345)
 at([0,4.067,-1.231],[0,PI,0],()=>{
  relief(orbit?gold:steel,[[-.172,.53],[.172,.53],[.193,.032],[0,-.691],[-.193,.032]],.026,.21,ridge)
  jewel(orbit?teal:air?gold:blast?8:7,0,.024,.066,.087,.251)
 })
 for(let s of [-1,1]){
  side=s
  const R=sword||(air&&s<0),C=R?red:blue,L=R?7:8,F=R?wine:indigo,lr=s<0?'R':'L'
  const link=(name,parent,x,y,z)=>joint(name+'_'+lr,parent,[s*x,y,z])
  frame(([x,y,z])=>[s*x,y,z],()=>{
   g=head
   crest(orbit?gold:red,orbit?
    [[5.508,.823,.571,.056],[5.833,.688,.296,.122],[6.153,.414,-.131,.066],[6.277,-.29,-.318,.006]]:
    [[5.528,.848,.53,.069],[5.873,.712,.297,.139],[6.311,.305,-.189,.112],[6.736,-.316,-.375,.006]])
   if(orbit){
    crest(pearl,[[5.872,.573,.134,.19],[6.243,.332,-.489,.215],[6.712,-.65,-.692,.013]])
    relief(pearl,[[.19,5.861],[.354,6.139],[.34,6.311],[.258,6.187],[.091,5.976]],.547,.265,(x,y)=>-.414*x-.59*(y-6))
    relief(pearl,[[.086,5.742],[.289,6.148],[.626,6.45],[.521,6.012],[.364,5.79]],.576,.334,(x,y)=>-.753*x-.57*(y-5.94))
    relief(teal,[[.121,5.924],[.289,6.167],[.351,6.218],[.222,5.932]],.624,.157,(x,y)=>-.753*x-.57*(y-5.94))
   }else{
    relief(gold,[[0,5.709],[.082,5.806],[.07,5.906],[0,5.895]],.794,.14,(x,y)=>-.713*(y-5.776)-.231*x)
   }
   relief(teal,[[.041,5.43],[.126,5.529],[.437,5.616],[.342,5.478],[.161,5.418]],.668,.056,visor)
   relief(13,[[.119,5.45],[.177,5.499],[.36,5.558],[.29,5.493]],.678,.026,visor)
   // The brow runs forward over the eye, then turns into a swept side blade.
   const brow=(x,y)=>-.326*x-.41*x*x-.17*(y-5.61)
   relief(shell,[[0,5.42],[.018,5.661],[.391,5.862],[.831,6.078],[.614,5.729],[.311,5.587]],.799,.263,brow)
   relief(orbit?gold:amber,[[.645,5.968],[.843,6.099],[.74,5.937]],.809,.142,brow)
   relief(shell,[[.231,5.274],[.487,5.485],[.481,5.08],[.215,4.947]],.63,.39,x=>-.38*x)
   if(orbit){
    cyl(black,.509,5.354,-.05,.26,.194,'x',12)
    cyl(gold,.613,5.354,-.05,.239,.064,'x',12)
    cyl(D,.652,5.354,-.05,.177,.049,'x',12)
    plate(pearl,[[.333,5.584],[.632,5.882],[.698,5.713],[.45,5.386]],.128,.473)
   }else{
    pod(W,.51,5.356,.005,.22,.535,.598,.154,8)
    box(K,.626,5.356,.066,.065,.322,.245)
    for(let k of [-1,0,1])box(G,.66,5.349+k*.082,.067,.032,.027,.18)
   }
   if(blast&&s>0){
    link('Optic',head,.666,5.475,.037)
    line(steel,[[.672,5.46,.04],[.659,5.46,.671],[.305,5.46,.85]],.078,.101)
    for(const [z,r,c] of [[.814,.193,navy],[.92,.161,S],[.957,.138,black],[.981,.111,8],[1,.058,teal]])cyl(c,.297,5.482,z,r,.067,'z',12)
   }
   g=torso
   const pc=x=>-.348*x*x
   relief(chest,[[.19,4.313],[.408,4.53],[.899,4.423],[.741,3.949],[.331,3.867]],.624,.361,pc)
   relief(orbit?pearl:chest,[[.259,4.36],[.643,4.632],[.886,4.536],[.784,4.349],[.33,4.249]],.678,.347,pc)
   relief(K,[[.348,4.197],[.786,4.305],[.696,4.054],[.368,3.997]],.653,.158,pc)
   relief(orbit?red:gold,[[.399,4.164],[.709,4.232],[.684,4.147],[.405,4.087]],.669,.059,pc)
   relief(orbit?steel:shell,[[.163,3.717],[.438,3.829],[.509,3.646],[.41,3.249],[.218,3.171]],.464,.499,pc)
   g=body
   const skirt=orbit?pearl:sword?red:blue
   relief(skirt,[[.183,3.135],[.585,3.046],[.827,2.506],[.324,2.627],[.213,2.426]],.54,.746,x=>-.276*x)
   relief(orbit?black:shell,[[.208,3.147],[.472,3.121],[.693,2.891],[.418,2.962],[.212,2.725]],.557,.242,x=>-.276*x)
   if(orbit)jewel(gold,.46,2.991,.467,.041,.08)
   pod(orbit?black:skirt,.342,2.832,-.351,.572,.474,.349)
   const hip=link('Hip',body,.365,2.663,0)
   at([.453,2.145,0],[0,0,.151],()=>{
    pod(K,0,0,0,.432,1.185,.457)
    loft(orbit?black:W,[[-.417,.20,.199],[-.353,.235,.264],[.258,.281,.279],[.416,.207,.214]],8,.53)
    relief(orbit?steel:I,[[.152,.305],[.266,.254],[.225,-.371],[.131,-.253]],.191,.382)
    if(orbit)relief(pearl,[[.087,.289],[.234,.246],[.239,-.29],[.183,-.154]],.216,.219)
   })
   const knee=link('Knee',hip,.533,1.619,.01)
   cyl(D,.533,1.61,.004,.26,.477,'x',10)
   cyl(orbit?gold:steel,.533,1.61,.004,.154,.496,'x',10)
   at([.602,1.013,0],[0,0,.119],()=>{
    const calf=orbit?pearl:air?blue:C,skin=(x,y)=>-.25*abs(x)-.235*abs(y-.077)
    loft(orbit?black:calf,[[-.657,.212,.237],[-.214,.258,.296],[.161,.36,.373],[.398,.291,.305],[.493,.178,.201]],10,.675)
    for(const face of [0,PI]){
     at([0,0,0],[0,face,0],()=>{
      relief(orbit?black:calf,[[-.246,.444],[.252,.454],[.367,.141],[.232,-.534],[0,-.622],[-.244,-.454],[-.342,.145]],.484,.209,skin)
      if(orbit){
       relief(pearl,[[-.319,.151],[-.21,.445],[.271,.522],[.342,.19],[.225,-.337],[.092,-.091],[-.14,.186],[-.232,-.021]],.518,.211,skin)
       relief(gold,[[.226,.269],[.309,.214],[.257,.033],[.187,.204]],.547,.093,skin)
       ribbon(steel,[[-.118,.106,.024],[0,-.156,.057],[.042,-.484,.002]],.527,skin)
      }else if(sword){
       // Two tongues share a stem, tapering into the white slipstream.
       ribbon(W,[[-.198,-.397,.001],[-.16,-.251,.033],[-.059,-.093,.068],[.108,.019,.084],[.213,.139,.057],[.238,.243,.025],[.18,.344,.001]],.507,skin)
       ribbon(W,[[-.181,-.294,.002],[-.182,-.114,.042],[-.249,.064,.041],[-.22,.2,.002]],.508,skin)
       ribbon(W,[[.041,-.496,.001],[.079,-.254,.032],[.218,-.111,.025],[.265,.006,.001]],.511,skin)
      }else{
       // Crest, inward curl and the smaller, receding wave.
       ribbon(W,[[-.197,-.409,.001],[-.182,-.238,.039],[-.132,-.081,.067],[-.036,.051,.079],[.086,.14,.078],[.178,.128,.07],[.231,.067,.058],[.232,-.001,.043],[.192,-.059,.032],[.134,-.079,.023],[.087,-.043,.013],[.101,-.011,.001]],.511,skin)
       ribbon(W,[[.157,-.381,.001],[.095,-.282,.021],[-.124,-.196,.052],[-.241,-.045,.04],[-.277,.152,.001]],.516,skin)
       jewel(W,.229,-.124,.371,.026,.041)
      }
     })
    }
    if(!orbit){
     at([.296,0,0],[0,PI/2,0],()=>{
      ribbon(W,[[-.215,-.162,.001],[-.153,.051,.049],[.014,.187,.089],[.14,.133,.058],[.221,.019,.003]],.08,(_,y)=>-.21*abs(y-.1))
     })
    }
    const rim=x=>-.454*abs(x)
    relief(orbit?black:W,[[-.24,.646],[0,.805],[.211,.65],[.256,.352],[0,.158],[-.21,.352]],.479,.355,rim)
    relief(orbit?steel:C,[[-.167,.678],[0,.858],[.177,.659],[.206,.34],[0,.216],[-.17,.388]],.523,.437,rim)
    if(orbit)jewel(gold,0,.527,.535,.066,.173)
    relief(orbit?black:shell,[[-.302,-.411],[0,-.29],[.287,-.411],[.25,-.687],[0,-.581],[-.257,-.69]],.413,.691,rim)
    cyl(orbit?gold:S,.254,-.545,0,.143,.106,'x',10)
    cyl(orbit?red:K,.308,-.545,0,.097,.055,'x',10)
   })
   link('Foot',knee,.69,.429,.008)
   at([.681,0,.063],[0,.127,0],()=>{
    pod(K,0,.081,.085,.747,.162,1.174,.22,8,.426)
    loft(orbit?black:C,[[.114,.383,.604,.094],[.222,.363,.61,.088],[.437,.264,.418,.002]],8,.47)
    relief(orbit?black:shell,[[-.282,.239],[0,.227],[.285,.239],[.216,.468],[0,.542],[-.214,.468]],.738,.549,(x,y)=>-.165*abs(x)-.922*(y-.205))
    if(orbit)relief(red,[[.24,.292],[.362,.367],[.296,.154],[.217,.131]],.346,.241,x=>-.37*x)
    if(orbit)ribbon(gold,[[0,.248,.033],[0,.481,.023]],.755,(_,y)=>-.922*(y-.205))
   })
   const arm=link('Shoulder',torso,1.006,4.283,0)
   at([1.027,4.014,.008],[0,0,.09],()=>{
    pod(D,0,0,0,.409,.901,.434)
    pod(orbit?black:shell,0,-.164,0,.427,.468,.456,.15,8)
    const cap=orbit?pearl:W
    const shoulder=[[ -.307,.336],[.223,.581],[.485,.612],[.42,.168],[.237,.014],[-.207,.081]]
    for(let a of [0,PI])at([0,0,0],[0,a,0],()=>{
     const flip=a? -1:1
     const panel=(c,p,z,t)=>plate(c,p.map(([x,y])=>[x*flip,y]),z,t,.117,x=>-.28*abs(x))
     panel(under,[[-.328,.322],[.288,.516],[.422,.163],[.274,-.061],[-.217,.009]],.319,.411)
     panel(orbit?black:chest,shoulder,.351,.348)
     panel(cap,orbit?[[-.302,.344],[.657,.872],[.429,.375],[.209,.131],[-.236,.148]]:
       [[-.288,.33],[.247,.604],[.359,.578],[.283,.206],[-.194,.105]],.408,.374)
     if(orbit){
      panel(red,[[.43,.698],[.653,.873],[.55,.676]],.403,.081)
      cyl(gold,.111*flip,.376,.361,.151,.119,'z',10)
      cyl(black,.111*flip,.376,.428,.11,.056,'z',10)
     }else panel(air?red:W,[[.254,.565],[.493,.614],[.46,.469],[.319,.464]],.439,.219)
    })
   })
   const elbow=link('Elbow',arm,1.091,3.507,0)
   cyl(K,1.093,3.513,.019,.208,.383,'x',10)
   at([1.166,3.048,.138],[-.235,0,.157],()=>{
    pod(under,0,0,0,.439,.883,.432)
    loft(orbit?black:W,[[-.291,.202,.213],[-.178,.238,.24],[.239,.28,.251],[.37,.215,.19]],8,.593)
    const plane=x=>-.444*x
    relief(orbit?pearl:air?R?red:blue:C,[[.008,.208],[.236,.415],[.322,.271],[.235,-.3],[.039,-.219]],.305,.416,plane)
    if(orbit)relief(gold,[[.102,-.077],[.196,.216],[.263,.087],[.196,-.192]],.322,.094,plane)
    else relief(W,[[.008,.164],[.201,.328],[.079,.088],[.091,-.206],[.002,-.177]],.321,.137,plane)
   })
   const hand=link('Wrist',elbow,1.228,2.636,.21)
   pod(black,1.235,2.491,.251,.421,.418,.419,.184,8)
   for(let i=0;i<3;i++)box(D,1.108+.121*i,2.425,.425,.105,.219,.132)
   pod(steel,1.059,2.541,.392,.152,.179,.195)
   if((air||orbit)&&s<0){
    link('Rifle',hand,1.22,2.483,.46)
    at([1.223,2.513,.484],[.751,0,.58],()=>{
     box(K,0,.03,-.226,.132,.221,.45)
     box(black,0,-.517,0,.32,1.477,.416)
     box(steel,0,-1.397,0,.207,.668,.246)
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
   g=pack
   pod(orbit?black:navy,.499,4.124,-.777,.407,1.375,.633,.119,8)
   box(orbit?gold:air?gold:L,.494,4.099,-1.091,.119,.487,.061)
   if(!orbit){
    const wing=link(air?'Wing':sword?'Boomerang':'Fluke',pack,.542,4.21,-.795)
    const wingColor=blast?blue:red
    // Short upper rudder paired with the long downward foil.
    const slope=(x,y)=>-.313*(x-.611)-.128*abs(y-4.28)
    plate(navy,[[.484,4.179],[.783,4.845],[1.554,5.643],[1.327,4.64],[.914,4.018]],-.706,.357,.118,slope)
    plate(wingColor,[[.704,4.538],[1.538,5.661],[1.39,4.921],[1.181,4.503]],-.668,.466,.109,slope)
    plate(wingColor,[[.529,4.49],[1.022,4.381],[1.476,3.649],[1.901,1.929],[.924,3.256]],-.681,.31,.104,slope)
    plate(sword?red:W,[[.714,4.176],[1.36,3.724],[1.887,1.896],[1.189,2.961]],-.648,.381,.1,slope)
    if(sword){
     plate(28,[[.781,4.103],[1.202,3.583],[1.853,2.026],[1.127,3.179]],-.625,.469,.07,slope)
    }
    const nozzle=link(air?'Thruster':'Engine',wing,.737,3.983,-.949)
    pod(sword?red:blast?blue:navy,.768,3.978,-1.003,.46,1.061,.577,.14,8)
    cyl(steel,.769,3.81,-1.329,.216,.261,'z',8)
    cyl(K,.769,3.81,-1.475,.177,.069,'z',8)
    cyl(air?amber:L,.769,3.81,-1.53,.122,.053,'z',8)
   }else{
    // A split, tapered aureole mounted on the backpack.
    link('Halo',pack,0,5.426,-1.212)
    for(let i=0;i<28;i++){
     function band(j,r){
      const t=j/28,a=.152+t*2.321
      const width=.007+.066*sin(t*PI)**.77
      return [sin(a)*(1.588+width*r),5.426+cos(a)*(1.588+width*r),-1.237+.047*abs(r)]
     }
     for(const k of [-1,0]){
      const a=band(i,k),b=band(i,k+1),c=band(i+1,k+1),d=band(i+1,k)
      quad(k?gold:sun,a,b,c,d);quad(k?gold:sun,d,c,b,a)
     }
    }
    link('Mantle',pack,.595,4.276,-.814)
    pod(black,.769,4.337,-.877,.747,.792,.691,.16,8)
    plate(pearl,[[.491,4.27],[.814,4.943],[1.417,5.348],[1.038,4.424],[.705,4.043]],-.841,.525)
    plate(gold,[[.681,4.391],[1.341,5.225],[.933,4.485]],-.792,.615)
    // +Y is the drone's flight axis. Centre each leaf on its own origin for free flight.
    for(let i=0;i<4;i++){
     const len=orbitSpan[i],w=[.88,1,.96,.84][i]
     link('Feather'+i,pack,0,0,0)
     frame(([x,y,z])=>[x*w,(y-.5)*len,z],()=>{
      const camber=(x,y)=>-.29*abs(x)-.061*abs(y-.45)
      for(const turn of [0,PI])at(zero,[0,turn,0],()=>{
       const a=turn?-1:1
       const leaf=(c,shape,z,t)=>plate(c,shape.map(([x,y])=>[x*a,y]),z,t,.074,camber)
       leaf(black,[[-.165,0],[-.379,.288],[-.338,.547],[-.005,1],[.293,.679],[.368,.252],[.149,.036]],.164,.175)
       leaf(steel,[[.004,.085],[.425,.381],[.533,.719],[.236,.582],[.045,.384]],.19,.219)
       leaf(black,[[.007,.061],[.404,.396],[.553,.769],[.235,.593],[.071,.399]],.208,.209)
       leaf(gold,[[-.28,.213],[-.251,.574],[-.004,.994],[.239,.668],[.107,.413]],.19,.124)
       leaf(pearl,[[-.215,.397],[-.196,.624],[0,.966],[.199,.646],[.094,.477]],.214,.116)
       leaf(sun,[[-.245,.334],[-.204,.572],[-.012,.954],[-.129,.584]],.242,.106)
       leaf(black,[[-.279,.189],[.019,.09],[.292,.313],[.26,.581],[.089,.432],[-.243,.316]],.264,.169)
       leaf(gold,[[-.213,.251],[-.104,.209],[.093,.341],[-.061,.314]],.286,.115)
       leaf(i===0?red:gold,[[.157,.234],[.314,.322],[.382,.514],[.252,.395]],.272,.117)
      })
     })
    }
   }
   if(blast){
    link('WaveCannon',pack,.924,4.239,-.869)
    at([.924,4.239,-.869],[.124,0,-.196],()=>{
     cyl(steel,0,0,0,.284,.639,'x',10)
     pod(blue,0,.562,0,.548,1.504,.626,.099,8)
     box(W,0,.826,0,.572,.832,.661)
     box(blue,0,1.148,0,.603,.308,.697)
     box(amber,0,.519,.339,.249,.177,.048)
     cyl(black,0,2.042,0,.204,1.649,'y',12)
     cyl(steel,0,2.277,0,.216,.104,'y',12)
     cyl(S,0,2.866,0,.253,.266,'y',12)
     cyl(K,0,3.012,0,.199,.068,'y',12)
     cyl(indigo,0,3.055,0,.123,.034,'y',12)
    })
    link('Missiles',pack,1.237,4.04,-.821)
    pod(blue,1.237,4.04,-.821,.596,.614,.811,.17,8)
    box(black,1.237,4.04,-.409,.506,.489,.186)
    for(const u of [-1,1])for(const v of [-1,1]){
     cyl(steel,1.237+.116*u,4.04+.113*v,-.304,.101,.069,'z',8)
     cyl(8,1.237+.116*u,4.04+.113*v,-.256,.068,.048,'z',8)
    }
   }
  })
 }
 return parts
}
