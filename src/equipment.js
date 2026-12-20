// Reuse the same meshes for mounted, parked and travelling equipment.
function airframe(parent,color){
 const o=group(parent)
 box(o,0,0,0,.84,.59,3.2,white)
 box(o,0,.34,.48,.57,.26,1.38,ink)
 box(o,0,.39,.57,.48,.22,.94,cyan)
 for(const s of [-1,1]){
  const wing=group(o,s*.68,0,0)
  wing.rotation.y=s*.51
  box(wing,s*.87,0,0,2.25,.15,1.14,color)
  box(wing,s*1.8,.07,0,.22,.23,1.23,white)
  box(o,s*.56,0,-.82,.46,.52,1.86,ink)
  box(o,s*.56,0,-1.99,.29,.29,.73,cyan)
  box(o,s*.6,.44,-1.36,.15,.83,.76,color,-s*.31)
 }
 return o
}
function rack(form){
 const o=group(S),color={force:gold,sword:red,blast:cyan}[form]
 box(o,0,0,0,1.45,1.65,1.14,ink)
 box(o,0,0,-.59,.63,.92,.16,color)
 for(const s of [-1,1]){
  const arm=group(o,s*.74,0,0)
  if(form==='blast'){
   box(arm,s*.85,.9,.96,.7,.81,4.55,ink)
   box(arm,s*.85,.9,1.24,.76,.42,3.46,white)
   box(arm,s*.85,.9,3.24,.5,.52,.18,cyan)
   box(arm,s*.85,.9,-.84,.84,1.02,1.27,blue)
  }else{
   arm.rotation.z=-s*(form==='sword'?.53:1.12)
   box(arm,0,.54,0,.66,3,.61,ink)
   box(arm,0,1.92,0,.49,2.5,.44,form==='sword'?white:red)
   box(arm,0,2.39,-.25,.21,2.31,.14,color)
   box(arm,0,.55,0,1.06,.25,.68,color)
  }
 }
 const marker=ring(S,0,.09,0,2.85,.12,color)
 return {form,o,marker,p:o.position}
}
for(const b of bots){
 if(b.id){
  b.drones=b.pods.map(pod=>{
   const o=pod.clone();S.add(o);o.visible=false;o.scale.setScalar(.75)
   return {pod,o}
  })
  b.wingman=airframe(S,blue);b.wingman.visible=false
 }else{
  b.jet=airframe(b.base,red);b.jet.position.y=3.2;b.jet.visible=false
  b.racks=['force','sword','blast'].map(rack)
  for(const r of b.racks)r.o.visible=r.marker.visible=false
 }
}
function resetGear(b){
 b.body.visible=true
 if(b.id){
  b.wingman.visible=false
  for(const d of b.drones){d.mode=null;d.o.visible=false;d.pod.visible=true}
 }else{
  b.jet.visible=false
  for(const r of b.racks){
   S.add(r.o);r.o.visible=r.marker.visible=false;r.state='reserve'
  }
  b.recall=null
 }
}
function changeForm(b,form){
 discardInputs(b,'form-change')
 b.form=form;b.spec=forms[form];fillPools(b)
 b.attack=b.cast=b.link=null;b.fire=b.split=b.dash=b.step=b.aiCharge=0
 if(b===P)clearWeaponInputs()
 if(b.id)return
 b.body.visible=form!=='core';b.jet.visible=!b.body.visible
 const rack=b.racks.find(r=>r.form===form)
 if(!rack)return
 b.pack.add(rack.o);rack.p.set(0,-.35,-.45);rack.o.rotation.set(0,0,0)
 rack.state='mounted';rack.o.visible=form!=='force';rack.marker.visible=false
}
function detachPack(b,dir){
 const r=b.racks.find(r=>r.state==='mounted')
 S.add(r.o);r.p.copy(center(b));r.o.visible=true;r.o.lookAt(r.p.clone().add(dir))
 Object.assign(r,{dir:dir.clone(),state:'launch',left:forms.force.moves.n1.reach,hit:false})
 changeForm(b,'core');note(b,'分离 · 选择装备',1.1);spark(center(b),gold)
}
// Provisional clash branch. The detached rack remains available for recall.
function counterPack(b,t){
 const cfg=rules.pack.counter,r=b.racks.find(r=>r.state==='mounted')
 const origin=center(b)
 b.energy-=cfg.cost
 breakAction(t);breakAction(b)
 S.add(r.o);r.p.copy(b.p);r.p.y=1.15;r.o.rotation.set(0,0,0)
 r.state='parked';r.o.visible=r.marker.visible=true;r.marker.position.set(r.p.x,.09,r.p.z)
 changeForm(b,'core')
 b.push.copy(b.p).sub(t.p).setY(0).setLength(cfg.recoil)
 wave(origin,gold,cfg.radius);spark(origin,gold,24)
 if(origin.distanceTo(center(t))<=cfg.radius)damage(b,t,cfg.hit,'分离反击')
 note(b,'分离反击 · 选择装备')
}
function summon(b,form){
 if(b.recall)return note(b,'召回中')
 const r=b.racks.find(r=>r.form===form)
 if(r.state==='launch')return note(b,'装备射出中')
 if(r.state==='reserve'){
  r.p.set(b.p.x>0?54:-54,37,b.p.z>0?52:-52)
  r.state='delivery'
 }else r.state='return'
 r.o.visible=true;r.marker.visible=false;r.elapsed=0;r.hit=false;b.recall=r
 note(b,forms[form].name+' · '+(r.state==='delivery'?'投送':'召回'))
 return true
}
// The track is open. Recheck the direct segment every tick, climbing above any blocking scenery.
function route(from,to,obstacles=campusBounds){
 const ray=new T.Ray(from,to.clone().sub(from).normalize())
 let high=0
 for(const box of obstacles){
  const at=ray.intersectBox(box,zero())
  if(at&&from.distanceToSquared(at)<from.distanceToSquared(to))high=Math.max(high,box.max.y+2)
 }
 if(!high)return to
 // Once above the obstacle, cross horizontally until the descent is clear.
 return from.y<high?new V(from.x,high,from.z):new V(to.x,from.y,to.z)
}
function updatePacks(b,t,dt){
 const cfg=rules.pack
 for(const r of b.racks){
  if(r.state==='reserve'||r.state==='mounted'||r.state==='parked')continue
  const before=r.p.clone(),attacking=r.state==='return'||r.state==='launch'&&r.left>0
  if(r.state==='launch'){
   const step=Math.min(r.left,cfg.speed*dt)
   r.p.addScaledVector(r.dir,step);r.left-=step
   if(r.p.y<=1.15)r.left=0
   if(r.left<=0){
    r.p.y=Math.max(1.15,r.p.y-34*dt)
    if(r.p.y<=1.15){
     r.state='parked';r.o.rotation.x=0
     r.marker.visible=true;r.marker.position.set(r.p.x,.09,r.p.z)
    }
   }
  }else{
   r.elapsed+=dt
   const goal=center(b),delivery=r.state==='delivery'
   const target=delivery?goal:route(r.p,goal)
   r.o.lookAt(target)
   if(delivery)r.p.lerp(goal,Math.min(1,dt/Math.max(dt,cfg.delivery-r.elapsed+dt)))
   else r.p.add(target.clone().sub(r.p).clampLength(0,dt*(cfg.returnSpeed+cfg.acceleration*r.elapsed)))
  }
  if(attacking&&!r.hit&&swept(before,r.p,center(t),3.35)){
   r.hit=damage(b,t,r.state==='return'?cfg.recall:cfg.launch,forms[r.form].name+'装备')
  }
  if(b.recall!==r||!b.hp)continue
  if(r.state==='delivery'?r.elapsed+1e-9<cfg.delivery:r.p.distanceTo(center(b))>cfg.radius)continue
  b.recall=null;clearReaction(b);b.hit=b.guard=b.guardCD=b.vy=0;b.push.setScalar(0)
  changeForm(b,r.form);wave(center(b),gold,6);note(b,forms[r.form].name+'合体 · 装填完成',1)
 }
}
function launchVolley(b,t){
 const cfg=rules.comboShot,p=b.pools.pod
 const available=b.drones.filter(d=>!d.mode).slice(0,cfg.count)
 if(b.podWait||p.n<cfg.count||available.length<cfg.count)return false
 p.n-=cfg.count;b.podWait=cfg.first+cfg.gap*(cfg.count-1)
 available.forEach((d,i)=>{
  d.mode='volley';d.age=0;d.pod.visible=false;d.o.visible=true
  d.o.position.copy(center(b))
  d.offset=new V(i%2?5:-5,-1,2*(i%3-1))
  d.fireAt=cfg.first+i*cfg.gap;d.epoch=redLock(b,t)?t.epoch:-1;d.aim=center(t)
 })
 note(b,'浮游连射 · 保持射击蓄力',1.4)
 return true
}
function deploy(b,t,cmd){
 if(cmd.volley)return launchVolley(b,t)
 const d=b.drones.find(d=>!d.mode)
 if(!d||!b.pools.pod.n||b.podWait)return
 b.pools.pod.n--;b.podWait=rules.orbit.podInterval
 const i=b.drones.indexOf(d),away=Math.hypot(cmd.x,cmd.z)>.3
 const angle=away?Math.atan2(cmd.x,cmd.z):i*Math.PI/4
 const f=t.p.clone().sub(b.p);f.y=0;f.normalize().applyAxisAngle(axis,-angle)
 d.offset=f.multiplyScalar(away?7:5);d.offset.y=2+(i%3)
 d.mode=away?'away':'standby';d.age=0;d.pod.visible=false;d.o.visible=true
 d.o.position.copy(center(b));note(b,away?'浮游 · 包围':'浮游 · 待机')
 return true
}
function firePod(b,t,d){
 fireBolt(b,t,d.o.position,b.spec.moves.pod,center(t),redLock(b,t))
 d.mode='return'
}
function updateDrones(b,t,dt){
 for(const d of b.drones){
  if(!d.mode)continue
  d.age+=dt
  const dest=d.mode==='volley'?d.aim:center(d.mode==='away'?t:b)
  if(d.mode==='volley'&&d.epoch===t.epoch)d.aim.copy(center(t))
  const goal=dest.clone()
  if(d.mode!=='return')goal.add(d.offset)
  const p=d.o.position
  p.add(goal.clone().sub(p).clampLength(0,dt*72))
  d.o.lookAt(center(t));d.o.rotateX(Math.PI/2)
  if(d.mode==='volley'&&d.age>=d.fireAt){
   fireBolt(b,t,p,b.spec.moves.volley,d.aim,d.epoch===t.epoch);d.mode='return'
  }else if(d.mode==='return'&&p.distanceTo(dest)<1){
   d.mode=null;d.o.visible=false;d.pod.visible=true
  }else if(d.mode==='away'&&p.distanceTo(dest)<1&&d.age>.32)firePod(b,t,d)
  else if(d.age>rules.orbit.standby)d.mode='return'
 }
}
