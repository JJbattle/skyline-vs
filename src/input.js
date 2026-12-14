// Input edges are buffered independently of the display frame rate.
let keys=new Set(),joy={x:0,z:0},stickId=null,lastTap={},stickDir='',events=[],pending=[],consumed=new Set(),inputTime=0
const stick=$('stick'),nub=$('nub')
function resetInput(){
 keys.clear();lastTap={};stickId=null;joy={x:0,z:0};stickDir='';events=[];pending=[];consumed.clear()
 nub.style.transform='';touch.querySelectorAll('.held').forEach(n=>n.classList.remove('held'))
}
function axes(){
 let x=joy.x+keys.has('d')-keys.has('a'),z=joy.z+keys.has('w')-keys.has('s'),m=Math.max(1,Math.hypot(x,z))
 return {x:x/m,z:z/m}
}
function queue(k,dir=axes()){events.push({k,...dir,ttl:k==='k'?.4:.22});if(events.length>6)events.shift()}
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
function press(k){
 if(keys.has(k)||state!=='play')return
 keys.add(k)
 if(['a','d','w','s'].includes(k)){direction(k);return}
 if(k==='g'){queue('guard');return}
 if(k==='shift'||k==='i'||k==='l'||k==='u'){queue(k);return}
 if(!['j','k','space'].includes(k))return
 if(k==='space'&&tapped('space')){queue('shift');return}
 const other=pending.find(a=>a.k!==k&&keys.has(a.k))
 if(other){let pair=[other.k,k].sort().join('');consumed.add(k);consumed.add(other.k)
 pending=pending.filter(a=>a!==other);queue(({jk:'u',jspace:'l',kspace:'i'})[pair]);return}
 pending.push({k,dir:axes(),t:mobile?.035:.068})
}
function release(k){
 keys.delete(k);consumed.delete(k)
 pending=pending.filter(a=>{if(a.k!==k)return true;queue(k,a.dir);return false})
}
function controls(dt){
 pending=pending.filter(a=>{a.t-=dt;if(a.t>0)return true;queue(a.k,a.dir);return false})
 let held=k=>keys.has(k)&&!consumed.has(k)&&!pending.some(a=>a.k===k)
 let input={...axes(),up:held('space'),shoot:held('j'),cmd:((P.attack||P.delay)&&events.find(a=>a.k==='shift'||a.k==='step'))||events[0]}
 events=events.filter(e=>(e.ttl-=dt)>0)
 return input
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
stick.onpointerdown=e=>{if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e)}
stick.onpointermove=joystick
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===stickId){joy={x:0,z:0};stickDir='';stickId=null;nub.style.transform=''}}
touch.querySelectorAll('button').forEach(el=>{
 let id=null
 el.onpointerdown=e=>{if(id!==null)return;id=e.pointerId;el.setPointerCapture(id);el.classList.add('held');press(el.dataset.k)}
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{if(e.pointerId!==id)return;release(el.dataset.k);el.classList.remove('held');id=null}
})
document.oncontextmenu=e=>e.preventDefault()
