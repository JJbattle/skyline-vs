// Run with node tests/ai-difficulty.js. Scripted inputs measure pressure, not human win rates.
const run=require('./headless.cjs')
console.table(run(()=>{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const tick=n=>{while(n--)simulate(.01)}
 const seedFor=i=>{
  let seed=(8200+i+1)*79
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 }
 seedFor(0)
 globalThis.aiDifficulty='medium'
 pick=0;rival=1;start(true);tick(100)
 check(!P.history.length&&!E.history.length,'player or dummy received AI commands')
 practiceOptions.playerAI=practiceOptions.enemyAI=true
 start(true);tick(21)
 check(bots.every(b=>!b.history.length),'instant opener')
 tick(4)
 check(bots.every(b=>b.history.some(c=>c.source==='ai')),'no first action')
 practiceOptions.playerAI=practiceOptions.enemyAI=false
 start(true);submit(P,'k');submit(E,'k');tick(21)
 check(clash?.intro===1,'no clash')
 practiceOptions.enemyAI=true;E.energy=70
 tick(210);check(clash&&clash.age>1,'early medium escape')
 tick(40);check(!clash&&E.reaction==='recoil','no medium escape')

 practiceOptions.enemyAI=false
 pick=2;rival=0;start(true);submit(P,'k');tick(14)
 check(P.link?.stage===1,'no first hit')
 practiceOptions.playerAI=true;P.aiFire=P.think=4;P.plan=.7
 tick(120)
 const links=P.history.filter(c=>c.result==='branch')
 check(links.length===1&&links[0].at>=.28&&links[0].toStage===2,'medium melee timing')
 practiceOptions.playerAI=false
 start(true);submit(P,'i');tick(57)
 check(grapple?.b===P,'no grab')
 practiceOptions.playerAI=true;P.plan=.25
 tick(269)
 check(grapple?.count===2,'medium grapple ended early')
 tick(50);check(!grapple&&E.forced&&E.lastHit==='日冕终结','no medium finisher')
 practiceOptions.playerAI=false

 // Same seeds and full COST for each pilot versus each other chassis.
 // Stay still and tap J every 800 ms, switching to K inside 13 units.
 const rows=[]
 for(const cpu of [0,1,2]){
  for(const level of ['hard','medium']){
   globalThis.aiDifficulty=level
   let games=0,wins=0,duration=0,damage=0,actions=0
   for(const player of [0,1,2]){
    if(player===cpu)continue
    for(let i=0;i<12;i++){
     seedFor(i)
     pick=player;rival=cpu;start(false);state='play'
     for(let n=0;n<24000&&state==='play';n++){
      if(n%80===0)queue(P.p.distanceTo(E.p)<13?'k':'j')
      const hp=P.hp,serial=E.serial
      simulate(.01)
      if(E.serial>serial)actions++
      if(P.hp<hp)damage+=hp-P.hp
     }
     check(state==='finish'&&Number.isFinite(scoreOf(E)),'invalid match')
     if(scoreOf(E)>scoreOf(P))wins++
     duration+=combatTime;games++
    }
   }
   const per10=n=>+(n*10/duration).toFixed(1)
   const row={cpu,level,games,wins,actionsPer10:per10(actions),damagePer10:per10(damage)}
   if(level==='medium'){
    const hard=rows.at(-1)
    check(row.actionsPer10>0&&row.actionsPer10<hard.actionsPer10,'attack rate '+cpu)
    check(row.damagePer10>0&&row.damagePer10<hard.damagePer10,'damage rate '+cpu)
   }
   rows.push(row)
  }
 }
 return rows
}))
