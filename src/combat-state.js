// The simulation owns these phases. The normalized animation cursor never authorizes a hit.
function attackPhase(a){
 const m=a.move
 if(a.age<a.approach&&a.left>0)return 'approach'
 if(a.age<m.wind)return 'windup'
 if(a.fired<(m.hits?.length??a.count))return 'active'
 return a.duration-a.age>(m.recover??rules.action.recover)?'backswing':'recovery'
}
function phaseOf(b){
 if(!b.hp)return 'ko'
 if(clash)return 'clash'
 if(b.reaction)return b.reaction
 if(b.guard)return 'guard'
 if(b.landing)return 'landing'
 if(b.step)return 'step'
 if(b.dash)return 'dash'
 if(b.split)return 'split'
 const a=b.attack||b.cast
 if(a)return attackPhase(a)
 return b.inv?'protected':'free'
}
function clearReaction(b){
 b.reaction=null;b.hurtAge=b.stun=b.down=b.inv=b.capture=b.landing=0
 b.forced=false
}
function resetCombo(b){
 b.chainTime=b.downValue=0;b.scale=1
}
function setReaction(b,kind,seconds=0){
 b.reaction=kind;b.hurtAge=0;b.stun=seconds
}
function beginRise(b){
 setReaction(b,'rising',rules.hurt.rise)
 b.push.setScalar(0)
}
function updateReaction(b,dt){
 const cfg=rules.hurt
 b.inv=Math.max(0,b.inv-dt)
 if(!b.reaction)return
 b.hurtAge+=dt;b.stun=Math.max(0,b.stun-dt)
 switch(b.reaction){
  case 'skid':
   if(!b.stun){b.reaction=null;b.push.setScalar(0)}
   break
  case 'float':
   if(!b.stun)b.reaction=null
   break
  case 'capture':
   b.capture=b.stun
   if(!b.stun){
    b.vy=cfg.captureSpeed;b.push.copy(b.p).sub((b===P?E:P).p).setY(0).setLength(cfg.capturePush)
    setReaction(b,'launch',cfg.launch);wave(center(b),cyan,4)
   }
   break
  case 'launch':
  case 'knockdown':
  case 'forcedDown':
   if(b.p.y<=0&&b.vy<=0){
    b.down=1
    setReaction(b,'prone',b.forced?cfg.forced:cfg.prone)
   }
   break
  case 'prone':
   if(!b.stun)beginRise(b)
   break
  case 'rising':
   if(!b.stun){
    clearReaction(b);resetCombo(b);b.inv=cfg.protect
   }
   break
  default:
   if(!b.stun)b.reaction=null
 }
}
function recover(b,cmd,f,right){
 const h=rules.hurt,m=rules.motion
 if(b.reaction==='prone'&&!b.forced&&b.hurtAge>=h.earlyRise){
  beginRise(b);return 'rise'
 }
 if(b.reaction!=='launch'||b.p.y<=0||b.hurtAge<h.techAfter)return 'locked'
 const cost=boostCost(b,m.tech)
 if(b.energy<cost)return 'resource'
 clearReaction(b);resetCombo(b);b.inv=h.techProtect;b.energy-=cost;b.lockBP=m.delay
 const attacker=b===P?E:P
 attacker.link=null
 b.vy=3;b.push.copy(f).multiplyScalar(cmd.z).addScaledVector(right,cmd.x)
 if(b.push.length()<.1)b.push.copy(f).negate()
 b.push.setLength(m.techSpeed);note(b,'空中受身')
 return 'tech'
}

// Store scalar snapshots only. A buffered edge belongs to one action, even if the
// next action has the same key. Damage, form changes and pause invalidate the queue.
function trace(b,entry){
 const a=b.attack||b.cast||b.link
 const record={at:combatTime,form:b.form,phase:phaseOf(b),from:a?.key,serial:a?.serial,
  stage:a?.stage??0,hit:a?.lastHit!==undefined,fired:a?.fired??0,...entry}
 b.history.push(record)
 if(b.history.length>rules.input.history)b.history.shift()
 return record
}
function resolveInput(cmd,result,b){
 cmd.result=result;cmd.resolvedAt=combatTime
 if(result==='resource'){
  const m=b.spec.moves[b.spec.slots[cmd.k]]
  cmd.reason=m?.parry?'格挡冷却':cmd.volley&&b.pools.pod.n<rules.comboShot.count?'连射需 5 发':m?.seed?'星燃未充满':m?.summon?'装备在途':
   m?.pool&&!b.pools[m.pool].n?'残弹不足':m?.deploy?(b.podWait?'部署冷却':'无空闲单元'):'推进不足'
 }
 if(result==='branch'||result==='cancel'||result==='natural'){
  const a=b.attack||b.cast
  cmd.to=a?.key;cmd.toStage=a?.stage
 }
}
function discardInputs(b,reason){
 for(const cmd of b.pending)resolveInput(cmd,reason,b)
 b.pending.length=0
}
function submit(b,k,{x=0,z=0}={},source='ai'){
 if(state!=='play'||clash?.intro||!b.hp||b.respawn)return
 const cfg=rules.input,move=k==='step'||k==='shift',charged=k==='c'||k==='v'||k==='sweep'
 const priority=move||k==='recover'?0:k==='guard'?1:charged?3:2
 const h=b===P?holds.get(source):null
 const volley=b.id===1&&k==='u'&&(h?.k==='j'||(h?.k==='u'&&holds.has('j'))||source==='volley')
 const cmd=trace(b,{type:'command',k,x,z,volley,source,zone:h?.zone,origin:h?.k,priority,result:'pending'})
 const a=b.attack||b.cast
 let ttl=move?cfg.motion:charged?cfg.charged:cfg.buffer
 if(grapple){
  if(grapple.t===b||!['c','j','k'].includes(k))return resolveInput(cmd,'locked',b)
 }else if(b.reaction||clash){
  // No wake-up queue. Only explicit tech / clash commands are considered.
  if(!move&&k!=='recover'&&!(clash&&k==='c'))return resolveInput(cmd,'locked',b)
  ttl=cfg.motion
 }else if(a&&!move&&!charged){
  const edge=matchEdge(b,a,cmd)
  if(!edge&&a.duration-a.age>cfg.natural&&!b.spec.moves[b.spec.slots[k]]?.summon)
   return resolveInput(cmd,'no-edge',b)
  if(!edge){ttl=cfg.natural;cmd.natural=true}
 }
 // Once the previous attack has recovered, a fresh K is still valid if
 // the follow-up expires between the release event and the next fixed step.
 if(!a&&b.link&&k==='k'&&!clash&&!grapple&&!b.reaction)cmd.freeLink=b.link.serial
 cmd.until=combatTime+ttl
 // One pre-input per priority and source action. Later direction wins. Keep
 // independent cross-zone presses in free movement for the next simulation step.
 if(a||move||charged){
  for(let i=b.pending.length-1;i>=0;i--){
   const old=b.pending[i]
   if(old.priority===priority&&old.serial===cmd.serial){
    resolveInput(old,'replaced',b);b.pending.splice(i,1)
   }
  }
 }
 if(b.pending.length>=cfg.capacity)resolveInput(b.pending.shift(),'overflow',b)
 cmd.queuedAt=combatTime
 b.pending.push(cmd)
}
function matchEdge(b,a,{k,z}){
 return b.spec.links[a.key]?.find(e=>e.key===k&&(!e.front||z>=.42)&&(!e.afterRelease||a.fired&&a.age-a.move.wind<=e.window))
}
function edgeTime(a,e){
 const start=e.hit?a.lastHit:a.fired?a.move.wind:undefined
 return start===undefined?-Infinity:a.age-start
}
function selectMove(b,t,cmd){
 const {k,x,z}=cmd,s=b.spec,a=b.attack||b.cast||b.link
 const charged=k==='c'||k==='v'||k==='sweep'
 const direct=s.moves[s.slots[k]]
 if(direct?.summon)return {key:s.slots[k],route:'summon'}
 if(a&&!charged){
  const edge=matchEdge(b,a,cmd)
  if(edge){
   const elapsed=edgeTime(a,edge)
   if(elapsed<edge.open){
    if(edge.hit&&a.fired===a.move.hits.length)return {reject:'miss'}
    return {wait:true}
   }
   if(elapsed>edge.window+1e-8)return {reject:'closed'}
   if(edge.hit&&(!t.chainTime||!vulnerable(t)))return {reject:'protected'}
   cmd.hitAtExecution=a.lastHit!==undefined
   return {key:edge.to,scale:edge.scale??1,route:edge.hit?'branch':'cancel'}
  }
 }
 if(b.attack||b.cast){
  if(charged||a.duration-a.age<=rules.input.natural)return {wait:true}
  return {reject:'no-edge'}
 }
 if(k==='k'&&b.outDisc)return {key:'front',route:'cancel',scale:rules.action.cancelScale}
 let key=k==='c'&&b.seed?'full':s.slots[k]
 if(k==='k'){
  if(b.dash&&z>.42&&s.moves.bd)key='bd'
  else if(Math.abs(x)>.4&&Math.abs(x)>Math.abs(z)&&s.moves.side)key='side'
  else if(z>.42&&s.moves.front)key='front'
  else if(z<-.42&&s.moves.back)key='back'
 }
 return {key,route:'natural'}
}
function executeCommand(b,t,cmd,f,right){
 const {k}=cmd,move=k==='shift'||k==='step'
 if(b.reaction)return move||k==='recover'?recover(b,cmd,f,right):'locked'
 if(k==='recover')return 'locked'
 if(b.guard||b.landing||b.respawn||b.step)return 'wait'
 if(b.dash&&!(k==='k'&&cmd.z>.42&&b.spec.moves.bd))return 'wait'
 if(k==='guard'||k==='h')return 'unassigned'
 if(move)return boost(b,cmd,f,right)
 return beginAction(b,t,cmd)
}
function processInputs(b,t,f,right){
 const pending=b.pending
 pending.sort((a,b)=>a.priority-b.priority)
 for(let i=0;i<pending.length;){
  const cmd=pending[i],a=b.attack||b.cast||b.link
  let result
  if(cmd.until<combatTime-1e-8)result='expired'
  else if(cmd.serial&&cmd.serial!==a?.serial&&cmd.priority!==3&&!cmd.natural&&
    !(cmd.freeLink===b.serial&&!a&&!b.reaction&&!b.landing&&!b.step&&!b.dash&&!b.guard))result='stale'
  else result=executeCommand(b,t,cmd,f,right)
  if(result==='wait'){
   if(cmd.priority===0)return
   i++;continue
  }
  pending.splice(i,1);resolveInput(cmd,result,b)
  if(['dash','step','guard','tech','rise','branch','cancel','natural','deploy','seed','summon'].includes(result))return
 }
}
