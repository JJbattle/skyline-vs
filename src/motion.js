// ART 03. Local +Z is forward and -X is the pilot's right. No transform is fed back into simulation.
function travelPose(b,time,dt,menu,move,strafe,air,boost,attack){
 const h=b.gait??={time:0,x:0,z:0,run:0,phase:0,fly:0,drive:0,land:0,air:false}
 const reset=menu||!dt||time<h.time||time-h.time>.32
 const elapsed=reset?0:Math.max(0,time-h.time)
 h.time=time
 const gain=reset?1:1-Math.exp(-elapsed*22)
 const mix=(key,to)=>h[key]+=(to-h[key])*gain
 const v=boost?b.vector:b.groundSpeed
 const sin=Math.sin(b.base.rotation.y),cos=Math.cos(b.base.rotation.y)
 let x=-strafe,z=move
 if(v&&v.lengthSq()>.001&&!menu){
  const scale=boost?1:b.spec.move
  x=(v.x*cos-v.z*sin)/scale;z=(v.z*cos+v.x*sin)/scale
 }
 if(attack||b.reaction||menu)x=z=0
 const rate=Math.min(1,Math.hypot(x,z))
 if(reset){h.phase=0;h.land=0}
 if(!reset&&h.air&&!air)h.land=1
 h.air=air
 h.land=Math.max(0,h.land-elapsed*4.25)
 h.sink=Math.sin(h.land*Math.PI)
 mix('x',x);mix('z',z)
 mix('run',air||boost?0:rate)
 // A planted foot travels one contact interval against the moving chassis.
 // Share slower travel between shorter steps and lower cadence. Lateral
 // steps use a shorter contact patch to keep the wide boots apart.
 const lateral=Math.min(1,Math.abs(h.x)/Math.max(.001,h.run))
 const cycle=(5.4-.6*lateral)*Math.sqrt(Math.max(.04,h.run))
 h.contact=.38-.16*lateral+.12*(1-h.run)
 h.span=.5*h.contact*cycle/Math.max(.04,h.run,Math.hypot(h.x,h.z))
 if(!air&&!boost)h.phase=(h.phase+elapsed*rate*(b.spec?.move||12)/cycle)%1
 mix('fly',air?1:0)
 mix('drive',boost?1:0)
 h.beat=Math.cos(2*Math.PI*h.phase)*h.run
 h.roll=Math.sin(2*Math.PI*h.phase)*h.run
 h.bank=h.x*(.15+.29*h.drive+.12*h.fly)
 h.pitch=h.z*(.19+.42*h.drive+.14*h.fly)
 h.kick=Math.min(1,Math.max(0,(b.fire||0)/.21))**3
 return h
}

// The Blender thigh and shin are unequal and already splayed. Solve the two links
// in pelvis space toward each ankle and cancel the rotations at the sole.
const legWork={axis:new V(),pole:new V(),thigh:new V(),shin:new V(),rest:new V(),
 inv:new T.Quaternion(),q:new T.Quaternion()}
function placeLeg(pelvis,hip,knee,foot,s,h,weight,stance,fall,sole=.682){
 const {axis,pole,thigh,shin,rest,inv,q}=legWork
 const t=(h.phase+(s<0?.5:0))%1,plant=t<h.contact
 const u=plant?t/h.contact:(t-h.contact)/(1-h.contact)
 const slide=plant?1-2*u:2*u*u*(3-2*u)-1
 const lift=plant?0:Math.sin(Math.PI*u)**2
 const stride=slide*h.span*(1-h.fly)*(1-h.drive)
 const trail=h.drive*(s>0?1.28:.4)+h.fly*(s>0?.78:-.58)
 // Keep the fore/aft stagger, but share its mean lateral offset. Applying
 // different sideways trails to the boots crosses them on a leftward dash.
 const sideTrail=.84*h.drive+.1*h.fly
 const x=s*(1.01+.13*weight+.07*h.run)+h.x*(stride-sideTrail)
 const y=sole+lift*h.run*.69+(s<0?.72:.22)*h.fly+h.drive*(s<0?.38:.12)
 const z=h.z*(stride-trail)+s*(.13+.09*h.run)-s*stance+.14*h.fly
 inv.copy(pelvis.quaternion).invert()
 axis.set(x,y,z).sub(pelvis.position).applyQuaternion(inv).sub(hip.position)
 const a=knee.position.length(),b=foot.position.length()
 const d=T.MathUtils.clamp(axis.length(),Math.abs(b-a)+.001,a+b-.001)
 axis.normalize()
 const along=(a*a-b*b+d*d)/(2*d)
 pole.set(s*.32,0,1).applyQuaternion(inv)
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 thigh.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
 shin.copy(axis).multiplyScalar(d).sub(thigh)
 hip.quaternion.setFromUnitVectors(rest.copy(knee.position).normalize(),thigh.normalize())
 q.copy(hip.quaternion).invert()
 knee.quaternion.setFromUnitVectors(rest.copy(foot.position).normalize(),shin.applyQuaternion(q).normalize())
 foot.rotation.set(.27*lift*h.run+.41*h.fly+.29*h.drive,0,0)
 foot.quaternion.premultiply(inv).premultiply(q)
 foot.quaternion.premultiply(q.copy(knee.quaternion).invert())
 if(fall){
  hip.quaternion.slerp(q.setFromAxisAngle(rest.set(1,0,0),-.22),fall)
  knee.quaternion.slerp(q.setFromAxisAngle(rest,.39),fall)
  foot.quaternion.slerp(q.identity(),fall)
 }
}

// Phase the strike around the actual first and last hit, including multi-hit and long recovery.
function strikePose(action){
 const smooth=T.MathUtils.smoothstep
 if(!action?.move)return {weight:0,swing:0}
 const {age,move:m}=action,last=m.wind+(m.hits.length-1)*m.interval
 const start=m.wind-(action.kind==='sweep'?.135:.092),end=last+.097
 const weight=smooth(age,0,Math.max(.055,start))*(1-smooth(age,end-.015,action.duration))
 return {weight,swing:smooth(age,start,end)}
}

// Attach the flash to the end of the actual barrel. Cancel parent twists only while aiming.
const borePitch=Math.PI/2-.22
function rifleFlash(rifle){
 const socket=group(rifle,-.003,.03-1.96*Math.cos(.22),.024+1.96*Math.sin(.22))
 socket.name='Muzzle'
 socket.rotation.x=borePitch
 return socket
}
function pointRifle(r,lock,kick,cast){
 const gun=r.Rifle_R
 gun.quaternion.identity()
 if(!lock)return
 const q=legWork.q.copy(r.Pelvis.quaternion).multiply(r.Torso.quaternion)
  .multiply(r.Shoulder_R.quaternion).multiply(r.Elbow_R.quaternion).multiply(r.Wrist_R.quaternion).invert()
 const pitch=-Math.asin(T.MathUtils.clamp(cast?.dir?.y||0,-.75,.75))-.07*kick
 q.multiply(legWork.inv.setFromAxisAngle(legWork.axis.set(1,0,0),pitch-borePitch))
 gun.quaternion.slerp(q,lock)
}
