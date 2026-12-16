// A fictional training campus. All decoration is drawn locally, including the sky.
const campusFrame = (() => {
  const PI = Math.PI, tau = PI * 2
  let seed = 62834
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  function paint(width,height) {
    const c = document.createElement('canvas')
    c.width = width; c.height = height
    return c.getContext('2d')
  }
  function material(c) {
    const t = new T.CanvasTexture(c.canvas)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = Math.min(4,R.capabilities.getMaxAnisotropy())
    return new T.MeshBasicMaterial({map:t})
  }
  function fill(c,color,x,y,w,h) { c.fillStyle=color; c.fillRect(x,y,w,h) }
  function ellipse(c,x,y,w,h,color) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill()
  }
  function grad(c,y,end,...colors){
    let g=c.createLinearGradient(0,y,0,end)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
  }
  S.background=new T.Color('#a8deff')
  S.fog=new T.FogExp2('#c6e7ff',.0058)

  // Painted layered cumulus shapes, wrapped horizontally and offset in time.
  const sky=paint(4096,1024)
  fill(sky,grad(sky,0,930,'#1053b0','#1679df','#299ff4','#87d5ff','#d1f2ff'),0,0,4096,1024)
  for(let i=0;i<190;i++){
    const x=rand()*4096,y=250+rand()*610
    ellipse(sky,x,y,8+rand()*135,.6+rand()*2,'#ffffff3c')
  }
  for(let n=0;n<32;n++){
    const x=(rand()*.8+n)*128,y=n<10?475+rand()*200:704+rand()*171
    const s=(n<10?1:.55)*(.65+rand()*.6), clumps=[]
    for(let j=0;j<21;j++){
      let u=rand()*2-1, r=(1-Math.abs(u))*(24+rand()*67)+13
      clumps.push([u*158,-r*.76+rand()*15,r*1.19,r])
    }
    for(let wrap=-1;wrap<=1;wrap++){
      sky.save();sky.translate(x+4096*wrap,y);sky.scale(s,s)
      ellipse(sky,0,6,210,8,'#c3ebffcc')
      for(let i=0;i<3;i++)for(let [a,b,w,h] of clumps){
        ellipse(sky,a-i*4,b-i*11,w,h,['#90ccf4','#c8eaff','#fffef6'][i])
      }
      for(let j=0;j<11;j++)ellipse(sky,rand()*360-180,rand()*20-4,rand()*75,2+rand()*3,'#e4f6ffdf')
      sky.restore()
    }
  }
  const skyMat=material(sky)
  skyMat.side=T.BackSide; skyMat.depthWrite=false; skyMat.fog=false
  skyMat.map.wrapS=T.RepeatWrapping
  const dome=mesh(S,new T.SphereGeometry(230,64,32,0,tau,0,1.84),skyMat,0,0,0)
  dome.renderOrder=-2

  // Pitch, lane numbers and graduation ticks baked into one anisotropic map.
  const g=paint(2048,2048)
  g.translate(1024,1024);g.scale(13.5,13.5)
  fill(g,'#e1d1b2',-80,-80,160,160)
  for(let i=-76;i<=76;i+=2){
    fill(g,'#625e5524',i,-76,.05,152);fill(g,'#625e5524',-76,i,152,.05)
  }
  const marking='#edffe8', track=(r,color,w)=>{
    g.beginPath();g.arc(14,0,r,-PI/2,PI/2);g.arc(-14,0,r,PI/2,PI*1.5);g.closePath()
    if(w){ g.strokeStyle=color;g.lineWidth=w;g.stroke() }else{g.fillStyle=color;g.fill()}
  }
  track(58,'#608f85');track(55,'#e6ece1');track(54.7,'#cf6047')
  for(let i=0;i<=7;i++)track(54.5-i*1.27,'#ffeacd',.104)
  for(let j=0;j<2;j++){
    fill(g,'white',10,-54.5,.22,8.86)
    g.font='bold .93px sans-serif';g.fillStyle='white'
    for(let i=0;i<7;i++)g.fillText(String(7-i),10.65,-53.49+i*1.27)
    for(let i=0;i<=12;i++)fill(g,'#ffeebe',-14+i*2,-54.5,.08,.42)
    g.rotate(PI)
  }
  g.save();track(45.38,'#309971');g.clip()
  for(let i=-7;i<=7;i++)fill(g,i%2?'#48ae74':'#40a76c',i*9-4.5,-46,9,92)
  for(let i=0;i<82000;i++){
    fill(g,i%2?'#0658561c':'#bef48621',rand()*126-63,rand()*94-47,.04+rand()*.12,.03+rand()*.13)
  }
  g.restore()
  g.strokeStyle=marking;g.lineWidth=.18;g.strokeRect(-45,-28,90,56)
  fill(g,marking,-.09,-28,.18,56)
  for(let j=0;j<2;j++){
    g.strokeRect(-45,-17.6,14,35.2);g.strokeRect(-45,-7.5,5,15)
    g.beginPath();g.arc(-35,0,8.7,-1.08,1.08);g.stroke()
    ellipse(g,-35,0,.2,.2,marking);g.rotate(PI)
  }
  g.beginPath();g.arc(0,0,9.15,0,tau);g.stroke()
  ellipse(g,0,0,.24,.24,marking)
  g.setLineDash([.8,.72]);g.strokeStyle='#fbf6c791';g.lineWidth=.13
  g.beginPath();g.arc(0,0,45,0,tau);g.stroke()
  // Baked courtyard ambient occlusion and cast shadows under the tree line.
  g.save()
  for(let side=0;side<4;side++){
    fill(g,grad(g,-75,-65,'#193b61c7','#193b611a','#193b6100'),-76,-75,152,10)
    for(let i=-10;i<=10;i++){
      if(Math.abs(i)<2)continue
      const x=i*6.35
      ellipse(g,x-.9,-70,3.29,2.42,'#19496442')
      ellipse(g,x-.86,-70.6,2.55,1.93,'#193c5959')
      fill(g,'#1737504a',x-1,-72,.51,3)
    }
    g.rotate(PI/2)
  }
  fill(g,grad(g,57,66,'#112e4f00','#24466899','#143b56bc'),-40,57,80,10)
  g.restore()
  const field=mesh(S,new T.PlaneGeometry(2048/13.5,2048/13.5),material(g),0,0,0)
  field.rotation.x=-PI/2
  const ground=mesh(S,new T.PlaneGeometry(470,470),new T.MeshBasicMaterial({color:0x92b3aa}),0,-.09,0)
  ground.rotation.x=-PI/2

  // Procedural classroom windows. Deep navy reflections and sunlit lintels.
  const facade=paint(1536,640)
  fill(facade,'#ac503e',0,0,1536,640)
  for(let j=0;j<5;j++){
    const y=j*128
    fill(facade,'#722f2e',0,y,1536,14);fill(facade,'#fff0da',0,y,1536,6)
    for(let i=0;i<12;i++){
      const x=i*128
      fill(facade,'#f9e8cb',x+2,y,9,128);fill(facade,'#58222a',x+11,y+18,106,87)
      fill(facade,'#fbead7',x+17,y+16,102,86)
      fill(facade,grad(facade,y+21,y+96,'#385371','#5a98be','#76c4e1'),x+21,y+21,94,75)
      if(rand()>.45)fill(facade,'#c0eefa77',x+22,y+22,rand()*25+10,73)
      fill(facade,'#19396180',x+21,y+21,94,13)
      for(let k=1;k<=2;k++)fill(facade,'#f9e8cb',x+19+k*32,y+20,3,77)
      fill(facade,'#faebdf',x+21,y+42,94,3)
      fill(facade,'#68342b',x+10,y+103,111,10)
      fill(facade,'#ffe3bd',x+13,y+98,110,6)
    }
  }
  const windows=material(facade)
  const dial=paint(512,512)
  fill(dial,'#b65d44',0,0,512,512)
  for(let [r,c] of [[247,'#873930'],[229,'#ffdf9a'],[211,'#213857'],[193,'#fff4d4']])ellipse(dial,256,256,r,r,c)
  dial.translate(256,256)
  for(let i=0;i<12;i++){fill(dial,'#112d54',-7,-177,14,30);dial.rotate(tau/12)}
  dial.rotate(-1.08);fill(dial,'#17223e',-12,-112,24,126)
  dial.rotate(2.18);fill(dial,'#17223e',-8,-145,16,157);ellipse(dial,0,0,21,21,'#97412f')
  const sign=paint(768,132)
  fill(sign,'#953c32',0,0,768,132)
  sign.fillStyle='#ffecab';sign.font='bold 91px serif';sign.textAlign='center';sign.fillText('明  德  书  院',384,98)

  // Bake side-dependent lighting into vertex colors; instance all static details.
  const shapes=[], leaves=[], stands=[]
  const cream=0xffeed5, tile=0x3d536e, brick=0xb45139, clay=0x944732, glass=0x427fa2
  let side=0
  function place(x,y,z,w,h,d,c,tilt=0,batch=shapes) {
    const o=new T.Object3D()
    o.rotation.order='YXZ';o.rotation.y=side*PI/2;o.rotation.z=tilt
    o.position.set(x,y,z).applyAxisAngle(new V(0,1,0),side*PI/2);o.scale.set(w,h,d);o.updateMatrix()
    batch.push([o.matrix,c])
  }
  function sheet(x,y,z,w,h,m){
    const a=mesh(S,new T.PlaneGeometry(w,h),m,x,y,z)
    a.rotation.y=side*PI/2;a.position.applyAxisAngle(new V(0,1,0),a.rotation.y)
  }
  function batch(items,geo) {
    const object=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),items.length)
    items.forEach(([mat,c],i)=>{object.setMatrixAt(i,mat);object.setColorAt(i,new T.Color(c))})
    S.add(object)
    return object
  }
  for(side=0;side<4;side++){
    for(let i=-10;i<=10;i++){
      const x=i*15+rand()*5,h=12+rand()**1.5*39,z=-128-rand()*35
      place(x,h/2,z,13,h,13,rand()>.5?0x95b5d4:0xabc6dd)
      place(x,h+1,z,9,2,10,0xc1d5eb)
      if(i%4===1)place(x,h+5,z,.23,8,.23,tile)
      for(let k=-1;k<=1;k++)place(x+k*4,h/2,z+6.65,2.4,h-.98,.4,0x6f97be)
    }
    for(let s of [-1,1]){
      const x=s*(side===1?41:36),h=[18,22,14,16][side],width=side===1?39:51
      place(x,h/2,-86,width,h,15,brick)
      sheet(x,h/2,-78.42,width,h,windows)
      for(let i of [-1,1]){
        place(x+i*width/2,h/2,-78.38,.78,h,1,cream)
        place(x+i*width*.25,h+.45,-84,4,.9,4,tile)
      }
      place(x,h,-86,width+1.7,.89,16.3,cream)
      place(x,h+.58,-86,width+2,.35,16.6,tile)
      place(x,.74,-78.32,width,1.5,.52,0x675255)
      if(s===1)for(let i=1;i<=2;i++){
        const y=i*4.65
        place(0,y+1,-84,61,3.6,5,glass)
        for(let k=-11;k<=11;k++)place(k*2.1,y+1,-81.4,.2,3,.28,cream)
        place(0,y-.53,-84,60,.66,6.3,cream)
        place(0,y+2.83,-84,60,.53,6.5,tile)
      }
      const tx=s*67
      place(tx,11,-74,.36,22,.38,tile)
      place(tx,21,-74,5,2.5,.66,tile)
      for(let m=-2;m<=2;m++)for(let k=0;k<2;k++)place(tx+m*.9,20.54+k,-73.61,.69,.69,.19,cream)
    }
    if(!side){
      place(0,11.2,-81,18,22.4,15,clay)
      place(0,13,-80,10,26,16,brick)
      for(let i of [-1,1]){
        place(i*5.2,13,-72.3,.64,26,1,cream)
        place(i*7,11.2,-73.8,.62,22.4,1,cream)
        place(i*5.7,4,-70,.98,8,1.2,cream)
        place(i*9.5,11.2,-80,.7,22.4,13,cream)
      }
      place(0,26,-80,12,.75,18,cream);place(0,26.63,-80,12.7,.6,18.4,tile)
      place(0,7.83,-73,14,1,8,cream);place(0,7.2,-73,14,.22,8,tile)
      place(0,3.5,-72,8,7,.9,glass)
      for(let i=-2;i<=2;i++)place(i*1.88,3.5,-71.44,.26,7,.32,tile)
      for(let i=-2;i<=2;i++)place(i*1.88,11.55,-71.96,1.44,4.7,.4,glass)
      sheet(0,20.55,-71.86,8.25,8.25,material(dial))
      sheet(0,15.08,-71.8,10.2,1.78,material(sign))
    }
    // Recessed planted walkways. Keep the entire playable area open.
    for(let k=-10;k<=10;k++){
      const x=k*6.35,z=-73.8-rand()*1.1
      if(Math.abs(k)<2)continue
      const h=4.5+rand()*2.7
      place(x,h*.36,z,.54,h*.72,.54,0x725343)
      for(let m=-1;m<=1;m++){
        const y=h+(m===0?1:0)
        place(x+m*1.35,y,z+rand(),2+rand(),2+rand(),2.4,rand()>.5?0x50994a:0x598c46,.2,leaves)
        place(x+m*1.37-.38,y+1.1,z+1,1.92,1.73,1.86,rand()>.4?0x89ba51:0x68b952,.4,leaves)
      }
      place(x,.56,z+2,6.3,1.1,1.6,0x5a9639)
      place(x,.25,z+2,6.35,.5,2,cream)
    }
    if(side===2){
      const seats=[]
      for(let i=0;i<8;i++){
        place(0,i*.54,-60-i*1.05,78,.62,1.13,cream,0,seats)
        for(let j=-6;j<=6;j++)place(j*5.94,i*.54+.46,-60-i*1.05,5.27,.37,.61,j%2?0x339cbb:0x3660a4,0,seats)
      }
      for(let i=-4;i<=4;i++)place(i*9.5,5,-69,.37,10,.4,tile,0,seats)
      place(0,9.5,-65,80,.51,12,cream,0,seats)
      place(0,9.8,-65,80,.25,12.3,tile,0,seats)
      stands.push(batch(seats,new T.BoxGeometry()))
    }
  }
  batch(shapes,new T.BoxGeometry())
  batch(leaves,new T.IcosahedronGeometry(1,0))
  return (elapsedTime,playerOrNullVector3)=>{
    dome.position.copy(C.position)
    skyMat.map.offset.x=elapsedTime*.00082
    for(const stand of stands)stand.visible=!playerOrNullVector3 || C.position.z<57
  }
})()
// Expanded world bounds for the grandstand and clock tower, including equipment clearance.
const campusBounds=[
 new T.Box3(new V(-42,0,57),new V(42,12,72)),
 new T.Box3(new V(-12,0,-91),new V(12,29,-67))
]
