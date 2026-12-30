// Durations in seconds, distances in world units. A hit is [damage, scaling points, down value, reaction].
// Provisional timings for this 1v1 ruleset. Input gestures use ms, simulation uses seconds.
const rules={
 // v0.3 trial settings. Form costs include the initial sortie.
 match:{budget:6000,cost:[2000,3000,3000],wait:1.6,height:12,shield:1.25},
 comboShot:{bind:1,sweepCharge:.72,stride:2.5,reach:14,halfAngle:1.39,
   count:5,first:.36,gap:.29,rise:8,hang:.34},
 grapple:{duration:5,escape:1,turnMin:.82,turnSpread:.88,stepWindow:.25,slide:1,charge:1.8,interval:.44,limit:3,
  fist:[36,7,0],palm:[27,5,0],finish:[172,30,5,'slam']},
 parry:{cooldown:5,duration:[2,1.5,.85],front:.34},blink:{tax:.6,distance:7,protect:.23},
 spawn:28,trainingSpawn:5,trainingRestart:3,limit:180,down:5,minScale:.1,combo:1.25,follow:.55,
 input:{tap:265,guard:340,chord:90,primary:65,slop:9,settlePx:2,
        buffer:.3,natural:.09,charged:.56,motion:.17,history:48,capacity:6},
 // Trial values: BP per world unit and total seconds after the last active window.
 meleeTrial:{rate:.75,lock:.15,orbit:.30,force:.35,sword:.40,side:.42,thrust:.50,heavy:.60},
 action:{windMin:.045,recover:.065,stopAt:4.2,offset:3.45,body:1.15,sideSpeed:14,
         verticalSpeed:52,meleePause:.037,downPause:.075,cancelWindow:.22,cancelScale:.85},
 hurt:{shot:.21,melee:.46,cinderLink:.55,lift:.63,capture:.48,launch:.22,techAfter:.18,
       prone:.44,forced:.72,earlyRise:.18,rise:.26,protect:.9,techProtect:.2,
       knockSpeed:30,liftSpeed:14,skySpeed:24,skyPush:13,launchSpeed:9,slamSpeed:19,launchPush:23,meleePush:4,
       shotPush:2,capturePush:28,captureSpeed:11,friction:3.8},
 motion:{nd:24,ndTime:.23,step:14,stepTime:.17,stepSpeed:35,tech:12,techSpeed:17,
         recharge:49,delay:.56,meleeDelay:.12,jumpSpeed:13.6,jumpDrain:30,jumpDelay:.28,
         fall:23,ceiling:17,land:.105,emptyLand:.32,accel:96,turn:155,
         guard:12,guardTime:.46,guardDelay:.58,guardCD:.92,recoil:.25},
 clash:{intro:1,impact:9,drain:18,escape:18,distance:9,stun:.23,aiEscape:.9},
 pack:{charge:2,speed:45,returnSpeed:14,acceleration:34,radius:1.6,delivery:1,
       counter:{cost:30,radius:14,hit:[105,25,3,'launch'],recoil:23},
       launch:[173,30,3,'launch'],recall:[75,20,1.5,'launch']},
 orbit:{charge:1.5,seed:50,duration:5,podInterval:.19,standby:6,
        lock:32,drain:.5,dash:1.32,gravity:.52}
}
const shot=(name,hit,options={})=>({
 name,hit,wind:.105,recovery:.27,speed:82,range:72,radius:.35,turn:1.15,pitch:2,
 count:1,interval:0,nd:.035,...options
})
const blade=(name,kind,hits,options={})=>({
 name,kind,hits,active:.065,wind:.205,recovery:.21,interval:.095,reach:16,speed:76,
 radius:3.4,power:1,nd:.045,...options
})
const branch=(key,to,front=false)=>({key,to,front,hit:true,open:0,window:rules.follow})
const cancel=(key,to,scale=rules.action.cancelScale)=>({key,to,scale,hit:false,open:0,window:rules.action.cancelWindow})
const detach={name:'装备分离',detach:true,interval:0,wind:.085,recovery:0,nd:.085}
const vulcan=shot('脉冲连射',[4,2,.18],{pool:'round',count:10,interval:.045,speed:97,recovery:.12})
const missile=shot('双发追踪',[60,28,1.4],{pool:'missile',count:2,speed:48,turn:4,pitch:4,spread:.28,wind:.18})
// Provisional per-tick values targeting the design's full, unscaled beam totals.
const beam=shot('双束照射',[43,7,.65],{count:10,interval:.065,beam:true,stop:true,wind:.29,recovery:.35,radius:1.1})
const rifle=shot('光束步枪',[80,30,2],{pool:'br'})
const boomerang=shot('回旋刃',[30,12,.8],{pool:'disc',returning:true,speed:57,range:23,radius:.9,turn:2.2})
const recallSlot=form=>({name:'召回'+({force:'空战',sword:'剑战',blast:'炮战'})[form],summon:form})
// Each pool is [capacity, seconds per round]. Zero interval means no refill.
const parry={name:'光束格挡',parry:true}
const forms={
 force:{
  name:'空战',lock:38,move:12,dash:49,gravity:36,charge:{j:rules.pack.charge},
  pools:{br:[10,3],disc:[1,3]},
  slots:{j:'br',k:'n1',u:'reflect',l:'split',i:'arc',o:'flank',c:'detach'},
  moves:{
   br:rifle,detach,
   reflect:shot('折光盾',[50,15,1],{pool:'br',reflect:true,count:2,interval:.14,wind:.16}),
   split:shot('错身射击',[80,25,2],{pool:'br',split:true,wind:.19,strafe:16}),
   arc:{...boomerang,recallDelay:1},
   flank:shot('振翼回射',[44,15,1],{boost:14,stop:true,count:2,wind:.16,interval:.085,reaim:true,recovery:.18,speed:89,strafe:26}),
   n1:blade('横斩','cut',[[55,15,1.2]]),
   n2:blade('返刃','back',[[64,12,1]]),
   n3:blade('裂空','finish',[[98,15,3,'down']]),
   side:blade('回旋斩','spin',[[61,16,1.3]]),
   front:blade('突进','thrust',[[70,18,1.5]],{reach:21,speed:92}),
   back:blade('挑空','rise',[[57,12,1,'lift']])
  },
  links:{
   br:[cancel('u','reflect'),cancel('l','split')],
   arc:[{...cancel('k','front'),afterRelease:true,window:1}],
   n1:[branch('k','n2')],side:[branch('k','n2')],back:[branch('k','n2')],
   front:[branch('k','n2')],n2:[branch('k','n3')]
  }
 },
 sword:{
  name:'剑战',lock:31,move:11.8,dash:48,gravity:38,charge:{j:rules.pack.charge},
  pools:{disc:[2,2.5],round:[60,.14],burst:[3,2]},
  slots:{j:'rapid',k:'n1',u:'twin',l:'burst',i:'lift',o:'parry',c:'detach',sweep:'sweep'},
  moves:{
   detach,parry,
   sweep:blade('断界','sweep',[[245,35,5,'sky']],{wind:.41,recovery:.9,nd:false,reach:rules.comboShot.stride,power:2,active:.12}),
   twin:{...boomerang,name:'定身飞镖',count:2,spread:.045,hit:[25,12,.8]},
   rapid:vulcan,burst:shot('三连射',[75,35,2],{pool:'burst',count:3,interval:.14}),
   n1:blade('双刃斩','cut',[[60,10,1]],{power:1.55}),
   n2:blade('交错斩','burst',[[46,6,.6],[46,6,.6]],{power:1.55}),
   n3:blade('终斩','finish',[[141,12,3,'down']],{power:1.6}),
   side:blade('侧斩','spin',[[86,16,1.5]],{power:1.45}),
   side2:blade('下斩','back',[[131,15,3,'down']],{power:1.45}),
   front:blade('双刃重压','dive',[[150,25,4,'slam']],{wind:.28,power:1.8}),
   lift:blade('回旋上挑','rise',[[45,10,.5],[45,10,.5],[111,12,1,'lift']],{power:1.6,boost:10,reach:20,speed:94}),
   slam:blade('追空下砸','dive',[[50,12,3,'slam']],{power:1.7})
  },
  links:{
   n1:[branch('k','n2'),branch('i','lift')],n2:[branch('k','n3'),branch('i','lift')],
   lift:[branch('k','slam',true),branch('i','slam',true)],side:[branch('k','side2')]
  }
 },
 blast:{
  name:'炮战',lock:44,move:8,dash:38,gravity:42,charge:{j:rules.pack.charge,k:1.9},
  pools:{heavy:[6,3.6],missile:[16,.85],lance:[1,4]},
  slots:{j:'heavy',k:'pair',u:'salvo',l:'lance',i:'pierce',o:'barrage',c:'detach',v:'stream'},
  moves:{
   detach,heavy:shot('双联重炮',[112,30,2.5],{pool:'heavy',count:2,wind:.265,stop:true,recovery:.46,radius:.7}),
   pair:missile,salvo:{...missile,name:'八连齐射',count:8,interval:.065,stop:true,hit:[60,42,1.4]},
   lance:shot('掷光矛',[40,10,1],{pool:'lance',speed:106,wind:.09}),
   pierce:blade('光矛突刺','thrust',[[80,16,1],[87,15,1]],{power:1.25,reach:20}),
   pierce2:blade('连续突刺','thrust',[[79,15,3,'launch']],{power:1.35}),
   barrage:shot('轮次炮击',[65,21,1.25],{pool:'heavy',count:4,interval:.15,stop:true,wind:.2,recovery:.49,radius:.76,speed:88,reaim:true}),
   stream:beam
  },links:{pierce:[branch('i','pierce2')]}
 },
 core:{
  name:'核心',lock:25,move:16,dash:54,gravity:19,charge:{},pools:{round:[60,.1]},
  slots:{j:'rapid',i:'escort',u:'force',o:'sword',l:'blast'},
  moves:{rapid:vulcan,escort:{...recallSlot('force'),name:'掩护召回'},force:recallSlot('force'),sword:recallSlot('sword'),blast:recallSlot('blast')},links:{}
 },
 shell:{
  name:'重装反击',lock:33,move:10,dash:43,gravity:40,charge:{j:rules.grapple.charge},
  pools:{gun:[7,2.5],wings:[6,1.65],siege:[1,6]},
  slots:{j:'gun',k:'n1',u:'wings',l:'siege',i:'grab',o:'parry',c:'sun'},
  moves:{
   gun:shot('掌心炮',[96,25,2],{pool:'gun',wind:.115,speed:87,radius:.5,turn:.95}),
   wings:shot('双星追击',[72,20,1.4],{pool:'wings',count:2,interval:.23,reaim:true,turn:6.2,pitch:6,speed:62,radius:.58,wind:.16}),
   sun:{...beam,name:'日冕重光',hit:[29,5,.42],wind:.31,interval:.085,count:12,recovery:.48,range:110,radius:2.15},
   siege:shot('破城炮',[175,35,5,'down'],{pool:'siege',stop:true,wind:.28,recovery:.42,radius:.94,speed:98,turn:.48}),
   parry:{...parry,name:'归甲'},
   grab:blade('镇岳擒抱','thrust',[[42,8,.2]],{boost:28,nd:false,power:1.55,wind:.48,reach:28,speed:64,radius:2.35,recovery:.59}),
   n1:blade('甲拳','cut',[[94,12,1.3]],{power:1.35,wind:.135,reach:15,speed:105}),
   n2:blade('挑肘','rise',[[100,12,1.2,'lift']],{power:1.4,wind:.155}),
   n3:blade('坠山','dive',[[126,18,3,'slam']],{power:1.6,wind:.27})
  },
  links:{gun:[cancel('u','wings'),cancel('l','siege')],
   n1:[branch('k','n2')],n2:[branch('k','n3')]}
 },
 orbit:{
  name:'游击',lock:48,move:13,dash:52,gravity:27,charge:{j:rules.orbit.charge},
  pools:{br:[10,3],pod:[10,6]},
  slots:{j:'br',k:'n1',u:'pod',l:'seed',i:'cross',c:'link',o:'parry'},
  moves:{
   br:rifle,link:shot('连结光束',[130,20,5],{speed:128,wind:.17,radius:.69}),
   full:{...beam,name:'彩虹大炮',hit:[25,3,.5],radius:1.6},
   pod:shot('浮游单元',[30,16,1],{pool:'pod',deploy:true,speed:64,turn:2.5}),
   seed:{name:'星燃',seed:true},
   parry,
   volley:shot('浮游连射',[13,3,.3,'float'],{speed:90,turn:3,radius:.65}),
   n1:blade('横斩','cut',[[40,16,1.7]]),
   n2:blade('返刃','back',[[40,10,.3]]),
   n3:blade('挑斩','rise',[[60,10,1,'lift']]),
   n4:blade('终斩','finish',[[90,10,1,'down']]),
   side:blade('绕斩','spin',[[40,16,1.7]]),
   side2:blade('双刃重斩','burst',[[40,10,.3],[70,10,1,'slam']]),
   forward:blade('四连突击','thrust',[[25,5,.25],[25,5,.25],[25,5,.5],[50,5,.5,'down']]),
   bd:blade('推进双刺','thrust',[[50,16,1.7],[70,10,.3,'slam']],{reach:26,wind:.25,speed:110}),
   cross:blade('穿身斩','burst',[[30,16,1.7],[70,10,.8,'launch']],{wind:.29,reach:21,boost:15,power:1.2})
  },
  links:Object.fromEntries(['n1','n2','n3','side'].map((key,n)=>[key,[
   branch('k','forward',true),branch('k',['n2','n3','n4','side2'][n])
  ]]))
 }
}
function redLock(b,t,move){return b.p.distanceTo(t.p)<=(b.seed?rules.orbit.lock:move?.lock??b.spec.lock)}
function boostCost(b,value){return b.seed?value*rules.orbit.drain:value}
function fillPools(b){
 b.pools={}
 for(const [key,[max,reload]] of Object.entries(b.spec.pools))b.pools[key]={max,n:max,reload,elapsed:0}
}
function updateResources(b,dt){
 for(const p of Object.values(b.pools)){
  if(p.n===p.max||!p.reload)continue
  p.elapsed+=dt
  while(p.elapsed+1e-9>=p.reload&&p.n<p.max){p.elapsed-=p.reload;p.n++}
  if(p.n===p.max)p.elapsed=0
 }
 if(b.id!==1)return
 if(b.seed)b.seed=Math.max(0,b.seed-dt)
 else b.gauge=Math.min(rules.orbit.seed,b.gauge+dt)
}
