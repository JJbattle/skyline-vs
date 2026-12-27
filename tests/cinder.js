// Run in the actual bundled document. No test code is included in release.py.
() => {
 const check=(v,m)=>{if(!v)throw Error('双机 / '+m)}
 const fresh=()=>{pick=0;start(true)}
 const render=()=>{
  drawBattle(.01);R.render(S,C)
  check(!R.getContext().isContextLost()&&R.info.render.triangles>0,'WebGL')
  S.traverseVisible(o=>check(o.matrixWorld.elements.every(Number.isFinite),o.name+' 非法变换'))
 }
 const tick=n=>{for(let i=0;i<n;i++)simulate(.01)}
 const part=name=>{
  let found
  P.base.traverseVisible(o=>{if(o.name===name)found=o})
  return found
 }
 const mounted=(form,name)=>{
  const active=P.racks.filter(r=>r.state==='mounted')
  check(P.form===form&&P.body.visible&&!P.jet.visible&&active.length===1,'形态 '+form)
  check(active[0].o.parent===P.pack&&active[0].o.visible&&part(name),'挂载 '+name)
 }
 const detach=()=>{
  detachPack(P,new V(1,0,0));render()
  check(P.jet.visible&&!P.body.visible&&part('CoreWing'),'核心')
 }
 try{
  const panels=mode=>new Map(cinderParts(mode).map(p=>[p.name,new Set(p.t.map(([i])=>cinderPalette[i]))]))
  const paint=(set,name,...colors)=>check(colors.every(c=>set.get(name)?.has(c)),'外甲 '+name)
  const air=panels(0),red=panels(1),blue=panels(2),orbit=panels(4)
  paint(air,'Helmet','ed1c31','20f6ff')
  paint(air,'Torso','ed1c31','ffbe29')
  paint(air,'Shield_L','1456c3','ffbe29')
  paint(air,'Foot_R','ed1c31')
  paint(air,'Foot_L','1456c3')
  for(const side of ['L','R']){
   paint(air,'Wing_'+side,'1b2842','ed1c31')
   paint(red,'Knee_'+side,'ed1c31','eef1ff')
   paint(blue,'Knee_'+side,'1456c3','eef1ff')
   paint(orbit,'Halo_'+side,'ffbe29','ffe593')
   for(let i=0;i<4;i++)paint(orbit,'Feather'+i+'_'+side,'fff6f0','17182b','ffbe29')
  }
  fresh();render();mounted('force','Wing_R')
  const [wing,blade,gun]=P.racks
  const pelvis=part('Pelvis').position.y,force=part('Wing_R'),base=P.p.clone(),centerBefore=center(P)
  P.split=.23;render()
  check(part('Torso').position.y>1.5&&part('Pelvis').position.y===pelvis&&P.p.equals(base)&&center(P).equals(centerBefore),'错身')
  detach()
  check(wing.state==='launch'&&wing.o.parent===S&&wing.o.getObjectByName('Wing_R')===force,'分离')
  tick(60);render()
  check(wing.state==='parked'&&wing.marker.visible,'停放')
  summon(P,'sword');render();check(blade.state==='delivery','初次投送')
  tick(105);render();mounted('sword','FlameBlade_R')
  const edge=part('Edge_R'),still=edge.quaternion.clone()
  hold(-777,'u',null,performance.now()-1000);render()
  check(edge.scale.z>1.35&&!still.equals(edge.quaternion),'断界蓄力')
  finishHold(-777);tick(41);render()
  check(P.attack?.key==='sweep'&&edge.scale.z>4&&P.tip.parent===edge&&!part('Edge_L')&&part('TwinBlade'),'断界挥砍')
  tick(145);render()
  check(!P.attack&&edge.scale.z===1&&part('Edge_L')&&!part('TwinBlade'),'收剑')
  queue('o',{x:0,z:0});tick(2);render()
  const a=edge.quaternion.clone();tick(9);render()
  check(P.guard>0&&!a.equals(edge.quaternion)&&part('Edge_L'),'光束格挡')
  tick(201);detach();tick(60);render()
  check(blade.o.visible&&blade.o.getObjectByName('Edge_R').visible,'收纳双剑')
  summon(P,'blast');tick(105);render();mounted('blast','WaveCannon_R')
  const scope=part('Optic_L'),rest=scope.rotation.x
  queue('j',{x:0,z:0});tick(25);render()
  check(P.cast?.key==='heavy'&&part('WaveCannon_R').rotation.x>1&&scope.rotation.x>rest,'双炮与炮镜')
  tick(70);detach();tick(60);render()
  check(gun.marker.visible,'炮战停放')
  summon(P,'force');render();check(wing.state==='return','召回')
  tick(150);render();mounted('force','Wing_R')
  check(part('Wing_R')===force&&P.racks.slice(1).every(r=>r.state==='parked'),'合体复用')
  const count=R.info.memory.geometries
  for(let j=0;j<3;j++){fresh();render();check(R.info.memory.geometries<=count,'重复分配')}
  check(P.racks.slice(1).every(r=>!r.o.visible&&!r.marker.visible),'清场')
  pick=1;start(true);render()
  check(E.id===0&&E.body.visible&&E.pack.getObjectByName('Wing_L')&&P.pods.length===8,'换边')
  const width=()=>P.pods.reduce((n,p)=>Math.max(n,Math.abs(p.position.x)),0)
  P.pose({dt:1})
  const closed=width()
  P.pose({dt:1,special:.5})
  check(width()>closed+.5&&part('Halo_R'),'星燃展翼')
  const complete=()=>P.drones.every(d=>d.pod.visible&&!d.o.visible&&!d.mode)
  check(complete()&&launchVolley(P,E),'星环连射')
  render()
  check(P.pods.filter(p=>p.visible).length===8-rules.comboShot.count,'离舰空位')
  check(P.drones.every(d=>d.pod.visible!==d.o.visible),'离舰无重影')
  tick(230)
  check(complete(),'浮游归位')
  check(deploy(P,E,{x:0,z:0})&&!P.pods[0].visible,'单枚待机')
  start(true);render();check(complete(),'重开收翼')
  // Sample every configured animation, including branches that require a prior hit.
  // This checks the rig, not the legality of issuing a move (combat.js covers that).
  let poses=0
  for(const form of ['force','sword','blast','core']){
   fresh()
   if(form!=='force')detach()
   if(form!=='core'&&form!=='force')changeForm(P,form)
   for(const [key,m] of Object.entries(forms[form].moves)){
    if(m.summon||m.parry||m.detach)continue
    const count=m.kind?m.hits.length:m.count
    const duration=m.wind+(count-1)*m.interval+m.recovery
    const sample={key,kind:m.kind,move:m,duration,count}
    if(m.kind)P.attack=sample
    else P.cast=sample
    const position=P.p.clone(),hp=E.hp,bp=P.energy
    for(const age of [m.wind*.5,m.wind,duration-.01]){
     Object.assign(sample,{age,phase:age/duration,fired:age>=m.wind?1:0})
     P.fire=age===m.wind?.21:0
     drawBattle(.01)
     P.base.updateMatrixWorld(true)
     P.base.traverseVisible(node=>check(node.matrixWorld.elements.every(Number.isFinite),form+'/'+key))
     if(m.kind)check(part('BladeTip')===P.tip,'刀尖 '+key)
     if(key==='reflect'&&sample.fired)check(!part('Shield_L'),'投盾')
     if(key==='burst')check(part('Rifle_R'),'三连射')
     if(key==='stream'&&age===m.wind)check(part('WaveCannon_L').rotation.x>1,'照射')
     check(P.energy===bp&&hp===E.hp&&P.p.equals(position),'渲染改动战斗状态')
     poses++
    }
    P.attack=P.cast=null;P.fire=0
   }
  }
  fresh();hold(-778,'j',null,performance.now()-2300);render()
  check(part('Core_Nose').position.z>.52,'机首预分离')
  finishHold(-778,true)
  P.dash=.1;P.walk=.7;P.p.y=3;render()
  P.dash=0;P.p.y=0;P.hit=.19;render()
  P.down=1;render();check(part('Pelvis').rotation.x< -1,'倒地')
  pick=0;start(false);state='play';P.hp=0;tick(1);render()
  check(!P.base.visible&&P.racks.every(r=>!r.o.visible),'击破清理')
  tick(165);render();mounted('force','Wing_L')
  check(P.base.visible&&P.inv>0,'再出击')

  return poses+' pose samples / Cinder forms, Orbit wings, volley, return, guard and reset passed'
 }finally{menu(0)}
}

