const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
 assert(await p.evaluate(()=>R.info.render.triangles>0&&!R.getContext().isContextLost()))
 const tests=await p.evaluate('('+fs.readFileSync('tests/combat.js','utf8')+')()');console.log('passed',tests.length)
 console.log(await p.evaluate('('+fs.readFileSync('tests/cinder.js','utf8')+')()'))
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
 const checkReady=async label=>{
  const result=await p.evaluate(()=>{
   drawHud()
   const rows=[...document.querySelectorAll('.slot[data-charge=full]')]
   return [rows.map(r=>r.querySelector('span').textContent).join(' · '),
    $('lock').lastElementChild.dataset.ready||'',
    rows.every(r=>r.scrollWidth<=r.clientWidth+1&&r.querySelector('strong').textContent&&
     getComputedStyle(r.querySelector('span'),':after').content.includes('已满'))]
  })
  assert.deepStrictEqual(result,[label,label?label+' 已满':'',true])
 }
 const drag=async zone=>{
  await ev('Start','[data-k=k]');await ev('Move','#zone-'+zone);await ev('End');await tick(3)
 }
 const tap=async key=>{await ev('Start','[data-k='+key+']');await ev('End');await tick(1)}
 await p.evaluate(()=>menu(0))
 await p.tap('#study');await p.tap('#rival');await p.tap('#practice')
 assert(await p.evaluate(()=>P.id===2&&E.id===1&&!study))
 for(const [zone,key] of [['o','parry'],['u','wings'],['l','siege'],['i','grab']]){
  await p.evaluate(()=>start(true))
  await drag(zone)
  assert.equal(await p.evaluate(()=>P.guard?'parry':(P.attack||P.cast)?.key),key)
 }
 await tick(84)
 assert(await p.evaluate(()=>grapple?.b===P))
 await tap('k');await tick(46);await tap('j')
 assert(await p.evaluate(()=>grapple.count===2&&P.pools.gun.n===6))
 await ev('Start','[data-k=j]');await p.waitForTimeout(1850);await tick(185);await checkReady('终结');await ev('End');await tick(1)
 assert(await p.evaluate(()=>!grapple&&E.forced&&E.lastHit==='日冕终结'))
 await p.evaluate(()=>start(true))
 await ev('Start','[data-k=j]');await p.waitForTimeout(1850);await checkReady('日冕');await ev('End');await tick(100)
 assert(await p.evaluate(()=>P.cast?.key==='sun'&&E.hits>6))
 await p.tap('#leave');await p.locator('.pick').nth(1).tap();await p.tap('#rival');await p.tap('#practice')
 assert(await p.evaluate(()=>P.id===1&&E.id===2))
 await p.evaluate(()=>submit(E,'i'));await tick(70)
 const r=await p.locator('#stick').boundingBox()
 const circle=async (type,angle)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:[{id:1,x:r.x+r.width*(.5+.32*Math.cos(angle)),y:r.y+r.height*(.5+.32*Math.sin(angle))}]})
 await circle('Start',0)
 for(let i=1;i<=13;i++)await circle('Move',i*Math.PI/6)
 await tick(1)
 assert(await p.evaluate(()=>grapple.turns===1&&grapple.left>3.5&&grapple.left<4))
 await ev('End')
 await p.keyboard.press('Escape')
 assert(await p.evaluate(()=>state==='pause'&&!holds.size&&stickId===null&&grapple.angle===null))
 await p.keyboard.press('Escape')
 await tick(390);assert(await p.evaluate(()=>P.reaction==='skid'&&!grapple))
 await tick(104);assert(await p.evaluate(()=>!P.reaction))
 await p.evaluate(()=>menu(0))
 for(const [form,zone,key] of [['force','o','flank'],['sword','i','lift'],['blast','o','barrage'],['core','i','force']]){
  await p.evaluate(form=>{start(true);changeForm(P,form)},form)
  await drag(zone)
  assert.equal(await p.evaluate(()=>P.recall?.form||(P.attack||P.cast)?.key),key)
 }
 await p.evaluate(()=>menu(0))
 await p.evaluate(()=>start(true));await drag('i');await tick(105)
 assert(await p.evaluate(()=>P.outDisc&&!P.attack))
 await tick(5);assert(await p.evaluate(()=>P.attack?.returnThrust))
 await p.evaluate(()=>start(true));await drag('i');await tick(66);await tap('k')
 assert(await p.evaluate(()=>P.attack?.key==='front'&&!P.attack.returnThrust))
 await tick(57);assert(await p.evaluate(()=>P.serial===2&&!P.attack))
 console.log('Touch automatic disc recall and early melee passed')
 console.log('Tuttle touch, four corners, held hits, normal and held laser, stick rotation, pause and escape passed')
 for(const id of [0,1]){
  await p.evaluate(id=>{pick=id;start(true);E.p.z=-35},id)
  const slash=async()=>{await ev('Start','[data-k=k]');await ev('End')}
  await slash();await tick(30);await slash();await tick(3)
  assert(await p.evaluate(()=>P.serial===1&&P.attack.whiffEnd&&Math.abs(P.energy-P.maxBP+12)<1e-6))
  await tick(35);await p.evaluate(()=>{start(true);P.energy=0;P.lockBP=1;E.p.z=.8})
  await slash();await tick(24)
  assert(await p.evaluate(()=>P.attack.connected&&E.hp<600&&P.p.z===5))
 }
 console.log('touch melee OK')
 await p.evaluate(()=>{pick=0;start(true)})
 // Simulate a system overlay intercepting the pointer end while dragging to special melee II.
 const shot='[data-k=j]',zone='#zone-o'
 const home=async()=>p.evaluate(()=>{
  const s=document.querySelector('[data-hit=j]'),b=s.querySelector('button')
  const a=s.getBoundingClientRect(),r=b.getBoundingClientRect()
  return ![...holds.values()].some(h=>h.k==='j')&&!s.classList.contains('dragging')&&
   !b.classList.contains('held')&&!b.style.transform&&!$('zone-o').classList.contains('focus')&&
   Math.abs(a.x-r.x)<1&&Math.abs(a.y-r.y)<1
 })
 for(const form of ['force','sword','blast','orbit','core']){
  await p.evaluate(form=>{pick=+(form==='orbit');start(true);if(form==='sword'||form==='blast')changeForm(P,form);if(form==='core')detachPack(P,new V(0,0,-1))},form)
  await ev('Start',shot);await ev('Move',zone);await tick(2)
  assert(await p.evaluate(()=>[...holds.values()].some(h=>h.k==='j'&&h.zone==='o')))
  await ev('End');await tick(2);assert(await home(),form+' normal up')
 }
 await p.evaluate(()=>{pick=1;start(true)})
 await ev('Start',shot);await ev('Move',zone)
 const dropEnd=async(age=0)=>p.evaluate(age=>{
  const h=[...holds.values()].find(x=>x.k==='j')
  h.start-=age
  for(const type of ['pointerup','lostpointercapture'])window.addEventListener(type,e=>{
   if(e.pointerId===h.id)e.stopImmediatePropagation()
  },{capture:true,once:true})
 },age)
 await dropEnd()
 await ev('End');await tick(3)
 assert(await home(),'missed end left shoot at special melee II')
 assert(await p.evaluate(()=>!P.guard&&!P.pending.length),'stale guard fired')
 await ev('Start',shot);await ev('End');await tick(15)
 assert(await p.evaluate(()=>P.pools.br.n===9),'shoot disabled after interrupted drag')
 // A lost end after guard has started must not fire CS or undo guard.
 await p.evaluate(()=>start(true))
 await ev('Start',shot);await ev('Move',zone);await tick(2)
 await dropEnd(2000)
 await ev('End');await tick(3)
 assert(await home())
 assert(await p.evaluate(()=>P.guard>0&&!P.history.some(x=>x.type==='command'&&x.k==='c')))
 await checkReady('')
 console.log('shoot return, lost end and next shot OK')
 // Drag one finger into sword U. Keep the shot partially charged, then
 // complete both clocks. Only move the timestamps after real touch events.
 for(const [width,height] of [[568,320],[844,390]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>{pick=0;start(true);changeForm(P,'sword');drawHud()})
  await ev('Start',shot);await ev('Move','#zone-u')
  assert(await p.evaluate(()=>{
   const h=[...holds.values()][0]
   if(h.zone!=='u'||h.swordAt==null)return false
   h.start=performance.now()-1200;h.swordAt=h.start+300
   drawHud()
   const row=$('slot-j')
   return row.dataset.charge==='building'&&parseFloat(row.style.getPropertyValue('--progress'))>=60&&
    $('weapon-j').textContent==='分离'&&$('ammo-j').textContent==='60/60'&&!$('reload').textContent
  }))
  await checkReady('断界')
  await p.evaluate(()=>{for(const h of holds.values())h.start-=1000})
  await checkReady('分离 · 断界')
  await ev('Cancel');await p.waitForFunction(()=>!holds.size,null,{polling:10})
  await checkReady('')
  assert(await p.evaluate(()=>!document.querySelector('.slot[data-charge]')&&$('weapon-u').textContent===P.spec.moves.twin.name))
  await p.evaluate(()=>{start(true);changeForm(P,'blast')})
  await p.keyboard.down('j');await p.keyboard.down('k')
  await p.evaluate(()=>{for(const h of holds.values())h.start-=2100})
  await checkReady('分离 · 照射')
  await p.keyboard.up('k');await checkReady('分离')
  await p.keyboard.up('j');await checkReady('')
 }
 console.log('Weapon charges, dual readiness, independent release and cancel OK')
 await p.evaluate(()=>{pick=0;start(true)})
 await ev('Start','[data-k=j]');await p.waitForTimeout(2050);await checkReady('分离');await ev('End');await tick(160)
 assert.equal(await p.evaluate(()=>P.form),'core')
 await ev('Start','[data-k=k]');await ev('Move','#zone-o');await ev('End');await tick(170)
 assert.equal(await p.evaluate(()=>P.form),'sword')
 await p.evaluate(()=>{E.p.set(0,0,-5);P.p.set(0,0,5);E.hp=600})
 await ev('Start','[data-k=k]');await ev('Move','#zone-u');await tick(73);await p.waitForTimeout(750);await checkReady('断界');await ev('End');await tick(35)
 console.log(await p.evaluate(()=>[P.attack?.key,E.reaction,P.form,E.sum]))
 assert(await p.evaluate(()=>P.attack?.key==='sweep'&&E.reaction==='bound'))
 await tick(20);assert(await p.evaluate(()=>E.forced))
 await tick(26);assert(await p.evaluate(()=>P.body.rotation.y>2&&E.p.y>4&&E.hits===2))
 for(const id of [0,1]){
  await p.evaluate(id=>{pick=id;start(true);if(!id)changeForm(P,'sword')},id)
  await ev('Start','[data-k=k]');await ev('Move','#zone-o');await ev('End');await tick(5);assert(await p.evaluate(()=>P.guard>0))
 }
 for(const seed of [false,true]){
  await p.evaluate(seed=>{pick=1;start(true);if(seed)P.gauge=50},seed)
  if(seed){await ev('Start','[data-k=k]');await ev('Move','#zone-l');await ev('End');await tick(3)}
  await ev('Start','[data-k=j]');await ev('Move','#zone-u');await tick(151);await p.waitForTimeout(1510);await checkReady(seed?'彩虹炮':'连结');await ev('End');await tick(3)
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