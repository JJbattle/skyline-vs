// Deterministic source-level AI simulations without a browser, audio or DOM.
// Use the same simulation, Three.js math, equipment and random draws as the page.
const fs=require('node:fs'),vm=require('node:vm')
const src=name=>fs.readFileSync(__dirname+'/../src/'+name+'.js','utf8')
module.exports=function run(fn,options){
 const engine=src('engine'),ui=src('skyline-ui'),input=src('input'),render=src('render')
 const modules=[src('three'),
  'const T=THREE,V=T.Vector3,S=new T.Scene(),C=new T.PerspectiveCamera()',
  engine.slice(engine.indexOf('let cube=')),
  src('campus').slice(src('campus').indexOf('const campusBounds=')),
  ...['armor','motion','cinder-geometry','cinder','models','arsenal'].map(src),
  ui.slice(ui.indexOf('const roster='),ui.indexOf('let mobile=')),
  ui.slice(ui.indexOf('let rival='),ui.indexOf('function switchRival')),
  `let study=false,tutle=null,rotationBlocked=false
   const touch={style:{}},reduceMotion={matches:false}
   const noop=()=>{},beep=noop,audio=noop,requestLandscape=noop,hud=noop,drawHud=noop,syncLayout=noop
   const $=id=>id==='lock'?null:({style:{},querySelectorAll:()=>[]})
   function menu(){resetInput();clearFx()}`,
  input.slice(0,input.indexOf('const keyCode=')),
  ...['equipment','combat-state','grapple','battle'].map(src),
  render.slice(0,render.indexOf('const reduceMotion=')),
  render.slice(render.indexOf('let clashZoom='),render.indexOf('function frame(')),
  '('+fn.toString()+')(options)'
 ]
 const scope=vm.createContext(vm.constants?.DONT_CONTEXTIFY)
 Object.assign(scope,{atob,options,performance})
 return vm.runInContext(modules.join('\n;\n'),scope,{filename:'simulation.js'})
}
