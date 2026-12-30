// Run synchronously against the bundled page so animation frames cannot interleave with a case.
() => {
 const passed=[]
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const test=(name,fn)=>{
  try{fn();passed.push(name)}
  catch(error){throw Error(name+' / '+error.message+' from '+error.stack)}
 }
 const fresh=(id=0)=>{pick=id;start(true)}
 const tick=(n=1)=>{for(let i=0;i<n;i++)simulate(.01)}
 const key=(k,x=0,z=0)=>{queue(k,{x,z});tick()}
 soundOn=false
 test('Tuttle sortie, six ordered pairings, swap and COST',()=>{
  for(const id of [0,1,2])for(const foe of [0,1,2]){
   if(id===foe)continue
   menu(id);rival=foe;start(true);tick(2);drawBattle(.02)
   check(P.id===id&&E.id===foe&&bots.length===2,'pair')
   for(let i=0;i<3;i++)check(pilotBody(i).base.visible===(i===id||i===foe),'stale rig')
  }
  menu(2);start(true);training=false;E.aiFire=E.think=100
  check(P.cost===3000&&P.energy===110&&P.form==='shell','loadout')
  P.hp=0;tick();check(P.budget===3000&&P.respawn,'first loss')
  tick(162);check(P.inv&&P.hp===600&&P.pools.siege.n===1,'new life')
  P.hp=0;tick();check(!P.budget&&state==='finish','KO')
  menu(0)
 })
 test('Tuttle guard catches one frontal beam, no charge on a miss or rear hit',()=>{
  fresh(2)
  const bolt=side=>fireBolt(E,P,center(P).add(new V(0,0,side*4)),E.spec.moves.br,center(P),false)
  P.pools.siege.n=0;key('o');bolt(-1);tick(5)
  check(!P.guard&&P.guardCD>4&&P.hp===600&&P.pools.siege.n===1,'guard')
  bolt(-1);tick(5);check(P.hp===520,'second shot')
  fresh(2);P.pools.siege.n=0;key('o');tick(87)
  check(!P.guard&&!P.pools.siege.n,'whiff reward')
  fresh(2);P.pools.siege.n=0;key('o');bolt(1);tick(5)
  check(P.hp===520&&!P.pools.siege.n,'rear')
  menu(0)
 })
 test('Tuttle hit branches, ammunition, interruption and reset',()=>{
  fresh(2);P.pools.siege.n=0;key('k')
  tick(17);key('k');tick(25);key('k');tick(40)
  check(E.forced&&E.hits===3&&P.pools.siege.n===1,'slam')
  fresh(2);key('j');tick(13);key('u');tick(42)
  check(P.pools.gun.n===6&&P.pools.wings.n===4&&P.cancels===1,'shot cancel')
  fresh(2);key('l');tick(8);damage(E,P,[50,10,1],'interrupt')
  check(P.pools.siege.n===1&&!P.cast,'early spend')
  fresh(2);key('l');tick(42);check(!P.pools.siege.n&&E.forced,'heavy')
  tick(600);check(P.pools.siege.n===1&&!P.gauge,'reload')
  menu(0)
 })
 test('Four special slots for every loadout, wing shots, side lift and artillery',()=>{
  for(const spec of Object.values(forms))for(const k of ['i','o','u','l'])
   check(spec.moves[spec.slots[k]],spec.name+' '+k)
  fresh();key('o',1);check(P.energy===86,'wing BP');tick(27)
  check(P.p.x>3&&P.cast.fired===2,'wing')
  fresh();changeForm(P,'sword');E.p.z=-13;key('i',-1);tick(23)
  check(P.p.x< -2&&E.hits===1,'flank')
  fresh();changeForm(P,'blast');key('o');tick(68)
  check(P.pools.heavy.n===2&&P.cast.fired===4,'barrage pool')
  fresh();changeForm(P,'core');key('i')
  check(P.recall?.form==='force'&&P.pools.round.n===58,'escort')
  menu(0)
 })
 test('Shoulder shots stagger, reacquire and stop on interruption',()=>{
  fresh(2);E.p.z=-23;key('u');tick(18)
  check(shots.length===1&&P.pools.wings.n===5&&shots[0].o.position.y>4&&!shots[0].beamRound,'first')
  E.p.x=6;tick(21)
  check(shots.length===2&&P.pools.wings.n===4&&shots[1].v.x>0&&P.cast.aim.x===6&&shots[1].o.position.x>1.5,'retarget')
  fresh(2);key('u');tick(17);damage(E,P,[15,0,0],'stop');tick(28)
  check(P.pools.wings.n===5,'cancelled second')
  fresh(2);key('j');tick(11);drawBattle(.01)
  const wrist=P.base.getObjectByName('Wrist_R').getWorldPosition(zero())
  const muzzle=shots[0].o.position.clone().addScaledVector(shots[0].v,-.01)
  check(wrist.distanceTo(muzzle)<.85&&muzzle.y<4.6,'palm '+wrist.toArray()+' / '+muzzle.toArray())
  fresh(2);key('c');tick(137)
  check(E.forced&&E.hits===12&&P.cast?.key==='sun','sustained laser')
  menu(0)
 })
 test('Grapple armor, timed STEP, punches, shot, slam, timeout and cleanup',()=>{
  fresh(2);key('i');check(P.energy===82,'rush cost')
  damage(E,P,[40,0,0],'probe')
  check(P.hp===560&&armored(P)&&!P.reaction,'armor')
  tick(82);check(grapple?.b===P,'seize')
  key('k');tick(45);key('j');tick(46);key('k');tick(47)
  const hp=E.hp
  key('k');check(grapple.count===3&&E.hp===hp&&P.pools.gun.n===6,'three followups')
  key('c');check(!grapple&&E.forced&&E.vy<0&&E.hp<hp,'finish')
  for(const elapsed of [13,22,23,24,32]){
   const late=elapsed>=23
   fresh(2);key('i');tick(elapsed-2)
   submit(E,'step',{x:1,z:0});tick(59)
   check(!!grapple!==late,'timing '+elapsed)
  }
  fresh(2);key('i');tick(50)
  check(grapple,'seize reset')
  tick(502);check(!grapple&&E.reaction==='skid','timeout')
  const z=E.p.z;tick(95);check(E.reaction==='skid'&&E.p.z<z-4,'slide')
  tick(8);check(!E.reaction&&!E.inv,'control')
  fresh(2);key('i');tick(74);damage(E,P,[30,0,0],'interruption')
  check(!grapple&&P.reaction,'break')
  fresh(2);key('i');tick(74);menu(0);check(!grapple,'menu')
 })
 test('Sweep single launch, full chassis turn, no extra hit or leaked rotation',()=>{
  fresh();changeForm(P,'sword');key('sweep');tick(41);drawBattle(.01)
  const yaw=P.base.rotation.y
  check(E.hp===355&&E.forced&&E.vy>20,'launch')
  tick(37);drawBattle(.01)
  check(Math.abs(P.body.rotation.y-Math.PI)<.48&&P.base.rotation.y===yaw,'half turn')
  tick(34);drawBattle(.01)
  check(P.body.rotation.y>6.27&&E.p.y>7&&E.hits===1&&E.forced,'finish')
  tick(42);drawBattle(.01);check(!P.attack&&!P.body.rotation.y,'settle')
  tick(87);check(!E.p.y,'landing')
  menu(0)
 })
 test('Force disc, early manual or one-second automatic pursuit',()=>{
  fresh();P.p.set(0,0,7);E.p.set(0,0,-7)
  key('i');tick(38)
  check(!P.attack&&!P.cast&&P.p.z===7&&P.energy===100,'automatic pursuit')
  fresh();key('i');key('k');tick(13)
  check(P.cast?.key==='arc'&&!P.attack,'pre-release')
  fresh();P.p.set(0,0,8);E.p.set(0,0,-8)
  key('i');tick(12);key('k',1,-1)
  check(P.attack?.key==='front'&&P.attack.route==='cancel'&&P.attack.scale===rules.action.cancelScale&&P.energy<100,'manual thrust')
  check(P.pools.disc.n===0&&shots.some(a=>a.m===forms.force.moves.arc),'lost projectile')
  tick(26);check(P.attack?.connected,'thrust missed')
  fresh();key('i');tick(39);key('k')
  check(P.attack?.key==='front'&&!P.outDisc,'manual after recovery')
  tick(85);check(P.serial===2&&!P.attack,'double thrust')
  fresh();key('i');tick(108)
  check(!P.attack&&P.outDisc&&!P.outDisc.back,'early auto')
  const bearing=P.outDisc.o.position.clone().sub(center(P)).setY(0).normalize()
  E.p.x+=12;tick(2)
  check(P.attack?.returnThrust&&P.attack.dir.dot(bearing)>.999&&shots.some(a=>a.back),'disc direction')
  tick(60);check(!P.outDisc&&!shots.length&&P.serial===2,'return cleanup')
  fresh();key('i');tick(108);key('h');tick()
  check(P.attack?.returnThrust&&P.serial===2,'unassigned action ate recall')
  fresh();key('i');tick(44);damage(E,P,[10,0,0],'interrupt');tick(125)
  check(!P.outDisc&&!P.attack&&!shots.length&&P.serial===1,'interrupted thrust')
  fresh();key('i');tick(50);key('step',1);tick(114)
  check(!P.outDisc&&!P.attack&&P.serial===1,'step cancel')
 })
 test('hard AI reacts to closing rounds, retains reserve and ignores misses',()=>{
  const danger=(side,bp,plan)=>{
   fresh();P.p.set(0,0,10);E.p.set(0,0,-10)
   E.think=3;E.plan=plan;E.aiFire=1;E.energy=bp
   fireBolt(P,E,center(P).add(new V(side,0,0)),forms.force.moves.br,center(E).add(new V(side,0,0)),false)
   aiInput(E,P,.05,20);check(!E.pending.length,'instant read')
   aiInput(E,P,.05,20);return E.pending[0]
  }
  const previous=aiDifficulty
  try{
   aiDifficulty='hard'
   check(!danger(7,60,.5),'off target')
   check(danger(0,10,.4)?.k==='o','low BP guard')
   E.pending.length=0;E.guardCD=1;E.evadeAt=0;E.alert=.1;aiInput(E,P,.01,20)
   check(!E.pending.length,'BP reserve')
   check(danger(0,60,.4)?.k==='step','lateral step')
   check(danger(0,60,.8)?.k==='o','frontal guard')
   aiDifficulty='medium'
   check(!danger(0,60,.8),'medium reacted at hard speed')
   aiInput(E,P,.11,20)
   check(E.pending[0]?.k==='o','medium failed to guard')
  }finally{aiDifficulty=previous}
 })
 test('green start / locked controls',()=>{
  start(false);press('j');release('j')
  check(state==='ready'&&countdown===3&&!P.pending.length&&!redLock(P,E)&&!redLock(E,P),'premature input')
  check(time===rules.limit&&$('callout').textContent==='3','clock')
  pause();pause();check(state==='ready','resume skipped countdown')
 })
 test('BR, CS and melee combo totals',()=>{
  const {br,link,n1,n2,n3,n4}=forms.orbit.moves
  const hits=[br.hit,br.hit,br.hit],normal=[n1,n2,n3,n4].map(m=>m.hits[0])
  for(const [seq,want] of [
   [hits.slice(0,2),136],[hits,168],[[br.hit,link.hit],171],[[br.hit,br.hit,link.hit],188],
   [[br.hit,...normal.slice(0,3)],156],[[...normal.slice(0,3),link.hit],201],[normal,176]
  ]){
   fresh(1);for(const h of seq)damage(P,E,h,'test')
   check(E.sum===want,'damage '+E.sum+' vs '+want)
  }
 })
 test('fire, ND cancel, recovery and down',()=>{
  fresh(1)
  for(let i=0;i<3;i++){
   key('j');tick(25)
   if(i<2){key('shift',1);tick(24)}
  }
  tick(20)
  check(E.sum===168&&E.down>0&&P.cancels===2,'BR chain '+E.sum)
  check(P.pools.br.n===7,'BR count')
  tick(220);check(P.pools.br.n===8&&E.inv>0&&E.hp===600,'reload or protected wake')
  tick(15);check(!E.inv&&phaseOf(E)==='free','protection expired')
 })
 test('neutral chain and directional branch',()=>{
  fresh(1)
  for(let i=0;i<4;i++){key('k');tick(31)}
  check(E.sum===176&&E.hits===4,'N4 '+E.sum)
  fresh(1);key('k',1);tick(27);key('k',0,1);tick(76)
  check(E.hits===5&&E.down,'forward '+E.hits)
  fresh(1);key('shift');key('k',0,1);tick(45)
  check(E.hits===2&&E.sum===109,'BD')
 })
 test('detach / delivery / state continuity',()=>{
  fresh();key('c');tick(65)
  const r=P.racks[0]
  check(P.form==='core'&&r.state==='parked'&&E.sum===173,'pack attack')
  check(Math.abs(r.p.z+11)<.01,'launch distance')
  key('o');tick(98)
  check(P.form==='core'&&P.recall.form==='sword','early delivery')
  P.energy=38;P.lockBP=.5;damage(E,P,[20,16,1],'test')
  tick()
  check(P.form==='sword'&&!P.stun&&P.hp===580&&P.energy===38&&P.downValue===1,'forced merge')
  check(P.pools.disc.n===2&&P.pools.round.n===60&&P.pools.burst.n===3,'resupply')
  key('c');tick(70);key('l');tick(100)
  check(P.form==='blast'&&P.racks[1].state==='parked'&&r.state==='parked','three racks')
 })
 test('moving return, path attack and obstacle clearance',()=>{
  fresh();key('c');tick(210)
  P.p.set(0,0,12);E.p.set(0,0,0);key('u');press('s');tick(30)
  check(P.p.z>12&&P.recall?.state==='return','moving core')
  tick(100);release('s')
  check(P.form==='force'&&E.sum===75&&P.pools.br.n===10,'recall damage '+E.sum)
  const wall=new T.Box3(new V(-1,0,-1),new V(1,6,1))
  const from=new V(0,2,-5),goal=new V(0,2,5)
  check(route(from,goal,[wall]).y>6,'avoid wall')
  for(let i=0;i<120;i++){
   from.add(route(from,goal,[wall]).clone().sub(from).clampLength(0,.25))
   check(!wall.containsPoint(from),'entered obstacle')
  }
  check(from.distanceTo(goal)<.01,'stuck above wall')
 })
 test('blast shares ammunition across slots',()=>{
  fresh();changeForm(P,'blast');key('k');tick(48);key('u');tick(95)
  check(P.pools.missile.n===7,'missile count '+P.pools.missile.n)
  drawHud();check($('ammo-u').textContent===$('ammo-k').textContent,'ammo displays')
 })
 test('directional pod fires once at the moving flank and returns',()=>{
  for(const dist of [10,54]){
   fresh(1);P.p.z=dist/2;E.p.z=-dist/2
   key('u',1);const d=P.drones[0]
   check(d.mode==='away'&&!d.pod.visible&&d.o.visible&&P.pools.pod.n===9,'launch')
   tick(28)
   check(!shots.length&&d.mode==='away','early fire')
   E.p.x+=4
   for(let i=0;i<80&&!shots.length;i++)tick()
   check(shots.length===1&&shots[0].m===P.spec.moves.pod&&d.mode==='return','no automatic shot')
   check(d.o.position.distanceTo(center(E).add(d.offset))<1&&d.age>=.32,'wrong firing position')
   check(shots[0].epoch===(redLock(P,E)?E.epoch:-1),'tracking')
   tick(100)
   check(E.hp===570&&E.hits===1&&P.pools.pod.n===9&&P.pools.br.n===10,'single hit / cost')
   check(!d.mode&&d.pod.visible&&!d.o.visible&&!shots.length,'recovery')
  }
 })
 test('directional pod respects protection and training reset',()=>{
  fresh(1);E.inv=1;key('u',-1);tick(36)
  check(shots.length===1,'no shot')
  tick(60);check(E.hp===600&&!E.hits,'bypassed protection')
  fresh(1);key('u',0,1);tick(20);fresh(1);tick(60)
  check(!shots.length&&P.drones.every(d=>!d.mode&&d.pod.visible&&!d.o.visible)&&E.hp===600,'stale pod')
 })
 test('stationary pods fire only on emission / SEED cycle',()=>{
  fresh(1)
  for(let i=0;i<8;i++){key('u');tick(20)}
  check(P.drones.every(d=>d.mode==='standby')&&P.pools.pod.n===2,'pod capacity')
  key('j');tick(4);key('shift',1);tick(25)
  check(P.drones.every(d=>d.mode==='standby')&&P.pools.br.n===10,'cancel fired')
  key('j');tick(13)
  check(!P.drones.some(d=>d.mode==='standby')&&P.pools.br.n===9,'linked emission')
  fresh(1);updateResources(P,50);P.energy=2;key('l')
  check(P.seed===5&&P.energy===125&&boostCost(P,24)===12,'SEED')
  key('c');check(P.cast.key==='full','beam override')
  tick(540);check(!P.seed&&P.gauge>0,'SEED ended')
 })
 test('STEP breaks tracking, boost does not grant immunity',()=>{
  fresh(1);key('j');tick(11);const a=shots[0]
  boost(E,{k:'step',x:1,z:0},new V(0,0,1),new V(1,0,0))
  check(a.epoch!==E.epoch&&!E.inv,'old tracking still active')
  fresh();key('shift',1);check(!P.inv,'dash immunity')
 })
 test('clash breakthrough and paid escape',()=>{
  function meet(){
   fresh();key('k');beginAction(E,P,{k:'k',x:0,z:0});E.attack.age=.01;tick(20)
   check(clash&&P.energy<100&&E.energy<125,'no clash')
   tick(Math.round(clash.intro*100))
  }
  meet();E.energy=.1;tick();check(!clash&&E.hp<600,'breakthrough')
  meet();const before=P.energy;key('shift')
  check(!clash&&P.stun&&P.energy<=before-18&&P.hp===600,'escape')
 })
 test('held input, reentry and cancel',()=>{
  fresh();hold(80,'j');const h=holds.get(80)
  h.start-=2100;enterZone(h,'k',100);enterZone(h,'k',200);enterZone(h,'',210);enterZone(h,'k',300)
  h.candidate='k';finishHold(80)
  check(P.pending.map(e=>e.k).join()==='k,k,c','held order')
  P.pending.length=0;hold(81,'k');finishHold(81,true);check(!P.pending.length,'cancel fired')
 })
 test('sword routes and heavy follow-up',()=>{
  fresh();changeForm(P,'sword')
  key('k');tick(26);key('i');tick(54);key('k',0,1);tick(41)
  check(E.hits===5&&E.down,'launcher follow-up '+E.hits)
  fresh();changeForm(P,'blast')
  key('i');tick(41);key('i');tick(44)
  check(E.hits===3&&E.sum===208,'thrust chain '+E.sum)
 })
 test('cancel edge, shield reflection, split and support',()=>{
  fresh();key('j');tick(12);key('u')
  check(P.cast.key==='reflect'&&P.cast.scale===.85,'direct cancel')
  tick(65);check(E.hits===3&&P.pools.br.n===7,'reflected shots')
  fresh();key('l');tick(30)
  check(P.epoch===1&&P.form==='force'&&E.sum===80,'split fire')
  fresh(1);key('h');check(!P.cast&&!P.spec.slots.h,'removed assist')
 })
 const until=(fn,max=300)=>{
  for(let i=0;i<max&&!fn();i++)tick()
  check(fn(),'timeout '+fn+' / '+[combatTime,phaseOf(P),phaseOf(E)])
 }
 const commands=b=>b.history.filter(h=>h.type==='command')
 test('approach, windup, hit window, backswing, recovery, free',()=>{
  fresh();E.p.z=-32
  const phases=new Set()
  key('k')
  for(let i=0;i<70;i++){phases.add(phaseOf(P));tick()}
  check([...phases].join()==='approach,windup,active,backswing,recovery,free','phase order '+[...phases])
  check(E.hp===600&&Math.abs(P.p.z+11)<.001,'reach cap')
 })
 test('spam buffers one continuation per hit, no windup restart or replay',()=>{
  fresh(1);key('k')
  for(let n=1;n<=4;n++){
   const a=P.attack
   check(a.key==='n'+n&&a.stage===n,'stage '+n)
   for(let i=0;i<4;i++){key('k');tick(2);check(P.attack===a,'restarted')}
   until(()=>E.hits===n)
   check(freeze>0&&a.fired===1&&a.age<.22,'hit stop or age')
   const age=a.age;tick(2);check(a.age===age,'hit stop moved')
   until(()=>P.attack!==a)
  }
  const branches=commands(P).filter(h=>h.result==='branch')
  check(branches.length===3&&branches.every((h,i)=>h.from==='n'+(i+1)&&h.toStage===i+2&&h.resolvedAt>h.at),'history')
  tick(30);check(E.sum===176&&!P.attack&&!P.pending.length,'extra N1')
 })
 test('direction override, late natural input and input expiration',()=>{
  fresh(1);key('k');key('k');key('k',0,1);until(()=>P.attack?.key==='forward')
  check(commands(P)[1].result==='replaced'&&commands(P)[2].z===1,'direction buffer')
  fresh(1);key('j');tick(30);key('k')
  check(P.cast?.key==='br'&&!P.attack,'early natural')
  until(()=>!!P.attack)
  check(P.attack.route==='natural'&&P.attack.scale===1,'late action')
  fresh();changeForm(P,'blast');key('v');key('c');tick(65)
  check(P.cast?.key==='stream'&&commands(P).at(-1).result==='expired','expired CS fired')
 })
 test('trial approach, whiff lock, recovery and reset',()=>{
  for(const id of [0,1]){
   fresh(id);E.p.z=-35;P.energy=1.5;P.lockBP=1
   key('k');tick(30)
   check(Math.abs(P.p.z-3)<1e-6&&P.energy<1e-6&&Math.abs(P.attack.duration-(id?.57:.62))<1e-6,'limited stride')
   for(let i=0;i<20;i++)key('k')
   check(P.serial===1&&!P.link,'spam')
   fresh(id);P.energy=0;P.lockBP=1;E.p.z=.8;key('k');tick(23)
   check(E.hp<600&&P.p.z===5&&P.attack.connected,'stationary slash')
   fresh(id);E.p.z=-35;key('k');tick(29);key('shift')
   check(P.attack&&!P.dash&&Math.abs(P.energy-P.maxBP+12)<1e-6,'early ND')
   tick(12);if(!P.dash)key('shift')
   check(P.dash&&!P.attack&&Math.abs(P.energy-P.maxBP+36)<1e-6,'paid ND')
   fresh(id);check(!P.attack&&P.energy===P.maxBP&&!P.pending.length,'reset')
  }
  fresh();changeForm(P,'sword');E.p.z=-35;key('i');tick(48)
  check(P.energy===90&&Math.abs(P.attack.duration-1.06)<1e-6,'fixed cost and last window')
  fresh();changeForm(P,'sword');E.p.z=-35;key('sweep');tick(74);key('shift')
  check(P.attack?.key==='sweep'&&P.attack.duration>=1.309&&!P.dash,'sweep lock')
 })
 test('whiff, interruption and blocked follow-ups cannot leak',()=>{
  fresh();E.p.z=-35;key('k');key('k');tick(65)
  check(!P.attack&&!P.link&&commands(P).at(-1).result==='miss'&&P.serial===1,'whiff retry')
  fresh();key('k');key('k')
  damage(E,P,[32,10,1],'dummy');key('k');tick(60)
  check(!P.attack&&!P.link&&P.hp===568&&!P.pending.length&&E.hp===600,'stale attack')
  check(commands(P).slice(1).map(c=>c.result).join()==='interrupted,locked','interrupt record')
  fresh();E.guard=.42;key('k');tick(25)
  check(E.hp<600,'beam parry blocked melee')
 })
 test('only declared shot cancels, emitted shots and separate scaling',()=>{
  fresh();key('j');key('u')
  check(P.cast.key==='br'&&P.pools.br.n===10,'cancel before muzzle')
  until(()=>P.cast?.key==='reflect')
  check(P.cast.route==='cancel'&&P.cast.scale===.85&&P.pools.br.n===9,'shot edge')
  tick(62)
  check(E.sum===Math.round(80+50*.85*(.7+.55)),'cancel correction '+E.sum)
  fresh();E.p.z=-40;key('j');tick(13);key('l')
  check(E.hp===600&&P.cast?.key==='split','missed shot cancel')
  fresh();key('j');tick(33);key('u');tick(50)
  check(P.pools.br.n===9&&commands(P).at(-1).result==='closed','expired edge')
  fresh(1);key('j');key('j');key('i');tick(60)
  check(P.serial===1&&E.hits===1&&P.pools.br.n===9,'illegal restart or cancel')
  fresh();P.pools.br.n=1;key('j');key('l');tick(45)
  check(P.serial===1&&P.pools.br.n===0&&P.epoch===0,'unpaid split')
 })
 test('BOOST budgets, pre-fire ND, STEP, normal and special melee',()=>{
  fresh(1);P.energy=13;P.lockBP=1
  key('shift');key('step',1);key('i')
  check(P.energy===13&&!P.attack&&!P.dash&&!P.step,'unpaid action')
  P.lockBP=0;key('k');tick(32);check(Math.abs(P.energy-8.65)<1e-6&&P.attack,'melee regenerated')
  tick(40);check(P.energy>13,'no recharge')
  fresh(1);P.energy=15;key('i');check(P.energy===0&&P.attack.key==='cross','special cost')
  fresh();key('j');key('shift',1)
  check(P.cast&&!P.dash,'ND before window')
  until(()=>!!P.dash);check(!P.cast&&P.energy===76&&P.pools.br.n===10&&!shots.length,'ND charge')
  fresh();key('k');tick(8);const left=P.energy;key('step',1)
  check(P.energy===left-14&&P.step&&P.epoch===1&&!P.attack,'step cancel')
  fresh();key('j');tick(12);key('shift',-1);key('u')
  until(()=>P.cast?.key==='reflect')
  check(P.cast.scale===1&&P.cast.route==='natural','ND inherited modifier')
 })
 test('air movement, landing lockout and empty landing',()=>{
  for(const initial of [100,4]){
   fresh();P.energy=initial;press('space');tick(20);release('space')
   check(P.airborne&&P.energy<initial,'jump')
   until(()=>phaseOf(P)==='landing')
   const atLand=P.energy
   check(P.landing===(atLand?rules.motion.land:rules.motion.emptyLand),'landing lag')
   key('k');tick(6)
   check(!P.attack&&P.energy===atLand,'landing interrupted')
   until(()=>!P.landing)
   if(initial===4)check(!P.attack&&commands(P).at(-1).result==='expired','empty penalty')
   else check(!!P.attack,'buffered landing')
  }
 })
 test('launch tech, ordinary early rise, forced knockdown, wake and protection',()=>{
  fresh();damage(E,P,[30,10,1,'launch'],'test');key('recover')
  check(P.reaction==='launch'&&P.energy===100,'immediate tech')
  tick(19);key('recover',1)
  check(P.inv&&P.energy===88&&!P.reaction&&!P.downValue,'air tech')
  fresh();damage(E,P,[30,10,1,'slam'],'test')
  until(()=>P.reaction==='prone');tick(20);key('recover')
  check(!P.forced&&P.reaction==='rising','normal early rise')
  fresh()
  for(let n=0;n<3;n++)damage(E,P,[80,30,2],'test')
  check(P.forced&&phaseOf(P)==='forcedDown'&&P.sum===168,'threshold')
  check(!damage(E,P,[30,20,1],'extra')&&P.hits===3,'forced extra hit')
  until(()=>P.reaction==='prone');tick(22);key('recover')
  check(P.reaction==='prone','forced early rise')
  until(()=>P.reaction==='rising');key('j')
  check(!damage(E,P,[30,20,1],'test')&&!P.cast,'rising action')
  until(()=>phaseOf(P)==='protected')
  check(!P.down&&!P.downValue&&P.scale===1,'combo reset')
  key('shift',1);tick(25)
  check(P.inv&&!damage(E,P,[10,5,1],'test'),'movement lost invulnerability')
  P.pools.br.n=0;key('j');check(P.inv&&!P.cast,'failed input lost protection')
  key('k');check(!P.inv&&P.attack&&damage(E,P,[10,5,1],'test')&&P.sum===10,'attack did not break protection')
 })
 test('protected bodies and projectiles pass through, timeout restores hits',()=>{
  fresh();P.inv=.4;P.p.copy(E.p);tick()
  check(P.p.distanceTo(E.p)<.01,'body push')
  P.p.z=5;submit(E,'j');tick(30)
  check(P.hp===600&&shots.length===1&&shots[0].o.position.z>5,'absorbed shot')
  tick(14);check(!P.inv&&damage(E,P,[10,10,1],'test'),'timeout')
 })
 test('clash drain, simultaneous depletion, insufficient escape, charged counter',()=>{
  const meet=()=>{
   fresh();queue('k');submit(E,'k');tick(21)
   check(clash&&phaseOf(E)==='clash','shared AI entry')
   tick(Math.round(clash.intro*100))
  }
  meet();P.energy=E.energy=.1;tick()
  check(!clash&&bots.every(b=>b.reaction==='recoil'&&b.hp===600),'tie')
  meet();P.energy=17;key('shift');check(clash&&P.energy<17,'free escape')
  meet();const before=P.energy;key('c')
  check(!clash&&P.form==='core'&&P.racks[0].state==='parked'&&P.energy<before-30&&E.hp===495,'counter')
  key('u');tick(45);check(P.form==='force','counter rack lost')
 })
 test('forced merge outranks forced down but cannot revive a KO',()=>{
  for(const lethal of [false,true]){
   fresh();key('c');tick(55);key('l');tick(95)
   damage(E,P,[lethal?600:30,20,5],'test');tick(15)
   if(lethal)check(!P.hp&&P.form==='core','KO overridden')
   else{
    check(!P.down&&!P.reaction&&!P.inv&&P.form==='blast'&&P.downValue===5,'forced reset')
    key('j');check(P.cast?.key==='heavy','not immediately free')
   }
  }
 })
 test('AI and player obey the same hit, attack and meter gates',()=>{
  fresh();submit(E,'k');tick();submit(E,'i');submit(E,'k');tick(28)
  check(E.attack?.key==='n2'&&commands(E)[1].result==='no-edge','AI bypassed edge')
  E.energy=2;E.lockBP=1;submit(E,'shift');tick(10)
  check(!E.dash&&commands(E).at(-1).result==='resource','AI free cancel')
  damage(P,E,[30,12,1],'dummy');submit(E,'j');tick(40)
  check(!E.cast&&E.pools.br.n===10,'AI during stun')
 })
 test('queued CS follows a cross input and respects natural recovery',()=>{
  fresh(1);hold(77,'j');const h=holds.get(77);h.start-=1600
  h.candidate='k';finishHold(77);tick()
  check(P.attack?.key==='n1'&&P.pending[0]?.k==='c'&&!P.cast,'cross lost')
  until(()=>P.cast?.key==='link')
  check(P.cast.route==='natural'&&P.pools.br.n===10&&E.hits===1,'charge cancelled early')
 })
 test('seven live Orbit routes with ND, partial multi-hit and CS',()=>{
  const routes=[
   ['j>j',136],['j>j>j',168],['j>c',171],['j>j>c',188],
   ['j>kkk',156],['kkk>c',201],['side front>i>c',206]
  ]
  for(const [route,want] of routes){
   fresh(1)
   for(const section of route.split('>')){
    if(P.attack||P.cast){
     key('shift');until(()=>P.dash);until(()=>!P.dash)
    }
    for(const input of section.includes(' ')?section.split(' '):section){
     const hits=E.hits
     if(input==='side')key('k',1)
     else if(input==='front')key('k',0,1)
     else key(input)
     if(input==='j')until(()=>P.cast?.fired)
     else until(()=>E.hits>=hits+(['front','i'].includes(input)?2:1))
    }
   }
   tick(50)
   check(E.sum===want&&P.cancels===route.split('>').length-1,route+' '+E.sum)
  }
 })
 test('STEP cuts melee and muzzle tracking while ND keeps tracking',()=>{
  for(const k of ['step','shift']){
   fresh();key('k');tick(4);const dir=P.attack.dir.clone()
   submit(E,k,{x:1});tick(10)
   check(P.attack.dir.equals(dir)===(k==='step'),'melee tracking '+k)
   fresh();key('j');tick(2);submit(E,k,{x:1});tick(9)
   check((shots[0].epoch===E.epoch)===(k==='shift'),'muzzle tracking '+k)
  }
 })
 test('charge symmetry, hold-to-deploy, ammo indicators and dedicated energy',()=>{
  fresh();changeForm(P,'blast');hold(70,'k')
  const h=holds.get(70);h.start-=2100;h.candidate='l';finishHold(70)
  tick();check(P.cast?.key==='lance'&&P.pending[0]?.k==='v','melee charge cross')
  until(()=>P.cast?.key==='stream')
  fresh(1);hold(71,'k')
  const j=holds.get(71);j.candidate='u';enterZone(j,'u',performance.now());tick()
  tick(21);j.repeat=0;tick();finishHold(71,true);tick(20);drawHud()
  check(P.drones.filter(d=>d.mode==='standby').length===2&&P.pools.pod.n===8,'pod hold')
  check($('ammo-u').textContent==='8/10'&&Number($('fill-u').getAttribute('y'))<170&&
        Number($('fill-l').getAttribute('y'))>295&&$('fill-o').getAttribute('y')==='6','arc progress')
  updateResources(P,50);key('l');key('i')
  check(P.energy===P.maxBP-15,'SEED discounted special')
 })
 test('stagger scaling floor and reset after independent hit',()=>{
  fresh()
  damage(E,P,[60,95,.2],'test')
  damage(E,P,[80,10,.3],'test')
  check(P.hp===532&&P.scale===rules.minScale&&P.downValue===.5&&P.reaction==='stagger','minimum')
  tick(126);damage(E,P,[80,10,.3],'test')
  check(P.sum===80&&P.hp===452&&P.hits===1&&P.downValue===.3,'late hit')
 })
 test('Sword multi-hit timing and full beam totals under the common damage rules',()=>{
  fresh();changeForm(P,'sword')
  key('k');until(()=>E.hits===1);key('k');until(()=>E.hits===2);key('k')
  until(()=>E.hits===4);check(E.sum===250,'sword N '+E.sum)
  fresh();changeForm(P,'sword');key('i');until(()=>E.hits===3)
  check(E.sum===174,'lift '+E.sum);key('k',0,1);until(()=>E.hits===4)
  check(E.sum===208,'slam '+E.sum)
  fresh();changeForm(P,'blast');key('v');tick(115)
  check(E.forced&&E.sum===260&&E.hits===8,'stream '+E.sum)
  fresh(1);updateResources(P,50);key('l');key('c');tick(115)
  check(E.forced&&E.sum===216&&E.hits===10,'full '+E.sum)
 })
 test('physical recovery consumes one press and invalidates the old follow-up',()=>{
  fresh();submit(E,'k');until(()=>P.hits===1)
  submit(E,'k');until(()=>P.hits===2)
  submit(E,'k');until(()=>P.hits===3);until(()=>P.hurtAge>.18)
  check(E.link?.key==='n3','no launcher link')
  press('space');tick(5);release('space')
  check(P.energy===88&&P.inv&&!E.link,'tech held as jump or stale continuation')
 })
 test('clash output sets impact and drain, and simultaneous inputs prefer ND',()=>{
  fresh();changeForm(P,'sword');queue('k');submit(E,'k');tick(21)
  check(clash&&Math.abs(E.energy-(125-(16-E.attack.left)*.75-9*1.55))<1e-6,'impact')
  const before=[combatTime,matchAge,P.energy,E.energy,P.attack.age,E.attack.age]
  key('shift');submit(E,'step');key('c');tick(97)
  check(clash.intro>0&&!P.pending.length&&!E.pending.length,'input leaked into intro')
  check(before.every((v,i)=>v===[combatTime,matchAge,P.energy,E.energy,P.attack.age,E.attack.age][i]),'intro drift')
  tick();check(!clash.intro&&clash.age===0,'intro duration')
  tick(10);check(Math.abs(E.energy-(125-(16-E.attack.left)*.75-10.8*1.55))<1e-6,'drain')
  fresh();key('j');tick(12);queue('l');queue('shift',{x:1,z:0});tick(30)
  check(P.epoch===0&&!P.cast&&P.cancels===1&&P.pools.br.n===9,'stale lower priority cancel')
 })
 test('AI matches and rematch reset',()=>{
  const random=Math.random
  let seed=1327
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  try{
   for(const id of [0,1]){
    fresh(id);training=false
    for(let i=0;i<21000&&state==='play';i++){
     tick()
     if(i%50===0){
      drawBattle(.01)
      for(const b of bots){
       check(Number.isFinite(b.p.length())&&b.energy>=0&&b.energy<=b.maxBP,'simulation bounds')
       for(const pool of Object.values(b.pools))check(pool.n>=0&&pool.n<=pool.max,'ammo bounds')
      }
     }
    }
    check(state==='finish'&&P.budget<6000,'AI never connected '+id)
    modal(false);start(false)
    check(state==='ready'&&!clash&&bots.every(b=>b.hp===600&&b.energy===b.maxBP)&&!shots.length,'rematch')
   }
  }finally{Math.random=random}
 })
 test('finish freezes new input',()=>{
  fresh();training=false;E.budget=E.cost;E.hp=0;tick();press('k');release('k')
  check(state==='finish'&&!P.pending.length&&outro>0,'result state')
 })
 test('sword throw, bind, short stride and release',()=>{
  fresh();changeForm(P,'sword');const start=P.p.clone()
  press('u');tick(73)
  check(E.reaction==='bound'&&P.pools.disc.n===0,'no pin')
  holds.get('u').swordAt-=740;release('u');tick(43)
  check(E.forced&&E.hits===2&&P.p.distanceTo(start)<=2.501,'finisher '+E.hits)
  check(P.attack.key==='sweep','recovery lost')
  key('step');check(!P.step,'free cancel')
  fresh();changeForm(P,'sword');press('u');release('u');tick(120)
  check(!P.attack&&E.hits===1,'tap or repeated bind')
 })
 test('five pods launch, normal and rainbow finish',()=>{
  for(const seed of [false,true]){
   fresh(1);if(seed){P.gauge=50;key('l')}
   press('j');press('u');tick(151)
   check(E.hits>=4&&E.p.y>0&&!E.down&&P.pools.pod.n===5,'float '+E.hits)
   release('u');holds.get('j').start-=1600;release('j');tick(1)
   check(P.cast?.key===(seed?'full':'link'),'wrong CS')
   tick(85);check(E.forced&&E.hits>5,'missed finish '+E.hits+' '+E.sum)
  }
 })
 test('late red-lock CS intercepts falling volley target',()=>{
  for(const dist of [36,42,47]){
   fresh(1);P.p.z=dist/2;E.p.z=-dist/2
   submit(P,'u',{},'volley');tick(200)
   check(E.hits===5&&redLock(P,E),'volley setup '+dist)
   submit(P,'c');tick(90)
   check(E.forced&&E.hits===6&&E.lastHit===P.spec.moves.link.name,'miss at '+dist)
  }
 })
 test('parry direction, movement and blink priority',()=>{
  fresh(1);P.gauge=50;key('l');key('o');submit(E,'j');tick(30)
  check(P.hp===600&&P.blink&&P.guard,'parry spent blink '+JSON.stringify([P.guard,P.hp,P.blink,P.seed,P.history,P.base.rotation]))
  check(!parryBeam(P,new V(0,0,-1)),'rear guard')
  P.guard=0;damage(E,P,[50,10,1],'hit')
  check(P.hp===600&&!P.blink&&P.seed<2&&P.seed>0,'free dodge')
  tick(25);damage(E,P,[50,10,1],'hit');check(P.hp===550,'second dodge')
  fresh(1);P.gauge=50;key('l');key('j');damage(E,P,[50,10,1],'hit')
  check(!P.seed&&!P.cast&&P.hp===600,'attack dodge')
  for(const id of [1,0]){
   fresh(id);if(!id)changeForm(P,'sword')
   key('o');const p=P.p.clone();press('d');tick(18);release('d')
   check((P.p.distanceTo(p)>0)===!id,'guard walk')
  }
 })
 test('COST, survivor continuity and double KO',()=>{
  for(const id of [0,1]){
   fresh(id);training=false;E.think=E.aiFire=100;E.hp=390
   const n=id?2:3
   for(let i=1;i<=n;i++){
    P.hp=0;tick()
    check(P.budget===6000-i*P.cost,'deduction')
    if(i<n){
     check(P.respawn&&state==='play'&&!P.base.visible,'not waiting')
     tick(162);check(P.hp===600&&P.inv&&P.p.y>0&&E.hp===390,'reset survivor')
    }
   }
   check(state==='finish'&&!P.budget,'match continued')
  }
  fresh();training=false
  for(const b of bots){b.budget=b.cost;b.hp=0}
  tick();check(state==='finish'&&scoreOf(P)===scoreOf(E),'tie')
 })
 menu(0)
 return passed
}
