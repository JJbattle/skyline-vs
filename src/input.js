// Physical holds and the buffered commands they produce have separate lifetimes.
let keys=new Set(),joy={x:0,z:0},stickId=null,lastTap={},stickDir='',events=[]
const holds=new Map(),stick=$('stick'),nub=$('nub')
function clearWeaponInputs(){
 holds.clear();events=[]
 touch.querySelectorAll('.held').forEach(n=>n.classList.remove('held'))
}
function resetInput(){
 keys.clear();lastTap={};stickId=null;joy={x:0,z:0};stickDir='';clearWeaponInputs()
 nub.style.transform=''
}
function axes(){
 let x=joy.x+keys.has('d')-keys.has('a'),z=joy.z+keys.has('w')-keys.has('s'),m=Math.max(1,Math.hypot(x,z))
 return {x:x/m,z:z/m}
}
function queue(k,dir=axes()){events.push({k,...dir,ttl:['k','c','v','i'].includes(k)?.4:.26});if(events.length>6)events.shift()}
function direction(k){
 if(k==='w'&&performance.now()-lastTap.s<340){
  lastTap.s=-1000;queue('guard')
 }else if(tapped(k))queue('step')
}
function tapped(k){
 let now=performance.now(),double=now-lastTap[k]<265
 lastTap[k]=double?-1000:now
 return double
}
function hold(id,k){
 const now=performance.now()
 const h={k,start:now,dir:axes(),zone:k,candidate:k,entered:now,last:0,used:false,repeat:now+rules.orbit.podInterval*1000}
 holds.set(id,h)
 if(k==='space'&&tapped(k))queue('shift')
 if(P.id&&['j','k'].includes(k)){
  const other=[...holds.values()].find(a=>a!==h&&a.k===(k==='j'?'k':'j')&&!a.used&&now-a.start<90)
  if(other){h.used=other.used=true;h.chord=other.chord=true;queue('h')}
 }
}
function charge(h){
 const seconds=P?.spec.charge[h.k]
 return seconds&&!h.chord?Math.min(1,(performance.now()-h.start)/(1000*seconds)):0
}
function chargeLevel(k){
 let result=0
 for(const h of holds.values())if(h.k===k)result=Math.max(result,charge(h))
 return result
}
// Crossing a primary button en route to an arc takes less time than a deliberate hold.
function dwell(h){return h.candidate==='space'?145:['k','j'].includes(h.candidate)?65:38}
function enterZone(h,zone,now){
 if(zone===h.zone||h.chord)return
 h.zone=zone
 if(!zone||zone===h.k)return
 h.used=true
 if(h.lastZone===zone&&now-h.last<85)return
 h.lastZone=zone;h.last=now;h.repeat=now+rules.orbit.podInterval*1000
 if(zone==='space'){queue('shift');return}
 queue(zone)
}
function finishHold(id,cancel=false){
 const h=holds.get(id)
 if(!h)return
 holds.delete(id)
 if(state!=='play'||cancel||h.chord||h.k==='space')return
 enterZone(h,h.candidate,performance.now())
 if(charge(h)>=1)queue(h.k==='j'?'c':'v')
 else if(!h.used)queue(h.k,h.dir)
}
function press(k){
 if(keys.has(k)||state!=='play')return
 keys.add(k)
 if(['a','d','w','s'].includes(k))direction(k)
 else if(k==='g')queue('guard')
 else if(['j','k','space','u'].includes(k)){
  hold(k,k)
  if(k==='u')queue('u')
 }else if(['shift','i','l','o','h'].includes(k))queue(k)
}
function release(k){
 keys.delete(k)
 if(k==='u')holds.delete(k)
 else finishHold(k)
}
function controls(dt){
 const now=performance.now()
 let up=false
 for(const h of holds.values()){
  if(h.candidate!==h.zone&&now-h.entered>=dwell(h))enterZone(h,h.candidate,now)
  if(h.k==='space')up=true
  if(h.zone==='u'&&P.id&&now>=h.repeat&&!P.podWait){
   if(!events.some(e=>e.k==='u'))queue('u')
   h.repeat=now+rules.orbit.podInterval*1000
  }
 }
 const cmd=events.find(a=>a.k==='shift'||a.k==='step')||events[0]
 events=events.filter(e=>(e.ttl-=dt)>0)
 return {...axes(),up,cmd}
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
 else press(k)
}
onkeyup=e=>release(keyCode(e))
function joystick(e){
 if(stickId!==e.pointerId)return
 let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=r.top+r.height/2-e.clientY,dist=Math.hypot(x,z),lim=r.width*.32
 let scale=Math.min(1,lim/Math.max(dist,.001))
 nub.style.transform='translate('+x*scale+'px,'+(-z*scale)+'px)'
 joy=dist<lim*.22?{x:0,z:0}:{x:x*scale/lim,z:z*scale/lim}
 let dir=dist<lim*.65?'':Math.abs(x)>Math.abs(z)?x>0?'d':'a':z>0?'w':'s'
 if(dir&&(!stickDir||dir==='w'&&stickDir==='s'))direction(dir)
 stickDir=dir
}
stick.onpointerdown=e=>{if(state!=='play'||stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e)}
stick.onpointermove=joystick
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===stickId){joy={x:0,z:0};stickDir='';stickId=null;nub.style.transform=''}}
function drag(e){
 const h=holds.get(e.pointerId)
 if(!h||h.k==='space')return
 const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-zone],[data-k]')
 const zone=el?.dataset.zone||el?.dataset.k||''
 const now=performance.now()
 if(zone!==h.candidate){
  if(now-h.entered>=dwell(h))enterZone(h,h.candidate,now)
  h.entered=now;h.candidate=zone
 }
}
touch.querySelectorAll('button').forEach(el=>{
 const k=el.dataset.k
 el.onpointerdown=e=>{
  if(state!=='play'||[...holds.values()].some(h=>h.k===k))return
  el.setPointerCapture(e.pointerId);el.classList.add('held');hold(e.pointerId,k)
 }
 el.onpointermove=drag
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
  if(!holds.has(e.pointerId))return
  if(e.type==='pointerup')drag(e)
  finishHold(e.pointerId,e.type!=='pointerup');el.classList.remove('held')
 }
})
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
