const axis=new V(0,1,0),clamp=T.MathUtils.clamp,zero=()=>new V()
const center=b=>b.p.clone().addScaledVector(axis,b.down?1.5:3.2)
let fx=[],shots=[],freeze=0,shake=0,matchAge=0,combatTime=0
let clash=null,countdown=0,outro=0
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
 if(!b.attack||b.attack.phase<.22||b.attack.phase>.82){b.prevTip=null;return}
 const tip=b.tip.getWorldPosition(zero()),hand=center(b).lerp(tip,.32)
 if(b.prevTip&&tip.distanceTo(b.prevTip)<8){
  let geo=new T.BufferGeometry().setFromPoints([b.prevHand,b.prevTip,tip,tip,hand,b.prevHand])
  let o=mesh(S,geo,new T.MeshBasicMaterial({color:b.id?0x65ffff:0xffc344,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.64}),0,0,0)
  fx.push({o,v:zero(),ttl:.13,life:.13})
 }
 b.prevTip=tip;b.prevHand=hand
}
function init(b,z){
 Object.assign(b,{hp:600,maxBP:b.id?125:100,guard:0,guardCD:0,capture:0,fire:0,stun:0,down:0,hit:0,inv:0,vy:0,
  chainTime:0,hits:0,sum:0,bestHit:0,bestDmg:0,cancels:0,scale:1,downValue:0,
  gauge:0,seed:0,podWait:0,epoch:0,message:0,label:'',vector:zero(),push:zero(),
  walk:0,strafe:0,velocity:zero(),side:1,think:0,plan:0,jump:0,aiFire:0,prevTip:null,lockBP:0,aiChange:8,aiCharge:0})
 b.energy=b.maxBP
 changeForm(b,b.id?'orbit':'force')
 b.base.visible=b.shadow.visible=true;b.p.set(0,0,z);b.base.rotation.y=z>0?Math.PI:0;b.pose()
}
function start(practice=false){
 resetInput();clearFx();audio();beep(210,810,.32);training=practice
 P=bots[pick];E=bots[1-pick];matchAge=combatTime=outro=0;time=rules.limit
 countdown=practice?0:3;state=practice?'play':'ready'
 const z=practice?rules.trainingSpawn:rules.spawn
 init(P,z);init(E,-z)
 camDir.set(0,0,-1);hud();drawHud();camera(1)
}
function note(b,label,t=.62){b.message=t;b.label=label}
function guard(b){
 if(b.energy<boostCost(b,12)){note(b,'推进不足');return}
 b.guard=.46;b.energy-=boostCost(b,12);b.lockBP=.58;b.guardCD=.92
 note(b,'护壁展开',.45);beep(370,940)
 let o=mesh(S,new T.CircleGeometry(3.6,6),new T.MeshBasicMaterial({color:0x70ffff,side:T.DoubleSide,transparent:true,opacity:.38,depthWrite:false}),0,0,0)
 fx.push({o,v:zero(),ttl:.46,life:.46,guard:b})
}
function crescent(b,t,kind){
 if(kind==='thrust')return
 const color=b.id?0x65ffff:0xffbd38
 const v=t.p.clone().sub(b.p);v.y=0;v.normalize()
 const pos=center(b).addScaledVector(v,.66)
 for(let n=0;n<2;n++){
  let o=mesh(S,new T.RingGeometry(n?5.18:4.55,5.24,32,1,-1.09,2.18),new T.MeshBasicMaterial({color:n?0xffffff:color,transparent:true,side:T.DoubleSide,depthWrite:false}),pos.x,pos.y,pos.z)
  o.quaternion.setFromUnitVectors(new V(1,0,0),v)
  const angle=({rise:.1,finish:-.1,dive:-.3,cut:1.08,back:-1.04,spin:1.5,burst:1.3})[kind]||0
  o.rotateX(angle)
  fx.push({o,v:zero(),ttl:.17,life:.17})
 }
}
function interrupt(b){
 b.attack=b.cast=b.link=null;b.capture=0;b.dash=b.step=b.fire=b.split=0
 if(b.id)b.wingman.visible=false
}
function damage(b,t,[base,penalty,down,reaction],label,melee=false,modifier=1){
 if(t.inv||t.down||t.hp<=0)return false
 if(t.guard){
  spark(center(t),cyan);beep(625,410,.16);note(t,'防御成功')
  if(melee){interrupt(b);b.stun=.25;b.push.copy(b.p).sub(t.p).normalize().multiplyScalar(16)}
  return false
 }
 if(clash){clash=null;interrupt(b)}
 interrupt(t)
 if(!t.chainTime){t.hits=t.sum=t.raw=t.downValue=0;t.scale=1}
 t.raw+=base*modifier*t.scale
 const total=Math.round(t.raw)
 t.hp=Math.max(0,t.hp-(total-t.sum));t.hit=.19;t.hits++;t.sum=total;t.chainTime=rules.combo;t.lastHit=label
 t.scale=Math.max(rules.minScale,t.scale-penalty/100);t.downValue+=down
 b.bestHit=Math.max(b.bestHit,t.hits);b.bestDmg=Math.max(b.bestDmg,t.sum)
 const strong=t.downValue>=rules.down-1e-8||reaction==='down'||reaction==='slam'
 t.stun=strong?.83:reaction==='capture'?.85:reaction==='lift'?.63:melee?.46:.21
 t.push.copy(t.p).sub(b.p);t.push.y=0
 t.push.normalize().multiplyScalar(strong?30:reaction==='launch'?23:reaction==='capture'?0:melee?4:2)
 t.vy=reaction==='slam'?-19:reaction==='lift'?14:strong||reaction==='launch'?9:Math.max(t.vy,0)
 if(!strong&&reaction==='capture'){
  t.capture=.48;t.vy=0;wave(center(t),cyan,3.6)
 }
 if(strong){t.down=.83;t.inv=1.13;wave(center(t),b.id?cyan:gold,5.4)}
 if(melee||strong){freeze=strong?.075:.037;wave(center(t),0xffffd9,strong?4:2.7)}
 shake=strong?.33:melee?.15:.05
 spark(center(t),melee?0xffb229:0x37eaff,melee?15:6)
 beep(strong?210:135,39,melee?.26:.13,'sawtooth',melee?.15:.05)
 return true
}
function swept(from,to,point,radius){
 if(from.equals(to))return point.distanceTo(from)<=radius
 return new T.Line3(from,to).closestPointToPoint(point,true,zero()).distanceTo(point)<=radius
}
function fireBolt(b,t,origin,m,target,tracking,scale=1,slant=0){
 const v=target.clone().sub(origin).normalize().applyAxisAngle(axis,slant).multiplyScalar(m.speed)
 const width=m.radius*1.24,o=glow(origin,b.id?cyan:gold,width,width,m.returning?.62:m.radius*6)
 o.lookAt(origin.clone().add(v))
 if(m.returning)o.scale.x=3.1
 const shot={o,v,t,b,m,scale,epoch:tracking?t.epoch:-1,left:m.range}
 shots.push(shot)
 beep(840,162,.15,'triangle',.065)
 return shot
}
function updateShots(dt){
 for(const a of shots){
  const {b,t,o,m,v}=a,p=o.position,prev=p.clone(),dest=center(t)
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
  if(m.returning)o.rotateZ(matchAge*19)
  const step=Math.min(a.left,m.speed*dt)
  p.addScaledVector(v,step/m.speed);a.left-=step
  if(!a.hit&&swept(prev,p,dest,1.72+m.radius)){
   damage(b,t,m.hit,m.name,false,a.scale);a.hit=true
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
  const o=glow(from.clone().lerp(to,.5),b.id?cyan:gold,.88,.88,m.range)
  o.lookAt(to);fx.push({o,v:zero(),ttl:.095,life:.095})
  connected ||= swept(from,to,center(t),1.65+m.radius)
 }
 if(connected)damage(b,t,m.hit,m.name,false,a.scale)
}
function updateCast(b,t,dt){
 const a=b.cast,m=a.move
 a.age+=dt
 const tracking=a.epoch===t.epoch
 if(tracking&&!a.fired)a.aim.copy(center(t))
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
  if(!i)a.dir=f.clone()
  const target=start.clone().addScaledVector(a.dir,m.range)
  if(m.beam)fireBeam(b,t,a,start,target)
  else if(m.reflect){
   const bolt=fireBolt(b,t,start,m,a.mirror,tracking,a.scale)
   bolt.mirror=a.mirror;bolt.reflectTarget=a.aim.clone()
  }else fireBolt(b,t,start,m,a.fired===1||!m.interval?a.aim:target,tracking,a.scale,(m.spread||0)*(i%2?1:-1))
  if(!i&&b.id&&['br','link','full'].includes(a.key)){
   for(const d of b.drones)if(d.mode==='standby')firePod(b,t,d)
  }
  b.fire=.21
 }
 if(a.age>=a.duration){b.cast=null;if(m.assist)b.wingman.visible=false}
}
function selectMove(b,cmd){
 const {k,x,z}=cmd,s=b.spec
 const source=b.attack||b.cast||b.link
 if(source){
  const edges=s.links[source.key]||[]
  for(const e of edges){
   if(e.key!==k||e.front&&z<.42)continue
   const opened=e.hit?source.lastHit:source.fired?source.move.wind:undefined
   if(opened!==undefined&&source.age-opened<=e.window)return {key:e.to,scale:e.scale??1}
  }
 }
 if(b.attack||b.cast)return null
 if(k==='k'){
  if(b.dash&&z>.42&&s.moves.bd)return {key:'bd'}
  if(Math.abs(x)>.4&&Math.abs(x)>Math.abs(z)&&s.moves.side)return {key:'side'}
  if(z>.42&&s.moves.front)return {key:'front'}
  if(z<-.42&&s.moves.back)return {key:'back'}
 }
 return {key:k==='c'&&b.seed?'full':s.slots[k]}
}
function beginAction(b,t,cmd){
 const direct=b.spec.moves[b.spec.slots[cmd.k]]
 if(direct?.summon){summon(b,direct.summon);return true}
 const selected=selectMove(b,cmd)
 if(!selected)return false
 const {key,scale=1}=selected,m=b.spec.moves[key]
 if(!m){note(b,'未配置');return true}
 if(m.seed){
  if(b.gauge<rules.orbit.seed){note(b,'星燃充能中');return true}
  b.gauge=0;b.seed=rules.orbit.duration;b.energy=b.maxBP
  wave(center(b),cyan,8);note(b,'星燃 · 推进强化');return true
 }
 if(m.pool&&!b.pools[m.pool].n){note(b,'残弹不足');return true}
 if(m.deploy){deploy(b,t,cmd);return true}
 const cost=boostCost(b,m.boost||0)
 if(cost>b.energy){note(b,'推进不足');return true}
 b.energy-=cost
 interrupt(b)
 const tracking=redLock(b,t)
 const a={move:m,key,age:0,scale,epoch:tracking?t.epoch:-1,aim:center(t),fired:0}
 if(m.kind){
  const dir=t.p.clone().sub(b.p);dir.y=0;dir.normalize()
  b.side=cmd.x<0?-1:1
  b.attack={...a,kind:m.kind,dir,left:m.reach,phase:0,duration:m.wind+(m.hits.length-1)*m.interval+m.recovery}
  beep(410,84,.22)
 }else{
  const count=m.pool?Math.min(m.count,b.pools[m.pool].n):m.count||1
  b.cast={...a,count,duration:m.wind+(count-1)*(m.interval||0)+m.recovery}
  if(m.split){b.epoch++;b.split=.46}
 }
 note(b,m.name)
 return true
}
function advanceMelee(b,t,dt){
 const a=b.attack,m=a.move
 a.age+=dt;a.phase=Math.min(1,a.age/a.duration)
 const delta=t.p.clone().sub(b.p),dy=delta.y;delta.y=0
 const dist=delta.length()
 if(a.epoch===t.epoch&&dist>.01)a.dir.copy(delta).normalize()
 if(a.age<m.wind||a.fired<m.hits.length){
  const step=Math.min(a.left,Math.max(dist-4.2,0),m.speed*dt)
  b.p.addScaledVector(a.dir,step);a.left-=step
  if(a.kind==='spin'&&dist>5)b.p.addScaledVector(new V(-a.dir.z,0,a.dir.x),b.side*dt*14)
  if(a.epoch===t.epoch&&dist<m.reach+5){
   const arc=a.kind==='dive'?Math.sin(Math.PI*Math.min(1,a.age/m.wind))*4:0
   b.p.y+=clamp(dy+arc,-dt*52,dt*52);b.vy=0
  }
 }else if(a.key==='cross'&&a.lastHit&&a.age<a.lastHit+.13)b.p.addScaledVector(a.dir,dt*64)
 if(a.age>=a.duration)b.attack=null
}
function activeHit(b){
 const a=b.attack
 if(!a||a.fired>=a.move.hits.length)return null
 const since=a.age-a.move.wind-a.fired*a.move.interval
 if(since< -1e-8)return null
 a.remaining=a.move.active-since
 return center(b).addScaledVector(a.dir,3.45)
}
function strike(b,t,point,breakthrough=false){
 const a=b.attack,m=a.move,index=a.fired
 if(!breakthrough&&point.distanceTo(center(t))>m.radius+1.15){
  if(a.remaining>0)return
  a.fired++
  if(!index)note(b,'挥空',.36)
  return
 }
 a.fired++
 crescent(b,t,a.kind)
 if(!damage(b,t,m.hits[index],m.name,true,a.scale))return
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
 let escape=null
 if(dt){
  if(Math.floor(clash.age*9)!==Math.floor((clash.age-dt)*9))spark(center(P).lerp(center(E),.5),gold,4)
  const cmd=controls(dt).cmd
  if(cmd&&['step','shift'].includes(cmd.k)&&P.energy>=cfg.escape)escape=P
  else if(!training&&clash.age>.48&&E.energy>=cfg.escape&&E.energy<P.energy)escape=E
 }
 for(const b of bots){
  const t=b===P?E:P
  b.energy=Math.max(0,b.energy-(dt?dt*cfg.drain:cfg.impact)*t.attack.move.power)
 }
 if(P.energy&&E.energy&&(!escape||escape.energy<cfg.escape))return
 clash=null;events=[]
 if(!P.energy&&!E.energy){
  for(const b of bots){interrupt(b);b.stun=cfg.stun;note(b,'拼刀 · 平手')}
  return
 }
 const loser=!P.energy?P:!E.energy?E:escape,winner=loser===P?E:P
 interrupt(loser)
 if(loser===escape&&loser.energy>=cfg.escape){
  loser.energy-=cfg.escape;loser.stun=cfg.stun
  loser.push.copy(loser.p).sub(winner.p).normalize().multiplyScalar(cfg.distance*3.8)
  winner.attack.fired=winner.attack.move.hits.length
  winner.attack.age=winner.attack.duration-winner.attack.move.recovery
  crescent(winner,loser,winner.attack.kind);note(loser,'脱离拼刀')
 }else strike(winner,loser,center(loser),true)
}
function boost(b,cmd,f,right){
 const a=b.attack||b.cast
 if(a&&a.age<a.move.nd)return false
 const step=cmd.k==='step',cost=boostCost(b,step?14:24)
 if(b.energy<cost){note(b,'推进不足');return true}
 interrupt(b)
 b.vector.copy(f).multiplyScalar(cmd.z).addScaledVector(right,cmd.x)
 if(b.vector.length()<.12)b.vector.copy(f)
 b.vector.normalize();b.energy-=cost;b.lockBP=.56;b.vy=0
 if(step){b.step=.17;b.epoch++}else b.dash=.23
 if(a)b.cancels++
 note(b,a?'推进取消':step?'垫步':'高速推进',.34)
 beep(240,63,.25);spark(center(b),cyan,6)
 return true
}
function aiInput(b,t,dt,d){
 if(training)return {x:0,z:0}
 if(!b.think){
  b.think=.45+Math.random()*.6;b.side=Math.random()<.5?1:-1;b.plan=Math.random()
  b.jump=(t.p.y>5||Math.random()<.19)?.48:0
 }
 const desired={orbit:26,force:14,sword:9,blast:31,core:23}[b.form]
 let x=b.side*.72,z=d>desired+3?1:d<desired-3?-.8:0,k
 if(t.down||t.inv>.15)return {x,z}
 if(!b.aiChange&&b.spec.charge.j)b.aiCharge+=dt
 if(b.form==='core'&&!b.recall)k=b.plan<.33?'u':b.plan<.67?'o':'l'
 else if(b.link&&Math.random()<dt*8){
  k=b.link.key==='pierce'?'i':'k';z=b.plan<.3?1:0;x=0
 }else if(!b.attack&&!b.cast&&!b.aiFire){
  if(b.id&&b.gauge>=rules.orbit.seed)k='l'
  else if(b.aiCharge>=b.spec.charge.j){b.aiCharge=0;b.aiChange=b.id?6:10;k='c'}
  else if(t.attack&&d<11&&!b.guardCD&&Math.random()<.14)k='guard'
  else if(d<12&&b.form!=='core')k=Math.random()<.24?'i':'k'
  else if(b.energy>26&&Math.random()<.19)k='step'
  else if(d<b.spec.lock)k=Math.random()<.24?'u':!b.aiCharge?'j':null
  b.aiFire=k?.35+Math.random()*.64:.1
 }
 return {cmd:k?{k,x,z}:null,x,z,up:b.jump>0}
}
function tickTimers(b,dt){
 for(const key of ['guard','guardCD','fire','hit','stun','down','inv','step','dash','message','lockBP','chainTime','aiFire','jump','think','aiChange','podWait','split'])
  b[key]=Math.max(0,b[key]-dt)
 if(b.link){
  if(b.link!==b.attack)b.link.age+=dt
  if(b.link.age-b.link.lastHit>rules.follow)b.link=null
 }
 if(b.capture>0){
  b.capture=Math.max(0,b.capture-dt)
  if(!b.capture){
   b.vy=11;b.push.copy(b.p).sub((b===P?E:P).p).normalize().multiplyScalar(28)
   wave(center(b),cyan,4)
  }
 }
 if(!b.chainTime){b.scale=1;b.downValue=0}
 updateResources(b,dt)
}
function run(b,t,dt){
 const f=t.p.clone().sub(b.p);f.y=0;const dist=f.length()
 if(dist<.001)f.z=b===P?-1:1
 f.normalize();const right=new V(-f.z,0,f.x)
 const {cmd,x,z,up}=b===P?controls(dt):aiInput(b,t,dt,dist)
 const free=!b.stun&&!b.down&&!b.guard
 if(cmd&&free&&!b.step&&(!b.dash||cmd.k==='k'&&cmd.z>.42&&b.spec.moves.bd)){
  let done=false
  if(cmd.k==='guard'){
   if(!b.guardCD&&!b.attack&&!b.cast){guard(b);done=true}
  }else if(cmd.k==='shift'||cmd.k==='step')done=boost(b,cmd,f,right)
  else done=beginAction(b,t,cmd)
  if(done&&b===P)events=events.filter(e=>e!==cmd)
 }
 const startPos=b.p.clone(),boosting=b.dash||b.step
 b.walk=free?z:0;b.strafe=free?x:0
 if(boosting){
  let advance=dt*(b.step?35:b.spec.dash*(b.seed?1.32:1))
  if(b.vector.dot(f)>.8)advance=Math.min(Math.max(dist-3.65,0),advance)
  b.p.addScaledVector(b.vector,advance)
  if(Math.random()<dt*36)spark(center(b).addScaledVector(b.vector,-1.5),cyan,1)
 }else if(b.attack)advanceMelee(b,t,dt)
 else if(free&&!b.guard&&!b.cast?.move.stop){
  const v=f.clone().multiplyScalar(z).addScaledVector(right,x).clampLength(0,1)
  b.p.addScaledVector(v,dt*b.spec.move*(b===E?.78:1))
 }
 const face=b.attack?.dir||f
 b.base.rotation.y=Math.atan2(face.x,face.z)
 if(up&&free&&b.energy>0&&!boosting&&!b.attack&&!b.cast?.move.stop&&b.p.y<17){
  b.vy=13.6;b.energy=Math.max(0,b.energy-boostCost(b,dt*30));b.lockBP=.28
 }else if(!boosting&&!b.capture){
  b.vy=Math.max(-23,b.vy-b.spec.gravity*(b.seed?.52:1)*dt)
  if(!b.lockBP&&!b.attack&&b.p.y<.1)b.energy=Math.min(b.maxBP,b.energy+49*dt)
 }
 b.p.y=clamp(b.p.y+b.vy*dt,0,17);if(b.p.y<=0)b.vy=0
 b.p.addScaledVector(b.push,dt);b.push.multiplyScalar(Math.exp(-dt*3.8))
 b.p.y=clamp(b.p.y,0,17)
 const sep=t.p.clone().sub(b.p);sep.y=0
 if(sep.length()<3.55&&b.attack?.key!=='cross'&&t.attack?.key!=='cross')b.p.addScaledVector(f,sep.length()-3.55)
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
function simulate(dt){
 if(freeze>0){freeze=Math.max(0,freeze-dt);return}
 combatTime+=dt;matchAge+=dt;time=Math.max(0,rules.limit-matchAge)
 tickTimers(P,dt);tickTimers(E,dt)
 if(clash)tickClash(dt)
 else{
  run(P,E,dt);run(E,P,dt)
  for(const b of bots)if(b.cast)updateCast(b,b===P?E:P,dt)
  meleeContact()
 }
 const [cinder,orbit]=bots
 updateDrones(orbit,cinder,dt)
 updateShots(dt)
 updatePacks(cinder,orbit,dt)
 updateEffects(dt)
 if(training){
  if(!E.chainTime&&E.hp<600){
   E.hp=600
   if(P.p.distanceTo(E.p)>24)E.p.copy(P.p).addScaledVector(camDir,10)
  }
 }else if(!P.hp||!E.hp||time<=0){
  state='finish';outro=1.35;resetInput();touch.style.display='none'
  beep(P.hp>E.hp?420:190,P.hp>E.hp?1160:54,.6)
  const target=center(P.hp>E.hp?E:P)
  wave(target,gold,8);spark(target,gold,40)
 }
}
