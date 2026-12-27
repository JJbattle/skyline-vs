const axis=new V(0,1,0),clamp=T.MathUtils.clamp,zero=()=>new V()
const center=b=>b.p.clone().addScaledVector(axis,b.down?1.5:3.2)
let fx=[],shots=[],freeze=0,shake=0,matchAge=0,combatTime=0
let clash=null,countdown=0,outro=0,restartIn=0
const practiceOptions={playerAI:false,enemyAI:false,debug:false}
function controller(b){
 if(b===P)return training&&practiceOptions.playerAI?'ai':'player'
 return training&&!practiceOptions.enemyAI?'dummy':'ai'
}
function playerActive(){
 return state==='play'&&!rotationBlocked&&!restartIn&&P.hp>0&&controller(P)==='player'
}
function clearFx(){
 for(let a of [...fx,...shots])dispose(a)
 shots=[];fx=[];shake=freeze=0;clash=null
 for(const b of bots)resetGear(b)
}
function dispose(a){S.remove(a.o);a.o.material.dispose();if(a.o.geometry!==cube)a.o.geometry.dispose()}
function glow(p,c,w,h,d){
 let o=mesh(S,cube,new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false}),p.x,p.y,p.z)
 o.scale.set(w,h,d);return o
}
function spark(p,c,n=8){
 for(let i=0;i<n&&fx.length<95;i++){
  let v=new V().randomDirection().multiplyScalar(6+Math.random()*15)
  let o=glow(p,i%3?c:0xfffee7,.08,.1,.4+Math.random()*1.3)
  o.lookAt(p.clone().add(v));fx.push({o,v,ttl:.28,life:.28})
 }
}
function wave(p,c,r=1){
 const o=mesh(S,new T.RingGeometry(.88,1,32),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,depthWrite:false}),p.x,p.y,p.z)
 o.lookAt(C.position);fx.push({o,v:zero(),ttl:.22,life:.22,r})
}
function bladePath(b){
 if(!b.attack||b.attack.age<b.attack.move.wind-.115||b.attack.age>b.attack.move.wind+(b.attack.move.hits.length-1)*b.attack.move.interval+.12){b.prevTip=null;return}
 const tip=b.tip.getWorldPosition(zero()),hand=b.tip.parent.getWorldPosition(zero())
 if(b.prevTip&&tip.distanceTo(b.prevTip)<8){
  let geo=new T.BufferGeometry().setFromPoints([b.prevHand,b.prevTip,tip,tip,hand,b.prevHand])
  let o=mesh(S,geo,new T.MeshBasicMaterial({color:b.id?0x65ffff:0xffc344,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.64}),0,0,0)
  fx.push({o,v:zero(),ttl:.13,life:.13})
 }
 b.prevTip=tip;b.prevHand=hand
}
function init(b,z){
 Object.assign(b,{cost:rules.match.cost[b.id],budget:rules.match.budget,respawn:0,gait:null,blink:false,aiFollow:null,hp:600,maxBP:b.id?125:100,guard:0,guardCD:0,fire:0,hit:0,vy:0,
  pending:[],history:[],serial:0,groundSpeed:zero(),airborne:false,recharging:false,
  chainTime:0,hits:0,sum:0,bestHit:0,bestDmg:0,cancels:0,scale:1,downValue:0,
  gauge:0,seed:0,podWait:0,epoch:0,message:0,label:'',vector:zero(),push:zero(),
  walk:0,strafe:0,velocity:zero(),side:1,orbitSide:1,opener:true,alert:0,evadeAt:0,chainAt:0,think:0,plan:0,jump:0,aiFire:0,prevTip:null,lockBP:0,aiChange:8,aiCharge:0})
 clearReaction(b);b.energy=b.maxBP
 changeForm(b,b.id?'orbit':'force')
 b.base.visible=b.shadow.visible=true;b.p.set(0,0,z);b.base.rotation.set(0,z>0?Math.PI:0,0);b.pose()
}
function start(practice=false){
 if(study)return
 resetInput();clearFx();audio();beep(210,810,.32);training=practice
 P=bots[pick];E=bots[1-pick];matchAge=combatTime=outro=restartIn=0;time=rules.limit
 countdown=practice?0:3;state=practice?'play':'ready'
 requestLandscape()
 const z=practice?rules.trainingSpawn:rules.spawn
 init(P,z);init(E,-z)
 camDir.set(0,0,-1);hud();drawHud();camera(1);syncLayout()
}
function note(b,label,t=.62){b.message=t;b.label=label}
function parryBeam(t,velocity){
 if(!t.guard)return false
 const f=(t===P?E:P).p.clone().sub(t.p).setY(0).normalize()
 return -velocity.clone().normalize().dot(f)>=rules.parry.front
}
function blinkAway(t,b){
 if(!t.id||!t.seed||!t.blink||t.reaction||clash)return false
 const busy=t.attack||t.cast
 t.blink=false;t.seed=busy?0:t.seed*(1-rules.blink.tax)
 breakAction(t);t.guard=0;t.epoch++;t.inv=rules.blink.protect
 wave(center(t),cyan,4)
 const side=t.p.clone().sub(b.p).setY(0).normalize().applyAxisAngle(axis,Math.PI/2)
 if(side.dot(t.p)>0)side.negate()
 t.p.addScaledVector(side,rules.blink.distance)
 const r=Math.hypot(t.p.x,t.p.z)
 if(r>45){t.p.x*=45/r;t.p.z*=45/r}
 spark(center(t),cyan,14);note(t,'星燃 · 瞬身')
 return true
}
function crescent(b,t,kind){
 if(kind==='thrust')return
 const color=b.id?0x65ffff:0xffbd38
 const v=t.p.clone().sub(b.p);v.y=0;v.normalize()
 const pos=center(b).addScaledVector(v,.66)
 for(let n=0;n<2;n++){
  let o=mesh(S,new T.RingGeometry(n?5.18:4.55,5.24,32,1,-1.09,2.18),new T.MeshBasicMaterial({color:n?0xffffff:color,transparent:true,side:T.DoubleSide,depthWrite:false}),pos.x,pos.y,pos.z)
  o.quaternion.setFromUnitVectors(new V(1,0,0),v)
  const angle=({sweep:.72,rise:.1,finish:-.1,dive:-.3,cut:1.08,back:-1.04,spin:1.5,burst:1.3})[kind]||0
  o.rotateX(angle)
  fx.push({o,v:zero(),ttl:.17,life:.17})
 }
}
function interrupt(b){
 if(b.attack)b.lockBP=Math.max(b.lockBP,rules.motion.meleeDelay)
 b.attack=b.cast=b.link=null;b.capture=0;b.guard=0;b.dash=b.step=b.fire=b.split=0
 b.groundSpeed.setScalar(0)
 if(b.id)b.wingman.visible=false
}
function breakAction(b){
 interrupt(b);discardInputs(b,'interrupted');b.landing=0;b.aiCharge=0;b.aiFollow=null
}
function vulnerable(b){return !b.down&&!b.inv&&b.hp>0}
function damage(b,t,[base,penalty,down,reaction],label,melee=false,modifier=1){
 if(!vulnerable(t))return false
 if(blinkAway(t,b))return false
 if(clash){clash=null;breakAction(b)}
 breakAction(t)
 if(!t.chainTime){t.hits=t.sum=t.raw=t.downValue=0;t.scale=1}
 t.raw+=base*modifier*t.scale
 const total=Math.round(t.raw)
 t.hp=Math.max(0,t.hp-(total-t.sum));t.hit=.19;t.hits++;t.sum=total;t.chainTime=rules.combo;t.lastHit=label
 t.scale=Math.max(rules.minScale,t.scale-penalty/100);t.downValue+=down
 b.bestHit=Math.max(b.bestHit,t.hits);b.bestDmg=Math.max(b.bestDmg,t.sum)
 const h=rules.hurt
 t.forced=t.downValue>=rules.down-1e-8
 const strong=t.forced||reaction==='down'||reaction==='slam'
 const launch=reaction==='lift'||reaction==='launch'
 setReaction(t,launch?'launch':'stagger',reaction==='lift'?h.lift:launch?h.launch:melee?h.melee:h.shot)
 t.push.copy(t.p).sub(b.p);t.push.y=0
 t.push.normalize().multiplyScalar(strong?h.knockSpeed:reaction==='launch'?h.launchPush:reaction==='capture'?0:melee?h.meleePush:h.shotPush)
 t.vy=reaction==='slam'?-h.slamSpeed:reaction==='lift'?h.liftSpeed:strong||reaction==='launch'?h.launchSpeed:Math.max(t.vy,0)
 if(!strong&&reaction==='capture'){
  setReaction(t,'capture',h.capture);t.capture=h.capture;t.vy=0;wave(center(t),cyan,3.6)
 }
 if(!strong&&reaction==='float'){
  setReaction(t,'float',rules.comboShot.hang);t.vy=rules.comboShot.rise;t.push.setScalar(0)
 }
 if(strong){
  t.down=1;setReaction(t,t.forced?'forcedDown':'knockdown')
  b.link=null;wave(center(t),b.id?cyan:gold,5.4)
 }
 if(melee||strong){freeze=strong?rules.action.downPause:rules.action.meleePause;wave(center(t),0xffffd9,strong?4:2.7)}
 shake=strong?.33:melee?.15:.05
 spark(center(t),melee?0xffb229:0x37eaff,melee?15:6)
 beep(strong?210:135,39,melee?.26:.13,'sawtooth',melee?.15:.05)
 return true
}
function swept(from,to,point,radius){
 if(from.equals(to))return point.distanceTo(from)<=radius
 return new T.Line3(from,to).closestPointToPoint(point,true,zero()).distanceTo(point)<=radius
}
// Predict only vertical drift after a pod hit. Collision still uses the real target.
function volleyIntercept(t,origin,target,speed){
 const flight=origin.distanceTo(target)/speed
 const hang=t.reaction==='float'?Math.min(t.stun,flight):0
 const fall=flight-hang,g=t.seed?rules.orbit.gravity:1
 const dy=t.vy*flight-g*(14*hang*(flight-hang/2)+t.spec.gravity*fall*fall/2)
 const aim=target.clone()
 aim.y+=clamp(t.p.y+dy,0,rules.motion.ceiling)-t.p.y
 return aim
}
// Thin swept fins with bright leading edges. Visual only, no change to swept sphere tests.
function discMesh(origin,twin,parent=S){
 const pos=[],colors=[]
 const fin=new T.Color(twin?0xff6033:0xffac34),tip=new T.Color(0xfff7e1)
 for(const s of [-1,1]){
  const points=[[0,.24],[.8,.18],[1.65,-.64],[.55,-.24],[0,-.22]]
  for(const i of [0,1,3,1,2,3,0,3,4]){
   const [x,y]=points[i]
   pos.push(s*x,s*y,0)
   colors.push(...(i<2?tip:fin).toArray())
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const o=mesh(parent,g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),...origin.toArray())
 return o
}
function fireBolt(b,t,origin,m,target,tracking,scale=1,slant=0){
 if(tracking&&m===b.spec.moves.link&&t.chainTime&&t.lastHit===b.spec.moves.volley.name)
  target=volleyIntercept(t,origin,target,m.speed)
 const v=target.clone().sub(origin).normalize().applyAxisAngle(axis,slant).multiplyScalar(m.speed)
 const width=m.radius*1.24
 const o=m.returning?discMesh(origin,m===forms.sword.moves.twin):glow(origin,b.id?cyan:gold,width,width,m.radius*6)
 o.lookAt(origin.clone().add(v))
 const beamRound=['br','split','reflect','burst','link','heavy','pod','volley'].some(k=>b.spec.moves[k]===m)
 const shot={o,v,t,b,m,scale,beamRound,epoch:tracking?t.epoch:-1,left:m.range}
 shots.push(shot)
 beep(840,162,.15,'triangle',.065)
 return shot
}
function updateShots(dt){
 for(const a of shots){
  const {b,t,o,m,v}=a,p=o.position,prev=p.clone(),dest=center(t)
  if(a.volleyId?.bound&&t.reaction==='bound'&&a.volleyId.target===t)a.hit=true
  if(a.mirror){
   const delta=a.mirror.clone().sub(p)
   if(delta.length()>dt*m.speed){p.addScaledVector(v,dt);continue}
   p.copy(a.mirror);prev.copy(p);wave(p,gold,2)
   v.copy(a.epoch===t.epoch?dest:a.reflectTarget).sub(p).setLength(m.speed)
   a.mirror=null
  }
  if(a.back)v.copy(center(b)).sub(p).normalize().multiplyScalar(m.speed)
  else if(a.epoch===t.epoch){
   const aim=dest.clone().sub(p).normalize().multiplyScalar(m.speed)
   v.x+=(aim.x-v.x)*dt*m.turn;v.z+=(aim.z-v.z)*dt*m.turn;v.y+=(aim.y-v.y)*dt*m.pitch
   v.setLength(m.speed)
  }
  o.lookAt(p.clone().add(v))
  if(m.returning){o.rotateX(.76);o.rotateZ((a.back?-1:1)*matchAge*19)}
  const step=Math.min(a.left,m.speed*dt)
  p.addScaledVector(v,step/m.speed);a.left-=step
  if(!a.hit&&vulnerable(t)&&swept(prev,p,dest,1.72+m.radius)){
   if(a.beamRound&&parryBeam(t,v)){
    wave(p,cyan,2);note(t,'弹开')
    a.left=0
   }else{
    const landed=damage(b,t,m.hit,m.name,false,a.scale)
    if(landed&&a.volleyId&&!a.volleyId.bound&&!t.down){
     a.volleyId.bound=true
     setReaction(t,'bound',rules.comboShot.bind);t.push.setScalar(0);t.vy=0
    }
    a.hit=true
   }
   if(!m.returning)a.left=0
  }
  if(m.returning&&!a.back&&a.left<=0){a.back=true;a.hit=false;a.left=75}
  if(a.back&&p.distanceTo(center(b))<1.8)a.left=0
  if(a.left<=0)dispose(a)
 }
 shots=shots.filter(a=>a.left>0)
}
function fireBeam(b,t,a,origin,target){
 const m=a.move,end=target.clone().sub(origin).setLength(m.range).add(origin)
 const v=end.clone().sub(origin).normalize(),right=new V(-v.z,0,v.x).normalize()
 const lanes=a.key==='full'?[-2,-1,0,1,2]:[-.5,.5]
 let connected=false
 for(const n of lanes){
  const from=origin.clone().addScaledVector(right,n*1.35)
  const to=end.clone().addScaledVector(right,n*.95)
  const o=glow(from.clone().lerp(to,.5),a.key==='full'?[0xff466e,0xffbb43,0x65ffee,0x47aaff,0xce72ff][n+2]:gold,.88,.88,m.range)
  o.lookAt(to);fx.push({o,v:zero(),ttl:.095,life:.095})
  connected ||= swept(from,to,center(t),1.65+m.radius)
 }
 if(connected)damage(b,t,m.hit,m.name,false,a.scale)
}
function updateCast(b,t,dt){
 const a=b.cast,m=a.move
 a.age+=dt
 const tracking=a.epoch===t.epoch
 if(tracking&&(!a.fired||a.key==='full'))a.aim.copy(center(t))
 const origin=center(b),f=a.aim.clone().sub(origin).normalize(),right=new V(-f.z,0,f.x).normalize()
 if(m.assist){
  b.wingman.visible=true;b.wingman.position.copy(origin).addScaledVector(right,4).addScaledVector(axis,2)
  b.wingman.lookAt(a.aim)
 }
 while(a.fired<a.count&&a.age>=m.wind+m.interval*a.fired){
  if(m.detach){detachPack(b,f);return}
  const i=a.fired++,start=origin.clone()
  if(m.pool)b.pools[m.pool].n--
  if(m.assist)start.copy(b.wingman.position)
  if(m.reflect&&!i){
   a.mirror=start.clone().addScaledVector(right,5).addScaledVector(f,4)
   const o=mesh(S,new T.CircleGeometry(1.8,6),new T.MeshBasicMaterial({color:gold,side:T.DoubleSide,transparent:true}),...start.toArray())
   o.lookAt(C.position)
   fx.push({o,v:a.mirror.clone().sub(start).multiplyScalar(10),ttl:.48,life:.48,stop:.38})
  }
  if(m.split)start.y+=1.3
  if(m.count>1&&!m.beam)start.addScaledVector(right,i%2?1:-1)
  if(!i||a.key==='full')a.dir=f.clone()
  const target=start.clone().addScaledVector(a.dir,m.range)
  if(m.beam)fireBeam(b,t,a,start,target)
  else if(m.reflect){
   const bolt=fireBolt(b,t,start,m,a.mirror,tracking,a.scale)
   bolt.mirror=a.mirror;bolt.reflectTarget=a.aim.clone()
  }else{
   const bolt=fireBolt(b,t,start,m,a.fired===1||!m.interval?a.aim:target,tracking,a.scale,(m.spread||0)*(i%2?1:-1))
   if(a.key==='twin')bolt.volleyId=a.volleyId??={target:t,bound:false}
  }
  if(!i&&b.id&&['br','link','full'].includes(a.key)){
   for(const d of b.drones)if(d.mode==='standby')firePod(b,t,d)
  }
  b.fire=.21
 }
 if(a.age>=a.duration){b.cast=null;if(m.assist)b.wingman.visible=false}
}
function beginAction(b,t,cmd){
 if(b.reaction||clash||b.guard||!b.hp)return 'locked'
 const selected=selectMove(b,t,cmd)
 if(selected.wait)return 'wait'
 if(selected.reject)return selected.reject
 const {key,scale=1,route}=selected,m=b.spec.moves[key]
 if(!m){note(b,'未配置');return 'unassigned'}
 if(m.summon){
  if(!summon(b,m.summon))return 'resource'
  b.inv=0;return route
 }
 if(m.parry){
  if(b.guardCD)return 'resource'
  b.inv=0;b.link=null;b.guard=rules.parry.duration[b.id];b.guardCD=rules.parry.cooldown
  note(b,'光束格挡',b.guard);return 'guard'
 }
 if(m.seed){
  if(b.gauge<rules.orbit.seed){note(b,'星燃充能中');return 'resource'}
  b.inv=0;b.gauge=0;b.blink=true;b.seed=rules.orbit.duration;b.energy=b.maxBP
  wave(center(b),cyan,8);note(b,'星燃 · 推进强化');return 'seed'
 }
 if(m.pool&&!b.pools[m.pool].n){note(b,'残弹不足');return 'resource'}
 if(m.deploy){
  if(!deploy(b,t,cmd))return 'resource'
  if(cmd.volley&&controller(b)==='ai')b.aiFollow={at:combatTime+rules.orbit.charge,key:'c'}
  b.inv=0;return 'deploy'
 }
 if(key==='twin'&&controller(b)==='ai')b.aiFollow={at:combatTime+rules.comboShot.sweepCharge,key:'sweep'}
 const cost=m.boost||0
 if(cost>b.energy){note(b,'推进不足');return 'resource'}
 const stage=route==='branch'?(b.attack||b.link).stage+1:1
 if(route==='cancel')b.cancels++
 b.energy-=cost;b.inv=0
 if(cost||m.kind)b.lockBP=Math.max(b.lockBP,rules.motion.meleeDelay)
 interrupt(b)
 const tracking=redLock(b,t,m)
 const a={move:m,key,age:0,scale,epoch:tracking?t.epoch:-1,aim:center(t),fired:0,
          serial:++b.serial,stage,route,approach:0}
 if(m.kind){
  const dir=t.p.clone().sub(b.p);dir.y=0
  const travel=Math.min(m.reach,Math.max(0,dir.length()-rules.action.stopAt))
  a.approach=Math.min(travel/m.speed,Math.max(0,m.wind-rules.action.windMin))
  b.side=cmd.x<0?-1:1
  b.attack={...a,kind:m.kind,dir:dir.normalize(),left:m.reach,phase:0,duration:m.wind+(m.hits.length-1)*m.interval+m.recovery}
  beep(410,84,.22)
 }else{
  const count=m.pool?Math.min(m.count,b.pools[m.pool].n):m.count||1
  b.cast={...a,count,duration:m.wind+(count-1)*(m.interval||0)+m.recovery}
  if(m.split){b.epoch++;b.split=.46}
 }
 note(b,m.name)
 return route
}
function whiffTime(b,a){
 const r=rules.meleeTrial
 if(a.move.boost||a.key==='slam'||a.key==='sweep')return r.heavy
 if(a.kind==='thrust'||a.kind==='dive')return r.thrust
 if(a.key==='side'||a.key==='side2')return r.side
 return r[b.form]??r.heavy
}
function advanceMelee(b,t,dt){
 const a=b.attack,m=a.move
 const last=m.wind+(m.hits.length-1)*m.interval,end=last+m.active
 a.age+=dt;a.phase=Math.min(1,a.age/(last+m.recovery))
 if(a.age>end&&a.fired<m.hits.length){
  a.fired=m.hits.length
  if(!a.connected){
   a.whiffEnd=end
   a.duration=Math.max(a.duration,end+whiffTime(b,a))
   note(b,'挥空',.36)
  }
 }
 const tracking=a.epoch===t.epoch
 if(tracking)a.aim.copy(center(t))
 const delta=a.aim.clone().sub(center(b)),dy=delta.y;delta.y=0
 const dist=delta.length()
 const phase=attackPhase(a)
 if(tracking&&dist>.01&&(phase==='approach'||phase==='windup'))a.dir.copy(delta).normalize()
 if(phase==='approach'||phase==='windup'||phase==='active'){
  const step=a.kind==='sweep'&&a.age<m.wind-.1?0:Math.min(a.left,Math.max(dist-rules.action.stopAt,0),m.speed*dt)
  const side=a.kind==='spin'&&dist>5?b.side*dt*rules.action.sideSpeed:0
  const offset=a.dir.clone().multiplyScalar(step).addScaledVector(new V(-a.dir.z,0,a.dir.x),side)
  if(tracking&&dist<m.reach+5){
   const arc=a.kind==='dive'?Math.sin(Math.PI*Math.min(1,a.age/m.wind))*4:0
   const vertical=(m.verticalSpeed??rules.action.verticalSpeed)*dt
   offset.y=clamp(dy+arc,-vertical,vertical);b.vy=0
  }
  // Bill only attack motion, before gravity, body separation and knockback.
  const rate=m.boost||a.kind==='sweep'?0:rules.meleeTrial.rate
  const cost=offset.length()*rate,scale=cost>b.energy?b.energy/cost:1
  const dest=offset.multiplyScalar(scale).add(b.p)
  dest.y=clamp(dest.y,0,rules.motion.ceiling)
  const radius=Math.hypot(dest.x,dest.z)
  if(radius>45){dest.x*=45/radius;dest.z*=45/radius}
  b.energy=Math.max(0,b.energy-b.p.distanceTo(dest)*rate)
  b.p.copy(dest);a.left-=step*scale
 }else if(a.key==='cross'&&a.lastHit&&a.age<a.lastHit+.13)b.p.addScaledVector(a.dir,dt*64)
 if(a.age>=a.duration){b.attack=null;b.lockBP=Math.max(b.lockBP,rules.motion.meleeDelay)}
}
function activeHit(b){
 const a=b.attack
 if(!a||attackPhase(a)!=='active')return null
 const since=a.age-a.move.wind-a.fired*a.move.interval
 if(since< -1e-8)return null
 if(since>a.move.active+1e-8){
  a.fired++
  return null
 }
 return center(b).addScaledVector(a.dir,rules.action.offset)
}
function strike(b,t,point,breakthrough=false){
 const a=b.attack,m=a.move,index=a.fired
 if(!breakthrough){
  if(!vulnerable(t))return
  if(a.kind==='sweep'){
   const delta=center(t).sub(center(b))
   if(Math.abs(delta.y)>4||delta.setY(0).length()>rules.comboShot.reach||
      delta.normalize().dot(a.dir)<Math.cos(rules.comboShot.halfAngle))return
  }else if(point.distanceTo(center(t))>m.radius+rules.action.body)return
 }
 a.fired++
 crescent(b,t,a.kind)
 if(!damage(b,t,m.hits[index],m.name,true,a.scale))return
 a.connected=true
 if(a.fired===m.hits.length){
  a.lastHit=a.age
  if(!t.down&&b.spec.links[a.key])b.link=a
  if(a.kind==='rise')b.vy=10
 }
}
function meleeContact(){
 const p=activeHit(P),e=activeHit(E)
 if(p&&e&&p.distanceTo(e)<P.attack.move.radius+E.attack.move.radius){
  clash={age:0}
  for(const b of bots)discardInputs(b,'clash')
  wave(p.lerp(e,.5),gold,4)
  tickClash(0)
  return
 }
 if(p)strike(P,E,p)
 if(e&&E.attack)strike(E,P,e)
}
function tickClash(dt){
 const cfg=rules.clash
 clash.age+=dt
 if(dt){
  if(Math.floor(clash.age*9)!==Math.floor((clash.age-dt)*9))spark(center(P).lerp(center(E),.5),gold,4)
  if(controller(P)==='player')controls()
  for(const b of bots){
   const t=b===P?E:P
   if(controller(b)==='ai'&&clash.age>cfg.aiEscape&&b.energy>=cfg.escape&&b.energy<t.energy)submit(b,'shift')
  }
 }
 for(const b of bots){
  const t=b===P?E:P
  b.energy=Math.max(0,b.energy-(dt?dt*cfg.drain:cfg.impact)*t.attack.move.power)
 }
 let escape=null
 if(P.energy&&E.energy){
  for(const b of bots){
   const cmd=b.pending.shift()
   if(!cmd)continue
   if(cmd.k==='c'&&!b.id&&b.energy>=rules.pack.counter.cost){
    resolveInput(cmd,'counter',b);clash=null
    counterPack(b,b===P?E:P)
    return
   }
   if(['step','shift'].includes(cmd.k)&&b.energy>=cfg.escape){
    escape=b;resolveInput(cmd,'escape',b);break
   }
   resolveInput(cmd,'locked',b)
  }
  if(!escape)return
 }
 clash=null
 for(const b of bots)discardInputs(b,'clash-end')
 if(!P.energy&&!E.energy){
  for(const b of bots){interrupt(b);setReaction(b,'recoil',cfg.stun);note(b,'拼刀 · 平手')}
  return
 }
 const loser=!P.energy?P:!E.energy?E:escape,winner=loser===P?E:P
 interrupt(loser)
 if(escape){
  loser.energy-=cfg.escape;setReaction(loser,'recoil',cfg.stun)
  loser.push.copy(loser.p).sub(winner.p).setY(0).setLength(cfg.distance*rules.hurt.friction)
  winner.attack.fired=winner.attack.move.hits.length
  winner.attack.age=winner.attack.duration-winner.attack.move.recovery
  crescent(winner,loser,winner.attack.kind);note(loser,'脱离拼刀')
 }else strike(winner,loser,center(loser),true)
}
function boost(b,cmd,f,right){
 const a=b.attack||b.cast,m=rules.motion
 if(a){
  if(a.move.nd===false||a.age>(a.move.ndEnd??a.duration))return 'closed'
  if(a.whiffEnd!==undefined&&a.age<a.whiffEnd+rules.meleeTrial.lock)return 'wait'
  if(a.age<a.move.nd)return 'wait'
 }
 const step=cmd.k==='step',cost=boostCost(b,step?m.step:m.nd)
 if(b.energy<cost){note(b,'推进不足');return 'resource'}
 interrupt(b)
 b.vector.copy(f).multiplyScalar(cmd.z).addScaledVector(right,cmd.x)
 if(b.vector.length()<.12)b.vector.copy(f)
 b.vector.normalize();b.energy-=cost;b.lockBP=m.delay;b.vy=0
 if(step){b.step=m.stepTime;b.epoch++}else b.dash=m.ndTime
 if(a)b.cancels++
 note(b,a?'推进取消':step?'垫步':'高速推进',.34)
 beep(240,63,.25);spark(center(b),cyan,6)
 return step?'step':'dash'
}
// Inspect projectiles in flight, never the opponent's input buffer. A late read can still lose.
function dangerTo(b,t){
 let soon=.35,threat=null
 const here=center(b)
 for(const a of shots){
  if(a.t!==b||a.hit||a.back||a.mirror)continue
  const v=a.v,delta=here.clone().sub(a.o.position)
  const eta=delta.dot(v)/v.lengthSq()
  if(!(eta>0&&eta<soon)||eta*a.m.speed>a.left)continue
  const closest=delta.addScaledVector(v,-eta)
  if(closest.lengthSq()>(2.03+a.m.radius)**2)continue
  const facing=t.p.clone().sub(b.p).setY(0).normalize()
  soon=eta
  threat={eta,beam:a.beamRound&&-v.dot(facing)>=rules.parry.front*a.m.speed}
 }
 return threat
}
function aiInput(b,t,dt,d){
 const free=!b.attack&&!b.cast&&!b.guard&&!b.step&&!b.dash&&!b.landing&&!b.pending.length
 if(!b.think){
  b.think=.43+Math.random()*.49
  b.orbitSide=Math.random()<.38?-b.orbitSide:b.orbitSide
  b.plan=Math.random()
  if(b.opener&&!b.id){
   b.opener=false
   b.aiChange=b.plan<.48?0:3
  }
  b.jump=b.energy>38&&(t.p.y>b.p.y+4||b.plan<.12)?.37:0
 }
 const desired={orbit:24,force:14,sword:8,blast:30,core:22}[b.form]
 const wall=b.p.x*b.p.x+b.p.z*b.p.z>38*38
 if(wall&&(b.p.z*(t.p.x-b.p.x)-b.p.x*(t.p.z-b.p.z))*b.orbitSide>0)b.orbitSide*=-1
 let x=b.orbitSide*(d>desired+6?.47:.78),z=d>desired+3?1:d<desired-3?-.72:0,k
 if(wall&&z<0)z=0
 if(b.reaction){
  if(b.reaction==='launch'&&b.hurtAge>=rules.hurt.techAfter&&b.plan>.45)submit(b,'recover',{x,z})
  return {x:0,z:0}
 }
 // Player charge survives target knockdown, but breaks on the charging pilot's own hit.
 if(!b.id&&!b.aiChange&&b.spec.charge.j&&!b.aiFollow)b.aiCharge=Math.min(b.spec.charge.j,b.aiCharge+dt)
 if(!b.id&&!b.aiFollow&&!b.link&&b.form!=='core'&&b.aiCharge>=rules.pack.charge&&free&&t.hp&&
    (t.down||t.inv>.15||d>17||t.reaction||b.aiFire===0)){
  b.aiCharge=0;b.aiChange=10;submit(b,'c')
  return {x,z}
 }
 if(b.form==='core'&&!b.recall&&free){
  const preferred=d<13?'o':d>25?'l':b.plan<.42?'l':'o'
  const slots=[preferred,'u','o','l']
  const choice=slots.find(slot=>b.racks.some(r=>r.form===b.spec.slots[slot]&&r.state!=='launch'))
  if(choice)submit(b,choice,{x,z})
  return {x,z}
 }
 if(b.form==='force'&&!b.link&&!b.aiChange&&b.aiCharge>.8&&d<14&&t.attack&&t.attack.age<t.attack.move.wind&&free&&
    b.energy>40&&combatTime>b.evadeAt&&t.attack.age>.086){
  submit(b,'step',{x:b.orbitSide,z:-.35});b.evadeAt=combatTime+1
  return {x,z}
 }
 if(!t.hp||t.down||t.inv>.15){b.aiFollow=null;b.alert=0;return {x,z}}
 // Keep confirmed combos ahead of defense. A miss cannot trigger a follow-up.
 if(b.link){
  const edges=b.spec.links[b.link.key]
  if(!b.pending.length&&combatTime>=b.chainAt){
   const e=edges[Math.floor(b.plan*edges.length)]
   submit(b,e.key,{x:0,z:e.front?1:0})
   b.chainAt=combatTime+.09
  }
  return {x:0,z:0}
 }
 if(b.aiFollow){
  const next=b.aiFollow
  if(combatTime>=next.at){
   b.aiFollow=null
   if(next.key==='c'||(t.reaction==='bound'&&d<rules.comboShot.reach+2))submit(b,next.key)
  }
  return {x:0,z:0}
 }

 if(b.id&&!b.aiChange&&b.spec.charge.j)b.aiCharge+=dt
 // Same release and follow-up windows as manual play.
 if(b.cast?.key==='arc'&&b.cast.fired&&b.cast.age>b.cast.move.wind+.095&&
    !b.pending.length&&d<17&&b.energy>18&&b.plan>.3){
  submit(b,'k',{x:0,z:1})
  return {x:0,z:1}
 }
 if(!free)return {x,z}
 if(combatTime>=b.evadeAt){
  const threat=dangerTo(b,t)
  const lunge=t.attack&&d<12&&t.attack.age<t.attack.move.wind
  b.alert=threat||lunge?b.alert+dt:0
  if(b.alert>.092&&b.plan>.16){
   const guard=threat?.beam&&b.spec.slots.o==='parry'&&!b.guardCD&&
     (b.energy<28||b.plan>.64)
   if(guard||b.energy>=boostCost(b,rules.motion.step)+8){
    b.alert=0;b.evadeAt=combatTime+.87;b.aiFire=.17
    submit(b,guard?'o':'step',{x:b.orbitSide,z:0})
    return {x:b.orbitSide,z:0}
   }
  }
 }
 if(b.form==='force'&&b.aiCharge>1.29&&d>9&&d<20&&!wall)return {x,z:-.4}
 if(b.aiFire)return {x,z,up:b.jump>0}
 const has=slot=>{
  const m=b.spec.moves[b.spec.slots[slot]]
  return !!m&&(!m.pool||b.pools[m.pool].n>0)&&(!m.boost||m.boost<=b.energy)
 }
 if(b.id&&b.gauge>=rules.orbit.seed)k='l'
 else if(b.id&&b.aiCharge>=b.spec.charge.j){b.aiCharge=0;b.aiChange=6;k='c'}
 else if(d>desired+12&&b.energy>59&&!wall){k='shift';x*=.45;z=1}
 else if(b.form==='sword'&&d<14&&has('u')&&b.plan>.42)k='u'
 else if(b.form==='force'&&d>7&&d<18&&has('i')&&b.plan>.39)k='i'
 else if(b.form==='blast'&&d<10&&has('i'))k='i'
 else if(d<11&&b.form!=='core'&&b.form!=='blast'&&b.energy>7){
  k=b.id&&b.plan<.23&&has('i')?'i':'k'
  if(b.plan>.46){x=0;z=0}
 }else if(b.id&&b.drones.filter(p=>!p.mode).length>=rules.comboShot.count&&
    b.pools.pod.n>=rules.comboShot.count&&!b.podWait&&redLock(b,t)&&(b.seed||b.plan<.4)){
  submit(b,'u',{x,z},'volley')
  return {x,z}
 }else if(redLock(b,t)){
  const choices=b.form==='blast'?['j','u','k','l']:b.form==='sword'?['l','j']:b.id?['j','u']:['j','u','l']
  if(b.plan<.31)choices.unshift(choices.splice(1,1)[0])
  k=choices.find(slot=>has(slot)&&!(b.id&&slot==='u'&&b.podWait))
 }
 if(k)submit(b,k,{x,z})
 b.aiFire=k?.37+Math.random()*.42:.1
 return {x,z,up:b.jump>0}
}
function tickTimers(b,dt){
 b.recharging=false
 for(const key of ['guard','guardCD','fire','hit','landing','step','dash','message','lockBP','chainTime','aiFire','jump','think','aiChange','podWait','split'])
  b[key]=Math.max(0,b[key]-dt)
 if(b.link){
  if(b.link!==b.attack)b.link.age+=dt
  const elapsed=b.link.age-b.link.lastHit
  if(!b.spec.links[b.link.key].some(e=>elapsed<=e.window))b.link=null
 }
 updateReaction(b,dt)
 if(!b.chainTime)resetCombo(b)
 updateResources(b,dt)
}
function run(b,t,dt){
 const f=t.p.clone().sub(b.p);f.y=0;const dist=f.length()
 if(dist<.001)f.z=b===P?-1:1
 f.normalize();const right=new V(-f.z,0,f.x)
 const role=controller(b)
 const {x,z,up}=role==='player'?controls():role==='ai'?aiInput(b,t,dt,dist):{x:0,z:0}
 processInputs(b,t,f,right)
 const m=rules.motion,seed=rules.orbit
 const free=!b.reaction&&(!b.guard||!b.id||b.seed)&&!b.landing
 const startPos=b.p.clone(),boosting=b.dash||b.step
 const canMove=free&&!b.attack&&!b.cast?.move.stop&&!boosting
 b.walk=canMove?z:0;b.strafe=canMove?x:0
 if(boosting){
  let advance=dt*(b.step?m.stepSpeed:b.spec.dash*(b.seed?seed.dash:1))
  if(b.vector.dot(f)>.8)advance=Math.min(Math.max(dist-3.65,0),advance)
  b.p.addScaledVector(b.vector,advance)
  if(Math.random()<dt*36)spark(center(b).addScaledVector(b.vector,-1.5),cyan,1)
 }else if(b.attack)advanceMelee(b,t,dt)
 else if(canMove){
  const v=f.clone().multiplyScalar(z).addScaledVector(right,x).clampLength(0,1).multiplyScalar(b.spec.move)
  const accel=b.groundSpeed.dot(v)<0?(b.spec.turn??m.turn):(b.spec.accel??m.accel)
  b.groundSpeed.add(v.sub(b.groundSpeed).clampLength(0,accel*dt))
  b.p.addScaledVector(b.groundSpeed,dt)
 }else b.groundSpeed.setScalar(0)
 const face=b.attack?.dir||f
 b.base.rotation.y=Math.atan2(face.x,face.z)
 if(up&&!b.guard&&!b.respawn&&canMove&&b.energy>0){
  b.vy=b.p.y<m.ceiling?m.jumpSpeed:0
  b.energy=Math.max(0,b.energy-boostCost(b,dt*m.jumpDrain));b.lockBP=m.jumpDelay
 }else if(!boosting&&!b.capture&&b.reaction!=='bound'){
  b.vy=Math.max(-m.fall,b.vy-(b.reaction==='float'?14:b.spec.gravity)*(b.seed?seed.gravity:1)*dt)
  if(free&&!b.lockBP&&!b.attack&&!b.airborne&&b.p.y<=0){
   b.recharging=b.energy<b.maxBP
   b.energy=Math.min(b.maxBP,b.energy+(b.spec.recharge??m.recharge)*dt)
  }
 }
 b.p.y=clamp(b.p.y+b.vy*dt,0,m.ceiling)
 if(b.p.y<=0){
  if(b.airborne&&free&&!b.attack&&!boosting)b.landing=b.energy?m.land:m.emptyLand
  b.vy=0
 }
 b.airborne=b.p.y>0
 b.p.addScaledVector(b.push,dt);b.push.multiplyScalar(Math.exp(-dt*rules.hurt.friction))
 b.p.y=clamp(b.p.y,0,m.ceiling)
 const sep=t.p.clone().sub(b.p)
 if(sep.length()<3.55&&!b.down&&!t.down&&!b.inv&&!t.inv&&b.attack?.key!=='cross'&&t.attack?.key!=='cross')
  b.p.addScaledVector(f,sep.length()-3.55)
 const r=Math.hypot(b.p.x,b.p.z)
 if(r>45){b.p.x*=45/r;b.p.z*=45/r}
 b.velocity.copy(b.p).sub(startPos).multiplyScalar(1/dt)
}
function updateEffects(dt){
 for(const a of fx){
  const moving=a.stop?Math.min(dt,Math.max(0,a.ttl-a.stop)):dt
  a.ttl-=dt;a.o.position.addScaledVector(a.v,moving)
  if(a.guard){
   const b=a.guard,t=b===P?E:P
   a.o.position.copy(center(b)).addScaledVector(t.p.clone().sub(b.p).normalize(),2.45)
   a.o.lookAt(center(t));a.o.material.opacity=.24+.14*Math.sin(age*27)
  }else a.o.material.opacity=Math.max(0,a.ttl/a.life)*.84
  if(a.r)a.o.scale.setScalar((1-a.ttl/a.life)*a.r)
  if(a.ttl<=0)dispose(a)
 }
 fx=fx.filter(a=>a.ttl>0);shake=Math.max(0,shake-dt*1.5)
}
function scoreOf(b){return !b.hp?b.budget:b.budget-b.cost*(1-b.hp/600)}
function loseSortie(b){
 breakAction(b);b.budget=Math.max(0,b.budget-b.cost);b.down=1
 b.respawn=rules.match.wait
 if(b===P)resetInput()
 resetGear(b);b.base.visible=b.shadow.visible=false
 for(const a of shots)dispose(a)
 shots.length=0
 if(b.budget)wave(center(b),gold,8)
}
function sortieTick(b,t,dt){
 if(!b.respawn)return
 b.respawn=Math.max(0,b.respawn-dt)
 if(b.respawn)return
 const {budget,gauge,bestHit,bestDmg,cancels}=b
 const pos=t.p.clone().setY(0)
 if(pos.length()<1)pos.set(0,0,b===P?-1:1)
 pos.setLength(-rules.spawn)
 init(b,pos.z);b.p.set(pos.x,rules.match.height,pos.z);b.airborne=true
 Object.assign(b,{budget,gauge,bestHit,bestDmg,cancels,inv:rules.match.shield})
 b.base.rotation.set(0,Math.atan2(t.p.x-b.p.x,t.p.z-b.p.z),0)
}
function simulate(dt){
 if(holds.size)cancelLostDrags()
 if(restartIn){
  restartIn=Math.max(0,restartIn-dt)
  if(restartIn<1e-8)start(true)
  return
 }
 if(freeze>0){freeze=Math.max(0,freeze-dt);return}
 combatTime+=dt;matchAge+=dt;time=Math.max(0,rules.limit-matchAge)
 if(!training){sortieTick(P,E,dt);sortieTick(E,P,dt)}
 for(const b of bots)if(!b.respawn)tickTimers(b,dt)
 if(clash)tickClash(dt)
 else{
  if(P.hp)run(P,E,dt)
  if(E.hp)run(E,P,dt)
  for(const b of bots)if(b.cast)updateCast(b,b===P?E:P,dt)
  meleeContact()
 }
 const [cinder,orbit]=bots // Equipment updates continue while the opponent re-enters.
 if(orbit.hp)updateDrones(orbit,cinder,dt)
 updateShots(dt)
 if(cinder.hp)updatePacks(cinder,orbit,dt)
 updateEffects(dt)
 if(training){
  if(controller(E)==='ai'&&(!P.hp||!E.hp)){
   resetInput();restartIn=rules.trainingRestart;touch.style.display='none';$('keys').hidden=true
  }else if(controller(E)==='dummy'&&!E.chainTime&&E.hp<600){
   E.hp=600
   if(P.p.distanceTo(E.p)>24)E.p.copy(P.p).addScaledVector(camDir,10)
  }
 }else{
  for(const b of bots)if(!b.hp&&!b.respawn)loseSortie(b)
  if(P.budget&&E.budget&&time>0)return
  state='finish';outro=1.35;resetInput();touch.style.display='none'
  beep(scoreOf(P)>scoreOf(E)?420:190,scoreOf(P)>scoreOf(E)?1160:54,.6)
  const target=center(scoreOf(P)>scoreOf(E)?E:P)
  wave(target,gold,8);spark(target,gold,40)
 }
}
