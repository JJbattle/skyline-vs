// Courses observe the same attacks, movement and equipment that free training uses.
// A highlighted control, queued input or automatic disc return is never a manual hit.
const lessonPasses=new Set()
function coursesFor(id){
 const step=(targets,touchText,keyText,passed,failed)=>({targets,touchText,keyText,passed,failed})
 const fired=key=>P.cast?.key===key&&P.cast.fired>0
 const landed=key=>P.attack?.key===key&&P.attack.connected
 const primary=id===2?'gun':'br'
 const shotStep=step('j','轻点射击，松手开火','轻按 J，松手开火',()=>fired(primary))
 const comboCount=id===1?4:3
 const basic=[
  {title:'移动与射击',tip:'边走边开火，红锁会追踪目标',steps:[
   step('stick','左摇杆向左或向右推','按 A 或 D 绕着木桩走',()=>Math.abs(P.strafe)>.25&&P.groundSpeed.length()>.1),
   shotStep]},
  {title:'推进与垫步',tip:'推进能快速贴近，垫步能甩开追踪',steps:[
   step('space','快速点两次推进，冲向木桩','按 Shift 高速推进',()=>P.dash>0),
   step('stick','摇杆向同一侧快推两次，中间回中','快速按两次 A 或两次 D',()=>P.step>0)]},
  {title:'格斗连击',tip:'方向回中，连续命中 '+comboCount+' 段格斗',steps:
   Array.from({length:comboCount},(_,i)=>{
    const key='n'+(i+1),name=forms[['force','orbit','shell'][id]].moves[key].name
    return step('k',i?'再点格斗 · '+name:'摇杆回中，格斗连点 '+comboCount+' 次',
     i?'再按 K · '+name:'松开方向，连按 '+comboCount+' 次 K',
     ()=>landed(key)&&P.attack.stage===i+1,
     ()=>i&&!P.link&&P.attack?.key!==key?'续招断了，打中后马上接下一段':
      P.attack?.key===key&&P.attack.whiffEnd!=null?'没打中，靠近木桩再出手':'')
   })}
 ]
 const charge=(button,seconds,passed,failed)=>step(button,
  '按住'+(button==='j'?'射击':'格斗')+' '+seconds+' 秒，变金松开',
  '按住 '+button.toUpperCase()+' '+seconds+' 秒，变金松开',passed,failed)
 const detach=charge('j',rules.pack.charge,()=>P.form==='core')
 const equip=(form,key,zone)=>step('k '+key,'格斗拖到'+zone+'，召回'+forms[form].name,
  '按 '+key.toUpperCase()+' 召回'+forms[form].name,()=>P.form===form,
  ()=>P.form!=='core'?'装备选错了，重试分离':'')
 // Preview the second input before the short cancel window opens.
 const cancelShot=(key,zone,move)=>[
  step('j','点射击，立刻把格斗拖到'+zone,'轻按 J，立刻接 '+key.toUpperCase(),()=>fired(primary)),
  step('k '+key,'现在把格斗拖到'+zone,'现在按 '+key.toUpperCase(),
   ()=>fired(move)&&P.cast.route==='cancel',
   ()=>P.cast?.key!==primary&&!(P.cast?.key===move&&P.cast.route==='cancel')?'没接上，主射出手就接特射':'')]
 const special=[
  [
   {title:'空战 · 投镖突刺',tip:'投镖后 1 秒内主动接格斗',steps:[
    step('k i','格斗拖到左上，松手再点格斗','按 I 投镖，1 秒内再按 K',()=>!!P.outDisc),
    step('k','现在点格斗！抢在自动收镖前','马上按 K 主动突刺',
     ()=>landed('front')&&P.attack.route==='cancel'&&!P.attack.returnThrust,
     ()=>P.attack?.returnThrust?'已自动收镖，试着早一点按格斗':
      !P.outDisc&&!(P.attack?.key==='front'&&P.attack.route==='cancel'&&P.attack.whiffEnd==null)?'突刺未命中，投镖后立即接格斗':'')]},
   {title:'空战 · 错身射击',tip:'步枪出手后立刻横移补一枪',steps:cancelShot('l','右下','split')},
   {title:'剑战 · 断界',equip:'sword',tip:'分离 → 召回剑战 → 定身飞镖蓄力',steps:[
    detach,equip('sword','o','右上'),
    step('stick','向前靠近到 12 米内，等木桩起身','按 W 靠近到 12 米内，等木桩起身',
     ()=>P.p.distanceTo(E.p)<=12&&vulnerable(E)&&!E.reaction),
    step('k u','格斗拖到左下，按住不松','按住 U 投出定身飞镖',()=>fired('twin')),
    step('u','停在左下，断界变金后松手','保持 U，断界变金后松开',()=>landed('sweep'),
     ()=>P.attack?.key==='sweep'&&P.attack.whiffEnd!=null?'断界挥空，靠近再放':
      ![...holds.values()].some(h=>h.swordAt!=null)&&!P.pending.some(c=>c.k==='sweep')&&P.attack?.key!=='sweep'?'松早了，等断界变金再松手':'')]},
   {title:'炮战 · 双束照射',equip:'blast',tip:'分离 → 召回炮战 → 蓄力格斗',steps:[
    detach,equip('blast','l','右下'),charge('k',forms.blast.charge.k,()=>fired('stream'))]}
  ],
  [
   {title:'浮游单元 · 联动',tip:'回中部署，主射带动浮游单元开火',steps:[
    step('k u','摇杆回中，格斗拖到左下松手','松开方向，轻按 U 部署',()=>P.drones.some(d=>d.mode==='standby')),
    step('j','轻点射击，让浮游单元跟射','按 J，让浮游单元跟射',
     ()=>fired('br')&&P.drones.some(d=>d.mode==='return'),
     ()=>!P.drones.some(d=>d.mode==='standby')?'单元已返回，部署后尽快开火':'')]},
   {title:'连射接连结光束',tip:'一边蓄力，一边让五枚单元连射',steps:[
    step('j u','射击拖到左下，保持按住','按住 J，再点 U，保持 J',()=>P.drones.some(d=>d.mode==='volley')),
    charge('j',rules.orbit.charge,()=>fired('link'),
     ()=>!holds.size&&!P.pending.some(c=>c.k==='c')&&P.cast?.key!=='link'?'松早了，射击变金再松手':'')]},
   {title:'星燃 · 彩虹大炮',tip:'本课星燃已充满，启动后 5 秒内蓄射',seed:true,steps:[
    step('k l','格斗拖到右下，开启星燃','按 L 开启星燃',()=>P.seed>0),
    charge('j',rules.orbit.charge,()=>fired('full'),()=>!P.seed&&P.cast?.key!=='full'?'星燃结束了，开启后马上蓄射':'')]}
  ],
  [
   {title:'掌心炮接双星追击',tip:'掌心炮出手后立刻接双肩追踪弹',steps:cancelShot('u','左下','wings')},
   {title:'日冕重光',tip:'蓄满主射，从腹部发射持续光束',steps:[charge('j',rules.grapple.charge,()=>fired('sun'))]},
   {title:'镇岳擒抱 · 终结',tip:'抓住木桩，补一拳，再蓄射砸落',steps:[
    step('k i','格斗拖到左上，冲锋抱住木桩','按 I 冲锋抱住木桩',()=>grapple?.b===P),
    step('k','抓稳后点格斗，追加一拳','抓稳后按 K 追加一拳',
     ()=>grapple?.action==='k',()=>!grapple?'错过追击，抓稳后先补一拳':''),
    charge('j',rules.grapple.charge,()=>!grapple&&E.lastHit==='日冕终结'&&E.forced,
     ()=>!grapple?'对手挣脱了，补一拳就开始蓄力':'')]}
  ]
 ]
 return basic.concat(special[id])
}
function openLessons(){
 if(!training||state!=='play'||restartIn)return
 state='settings';resetInput();touch.style.display='none'
 const tools=$('trainingTools')
 tools.classList.add('exitOnly')
 const courses=coursesFor(P.id)
 const group=(title,start,end)=>`<section><h3>${title}</h3>${courses.slice(start,end).map(({title,tip},i)=>{
  const n=i+start,done=lessonPasses.has(P.id+'-'+n)
  return `<button class=course data-course="${n}" onclick="beginLesson(${n})" aria-current="${lesson?.index===n}">
    <b class="${done?'passed':''}">${done?'✓':String(n+1).padStart(2,'0')}</b>
    <span>${title}<small>${tip}</small></span>${arrow}</button>`
 }).join('')}</section>`
 ui.insertAdjacentHTML('beforeend',`<div class=shade id=lessonPanel><section class=sheet role=dialog aria-label="出招教程">
 <div class="row spread"><h2>出招教程</h2><button class=tool aria-label="关闭" onclick="closeSettings()">${closeIcon}</button></div>
 <p>选课后重置场地，跟着提示打木桩。结束教学后恢复训练设置。</p>
 <div class=courseList>${group('基础操作',0,3)}${group(pilots[P.id].name+'专项',3)}</div>
 </section></div>`)
 $('lessonPanel').querySelector('.row').append(tools)
}
function beginLesson(index){
 if(!training||!P)return
 const courses=coursesFor(P.id),course=courses[index]
 if(!course)return
 start(true,{index,course,step:0,last:index===courses.length-1})
}
function tickLesson(){
 const l=lesson,step=l.course.steps[l.step]
 if(!step||l.error)return
 if(step.passed()){
  l.step++
  if(l.step===l.course.steps.length)lessonPasses.add(P.id+'-'+l.index)
 }else{
  l.error=step.failed?.()
  if(!l.error&&P.id===0&&P.form!=='force'&&!l.course.equip)l.error='形态变了，点右侧重练'
  if(!l.error&&l.step>=2&&l.course.equip&&P.form!==l.course.equip)l.error='已分离，点右侧重练'
 }
}
function coachMarkup(){
 return `<div id=coach>
 <div id=coachText role=status><small id=lessonTitle></small><strong id=lessonHint></strong></div>
 <button id=retryLesson aria-label="重练本课" title="重练本课" onclick="beginLesson(lesson.index)">${icon('M3 4v6h6M3.5 10a9 9 0 1 1 1 7')}<span>重练</span></button>
 <button id=nextLesson hidden onclick="lesson.last?start(true):beginLesson(lesson.index+1)"></button>
 </div>`
}
function clearCoachTargets(){
 for(const el of touch.querySelectorAll('.coachTarget'))el.classList.remove('coachTarget')
}
function drawCoach(){
 const {course,index,step,error,last}=lesson,steps=course.steps,current=steps[step]
 const panel=$('coach'),status=error?'retry':current?'active':'passed'
 const key=index+'-'+step+'-'+status
 if(panel.dataset.step!==key){
  panel.dataset.step=key;panel.dataset.status=status
  clearCoachTargets()
  if(status==='active'&&mobile)for(const k of current.targets.split(' ')){
   const control=k==='stick'?stick:$('zone-'+k)||touch.querySelector('[data-hit='+k+']')
   control.classList.add('coachTarget')
  }
  txt('lessonTitle',(current?(step+1)+' / '+steps.length:'✓ 完成')+'　'+course.title)
  $('nextLesson').hidden=!!current
  txt('nextLesson',last?'完成':'下一课')
 }
 let hint=error||(current?(mobile?current.touchText:current.keyText):'出招成功')
 if(!error&&current){
  if(P.recall)hint=forms[P.recall.form].name+'装备接近中…'
  else if(course.equip==='sword'&&step===2&&P.p.distanceTo(E.p)<=12)hint='停下，等木桩的起身保护结束'
  else if(current.targets==='u'&&[...holds.values()].some(h=>swordCharge(h)>=1))hint='断界已满，现在松手！'
  else if(['j','k'].includes(current.targets)&&chargeLevel(current.targets)===1)hint='蓄力已满，现在松手！'
 }
 txt('lessonHint',hint)
}
