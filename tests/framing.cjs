// Project real rig joints through the bundled camera. No WebGL or DOM.
const run=require('./headless.cjs')
console.log(run(()=>{
 const views=[[568,320],[667,375],[844,390],[960,440],[1024,768],[1366,768]]
 const results=[]
 for(const [width,height] of views){
  C.aspect=width/height
  const project=p=>p.clone().project(C).multiply(new V(.5,-.5,1)).add(new V(.5,.5,0))
  const stats={width,height,checks:0,top:1,bottom:0,left:1,right:0,contactTop:1,crown:1,closest:null}
  for(const id of [0,1,2])for(const foe of [0,1,2]){
   if(foe===id)continue
   for(const form of (id&&foe?['base']:['force','sword','blast'])){
    pick=id;rival=foe;start(true)
    for(const b of bots)if(!b.id)changeForm(b,form)
    const slot=b=>b.form==='blast'?'i':'k'
    const wait=b=>Math.ceil(b.spec.moves[b.spec.slots[slot(b)]].wind*100)
    const gap=wait(E)-wait(P)
    for(let i=0;i<70&&!clash;i++){
     if(i===Math.max(0,gap))submit(P,slot(P))
     if(i===Math.max(0,-gap))submit(E,slot(E))
     simulate(.01)
    }
    if(!clash)throw Error('no clash '+[id,foe,form])
    const before=matchAge
    for(let i=0;i<90;i++){
     simulate(.01);drawBattle(.01)
     if(i%10===0||i===55)sample()
    }
    if(matchAge!==before)throw Error('camera advanced gameplay')
    function sample(){
     const at=project(contactLight.position)
     stats.contactTop=Math.min(stats.contactTop,at.y)
     if(Math.abs(at.x-.5)>.18||at.y>.58||at.y<.27)throw Error('contact')
     for(const b of bots){
      let helmet
      b.base.traverseVisible(o=>{if(o.name==='Helmet')helmet=o})
      if(!helmet)throw Error('helmet '+b.id)
      const head=project(helmet.getWorldPosition(zero())),foot=project(b.p)
      const parts=[helmet]
      if(b.id===2)parts.push(b.base.getObjectByName('Mane'),b.base.getObjectByName('Parrot'))
      for(const part of parts)part.updateWorldMatrix(true,true)
      for(const part of parts)part.traverseVisible(o=>{
       if(!o.isMesh)return
       const pos=o.geometry.attributes.position
       for(let i=0;i<pos.count;i++){
        const pt=project(new V().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld))
        if(pt.y<stats.crown){
         stats.crown=pt.y;stats.closest=[id,foe,form,b.id,pt.x]
        }
       }
      })
      stats.top=Math.min(stats.top,head.y)
      stats.bottom=Math.max(stats.bottom,foot.y)
      stats.left=Math.min(stats.left,head.x)
      stats.right=Math.max(stats.right,head.x)
      if(b.id===2){
       const fist=b.base.getObjectByName('Wrist_R').getWorldPosition(zero())
       if(Math.abs(fist.distanceTo(contactLight.position)-.26)>.001)throw Error('fist')
      }
      if(b.tip){
       const origin=b.tip.parent.getWorldPosition(zero()),tip=b.tip.getWorldPosition(zero())
       if(!swept(origin,tip,contactLight.position,.05))throw Error('edge '+[id,foe,form,b.id])
      }
      stats.checks++
     }
    }
   }
  }
  if(stats.crown<.255||stats.bottom>.96||stats.left<.32||stats.right>.68)throw Error(JSON.stringify(stats))
  results.push(stats)
 }
 return JSON.stringify(results,(_k,v)=>typeof v==='number'?+v.toFixed(3):v)
}))
