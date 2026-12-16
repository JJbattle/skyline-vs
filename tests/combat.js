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
 test('green start / locked controls',()=>{
  start(false);press('j');release('j')
  check(state==='ready'&&countdown===3&&!events.length&&!redLock(P,E)&&!redLock(E,P),'premature input')
  check(time===99&&$('callout').textContent==='3','clock')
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
  tick(220);check(P.pools.br.n===8&&!E.inv&&E.hp===600,'reload or recovery')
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
  }
  meet();E.energy=.1;tick();check(!clash&&E.hp<600,'breakthrough')
  meet();const before=P.energy;key('shift')
  check(!clash&&P.stun&&P.energy<=before-18&&P.hp===600,'escape')
 })
 test('held input, reentry and cancel',()=>{
  fresh();hold(80,'j');const h=holds.get(80)
  h.start-=2100;enterZone(h,'k',100);enterZone(h,'k',200);enterZone(h,'',210);enterZone(h,'k',300)
  h.candidate='k';finishHold(80)
  check(events.map(e=>e.k).join()==='k,k,c','held order')
  events=[];hold(81,'k');finishHold(81,true);check(!events.length,'cancel fired')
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
  fresh(1);key('h');tick(49)
  check(E.capture>0&&P.pools.assist.n===4,'capture')
  tick(54);check(E.p.y>0&&E.push.length()>0,'release')
 })
 test('AI matches and rematch reset',()=>{
  const random=Math.random
  let seed=1327
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  try{
   for(const id of [0,1]){
    fresh(id);training=false
    for(let i=0;i<12000&&state==='play';i++){
     tick()
     if(i%50===0){
      drawBattle(.01)
      for(const b of bots){
       check(Number.isFinite(b.p.length())&&b.energy>=0&&b.energy<=b.maxBP,'simulation bounds')
       for(const pool of Object.values(b.pools))check(pool.n>=0&&pool.n<=pool.max,'ammo bounds')
      }
     }
    }
    check(state==='finish'&&P.hp<600,'AI never connected '+id)
    modal(false);start(false)
    check(state==='ready'&&!clash&&bots.every(b=>b.hp===600&&b.energy===b.maxBP)&&!shots.length,'rematch')
   }
  }finally{Math.random=random}
 })
 test('finish freezes new input',()=>{
  fresh();training=false;E.hp=0;tick();press('k');release('k')
  check(state==='finish'&&!events.length&&outro>0,'result state')
 })
 menu(0)
 return passed
}
