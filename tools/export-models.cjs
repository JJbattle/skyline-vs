// From the repository root, run node tools/export-models.cjs <empty-output-directory>.
// The in-game rig remains authoritative. Exports are static poses with named rigid joints.
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const {chromium}=require('playwright')
const out=process.argv[2]
if(!out)throw Error('Provide an output directory')
fs.mkdirSync(out,{recursive:true})
if(fs.readdirSync(out).length)throw Error('Use an empty output directory')

function capture({form,open,name}){
 pick=+(form==='orbit')
 start(true)
 P.base.rotation.set(0,0,0)
 P.p.set(0,0,0)
 if(!pick&&form!=='force'){
  detachPack(P,new V(0,0,1))
  if(form!=='core')changeForm(P,form)
 }
 P.pose({time:0,dt:1,special:open?.5:0})
 P.base.updateMatrixWorld(true)
 const scene={asset:{version:'2.0',generator:'Skyline VS · art rig'},
  extensionsUsed:['KHR_materials_unlit'],scene:0,scenes:[{nodes:[0]}],
  nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[],
  materials:[{name:'Baked panels',extensions:{KHR_materials_unlit:{}},
   pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}]}
 const blocks=[]
 let offset=0
 function attr(array,type,other){
  const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength)
  const view=scene.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962})-1
  blocks.push(bytes);offset+=bytes.length
  return scene.accessors.push({bufferView:view,componentType:array instanceof Float32Array?5126:5121,
   count:array.length/(type==='VEC3'?3:4),type,...other})-1
 }
 function visit(obj,parentName){
  if(!obj.visible)return null
  const entry={name:obj===P.base?name:obj.name||parentName+(obj.isMesh?'_mesh':'_pivot'),
   translation:obj.position.toArray(),rotation:obj.quaternion.clone().normalize().toArray(),scale:obj.scale.toArray()}
  const index=scene.nodes.push(entry)-1
  if(obj.isMesh){
   const g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry
   const p=g.attributes.position,c=g.attributes.color,rgba=new Uint8Array(4*p.count)
   const tint=obj.material.color
   for(let i=0;i<p.count;i++){
    const rgb=c?[c.getX(i),c.getY(i),c.getZ(i)]:tint.toArray()
    for(let a=0;a<3;a++)rgba[4*i+a]=Math.round(255*rgb[a])
    rgba[4*i+3]=255
   }
   g.computeBoundingBox()
   const POSITION=attr(p.array,'VEC3',{min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()})
   const COLOR_0=attr(rgba,'VEC4',{normalized:true})
   entry.mesh=scene.meshes.push({name:entry.name,primitives:[{attributes:{POSITION,COLOR_0},material:0}]})-1
  }
  const children=obj.children.map(c=>visit(c,entry.name)).filter(i=>i!==null)
  if(children.length)entry.children=children
  return index
 }
 visit(P.base,name)
 scene.buffers.push({byteLength:offset})
 const json=new TextEncoder().encode(JSON.stringify(scene)),n=(json.length+3)&~3
 const data=new Uint8Array(28+n+offset)
 const view=new DataView(data.buffer),u32=(i,v)=>view.setUint32(i,v,true)
 u32(0,0x46546c67);u32(4,2);u32(8,data.length);u32(12,n);u32(16,0x4e4f534a)
 data.fill(32,20,20+n);data.set(json,20);u32(20+n,offset);u32(24+n,0x004e4942)
 let cursor=28+n
 for(const block of blocks){data.set(block,cursor);cursor+=block.length}
 let raw=''
 for(let i=0;i<data.length;i+=16384)raw+=String.fromCharCode(...data.subarray(i,i+16384))
 return btoa(raw)
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href)
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;soundOn=false})
  await page.waitForTimeout(150)
  for(const [form,name,open=false] of [['force','Cinder-Air'],['sword','Cinder-Sword'],['blast','Cinder-Blast'],
   ['core','Cinder-Core'],['orbit','Orbit-Folded'],['orbit','Orbit-Open',true]]){
   const data=Buffer.from(await page.evaluate(capture,{form,name,open}),'base64')
   if(data.readUInt32LE(8)!==data.length)throw Error('Truncated GLB '+name)
   fs.writeFileSync(path.join(out,name+'.glb'),data,{flag:'wx'})
   console.log(name,data.length)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
