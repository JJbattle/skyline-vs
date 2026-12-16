// Physical holds and the buffered commands they produce have separate lifetimes.
let keys=new Set(),joy={x:0,z:0},stickId=null,lastTap={},stickDir=''
const holds=new Map(),stick=$('stick'),nub=$('nub')
function clearWeaponInputs(){
 if(P?.pending)discardInputs(P,'reset')
 for(const [id,h] of holds){
  if(h.target?.hasPointerCapture(id))h.target.releasePointerCapture(id)
 }
 holds.clear()
 touch.querySelectorAll('.held').forEach(n=>n.classList.remove('held'))
}
function resetInput(){
 if(stickId!==null&&stick.hasPointerCapture(stickId))stick.releasePointerCapture(stickId)
 for(const b of bots)if(b.pending)discardInputs(b,'reset')
 keys.clear();lastTap={};stickId=null;joy={x:0,z:0};stickDir='';clearWeaponInputs()
 nub.style.transform=''
}
function axes(){
 let x=joy.x+keys.has('d')-keys.has('a'),z=joy.z+keys.has('w')-keys.has('s'),m=Math.max(1,Math.hypot(x,z))
 return {x:x/m,z:z/m}
}
function queue(k,dir=axes(),source='key'){
 if(P&&!rotationBlocked)submit(P,k,dir,source)
}
// Use event time for physical gestures, even if a slow frame delays dispatch.
function eventTime(e){
 return e.timeStamp>1e12?e.timeStamp-performance.timeOrigin:e.timeStamp
}
function gesture(h,type,now){
 trace(P,{type,k:h.k,zone:h.zone,source:h.id,heldMs:Math.max(0,now-h.start),charge:charge(h,now),...axes()})
}
function direction(k,now){
 if(k==='w'&&now-lastTap.s<rules.input.guard){
  lastTap.s=-1000;queue('guard')
 }else if(tapped(k,now))queue('step')
}
function tapped(k,now){
 const double=now-lastTap[k]<rules.input.tap
 lastTap[k]=double?-1000:now
 return double
}
function hold(id,k,target,now=performance.now()){
 const h={id,k,target,start:now,dir:axes(),zone:k,candidate:k,entered:now,last:0,used:false,repeat:now+rules.orbit.podInterval*1000}
 holds.set(id,h);gesture(h,'press',now)
 if(k==='space'){
  if(P.reaction){h.recover=true;queue('recover',axes(),id)}
  else if(tapped(k,now))queue('shift',axes(),id)
 }
 if(P.id&&['j','k'].includes(k)){
  const other=[...holds.values()].find(a=>a!==h&&a.k===(k==='j'?'k':'j')&&!a.used&&now-a.start<rules.input.chord)
  if(other){h.used=other.used=true;h.chord=other.chord=true;queue('h',axes(),id)}
 }
}
function charge(h,now=performance.now()){
 const seconds=P?.spec.charge[h.k]
 return seconds&&!h.chord?clamp((now-h.start)/(1000*seconds),0,1):0
}
function chargeLevel(k){
 let result=0
 for(const h of holds.values())if(h.k===k)result=Math.max(result,charge(h))
 return result
}
// Crossing a primary button en route to an arc takes less time than a deliberate hold.
function dwell(h){
 const cfg=rules.input
 return h.candidate==='space'?cfg.boost:['k','j'].includes(h.candidate)?cfg.primary:cfg.arc
}
function enterZone(h,zone,now){
 if(zone===h.zone||h.chord)return
 if(h.zone)gesture(h,'leave',now)
 h.zone=zone
 if(zone)gesture(h,'enter',now)
 if(!zone||zone===h.k)return
 h.used=true
 if(h.lastZone===zone&&now-h.last<rules.input.reentry)return
 h.lastZone=zone;h.last=now;h.repeat=now+rules.orbit.podInterval*1000
 queue(zone==='space'?'shift':zone,axes(),h.id)
}
function finishHold(id,cancel=false,now=performance.now()){
 const h=holds.get(id)
 if(!h)return
 holds.delete(id)
 if(cancel){
  gesture(h,'cancel',now)
  for(let i=P.pending.length-1;i>=0;i--){
   const cmd=P.pending[i]
   if(cmd.source===id){resolveInput(cmd,'cancelled',P);P.pending.splice(i,1)}
  }
  return
 }
 if(state!=='play')return
 enterZone(h,h.candidate,now)
 gesture(h,'release',now)
 if(h.chord||h.k==='space'||h.k==='u')return
 if(charge(h,now)>=1)queue(h.k==='j'?'c':'v',axes(),id)
 else if(!h.used)queue(h.k,h.dir,id)
}
function press(k,now=performance.now()){
 if(keys.has(k)||state!=='play'||rotationBlocked)return
 keys.add(k)
 if(['a','d','w','s'].includes(k))direction(k,now)
 else if(k==='g')queue('guard')
 else if(['j','k','space','u'].includes(k)){
  hold(k,k,null,now)
  if(k==='u')queue('u')
 }else if(['shift','i','l','o','h'].includes(k))queue(k)
}
function release(k,now=performance.now()){
 keys.delete(k)
 finishHold(k,false,now)
}
function controls(){
 const now=performance.now()
 let up=false
 for(const h of holds.values()){
  if(h.candidate!==h.zone&&now-h.entered>=dwell(h))enterZone(h,h.candidate,now)
  if(h.k==='space'&&!h.recover)up=true
  if(h.zone==='u'&&h.candidate==='u'&&P.id&&now>=h.repeat&&!P.podWait){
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
 else if(state==='menu'&&['a','d'].includes(k))menu(1-pick)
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
 let dir=dist<lim*.65?'':Math.abs(x)>Math.abs(z)?x>0?'d':'a':z>0?'w':'s'
 if(dir&&(!stickDir||dir==='w'&&stickDir==='s'))direction(dir,eventTime(e))
 stickDir=dir
}
stick.onpointerdown=e=>{if(state!=='play'||rotationBlocked||stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e)}
stick.onpointermove=joystick
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===stickId){joy={x:0,z:0};stickDir='';stickId=null;nub.style.transform=''}}
function drag(e){
 const h=holds.get(e.pointerId)
 if(!h||h.k==='space')return
 const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-zone],[data-k]')
 const zone=el?.dataset.zone||el?.dataset.k||''
 const now=eventTime(e)
 if(zone!==h.candidate){
  if(now-h.entered>=dwell(h))enterZone(h,h.candidate,now)
  if(!zone)enterZone(h,'',now)
  h.entered=now;h.candidate=zone;h.x=e.clientX;h.y=e.clientY
 }else if(zone!==h.zone&&['j','k','space'].includes(zone)&&Math.hypot(e.clientX-h.x,e.clientY-h.y)>rules.input.slop){
  // A pass through a primary on the way to an arc must settle before it fires.
  h.entered=now;h.x=e.clientX;h.y=e.clientY
 }
}
touch.querySelectorAll('button').forEach(el=>{
 const k=el.dataset.k
 el.onpointerdown=e=>{
  if(state!=='play'||rotationBlocked||[...holds.values()].some(h=>h.k===k))return
  el.setPointerCapture(e.pointerId);el.classList.add('held');hold(e.pointerId,k,el,eventTime(e))
 }
 el.onpointermove=drag
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
  if(!holds.has(e.pointerId))return
  if(e.type==='pointerup')drag(e)
  finishHold(e.pointerId,e.type!=='pointerup',eventTime(e));el.classList.remove('held')
 }
})
// WebKit otherwise takes over a long press, a pinch or the second tap.
for(const type of ['touchstart','touchmove','gesturestart']){
 touch.addEventListener(type,e=>{if(e.cancelable)e.preventDefault()},{passive:false})
}
document.oncontextmenu=e=>e.target.closest('.sheet')!=null
// The SVG hit shapes and the resource indicators share the same paths.
for(const [side,top,bottom] of [['left','i','u'],['right','o','l']]){
 const parts=[
  [top,'M91 5 Q10 42 6 149 C16 180 47 166 46 142 Q48 77 97 28 Z',46,87,'格'],
  [bottom,'M6 154 C16 185 47 171 46 147 Q47 223 97 272 L91 295 Q10 257 6 154 Z',46,223,'射']
 ]
 $('buttons').insertAdjacentHTML('beforeend',`<svg class="arc ${side}" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true">
 ${parts.map(([k,path,x,y,text],i)=>`<path d="${path}" id="zone-${k}" data-zone="${k}"/>
 <clipPath id="clip-${k}"><rect width="100" height="165" y="300" id="fill-${k}"/></clipPath>
 <use href="#zone-${k}" clip-path="url(#clip-${k})" style="--tint:${i?'#009cab':'#dc632d'}"/>
 <text x="${x}" y="${y}">${text}${side==='left'?'Ⅰ':'Ⅱ'}</text>`).join('')}</svg>`)
}
