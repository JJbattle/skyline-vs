// Run in the actual bundled document. No test code is included in release.py.
() => {
 const check=(v,m)=>{if(!v)throw Error('双机 / '+m)}
 const fresh=()=>{pick=0;start(true)}
 const render=()=>{
  drawBattle(.01);R.render(S,C)
  check(!R.getContext().isContextLost()&&R.info.render.triangles>0,'WebGL')
  const expected=new T.Matrix4()
  S.traverseVisible(o=>{
   check(o.matrixWorld.elements.every(Number.isFinite),o.name+' 非法变换')
   expected.compose(o.position,o.quaternion,o.scale)
   if(o.parent)expected.premultiply(o.parent.matrixWorld)
   check(o.matrixWorld.equals(expected),o.name+' 可见首帧变换滞后')
  })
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
  // Test the embedded Blender material slots and indexed geometry, not the retired shell palette.
  const panels=mode=>new Map(armorJoints[mode].map(([name,,,pairs])=>
   [name,new Set(pairs.filter((_,i)=>i%2))]))
  const paint=(set,name,...colors)=>check(colors.every(c=>set.get(name)?.has(c)),'外甲 '+name)
  const air=panels(0),red=panels(1),blue=panels(2),orbit=panels(4)
  paint(air,'Helmet',1,6,11)
  paint(air,'Torso',6,12)
  paint(air,'Foot_R',6)
  paint(air,'Foot_L',7)
  paint(blue,'Optic_L',11)
  for(const side of ['L','R']){
   paint(air,'Wing_'+side,9,6)
   paint(red,'Knee_'+side,6,1)
   paint(blue,'Knee_'+side,7,1)
   paint(orbit,'Halo_'+side,10)
   for(let i=0;i<4;i++)paint(orbit,'Feather'+i+'_'+side,1,15,10)
  }
  const verifyArmor=()=>{
   let tris=0
   P.base.traverseVisible(o=>{
    if(o.material!==armorMaterial)return
    const g=o.geometry,n=g.attributes.position.count
    check(g.userData.source==='ART 03'&&g.index.count%3===0,'网格来源及索引')
    for(const a of ['normal','color','emission'])check(g.attributes[a].count===n,a)
    check(g.index.array.every(i=>i<n),'顶点越界')
    tris+=g.index.count/3
   })
   check(tris>11500&&tris<20000,'外甲面数 '+tris)
  }
  for(const id of [0,1]){
   pick=id;start(true)
   const ankle=part('Foot_R'),knee=part('Knee_R')
   const q=new T.Quaternion()
   P.base.rotation.y=0
   for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
    P.groundSpeed.set(x,0,z).multiplyScalar(P.spec.move)
    P.gait=null
    let lifted=0
    for(let i=0;i<60;i++){
     P.pose({dt:1/60,time:i/60})
     const y=ankle.getWorldPosition(new V()).y
     lifted=Math.max(lifted,y)
     check(y>.61&&y<1.68,'足踝高度 '+y)
     check(Number.isFinite(knee.getWorldQuaternion(q).w),'膝关节')
    }
    check(lifted>1.14,'抬脚')
   }
   // Compare each planted ankle with the floor while moving the whole rig.
   const feet=[ankle,part('Foot_L')],origin=P.p.clone()
   for(const hz of [30,60]){
    const dt=1/hz
    for(const [x,z] of [[1,0],[0,1],[0,-1],[-.5,0],[0,.5],[.707,.707],[-.707,-.707],[.1,0]]){
     const prev=[null,null]
     P.groundSpeed.set(x,0,z).multiplyScalar(P.spec.move)
     P.p.copy(origin);P.gait=null
     let slip=0,travel=0
     for(let j=0;j<3*hz;j++){
      P.p.addScaledVector(P.groundSpeed,dt)
      P.pose({dt,time:j*dt})
      if(j<hz/2)continue
      const pos=feet.map(f=>f.getWorldPosition(new V()))
      check(pos[1].x-pos[0].x>.84,'两脚交叠')
      pos.forEach((p,k)=>{
       const plant=(P.gait.phase+(k===0?.5:0))%1<P.gait.contact
       if(plant){
        check(p.y>.66&&p.y<.76,'支撑脚高度 '+p.y)
        if(prev[k]){
         slip+=Math.hypot(p.x-prev[k].x,p.z-prev[k].z)
         travel+=dt*P.groundSpeed.length()
        }
       }
       prev[k]=plant?p:null
      })
     }
     check(travel>0&&slip/travel<.04,'支撑脚滑动 '+[id,hz,x,z,slip/travel])
    }
   }
   P.p.copy(origin);P.gait=null
   P.groundSpeed.setScalar(0)
   const move=P.spec.moves.br
   P.cast={key:'br',move,age:move.wind,duration:move.wind+move.recovery}
   P.pose({dt:1/60,time:2,fire:1})
   check(part('Muzzle')===P.muzzle,'枪口')
   check(P.muzzle.getWorldDirection(new V()).z>.99,'枪管方向')
  }
  // Measure in chassis space: lock-on rotates the whole rig during travel.
  // Check both crossing and excessive spread, from takeoff through touchdown.
  let flights=0
  for(const form of ['force','sword','blast','orbit'])for(const hz of [30,60]){
   for(const key of ['step','shift'])for(const x of [-1,1]){
    pick=Number(form==='orbit');start(true)
    if(P.form!==form)changeForm(P,form)
    P.p.set(0,7,18);P.airborne=true;E.p.set(0,0,-18)
    const dt=1/hz,left=part('Foot_L'),right=part('Foot_R')
    const local=foot=>P.base.worldToLocal(foot.getWorldPosition(new V()))
    drawBattle(dt)
    submit(P,key,{x})
    let active=false
    for(let i=0;i<hz;i++){
     for(let t=dt;t>1e-7;t-=1/90)simulate(Math.min(t,1/90))
     drawBattle(dt)
     if(P.airborne&&(P.step||P.dash))active=true
     const gap=local(left).x-local(right).x
     check(gap>1.5&&gap<2.6,'空中侧移踝距 '+[form,hz,key,x,i,gap])
    }
    check(active&&!P.airborne&&!P.step&&!P.dash,'侧移着陆 '+[form,key])
    flights++
   }
  }
  // Sample the real cast, projectile and manual cancel, including skipped release frames.
  for(const hz of [20,30,60,120]){
   fresh();P.p.z=8;E.p.z=-8
   const dt=1/hz,wrist=part('Wrist_R')
   const localHand=()=>P.base.worldToLocal(wrist.getWorldPosition(new V()))
   const frame=()=>{
    for(let t=dt;t>1e-7;t-=1/90)simulate(Math.min(t,1/90))
    drawBattle(dt)
   }
   submit(P,'i');frame()
   check(part('HeldDisc')&&!part('Rifle_R')&&!shots.length,'空战持镖')
   for(let i=0;i<hz&&!shots.length;i++)frame()
   check(shots.length===1&&shots[0].m===P.spec.moves.arc&&!part('HeldDisc')&&!part('Muzzle'),'投镖交接')
   check(!P.attack&&P.pools.br.n===10&&P.pools.disc.n===0,'单投误追击或误扣弹')
   const before=localHand()
   submit(P,'k');frame()
   check(P.attack?.key==='front'&&P.attack.route==='cancel'&&part('BladeTip'),'投镖接突刺')
   check(localHand().distanceTo(before)<1.1,'投镖接突刺手腕跳变 '+hz)
   const pose=localHand()
   drawBattle(dt)
   check(pose.distanceTo(localHand())<1e-6,'定格时手腕漂移')
  }
  fresh();submit(P,'i');tick(5);drawBattle(.01)
  check(part('HeldDisc'),'投镖前摇')
  fresh();drawBattle(.01)
  check(!part('HeldDisc')&&part('Rifle_R')&&!shots.length,'重开清除手持镖')
  fresh();render();mounted('force','Wing_R');verifyArmor()
  const [wing,blade,gun]=P.racks
  // A reserve pack stays in the scene, but should only update on explicit queries.
  const reserve=blade.o,child=reserve.children[0],home=reserve.position.clone()
  check(reserve.parent===S&&!reserve.visible&&child,'备用背包')
  const pos=child.getWorldPosition(new V()),old=child.matrixWorld.clone()
  try{
   reserve.position.x+=3
   S.updateMatrixWorld(true)
   check(child.matrixWorld.equals(old),'隐藏分支仍逐帧更新')
   check(child.getWorldPosition(new V()).distanceTo(pos.setX(pos.x+3))<1e-6,'隐藏挂点主动查询')
  }finally{reserve.position.copy(home)}
  const pelvis=part('Pelvis').position.y,force=part('Wing_R'),base=P.p.clone(),centerBefore=center(P)
  P.split=.23;render()
  check(part('Torso').position.y>1.5&&part('Pelvis').position.y===pelvis&&P.p.equals(base)&&center(P).equals(centerBefore),'错身')
  detach()
  check(wing.state==='launch'&&wing.o.parent===S&&wing.o.getObjectByName('Wing_R')===force,'分离')
  tick(60);render()
  check(wing.state==='parked'&&wing.marker.visible,'停放')
  summon(P,'sword');render();check(blade.state==='delivery','初次投送')
  tick(105);render();mounted('sword','FlameBlade_R');verifyArmor()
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
  summon(P,'blast');tick(105);render();mounted('blast','WaveCannon_R');verifyArmor()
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
  pick=1;start(true);render();verifyArmor()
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

  return poses+' pose samples / '+flights+' lateral flights / hidden rigs, disc handoff, Cinder forms, Orbit wings, volley, return, guard and reset passed'
 }finally{menu(0)}
}

