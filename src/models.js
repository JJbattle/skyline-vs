// Orbit's eight feather meshes are also the sources of the flight clones in equipment.js.
function robot(id){
 if(!id)return cinderRobot()
 const base=group(S),r=makeRig(4,base),body=r.Pelvis,torso=r.Torso,head=r.Helmet,pack=r.Backpack
 const pair=key=>[r[key+'_R'],r[key+'_L']]
 const legs=pair('Hip'),knees=pair('Knee'),arms=pair('Shoulder'),elbows=pair('Elbow'),feet=pair('Foot')
 const blades=pair('Saber'),halos=pair('Halo')
 const pods=['R','L'].flatMap(s=>[0,1,2,3].map(i=>r['Feather'+i+'_'+s]))
 const jets=[-1,1].map(s=>{
  const nozzle=group(pack,s*.46,-.914,-.42)
  for(const [z,l,width,tint] of [[-.64,1.31,.072,0xffbf31],[-.31,.71,.115,0xfffce3]]){
   const m=mesh(nozzle,cube,new T.MeshBasicMaterial({color:tint}),0,0,z)
   m.scale.set(width,width,l)
  }
  return nozzle
 })
 const shadow=ring(S,0,.07,0,1.95,1.95,0x101629)
 shadow.material.transparent=true;shadow.material.opacity=.29
 const tip=group(blades[0],0,0,3.64),muzzle=group(r.Rifle_R,-.73,-1.029,1.393)
 const joints=[torso,head,...arms,...elbows],previous=joints.map(j=>j.quaternion.clone())
 let lastKind='',spread=0
 // Local +Y of each feather is the long axis, shared with updateDrones().
 function fan(j,s,open,time,boost,air,kind){
  const pulse=Math.sin(time*2.25),halo=halos[j]
  halo.scale.setScalar(.694+.306*open)
  halo.position.y=halo.userData.rest.y
  jets[j].visible=boost||air||!!kind
  jets[j].scale.z=(boost?1.65:.64)*(1+.14*Math.sin(time*32+j))
  jets[j].rotation.x=-.65
  for(let i=0;i<4;i++){
   const leaf=pods[j*4+i],[len,deployed]=orbitSpan[i]
   const angle=T.MathUtils.lerp(3.08-i*.119,deployed,open)+.015*pulse
   const sweep=.44*(1-open)+(boost?.18:0)
   leaf.rotation.set(-sweep,0,-s*angle,'ZXY')
   leaf.scale.y=.825+.175*open
   leaf.position.set(0,len*.5*leaf.scale.y,0).applyQuaternion(leaf.quaternion)
   leaf.position.y+=.2455-.2073*i
   leaf.position.x+=s*(.655+.075*i)
   leaf.position.z-=.581+(.113+.114*(1-open))*i
  }
 }
 function pose({time=0,dt=0,menu=false,move=0,strafe=0,air=false,guard=false,boost=false,fire=0,hit=0,down=0,kind='',phase=0,special=0,side=1}={}){
  if(kind!==lastKind&&kind)joints.forEach((j,i)=>previous[i].copy(j.quaternion))
  lastKind=kind
  const sin=Math.sin,PI=Math.PI,flap=sin(time*2.25),run=Math.min(1,Math.hypot(move,strafe)),stride=sin(time*12)*run
  const cut=kind==='cut',back=kind==='back',finish=kind==='finish',thrust=kind==='thrust',
        rise=kind==='rise',spin=kind==='spin',dive=kind==='dive',burst=kind==='burst'
  const atk=kind?Math.min(1,phase*6,(1-phase)*4.5):0
  const u=Math.max(0,Math.min(1,(phase-.25)*1.9)),swing=u*u*(3-2*u),arc=(swing-.5)*2
  const lock=Math.min(1,fire*4),stun=Math.min(1,hit*2),fall=Math.min(1,down*3.7)
  const target=menu?.982:special||b.cast?.key==='full'?1:boost?.74:guard?.17:air?.39:.054
  spread=menu||!dt?target:T.MathUtils.lerp(spread,target,1-Math.exp(-dt*9))
  r.Rifle_R.visible=!kind&&!guard
  muzzle.visible=r.Rifle_R.visible&&fire>.46
  const turn=phase<.52?phase/.52*.95:.95+(phase-.52)/.48*.05
  body.position.y=body.userData.rest.y-(air?0:run*.12)-fall*3.05+(menu?.066*flap:0)
  body.rotation.set(-1.41*fall-.25*stun+(boost?.64:0)+.14*move+.18*atk,0,-strafe*(boost?.45:.18)+stun*.14)
  torso.rotation.set(-.09*stun+.06*run+(finish?.56*arc:rise?-.45*arc:dive?.68:thrust?.32:0)*atk,
   (spin?side*PI*2*turn:(cut||back||burst)?(back?-1:1)*arc*1.19*atk:thrust?.31*atk:lock*.21)+.11*stride+(menu?-.024:0),
   (cut?.24:back?-.27:rise?.31:finish?-.11:0)*atk)
  head.rotation.set(-body.rotation.x*.48+(menu?.12:0),spin?0:-torso.rotation.y*.67,-torso.rotation.z*.52)
  torso.position.y=torso.userData.rest.y
  pack.rotation.z=0
  for(let j=0;j<2;j++){
   const s=j?1:-1,l=legs[j],k=knees[j],f=feet[j],a=arms[j],e=elbows[j]
   const lift=(air||boost)?(j?.19:.98):Math.max(0,-stride*s)*.49
   const bend=Math.max(0,s*stride)*.34
   l.rotation.set((boost?.41:.03)+stride*.53*s-lift+(j?.29:-.65)*atk+.31*fall+.18*stun,s*.012,s*(.01+.07*run+.08*atk))
   k.rotation.x=lift*.68+bend+atk*(j?.44:.38)+.08
   f.rotation.x=(air||boost?.41:0)-.15*bend
   if(menu){
    l.rotation.x+=(j?.2:-.14)
    l.rotation.z+=s*.025
    k.rotation.x+=j?.04:.1
    f.rotation.x+=(j?-.15:.08)
   }
   let ax=.17*s*stride+(boost?.42:0)+.07*flap,ay=0,az=s*(.027+.021*flap+stun*.43),ex=-.074
   if(menu){ax+=j?-.12:.31;az+=s*.07;ex-=j?.13:.28}
   if(!j&&lock){ax-=1.2*lock;ay+=.15*lock;ex-=.17*lock}
   if(j&&lock){az+=.42*lock;ex-=.59*lock}
   if(kind&&(!j||burst||spin)){
    const handSide=j?-1:1
    const aim=(finish?-1.48+1.32*arc:rise?-1.31-1.28*arc:dive?-1.08+.94*arc:thrust?-1.43:-1.33+.22*arc)
    ax+=(aim-ax)*atk
    ex+=((thrust?-.13-.97*(1-swing):-.22)-ex)*atk
    ay+=((cut||back||burst)?arc*(back?-1:1)*.41+.23:spin?handSide*-.42:.18)*atk
    az+=s*((spin?.82:.21)-.18)*atk
   }else if(j&&kind){az+=s*.44*atk;ax+=.52*atk;ex-=.36*atk}
   if(guard){ax=-1.16;ex=-1.04;ay=-s*.57;az=-s*.24}
   else if(kind&&j){az+=atk*.5;ax-=.64*atk}
   a.rotation.set(ax+stun*.21,ay,az,'YZX')
   e.rotation.x=ex
   const blade=blades[j]
   blade.visible=!!kind&&(!j||spin||burst||back)
   blade.rotation.x=1.57+(thrust?-.37:-.09)
   blade.scale.z=.2+.82*atk
   blade.rotation.y=0
   if(guard){
    blade.visible=true;blade.scale.z=1.18
    a.rotation.x+=Math.sin(time*17+j*Math.PI)*.5
    blade.rotation.y=s*Math.cos(time*17)*1.24
   }
   fan(j,s,spread,time,boost,air,kind)
  }
  // Blend from the last rendered pose, reaching full motion before contact.
  if(kind&&phase<.28){
   const weight=1-T.MathUtils.smoothstep(phase,0,.28)
   joints.forEach((j,i)=>j.quaternion.slerp(previous[i],weight))
  }
  shadow.position.set(base.position.x,.07,base.position.z)
  shadow.scale.setScalar(Math.max(.36,1-base.position.y*.027))
 }
 const b={base,body,id,legs,arms,pack,pods,shadow,p:base.position,pose,tip,muzzle}
 pose()
 return b
}
