// Decode the embedded ART 03 Blender atlas once. Merge material islands per rigid joint.
function readArmor(encoded){
 const raw=atob(encoded),view=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
 const parts=[]
 let at=0
 const word=()=>{const v=view.getUint16(at,true);at+=2;return v}
 while(at<view.byteLength){
  const n=word(),count=word()
  const pos=new Float32Array(3*n),normal=new Int8Array(3*n),index=new Uint16Array(count)
  for(let j=0;j<3*n;j+=3){
   for(let k=0;k<3;k++){pos[j+k]=view.getInt16(at,true)/4096;at+=2}
   for(let k=0;k<3;k++)normal[j+k]=view.getInt8(at++)
  }
  for(let k=0;k<count;k++)index[k]=n<=256?view.getUint8(at++):word()
  parts.push({pos,normal,index})
 }
 return parts
}
const armorParts=readArmor(armorAtlas),armorMeshes=new Map()
// View-relative softbox, cool fill and edge light. Optical panels stay legible against the sky.
const armorMaterial=new T.ShaderMaterial({
 vertexShader:`
  attribute vec3 color;
  attribute float emission;
  varying vec3 panel,facet;
  varying float lit;
  void main(){
   panel=color;
   lit=emission;
   facet=normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
 fragmentShader:`
  varying vec3 panel,facet;
  varying float lit;
  void main(){
   vec3 n=normalize(facet);
   float key=max(dot(n,vec3(-.46,.69,.56)),0.);
   float rim=max(dot(n,vec3(.72,.51,-.47)),0.);
   float shine=pow(max(dot(n,vec3(-.31,.48,.82)),0.),28.);
   vec3 shade=vec3(.37,.41,.52)+.16*n.y+vec3(.71,.66,.59)*key;
   vec3 c=panel*shade+(.024+.18*panel)*shine+(.06+.47*panel)*rim*rim;
   c=mix(c,panel*1.4,lit);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
})
function armorMesh(entries){
 const key=entries.join(',')
 if(armorMeshes.has(key))return armorMeshes.get(key)
 const g=new T.BufferGeometry(),pos=[],normal=[],index=[],color=[],emission=[]
 for(let i=0;i<entries.length;i+=2){
  const src=armorParts[entries[i]],id=entries[i+1],base=pos.length/3
  pos.push(...src.pos);normal.push(...src.normal)
  for(const v of src.index)index.push(base+v)
  for(let j=0;j<src.pos.length;j+=3){
   color.push(...armorColors[id])
   emission.push(id>=11&&id<=14?1:0)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setAttribute('emission',new T.Float32BufferAttribute(emission,1))
 g.setIndex(index)
 g.userData.source='ART 03'
 armorMeshes.set(key,g)
 return g
}

// Shared rigid parts retain their geometry when detached or reset.
function makeRig(mode,parent){
 const material=new T.MeshBasicMaterial({vertexColors:true})
 const colors=cinderPalette.map(hex=>new T.Color(parseInt(hex,16)))
 const va=new V(),vb=new V()
 const rig={},parts=cinderParts(mode),nodes=[]
 for(const part of parts){
  const {name,p,t}=part,ref=parts[part.parent]
  const node=group(ref?nodes[part.parent]:parent)
  node.position.fromArray(p)
  if(ref)node.position.sub(va.fromArray(ref.p))
  node.name=name;rig[name]=node;nodes.push(node)
  node.userData.rest=node.position.clone()
  if(part.entries?.length)mesh(node,armorMesh(part.entries),armorMaterial,0,0,0)
  if(!t.length)continue
  const v=new Float32Array(t.length*9),c=new Uint8Array(v.length)
  let i=0
  for(const [index,a,b,d] of t){
   va.fromArray(b).sub(vb.fromArray(a))
   vb.set(d[0]-a[0],d[1]-a[1],d[2]-a[2])
   const n=va.cross(vb).normalize(),col=colors[index]
   const key=Math.max(0,-.48*n.x+.73*n.y+.48*n.z)
   const edge=Math.max(0,.85*n.x+.32*n.y-.43*n.z)
   const bright=index>=5&&index<=16&&index!==14||index===28||index===29
   const shade=bright?.91+.24*key:.51+.21*n.y+.49*key+.28*edge
   for(const point of [a,b,d]){
    v.set(point,i)
    c[i++]=Math.min(255,Math.round(255*col.r*shade))
    c[i++]=Math.min(255,Math.round(255*col.g*shade))
    c[i++]=Math.min(255,Math.round(255*col.b*shade))
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(v,3))
  geo.setAttribute('color',new T.BufferAttribute(c,3,true))
  mesh(node,geo,material,0,0,0)
 }
 rig.root=nodes[0]
 return rig
}

// Cinder uses one set of authored attachment points for all three rigs.
function cinderRobot(){
 const base=group(S),body=group(base),shadow=ring(S,0,.07,0,1.89,1.89,0x101629)
 shadow.material.transparent=true;shadow.material.opacity=.29
 const PI=Math.PI,sin=Math.sin,smooth=T.MathUtils.smoothstep
 const forms3d={force:makeRig(0,body),sword:makeRig(1,body),blast:makeRig(2,body)}
 const b={id:0,base,p:base.position,body,shadow,pose,bindRack,selectVisual,resetVisual}
 const jet=b.jet=group(base,0,3.2,0),craft=makeRig(3,jet).root
 craft.rotation.x=-PI/2
 const nose=forms3d.force.Core_Nose.clone()
 craft.add(nose);nose.position.set(0,-.994,-.161);nose.scale.set(1.54,1.86,1.58)
 const sides=['R','L']
 const glowMat={}
 function light(parent,x,y,z,w,h,d,color){
  const m=glowMat[color]??=new T.MeshBasicMaterial({color})
  const o=mesh(parent,cube,m,x,y,z);o.scale.set(w,h,d);return o
 }
 function exhaust(parent,x,y,z,color){
  const node=group(parent,x,y,z)
  light(node,0,0,-.26,.158,.158,.56,color)
  light(node,0,0,-.59,.071,.071,.47,0xc6ffff)
  return node
 }
 const coreJets=[-1,1].map(s=>exhaust(jet,s*.54,0,-1.38,s<0?red:cyan))
 const coreFlash=light(jet,0,0,1.956,.115,.115,.37,0xffef81)
 // A common local +Z blade axis drives the tip trail, guard and charged extension.
 function weapon(rig,lr,s,form){
  const hand=rig['Wrist_'+lr],pivot=group(hand,0,-.153,.121)
  pivot.name='Edge_'+lr
  if(form==='sword'){
   const blade=rig['FlameBlade_'+lr]
   pivot.add(blade);blade.position.set(0,0,0)
   // Undo the sample's grip cant before rotating its -Y blade onto +Z.
   blade.quaternion.setFromEuler(new T.Euler(-.075,0,s*.605,'ZXY')).invert()
   blade.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-PI/2))
  }else{
   const lance=form==='blast'
   light(pivot,0,0,-.08,.134,.134,.64,ink)
   light(pivot,0,0,.22,.32,.16,.09,white)
   light(pivot,0,0,1.34,.112,.092,2.31,lance?0x269eff:0xff6044)
   light(pivot,0,0,1.375,.044,.122,2.37,0xfffced)
   if(lance){
    light(pivot,0,0,-.7,.083,.083,1.09,blue)
    for(const j of [-1,1])light(pivot,.105*j,0,2.25,.085,.076,.56,cyan).rotation.y=-j*.38
   }
  }
  return pivot
 }
 for(const [form,r] of Object.entries(forms3d)){
  r.mount=group(r.Torso,...r.Backpack.position.toArray())
  r.mount.name='PackSocket'
  r.list=sides.map((lr,j)=>{
   const s=j?1:-1,edge=weapon(r,lr,s,form)
   const gun=r['WaveCannon_'+lr]
   const jet=r['Wing_'+lr]?exhaust(r.Backpack,.46*s,-.914,-.42,j?cyan:red):null
   const cannon=gun?group(gun,0,0,-.196):null
   if(cannon){
    cannon.rotation.x=.341
    light(cannon,0,2.34,0,.287,.521,.29,cyan)
   }
   const emitter=light(r.Torso,s*.44,.7,.588,.103,.05,.047,
    form==='sword'||form==='force'&&s<0?0xff8066:cyan)
   const port=r['Missiles_'+lr]
   const salvo=port?light(port,0,0,.656,.167,.167,.279,cyan):null
   return {s,emitter,salvo,hip:r['Hip_'+lr],knee:r['Knee_'+lr],foot:r['Foot_'+lr],
    arm:r['Shoulder_'+lr],elbow:r['Elbow_'+lr],hand:r['Wrist_'+lr],edge,jet,gun,cannon,
    wing:r['Wing_'+lr],disc:r['Boomerang_'+lr],missiles:r['Missiles_'+lr]}
  })
  r.tip=group(r.list[0].edge,0,0,form==='sword'?2.36:2.55)
  r.tip.name='BladeTip'
  if(form==='sword'){
   r.Rifle_R=forms3d.force.Rifle_R.clone(false)
   r.Rifle_R.add(forms3d.force.Rifle_R.children[0].clone())
   r.Wrist_R.add(r.Rifle_R)
  }
  if(form==='sword'){
   // Two edges interlock during the charged sweep. Keep the left hand's original for guard.
   r.fused=r.FlameBlade_L.clone()
   r.fused.name='TwinBlade'
   r.list[0].edge.add(r.fused)
   r.fused.visible=false
  }
  r.rifle=r.Rifle_R
  if(r.rifle){
   r.muzzle=rifleFlash(r.rifle)
   light(r.muzzle,0,0,.102,.114,.127,.431,0xffff9d)
  }
  r.packThrust=[-1,1].map(s=>exhaust(r.Backpack,.285*s,-.216,-.431,form==='sword'?red:cyan))
 }
 // The pack mesh actually leaves its socket. Parked swords use the Blender
 // stowed meshes. Only the existing hand blades participate in attack poses.
 function bindRack(rack){
  const r=forms3d[rack.form]
  rack.o.name='Rack_'+rack.form
  rack.o.add(r.Backpack);r.Backpack.position.set(0,0,0)
  r.rack=rack
  if(rack.form==='sword')for(const a of r.list){
   a.stowed=r['Scabbard_'+(a.s<0?'R':'L')]
   a.stowed.name='Edge_'+(a.s<0?'R':'L')
  }
 }
 // A reusable prop only. The flying disc remains owned by the combat simulation.
 const heldDisc=discMesh(new V(0,-.28,.08),false,forms3d.force.Wrist_R)
 heldDisc.name='HeldDisc'
 heldDisc.visible=false
 const throwArm=new T.Quaternion(),throwElbow=new T.Quaternion()
 let rig=forms3d.force,join=0,depart=0,lastAttack=null,throwSerial=null,throwYaw=0
 function resetVisual(){
  join=depart=0;lastAttack=null;throwSerial=null;heldDisc.visible=false
  jet.rotation.set(0,0,0)
 }
 function selectVisual(form){
  const core=form==='core'
  join=!core&&jet.visible?.21:0
  depart=core?.18:0
  lastAttack=null;throwSerial=null;heldDisc.visible=false
  rig=forms3d[core?'force':form]
  for(const r of Object.values(forms3d))r.root.visible=!core&&r===rig
  b.pack=rig.mount;b.tip=rig.tip;b.muzzle=rig.muzzle||rig.WaveCannon_R
  b.arms=rig.list.map(a=>a.arm);b.legs=rig.list.map(a=>a.hip)
 }
 function updateRack(r,menu,time,boost,air,aim,recoil,charging,thrown){
  const {rack,Backpack:pack}=r
  const mounted=menu||rack.state==='mounted'
  if(!mounted&&!rack.o.visible)return
  const parked=rack.state==='parked',travel=!mounted&&!parked
  const sword=r===forms3d.sword
  pack.position.set(0,mounted?0:parked&&sword?.81:0,mounted?-join*5:0)
  pack.rotation.x=travel?(sword?-PI/2:.08):0
  for(const a of r.list){
   if(a.wing){
    a.wing.rotation.z=a.s*(mounted?.043*sin(time*2)+(boost?.18:0):travel?.29:0)
    a.jet.visible=travel||mounted&&(boost||air||menu)
    a.jet.scale.z=(boost||travel?1.72:.61)+.092*sin(31*time)
   }
   if(a.gun){
    // Pivot the asymmetric barrel about its trunnion and keep the muzzle clear of the ear.
    const level=mounted?aim:parked?0:1
    a.gun.position.y=a.gun.userData.rest.y+.69*level
    a.gun.rotation.set(1.228*level,0,.061*a.s*level,'XZY')
    a.gun.position.z=a.gun.userData.rest.z-(mounted?.155*recoil*level:0)
    a.cannon.visible=mounted&&level>.6&&recoil>.48
    a.missiles.rotation.x=parked?-.13:0
   }
   if(a.disc){
    a.disc.visible=!mounted||!thrown
    a.stowed.visible=!mounted
   }
  }
  for(const f of r.packThrust){
   f.visible=!r.Wing_L&&(travel||mounted&&(boost||air||charging))
   f.scale.z=travel||boost?1.51:.53
  }
 }

 // Sample the public action clocks only. No mesh, joint or trail feeds back into hit tests.
 const q=new T.Quaternion()
 function aimEdge(a,yaw,pitch,roll){
  q.copy(rig.Pelvis.quaternion).multiply(rig.Torso.quaternion)
   .multiply(a.arm.quaternion).multiply(a.elbow.quaternion).multiply(a.hand.quaternion)
  a.edge.rotation.set(pitch,yaw,roll,'YXZ')
  a.edge.quaternion.premultiply(q.invert())
 }
 function pose({time=0,dt=0,braced=false,menu=false,move=0,strafe=0,air=false,boost=false,
  split=0,fire=0,hit=0,down=0,kind='',phase=0,guard=false,side=1}={}){
  if(menu){
   const o=rig.rack.o
   if(o.parent!==rig.mount){rig.mount.add(o);o.position.set(0,0,0);o.rotation.set(0,0,0)}
   o.visible=true
  }
  shadow.position.set(base.position.x,.07,base.position.z)
  shadow.scale.setScalar(Math.max(.36,1-base.position.y*.027))
  join=Math.max(0,join-dt);depart=Math.max(0,depart-dt)
  const action=menu?null:b.attack,cast=menu?null:b.cast,key=cast?.key
  // Spin the complete chassis after contact. Base yaw still owns lock and hit direction.
  const follow=action?.kind==='sweep'?smooth(action.age-action.move.wind,0,.61):0
  body.rotation.y=2*PI*follow
  body.rotation.z=action?.flank?-side*.37*sin(PI*Math.min(1,action.age/action.move.wind)):0
  const throwing=key==='arc'
  heldDisc.visible=throwing&&!cast.fired
  const followThrow=throwSerial!=null&&action?.serial===throwSerial+1&&action.key==='front'&&action.route==='cancel'
  if(!followThrow)throwSerial=null
  const blend=followThrow?1-smooth(action.age,0,.085):0
  const sword=rig===forms3d.sword,blast=rig===forms3d.blast
  const busy=!!b.reaction||menu||!b.hp||!!b.respawn
  const player=!busy&&b===P&&controller(b)==='player'
  let charge=0
  if(player&&sword){
   for(const h of holds.values())if(!h.blocked)charge=Math.max(charge,swordCharge(h))
  }else if(!busy&&sword&&b.aiFollow?.key==='sweep'){
   charge=1-smooth(b.aiFollow.at-combatTime,0,rules.comboShot.sweepCharge)
  }
  const detach=key==='detach'?1:player?chargeLevel('j'):!busy?Math.min(1,b.aiCharge/rules.pack.charge):0
  const firing=key==='heavy'||key==='stream'||key==='barrage'
  const aim=firing?(.5+.5*smooth(cast.age,0,cast.move.wind))*(1-smooth(cast.age,cast.duration-.14,cast.duration))
    :blast&&player?chargeLevel('k'):0
  const recoil=Math.min(1,fire*1.14)
  const thrown=sword&&shots.some(shot=>shot.b===b&&shot.m===forms.sword.moves.twin)
  for(const r of Object.values(forms3d)){
   updateRack(r,menu&&r===rig,time,boost,air,aim,recoil,charge,thrown)
  }
  const h=travelPose(b,time,dt,menu,move,strafe,air,boost,kind)
  if(!body.visible){
   jet.rotation.x=.78*depart/.18+(boost?.12:0)-.12*hit
   jet.rotation.z=-h.x*.65
   jet.scale.setScalar(.99-.29*depart/.18)
   coreFlash.visible=fire>.57
   for(const f of coreJets)f.scale.z=(boost?2.1:1.04)+.12*sin(time*32)
   return
  }
  if(action!==lastAttack){b.prevTip=null;lastAttack=action}
  const stride=h.beat,pulse=sin(time*2.47)
  const fall=Math.min(1,down*3.7),stun=Math.min(1,hit*2)
  const sweep=kind==='sweep',spin=kind==='spin',thrust=kind==='thrust'
  const cut=kind==='cut'||kind==='back'||kind==='burst',back=kind==='back'
  const overhead=kind==='finish'||kind==='dive',rise=kind==='rise'
  const {weight:atk,swing}=strikePose(action)
  const arc=(sweep&&action?2*smooth(action.age-action.move.wind,-.135,.135)-1:swing*2-1)*(back?-1:1),prep=guard||kind?0:charge
  const turn=spin?side*PI*2*smooth(phase,.02,.84):cut||sweep?arc*1.07*atk:thrust?(.72*swing-.42)*atk:0
  const crouch=(sweep?atk*(.26+.47*(1-swing)):prep*.52)+.23*atk+.18*aim+.13*guard
  // Draw back, sweep across the body, then follow through after release.
  const swingOut=throwing?smooth(cast.age,cast.move.wind*.42,cast.move.wind+.024):0
  const windup=throwing?smooth(cast.age,0,cast.move.wind*.55)*(1-swingOut):0
  const reach=throwing?swingOut*(1-smooth(cast.age,cast.move.wind+.065,cast.duration)):0
  if(throwing)throwYaw=-.28*windup+.19*reach
  const kick=throwing?0:h.kick
  const run=h.run,lock=cast&&!throwing?smooth(cast.age,0,cast.move.wind)*(1-smooth(cast.age,cast.duration-.17,cast.duration)):0
  const {Pelvis:hip,Torso:torso,Helmet:head}=rig
  hip.position.set(-.092*h.roll,hip.userData.rest.y+(menu?.042*pulse:.016*pulse)-.32*run+.085*h.roll*h.roll
   +.67*sin(PI*follow)-.29*h.sink-.18*h.drive-2.74*fall-crouch-.17*join,.15*atk-.074*kick)
  hip.rotation.set(-1.44*fall-.24*stun+.31*h.pitch+.09*atk,.11*stride+.21*turn,-.34*h.bank+stun*.12)
  torso.position.y=torso.userData.rest.y+split*1.45+join*2.15
  torso.rotation.set(-.09*stun+.69*h.pitch+.24*h.sink+.44*crouch-.12*kick+(overhead?.56*arc:rise?-.33*arc:thrust?.35:0)*atk,
   .79*turn-.24*stride+(menu?.114:0)-prep*.54+.24*lock*(blast?0:1)+throwYaw*(throwing?1:blend),
   -.66*h.bank+(cut?.18:rise?.24:sweep?-.32*arc:0)*atk)
  head.rotation.set(-hip.rotation.x*.31-.56*torso.rotation.x+(menu?.096:.017*pulse),spin?0:-torso.rotation.y*.61,-torso.rotation.z*.41)
  rig.Core_Nose.position.z=.45+join*1.5+.142*detach
  if(blast)rig.Optic_L.rotation.x=.061*aim
  if(rig.rifle){
   rig.rifle.visible=!throwing&&!kind&&!guard&&(!sword||key==='burst')
   rig.muzzle.visible=rig.rifle.visible&&fire>.64
  }
  if(rig.Shield_L)rig.Shield_L.visible=key!=='reflect'||!cast.fired
  for(const a of rig.list){
   const {s,arm,elbow,hand,edge}=a,right=s<0
   a.emitter.visible=detach>.16||key==='rapid'&&fire>.64
   a.emitter.scale.x=.062+.152*detach
   if(a.salvo){
    const index=cast?.fired-1
    a.salvo.visible=(key==='pair'||key==='salvo')&&index>=0&&right===(index%2===0)&&
     cast.age-cast.move.wind-index*cast.move.interval<.082
    if(a.salvo.visible)a.salvo.position.set(.143*(index&2?1:-1),.143*(index&4?1:-1),.66)
   }
   placeLeg(hip,a.hip,a.knee,a.foot,s,h,Math.max(atk,prep,aim),.74*atk+.7*prep+.34*aim,fall)
   let ax=-.48*s*stride+.43*h.drive+.16*h.fly+.02*pulse,ay=0,
    az=s*(.065+.014*pulse+stun*.4+.14*run+.25*h.drive+.18*h.fly),ex=-.17-.34*run-.17*h.fly
   if(menu){ax+=right?.27:.18;ex-=right?.41:.14;az+=s*.055}
   if(right&&rig.rifle?.visible){
    ax+=(-1.14-ax)*lock+.15*h.kick;ex+=(-.4-ex)*lock;ay+=.07*lock;az*=1-lock
   }
   if(key==='lance'&&right){ax-=lock*(2.56-1.36*smooth(cast.age,0,cast.move.wind));ay+=lock*.28}
   if(throwing&&right){
    ax-=.38*windup+.91*reach;ay+=-.68*windup+.53*reach
    az-=.9*windup+.12*reach;ex-=.81*windup+.26*reach
    heldDisc.rotation.set(.38,.18,-.72+swingOut*1.2)
   }
   if(key==='reflect'&&!right||key==='twin'){
    ax-=1.19*lock;az+=s*.382*lock
   }
   if(key==='rapid'||key==='salvo'||key==='pair'||firing){az+=s*.26*lock;ex-=lock*.36}
   if(kind&&(right||sword||spin)){
    ax+=((rise?-.93-arc*.78:overhead?-1.53+arc*.89:sweep?-1.09:-1.26)-ax)*atk
    ex-=(thrust?.63*(1-swing):.17)*atk
    ay+=(cut||sweep?.32*arc:spin?s*.63:.13)*atk
    az+=s*(spin?.85:.2)*atk
   }
   if(kind&&!right&&!sword&&!spin){ax+=.54*atk;az+=.32*atk;ex-=.69*atk}
   if(thrust&&right)ex-=.75*(1-swing)*atk
   if(prep&&right){ax-=prep*.83;ay-=.68*prep;ex-=.76*prep}
   if(sweep&&!right){ax-=.92*atk;ex-=.35*atk;ay-=.68*atk}
   if(guard){ax=-1.13+.31*s*sin(time*16);ay=-s*.53;az=-s*.22;ex=-.51}
   if(braced&&kind&&right){ax=-.51;ay=.18;az=-.14;ex=-.81}
   arm.rotation.set(ax+stun*.23,ay,az,'YZX')
   elbow.rotation.x=ex
   if(right&&throwing){
    throwSerial=cast.serial
    throwArm.copy(arm.quaternion);throwElbow.copy(elbow.quaternion)
   }else if(right&&blend){
    // Finish the blend before the existing blade trail and contact sampling.
    arm.quaternion.slerp(throwArm,blend)
    elbow.quaternion.slerp(throwElbow,blend)
   }
   hand.rotation.set(0,0,0)
   edge.visible=sword?(!rig.rifle.visible||!right)&&(!sweep||right):
     !!kind&&(right||spin)||key==='lance'&&right&&!cast.fired
   if(sword&&right){
    rig.fused.visible=sweep
    rig.FlameBlade_R.position.x=sweep?-.143:0
    rig.fused.position.x=.143
   }
   if(right&&rig.rifle?.visible)pointRifle(rig,lock,h.kick,cast)
   if(!edge.visible)continue
   const size=sweep&&right?1+atk*(rules.comboShot.reach-4)/2.36:blast?1.44:1+.48*atk+.44*prep
   edge.scale.set(sweep?1.27:1,sweep?1.19:1,size)
   if(guard){
    aimEdge(a,-s*(.92+.47*sin(time*18)),.83*s*Math.cos(time*18),s*.37)
   }else if(kind){
    const yaw=sweep?arc*rules.comboShot.halfAngle:cut?arc*.67:spin?s*1.1:0
    const pitch=overhead?arc*1.06:rise?-arc*1.16:sweep?-.92*arc+.58*follow:thrust?0:-.21
    aimEdge(a,yaw,pitch,PI*.5)
   }else if(prep&&right){
    aimEdge(a,-.79-1.71*prep,.42-1.27*prep,PI*.5)
   }else if(key==='lance'){
    aimEdge(a,0,-.3,0)
   }else{
    edge.rotation.set(PI/2-.075-.37*prep,0,s*(.61+prep*.23),'ZXY')
   }
  }
 }
 selectVisual('force')
 return b
}

