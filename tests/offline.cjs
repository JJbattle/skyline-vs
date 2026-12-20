const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
 assert(await p.evaluate(()=>R.info.render.triangles>0&&!R.getContext().isContextLost()))
 const tests=await p.evaluate('('+fs.readFileSync('tests/combat.js','utf8')+')()');console.log('passed',tests.length)
 const cdp=await p.context().newCDPSession(p)
 const ev=async(kind,sel)=>{
 let a=[]
 if(sel){let box=await p.locator(sel).boundingBox();a=[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]}
 await cdp.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints:a})
 }
 const tick=n=>p.evaluate(n=>{while(n--)simulate(.01);drawBattle(.01)},n)
 // Step combat deterministically while leaving the real touch clock running.
 await p.evaluate(()=>{window.requestAnimationFrame=()=>0;soundOn=false;pick=0;start(true)})
 await p.waitForTimeout(300)
 await ev('Start','[data-k=j]');await p.waitForTimeout(2050);await ev('End');await tick(160)
 assert.equal(await p.evaluate(()=>P.form),'core')
 await ev('Start','[data-k=k]');await ev('Move','#zone-o');await ev('End');await tick(170)
 assert.equal(await p.evaluate(()=>P.form),'sword')
 await p.evaluate(()=>{E.p.set(0,0,-5);P.p.set(0,0,5);E.hp=600})
 await ev('Start','[data-k=k]');await ev('Move','#zone-u');await tick(73);await p.waitForTimeout(750);await ev('End');await tick(35)
 console.log(await p.evaluate(()=>[P.attack?.key,E.reaction,P.form,E.sum]))
 assert(await p.evaluate(()=>P.attack?.key==='sweep'&&E.reaction==='bound'))
 await tick(20);assert(await p.evaluate(()=>E.forced))
 for(const id of [0,1]){
  await p.evaluate(id=>{pick=id;start(true);if(!id)changeForm(P,'sword')},id)
  await ev('Start','[data-k=k]');await ev('Move','#zone-o');await ev('End');await tick(5);assert(await p.evaluate(()=>P.guard>0))
 }
 for(const seed of [false,true]){
  await p.evaluate(seed=>{pick=1;start(true);if(seed)P.gauge=50},seed)
  if(seed){await ev('Start','[data-k=k]');await ev('Move','#zone-l');await ev('End');await tick(3)}
  await ev('Start','[data-k=j]');await ev('Move','#zone-u');await tick(151);await p.waitForTimeout(1510);await ev('End');await tick(3)
  assert.equal(await p.evaluate(()=>P.cast?.key),seed?'full':'link')
  await tick(85);console.log(await p.evaluate(()=>[E.hits,E.sum,E.lastHit]));assert(await p.evaluate(()=>E.forced))
 }
 await p.evaluate(()=>{pick=0;start(false);countdown=0;state='play';E.hp=0})
 await tick(1);assert(await p.evaluate(()=>E.budget===3000&&E.respawn>0))
 await tick(165);assert(await p.evaluate(()=>E.hp===600&&E.inv>0))
 await p.evaluate(()=>{pause();pause();menu()})
 console.log('touch/respawn OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})