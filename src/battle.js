const axis=new V(0,1,0),clamp=T.MathUtils.clamp,zero=()=>new V()
const center=b=>b.p.clone().addScaledVector(axis,b.down?1.5:3.2)
let fx=[],shots=[],freeze=0,shake=0,matchAge=0,combatTime=0
const attacks={
 cut:['横斩',.34,33,16],back:['返刃',.32,38,16],finish:['裂空斩',.5,64,17],
 thrust:['突刺',.4,42,22],rise:['上挑',.41,40,15],spin:['回旋斩',.44,36,17],
 dive:['坠星斩',.58,81,22],burst:['双刃破空',.46,69,20]
}
function clearFx(){
 for(let a of [...fx,...shots])dispose(a)
 shots=[];fx=[];shake=freeze=0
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
 Object.assign(b,{hp:600,energy:100,guard:0,guardCD:0,fire:0,delay:0,stun:0,down:0,hit:0,inv:0,dash:0,step:0,vy:0,
  attack:null,chain:0,next:0,chainTime:0,hits:0,sum:0,bestHit:0,bestDmg:0,cancels:0,
  mode:0,sub:0,ultra:0,special:0,volley:0,timer:0,message:0,label:'',vector:zero(),push:zero(),
  walk:0,strafe:0,velocity:zero(),side:1,think:0,plan:0,jump:0,aiFire:0,prevTip:null,lockBP:0,retreat:0})
 b.base.visible=b.shadow.visible=true;b.p.set(0,0,z);b.base.rotation.y=z>0?Math.PI:0;b.pose()
}
function start(practice=false){
 resetInput();clearFx();audio();beep(210,810,.32);training=practice
 P=bots[pick];E=bots[1-pick];matchAge=0;time=99;state='play'
 init(P,practice?5:16);init(E,practice?-5:-16)
 camDir.set(0,0,-1);hud();drawHud();camera(1)
}
function note(b,label,t=.62){b.message=t;b.label=label}
function guard(b){
 if(b.energy<12){note(b,'推进不足');return}
 b.guard=.46;b.energy-=12;b.lockBP=.58;b.guardCD=.92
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
function damage(b,t,base,label,kind=''){
 if(t.inv||t.down||t.hp<=0)return false
 if(t.guard){
  spark(center(t),0x88ffff);beep(625,410,.16)
  note(t,'防御成功')
  if(kind){b.stun=.25;b.push.copy(b.p).sub(t.p).normalize().multiplyScalar(16)}
  return false
 }
 if(!t.chainTime){t.hits=0;t.sum=0}
 const hit=Math.max(1,Math.round(base*.78*Math.max(.45,1-t.hits*.108)))
 t.hp=Math.max(0,t.hp-hit);t.hit=.19;t.hits++;t.sum+=hit;t.chainTime=1.17;t.lastHit=label
 b.bestHit=Math.max(b.bestHit,t.hits);b.bestDmg=Math.max(b.bestDmg,t.sum)
 const strong=kind==='finish'||kind==='burst'||kind==='dive'||t.hits>=7
 if(kind||strong){
  t.attack=null;t.next=t.chain=t.dash=t.step=0
  t.stun=strong?.8:kind==='rise'?.62:.425
  t.push.copy(t.p).sub(b.p);t.push.y=0;t.push.normalize().multiplyScalar(strong?32:kind==='thrust'?14:5)
  t.vy=kind==='rise'?17:kind==='dive'?-17:strong?9:Math.max(t.vy,1)
  if(strong){t.down=.83;t.inv=1.13;t.chainTime=1.12}
  freeze=strong?.094:kind==='back'?.064:.056;shake=strong?.33:.15
  if(strong){
   beep(94,32,.31,'sine',.24)
   wave(center(t),b.id?cyan:gold,5.4)
  }
  wave(center(t),0xffffd9,strong?4:2.7)
 }else{
  if(!t.attack&&!t.stun)t.stun=.054
  shake=Math.max(shake,.05)
 }
 spark(center(t),kind?0xffb229:0x37eaff,kind?15:6)
 beep(strong?210:135,39,kind?.26:.13,'sawtooth',kind?.15:.05)
 return true
}
function fireBolt(b,t,origin,type='main',slant=0){
 const drone=type==='pod',secondary=type==='sub'
 const speed=drone?51:secondary?71:b.id?78:67
 let target=center(t),dist=target.distanceTo(origin)
 let anticipate=clamp(dist/speed,0,.53)*(b===P?.78:.48)
 if(!t.dash&&!t.step)target.addScaledVector(t.velocity,anticipate)
 target.y=clamp(target.y,2.7,20)
 let v=target.sub(origin).normalize().applyAxisAngle(axis,slant).multiplyScalar(speed)
 let c=b.id?0x44f6ff:b.mode?0xff8048:0xffcc42
 let o=glow(origin,c,secondary?.46:.28,secondary?.45:.27,drone?1.7:2.6);o.lookAt(origin.clone().add(v))
 const dmg=drone?10:secondary?(b.id?17:14):b.mode?8:b.id?18:15
 shots.push({o,v,t,b,drone,dmg,life:1.78,label:drone?'浮游齐射':secondary?'副射':'射击'})
 beep(drone?1230:840,162,.15,'triangle',.075)
}
function ranged(b,t,sub){
 b.fire=.21;b.delay=sub?.5:b.mode?.185:.37
 if(sub)b.sub=3.1
 // Start a short distance ahead of the torso, offset to the firing side.
 const f=t.p.clone().sub(b.p);f.y=0;f.normalize()
 const side=new V(-f.z,0,f.x)
 const p=center(b).addScaledVector(f,1.4).addScaledVector(axis,.45)
 if(sub&&b.id){
  for(let s of [-1,1])fireBolt(b,t,p.clone().addScaledVector(side,s*2.35),'sub')
  note(b,'交叉射击')
 }else if(sub){
  for(let i=-1;i<=1;i++)fireBolt(b,t,p.clone().addScaledVector(side,i*.57),'sub',i*.108)
  note(b,'扇形齐射')
 }else fireBolt(b,t,p.addScaledVector(side,1.35))
}
function beginMelee(b,cmd,dist){
 let {x,z,k}=cmd
 let chain=b.next>0&&b.chain&&k==='k'?b.chain+1:1
 let kind=k==='i'?(b.id?'burst':'dive'):chain===2?(z<-.42?'rise':'back'):chain===3?'finish':
   Math.abs(x)>.4&&Math.abs(x)>Math.abs(z)?'spin':z>.42?'thrust':z<-.42?'rise':'cut'
 let [name,duration,base,range]=attacks[kind]
 if(k==='i')b.ultra=3.7
 b.side=x<0?-1:1;b.chain=chain;b.next=0;b.fire=b.delay=0
 b.attack={kind,duration,base,range,age:0,phase:0,swung:false,landed:false,tracking:dist<=range}
 note(b,(chain>1?chain+' 段 · ':'')+name);beep(410,84,.22)
}
function spendDash(b,t,cmd,f,right){
 let isStep=cmd.k==='step',cost=isStep?14:24
 if(b.energy<cost){note(b,'推进不足');return}
 let cancel=!!b.attack||b.delay>0
 b.vector.copy(f).multiplyScalar(cmd.z).addScaledVector(right,cmd.x)
 if(b.vector.length()<.12)b.vector.copy(f)
 b.vector.normalize();b.energy-=cost;b.lockBP=.56
 if(isStep)b.step=.17;else b.dash=.23
 b.inv=Math.max(b.inv,isStep?.145:.09)
 if(cancel){b.cancels++;note(b,'冲刺取消',.45)}else note(b,isStep?'垫步':'高速冲刺',.32)
 b.attack=null;b.delay=b.fire=0;b.vy=0
 beep(240,63,.25,'triangle',.18);spark(center(b),cyan,6)
}
function aiInput(b,t,dt,d){
 if(training)return {x:0,z:0}
 let cmd=null
 if(!b.think){b.think=.42+Math.random()*.63;b.side=Math.random()<.5?1:-1;b.plan=Math.random();b.jump=(t.p.y>5||Math.random()<.19)?.48:0}
 let x=b.side*(b.plan<.22?.15:.79),z=d>(b.id?22:12)?1:d<(b.id?16:9)?-.87:0
 // Circle outside wake-up protection and save cooldowns for the next exchange.
 if(t.down||t.inv>.15)return {x:b.side*.72,z:d<(b.id?20:10)?-.8:d>(b.id?25:14)?.65:0}
 if(b.next&&b.attack?.landed&&b.chain<3&&b.attack.phase>.6&&Math.random()<dt*9)cmd={k:'k',x:0,z:b.chain===1&&b.plan>.58?-1:0}
 else if(!b.attack&&!b.delay){
  if(!b.guardCD&&t.attack&&d<11&&Math.random()<dt*.84)cmd={k:'guard'}
  else if(!b.special&&((b.id&&matchAge>2.8&&d<43)||(!b.id&&(b.mode?d<14:d>26))))cmd={k:'l'}
  else if(!b.ultra&&d<14&&Math.random()<dt*.85)cmd={k:'i'}
  else if(d<13&&Math.random()<dt*(b.id?1.45:1.8))cmd={k:'k',x:b.plan<.4?x:0,z:b.plan>.78?-1:0}
  else if(!b.sub&&d<38&&Math.random()<dt*.45)cmd={k:'u'}
  else if(b.energy>26&&Math.random()<dt*(t.attack?1.35:.44))cmd={k:'shift',x:b.side,z:.16}
  else if(!b.aiFire&&Math.random()<dt*4){cmd={k:'j'};b.aiFire=(b.id?.38:.52)+Math.random()*.45}
 }
 return {cmd,x,z,up:b.jump>0}
}
function run(b,t,dt){
 for(let key of ['delay','guard','guardCD','fire','hit','stun','down','inv','step','dash','special','message','sub','ultra','lockBP','timer','chainTime','next','aiFire','jump','think'])b[key]=Math.max(0,b[key]-dt)
 const f=t.p.clone().sub(b.p);f.y=0;const dist=f.length()
 if(dist<.001)f.z=b===P?-1:1
 f.normalize();const right=new V(-f.z,0,f.x)
 b.base.rotation.y=Math.atan2(f.x,f.z)
 const input=b===P?controls(dt):aiInput(b,t,dt,dist)
 let {cmd,x,z,shoot,up}=input
 const boosting=()=>b.dash||b.step
 let free=!b.stun&&!b.down&&!b.guard,ready=free&&!boosting()
 if(b.volley&&!b.timer){
  let pod=b.pods[[0,3,1,4,2,5][6-b.volley]]
  fireBolt(b,t,pod.getWorldPosition(zero()),'pod')
  b.volley--;b.timer=.168
 }
 if(cmd&&ready){
  let k=cmd.k,done=true
  if(k==='guard'){if(!b.guardCD&&!b.attack&&!b.delay){guard(b);free=ready=false}}
  else if(k==='shift'||k==='step')spendDash(b,t,cmd,f,right)
  else if(k==='space')up=true
  else if(k==='k'||k==='i'){
   if(k==='i'&&b.ultra)note(b,'特格冷却中',.28)
   else if((b.attack&&(!b.attack.landed||b.attack.phase<.58||b.chain>=3))||b.delay>.11)done=false
   else beginMelee(b,cmd,dist)
  }else if(b.attack||b.delay)done=false
  else if(k==='l'){
   if(!b.special){
    if(b.id){b.special=7;b.volley=6;b.timer=.34;note(b,'浮游单元展开',1.5)}
    else{b.mode=1-b.mode;b.special=.72;note(b,b.mode?'换装 · 速射':'换装 · 格斗')}
    spark(center(b),b.id?cyan:gold);beep(386,1230,.24)
   }else note(b,'特技冷却中',.32)
  }else if(k==='u'){if(!b.sub)ranged(b,t,true);else note(b,'副射冷却中',.28)}
  else if(k==='j')ranged(b,t,false)
  if(done&&b===P)events=events.filter(a=>a!==cmd)
 }
 if(ready&&!boosting()&&!b.attack&&!b.delay&&shoot&&!cmd)ranged(b,t,false)
 const startPos=b.p.clone()
 b.walk=free?z:0;b.strafe=free?x:0
 if(boosting()){
  let v=b.vector
  let advance=dt*(b.step?35:b.id?51:47)
  if(v.dot(f)>.8)advance=Math.min(Math.max(dist-3.65,0),advance)
  b.p.addScaledVector(v,advance)
  if(Math.random()<dt*36)spark(center(b).addScaledVector(v,-1.5),cyan,1)
 }else if(b.attack&&free){
  const a=b.attack,kind=a.kind
  a.age+=dt;a.phase=Math.min(1,a.age/a.duration)
  if(a.phase<.64&&a.tracking){
   b.p.addScaledVector(f,Math.min(Math.max(dist-4.2,0),dt*(kind==='thrust'?100:74)))
   if(kind==='spin')b.p.addScaledVector(right,b.side*dt*13)
   let goal=t.p.y
   if(kind==='dive')goal+=Math.sin(Math.PI*Math.min(1,a.phase*1.88))*4.1
   b.p.y+=clamp(goal-b.p.y,-dt*52,dt*52);b.vy=0
  }
  if(a.phase>=.52&&!a.swung){
   a.swung=true; crescent(b,t,kind)
   if(a.tracking&&Math.hypot(t.p.x-b.p.x,t.p.z-b.p.z)<6.95&&Math.abs(t.p.y-b.p.y)<4.9){
    a.landed=damage(b,t,a.base*(b.id?.88:b.mode?.77:1),attacks[kind][0],kind)
    if(a.landed&&!t.down&&b.chain<3&&kind!=='burst'&&kind!=='dive')b.next=.55
    if(a.landed&&kind==='rise')b.vy=10
   }else note(b,'挥空 · 靠近对手',.45)
  }
  if(a.phase>=1)b.attack=null
 }else if(free){
  let v=f.clone().multiplyScalar(z).addScaledVector(right,x)
  if(v.length()>1)v.normalize()
  b.p.addScaledVector(v,dt*(b.id?12.4:11)*(b===E?.78:1))
 }
 if(up&&free&&b.energy>0&&!boosting()&&!b.attack&&b.p.y<17){
  b.vy=13.6;b.energy=Math.max(0,b.energy-dt*30);b.lockBP=.28
 }else if(!boosting()){
  b.vy=Math.max(-23,b.vy-36*dt)
  if(!b.lockBP&&b.p.y<.1)b.energy=Math.min(100,b.energy+49*dt)
 }
 b.p.y=clamp(b.p.y+b.vy*dt,0,17);if(b.p.y<=0)b.vy=0
 b.p.addScaledVector(b.push,dt);b.push.multiplyScalar(Math.exp(-dt*3.8))
 const sep=t.p.clone().sub(b.p);sep.y=0
 if(sep.length()<3.55)b.p.addScaledVector(f,sep.length()-3.55)
 const r=Math.hypot(b.p.x,b.p.z)
 if(r>45){b.p.x*=45/r;b.p.z*=45/r}
 b.velocity.copy(b.p).sub(startPos).multiplyScalar(1/dt).clampLength(0,18)
}
function simulate(dt){
 if(freeze>0){freeze=Math.max(0,freeze-dt);return}
 matchAge+=dt;time=99-matchAge
 run(P,E,dt);run(E,P,dt)
 for(let a of shots){
  a.life-=dt;const dest=center(a.t)
  if(a.drone&&a.life>1.13){a.v.lerp(dest.clone().sub(a.o.position).normalize().multiplyScalar(51),dt*3.4);a.o.lookAt(a.o.position.clone().add(a.v))}
  a.o.position.addScaledVector(a.v,dt)
  if(dest.distanceTo(a.o.position)<2.18){
   damage(a.b,a.t,a.dmg,a.label);a.life=0
  }
  if(a.life<=0)dispose(a)
 }
 shots=shots.filter(a=>a.life>0)
 for(let a of fx){a.ttl-=dt;a.o.position.addScaledVector(a.v,dt)
  if(a.guard){
   const b=a.guard,t=b===P?E:P
   a.o.position.copy(center(b)).addScaledVector(center(t).sub(center(b)).normalize(),2.45)
   a.o.lookAt(center(t));a.o.material.opacity=.24+.14*Math.sin(age*27)
  }else a.o.material.opacity=Math.max(0,a.ttl/a.life)*.84;if(a.r)a.o.scale.setScalar((1-a.ttl/a.life)*a.r);if(a.ttl<=0)dispose(a)}
 fx=fx.filter(a=>a.ttl>0);shake=Math.max(0,shake-dt*1.5)
 if(training){
  if(!E.chainTime&&E.hp<600){E.hp=600;if(P.p.distanceTo(E.p)>24){E.p.copy(P.p).addScaledVector(camDir,10);E.p.y=0}}
 }else if(!P.hp||!E.hp||time<=0){
  state='end';beep(P.hp>E.hp?420:190,P.hp>E.hp?1160:54,.6);modal(false)
 }
}
