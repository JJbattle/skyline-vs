// Sweep human input delays without rendering or waiting on a real device.
const assert=require('node:assert/strict')
const rows=require('./headless.cjs')(()=>{
   soundOn=false
   const data=[]
   for(const form of ['force','sword'])for(const enemy of [1,2]){
    const row={form,enemy,windows:[]}
    for(let gap=0;gap<=60;gap++){
     pick=0;rival=enemy;start(true);changeForm(P,form)
     submit(P,'k')
     for(let i=0;i<45&&!E.hits;i++)simulate(.01)
     if(!E.hits||E.reaction!=='stagger')throw Error('missing first hit')
     let result='miss',first= combatTime,requested=false
     for(let i=0;i<130;i++){
      if(!requested&&combatTime-first>=gap*.01-1e-6){submit(P,'k');requested=true}
      if(!E.reaction&&!E.attack&&!E.pending.length)submit(E,'k')
      const free=!E.reaction||E.stun<=.01+1e-7
      simulate(.01)
      if(clash){result='clash';break}
      if(P.hp<600){result='punished';break}
      if(E.hits>=2){result=free?'gap':'confirmed';break}
     }
     let prev=row.windows.at(-1)
     if(prev?.result===result)prev.end=gap*10
     else row.windows.push({result,start:gap*10,end:gap*10})
    }
    data.push(row)
   }
   menu(0)
   return data
  })
const result=JSON.parse(JSON.stringify(rows))
  console.log(JSON.stringify(result))
  for(const r of result){
   assert.deepEqual(r.windows[0],{result:'confirmed',start:0,end:330})
   assert.equal(r.windows[1].result,'gap')
   assert.equal(r.windows.at(-1).result,'punished')
   assert.deepEqual(r.windows[2],r.enemy===1?{result:'clash',start:550,end:550}:{result:'clash',start:480,end:480})
   assert.equal(r.windows.length,4)
  }
