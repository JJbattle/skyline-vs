// Physical holds and the buffered commands they produce have separate lifetimes.
let keys=new Set(),joy={x:0,z:0},stickId=null,lastTap={},stickDir=''
const holds=new Map(),stick=$('stick'),nub=$('nub')
const buttons=$('buttons')
const slots=[...buttons.querySelectorAll('[data-hit]')]
function highlightTargets(){
 const active=new Set()
 for(const h of holds.values()){
  if(!h.target)continue
  const k=h.candidate,melee=k==='i'||k==='o'
  // A mapped slot stays identifiable even while its weapon is cooling down.
  const selected=!h.chord&&!h.blocked&&k!==h.k&&(!melee||!!P.spec.moves[P.spec.slots[k]])
  h.face.classList.toggle('melee-target',melee&&selected)
  if(selected)active.add(k)
 }
 for(const el of buttons.querySelectorAll('[data-zone],[data-hit]')){
  const k=el.dataset.zone||el.dataset.hit,on=active.has(k)
  el.classList.toggle('focus',on)
  if(el.dataset.zone)$('slot-'+k)?.classList.toggle('focus',on)
 }
}
function returnButton(h){
 if(!h.target)return
 h.target.classList.remove('dragging')
 h.face.classList.remove('held','melee-target')
 h.face.style.removeProperty('transform')
 h.face.style.removeProperty('--charge')
 highlightTargets()
 if(h.target.hasPointerCapture(h.id))h.target.releasePointerCapture(h.id)
}
// An interrupted gesture can lose both pointerup and lostpointercapture.
// Reconcile before accepting a new press and before queued commands execute.
// Never synthesize a release: that could fire a charged weapon.
function clearStick(cancel=false){
 const id=stickId
 if(id===null)return
 stickId=null
 if(grapple)grapple.angle=null
 if(cancel&&stickDir)delete lastTap[stickDir]
 joy={x:0,z:0};stickDir='';nub.style.transform=''
 if(stick.hasPointerCapture(id))stick.releasePointerCapture(id)
}
function cancelLostDrags(){
 if(stickId!==null&&!stick.hasPointerCapture(stickId))clearStick(true)
 for(const [id,h] of holds){
  if(h.target&&!h.target.hasPointerCapture(id))finishHold(id,true)
 }
}
function clearWeaponInputs(){
 if(P?.pending)discardInputs(P,'reset')
 for(const [id,h] of holds){
  holds.delete(id)
  returnButton(h)
 }
}
function resetInput(){
 if(grapple)grapple.angle=null
 clearStick(true)
 for(const b of bots)if(b.pending)discardInputs(b,'reset')
 keys.clear();lastTap={};clearWeaponInputs()
}
function axes(){
 let x=joy.x+keys.has('d')-keys.has('a'),z=joy.z+keys.has('w')-keys.has('s'),m=Math.max(1,Math.hypot(x,z))
 return {x:x/m,z:z/m}
}
function queue(k,dir=axes(),source='key'){
 if(P&&playerActive())submit(P,k,dir,source)
}
// Use event time for physical gestures, even if a slow frame delays dispatch.
function eventTime(e){
 return e.timeStamp>1e12?e.timeStamp-performance.timeOrigin:e.timeStamp
}
function gesture(h,type,now){
 trace(P,{type,k:h.k,zone:h.zone,source:h.id,heldMs:Math.max(0,now-h.start),charge:charge(h,now),...axes()})
}
function direction(k,now){
 if(grapple?.t===P&&stickId===null){
  const {x,z}=axes()
  turnStick(x,z);return
 }
 if(tapped(k,now))queue('step')
}
function tapped(k,now){
 const double=now-lastTap[k]<rules.input.tap
 lastTap[k]=double?-1000:now
 return double
}
function hold(id,k,target,now=performance.now()){
 const h={id,k,target,start:now,dir:axes(),zone:k,candidate:k,entered:now,used:false,repeat:now+rules.orbit.podInterval*1000}
 if(target){
  h.face=target.querySelector('button')
  h.face.classList.add('held')
 }
 holds.set(id,h);gesture(h,'press',now)
 if(k==='space'){
  if(P.reaction){h.recover=true;queue('recover',axes(),id)}
  else if(tapped(k,now))queue('shift',axes(),id)
 }
 if(k==='u'&&P.form==='sword')h.swordAt=now
}
function swordCharge(h,now=performance.now()){
 if(clash?.intro)now=clash.holdAt
 return h.swordAt==null?0:clamp((now-h.swordAt)/1000/rules.comboShot.sweepCharge,0,1)
}
function releaseSword(h,now){
 if(swordCharge(h,now)>=1&&!h.blocked)queue('sweep',axes(),h.id)
 h.swordAt=null
}
function charge(h,now=performance.now()){
 if(clash?.intro)now=clash.holdAt
 const seconds=P?.spec.charge[h.k]
 return seconds&&!h.chord?clamp((now-h.start)/(1000*seconds),0,1):0
}
function chargeLevel(k){
 let result=0
 for(const h of holds.values())if(h.k===k)result=Math.max(result,charge(h))
 return result
}
function enterZone(h,zone,now){
 if(zone===h.zone||h.chord||h.blocked)return
 if(h.zone==='u'&&h.swordAt!=null)releaseSword(h,now)
 if(h.zone)gesture(h,'leave',now)
 h.zone=zone
 if(zone)gesture(h,'enter',now)
 if(!zone||zone===h.k)return
 h.used=true
 if(zone==='u'&&P.form==='sword')h.swordAt=now
 h.repeat=now+rules.orbit.podInterval*1000
 queue(zone==='space'?'shift':zone,axes(),h.id)
}
function finishHold(id,cancel=false,now=performance.now()){
 const h=holds.get(id)
 if(!h)return
 if(cancel||clash?.intro||state!=='play'||h.blocked){
  holds.delete(id);returnButton(h)
  gesture(h,'cancel',now)
  for(let i=P.pending.length-1;i>=0;i--){
   const cmd=P.pending[i]
   if(cmd.source===id){resolveInput(cmd,'cancelled',P);P.pending.splice(i,1)}
  }
  return
 }
 enterZone(h,h.candidate,now)
 if(charge(h,now)<1)releaseSword(h,now)
 holds.delete(id);returnButton(h)
 gesture(h,'release',now)
 if(h.chord||h.k==='space'||h.k==='u')return
 if(charge(h,now)>=1)queue(h.k==='j'?'c':'v',axes(),id)
 else if(!h.used)queue(h.k,h.dir,id)
}
function press(k,now=performance.now()){
 if(keys.has(k)||!playerActive())return
 keys.add(k)
 if(['a','d','w','s'].includes(k))direction(k,now)
 else if(['j','k','space','u'].includes(k)){
  hold(k,k,null,now)
  if(k==='u')queue('u',axes(),k)
 }else if(['shift','i','l','o'].includes(k))queue(k)
}
function release(k,now=performance.now()){
 keys.delete(k)
 finishHold(k,false,now)
}
function controls(){
 const now=performance.now()
 let up=false
 for(const h of holds.values()){
  if(h.blocked)continue
  if(h.candidate!==h.zone&&now-h.entered>=rules.input.primary)enterZone(h,h.candidate,now)
  if(h.k==='space'&&!h.recover)up=true
  if(h.zone==='u'&&h.candidate==='u'&&P.id===1&&h.k!=='j'&&!holds.has('j')&&now>=h.repeat&&!P.podWait){
   if(!P.pending.some(e=>e.k==='u'))queue('u',axes(),h.id)
   h.repeat=now+rules.orbit.podInterval*1000
  }
 }
 return {...axes(),up}
}
const keyCode=e=>({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',' ':'space'})[e.key.toLowerCase()]||e.key.toLowerCase()
onkeydown=e=>{
 let k=keyCode(e)
 if(k==='space'||k==='enter')e.preventDefault()
 if(e.repeat)return
 if(k==='escape')pause()
 else if($('manual'))return
 else if(state==='menu'&&['a','d'].includes(k))menu((pick+(k==='d'?1:2))%3)
 else if(k==='enter'){if(state==='menu'||state==='end')start(false);else if(state==='pause')pause()}
 else press(k,eventTime(e))
}
onkeyup=e=>release(keyCode(e),eventTime(e))
function joystick(e){
 if(stickId!==e.pointerId)return
 let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=r.top+r.height/2-e.clientY,dist=Math.hypot(x,z),lim=r.width*.32
 let scale=Math.min(1,lim/Math.max(dist,.001))
 nub.style.transform='translate('+x*scale+'px,'+(-z*scale)+'px)'
 joy=dist<lim*.22?{x:0,z:0}:{x:x*scale/lim,z:z*scale/lim}
 if(grapple?.t===P){turnStick(joy.x,joy.z);return}
 let dir=dist<lim*.65?'':Math.abs(x)>Math.abs(z)?x>0?'d':'a':z>0?'w':'s'
 if(dir&&(!stickDir||dir==='w'&&stickDir==='s'))direction(dir,eventTime(e))
 stickDir=dir
}
stick.onpointerdown=e=>{
 cancelLostDrags()
 if(!playerActive()||stickId!==null)return
 try{stick.setPointerCapture(e.pointerId)}catch{return}
 if(!stick.hasPointerCapture(e.pointerId))return
 stickId=e.pointerId;joystick(e)
}
stick.onpointermove=e=>{
 if(e.pointerId===stickId&&e.buttons===0)clearStick(true)
 else joystick(e)
}
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
 if(e.pointerId!==stickId)return
 if(e.type==='lostpointercapture'&&stick.hasPointerCapture(stickId))return
 clearStick(e.type!=='pointerup')
}
// Both brackets use this rounded outline. Project the whole disc onto the
// inset outline, so going past a corner still allows sliding along its arc.
const corner=104,outerRadius=99,arcHeight=300
function buttonCenter(x,y,radius,pad){
 const scale=pad.height/arcHeight,c=corner*scale
 const cx=clamp(x,pad.left+c,pad.right-c),cy=clamp(y,pad.top+c,pad.bottom-c)
 const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy)
 const limit=Math.max(0,outerRadius*scale-radius)
 if(d<=limit)return {x,y}
 return {x:cx+dx*limit/d,y:cy+dy*limit/d}
}
// Share path coordinates with the SVG but hit-test entirely in pad space.
// The captured pointer, moving disc and any HUD overlays cannot mask a target.
const arcTest=document.createElement('canvas').getContext('2d')
const arcPaths=[]
function targetAt(x,y,pad){
 const scale=arcHeight/pad.height
 const u=Math.min(x-pad.left,pad.right-x)*scale,v=(y-pad.top)*scale
 if(u<=corner){
  const left=x<pad.left+pad.width/2
  for(const {path,keys} of arcPaths){
   if(arcTest.isPointInPath(path,u,v))return keys[left?0:1]
  }
 }
 for(const slot of slots){
  const r=slot.getBoundingClientRect()
  if(Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)<=r.width/2)return slot.dataset.hit
 }
 return ''
}
function drag(e){
 const h=holds.get(e.pointerId)
 if(clash?.intro||!h?.target||h.k==='space')return
 // The capture slot and its hit area never move. Retain the initial grab
 // offset, even when the thumb starts off-center or the layout changes.
 const home=h.target.getBoundingClientRect()
 const cx=home.left+home.width/2,cy=home.top+home.height/2
 const pad=buttons.getBoundingClientRect()
 const {x,y}=buttonCenter(e.clientX-h.grabX*home.width,e.clientY-h.grabY*home.height,home.width/2,pad)
 const zone=targetAt(x,y,pad)
 // Percentages keep the disc inside the brackets on a landscape resize.
 h.face.style.transform='translate3d('+100*(x-cx)/home.width+'%,'+100*(y-cy)/home.height+'%,0)'
 if(Math.hypot(x-cx,y-cy)>rules.input.slop){
  h.target.classList.add('dragging')
  if(zone!==h.k)h.used=true
 }
 const now=eventTime(e)
 if(zone!==h.candidate){
  // Only crossing the other primary needs a deliberate stop. Commit arcs
  // and Dash on the input event itself, including rapid leave and re-entry.
  // A delayed move out of a primary is not proof the thumb stopped there.
  h.entered=performance.now();h.candidate=zone;h.x=x;h.y=y
  const crossing=zone!==h.k&&(zone==='j'||zone==='k')
  enterZone(h,crossing?'':zone,now)
  highlightTargets()
 }else if(zone!==h.zone&&Math.hypot(x-h.x,y-h.y)>rules.input.settlePx){
  // Track small steps from the last dwell anchor, independently of drag initiation.
  h.entered=performance.now();h.x=x;h.y=y
 }
}
slots.forEach(slot=>{
 const k=slot.dataset.hit
 slot.onpointerdown=e=>{
  cancelLostDrags()
  if(!playerActive()||[...holds.values()].some(h=>h.k===k))return
  const home=slot.getBoundingClientRect()
  slot.setPointerCapture(e.pointerId)
  hold(e.pointerId,k,slot,eventTime(e))
  const h=holds.get(e.pointerId)
  h.grabX=(e.clientX-home.left)/home.width-.5
  h.grabY=(e.clientY-home.top)/home.height-.5
 }
 slot.onpointermove=drag
 slot.onlostpointercapture=slot.onpointercancel=slot.onpointerup=e=>{
  if(e.type==='lostpointercapture'&&e.target!==slot)return
  if(holds.get(e.pointerId)?.target!==slot)return
  if(e.type==='pointerup'){
   try{drag(e)}
   finally{finishHold(e.pointerId,false,eventTime(e))}
  }else finishHold(e.pointerId,true,eventTime(e))
 }
})
// An uncaptured pointer can end outside its original slot. Only cancel
// this pointer; the other thumb may still be steering or charging.
for(const type of ['pointerup','pointercancel']){
 window.addEventListener(type,e=>{
  if(stickId===e.pointerId&&!stick.contains(e.target))clearStick(true)
  const h=holds.get(e.pointerId)
  if(h?.target&&!h.target.contains(e.target))finishHold(e.pointerId,true,eventTime(e))
 },true)
}
// WebKit otherwise takes over a long press, a pinch or the second tap.
for(const type of ['touchstart','touchmove','gesturestart']){
 touch.addEventListener(type,e=>{if(e.cancelable)e.preventDefault()},{passive:false})
}
document.oncontextmenu=e=>e.target.closest('.sheet')!=null
// Mirrored paths drive hit testing, resource fills and highlights.
for(const [keys,d,y,text] of [
 [['i','o'],`M${corner} 5 A${outerRadius} ${outerRadius} 0 0 0 5 ${corner} L5 147 C21 178 72 165 74 142 Q73 71 104 31 Z`,87,'格'],
 [['u','l'],`M5 152 C21 183 72 170 74 147 Q73 229 104 269 L104 295 A${outerRadius} ${outerRadius} 0 0 1 5 ${arcHeight-corner} Z`,223,'射']
])arcPaths.push({keys,d,y,text,path:new Path2D(d)})
for(const [index,side] of ['left','right'].entries()){
 const parts=arcPaths.map(a=>[a.keys[index],a.d,46,a.y,a.text])
 buttons.insertAdjacentHTML('beforeend',`<svg class="arc ${side}" viewBox="0 0 ${corner} ${arcHeight}" preserveAspectRatio="none" aria-hidden="true">
 ${parts.map(([k,path,x,y,text],i)=>`<path d="${path}" id="zone-${k}" data-zone="${k}"/>
 <clipPath id="clip-${k}"><rect width="${corner}" height="165" y="300" id="fill-${k}"/></clipPath>
 <use href="#zone-${k}" clip-path="url(#clip-${k})" style="--tint:${i?'#009cab':'#dc632d'}"/>
 <text x="${x}" y="${y}">${text}${side==='left'?'Ⅰ':'Ⅱ'}</text>`).join('')}</svg>`)
}
