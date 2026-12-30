"""Mobile layout and native Chromium touch events on the bundled WebGL page."""
from math import hypot
import time

layout = """() => {
 const rect=id=>document.querySelector(id).getBoundingClientRect()
 const errors=[]
 for (const sel of ['#stick','#buttons','#meters','#loadout','#pause','.health','#boost','#trainingTools']){
  const box=rect(sel)
  if(box.left<0||box.right>innerWidth||box.top<0||box.bottom>innerHeight||!box.width)errors.push(sel)
 }
 const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
 for (const [a,b] of [['#stick','#meters'],['#buttons','#meters'],['#buttons','#loadout'],['.health','#loadout'],
                      ['.health','#trainingTools'],['#trainingTools','#loadout'],['.health','#boost']])
  if(overlaps(rect(a),rect(b)))errors.push(a+' x '+b)
 const gauge=rect('#boost'),stick=rect('#stick')
 if(gauge.height/innerHeight<.25||gauge.height/innerHeight>.35||gauge.width/innerWidth<.03||
    gauge.width/innerWidth>.04||gauge.bottom>stick.top||gauge.left>stick.left)errors.push('boost position')
 if(document.querySelector('#meters .track,#energy,#power')||
    document.elementFromPoint(gauge.x+gauge.width/2,gauge.y+gauge.height/2)?.closest('#boost'))errors.push('boost hit')
 const xy=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
 const [k,j,s]=['k','j','space'].map(k=>xy(document.querySelector('[data-k='+k+']')))
 if(!(k[0]===s[0]&&k[0]<j[0]&&k[1]<j[1]&&j[1]<s[1]))errors.push('triangle')
 for (const el of document.querySelectorAll('[data-zone],[data-k]')){
  const hit=document.elementFromPoint(...xy(el))?.closest('[data-zone],[data-k]')
  if(el!==hit)errors.push('hit '+(el.id||el.dataset.k))
 }
 if(Math.abs(C.aspect-innerWidth/innerHeight)>.01)errors.push('camera')
 return errors
}"""

def mobile_checks(page):
    client = page.context.new_cdp_session(page)
    evaluate = page.evaluate

    def point(sel, pointer=1, dx=0):
        box = page.locator(sel).bounding_box()
        return {'id': pointer, 'x': box['x'] + box['width']/2 + dx, 'y': box['y'] + box['height']/2}

    def send(kind, *points):
        # CDP can acknowledge touchCancel before dispatching pointercancel.
        # Wait only for event delivery, never for the game state being asserted.
        if kind=='Cancel':
            evaluate("""()=>{
              const ids=new Set(holds.keys())
              if(stickId!==null)ids.add(stickId)
              window.pendingCancels=ids
              if(ids.size)window.addEventListener('pointercancel',function received(e){
                ids.delete(e.pointerId)
                if(!ids.size)window.removeEventListener('pointercancel',received,true)
              },true)
            }""")
        client.send('Input.dispatchTouchEvent', {'type': 'touch'+kind, 'touchPoints': list(points)})
        if kind=='Cancel':
            page.wait_for_function('window.pendingCancels.size===0',polling=10,timeout=2000)
            evaluate('delete window.pendingCancels')

    def resize(w, h):
        page.set_viewport_size({'width': w, 'height': h})
        page.wait_for_function('Math.abs(C.aspect-innerWidth/innerHeight)<.01 && rotationBlocked===(innerWidth<innerHeight)')

    def tick(n):
        evaluate("n=>{for(let i=0;i<n;i++)simulate(.01);drawHud()}", n)

    for w,h in [(844,390),(568,320),(375,812),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_function('Math.abs(C.aspect-innerWidth/innerHeight)<.01')
        evaluate("menu(0)")
        assert evaluate("""()=>{const v=$('variant'),a=v.getBoundingClientRect(),b=document.querySelector('.logo').getBoundingClientRect()
          return v.scrollWidth<=v.clientWidth+1&&a.left>=b.right&&a.right<innerWidth}""")
        page.tap('#variant')
        page.tap('#variant')
        assert evaluate("displayMode===2&&pick===0")
        page.tap('#study')
        assert evaluate("study&&pick===2&&tutle.base.visible&&$('go')&&$('practice')&&!P&&bots.every(b=>!b.base.visible)")
        assert evaluate('''()=>{
          const btn=$('detail'),r=btn.getBoundingClientRect()
          return r.left>=document.querySelector('.logo').getBoundingClientRect().right &&
            r.right<innerWidth&&btn.scrollWidth<=btn.clientWidth+1&&!tutle.detail
        }''')
        page.wait_for_function("C.fov===46&&C.position.z>11")
        full_distance=evaluate("C.position.z")
        page.tap('#detail')
        page.wait_for_function("tutle.zoom>.98")
        assert evaluate("tutle.detail&&!hatches&&$('detail').textContent==='全身视角'")
        assert evaluate("C.position.z")<full_distance*.85
        assert evaluate('''()=>{
          const u=document.querySelector('.bio').getBoundingClientRect()
          const p=tutle.base.getObjectByName('BirdHead').getWorldPosition(new V()).project(C)
          const x=innerWidth*(1+p.x)/2,y=innerHeight*(1-p.y)/2
          return x>0&&x<innerWidth&&y>0&&y<innerHeight&&(x>u.right||y<u.top)
        }''')
        page.tap('#hatches')
        assert evaluate("hatches&&$('hatches').getAttribute('aria-pressed')==='true'")
        send('Start',{'id':1,'x':.64*w,'y':.38*h})
        send('Move',{'id':1,'x':.85*w,'y':.38*h})
        send('End')
        assert evaluate("Math.abs(turned)>.4&&study&&tutle.detail&&hatches")
        angle=evaluate("turned")
        page.tap('#detail')
        page.wait_for_function("tutle.zoom<.02")
        assert evaluate("!tutle.detail&&hatches&&$('detail').textContent==='肩部特写'")
        assert evaluate("turned")==angle and abs(evaluate("C.position.z")-full_distance)<.2
        page.tap('#detail')
        page.locator('.pick').nth(0).tap()
        assert evaluate("!tutle.detail&&!tutle.zoom&&!$('detail')&&bots.length===2")
        assert evaluate("!study&&!tutle.base.visible&&!displayMode&&$('go')!==null")
    page.set_viewport_size({'width':844,'height':390})
    page.wait_for_function('Math.abs(C.aspect-innerWidth/innerHeight)<.01')
    page.tap('#study')
    page.tap('#rival')
    page.tap('#practice')
    assert evaluate("P.id===2&&E.id===1&&P.form==='shell'&&!study")
    assert not evaluate(layout)
    send('Start',point('[data-k=k]'))
    send('Move',point('#zone-i'))
    send('End')
    page.wait_for_function("P.energy<110&&E.hp<600")
    page.tap('#leave')
    page.locator('.pick').nth(0).tap()
    page.tap('#rival')
    page.tap('#practice')
    assert evaluate("P.id===0&&E.id===2&&E.hp===600")
    page.tap('#leave')
    page.locator('.pick').nth(1).tap()
    page.locator('.pick').nth(0).tap()
    page.tap('#variant')
    page.tap('#practice')
    assert evaluate("P.form==='force'&&P.racks[0].state==='mounted'&&!tutle.base.visible")
    page.tap('#leave')
    print('Hangar touch, weapon preview, shoulder close-up, hinges, rotation and clean sortie passed',flush=True)

    # Read the rendered disc independently from the game's proposed drag coordinates.
    def face(sel):
        return evaluate("""sel=>{
          const el=document.querySelector(sel),style=getComputedStyle(el)
          const box=el.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2
          const hit=Document.prototype.elementFromPoint.call(document,x,y)?.closest('[data-hit],[data-zone]')
          const h=[...holds.values()].find(h=>h.face===el)
          return {x,y,r:box.width/2,hit:hit?.dataset.hit||hit?.dataset.zone||'',
            held:el.classList.contains('held'),moved:style.transform!=='none',
            captured:!!h&&h.target.hasPointerCapture(h.id),candidate:h?.candidate,
            transparent:style.pointerEvents==='none',charge:parseFloat(style.getPropertyValue('--charge'))||0}
        }""",sel)

    def fixed():
        return evaluate("""()=>Array.from(document.querySelectorAll(
          '[data-zone],[data-hit],[data-k=space]'),el=>el.getBoundingClientRect().toJSON())""")

    def check_drag(sel, zone):
        pos=face(sel)
        assert pos['held'] and pos['moved'] and pos['captured'] and pos['transparent'],pos
        assert pos['hit']==pos['candidate']==zone,pos
        return pos

    def check_home(sel):
        pos=face(sel)
        assert not (pos['held'] or pos['moved'] or pos['captured'] or pos['charge']),pos
        assert point(sel)==point(sel.replace('data-k','data-hit'))

    # Stand in for browsers which refuse orientation lock. Run the real frame loop during rotation.
    evaluate("""()=>{
      Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false})
      window.lockRequests=[]
      screen.orientation.lock=async value=>{lockRequests.push(value);throw new Error('unsupported')}
      soundOn=false;pick=1;start(false)
    }""")
    assert evaluate("lockRequests.includes('landscape')")
    resize(390, 844)
    assert page.locator('#rotate').is_visible()
    remaining = evaluate('countdown')
    page.wait_for_timeout(180)
    assert evaluate('countdown') == remaining
    resize(844, 390)
    assert not page.locator('#rotate').is_visible()
    page.wait_for_function("state==='play'")
    send('Start', point('[data-k=j]'))
    send('Move', point('#zone-u'))
    check_drag('[data-k=j]','u')
    assert evaluate('holds.size===1')
    resize(360, 800)
    assert evaluate('!holds.size&&!P.pending.length&&!stickId')
    send('Cancel')
    age = evaluate('combatTime')
    page.wait_for_timeout(200)
    assert age == evaluate('combatTime')
    resize(800, 360)
    check_home('[data-k=j]')
    page.wait_for_function("combatTime>"+str(age))
    print('Portrait fallback freezes countdown and play, clears holds and resumes on rotation', flush=True)

    # Freeze automatic ticks for precise assertions between individual CDP events.
    evaluate("""()=>{
     const raf=window.requestAnimationFrame
     window.requestAnimationFrame=fn=>fn===frame?0:raf(fn)
     menu(1);start(true)
    }""")
    # A steady HUD must leave SVG clip rectangles and the accessible BP meter alone.
    for pilot in (0,1):
        writes = evaluate("""id=>{
          pick=id;start(true)
          const observer=new MutationObserver(()=>{})
          const nodes=[$('boost'),...['u','l','i','o'].map(k=>$('fill-'+k))]
          for(const node of nodes)observer.observe(node,{attributes:true})
          for(let i=0;i<120;i++)drawHud()
          const changes=observer.takeRecords().map(r=>r.target.id+'.'+r.attributeName)
          observer.disconnect()
          return changes
        }""",pilot)
        assert not writes,(pilot,len(writes),writes[:7])
    print('Both pilots: no redundant meter or arc writes over 120 steady HUD updates',flush=True)
    for w, h in [(568,320),(640,360),(667,375),(740,320),(812,375),(915,412),(1024,768),(844,390)]:
        resize(w,h)
        errors = evaluate(layout)
        assert not errors, (w,h,errors)
    print('8 landscape sizes, triangle, all four SVG hit targets, joystick and HUD separation passed', flush=True)

    client.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'left':47,'right':47,'bottom':21}})
    assert not evaluate(layout)
    assert evaluate('''()=>{
      const box=id=>document.getElementById(id).getBoundingClientRect()
      return box('stick').left>=47&&box('boost').left>=47&&box('buttons').right<=innerWidth-47&&box('buttons').bottom<=innerHeight-21
    }''')
    client.send('Emulation.setSafeAreaInsetsOverride',{'insets':{}})
    print('Emulated 47px side and 21px bottom safe areas passed',flush=True)

    j, k = '[data-k=j]', '[data-k=k]'
    # Timestamps exercise long holds without shortening any live charge thresholds.
    def full_charge(src):
        home=point(src)
        client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[home],'timestamp':time.time()-2.2})
        tick(1)
        assert point(src)==home and face(src)['charge']==100
        send('End')
        check_home(src)
        tick(60)

    commands="P.history.filter(h=>h.type==='command').map(h=>h.k)"
    last="P.history.filter(h=>h.type==='command').at(-1)"
    # Keep browser hit testing only as an external oracle. The game must work
    # even if an overlay or browser returns no element underneath the pointer.
    evaluate("document.elementFromPoint=()=>null")
    results=[
        {'i':"P.cast?.key==='arc'",'u':"P.cast?.key==='reflect'",'o':"P.recall?.form==='sword'",'l':"P.cast?.key==='split'"},
        {'i':"P.attack?.key==='cross'&&P.energy===110",'u':"P.pools.pod.n===9&&P.drones.some(d=>d.mode==='standby')",
         'o':"P.guard>0&&!P.cast&&!P.attack",'l':"P.seed>4.9&&P.gauge===0"}]
    def slow_drag(home,end,steps):
        visited=set()
        for n in range(1,steps+1):
            deadline=time.monotonic()+.022
            send('Move',{'id':1,**{v:home[v]+(end[v]-home[v])*n/steps for v in ('x','y')}})
            remaining=deadline-time.monotonic()
            if remaining>0:
                page.wait_for_timeout(remaining*1000)
            visited.add(evaluate("""()=>{
              simulate(.01);simulate(.01);drawHud()
              return [...holds.values()][0].candidate
            }"""))
        return visited

    def melee_focus(src, key):
        assert evaluate("""([sel,key])=>{
          const face=document.querySelector(sel)
          const has=(s,c)=>!!document.querySelector(s)?.classList.contains(c)
          return face.classList.contains('melee-target')===!!key &&
            ['i','o'].every(k=>has('#zone-'+k,'focus')===(key===k) &&
              has('#slot-'+k,'focus')===(key===k))
        }""",[src,key]), (src,key)
    for pilot in [0,1]:
        for src in [j,k]:
            for key in ['i','u','o','l','space']:
                for slow in [False,True]:
                    evaluate("id=>{pick=id;start(true)}",pilot)
                    if key=='o' and pilot==0:
                        full_charge(j)
                        assert evaluate("P.form==='core'") and evaluate(commands)==['c']
                    if key=='l' and pilot==1:
                        tick(5001)
                    target='[data-hit=space]' if key=='space' else '#zone-'+key
                    action='shift' if key=='space' else key
                    expected="P.dash>0&&P.energy===P.maxBP-24" if key=='space' else results[pilot][key]
                    if pilot and src==j and key=='u':
                        expected="P.pools.pod.n===5&&P.drones.some(d=>d.mode==='volley')"
                    before=evaluate(commands)
                    other=k if src==j else j
                    home,stationary,targets=point(src),point(other),fixed()
                    end=point(target)
                    send('Start',home)
                    if slow:
                        # Include CDP dispatch time in each 22 ms step. Adding a full
                        # sleep after dispatch can turn a crossing into a deliberate dwell.
                        slow_drag(home,end,10)
                    else:
                        send('Move',end)
                    pos=check_drag(src,key)
                    assert hypot(pos['x']-home['x'],pos['y']-home['y'])>10
                    assert point(other)==stationary and targets==fixed()
                    assert evaluate("sel=>document.querySelector(sel).classList.contains('focus')",target)
                    if key in ('i','o'):
                        melee_focus(src,key)
                    # Must already be in history before release or an extra dwell tick.
                    entry=evaluate(last)
                    assert evaluate(commands)==before+[action],(pilot,src,key,slow,evaluate('P.history'))
                    assert entry['zone']==key and entry['origin']==src[-2] and 'queuedAt' in entry,entry
                    tick(1)
                    assert evaluate(expected),(pilot,src,key,slow,evaluate('P.history'))
                    outcome=evaluate(last)['result']
                    assert outcome==({'space':'dash','o':'guard' if pilot else 'summon',
                                      'l':'seed' if pilot else 'natural','u':'deploy' if pilot else 'natural'}.get(key,'natural'))
                    send('End')
                    tick(1)
                    check_home(src)
                    melee_focus(src,None)
                    assert evaluate(commands)==before+[action],(pilot,src,key,slow,evaluate('P.history'))
                    assert evaluate('!holds.size&&!document.querySelector("#touch .held,#buttons .focus")')
    for src in [j,k]:
        evaluate("()=>{pick=0;start(true);P.p.z=7;E.p.z=-7}")
        send('Start',point(src))
        send('Move',point('#zone-i'))
        send('End')
        tick(14)
        assert evaluate("P.cast?.key==='arc'&&P.cast.fired===1&&!P.attack&&$('feedback').textContent.includes('接突刺')")
        send('Start',point(k))
        send('End')
        tick(2)
        assert evaluate("P.attack?.key==='front'&&P.attack.route==='cancel'&&P.energy<100")
        assert evaluate(commands)==['i','k']
    print('Touch disc release followed by separate melee tap passed from both buttons',flush=True)
    evaluate("delete document.elementFromPoint")
    print('40 touch routes passed with DOM hit testing disabled: both pilots and primaries, 5 targets, fast and slow',flush=True)

    # Small, steady movements across Shot must not count as a stop on it.
    for w,h in [(568,320),(844,390)]:
        resize(w,h)
        for pilot in (0,1):
            evaluate("id=>{pick=id;start(true);if(id)P.gauge=rules.orbit.seed}",pilot)
            home,end=point(k),point('#zone-l')
            send('Start',home)
            crossed='j' in slow_drag(home,end,32)
            check_drag(k,'l')
            assert crossed and evaluate(commands)==['l'],(w,pilot,evaluate('P.history'))
            assert evaluate("P.seed>0&&P.gauge===0" if pilot else "P.cast?.key==='split'")
            send('End')
            tick(1)
            check_home(k)
            assert evaluate(commands)==['l'] and evaluate("P.history.some(e=>e.type==='release'&&e.heldMs>500)")
    # A real stop with slight fingertip jitter must still submit once before release.
    evaluate("()=>{pick=0;start(true)}")
    send('Start',point(k))
    send('Move',point(j))
    for dx in (1,-1,1):
        page.wait_for_timeout(30)
        send('Move',point(j,dx=dx))
        tick(1)
    assert evaluate(commands)==['j'] and evaluate("P.cast?.key==='br'")
    send('End')
    tick(1)
    assert evaluate(commands)==['j']
    check_home(k)
    print('Both pilots crossed Shot to Special Shot II without extra fire; deliberate stop fired once',flush=True)

    # A single stroke in one simulation frame, without dwell or an 85 ms debounce.
    evaluate("()=>{pick=0;start(true)}")
    send('Start',point(j))
    for name in ['i','o','i']:
        send('Move',point('#zone-'+name))
        check_drag(j,name)
    assert evaluate(commands)==['i','o','i']
    tick(3)
    assert evaluate("P.cast?.key==='arc'&&P.history.filter(h=>h.type==='command').map(h=>h.result).join()==='natural,no-edge,no-edge'")
    send('End')
    check_home(j)
    print('Rapid crossing and re-entry submitted every edge and respected cancellation gates',flush=True)

    # Turn form changes into actual gestures too, then verify stationary melee CS.
    evaluate('start(true)')
    full_charge(j)
    send('Start',point(k))
    send('Move',point('#zone-l'))
    check_drag(k,'l')
    send('End')
    tick(115)
    assert evaluate("P.form==='blast'")
    full_charge(k)
    assert evaluate(commands)==['c','l','v'] and evaluate("P.cast?.key==='stream'&&P.cast.fired>0")
    print('Stationary long touches fired detach and melee beam after a touch-only equipment recall',flush=True)
    evaluate("()=>{pick=1;start(true)}")
    stick = point('#stick',2,34)
    send('Start',stick)
    send('Start',stick,point(j))
    send('Move',stick,point(k))
    check_drag(j,'k')
    page.wait_for_timeout(95)
    tick(3)
    assert evaluate("P.attack?.key==='side'&&axes().x>.45&&chargeLevel('j')>0")
    tick(25)
    assert evaluate("P.history.filter(h=>h.type==='command').length===1")
    send('Move',stick,point('[data-hit=j]'))
    page.wait_for_timeout(110)
    tick(1)
    send('Move',stick,point(k))
    check_drag(j,'k')
    page.wait_for_timeout(95)
    tick(1)
    assert evaluate("P.attack?.key==='side2'&&chargeLevel('j')>0"), evaluate('P.history')
    send('Cancel')
    assert evaluate("!holds.size&&stickId===null&&!axes().x&&!P.pending.length&&!chargeLevel('j')")
    print('Simultaneous stick and charge, dwell, reentry and touchcancel passed',flush=True)

    evaluate('start(true)')
    send('Start',point(k))
    send('Move',point('#zone-u'))
    check_drag(k,'u')
    tick(1)
    assert evaluate("P.pools.pod.n===9") and evaluate(commands)==['u']
    page.wait_for_timeout(215)
    tick(22)
    check_drag(k,'u')
    assert evaluate("P.drones.filter(d=>d.mode==='standby').length===2&&P.pools.pod.n===8")
    send('End')
    check_home(j)
    tick(25)
    assert evaluate(commands)==['u','u']
    evaluate('start(true)')
    send('Start',stick)
    send('Start',stick,point(k))
    send('Move',stick,point('#zone-u'))
    send('End')
    tick(1)
    assert evaluate("P.drones[0].mode==='away'&&P.pools.pod.n===9&&!holds.size&&stickId===null")
    tick(35)
    assert evaluate("P.drones[0].mode==='return'&&shots.length===1&&shots[0].m===P.spec.moves.pod")
    tick(45)
    assert evaluate("E.hp===570&&!P.drones[0].mode&&P.pools.br.n===10&&P.pools.pod.n===9")
    assert evaluate(commands)==['u']
    print('Directional touch pod fired once and returned without a rifle input',flush=True)
    print('Sustained pod deployment followed its cooldown and stopped on release',flush=True)

    evaluate("()=>{pick=0;start(true)}")
    send('Start',point(j))
    for zone in ['i','o']:
        send('Move',point('#zone-'+zone))
        melee_focus(j,zone)
        page.wait_for_timeout(70)
        tick(1)
        assert evaluate("chargeLevel('j')>0&&[...holds.values()][0].k==='j'")
        tick(50)
    send('Cancel')
    assert evaluate("P.history.filter(h=>h.type==='command').map(h=>h.k).join()==='i,o'")
    assert evaluate("P.pools.disc.n===0&&P.pools.br.n===10&&!holds.size&&P.form==='force'")
    evaluate("()=>{pick=1;start(true)}")
    first, second = point(j), point(k,2)
    send('Start',first,second)
    send('End')
    tick(1)
    assert evaluate("!P.spec.slots.h&&!holds.size&&!P.history.some(h=>h.k==='h')"), evaluate('P.history')
    print('Held shot across both melee arcs, release suppression and no chord assist passed',flush=True)

    # On a mapped target the face, arc and weapon row update before the next frame.
    evaluate("()=>{pick=1;start(true)}")
    send('Start',point(k))
    for zone in ['i','o','l','o']:
        send('Move',point('#zone-'+zone))
        melee_focus(k,zone if zone!='l' else None)
    send('Cancel')
    melee_focus(k,None)
    print('Special melee face, arc and HUD selection passed',flush=True)

    # Delayed delivery must preserve the physical gap on either side of the chord threshold.
    for gap, expected in [(0.044, ['j', 'k']), (0.130, ['j', 'k'])]:
        evaluate('start(true)')
        at = time.time()
        client.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[first],'timestamp':at})
        page.wait_for_timeout(155)
        client.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[first,second],'timestamp':at+gap})
        send('End')
        assert evaluate('P.pending.map(cmd=>cmd.k)') == expected
    print('Delayed two-finger events keep their original 44 ms and 130 ms intervals',flush=True)

    # Both charge rings travel with the face, preserving an off-centre grab.
    evaluate("()=>{pick=0;start(true);changeForm(P,'blast')}")
    for sel, key, dx in [(j,'j',-20),(k,'k',20)]:
        home=point(sel)
        grab=point(sel,dx=7)
        send('Start',grab)
        send('Move',{**grab,'x':grab['x']+dx})
        page.wait_for_timeout(90)
        tick(1)
        pos=check_drag(sel,key)
        assert abs(pos['x']-home['x']-dx)<1 and abs(pos['y']-home['y'])<1,pos
        assert pos['charge']>0,pos
        send('Move',point('#zone-l'))
        tick(1)
        assert check_drag(sel,'l')['charge']>=pos['charge']
        send('Cancel')
        check_home(sel)
    print('Off-centre drags moved both rendered buttons by 20px and retained charge rings',flush=True)

    for w,h in [(568,320),(844,390),(932,430),(1024,768)]:
        resize(w,h)
        if w==844:
            client.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'left':47,'right':47,'bottom':21}})
        for sel,left,top,bottom in [(j,True,'i','u'),(k,False,'o','l')]:
            evaluate('start(true)')
            pad=page.locator('#buttons').bounding_box()
            scale=pad['height']/300
            targets,home=fixed(),point(sel)
            send('Start',home)
            # Touch outside the bracket. The disc must contact its curved outer edge.
            x=pad['x']-110 if left else w-2
            def slide(frac,zone):
                finger={'x':x,'y':pad['y']+pad['height']*frac,'id':1}
                send('Move',finger)
                pos=check_drag(sel,zone)
                assert targets==fixed()
                assert not evaluate("p=>document.elementFromPoint(p.x,p.y)?.closest('[data-zone]')!=null",finger)
                cx=pad['x']+(104*scale if left else pad['width']-104*scale)
                cy=pad['y']+(104 if frac<.5 else 196)*scale
                assert abs(hypot(pos['x']-cx,pos['y']-cy)+pos['r']-99*scale)<1,pos
                page.wait_for_timeout(65)
                tick(2)
                return pos
            upper=slide(.24,top)
            page.wait_for_timeout(105)
            tick(48)
            assert evaluate(commands)==[top]
            assert evaluate(last)['result']=='natural'
            assert evaluate('P.pools.disc.n')==(0 if left else 1)
            lower=slide(.76,bottom)
            assert lower['y']-upper['y']>pad['height']*.25
            assert evaluate('P.cast?.key')==('reflect' if left else 'split')
            send('Move',home)
            back=face(sel)
            assert back['held'] and hypot(back['x']-home['x'],back['y']-home['y'])<1,back
            page.wait_for_timeout(105)
            tick(52)
            slide(.76,bottom)
            send('End')
            tick(50)
            check_home(sel)
            assert evaluate(commands)==[top,bottom,bottom],evaluate(commands)
            assert evaluate('P.pools.br.n')==(6 if left else 8)
        client.send('Emulation.setSafeAreaInsetsOverride',{'insets':{}})
    print('Rendered disc tangency, sliding, return and deliberate reentry passed at 4 sizes including safe areas',flush=True)

    # Two independent captures. Browser-generated lostpointercapture cancels only its owner.
    resize(844,390)
    evaluate('start(true)')
    send('Start',point(j),point(k,2))
    a,b=point('#zone-u'),point('#zone-o',2)
    send('Move',a,b)
    check_drag(j,'u')
    check_drag(k,'o')
    evaluate("()=>{const h=[...holds.values()].find(h=>h.k==='j');h.target.releasePointerCapture(h.id)}")
    send('Move',{**a,'x':a['x']-15},b)
    check_home(j)
    check_drag(k,'o')
    assert evaluate("holds.size===1&&P.pending.length===1&&P.pending[0].k==='o'"),evaluate('P.history')
    send('Cancel')
    check_home(k)
    assert evaluate('!holds.size&&!P.pending.length') and sorted(evaluate(commands))==['o','u'],evaluate('P.history')
    assert evaluate("P.history.filter(h=>h.type==='command').every(h=>h.result==='cancelled')")
    print('Independent captures, lostpointercapture on one drag and cancellation on the other passed',flush=True)

    send('Start',point(j))
    send('Move',point('#zone-u',dx=-60))
    check_drag(j,'u')
    resize(568,320)
    small=check_drag(j,'u')
    pad=page.locator('#buttons').bounding_box()
    assert small['x']-small['r']>=pad['x'] and small['y']+small['r']<=pad['y']+pad['height']
    send('Cancel')
    check_home(j)
    resize(844,390)
    print('Shrinking the landscape viewport during a drag kept the disc inside the same arc',flush=True)

    for event in ['pause();pause()', 'menu();start(true)', 'training=false;E.budget=E.cost;E.hp=0;simulate(.01)']:
        evaluate('start(true)')
        send('Start',point(j))
        send('Move',point('#zone-i'))
        check_drag(j,'i')
        evaluate('()=>{'+event+'}')
        send('End')
        assert evaluate("!holds.size&&!P.pending.length&&!document.querySelector('#buttons .held,#buttons .dragging')")
        if 'E.hp' in event:
            assert evaluate("state==='finish'")
            evaluate('start(true)')
        check_home(j)
        if event.startswith('pause'):
            assert evaluate(commands)==['i'] and evaluate("P.history.find(h=>h.type==='command').result==='reset'")
        else:
            assert not evaluate(commands)

    pad=page.locator('#buttons').bounding_box()
    send('Start',point(j))
    send('Move',{'id':1,'x':pad['x']+pad['width']*.46,'y':pad['y']+pad['height']*.5})
    check_drag(j,'')
    send('End')
    check_home(j)
    assert not evaluate(commands)
    send('Start',point(j))
    send('End')
    assert evaluate(commands)==['j']
    tick(12)
    assert evaluate("P.cast?.key==='br'&&P.pools.br.n===9")
    print('Pause, menu, finish and empty drag cleared motion without stray primaries. Ordinary tap passed',flush=True)

    # Spend the real resource in flight, then let the empty landing recover it.
    def gauge(state, color):
        meter=evaluate("""()=>{
          const bar=$('boost'),fill=bar.querySelector('i'),box=fill.getBoundingClientRect()
          const css=getComputedStyle(bar)
          if(+bar.getAttribute('aria-valuenow')!==Math.round(P.energy)||
             +bar.getAttribute('aria-valuemax')!==P.maxBP)throw Error('BP meter out of sync')
          return {state:bar.dataset.state,ratio:box.height/bar.clientHeight,bottom:box.bottom,
             color:css.getPropertyValue('--glow').trim(),pulse:css.animationName,energy:P.energy/P.maxBP,
             oh:bar.querySelector('b').offsetWidth>0,intercept:css.pointerEvents,txt:bar.innerText}
        }""")
        assert meter['state']==state and meter['color']==color,meter
        assert abs(meter['ratio']-meter['energy'])<.01,meter
        assert meter['intercept']=='none' and '%' not in meter['txt']
        assert meter['oh']==(state=='overheat') and (meter['pulse']=='heat')==meter['oh']
        return meter['bottom']

    evaluate("()=>{pick=0;start(true)}")
    baseline=gauge('normal','#46f79a')
    boost=point('[data-k=space]')
    stick=point('#stick',2,38)
    send('Start',stick,boost)
    tick(200)
    assert abs(gauge('normal','#46f79a')-baseline)<.1
    assert evaluate("P.airborne&&P.energy>39&&P.energy<41&&axes().x>.5&&P.p.x!==0")
    tick(55)
    assert abs(gauge('low','#ffda42')-baseline)<.1
    tick(100)
    gauge('overheat','#ff5047')
    send('End')
    assert evaluate('P.airborne&&P.energy===0&&stickId===null')
    evaluate('()=>{for(let i=0;i<400&&P.airborne;i++)simulate(.01);drawHud()}')
    assert evaluate('P.landing===rules.motion.emptyLand')
    gauge('overheat','#ff5047')
    tick(55)
    assert abs(gauge('refill','#49afff')-baseline)<.1
    tick(220)
    gauge('normal','#46f79a')
    assert evaluate('P.energy===P.maxBP')
    print('Real flight with joystick: green drain, low yellow, flashing OH, empty landing and blue refill passed',flush=True)

    # Diagnostic feedback also distinguishes rejection from a missed gesture.
    evaluate("()=>{pick=1;start(true)}")
    page.tap('#settings')
    page.tap('[data-option=debug][data-value="1"]')
    page.tap('#apply')
    for zone, reason in [('l','星燃未充满')]:
        send('Start',point(k))
        send('Move',point('#zone-'+zone))
        check_drag(k,zone)
        tick(1)
        message=page.locator('#inputLog').inner_text()
        assert '入队 · '+reason in message and ('特射Ⅱ' if zone=='l' else '特格Ⅱ') in message,message
        assert evaluate('!P.seed&&!P.cast&&!P.attack')
        send('End')
        check_home(k)
    send('Start',point(j))
    send('Move',point('#zone-i'))
    check_drag(j,'i')
    tick(1)
    send('Move',point('#zone-u'))
    check_drag(j,'u')
    tick(1)
    assert '未入队 · 无取消路线' in page.locator('#inputLog').inner_text()
    assert evaluate("P.attack?.key==='cross'&&P.pools.pod.n===10")
    send('Cancel')
    check_home(j)
    print('Touch debug showed charging, unavailable skill and forbidden cancel separately',flush=True)
