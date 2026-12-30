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
 const tip=group(blades[0],0,0,3.64),muzzle=rifleFlash(r.Rifle_R)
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
 function pose({time=0,dt=0,braced=false,menu=false,fold=false,move=0,strafe=0,air=false,guard=false,boost=false,fire=0,hit=0,down=0,kind='',phase=0,special=0,side=1}={}){
  if(kind!==lastKind&&kind)joints.forEach((j,i)=>previous[i].copy(j.quaternion))
  lastKind=kind
  const h=travelPose(b,time,dt,menu,move,strafe,air,boost,kind)
  const sin=Math.sin,PI=Math.PI,flap=sin(time*2.25),run=h.run,stride=h.beat
  const cut=kind==='cut',back=kind==='back',finish=kind==='finish',thrust=kind==='thrust',
        rise=kind==='rise',spin=kind==='spin',dive=kind==='dive',burst=kind==='burst'
  const {weight:atk,swing}=strikePose(kind?b.attack:null),arc=(swing-.5)*2
  const cast=menu?null:b.cast
  const lock=cast?T.MathUtils.smoothstep(cast.age,0,cast.move.wind)*(1-T.MathUtils.smoothstep(cast.age,cast.duration-.17,cast.duration)):0
  const stun=Math.min(1,hit*2),fall=Math.min(1,down*3.7)
  const target=menu?(fold?.054:.982):special||b.cast?.key==='full'?1:boost?.74:guard?.17:air?.39:.054
  spread=menu||!dt||dt>=1?target:T.MathUtils.lerp(spread,target,1-Math.exp(-dt*9))
  r.Rifle_R.visible=!kind&&!guard
  muzzle.visible=r.Rifle_R.visible&&fire>.46
  const turn=phase<.52?phase/.52*.95:.95+(phase-.52)/.48*.05
  body.position.set(-.075*h.roll,body.userData.rest.y-.31*run+.069*h.roll*h.roll-.28*h.sink
   -.22*atk-.13*guard-2.74*fall+(menu?.066*flap:.015*flap),.19*atk-.09*h.kick)
  body.rotation.set(-1.41*fall-.25*stun+.37*h.pitch+.13*atk,.11*stride,-.38*h.bank+stun*.14)
  torso.rotation.set(-.09*stun+.63*h.pitch+.19*h.sink-.12*h.kick+(finish?.56*arc:rise?-.45*arc:dive?.68:thrust?.32:0)*atk,
   (spin?side*PI*2*turn:(cut||back||burst)?(back?-1:1)*arc*1.19*atk:thrust?.31*atk:lock*.21)-.21*stride+(menu?-.024:0),
   -.62*h.bank+(cut?.24:back?-.27:rise?.31:finish?-.11:0)*atk)
  head.rotation.set(-body.rotation.x*.48+(menu?.12:0),spin?0:-torso.rotation.y*.67,-torso.rotation.z*.52)
  torso.position.y=torso.userData.rest.y
  pack.rotation.z=0
  for(let j=0;j<2;j++){
   const s=j?1:-1,l=legs[j],k=knees[j],f=feet[j],a=arms[j],e=elbows[j]
   placeLeg(body,l,k,f,s,h,atk,.79*atk+.24*guard,fall)
   let ax=-.5*s*stride+.43*h.drive+.18*h.fly+.034*flap,ay=0,
    az=s*(.08+.021*flap+.15*run+.22*h.drive+.18*h.fly+stun*.43),ex=-.19-.34*run-.11*h.fly
   if(menu){ax+=j?-.12:.31;az+=s*.07;ex-=j?.13:.28}
   if(!j&&lock){ax+=(-1.1-ax)*lock+.16*h.kick;ay+=.12*lock;ex+=(-.38-ex)*lock;az*=1-lock}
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
   if(braced&&kind&&!j){ax=-.53;ay=.19;az=-.13;ex=-.84}
   a.rotation.set(ax+stun*.21,ay,az,'YZX')
   e.rotation.x=ex
   const blade=blades[j]
   blade.visible=!!kind&&(!j||spin||burst||back)
   blade.rotation.x=1.57+(thrust?-.37:-.09)
   blade.scale.z=.2+.82*atk
   blade.rotation.y=blade.rotation.z=0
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
  pointRifle(r,lock,h.kick,cast)
  shadow.position.set(base.position.x,.07,base.position.z)
  shadow.scale.setScalar(Math.max(.36,1-base.position.y*.027))
 }
 mesh(muzzle,cube,new T.MeshBasicMaterial({color:0x93ffff}),0,0,.16).scale.set(.118,.118,.45)
 const b={base,body,id,legs,arms,pack,pods,shadow,p:base.position,pose,tip,muzzle}
 pose()
 return b
}

// The hangar and either side of the duel share one lazily constructed rig.
function buildTutle(){
 const base=group(S),body=group(base),r=makeRig(5,body)
 const shadow=ring(base,0,.02,0,2.38,2.38,0x182738)
 shadow.material.transparent=true;shadow.material.opacity=.31
 let state=0
 function show(time,dt,open){
  const breath=Math.sin(1.88*time),look=Math.sin(time*.86)
  state=T.MathUtils.lerp(state,+open,1-Math.exp(-dt*8))
  r.Torso.position.y=r.Torso.userData.rest.y+.031*breath-.076*state
  r.Torso.rotation.x=.025+.018*breath+.088*state
  r.Helmet.rotation.set(-.046+.037*look-.06*state,.154*look,0)
  r.Mane.rotation.y=.063*look
  for(const [sign,key] of [[-1,'R'],[1,'L']]){
   r['Shoulder_'+key].rotation.set(.016*breath-.085*state,0,sign*(.018+.07*state))
   r['Elbow_'+key].rotation.x=-.14-.031*breath-.46*state
   r['Hatch_'+key].rotation.x=-1.98*state
  }
  r.BirdHead.rotation.set(.12*Math.sin(time*3.5),.56*Math.sin(time*1.65),.16*look)
  r.Parrot.rotation.x=.066*Math.sin(time*3.5)
 }
 base.visible=false
 const b={id:2,base,body,shadow,p:base.position,show,pose,resetVisual,brace}
 function brace(point){
  // Rotate the arm as one bent chain in shoulder-parent space. Do not
  // stretch the forearm, move the chassis or use this as a hit volume.
  const arm=r.Shoulder_R,fore=r.Elbow_R,wrist=r.Wrist_R
  fore.rotation.x=-.54
  const goal=arm.parent.worldToLocal(point.clone()).sub(arm.position).normalize()
  const reach=arm.parent.worldToLocal(wrist.getWorldPosition(zero())).sub(arm.position).normalize()
  arm.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(reach,goal))
  const fist=wrist.getWorldPosition(zero())
  const out=fist.clone().sub(arm.getWorldPosition(zero())).normalize()
  point.copy(fist).addScaledVector(out,.26)
 }
 function resetVisual(){
  state=0;shadow.position.y=.02;r.Torso.rotation.y=r.Mane.rotation.x=0
  r.Pelvis.position.copy(r.Pelvis.userData.rest);r.Pelvis.rotation.set(0,0,0)
  for(const side of ['L','R'])for(const joint of ['Hip','Knee','Foot'])r[joint+'_'+side].rotation.set(0,0,0)
  show(0,0,false)
 }
 function pose({time=0,dt=0,move=0,strafe=0,air=false,boost=false,hit=0,down=0,guard=false,kind=''}={}){
  const h=travelPose(b,time,dt,false,move,strafe,air,boost,kind)
  const {weight:w,swing}=strikePose(b.attack)
  const ram=kind==='thrust'?w:0,slam=kind==='dive'?w:0,elbow=kind==='rise'?w:0
  const twist=w*(2*swing-1)*(elbow?-.68:.58)
  const holding=grapple?.b===b,grip=holding||b.attack?.key==='grab'
  const firing=b.cast?.key==='gun',beam=b.cast?.key==='sun'
  show(time,dt,!!b.cast&&!firing&&!beam)
  if(grip)r.Helmet.rotation.x+=.23
  if(beam)r.Torso.rotation.x-=.12
  const pelvis=r.Pelvis
  pelvis.position.y=pelvis.userData.rest.y-.18*h.run-.25*h.sink-.27*guard-.23*ram-1.59*down
  pelvis.rotation.set(.48*h.pitch-.18*hit-1.38*down,.17*twist,-.48*h.bank)
  r.Torso.rotation.x+=.49*h.pitch+.36*guard-.17*h.kick+.72*ram+.45*slam*(2*swing-1)-.22*elbow
  r.Torso.rotation.y=twist-.13*h.beat
  r.Helmet.rotation.x+=.23*ram-.24*h.pitch
  r.Mane.rotation.x=-.28*h.drive+.15*hit
  r.BirdHead.rotation.y*=1-state
  for(const [sign,key] of [[-1,'R'],[1,'L']]){
   const arm=r['Shoulder_'+key],fore=r['Elbow_'+key]
   arm.rotation.x+=sign*.38*h.beat-.65*guard+.38*ram-.23*state
   arm.rotation.y=sign*(.66*guard+.19*ram)
   fore.rotation.x-=.48*guard
   if(kind==='cut'&&sign<0)arm.rotation.x-=w*(.29+1.05*swing)
   if(sign>0)arm.rotation.x-=elbow*(.38+1.52*swing)
   arm.rotation.x-=slam*(2.23-1.56*swing)
   if(grip||beam||firing&&sign<0){
    const jab=holding&&grapple.action&&sign<0?h.kick:0
    arm.rotation.x=grip?-.97+.22*ram-.54*jab:beam?.24:-1.04-.12*h.kick
    arm.rotation.y=sign*(grip?.51:beam?-.4:.12)
    fore.rotation.x=grip?-.45+.3*jab:beam?-.58:-.12
   }
   placeLeg(pelvis,r['Hip_'+key],r['Knee_'+key],r['Foot_'+key],sign,h,w,.45*w,down,.389)
  }
  shadow.position.y=.02-base.position.y
 }
 return b
}
