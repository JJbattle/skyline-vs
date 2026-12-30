const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
 assert(await p.evaluate(()=>R.info.render.triangles>0&&!R.getContext().isContextLost()))
 const cdp=await p.context().newCDPSession(p)
 const touch=(kind,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints})
 const tick=n=>p.evaluate(n=>{while(n--)simulate(.01);drawBattle(.01)},n)
 await p.evaluate(()=>{soundOn=false;menu(0);start(true)})
 const r=await p.locator('#stick').boundingBox()
 const right={id:1,x:r.x+r.width*.81,y:r.y+r.height*.5},left={...right,x:r.x+r.width*.19}
 const b=await p.locator('[data-k=j]').boundingBox(),shot={id:2,x:b.x+b.width/2,y:b.y+b.height/2}
 const neutral=()=>p.evaluate(()=>stickId===null&&!stickDir&&!joy.x&&!joy.z&&!nub.style.transform)
 const drop=()=>p.evaluate(()=>{
  const id=stickId
  for(const type of ['pointerup','lostpointercapture']){
   const miss=e=>{
    if(e.pointerId!==id)return
    e.stopImmediatePropagation()
    window.removeEventListener(type,miss,true)
   }
   window.addEventListener(type,miss,true)
  }
 })
 await touch('Start',right)
 await tick(4)
 assert(await p.evaluate(()=>joy.x>.9&&P.strafe>.9))
 await drop();await touch('End');await tick(2)
 console.log('lost end',await p.evaluate(()=>[stickId,joy,nub.style.transform,P.strafe]))
 assert(await neutral(),'stale movement after lost up and capture')
 await touch('Start',left);await tick(2)
 assert(await p.evaluate(()=>joy.x<-.9&&P.strafe<-.9))
 await touch('Cancel');await tick(2);assert(await neutral())
 await touch('Start',right);await touch('Start',right,shot)
 await tick(12);assert(await p.evaluate(()=>holds.size===1&&joy.x>.9))
 await p.evaluate(()=>stick.releasePointerCapture(stickId))
 await tick(2)
 assert(await neutral())
 assert(await p.evaluate(()=>holds.size===1&&!P.cast),'unrelated hold cleared')
 await touch('End');await tick(15)
 assert(await p.evaluate(()=>!holds.size&&P.pools.br.n===9))
 await touch('Start',right);await drop();await touch('End')
 await touch('Start',left);await tick(2)
 assert(await p.evaluate(()=>joy.x<-.9),'repress before next frame')
 await p.keyboard.press('Escape')
 assert(await neutral());await touch('End');await p.keyboard.press('Escape')
 console.log('stick loss, next press, cancel, charge isolation and pause OK')
 const meet=async()=>{
  await p.evaluate(()=>{start(true);matchAge=3;drawBattle(.02)})
  const k=await p.locator('[data-k=k]').boundingBox()
  await touch('Start',{id:3,x:k.x+k.width/2,y:k.y+k.height/2});await touch('End')
  await p.evaluate(()=>submit(E,'k'));await tick(21)
  assert(await p.evaluate(()=>clash?.intro===1&&P.hp===600&&E.hp===600))
 }
 const pad=await p.locator('[data-k=space]').boundingBox()
 const boost={id:5,x:pad.x+pad.width/2,y:pad.y+pad.height/2}
 // SwiftShader may take longer than the double-tap window to dispatch a
 // single event. Keep the physical timestamps independent of render speed.
 const twice=async gap=>{
  const start=Date.now()/1000
  for(const dt of [0,gap]){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[boost],timestamp:start+dt})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:start+dt+.04})
  }
 }
 const snapshot=async label=>{
  const size=await p.evaluate(()=>{
   campusFrame(age,P.p);R.render(S,C)
   return bots.map(b=>center(b).distanceTo(C.position))
  })
  if(process.env.SKY_SHOTS)await p.screenshot({path:'../'+label+'.png'})
  return size
 }
 await p.evaluate(()=>{start(true);submit(P,'k')})
 await tick(21)
 assert(await p.evaluate(()=>$('feedback').textContent.includes('续招')&&$('lock').classList.contains('follow')))
 await tick(41)
 assert(await p.evaluate(()=>$('feedback').textContent.includes('可被反击')&&!$('lock').classList.contains('follow')))
 await meet()
 const wide=await snapshot('contact')
 await twice(.15);await tick(68)
 const close=await snapshot('close')
 assert(close.every((d,i)=>d<wide[i]*.8),'camera did not move closer')
 assert(await p.evaluate(()=>clash?.intro>.31&&!holds.size&&!P.pending.length&&$('callout').textContent.includes('拼刀')))
 await p.keyboard.press('Escape')
 assert(await p.evaluate(()=>state==='pause'&&clash.intro>.31))
 await p.keyboard.press('Escape');await tick(32)
 assert(await p.evaluate(()=>!clash.intro&&!clash.age&&$('callout').textContent.includes('可操作')))
 await snapshot('ready')
 await twice(.32);await tick(1)
 assert(await p.evaluate(()=>clash&&!P.pending.length),'late taps must not escape')
 await p.waitForTimeout(650)
 await twice(.15);await tick(1)
 assert(await p.evaluate(()=>!clash&&P.reaction==='recoil'&&P.hp===600&&E.hp===600),'escape')
 await p.evaluate(()=>{for(let i=0;i<40;i++){simulate(.01);drawBattle(.01)}})
 assert(await p.evaluate(()=>!contactLight.visible&&clashZoom<.1&&$('lock').style.visibility==='visible'))
 await meet();await tick(100)
 await touch('Start',shot);await p.waitForTimeout(2050);await tick(205)
 await touch('End');await tick(1)
 assert(await p.evaluate(()=>!clash&&P.form==='core'&&E.hp===495),'clash counter')
 console.log('real melee release, clash, camera, pause, boost exit and counter OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
