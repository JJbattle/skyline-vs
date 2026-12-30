// Source-level timing, AI and resource checks. Touch is covered in contact.cjs.
const run=require('./headless.cjs')
console.log(run(()=>{
 let passed=0
 const check=(ok,msg)=>{if(!ok)throw Error(msg);passed++}
 const tick=n=>{while(n--)simulate(.01)}
 const meet=()=>{
  pick=0;rival=1;start(true)
  submit(P,'k');submit(E,'k');tick(21)
  check(clash?.intro===1,'no contact')
 }
 for(const hz of [30,60,90,120]){
  meet()
  const startTime=combatTime,bp=P.energy
  for(let i=0;i<hz;i++){
   submit(P,'shift');submit(E,'step');simulate(1/hz)
  }
  check(clash.intro===0&&clash.age===0&&P.energy===bp&&combatTime===startTime,'intro timing '+hz)
  check(!P.pending.length&&!E.pending.length,'early escape '+hz)
  for(let i=0;i<hz;i++)simulate(1/hz)
  check(Math.abs(bp-P.energy-18)<1e-7,'drain '+hz)
  submit(P,'shift');tick(1)
  check(!clash&&P.reaction==='recoil'&&P.hp===600&&E.hp===600,'exit '+hz)
 }
 // Match the browser's subdivision of a frame, including short residual ticks.
 for(const hz of [30,60,90,120]){
  const frame=()=>advancePlay(1/hz)
  pick=0;rival=1;start(true)
  for(let i=0;i<hz;i++)frame()
  check(Math.abs(combatTime-1)<1e-8&&frameCarry<1e-8,'elapsed drift '+hz)
  pick=0;rival=1;start(true)
  submit(P,'k');submit(E,'k')
  for(let i=0;i<hz&&!clash;i++)frame()
  check(clash?.intro>=1-1/hz-1e-8,'frame entry '+hz)
  for(let i=0;i<hz-1;i++)frame()
  check(clash&&clash.age===0,'short intro '+hz)
  frame();check(!clash.intro&&clash.age<=1/hz+1e-8,'long intro '+hz)
  for(const elapsed of [.18,.27]){
   pick=2;rival=0;start(true);submit(P,'i')
   for(let i=0;i<Math.round(elapsed*hz);i++)frame()
   submit(E,'step',{x:1})
   for(let i=0;i<hz;i++)frame()
   check(!!grapple===(elapsed<.23),'framed step '+hz+' '+elapsed)
  }
  for(const form of ['force','sword']){
   pick=0;rival=2;start(true);changeForm(P,form)
   submit(P,'k')
   for(let i=0;i<hz&&!E.hits;i++)frame()
   for(let i=0;i<Math.floor(.31*hz);i++)frame()
   submit(P,'k')
   for(let i=0;i<hz&&E.hits<2&&E.reaction;i++)frame()
   check(E.hits===2&&E.stun>.42,'combo timing '+form+' '+hz)
  }
 }
 pick=0;rival=1;start(true)
 advancePlay(.007);check(combatTime===0&&frameCarry===.007,'fraction')
 rotationBlocked=true;advancePlay(.05);rotationBlocked=false
 check(combatTime===0&&frameCarry===.007,'rotation')
 advancePlay(.003);check(combatTime===.01,'resumed carry')
 advancePlay(.004);start(true);advancePlay(.006);check(combatTime===0,'carry crossed restart')
 restartIn=.12;advancePlay(.09,.13);check(!restartIn&&frameCarry===0&&combatTime===0,'restart')
 pick=0;rival=1;start(true)
 press('j',performance.now()-2100)
 press('k');release('k');submit(E,'k');tick(21)
 check(clash.intro===1&&chargeLevel('j')===1,'precharged entry')
 press('shift');release('shift');tick(50)
 check(!P.pending.length&&clash.intro>.49,'early press buffered')
 tick(50);release('j');tick(1)
 check(P.form==='core'&&E.hp===495&&!holds.size,'held charge preserved')
 start(true);press('j',performance.now()-2100);submit(P,'k');submit(E,'k')
 tick(50);release('j');tick(75)
 check(clash&&!P.pending.length&&P.form==='force'&&!holds.size,'early counter leaked')
 meet()
 P.energy=0
 tick(99);check(P.hp===600&&clash.intro>0,'premature breakthrough')
 tick(2);check(!clash&&P.hp<600&&E.hp===600,'breakthrough')
 meet();P.energy=E.energy=0;tick(101)
 check(!clash&&P.hp===600&&E.hp===600&&P.reaction==='recoil'&&E.reaction==='recoil','double depletion')
 meet();tick(100);submit(P,'c');tick(1)
 check(P.form==='core'&&E.hp===495&&!clash,'counter')
 for(const age of [.12,.23,.38]){
  for(const energy of [20,40]){
   pick=2;rival=1;start(true)
   P.p.z=10;E.p.z=-10;P.energy=energy;P.plan=.7;P.think=1;P.aiFire=1
   launchVolley(E,P)
   for(const d of E.drones)if(d.mode)d.age=age
   aiInput(P,E,.01,20)
   const ready=age===.23&&energy===40
   check(P.pending.some(c=>c.k==='step')===ready,'pod read '+age+' '+energy)
   if(ready){
    tick(1)
    check(P.step>0&&P.energy===26&&P.epoch!==E.drones[0].epoch,'step cost and tracking')
   }
  }
 }
 for(const elapsed of [22,23,24]){
  pick=2;rival=0;start(true);submit(P,'i');tick(elapsed-1)
  submit(E,'step',{x:1});tick(60)
  check(!!grapple===(elapsed<23),'grab boundary '+elapsed)
 }
 pick=2;rival=0;start(true);submit(P,'i');tick(57)
 check(grapple?.b===P,'seize')
 const g=grapple
 practiceOptions.playerAI=true;P.plan=.25
 tick(205)
 check(g.count===3&&g.chargeFrom>.59&&grapple===g,'AI shot must restart charge')
 tick(58);check(!grapple&&E.forced&&E.lastHit==='日冕终结','AI charged finish')
 menu()
 return passed+' timing, control and AI assertions passed'
}))
