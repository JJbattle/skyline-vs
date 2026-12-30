const $=id=>document.getElementById(id)
const icon=(s,fill=false)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+s+'"/></svg>'
const arrow=icon('M5 6l6 6-6 6m8-12 6 6-6 6'),closeIcon=icon('M6 6l12 12M18 6L6 18')
const pilots=[
 {name:'赤焰',code:'CR-17　 /　 CINDER',class:'2000 · 三态换装型',colour:'#ff784c',desc:'蓄力分离后驾驶核心穿梭战场。召回剑战或炮战装备，从对手身后夹击。',ratings:[5,3,4],symbol:icon('M3 3l8 5v6l-5-4zM21 3l-8 5v6l5-4zM7 14l5 4 5-4-5 8z',true)},
 {name:'星环',code:'AX-06　 /　 ORBIT',class:'3000 · 全向游击型',colour:'#57edff',desc:'八枚浮游单元可随身待机或包围对手。开启星燃，蓄力释放彩虹大炮。',ratings:[3,5,5],symbol:icon('M12 2l4 3-4 4-4-4zM3 8l5 3v6l-5-3zM21 8l-5 3v6l5-3zM12 15l3 4-3 3-3-3z',true)},
 {name:'玄武',code:'TUTLE　 /　 03',class:'3000 · 重装反击型',colour:'#ffae52',desc:'双肩追击弹逼出垫步，霸体冲锋抱住对手。用拳头压制，蓄满腹炮终结。',ratings:[4,4,2],symbol:icon('M12 2l4 6 6 1-2 9-8 4-8-4-2-9 6-1zM6 11l6 3 6-3')}
]
const roster=[robot(0),robot(1)]
let bots=roster.slice(),P,E,state='menu',training=false,pick=0,age=0,time=rules.limit,soundOn=true,ac,turned=0,dragStart=null
let mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
let aiDifficulty='medium'
function difficultyLabel(){return aiDifficulty==='hard'?'困难':'中等'}
function toggleDifficulty(){
 aiDifficulty=aiDifficulty==='hard'?'medium':'hard'
 txt('difficulty','AI · '+difficultyLabel()+' ⇄')
 beep(350,560,.1)
}
document.body.classList.toggle('mobile',mobile)
let rotationBlocked=false,gameFullscreen=false,orientationRequested=false
async function requestLandscape(){
 if(!mobile||!screen.orientation?.lock||orientationRequested)return
 orientationRequested=true
 // Some mobile browsers require fullscreen and transient user activation.
 if(document.fullscreenEnabled&&!document.fullscreenElement&&navigator.userActivation?.isActive){
  try{await document.documentElement.requestFullscreen();gameFullscreen=true}catch{}
 }
 if(state==='menu'){releaseLandscape();return}
 try{await screen.orientation.lock('landscape')}catch{
  // The measured viewport, never the promise, determines whether play can resume.
  orientationRequested=false
 }
 syncLayout()
}
function releaseLandscape(){
 if(orientationRequested)try{screen.orientation.unlock()}catch{}
 orientationRequested=false
 if(gameFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 gameFullscreen=false
}
function syncLayout(){
 const blocked=mobile&&innerHeight>innerWidth&&(state==='ready'||state==='play')
 if(blocked!==rotationBlocked)resetInput()
 rotationBlocked=blocked
 $('rotate').hidden=!blocked
}
window.addEventListener('resize',syncLayout)
window.visualViewport?.addEventListener('resize',syncLayout)
screen.orientation?.addEventListener?.('change',()=>requestAnimationFrame(()=>{size();syncLayout()}))
function audio(){
 if(!window.AudioContext||!soundOn)return
 try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}
}
function beep(f,end,d=.1,wave='triangle',amp=.09){
 if(!ac||!soundOn)return
 let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=wave
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
 g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g);g.connect(ac.destination);o.start();o.stop(t+d)
}
function toggleSound(){soundOn=!soundOn;audio();beep(520,950);$('audio').innerHTML=soundIcon()}
function soundIcon(){return icon('M3 9h4l5-4v14l-5-4H3z'+(soundOn?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m-6 0 6-6'))}
let tutle,study=false,hatches=false,displayMode=0
function cycleDisplay(){
 const b=bots[pick]
 displayMode=(displayMode+1)%(pick?2:3)
 if(!pick){
  resetGear(b)
  b.selectVisual(['force','sword','blast'][displayMode])
 }
 $('variant').textContent=pick?(displayMode?'预览 · 收翼':'预览 · 展翼'):'预览 · '+['空战','剑战','炮战'][displayMode]
 beep(350,560,.1)
}
function toggleDetail(){
 tutle.detail=!tutle.detail
 $('detail').textContent=tutle.detail?'全身视角':'肩部特写'
}
function toggleHatches(){
 hatches=!hatches
 $('hatches').textContent=hatches?'收起肩甲':'展开肩甲'
 $('hatches').setAttribute('aria-pressed',String(hatches))
}
let rival=null
function pilotBody(id){
 return id===2?(tutle??=buildTutle()):roster[id]
}
function opponent(){return rival!=null&&rival!==pick?rival:pick===2?0:1-pick}
function switchRival(){
 rival=3-pick-opponent()
 $('rival').textContent='对手 · '+pilots[rival].name+' ⇄'
}
function menu(i=pick,preview=false){
 lesson=null;clearCoachTargets()
 if(preview)i=2
 if(pick!==i)rival=null
 study=i===2;hatches=false;displayMode=0
 if(study)pilotBody(2)
 if(tutle){
  tutle.detail=false;tutle.zoom=0
 }
 state='menu';pick=i;turned=0;resetInput();clearFx();touch.style.display='none'
 if(P){
  for(const b of bots){init(b,0);resetGear(b);b.aiChange=0}
  P=E=null
 }
 bots=roster.slice()
 if(tutle){
  tutle.resetVisual();tutle.p.setScalar(0)
  tutle.base.visible=tutle.shadow.visible=study
 }
 training=false;practiceOptions.playerAI=practiceOptions.enemyAI=practiceOptions.debug=false
 matchAge=combatTime=countdown=outro=restartIn=0;time=rules.limit
 releaseLandscape();syncLayout()
 bots[0].selectVisual('force')
 const pi=pilots[i]
 for(const b of bots){b.base.visible=b.shadow.visible=!study&&b.id===i;b.p.set(0,0,0);b.base.rotation.y=0;b.pose({menu:true,selected:true,time:age})}
 ui.innerHTML=`<div class=cover style="--accent:${pi.colour}">
 <div class="bar row spread"><div class="logo"><svg viewBox="0 0 64 44" fill="currentColor"><path d="M0 4h60L32 40H20L41 14H10zm12 15h20L22 31z"/></svg><div>晴空交锋<span>SKYLINE VS</span></div></div>
<div class="row tools">${study?'<button class=tool id=detail onclick="toggleDetail()">肩部特写</button>':'<button class=tool id=variant title="切换外观，不改变出击装备" onclick="cycleDisplay()">预览 · '+(pick?'展翼':'空战')+'</button>'}<button class=tool title="音效开关" aria-label="音效开关" id=audio onclick="toggleSound()">${soundIcon()}</button>
 <button class=tool aria-label="操作指南" onclick="manual()">${icon('M3 5q4-2 9 0 5-2 9 0v15q-5-2-9 0-5-2-9 0zM12 5v15')}<span>操作指南</span></button>
 ${location.protocol==='file:'?'':'<a class=tool aria-label="离线下载" href="skyline.zip" download>'+icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5')+'<span>离线下载</span></a>'}</div></div>
 <section class=bio><div class="code kicker">${pi.code}</div><h1>${pi.name}</h1><div class=tag>${pi.class}</div>
 <p>${pi.desc}</p><div class=stats>${['格斗','射击','机动'].map((n,j)=>'<div>'+n+'<b style="--value:'+pi.ratings[j]*20+'%"></b></div>').join('')}</div>
 <div class=chooser>${pilots.map((q,j)=>`<button ${j===2?'id=study':''} class="pick ${i===j?'on':''}" style="--paint:${['#ea4b31','#1397d6','#ffad53'][j]}" onclick="audio();beep(410,680);menu(${j})" aria-pressed="${i===j}">${q.symbol}${q.name}<small>0${j+1}</small></button>`).join('')}</div></section>
 <div class=options><button class=tool id=difficulty title="切换 AI 难度，困难沿用原强度" onclick="toggleDifficulty()">AI · ${difficultyLabel()} ⇄</button><button class=tool id=rival onclick="switchRival()">对手 · ${pilots[opponent()].name} ⇄</button>${study?'<button class=tool id=hatches aria-pressed=false onclick="toggleHatches()">展开肩甲</button>':''}</div>
 <div class="row startrow"><button class=primary id=go onclick="start(false)">开始对战 ${arrow}</button><button class=minorBtn id=practice onclick="start(true)">自由训练</button></div>
 <div class="drag row">${icon('M5 8l-3 4 3 4m14-8 3 4-3 4M2 12h20')}拖动旋转机体</div>
 <div class=map><span class=code>V0.4　/　试玩</span><div class=row>${icon('M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13zM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0')}明德书院 · 运动场</div></div></div>`
 if(study){
  frameShoulders()
  // Let the focused button activate normally instead of toggling the hatches.
  $('detail').onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){
    e.stopPropagation()
    if(e.repeat)e.preventDefault()
   }
  }
 }
}
const surface=R.domElement
surface.onpointerdown=e=>{if(state==='menu'){dragStart=[e.clientX,turned];surface.setPointerCapture(e.pointerId)}}
surface.onpointermove=e=>{if(dragStart&&state==='menu')turned=dragStart[1]+(e.clientX-dragStart[0])*.014}
surface.onlostpointercapture=()=>dragStart=null
function manual(){
 if($('manual'))return
 const rows=[
 ['WASD / 摇杆','前后靠近或拉开，左右绕行'],
 ['按住空格 / 推进','升空，落地硬直结束后回能'],
 ['击飞后点按推进','消耗推进受身。普通倒地可提早起身'],
 ['Shift / 双击推进','高速推进、取消动作或脱离拼刀'],
 ['双点方向','垫步并切断已有追踪'],
 ['J / 射击','点按主射，武装行变金显示已满后松开释放'],
 ['K / 格斗','命中后续按，可加方向派生'],
 ['U / L','拖入左下 / 右下，特殊射击 Ⅰ / Ⅱ'],
 ['I / O','拖入左上 / 右上，特殊格斗 Ⅰ / Ⅱ'],
 ['O / 右上','剑战、星环、玄武正面弹开光束'],
 ['Esc / 顶部计时器','暂停、查看招式、重选机体']
 ]
 ui.insertAdjacentHTML('beforeend',`<div id=manual class=shade><section class=sheet><div class="row spread sticky"><h2>操作指南</h2><button class=tool aria-label="关闭" onclick="closeGuide()">${closeIcon}</button></div><p>初次游玩可选「自由训练 → 出招教程」，跟随提示练习。选机页点「AI · 中等」可切换到困难，困难保留原来的强度。</p><p>自动锁定对手。180 秒，双方各 6000 COST。赤焰每次扣 2000，星环和玄武每次扣 3000，耗尽即败。超时按剩余战力折算。手机横屏战斗，左手推摇杆，右手点招式。竖屏时对局暂停，横过手机继续。</p>${rows.map(([a,b])=>'<div class=line><b>'+a+'</b><span>'+b+'</span></div>').join('')}<h3>拼刀</h3><p>碰刃后有 1 秒特写。等「可操作」出现再双击推进或按 Shift 脱离，消耗 18 BP。赤焰也可松开已蓄满的射击，花 30 BP 分离反击。</p><h3>跨区蓄力</h3><p>按住射击，滑入格斗或任一括号区域即可出招。离开再进入可重复输入，松开时释放已蓄满的招式。绿锁无追踪，红锁有追踪，青色提示可续招，橙色「可被反击」表示对手可能先恢复。拖动射击或格斗按钮，圆心进入括号上半部出特格，下半部出特射。进入括号立即提交，拖到推进键可高速推进。越界后可沿弧滑动，松手归位。特格区、拖动键和右上对应武装同时亮金表示已选中，冷却仍看读数。空槽无招式。训练设置中可开启指令记录，查看出招结果。</p><h3>赤焰 · 三态换装</h3><p>选机页点击预览切换外观。赤焰以空战出击。空战左上投镖，出手满 1 秒向飞镖突刺收回。提前按格斗则立即突刺对手。受击、换装或改出别招会取消自动追击。右上横移后振翼回射，左下发射光束经盾折射，右下分体错身开火。射击蓄满 2 秒松开，分离为核心。左下召回空战，左上同时打出两发掩护弹召回空战，右上召回剑战，右下召回炮战。首次投送需 1 秒，之后从停放点飞回。炮战点格斗发射双弹，长按蓄满可照射。右上轮次炮击与主射共用重炮弹药。剑战横推方向加左上可绕侧突进上挑。剑战按住 U 或从格斗拖到左下，投镖定身，断界蓄满后松开，合刃上挑后全身旋转一周。拼刀时松开蓄满的射击可花 30 BP 分离反击。</p><h3>星环 · 游击</h3><p>射击蓄满 1.5 秒释放连结光束。格斗拖入左下停留连续部署浮游单元，摇杆回中时随射击联动，有方向时自主追射。按住 J 再按 U，或从射击拖到左下，消耗 5 枚浮游弹连射，射击蓄满后松手。常态接连结光束，星燃接彩虹大炮。星燃每轮自动瞬身一次。50 秒后右下开启 5 秒星燃。格斗命中接前格，推进中前格可双刺。</p><h3>玄武 · 重装反击</h3><p>点射击从手掌开火，按住 1.8 秒松开从腹部持续照射。格斗连按三次出拳。左下 U 双肩先后发射追击实弹，右下 L 破城炮。右上 O 归甲弹开首枚正面光束弹，或坠山命中，均能补回破城炮。</p><h3>镇岳擒抱</h3><p>左上 I 消耗 28 BP 霸体冲锋。目标在抓取前最后 0.25 秒垫步可避开。抓住后 5 秒内点射击或格斗，最多追加三击，长按射击蓄满松开使对方强制落地。被抓时沿摇杆外圈连续转动，每圈减 1 秒，键盘可依次按方向键。时间归零后后滑 1 秒。</p><h3>倒地与起身</h3><p>倒地值达 5 强制倒地，无法受身。起身保护中可以移动，主动出招会立即结束保护。</p><button class=primary onclick="closeGuide()">知道了</button></section></div>`)
}
function closeGuide(){$('manual')?.remove()}
// Role changes apply together so neither side gets a free action when switching.
function trainingTools(exitOnly=false){
 return `<div id=trainingTools class="${exitOnly?'exitOnly':''}">
 ${exitOnly?'':`<button id=lessons onclick="openLessons()">${icon('M3 5q4-2 9 0 5-2 9 0v15q-5-2-9 0-5-2-9 0zM12 5v15')}${lesson?'课程目录':'出招教程'}</button>
 ${lesson?'<button id=stopLesson onclick="start(true)">结束教学</button>':'<button id=settings onclick="openSettings()">'+icon('M4 7h6m4 0h6M4 17h10m4 0h2M10 4v6h4V4zM14 14v6h4v-6z')+'训练设置</button>'}`}
 <button id=leave onclick="menu()" aria-label="退出训练">${icon('M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5')}退出</button></div>`
}
function openSettings(){
 if(!training||state!=='play')return
 state='settings';resetInput();touch.style.display='none'
 // Keep Exit above the settings backdrop, outside the fixed HUD's stacking context.
 const tools=$('trainingTools')
 tools.classList.add('exitOnly')
 ui.append(tools)
 const next={...practiceOptions,hard:aiDifficulty==='hard'}
 const choice=(id,title,off,on)=>`<div class=choice><span>${title}</span>
 ${[off,on].map((label,i)=>`<button data-option="${id}" data-value="${i}" aria-pressed="${next[id]===!!i}">${label}</button>`).join('')}</div>`
 ui.insertAdjacentHTML('beforeend',`<div class=shade id=practicePanel><section class=sheet role=dialog aria-label="训练设置">
 <div class="row spread"><h2>训练设置</h2><button class=tool aria-label="关闭" onclick="closeSettings()">${closeIcon}</button></div>
 ${choice('playerAI','我方','玩家','AI')}${choice('enemyAI','敌方','木桩','AI')}${choice('hard','AI 难度','中等','困难')}${choice('debug','指令记录','关闭','开启')}
 <button class=primary id=apply>继续训练</button></section></div>`)
 const changed=()=>['playerAI','enemyAI'].some(k=>next[k]!==practiceOptions[k])||
  (next.playerAI||next.enemyAI)&&next.hard!==(aiDifficulty==='hard')
 for(const option of $('practicePanel').querySelectorAll('[data-option]'))option.onclick=()=>{
  const key=option.dataset.option
  next[key]=option.dataset.value==='1'
  for(const b of option.parentNode.querySelectorAll('button'))b.setAttribute('aria-pressed',b===option)
  txt('apply',changed()?'应用并重新开始':'继续训练')
 }
 $('apply').onclick=()=>{
  const restart=changed()
  aiDifficulty=next.hard?'hard':'medium'
  for(const k of Object.keys(practiceOptions))practiceOptions[k]=next[k]
  if(restart)start(true)
  else closeSettings()
 }
}
function closeSettings(){
 state='play';hud();drawHud();camera(0);syncLayout()
}
const inputNames={j:'射击',k:'格斗',i:'特格Ⅰ',u:'特射Ⅰ',o:'特格Ⅱ',l:'特射Ⅱ',space:'推进区',
 shift:'冲刺',step:'垫步',recover:'受身',c:'射击蓄力',v:'格斗蓄力',sweep:'断界'}
const inputResults={
 pending:'等待执行',natural:'已出招',deploy:'已部署',dash:'已冲刺',step:'已垫步',summon:'已召回',
 branch:'已派生',cancel:'已取消衔接',seed:'星燃启动',escape:'已脱离',counter:'已反击',guard:'防御',
 tech:'已受身',rise:'已起身',unassigned:'空槽','no-edge':'无取消路线',locked:'状态锁定',
 closed:'窗口已关',miss:'未命中',protected:'目标受保护',expired:'超时',stale:'前招已结束',
 replaced:'被替换',overflow:'队列已满',cancelled:'触摸中断',reset:'已重置',interrupted:'被打断',
 'form-change':'换装',clash:'拼刀','clash-end':'拼刀结束',resource:'资源不足'}
function drawInputLog(){
 const log=$('inputLog')
 if(!log)return
 const active=[...holds.values()].map(h=>inputNames[h.candidate]||'空白').join(' + ')
 const recent=P.history.filter(e=>e.type==='command').slice(-3).reverse()
 const lines=recent.map(e=>{
  const origin=e.origin&&e.zone!==e.origin?inputNames[e.origin]+'→':''
  const target=inputNames[e.zone]||inputNames[e.k]||e.k
  return origin+target+' · '+(e.queuedAt==null?'未入队':'入队')+' · '+(e.reason||inputResults[e.result]||e.result)
 })
 txt('inputLog',['当前区域　'+(active||'—'),...lines].join('\n'))
}
function hud(){
 clearCoachTargets()
 const manualControl=controller(P)==='player'&&!restartIn
 const role={player:'1P',dummy:'木桩',ai:'AI '+difficultyLabel()}
 ui.innerHTML=`<section id=hud class="${training?'practice':''}${lesson?' coaching':''}">
 ${training?trainingTools():''}
 ${lesson?coachMarkup():training&&practiceOptions.debug?'<div id=inputLog></div>':''}
 <div id=impact></div><div class=health>${[P,E].map((b,i)=>`${i?'<button id=pause onclick="pause()" aria-label="暂停">'+icon('M8 5v14m8-14v14')+'<span id=clock></span></button>':''}<div class=life style="--col:${i?'#ff6156':'#5cf5ec'}"><div class=row><span class=code>${role[controller(b)]}</span>${pilots[b.id].name}<small id=cost${i} style="margin-left:6px;color:#ffe090"></small><strong id=hp${i}></strong></div><div class=track><b id=lag${i}></b><i id=bar${i}></i></div></div>`).join('')}</div>
 <div id=lock><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.7"><path d="M30 8A46 46 0 0 0 8 30M8 70A46 46 0 0 0 30 92M70 92A46 46 0 0 0 92 70M92 30A46 46 0 0 0 70 8M0 50h12m76 0h12M50 0v12m0 76v12"/></svg><small></small></div>
 <div id=feedback></div><div id=callout></div><div id=meters><div id=form></div><div id=move></div><div id=reload class=minor></div></div>
 <div id=boost role=meter aria-label="推进" aria-valuemin="0"><i></i><b>OH</b></div>
 <div id=loadout></div><div id=keys ${manualControl?'':'hidden'}>${['J 射击','K 格斗','U/L 特射','I/O 特格','Shift 推进','空格 升空','Esc 暂停'].map(s=>'<span><kbd>'+s.split(' ')[0]+'</kbd> '+s.split(' ')[1]+'</span>').join('')}</div></section>`
 touch.style.display=mobile&&manualControl?'block':'none';lastCombo=''
}
let lastCombo=''
function txt(id,t){const el=$(id);if(el.textContent!==String(t))el.textContent=t}
// Read the live node so a rebuilt HUD never inherits stale cached values.
function hudAttr(el,key,value){
 const next=String(value)
 if(el.getAttribute(key)!==next)el.setAttribute(key,next)
}
const slotLabels={j:'射',k:'格',u:'射Ⅰ',l:'射Ⅱ',i:'格Ⅰ',o:'格Ⅱ'}
function availability(k){
 const m=P.spec.moves[P.spec.slots[k]]
 if(!m)return ['—',0]
 if(m.summon){
  const r=P.racks.find(r=>r.form===m.summon)
  if(P.recall)return [P.recall===r?'飞行':'等待',0]
  return r.state==='launch'?['射出',0]:r.state==='reserve'?['投送',1]:['就绪',1]
 }
 if(m.parry)return P.guard?[P.guard.toFixed(1)+'s',1]:P.guardCD?[P.guardCD.toFixed(1)+'s',1-P.guardCD/rules.parry.cooldown]:['就绪',1]
 if(m.seed)return P.seed?[P.seed.toFixed(1)+'s',P.seed/rules.orbit.duration]:[Math.floor(P.gauge/rules.orbit.seed*100)+'%',P.gauge/rules.orbit.seed]
 if(m.pool){
  const p=P.pools[m.pool],fraction=p.reload?p.elapsed/p.reload:0
  const ready=!m.deploy||(!P.podWait&&P.drones.some(d=>!d.mode))
  return [p.n+'/'+p.max,ready?(p.n+fraction)/p.max:0]
 }
 if(m.boost)return [m.boost+' BP',Math.min(1,P.energy/m.boost)]
 return ['∞',1]
}
function drawLoadout(){
 const panel=$('loadout')
 if(panel.dataset.form!==P.form){
  panel.dataset.form=P.form
  panel.innerHTML=Object.keys(slotLabels).filter(k=>P.spec.slots[k]).map(k=>{
   const m=P.spec.moves[P.spec.slots[k]],tone=k==='k'||k==='i'||k==='o'?'#ffb284':'#6efbf1'
   return `<div class=slot id="slot-${k}" style="--tone:${tone}"><b>${slotLabels[k]}</b><span id="weapon-${k}">${m.name}</span><strong id="ammo-${k}"></strong><i></i></div>`
  }).join('')
  highlightTargets()
 }
 for(const k of Object.keys(slotLabels)){
  const [amount,progress]=availability(k),row=$('slot-'+k)
  if(row){
   txt('ammo-'+k,amount)
   row.lastElementChild.style.width=clamp(progress*100,0,100)+'%'
   row.classList.toggle('empty',progress===0)
  }
  const fill=$('fill-'+k)
  if(fill)hudAttr(fill,'y',((k==='i'||k==='o')?171:300)-165*progress)
 }
 // A drag can charge both its original button and sword U.
 let sweep=0,ready=''
 if(P.form==='sword')for(const h of holds.values())if(!h.blocked)sweep=Math.max(sweep,swordCharge(h))
 for(const k of ['j','k','u']){
  const row=$('slot-'+k),pct=Math.floor(100*(k==='u'?sweep:chargeLevel(k)))
  if(k!=='u')touch.querySelector('[data-k='+k+']').style.setProperty('--charge',pct+'%')
  if(!row)continue
  // Keep tap labels steady. The rings still track the entire hold.
  if(pct<5||grapple?.t===P){
   if(row.hasAttribute('data-charge')){
    row.removeAttribute('data-charge')
    row.style.removeProperty('--progress')
    txt('weapon-'+k,P.spec.moves[P.spec.slots[k]].name)
   }
   continue
  }
  const name=k==='u'?'断界':k==='k'?'照射':P.id===2?(grapple?'终结':'日冕'):P.id?(P.seed?'彩虹炮':'连结'):'分离'
  txt('weapon-'+k,name)
  hudAttr(row,'data-charge',pct===100?'full':'building')
  if(row.style.getPropertyValue('--progress')!==pct+'%')row.style.setProperty('--progress',pct+'%')
  if(pct===100)ready+=(ready?' · ':'')+name
 }
 const tag=$('lock').lastElementChild
 if(ready)hudAttr(tag,'data-ready',ready+' 已满')
 else if(tag.hasAttribute('data-ready'))tag.removeAttribute('data-ready')
 txt('reload',P.recall?forms[P.recall.form].name+'装备接近中':'')
}
function drawHud(){
 for(const [i,b] of [P,E].entries()){txt('cost'+i,training?'':b.budget+' COST');txt('hp'+i,b.hp);$('bar'+i).style.width=$('lag'+i).style.width=b.hp/6+'%'}
 txt('clock',training?'∞':Math.ceil(Math.max(0,time)))
 txt('form',pilots[P.id].name+' · '+(P.seed?(P.blink?'星燃 · 瞬身就绪':'星燃'):P.spec.name))
 const boost=$('boost'),ratio=clamp(P.energy/P.maxBP,0,1)
 hudAttr(boost,'data-state',ratio<=0?'overheat':P.recharging&&ratio<1?'refill':ratio<.25?'low':'normal')
 boost.firstElementChild.style.height=ratio*100+'%'
 hudAttr(boost,'aria-valuemax',P.maxBP)
 hudAttr(boost,'aria-valuenow',Math.round(P.energy))
 drawInputLog()
 const status={capture:'捕缚',launch:'击飞 · 推进受身',knockdown:'倒地',forcedDown:'强制倒地',
  prone:P.forced?'强制倒地':'倒地 · 推进起身',rising:'起身',stagger:'硬直',recoil:'硬直',landing:'落地硬直'}
 txt('move',status[phaseOf(P)]||(P.inv?'保护 '+P.inv.toFixed(1)+'s':P.message>0?P.label:''))
 drawLoadout()
 if(lesson)drawCoach()
 const intro=countdown||(!training&&!clash&&matchAge<.78)
 $('callout').classList.toggle('intro',!!intro&&!grapple)
 $('hud').classList.toggle('duel',!!clash)
 $('callout').classList.toggle('grip',!!grapple||!!clash)
 if(clash)$('callout').style.setProperty('--time',100*(1-clash.intro/rules.clash.intro)+'%')
 if(grapple)$('callout').style.setProperty('--time',100*grapple.left/rules.grapple.duration+'%')
 let message=''
 if(grapple){
  const g=grapple
  message=(g.b===P?'追击 '+g.count+'/'+rules.grapple.limit+'　蓄射终结':(mobile?'摇杆转圈':'方向键转圈')+' · '+Math.floor(Math.abs(g.arc)*50/Math.PI)+'%')+'　'+g.left.toFixed(1)+'s'
 }else if(armored(E)&&E.attack.move.wind-E.attack.age<=rules.grapple.stepWindow)message='垫步脱离！'
 else if(P.reaction==='skid')message='脱身滑行'
 else if(restartIn)message='K.O.　'+Math.ceil(restartIn)+' 秒后重开'
 else if(state==='finish')message=time?'K.O.':'TIME UP'
 else if(countdown)message=Math.ceil(countdown)
 else if(P.respawn||E.respawn)message=(P.respawn?'我方':'对手')+'再出击 · '+Math.ceil(P.respawn||E.respawn)
 else if(clash){
  const bp=Math.floor(P.energy)+' / '+Math.floor(E.energy)+' BP'
  const counter=!P.id&&chargeLevel('j')>=1&&P.energy>=rules.pack.counter.cost
  const hint=counter?'松射击反击':P.energy<rules.clash.escape?'推进不足':mobile?'双击推进脱离':'Shift 脱离'
  message=clash.intro?'拼刀　'+bp+'　'+clash.intro.toFixed(1)+'s':'可操作　'+bp+'　'+hint
 }
 else if(intro)message='SHIT!'
 else if(training&&!lesson&&matchAge<.78)message='自由训练'
 else if(P.down)message=P.reaction==='rising'?'起身':P.forced?'强制倒地':'击倒'
 txt('callout',message)
 const pursuit=P.outDisc
 const follow=!!pursuit||!!P.link&&!E.down&&!E.inv&&E.hp>0
 const edges=P.link?P.spec.links[P.link.key]:[]
 // Allow one simulation step before the follow-up can start. Travel, other
 // weapons and a tech may still interrupt a route, even inside this window.
 const risk=follow&&!pursuit&&(!E.reaction||E.stun<=Math.max(...edges.map(e=>P.spec.moves[e.to].wind))+combatStep)
 $('lock').classList.toggle('follow',follow&&!risk)
 touch.querySelector('[data-k=k]').classList.toggle('follow',follow&&!risk)
 const cue=pursuit?'格斗 · 接突刺　'+Math.max(0,pursuit.recallAt-combatTime).toFixed(1)+'s':follow?
  edges.map(e=>(e.front?'前+':'')+slotLabels[e.key]).join(' / ')+(risk?' · 可被反击':' · 续招'):''
 const score=(E.chainTime>0?`<b>${E.hits}</b> HIT<small>${E.sum} 伤害　${E.lastHit}</small>`:'')+(cue?`<em class="${risk?'risk':''}">${cue}</em>`:'')
 if(score!==lastCombo){$('feedback').innerHTML=lastCombo=score}
 $('impact').style.opacity=Math.min(.6,P.hit*3)
}
function modal(paused){
 resetInput();touch.style.display='none'
 let reason=scoreOf(P)===scoreOf(E)?'平局':scoreOf(P)>scoreOf(E)?'胜利':'落败'
 ui.innerHTML=`${training?trainingTools(true):''}<div class=shade><section class=sheet><div class=code>${paused?'PAUSED':time<=0?'TIME UP':'KNOCK OUT'}　 /　 SKYLINE VS</div>
 <h2>${paused?(training?'训练暂停':'对战暂停'):reason}</h2><p>${pilots[P.id].name}　${P.hp} HP · ${Math.round(scoreOf(P))} COST　　 vs　　${pilots[E.id].name}　${E.hp} HP · ${Math.round(scoreOf(E))} COST</p>
 <div class=score><div>最高连击<b>${P.bestHit}</b></div><div>最高连伤<b>${P.bestDmg}</b></div><div>动作取消<b>${P.cancels}</b></div></div>
 <div class="row tools"><button class=primary onclick="${paused?'pause()':'start(false)'}">${paused?'继续':'再战一局'}</button>${paused?'<button class=minorBtn onclick="manual()">操作指南</button>':''}<button class=minorBtn onclick="menu()">重选机体</button></div>
 </section></div>`
}
function pause(){
 if(study&&state==='menu'&&!$('manual')){menu(0);return}
 if(state==='settings'){closeSettings();return}
 if($('manual')){closeGuide();return}
 if(state==='play'||state==='ready'){state='pause';modal(true)}
 else if(state==='pause'){state=countdown?'ready':'play';audio();hud();drawHud();camera(0)}
 syncLayout()
}
onblur=()=>{if(state==='play'||state==='ready')pause();resetInput()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='play'||state==='ready'))pause()})
