// Run from the repository root after release.py. No changes to the production RNG.
const series=({rounds,offset,all,match,hz})=>{
   const random=Math.random,control=controller
   const data=[]
   const cap=235*(hz||100)
   try{
    soundOn=false
    controller=()=> 'ai'
    for(const [pilot,enemy] of (all?[[0,1],[2,0],[2,1]]:[[2,0],[2,1]])){
     if(match&&match!==String(pilot)+enemy)continue
     const wins=[0,0],loss=[0,0],attacks={},damageBy={},received={},kills=[0,0]
     let volleyDodges=0,duration=0,draws=0,parries=0,clashes=0,grabs=0,finishes=0,slips=0
     for(let i=0;i<rounds;i++){
      let seed=(offset+(all?Math.floor(i/2):i)+1)*79
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
      pick=i%2?enemy:pilot;rival=i%2?pilot:enemy
      start(false);state='play'
      const t=pick===pilot?P:E,o=t===P?E:P
      if(t.id!==pilot||t.cost!==rules.match.cost[pilot]||o.id!==enemy||bots.length!==2)throw Error('wrong roster')
      for(let tick=0;tick<cap&&state==='play';tick++){
       const prior=t.hp,epoch=t.epoch,hp=o.hp,serial=t.serial,guard=t.guard,available=t.pools.siege?.n,locked=!!clash,grip=!!grapple
       if(hz)advancePlay(1/hz)
       else simulate(.01)
       if(epoch!==t.epoch&&t.step&&o.drones?.some(d=>d.mode==='volley'&&d.age<rules.comboShot.first))volleyDodges++
       if(!locked&&clash)clashes++
       if(!grip&&grapple)grabs++
       if(grip&&!grapple&&o.reaction==='skid')slips++
       if(o.hp<hp&&o.lastHit==='日冕终结')finishes++
       if(Object.values(t.pools).some(p=>p.n<0||p.n>p.max)||!Number.isFinite(t.p.x+o.p.x+t.energy+o.energy)||t.energy<0||t.gauge!==0)throw Error('resources')
       if(serial<t.serial){
        const key=(t.attack||t.cast)?.key
        if(key)attacks[key]=(attacks[key]||0)+1
       }
       if(guard&&!t.guard&&!available&&t.pools.siege?.n&&t.hp)parries++
       if(t.hp<prior)received[t.lastHit]=(received[t.lastHit]||0)+prior-t.hp
       if(o.hp<hp)damageBy[o.lastHit]=(damageBy[o.lastHit]||0)+hp-o.hp
      }
      if(state!=='finish')throw Error('unfinished match')
      const diff=scoreOf(t)-scoreOf(o)
      if(diff>0)wins[i%2]++
      else if(diff<0)loss[i%2]++
      else draws++
      duration+=matchAge
      kills[0]+=(6000-t.budget)/t.cost;kills[1]+=(6000-o.budget)/o.cost
     }
     data.push({pilot,enemy,rounds,offset,hz,volleyDodges,clashes,grabs,finishes,slips,wins,loss,draws,duration:duration/rounds,kills,attacks,damageBy,received,parries})
    }
   }finally{controller=control;Math.random=random;menu(0)}
   return data
  }
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')

async function sample(){
 const settings={rounds:Number(process.argv[2]||48),offset:Number(process.argv[3]||0),all:process.argv[4]==="paired",match:process.argv[5]==="--node"?process.argv[6]:null,hz:Number(process.argv[7]||0)}
 assert.ok(Number.isSafeInteger(settings.rounds)&&settings.rounds>0)
 assert.ok([0,30,60,90,120].includes(settings.hz))
 if(settings.match==='all')settings.match=null
 if(process.argv.includes('--node')){
  const data=require('./headless.cjs')(series,settings)
  check(data)
  return
 }
 const {chromium}=require('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,
  args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:844,height:390}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(pathToFileURL(resolve('index.html')).href)
  const result=await page.evaluate(series,settings)
  assert.deepEqual(errors,[])
  check(result)
 }finally{await browser.close()}
}
function check(result){
  assert.ok(result.length)
  console.log(JSON.stringify(result))
  for(const row of result){
   assert.ok(row.wins[0]+row.wins[1]>0&&row.loss[0]+row.loss[1]>0)
   if(row.pilot===2)assert.ok(row.attacks.gun&&row.attacks.siege&&row.grabs&&row.finishes)
  }
}
sample().catch(e=>{console.error(e);process.exitCode=1})
