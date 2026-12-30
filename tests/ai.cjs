// Run from the repository root after release.py. No changes to the production RNG.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')

async function sample(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:844,height:390}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(pathToFileURL(resolve('index.html')).href)
  const stats=await page.evaluate(()=>{
   // Run entire matches synchronously so the render loop cannot add ticks.
   const stats={rounds:0,steps:0,guards:0,flankShots:0,thrusts:0,sword:0,blast:0}
   const random=Math.random
   soundOn=false
   try{
    for(let i=1;i<=48;i++){
     let n=79*i
     Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
     pick=i%2
     practiceOptions.enemyAI=practiceOptions.playerAI=true
     start(true)
     for(let tick=0;tick<9000&&!restartIn;tick++){
      const prev=bots.map(b=>[b.step,b.guard,b.cast?.key,b.form])
      const away=bots[1].drones.filter(d=>d.mode==='away')
      const existing=away.length?new Set(shots):null
      simulate(.01)
      const returning=away.filter(d=>d.mode==='return')
      if(returning.length){
       const rounds=shots.filter(a=>a.m===forms.orbit.moves.pod&&!existing.has(a))
       if(returning.some(d=>d.age>=rules.orbit.standby))throw Error('flank timeout at seed '+79*i)
       if(rounds.length<returning.length)throw Error('flank returned without firing at seed '+79*i)
       stats.flankShots+=returning.length
      }
      bots.forEach((b,k)=>{
       const [step,guard,cast,form]=prev[k]
       if(!step&&b.step)stats.steps++
       if(!guard&&b.guard)stats.guards++
       if(cast==='arc'&&b.attack?.key==='front'&&b.attack.route==='cancel')stats.thrusts++
       if(form!==b.form&&['sword','blast'].includes(b.form))stats[b.form]++
       const check=(ok,s)=>{if(!ok)throw Error('seed '+(79*i)+' tick '+tick+' bot '+k+' '+s)}
       check(b.energy>=0&&b.energy<=b.maxBP,'BP')
       check(Number.isFinite(b.p.length())&&Number.isFinite(b.hp),'position/HP')
       check(b.pending.length<=6,'queue')
       for(const [key,pool] of Object.entries(b.pools))check(pool.n>=0&&pool.n<=pool.max,key)
      })
     }
     if(!restartIn||bots.every(b=>b.hp>0))throw Error('No KO within 90 s, seed '+(79*i))
     stats.rounds++
    }
   }finally{Math.random=random;menu(0)}
   return stats
  })
  console.log(stats)
  assert.deepEqual(errors,[])
  for(const [key,count] of Object.entries(stats))assert.ok(count>0,'Missing coverage: '+key)
 }finally{await browser.close()}
}
sample().catch(e=>{console.error(e);process.exitCode=1})
