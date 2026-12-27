const T=THREE,V=T.Vector3,S=new T.Scene(),C=new T.PerspectiveCamera(51,1,.15,350),R=new T.WebGLRenderer({antialias:true}),ui=document.querySelector('#ui'),touch=document.querySelector('#touch')
document.body.prepend(R.domElement)
function size(){C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();R.setSize(innerWidth,innerHeight);R.setPixelRatio(Math.min(devicePixelRatio,navigator.maxTouchPoints?1.35:1.65,Math.sqrt(2300000/(innerWidth*innerHeight))))}
onresize=size;size()
S.background=new T.Color(0x80c8fa);S.fog=new T.FogExp2(0xcbe5fa,.006)
S.add(new T.HemisphereLight(0xfffaff,0xb0bbda,1.85))
let sun=new T.DirectionalLight(0xffedce,2.45);sun.position.set(-30,60,32);S.add(sun)
let cube=new T.BoxGeometry(),edge=new T.EdgesGeometry(cube),line=new T.LineBasicMaterial({color:0x111c37,transparent:true,opacity:.47}),mats={}
// Only rig and equipment groups use this factory. Skip hidden branches during
// the scene walk, but keep updateWorldMatrix for explicit socket queries.
class RigGroup extends T.Group{
 updateMatrixWorld(force){
  if(this.visible!==false)super.updateMatrixWorld(force)
 }
}
function group(parent,x=0,y=0,z=0){let g=new RigGroup();g.position.set(x,y,z);parent.add(g);return g}
function mesh(parent,geo,mat,x,y,z){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o}
function box(p,x,y,z,w,h,d,c,r=0,outline=false){let o=mesh(p,cube,mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.13}),x,y,z);o.scale.set(w,h,d);o.rotation.z=r;if(outline)o.add(new T.LineSegments(edge,line));return o}
let white=0xf6faff,ink=0x172740,gold=0xffbe27,red=0xf54825,blue=0x2649bb,cyan=0x43ffef
function ring(p,x,y,z,r,w,c){let o=mesh(p,new T.RingGeometry(r-w,r,84),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}),x,y,z);o.rotation.x=-Math.PI/2;return o}
