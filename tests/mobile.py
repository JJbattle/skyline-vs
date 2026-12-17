"""Mobile layout and native Chromium touch events on the bundled WebGL page."""
from math import hypot
import time

layout = """() => {
 const rect=id=>document.querySelector(id).getBoundingClientRect()
 const errors=[]
 for (const sel of ['#stick','#buttons','#meters','#loadout','#pause','.health']){
  const box=rect(sel)
  if(box.left<0||box.right>innerWidth||box.top<0||box.bottom>innerHeight||!box.width)errors.push(sel)
 }
 const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
 for (const [a,b] of [['#stick','#meters'],['#buttons','#meters'],['#buttons','#loadout'],['.health','#loadout']])
  if(overlaps(rect(a),rect(b)))errors.push(a+' x '+b)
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
        client.send('Input.dispatchTouchEvent', {'type': 'touch'+kind, 'touchPoints': list(points)})

    def resize(w, h):
        page.set_viewport_size({'width': w, 'height': h})
        page.wait_for_function('Math.abs(C.aspect-innerWidth/innerHeight)<.01 && rotationBlocked===(innerWidth<innerHeight)')

    def tick(n):
        evaluate("n=>{for(let i=0;i<n;i++)simulate(.01);drawHud()}", n)

    # Read the rendered disc independently from the game's proposed drag coordinates.
    def face(sel):
        return evaluate("""sel=>{
          const el=document.querySelector(sel),style=getComputedStyle(el)
          const box=el.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2
          const hit=document.elementFromPoint(x,y)?.closest('[data-hit],[data-zone]')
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
    for w, h in [(568,320),(640,360),(667,375),(740,320),(812,375),(915,412),(1024,768),(844,390)]:
        resize(w,h)
        errors = evaluate(layout)
        assert not errors, (w,h,errors)
    print('8 landscape sizes, triangle, all four SVG hit targets, joystick and HUD separation passed', flush=True)

    client.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'left':47,'right':47,'bottom':21}})
    assert not evaluate(layout)
    assert evaluate('''()=>{
      const box=id=>document.getElementById(id).getBoundingClientRect()
      return box('stick').left>=47&&box('buttons').right<=innerWidth-47&&box('buttons').bottom<=innerHeight-21
    }''')
    client.send('Emulation.setSafeAreaInsetsOverride',{'insets':{}})
    print('Emulated 47px side and 21px bottom safe areas passed',flush=True)

    j, k = '[data-k=j]', '[data-k=k]'
    def drag(src, dest):
        other=k if src==j else j
        home,stationary,targets=point(src),point(other),fixed()
        send('Start',point(src))
        send('Move',point(dest))
        pos=check_drag(src,dest[-1])
        assert hypot(pos['x']-home['x'],pos['y']-home['y'])>10
        assert point(other)==stationary and targets==fixed()
        send('End')
        tick(1)
        check_home(src)
        assert evaluate('!holds.size&&!document.querySelector("#touch .held")')

    for key, src, action in [('u',j,"P.cast?.key==='reflect'"),('l',j,"P.cast?.key==='split'"),
                             ('i',k,"P.cast?.key==='arc'"),('o',k,"P.recall?.form==='sword'")]:
        evaluate("()=>{pick=0;start(true)}")
        if key=='o':
            evaluate("queue('c')")
            tick(60)
        drag(src,'#zone-'+key)
        assert evaluate(action), (key,evaluate('P.history'))
        assert evaluate("P.history.filter(h=>h.type==='command').map(h=>h.k)")[-1] == key
        assert evaluate("P.form==='core'||P.pools.br.n===10")
    print('Four touch routes emitted the assigned actions without a stray primary',flush=True)

    evaluate("()=>{pick=1;start(true)}")
    stick = point('#stick',2,34)
    send('Start',stick)
    send('Start',stick,point(j))
    send('Move',stick,point(k))
    page.wait_for_timeout(95)
    tick(3)
    assert evaluate("P.attack?.key==='side'&&axes().x>.45&&chargeLevel('j')>0")
    tick(25)
    assert evaluate("P.history.filter(h=>h.type==='command').length===1")
    send('Move',stick,point('[data-hit=j]'))
    page.wait_for_timeout(110)
    tick(1)
    send('Move',stick,point(k))
    page.wait_for_timeout(95)
    tick(1)
    assert evaluate("P.attack?.key==='side2'&&chargeLevel('j')>0"), evaluate('P.history')
    send('Cancel')
    assert evaluate("!holds.size&&stickId===null&&!axes().x&&!P.pending.length&&!chargeLevel('j')")
    print('Simultaneous stick and charge, dwell, reentry and touchcancel passed',flush=True)

    evaluate("()=>{pick=0;start(true)}")
    send('Start',point(j))
    for zone in ['i','o']:
        send('Move',point('#zone-'+zone))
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
    assert evaluate("P.cast?.key==='assist'&&!holds.size&&P.pending.length===0"), evaluate('P.history')
    print('Held shot across both melee arcs, unassigned slot, release suppression and two-finger assist passed',flush=True)

    # Delayed delivery must preserve the physical gap on either side of the chord threshold.
    for gap, expected in [(0.044, ['h']), (0.130, ['j', 'k'])]:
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

    commands="P.history.filter(h=>h.type==='command').map(h=>h.k)"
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
            tick(2)
            assert evaluate(commands)==[top]
            lower=slide(.76,bottom)
            assert lower['y']-upper['y']>pad['height']*.25
            send('Move',home)
            back=face(sel)
            assert back['held'] and hypot(back['x']-home['x'],back['y']-home['y'])<1,back
            page.wait_for_timeout(105)
            tick(1)
            slide(.76,bottom)
            send('End')
            tick(1)
            check_home(sel)
            assert evaluate(commands)==[top,bottom,bottom],evaluate(commands)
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
    assert evaluate('holds.size===1')
    send('Cancel')
    check_home(k)
    assert evaluate('!holds.size&&!P.pending.length') and not evaluate(commands)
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

    for event in ['pause();pause()', 'menu();start(true)', 'training=false;E.hp=0;simulate(.01)']:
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
    print('Pause, menu, finish and empty drag cleared motion without stray primaries. Ordinary tap passed',flush=True)
