// Offline regression with real keyboard events and touch drags, fixed combat steps.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
async function verify(browser,mobile){
 const page=await browser.newPage({hasTouch:mobile,isMobile:mobile,offline:true,viewport:mobile?{width:568,height:320}:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5000)
 const read=s=>page.evaluate(s)
 const click=s=>mobile?page.tap(s):page.click(s)
 const tick=n=>page.evaluate(n=>{while(n--)simulate(.01);drawHud()},n)
 const cdp=await page.context().newCDPSession(page)
 const send=async(kind,sel,offset=0,timestamp)=>{
  const pts=[]
  if(typeof sel==='object'&&sel)pts.push({id:1,...sel})
  else if(sel){
   const b=await page.locator(sel).boundingBox()
   pts.push({id:1,x:b.x+b.width*(.5+offset),y:b.y+b.height/2})
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints:pts,timestamp})
 }
 const button=k=>'[data-k='+k+']'
 const tap=async(k,n=1)=>{
  if(mobile){
   if('iuol'.includes(k)){
    await send('Start',button('k'));await send('Move','#zone-'+k)
   }else await send('Start',button(k))
   await send('End')
  }else await page.keyboard.press(k)
  await tick(n)
 }
 const hold=async(k,ms,zone)=>{
  if(mobile){
   await send('Start',button(k))
   if(zone)await send('Move','#zone-'+zone)
  }else if(zone==='u'&&k==='k')await page.keyboard.down('u')
  else{
   await page.keyboard.down(k)
   if(zone)await page.keyboard.press(zone)
  }
  await tick(Math.floor(ms/10))
  await page.waitForTimeout(ms)
  await tick(1)
  if(mobile)await send('End')
  else await page.keyboard.up(zone==='u'&&k==='k'?'u':k)
  await tick(60)
 }
 const course=async n=>{
  await click('#lessons')
  assert.equal(await read('state'),'settings')
  await click('[data-course="'+n+'"]')
  assert(await read("controller(P)==='player'&&controller(E)==='dummy'&&lesson.step===0&&!holds.size"))
  if(mobile)assert(await read("!!document.querySelector('.coachTarget')"))
 }
 const result=async (status='passed')=>{
  const snap=await read(`[P.id,lesson.index,lesson.step,lesson.error,$('coach').dataset.status,P.form,P.history.slice(-3).map(c=>[c.k,c.result,c.to]),E.lastHit]`)
  assert.equal(snap[4],status,JSON.stringify(snap))
  if(status==='passed')assert(await read("!$('nextLesson').hidden&&!document.querySelector('.coachTarget')"))
 }
 const double=async key=>{
  if(!mobile){await page.keyboard.press(key);await page.keyboard.press(key)}
  else{
   const now=Date.now()/1000
   for(const t of [now,now+.15]){
    await send('Start',key==='a'?'#stick':button('space'),key==='a'?-.3:0,t)
    await send('End',null,0,t+.04)
   }
  }
  await tick(30)
 }
 await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href)
 await read('soundOn=false;window.requestAnimationFrame=()=>0')
 await page.waitForTimeout(350)
 assert.equal(await read('aiDifficulty'),'medium')
 await click('#difficulty')
 await click('#go')
 assert(await read("state==='ready'&&aiDifficulty==='hard'&&!lesson&&!$('lessons')"))
 await read("start(false);menu(0)")
 assert.equal(await read('aiDifficulty'),'hard')
 await click('#practice')
 await click('#settings')
 await click('[data-option=hard][data-value="0"]')
 await click('[data-option=enemyAI][data-value="1"]')
 await click('[data-option=playerAI][data-value="1"]')
 await click('#apply')
 assert(await read("aiDifficulty==='medium'&&bots.every(b=>controller(b)==='ai')"))
 await course(3)
 await tap('i',130)
 await result('retry') // Automatic pursuit must not count as a manual follow-up.
 await click('#retryLesson')
 await result('active')
 await click('#stopLesson')
 assert(await read("!lesson&&bots.every(b=>controller(b)==='ai')&&!document.querySelector('.coachTarget')"))
 await click('#leave')
 for(let id=0;id<3;id++){
  await page.locator('.pick').nth(id).click()
  await click('#practice')
  await course(0)
  if(mobile){await send('Start','#stick',-.33);await tick(10);await send('End')}
  else{await page.keyboard.down('a');await tick(10);await page.keyboard.up('a')}
  await tap('j',20);await result()
  await click('#nextLesson')
  await double('Shift');await double('a');await result()
  await course(2)
  await tap('k',120);await result('retry')
  await click('#retryLesson')
  for(let i=0;i<(id===1?4:3);i++)await tap('k',34)
  await result()
  await course(3)
  if(id===0){
   await tap('i',17);await tap('k',40);await result()
   await course(4);await tap('j',13);await tap('l',25);await result()
   await course(5);await hold('j',2050);await tap('o',110)
   if(mobile){
    await send('Start','#stick')
    const box=await page.locator('#stick').boundingBox()
    await send('Move',{x:box.x+box.width/2,y:box.y+box.height*.1})
    await tick(56);await send('End')
   }else{await page.keyboard.down('w');await tick(56);await page.keyboard.up('w')}
   await tick(45);await hold('k',780,'u');await result()
   await course(6);await hold('j',2050);await tap('l',110);await hold('k',1950);await result()
  }else if(id===1){
   await tap('u',20);await tap('j',16);await result()
   await course(4);await hold('j',1550,'u');await result()
   await course(5);await tap('l',10);await hold('j',1550);await result()
  }else{
   await tap('j',14);await tap('u',24);await result()
   await course(4);await hold('j',1850);await result()
   await course(5);await tap('i',80);await tap('k',25);await hold('j',1850);await result()
  }
  await page.keyboard.press('Escape')
  assert.equal(await read('state'),'pause')
  await page.keyboard.press('Escape')
  await result()
  await click('#nextLesson')
  assert(await read("training&&!lesson&&!$('coach')&&!P.gauge&&!grapple&&!document.querySelector('.coachTarget')"))
  await click('#leave')
  console.log(mobile?'touch':'keyboard',id,'passed')
 }
 assert.equal(await read('lessonPasses.size'),19)
 await click('#practice');await course(2);await click('#leave');await click('#go')
 assert(await read("aiDifficulty==='medium'&&!training&&!lesson&&!$('coach')&&!document.querySelector('.coachTarget')"))
 assert.deepEqual(errors,[])
 await page.close()
}
async function main(){
 const {chromium}=require('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--in-process-gpu']})
 try{for(const mobile of [true,false])await verify(browser,mobile)}finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports=verify
