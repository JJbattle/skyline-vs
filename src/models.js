// Armature and original panel geometry. One vertex-colored mesh per articulated link.
function robot(id){
if(!id)return cinderRobot()
const base=group(S),body=group(base,0,3),torso=group(body),head=group(torso,0,2.15,.04),pack=group(torso,0,1.32,-.98)
const legs=[],knees=[],arms=[],elbows=[],pods=[],wings=[],jets=[],blades=[],feet=[]
const I=0x101629, D=0x232c41, F=0x47526c, M=0x8798b2,W=0xf4f8ff,B=0xbacde2,
 C=id?0x2753df:0xe72a39, A=id?0x458aff:0xff5934,H=id?0x172e80:0x8e1632,
 L=id?0x36ffff:0xffbf26, Y=0xffb01f
const geo=new Map, mat=new T.MeshBasicMaterial({vertexColors:true})
function plate(g,x,y,z,w,h,d,color,rz=0,rx=0,taper=1,dz=0){
 let a=geo.get(g)
 if(!a)geo.set(g,a={v:[],c:[]})
 const first=a.v.length
 const euler=new T.Euler(rx,0,rz),rgb=new T.Color(color)
 function section(j,scale){
  let xx=w/2*scale*(j>0?taper:1),zz=d/2*scale*(j>0?Math.sqrt(taper):1)
  return [[.72,1],[-.72,1],[-1,.62],[-1,-.62],[-.72,-1],[.72,-1],[1,-.62],[1,.62]]
   .map(([u,v])=>new V(u*xx,h/2*j,v*zz+dz*j/2).applyEuler(euler).add(new V(x,y,z)))
 }
 function face(a1,a2,a3,a4){
   const n=a2.clone().sub(a1).cross(a3.clone().sub(a1)).normalize()
   let shade=.58+.42*n.y-.16*n.x+.13*Math.abs(n.z)
   if(color===L||color===0xffffff)shade=1
   for(let p of a4?[a1,a2,a3,a3,a4,a1]:[a1,a2,a3]){a.v.push(p.x,p.y,p.z);a.c.push(rgb.r*shade,rgb.g*shade,rgb.b*shade)}
 }
 const s=1-Math.min(.4,.19*Math.min(w,d)/h),b=section(-1,.88),u=section(s,1),t=section(1,.84)
 for(let i=0;i<8;i++){
   let k=(i+1)%8
   face(b[i],u[i],u[k],b[k]);face(u[i],t[i],t[k],u[k])
 }
 for(let k=1;k<7;k++){face(b[0],b[k],b[k+1]);face(t[0],t[k+1],t[k])}
 // Reverse-wound, slightly expanded shells trace an ink silhouette.
 if(Math.min(w,h,d)>.25&&color!==L){
  let end=a.v.length
  const ink=new T.Color(0x101728)
  for(let i=first;i<end;i+=9)for(let k of [6,3,0]){
   const v=new V(a.v[i+k]-x,a.v[i+k+1]-y,a.v[i+k+2]-z)
   v.setLength(v.length()+.042)
   a.v.push(x+v.x,y+v.y,z+v.z);a.c.push(ink.r,ink.g,ink.b)
  }
 }
}
const part=g=>(...args)=>plate(g,...args)
const p=part(torso),q=part(head),a=part(body),r=part(pack)
a(0,0,0,1.46,.52,1,I)
a(0,0,.53,.46,.47,.34,C,0,0,1.55)
p(0,.79,0,1.21,1.13,.98,D,0,0,1.25)
for(let i=0;i<3;i++)p(0,.34+i*.24,.52-i*.02,.9,.19,.21,i===2?F:I,0,0,1.2)
p(0,1.38,0,1.64,1.12,1.23,I,0,0,1.48)
p(0,1.34,.57,.74,.91,.53,H,0,0,1.9,.22)
p(0,1.32,.83,.19,.55,.154,L,0,0,2.45,.18)
p(0,1.8,0,1.37,.27,1.19,F)
p(0,1.98,0,.63,.52,.66,I)
q(0,.23,0,1.02,.96,1.03,I,0,0,1.17)
q(0,.57,-.1,1.24,.67,1.09,id?C:W,0,0,.76,-.24)
q(0,.33,.54,.94,.19,.16,L,0,0,1.09)
q(0,.51,.53,.71,.19,.36,D,0,0,1.5)
q(0,.13,.5,.41,.39,.36,F,0,0,1.18)
q(0,.04,.59,.2,.27,.23,C,0,0,1.35)
q(0,.79,-.25,.26,id?.67:.83,1,id?Y:C,0,-.42,.48,-.53)
q(0,.71,.42,.18,.26,.16,L)
if(id){
 q(0,.79,-.66,.21,.58,1.36,L,0,-.23,.41,-.53)
 q(0,.67,.45,.21,.45,.17,Y,0,-.25,.38)
 q(0,.27,.69,.11,.26,.076,D,0,0,1.4)
 p(0,1.32,.92,.056,.31,.1,0xffffff,0,0,.34,.18)
 p(0,.78,.66,.23,.29,.28,Y,.78)
}else{
 q(0,.79,-.08,.38,.25,1.12,C,0,-.13,.84,-.33)
 q(0,.21,.68,.34,.06,.07,D)
 q(0,.09,.7,.28,.06,.07,D)
}
r(0,0,0,1.26,1.56,.94,D)
r(0,.08,-.47,.87,1.25,.33,I)
r(0,.03,-.64,.53,.53,.14,C,.785)
r(0,.03,-.74,.23,.23,.12,L,.785)
for(let s of [-1,1]){
 q(.49*s,.21,-.05,.27,.64,.87,id?B:W,-s*.17,.12,.92)
 q(.62*s,.34,-.2,.21,.4,.38,D)
 q(.69*s,.31,-.2,.12,.17,.23,L)
 if(id){
  q(s*.6,.51,-.23,.17,1.08,.41,Y,-s*.18,-.61,.41)
  q(s*.52,.08,.37,.16,.53,.49,B,-s*.37,-.28,.91)
  p(.46*s,1.48,.89,.14,.86,.22,Y,-s*.68,.1,1.46)
  p(.51*s,1.59,.83,.24,.72,.31,C,-s*.63,.1,1.12)
 }else{
  q(.48*s,.63,-.51,.17,.74,.47,C,-s*.23,-.84,.36)
  q(.59*s,.01,.29,.12,.71,.61,W,-s*.08,-.22)
  p(.32*s,1.28,.83,.14,.6,.24,W,-s*.39,.26,.54)
 }
 q(.34*s,.46,.53,.52,.13,.21,W,s*.19,.1)
 p(.71*s,1.46,.52,.83,.76,.73,C,-s*.35,.2,1.46)
 p(.81*s,1.7,.85,1,.21,.21,id?Y:W,s*.29)
 p(.8*s,1.39,.91,.47,.24,.12,I,s*.27)
 for(let k=0;k<2;k++)p((.8-k*.043)*s,1.32+k*.114,.974,.41,.064,.064,k?M:L,s*.27)
 p(1.08*s,1.46,-.21,.46,.85,1.03,H,0,0,1.22)
 a(.48*s,-.21,.56,.72,.97,.36,id?B:W,s*.14,-.25,.75)
 a(.46*s,-.42,.78,.51,.14,.07,D,s*.14)
 a(.96*s,-.27,-.08,.44,id?1.83:1.27,1.13,C,s*.27,-.17,.95)
 if(id){
  a(s*1.01,-.34,.23,.27,1.53,.72,C,s*.29,-.19,.96)
  a(s*1.26,-.83,.48,.19,.41,.44,Y,s*.29,-.19,.84)
 }
 a(1.15*s,-.47,-.3,.31,.84,.48,D,s*.27,-.15,.85)
 a(.52*s,-.21,-.55,.87,.86,.37,F,s*.2,.38,.72)
 const leg=group(body,.53*s,-.14),knee=group(leg,0,-1.15,0),foot=group(knee,0,-1.31,0)
 legs.push(leg);knees.push(knee);feet.push(foot)
 let f=part(leg),n=part(knee),b=part(foot)
 f(0,-.51,0,.62,1.16,.66,F)
 f(0,-.55,0,.76,.76,.83,id?B:W,0,0,1.11)
 n(0,.02,0,.8,.58,.76,I)
 n(0,-.71,-.08,.57,1.09,.73,W,0,0,1.54)
 n(0,-.6,-.44,.65,.96,.52,id?C:F,0,-.21,1.21)
 n(0,-.89,-.77,.44,.19,.1,L)
 n(0,-.49,.32,.41,1.09,.38,id?M:B,0,0,1.46,.18)
 n(0,-.11,.47,.42,.76,.42,C,0,.17,1.3,.13)
 n(0,.11,.7,.37,.088,.085,L)
 if(id){
  n(.36*s,-.38,-.2,.15,1.32,.72,A,-s*.19,-.57,.78)
  n(.36*s,-.4,-.09,.19,1.17,.72,D,-s*.19,-.57,.78)
  n(.02*s,-.75,.49,.13,.54,.14,Y,-s*.13,-.15,1.12,.14)
 }else{
  n(-.12*s,-.65,.54,.29,.21,.08,I,0,0,1.12,.06)
  for(let j=0;j<2;j++)n(s*(-.16+.095*j),-.65,.586,.045,.144,.045,L,-s*.25,.23)
 }
 n(s*.37,-.57,-.24,.25,1,.5,C,-s*.19,-.3,.54)
 n(0,-1.17,0,.56,.51,.69,D)
 b(0,-.22,.13,.89,.27,1.6,I)
 b(0,-.047,.34,.86,.33,1.24,C,0,-.12,.79)
 b(0,.09,.27,.76,.31,.65,B,0,.29,.77)
 b(0,-.09,-.41,.8,.51,.48,H)
 const arm=group(torso,1.51*s,1.56,0),elbow=group(arm,0,-1.18,0)
 arms.push(arm);elbows.push(elbow)
 f=part(arm);n=part(elbow)
 // Recessed rear shoulder vents, visible from the chase camera.
 f(.23*s,.21,-.74,.81,.42,.16,I,-s*.27)
 for(let slot=-1;slot<=1;slot++)
  f((.23+slot*.22)*s,.21-slot*.06,-.835,.105,.28,.06,L,s*(id?.32:-.48))
 f(0,-.48,0,.55,1.42,.6,D)
 f(.09*s,-.76,0,.61,.58,.74,B)
 f(.22*s,.02,0,1.08,.86,1.21,H,-s*.1,.08,1.18)
 f(.19*s,.23,0,1.12,.7,1.43,id?C:W,-s*.27,.04,1.32)
 if(id){
  f(.55*s,.52,-.16,.55,1.48,1.04,C,-s*.67,-.32,.27)
  f(.68*s,.45,-.21,.55,1.08,1.12,W,-s*.48,-.34,.21)
  f(.68*s,.45,.13,.16,1.37,.49,Y,-s*.72,-.38,.18)
  f(.72*s,-.03,.17,.38,.67,.87,C,s*.25,-.25,.79)
 }else{
  f(.55*s,.46,-.12,.58,.91,1.27,C,-s*.51,-.27,.75)
  f(.61*s,.36,.22,.61,.42,1.02,W,-s*.13,-.12,.93)
  f(.81*s,.08,.25,.37,.23,1,C,.21*s)
  for(let j=0;j<2;j++)f(s*(.65+.14*j),.32,.73,.07,.17,.057,D,-s*.14)
 }
 f(.27*s,.13,.68,.87,.15,.17,D,s*.25)
 f(.36*s,.18,.77,.46,.068,.071,L,s*.25)
 f(.74*s,.06,-.25,.37,.61,.79,F,-s*.16)
 n(0,.01,0,.66,.49,.65,I)
 n(.02*s,-.58,.09,.57,1,.7,id?C:W,0,0,1.46)
 n(.26*s,-.51,0,.44,1.35,.78,id?W:C,-.16*s,-.22,1.26)
 n(.31*s,-.53,.41,.2,.61,.14,D,-.16*s,-.12)
 n(.31*s,-.53,.5,.066,.44,.07,L,-.16*s,-.12)
 if(id){
  n(.38*s,-.28,-.24,.22,1.49,.67,C,-s*.21,-.49,.54)
  n(.47*s,-.34,-.29,.19,1.27,.67,Y,-s*.21,-.49,.54)
 }else{
  n(s*.54,-.52,-.12,.22,.71,.82,D,-.17*s,-.26)
  n(s*.54,-.54,.24,.23,.44,.21,C,-.17*s,-.26)
 }
 n(0,-1.17,.12,.52,.5,.59,I)
 for(let j=0;j<3;j++)n(.06*s,-1.32+j*.14,.39,.43,.099,.15,F)
 n(.29*s,-1.15,.14,.089,.47,.4,D)
 n(.34*s,-1.12,.14,.045,.19,.19,L,.78)
 // Stylized unit insignia inlaid on the outside of each pauldron.
 f(s*.912,.01,.03,.11,.29,.58,I,s*.1)
 for(let index=0;index<=id;index++)f(s*.983,.04,-.09*id+.18*index,.058,.19,.084,L,s*.1,-.38)
 n(.14*s,-.26,-.48,.34,.9,.32,F,-.1*s,-.21,.92)
 n(.14*s,-.32,-.7,.18,.54,.17,L,-.1*s,-.21,.65)
 if(!id){f(.2*s,.06,.766,.27,.058,.07,I,s*.25)}
 const blade=group(elbow,0,-1.2,.35);blades.push(blade)
 plate(blade,0,0,1.91,id?.27:.43,4,.16,L,0,Math.PI/2,.06)
 plate(blade,0,0,1.89,id?.12:.21,3.8,.195,0xffffff,0,Math.PI/2,.075)
 plate(blade,0,0,.34,.98,.26,.24,H,.27,Math.PI/2,.81)
 plate(blade,0,0,.42,.72,.13,.28,Y,.27,Math.PI/2,.66)
 blade.visible=false
 const wing=group(pack,.57*s,0,0);wings.push(wing)
 f=part(wing)
 f(.36*s,0,-.12,.83,2.13,1.08,I,-.21*s)
 f(.45*s,.21,-.18,.74,1.87,1.18,C,-.21*s)
 f(.46*s,.26,-.77,.38,1.33,.17,D,-.21*s)
 for(let k=-1;k<2;k++)f((.46+.06*k)*s,.24+.29*k,-.89,.31,.13,.124,L,-.21*s)
 f(.22*s,-.91,-.43,.82,.73,.86,F,0,.48,.75)
 f(.22*s,-1.17,-.75,.66,.58,.65,I,0,.61,.87)
 f(.22*s,-1.39,-.91,.54,.17,.52,L,0,.61,.87)
 const jet=group(wing,.22*s,-1.4,-.93);jets.push(jet)
 plate(jet,0,-1.06,0,.04,2.4,.055,L,0,0,12)
 plate(jet,0,-.54,0,.1,1.44,.11,0xffffff,0,0,4)
 jet.rotation.x=.85;jet.visible=false
 if(!id){
  f(1.11*s,.99,-.33,.82,3.13,.77,D,-s*.56,-.57,.46)
  f(1.42*s,1.37,-.11,.44,3.39,.48,C,-s*.52,-.57,.17)
  f(1.23*s,1.21,-.58,.36,3.02,.44,W,-s*.57,-.57,.19)
  f(1.07*s,.92,-.81,.13,2.1,.15,L,-s*.58,-.57,.66)
  f(1.37*s,-.71,-.41,.22,2.38,.69,H,s*.86,.35,3.1)
  f(1.53*s,-.69,-.63,.18,2.32,.53,A,s*.86,.35,2.75)
 }else{
  f(.96*s,.11,-.2,.31,2.31,.42,Y,-s*1.38,-.17,.64)
  for(let k=0;k<4;k++){
   let pod=group(pack);pods.push(pod)
   const v=part(pod)
   v(0,0,0,.69,2.57,.42,H,0,-.12,.32)
   v(.15*s,.13,0,.44,2.71,.46,C,0,-.12,.28)
   v(.04*s,.17,-.2,.32,2.59,.17,A,0,-.12,.28)
   v(.21*s,.42,-.22,.11,2.36,.13,L,0,-.12,.47)
   v(-.18*s,-.19,0,.19,1.99,.5,W,0,-.12,.53)
   v(0,-.64,0,.62,.22,.59,Y)
   v(.1*s,.14,.24,.16,1.76,.12,L,0,-.12,.29)
  }
 }
}
for(const [joint,{v,c}] of geo){
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
 mesh(joint,geometry,mat,0,0,0)
}
geo.clear()
const shadow=ring(S,0,.07,0,2,2,I);shadow.material.transparent=true;shadow.material.opacity=.29
const tip=group(blades[0],0,0,3.91),muzzle=group(elbows[0],0,-1.69,.17)
const joints=[torso,head,...arms,...elbows]
const previous=joints.map(j=>j.quaternion.clone())
let lastKind=''
function pose({time=0,dt=0,menu=false,selected=false,move=0,strafe=0,air=false,guard=false,boost=false,mode=0,split=0,fire=0,hit=0,down=0,kind='',phase=0,special=0,side=1}={}){
 if(kind!==lastKind&&kind)joints.forEach((j,i)=>previous[i].copy(j.quaternion))
 lastKind=kind
 const sin=Math.sin,PI=Math.PI,flap=sin(time*2.25),run=Math.min(1,Math.hypot(move,strafe)),stride=sin(time*12)*run
 const cut=kind==='cut',back=kind==='back',finish=kind==='finish',thrust=kind==='thrust',
       rise=kind==='rise',spin=kind==='spin',dive=kind==='dive',burst=kind==='burst'
 const atk=kind?Math.min(1,phase*6,(1-phase)*4.5):0
 const u=Math.max(0,Math.min(1,(phase-.25)*1.9)),swing=u*u*(3-2*u),arc=(swing-.5)*2
 const lock=Math.min(1,fire*4),stun=Math.min(1,hit*2),fall=Math.min(1,down*3.7)
 const fold=special*special*(3-2*special),wingsOut=id?0:(mode?1-fold:fold)
 const turn=phase<.52?phase/.52*.95:.95+(phase-.52)/.48*.05
 body.position.y=3-(air?0:run*.12)-fall*2.09+(menu?.066*flap:0)
 body.rotation.set(-1.41*fall-.25*stun+(boost?.64:0)+.14*move+.18*atk,0,-strafe*(boost?.45:.18)+stun*.14)
 torso.rotation.set(-.09*stun+.06*run+(finish?.56*arc:rise?-.45*arc:dive?.68:thrust?.32:0)*atk,
  (spin?side*PI*2*turn:(cut||back||burst)?(back?-1:1)*arc*1.19*atk:thrust?.31*atk:lock*.21)+.11*stride+(menu?(id?-.21:.23):0),
  (cut?.24:back?-.27:rise?.31:finish?-.11:0)*atk)
 head.rotation.set(-body.rotation.x*.48+(menu?.12:0),spin?0:-torso.rotation.y*.67,-torso.rotation.z*.52)
 torso.position.y=split*1.45
 pack.rotation.z=0
 for(let j=0;j<2;j++){
  const s=j?1:-1,l=legs[j],k=knees[j],f=feet[j],a=arms[j],e=elbows[j]
  let lift=(air||boost)?(j?.19:.98):Math.max(0,-stride*s)*.49
  let bend=Math.max(0,s*stride)*.34
  l.rotation.set((boost?.41:.03)+stride*.53*s-lift+(j?.29:-.65)*atk+.31*fall+.18*stun,s*.12,s*(.14+.07*run+.08*atk))
  k.rotation.x=lift*.68+bend+atk*(j?.44:.38)+.08
  f.rotation.x=(air||boost?.41:0)-.15*bend
  if(menu){
   l.rotation.x+=(j?.2:-.14)*(id?1:-1)
   l.rotation.z+=s*(id?.025:.09)
   k.rotation.x+=j?.04:.1
   f.rotation.x+=(j?-.15:.08)*(id?1:-1)
  }
  let ax=.17*s*stride+(boost?.42:0)+.07*flap,ay=0,az=s*(.18+.055*flap+stun*.43),ex=-.21
  if(menu){
   if(id){
    ax+=j?-.16:.26;az+=s*(j?.28:.21);ex-=j?.49:.23;ay+=j?.19:0
   }else{
    ax+=j?.42:.2;az+=s*(j?.18:.12);ex-=j?.72:.99;ay+=j?-.26:.59
   }
  }
  if(!j&&lock){ax-=1.2*lock;ay+=.15*lock;ex-=.17*lock}
  if(j&&lock&&id){az+=.42*lock;ex-=.59*lock}
  if(kind&&(!j||burst||spin||mode===2)){
   const handSide=j?-1:1
   const aim=(finish?-1.48+1.32*arc:rise?-1.31-1.28*arc:dive?-1.08+.94*arc:thrust?-1.43:-1.33+.22*arc)
   ax+=(aim-ax)*atk
   ex+=((thrust?-.13-.97*(1-swing):-.22)-ex)*atk
   ay+=((cut||back||burst)?arc*(back?-1:1)*.41+.23:spin?handSide*-.42:.18)*atk
   az+=s*((spin?.82:.21)-.18)*atk
  }else if(j&&kind){az+=s*.44*atk;ax+=.52*atk;ex-=.36*atk}
  if(guard){ax=-1.16;ex=-1.04;ay=-s*.57;az=-s*.24}
  else if(id&&kind&&j){az+=atk*.5;ax-=.64*atk}
  a.rotation.set(ax+stun*.21,ay,az,'YZX')
  e.rotation.x=ex
  const blade=blades[j]
  blade.visible=!!kind&&(!j||spin||burst||mode===2||(id&&back))
  blade.rotation.x=1.57+(thrust?-.37:-.09)
  blade.scale.z=.2+.82*atk
  blade.rotation.y=0
  if(guard){
   blade.visible=true;blade.scale.z=1.18
   a.rotation.x+=Math.sin(time*17+j*Math.PI)*.5
   blade.rotation.y=s*Math.cos(time*17)*1.24
  }
  if(kind==='sweep'){
   const sweep=T.MathUtils.smoothstep(phase,.21,.40)
   if(!j){body.position.y-=.67*atk;torso.rotation.x+=.46*atk;torso.rotation.y=(sweep-.5)*2.2*atk}
   l.rotation.x+=(j?.57:-.55)*atk;k.rotation.x+=(j?-.31:.96)*atk
   blade.visible=!j;blade.scale.z=.3+3.1*atk
   a.rotation.x-=.52*(1-sweep)*atk
   blade.rotation.y=(sweep-.5)*2.25*atk
   blade.rotation.x-=.82*(1-sweep)*atk
  }
  wings[j].rotation.z=s*(-wingsOut*.72+.05*flap-(menu&&!id?.07:0)+(boost?-.15:0)+(!id?.12*sin(PI*special):0))
  wings[j].position.x=s*(.57+wingsOut*.97)
  jets[j].visible=boost||air||!!kind||(menu&&selected)
  jets[j].scale.y=(boost?1.64:menu?.4:.77)*(1+.14*sin(time*32+j))
  jets[j].rotation.x=boost?.84:.85
  if(id){
   const out=Math.max(0,Math.min(1,4*special,(1-special)*6))
   for(let n=0;n<4;n++){
    const pod=pods[j*4+n],angle=n*.68-1.02+sin(time*1.36+n*.3)*.063
    const dst=2.78+.11*flap+out*1.58+(spin||burst?.6*atk:0)
    pod.position.set(s*(.76+dst*Math.cos(angle)),dst*Math.sin(angle),-.55+out*(3.6+sin(time*6+n*.4)))
    pod.rotation.set(-.19+out*1.79,s*out*-.2,s*(-1.52+angle)*(1-out))
   }
  }
 }
 // Blend from the last rendered pose, reaching full motion before contact.
 if(kind&&phase<.28){
  const weight=1-T.MathUtils.smoothstep(phase,0,.28)
  joints.forEach((j,i)=>j.quaternion.slerp(previous[i],weight))
 }
 shadow.position.set(base.position.x,.07,base.position.z)
 shadow.scale.setScalar(Math.max(.36,1-base.position.y*.027))
}
pose()
return {base,body,id,legs,arms,pack,pods,shadow,p:base.position,pose,tip,muzzle}
}
