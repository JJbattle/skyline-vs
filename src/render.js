const clock=new T.Clock(),camDir=new V(0,0,-1)
function lens(fov,offsetX=0,offsetY=0){
 C.fov=fov;C.updateProjectionMatrix();C.projectionMatrix.elements[8]=-offsetX*2;C.projectionMatrix.elements[9]=-offsetY*2
 C.projectionMatrixInverse.copy(C.projectionMatrix).invert()
}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
// Measure only on entry or resize. Allow room for the open hatches throughout a turn.
function frameShoulders(){
 if(!study)return
 const left=document.querySelector('.bio').getBoundingClientRect().right
 const right=document.querySelector('.bar').getBoundingClientRect().right
 tutle.offset=(left+right)/(2*innerWidth)-.5
 tutle.distance=Math.max(6.25,6.5*innerHeight/Math.max(1,right-left))
}
window.addEventListener('resize',frameShoulders)
function hangar(dt){
 if(study){
  const vertical=C.aspect<=1
  const full=vertical?Math.max(19,10/C.aspect):Math.max(11.7,12.7/C.aspect)
  const close=vertical?Math.max(10,7/C.aspect):tutle.distance
  const target=+tutle.detail
  const z=tutle.zoom=reduceMotion.matches?target:T.MathUtils.damp(tutle.zoom,target,12,dt)
  lens(46,vertical?0:T.MathUtils.lerp(.175,tutle.offset,z),vertical?.19:.04*z)
  C.position.set(0,4.64+2*z,T.MathUtils.lerp(full,close,z))
  C.lookAt(0,3.43+1.94*z,0)
  tutle.base.rotation.y=turned+.46+.073*Math.sin(age*.68)
  tutle.show(age,dt,hatches)
  return
 }
 const b=bots[pick],vertical=C.aspect<=1
 const blast=!b.id&&displayMode===2
 const dist=vertical?Math.max(20,(b.id?13:10.8)/C.aspect):Math.max(b.id?13.1:blast?13.25:11.8,(b.id?18.4:14)/C.aspect)
 lens(47,vertical?0:b.id?.166:.188,vertical?.188:.003)
 C.position.set(0,2.68,dist);C.lookAt(0,3.85,0)
 b.base.rotation.y=(pick?-.38:-.42)+turned+.115*Math.sin(age*.78)
 b.p.y=.23+.092*Math.sin(age*2.21)
 b.pose({time:age,dt,menu:true,selected:true,fold:displayMode===1})
}
let clashZoom=0
function camera(dt){
 const a=center(P),b=center(E),f=b.clone().sub(a);f.y=0;const dist=f.length();f.normalize()
 if(dist>.1){if(f.dot(camDir)<.14)camDir.copy(f);else camDir.lerp(f,1-Math.exp(-dt*15)).normalize()}
 const vertical=C.aspect<=1,dy=b.y-a.y,close=1-clamp((dist-4)/15,0,1)
 const right=new V(-camDir.z,0,camDir.x),wide=Math.max(0,1/C.aspect-1)
 let span=14+Math.abs(dy)*.56+Math.min(wide*6,8)
 const off=vertical?2.2:5.6
 const shift=close*(vertical?13.3:14)
 C.position.copy(a).addScaledVector(camDir,-span+close*(vertical?12.5:7.8)).addScaledVector(right,off+shift)
 C.position.y+=(vertical?15.7:5.2)+Math.max(-dy,0)*.23+close*(vertical?1:2.2)
 const target=a.clone().lerp(b,.49);target.y+=vertical?0:.28
 // Turn toward a side view at melee range. Offset the aim so the two bodies remain separate.
 target.addScaledVector(right,vertical?.22:1.45)
 // Keep both faces and the point of contact inside the central safe area.
 const focus=clash?(reduceMotion.matches?1:T.MathUtils.smoothstep(1-clash.intro/rules.clash.intro,0,.55)):0
 clashZoom=clash||reduceMotion.matches||matchAge<.01?focus:T.MathUtils.damp(clashZoom,0,9,dt)
 if(clashZoom>.001){
  const middle=a.clone().lerp(b,.5)
  // Reserve the strip below the clocks for the clash prompt and Tuttle's horn.
  middle.y+=1.45
  const fit=Math.max(vertical?12:10.7, (dist+6.8)/C.aspect,10+Math.abs(dy))
  const eye=middle.clone().addScaledVector(right,fit).addScaledVector(camDir,-fit*.23)
  eye.y+=1.35
  C.position.lerp(eye,clashZoom)
  target.lerp(middle,clashZoom)
 }
 if(shake>0&&!clash){target.y+=shake*(Math.random()-.5);target.x+=shake*(Math.random()-.5)}
 lens((vertical?64:50)+(P.dash?4:0),0,vertical?.102:.031)
 C.lookAt(target);C.updateMatrixWorld()
 if(!$('lock'))return
 const point=b.clone().project(C),lock=$('lock'),diam=clamp(innerHeight*6.6/b.distanceTo(C.position),41,innerHeight*.39)
 lock.style.left=(50+point.x*50)+'%';lock.style.top=(50-point.y*50)+'%';lock.style.width=lock.style.height=diam+'px'
 lock.classList.toggle('green',!redLock(P,E));lock.firstElementChild.style.opacity=E.down?.4:.85
 lock.style.visibility=E.respawn||clash?'hidden':'visible'
 const s=E.reaction==='bound'?'定身 '+E.stun.toFixed(1):E.down?(E.forced?'强制倒地':'倒地'):E.inv?'保护':Math.round(P.p.distanceTo(E.p))+' m'
 if(lock.lastElementChild.textContent!==s)lock.lastElementChild.textContent=s
}
// Point both local +Z blade axes at one world-space crossing. These meshes
// never participate in collision or change the random sequence of a duel.
const contactLight=group(S)
contactLight.visible=false
const glints=[0xffde68,0xfffbe0].map(color=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
const rays=Array.from({length:16},(_,i)=>mesh(contactLight,cube,glints[i%2],0,0,0))
function drawContact(){
 contactLight.visible=!!clash
 if(!clash)return
 const t=rules.clash.intro-clash.intro+clash.age
 const point=contactLight.position.copy(center(P)).lerp(center(E),.5)
 point.y+=1.06+.055*Math.sin(t*23)
 for(const b of bots)b.brace?.(point)
 const forward=E.p.clone().sub(P.p).setY(0).normalize()
 const across=new V(-forward.z,0,forward.x)
 for(const b of bots){
  if(!b.tip)continue
  const blade=b.tip.parent
  blade.lookAt(point)
  blade.scale.z=clamp((blade.getWorldPosition(zero()).distanceTo(point)+1.32)/b.tip.position.z,.66,1.66)
 }
 for(let i=0;i<rays.length;i++){
  const a=i*2.4,u=(t*3+i*.37)%1,r=rays[i]
  const dir=forward.clone().multiplyScalar(Math.cos(a)).addScaledVector(axis,Math.sin(a)).addScaledVector(across,.26*Math.sin(i*7))
  r.position.copy(dir).multiplyScalar(.08+u*u*(1+i%4*.36))
  r.quaternion.setFromUnitVectors(axis,dir.normalize())
  const w=(1-u)*.075
  r.scale.set(w,(1-u)*(.4+.22*(i%3)),w)
 }
}
function drawBattle(dt){
 for(let b of bots){
  const a=b.attack
  const down=b.reaction==='rising'?b.stun/rules.hurt.rise/3.7:b.down
  b.pose({time:combatTime,dt,braced:!!clash,move:b.walk,strafe:b.strafe,air:b.p.y>.25,guard:b.guard>0,boost:!!(b.dash||b.step),mode:b.form==='sword'?2:b.form==='force'?1:0,split:Math.sin(Math.PI*b.split/.46),fire:b.fire/.21,hit:b.hit/.19,down,kind:a?.kind||'',phase:a?.phase||0,special:b.seed?.5:0,side:b.side})
  if(!freeze&&!clash&&!restartIn&&state==='play')bladePath(b)

 }
 drawContact();camera(dt);drawHud()
}
function frame(){
 const elapsed=clock.getDelta(),dt=Math.min(.095,elapsed)
 if(rotationBlocked){requestAnimationFrame(frame);return}
 age+=dt
 if(state==='menu')hangar(dt)
 else if(state==='ready'){
  const prev=Math.ceil(countdown)
  countdown=Math.max(0,countdown-elapsed)
  if(prev!==Math.ceil(countdown))beep(countdown?490:750,countdown?370:1250,.15)
  if(!countdown){resetInput();state='play'}
  drawBattle(dt)
 }else if(state==='play'){
  advancePlay(dt,elapsed)
  drawBattle(dt)
 }else if(state==='finish'){
  outro-=elapsed;updateEffects(dt);drawBattle(dt)
  if(outro<=0){state='end';modal(false)}
 }
 if(['menu','ready','play','finish'].includes(state)||refresh){
  campusFrame(age,state==='menu'?null:P.p);R.render(S,C);refresh=false
 }
 requestAnimationFrame(frame)
}
let refresh=true
window.addEventListener('resize',()=>{refresh=true})
menu();frame()

