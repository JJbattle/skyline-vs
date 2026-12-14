const $=id=>document.getElementById(id)
const icon=(s,fill=false)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+s+'"/></svg>'
const arrow=icon('M5 6l6 6-6 6m8-12 6 6-6 6'),closeIcon=icon('M6 6l12 12M18 6L6 18')
const pilots=[
 {name:'赤焰',code:'CR-17　 /　 CINDER',class:'近战换装型',colour:'#ff784c',desc:'用上挑斩把对手挑向空中，再冲刺追击。切到速射形态，双翼展开，射速翻倍。',ratings:[5,3,4],symbol:icon('M3 3l8 5v6l-5-4zM21 3l-8 5v6l5-4zM7 14l5 4 5-4-5 8z',true)},
 {name:'星环',code:'AX-06　 /　 ORBIT',class:'全向游击型',colour:'#57edff',desc:'部署六枚浮游单元交替追射。拉开距离侧移牵制，近身时用回旋斩反击。',ratings:[3,5,5],symbol:icon('M12 2l4 3-4 4-4-4zM3 8l5 3v6l-5-3zM21 8l-5 3v6l5-3zM12 15l3 4-3 3-3-3z',true)}
]
let bots=[robot(0),robot(1)],P,E,state='menu',training=false,pick=0,age=0,time=99,soundOn=true,ac,turned=0,dragStart=null
let mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
document.body.classList.toggle('mobile',mobile)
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
function menu(i=pick){
 state='menu';pick=i;turned=0;resetInput();clearFx();touch.style.display='none'
 const pi=pilots[i]
 for(const b of bots){b.base.visible=b.shadow.visible=b.id===i;b.p.set(0,0,0);b.base.rotation.y=0;b.pose({menu:true,selected:true,time:age})}
 ui.innerHTML=`<div class=cover style="--accent:${pi.colour}">
 <div class="bar row spread"><div class="logo"><svg viewBox="0 0 64 44" fill="currentColor"><path d="M0 4h60L32 40H20L41 14H10zm12 15h20L22 31z"/></svg><div>晴空交锋<span>SKYLINE VS</span></div></div>
 <div class="row tools"><button class=tool title="音效开关" aria-label="音效开关" id=audio onclick="toggleSound()">${soundIcon()}</button>
 <button class=tool aria-label="操作指南" onclick="manual()">${icon('M3 5q4-2 9 0 5-2 9 0v15q-5-2-9 0-5-2-9 0zM12 5v15')}<span>操作指南</span></button>
 ${location.protocol==='file:'?'':'<a class=tool aria-label="离线下载" href="skyline.zip" download>'+icon('M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5')+'<span>离线下载</span></a>'}</div></div>
 <section class=bio><div class="code kicker">${pi.code}</div><h1>${pi.name}</h1><div class=tag>${pi.class}</div>
 <p>${pi.desc}</p><div class=stats>${['格斗','射击','机动'].map((n,j)=>'<div>'+n+'<b style="--value:'+pi.ratings[j]*20+'%"></b></div>').join('')}</div>
 <div class=chooser>${pilots.map((q,j)=>`<button class="pick ${i===j?'on':''}" style="--paint:${j?'#1397d6':'#ea4b31'}" onclick="audio();beep(410,680);menu(${j})" aria-pressed="${i===j}">${q.symbol}${q.name}<small>0${j+1}</small></button>`).join('')}</div></section>
 <div class="row startrow"><button class=primary id=go onclick="start(false)">开始对战 ${arrow}</button><button class=minorBtn id=practice onclick="start(true)">自由训练</button></div>
 <div class="drag row">${icon('M5 8l-3 4 3 4m14-8 3 4-3 4M2 12h20')}拖动旋转机体</div>
 <div class=map><span class=code>01　/　CAMPUS</span><div class=row>${icon('M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13zM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0')}明德书院 · 运动场</div></div></div>`
}
const surface=R.domElement
surface.onpointerdown=e=>{if(state==='menu'){dragStart=[e.clientX,turned];surface.setPointerCapture(e.pointerId)}}
surface.onpointermove=e=>{if(dragStart&&state==='menu')turned=dragStart[1]+(e.clientX-dragStart[0])*.014}
surface.onlostpointercapture=()=>dragStart=null
function manual(){
 if($('manual'))return
 const rows=[
 ['WASD / 摇杆','前后靠近或拉开，左右绕行'],
 ['空格 / 升空','按住飞行，落地回能'],
 ['Shift / 冲刺','或双击升空，取消出招后摇'],
 ['双点方向','快速垫步，可短暂闪避'],
 ['后 → 前 / G','0.34 秒内从后转前，消耗 12 推进短暂防御'],
 ['J / 射击','按住连续射击'],
 ['K / 格斗','连按三次，第二击按后可挑空'],
 ['前 / 后 + 格斗','突刺 / 挑空，接格斗可追击'],
 ['左或右 + 格斗','侧移回旋斩'],
 ['U / J + K','副射 · 赤焰扇射，星环交叉射'],
 ['I / K + 空格','特格 · 赤焰俯冲，星环双刃旋斩'],
 ['L / J + 空格','特技 · 赤焰换装，星环浮游齐射'],
 ['Esc / 顶部计时器','暂停、查看招式、重选机体']
 ]
 ui.insertAdjacentHTML('beforeend',`<div id=manual class=shade><section class=sheet><div class="row spread sticky"><h2>操作指南</h2><button class=tool aria-label="关闭" onclick="closeGuide()">${closeIcon}</button></div><p>自动锁定对手。99 秒内优先击破对方，超时比较剩余耐久。手机建议横屏，左手推摇杆，右手点招式，可多指操作。</p>${rows.map(([a,b])=>'<div class=line><b>'+a+'</b><span>'+b+'</span></div>').join('')}<h3>试一套空中连击</h3><p>在黄色锁定圈内，向后推摇杆并点格斗，命中后松开方向，连点两次格斗。也可命中后按冲刺取消动作，再接特格。连续命中伤害递减，倒地后短暂保护。</p><p>冲刺消耗 24 推进，垫步消耗 14。射击后按冲刺可以立即再射。副射、特格与特技独立冷却。训练场的对手不还击，倒下或脱战后自动恢复。</p><button class=primary onclick="closeGuide()">知道了</button></section></div>`)
}
function closeGuide(){$('manual')?.remove()}
function hud(){
 ui.innerHTML=`<section id=hud><div id=impact></div><div class=health>${[P,E].map((b,i)=>`${i?'<button id=pause onclick="pause()" aria-label="暂停">'+icon('M8 5v14m8-14v14')+'<span id=clock></span></button>':''}<div class=life style="--col:${i?'#ff6156':'#5cf5ec'}"><div class=row><span class=code>${i?(training?'训练':'CPU'):'1P'}</span>${pilots[b.id].name}<strong id=hp${i}></strong></div><div class=track><b id=lag${i}></b><i id=bar${i}></i></div></div>`).join('')}</div>
 <div id=lock><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.7"><path d="M30 8A46 46 0 0 0 8 30M8 70A46 46 0 0 0 30 92M70 92A46 46 0 0 0 92 70M92 30A46 46 0 0 0 70 8M0 50h12m76 0h12M50 0v12m0 76v12"/></svg><small></small></div>
 <div id=feedback></div><div id=callout></div><div id=meters><div class="row spread"><span id=form></span><span id=energy></span></div><div class=track><i id=power></i></div><div id=move></div><div id=reload class=minor></div></div>
 <div id=keys>${['J 射击','K 格斗','U 副射','I 特格','L 特技','Shift 冲刺','空格 升空','Esc 暂停'].map(s=>'<span><kbd>'+s.split(' ')[0]+'</kbd> '+s.split(' ')[1]+'</span>').join('')}</div></section>`
 touch.style.display=mobile?'block':'none';lastCombo=''
}
let lastCombo=''
function txt(id,t){const el=$(id);if(el.textContent!==String(t))el.textContent=t}
function drawHud(){
 for(const [i,b] of [P,E].entries()){txt('hp'+i,b.hp);$('bar'+i).style.width=$('lag'+i).style.width=b.hp/6+'%'}
 txt('clock',training?'∞':Math.ceil(Math.max(0,time)))
 txt('form',P.id?'星环 · 游击':P.mode?'赤焰 · 速射':'赤焰 · 格斗')
 txt('energy','BP '+Math.floor(P.energy));$('power').style.width=P.energy+'%';$('power').style.background=P.energy<24?'#ff9d49':'var(--c)'
 txt('move',P.down?'倒地保护':P.stun?'受击硬直':P.message>0?P.label:'')
 let cds=['sub','ultra','special'].map((k,i)=>[mobile?['副射','特格','特技'][i]:['U','I','L'][i],P[k]?P[k].toFixed(1):'●'])
 txt('reload',cds.map(x=>x.join(' ')).join('　'))
 if(mobile){['u','i','l'].forEach((k,i)=>{let btn=touch.querySelector('[data-k='+k+']');let str=cds[i][1]==='●'?cds[i][0]:cds[i][1];if(btn.textContent!==str)btn.textContent=str})}
 txt('callout',time>98.25?(training?'自由训练':'开战'):P.stun&&P.down?'击倒':'')
 const follow=P.next>0&&!E.down&&!E.inv&&E.hp>0
 $('lock').classList.toggle('follow',follow)
 touch.querySelector('[data-k=k]').classList.toggle('follow',follow)
 const cue=follow?(P.chain===1?'再按格斗 · 后推挑空':'再按格斗 · 击飞'):''
 let score=E.chainTime>0?`<b>${E.hits}</b> HIT<small>${E.sum} 伤害　${E.lastHit}</small>${cue?`<em>${cue}</em>`:''}`:''
 if(score!==lastCombo){$('feedback').innerHTML=lastCombo=score}
 $('impact').style.opacity=Math.min(.6,P.hit*3)
}
function modal(paused){
 resetInput();touch.style.display='none'
 let reason=P.hp===E.hp?'平局':P.hp>E.hp?'胜利':'落败'
 ui.innerHTML=`<div class=shade><section class=sheet><div class=code>${paused?'PAUSED':time<=0?'TIME UP':'KNOCK OUT'}　 /　 SKYLINE VS</div>
 <h2>${paused?(training?'训练暂停':'对战暂停'):reason}</h2><p>${pilots[P.id].name}　${P.hp} HP　　 vs　　${pilots[E.id].name}　${E.hp} HP</p>
 <div class=score><div>最高连击<b>${P.bestHit}</b></div><div>最高连伤<b>${P.bestDmg}</b></div><div>冲刺取消<b>${P.cancels}</b></div></div>
 <div class="row tools"><button class=primary onclick="${paused?'pause()':'start(false)'}">${paused?'继续':'再战一局'}</button>${paused?'<button class=minorBtn onclick="manual()">操作指南</button>':''}<button class=minorBtn onclick="menu()">重选机体</button></div>
 </section></div>`
}
function pause(){if($('manual')){closeGuide();return}
 if(state==='play'){state='pause';modal(true)}
 else if(state==='pause'){state='play';audio();hud();drawHud()}
}
onblur=()=>{if(state==='play')pause();resetInput()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
