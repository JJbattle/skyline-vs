// One synchronized clinch per duel. Only the normal input queue may start a rush.
let grapple=null
function armored(b){
 const a=b.attack
 return a?.key==='grab'&&a.age<=a.move.wind+a.move.active
}
function seize(b,t){
 const dir=b.attack.dir.clone()
 if(!damage(b,t,b.attack.move.hits[0],'镇岳擒抱',true)||!t.hp||t.down)return
 breakAction(b);breakAction(t);clearReaction(t)
 resetInput()
 for(const unit of [b,t]){
  unit.vy=0;unit.push.setScalar(0);unit.velocity.setScalar(0);unit.walk=unit.strafe=0
 }
 const gap=3.6
 // Keep the defender inside the arena even when seized against the wall.
 t.p.copy(b.p).addScaledVector(dir,gap)
 const r=Math.hypot(t.p.x,t.p.z)
 if(r>45){t.p.x*=45/r;t.p.z*=45/r;b.p.copy(t.p).addScaledVector(dir,-gap)}
 b.base.rotation.y=Math.atan2(dir.x,dir.z);t.base.rotation.y=b.base.rotation.y+Math.PI
 grapple={b,t,dir,left:rules.grapple.duration,arc:0,angle:null,turns:0,elapsed:0,
  chargeFrom:0,next:.16,count:0,action:'',escapeRate:rules.grapple.turnMin+rules.grapple.turnSpread*t.plan}
 wave(center(t),gold,4.4)
}
function turnStick(x,z){
 const g=grapple
 if(!g||g.t!==P||!playerActive())return
 if(Math.hypot(x,z)<.55){g.angle=null;return}
 const angle=Math.atan2(z,x)
 if(g.angle!=null){
  const d=angle-g.angle,delta=Math.atan2(Math.sin(d),Math.cos(d))
  if(Math.abs(delta)<2.1)g.arc+=delta
 }
 g.angle=angle
}
function releaseGrip(slide=false){
 if(!grapple)return
 const {b,t,dir}=grapple
 grapple=null;resetInput()
 for(const unit of [b,t]){discardInputs(unit,'interrupted');unit.fire=0;unit.airborne=unit.p.y>0}
 if(slide&&t.hp&&b.hp){
  setReaction(t,'skid',rules.grapple.slide)
  t.inv=rules.grapple.slide;t.push.copy(dir).multiplyScalar(34)
  setReaction(b,'recoil',.46);note(t,'脱身滑行',1)
 }
}
function grappleCommand(b,k){
 const g=grapple,cfg=rules.grapple
 if(g.b!==b||!['j','k','c'].includes(k))return 'locked'
 const t=g.t
 if(k==='c'){
  releaseGrip()
  const origin=belly(b,g.dir),aim=center(t)
  sunColumn(origin,aim.sub(origin).normalize(),.64)
  damage(b,t,cfg.finish,'日冕终结',true)
  setReaction(b,'recoil',.62);note(b,'日冕终结')
  return 'natural'
 }
 if(g.elapsed<g.next||g.count>=cfg.limit)return 'locked'
 const shot=k==='j'
 if(shot&&!b.pools.gun.n)return 'resource'
 if(shot){
  b.pools.gun.n--
  // A palm tap releases the same trigger used for the finisher.
  g.chargeFrom=g.elapsed
 }
 g.count++;g.action=k;g.next=g.elapsed+cfg.interval
 b.fire=.21
 const label=shot?'掌心零射':'破甲拳'
 note(b,label,.35);wave(center(t),shot?cyan:gold,2.6)
 damage(b,t,shot?cfg.palm:cfg.fist,label,false,1,true)
 if(grapple){t.push.setScalar(0);t.vy=0;clearReaction(t)}
 return 'natural'
}
function tickGrapple(dt){
 const g=grapple,{b,t}=g,cfg=rules.grapple
 g.left-=dt;g.elapsed+=dt
 // Count complete signed revolutions. Reversing direction cancels progress.
 if(controller(t)==='ai'&&g.elapsed>(mediumAI()?.85:.34))g.arc+=dt*g.escapeRate*2*Math.PI
 while(Math.abs(g.arc)>=Math.PI*2-1e-6){
  g.arc-=Math.sign(g.arc)*2*Math.PI;g.turns++;g.left-=cfg.escape
  wave(center(t),cyan,3)
 }
 if(g.left<=1e-8){releaseGrip(true);return}
 t.chainTime=rules.combo
 if(controller(b)==='ai'){
  const medium=mediumAI()
  if(g.elapsed-g.chargeFrom>=cfg.charge+(medium?.65:0)-1e-8)submit(b,'c')
  else if(g.elapsed>=g.next&&g.count<(medium?2:cfg.limit))submit(b,g.count===1&&b.pools.gun.n&&b.plan<.58?'j':'k')
 }
 for(const unit of [t,b]){
  const cmd=unit.pending.shift()
  if(cmd)resolveInput(cmd,grappleCommand(unit,cmd.k),unit)
  if(!grapple)return
 }
}
function belly(b,f){
 return center(b).addScaledVector(f,1.65).addScaledVector(axis,-.13)
}
// All three layers and all pulses share one immutable unit tube.
const sunTube=new T.CylinderGeometry(1,1,1,20,1,true)
function sunColumn(start,dir,life){
 const m=forms.shell.moves.sun
 const at=start.clone().addScaledVector(dir,m.range*.5)
 for(const [radius,color,alpha] of [[m.radius,0x18ecd2,.26],[1.42,0x89ffff,.57],[.86,0xfffbd0,.97]]){
  const o=mesh(S,sunTube,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide}),...at.toArray())
  o.scale.set(radius,m.range,radius)
  o.quaternion.setFromUnitVectors(axis,dir)
  fx.push({o,v:zero(),ttl:life,life,alpha})
 }
 wave(start,cyan,3.25)
}
