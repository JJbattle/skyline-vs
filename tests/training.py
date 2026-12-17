"""Use the training UI on the same mobile page with animation ticks under test control."""


def training_checks(page):
    evaluate = page.evaluate
    tap = page.tap

    def run(n):
        evaluate("n=>{for(let i=0;i<n;i++)simulate(.01);drawHud()}", n)

    def configure(player_ai=False, enemy_ai=False, debug=False):
        tap('#settings')
        assert evaluate("state==='settings'&&!holds.size")
        for key, enabled in [('playerAI',player_ai),('enemyAI',enemy_ai),('debug',debug)]:
            option=page.locator(f'[data-option={key}][data-value="{int(enabled)}"]')
            option.tap()
            assert option.get_attribute('aria-pressed')=='true'
        tap('#apply')
        assert evaluate("state==='play'&&training")
        assert evaluate("[controller(P),controller(E)]")==['ai' if player_ai else 'player','ai' if enemy_ai else 'dummy']
        assert page.locator('#stick').is_visible()!=player_ai
        assert page.locator('#buttons').is_visible()!=player_ai
        for sel in ['#settings','#leave','#boost','#loadout','.health','#pause']:
            assert page.locator(sel).is_visible(),sel

    def assert_clean():
        assert evaluate("""()=>state==='menu'&&!training&&!P&&!E&&!shots.length&&!fx.length&&!clash&&
          !combatTime&&!matchAge&&!outro&&!countdown&&!restartIn&&!freeze&&!stickId&&!holds.size&&
          !keys.size&&!practiceOptions.playerAI&&!practiceOptions.enemyAI&&
          bots.every(b=>!b.pending.length&&!b.attack&&!b.cast&&!b.link&&!b.think&&!b.aiFire&&!b.aiCharge)&&
          !bots[0].recall&&bots[1].drones.every(d=>!d.mode)&&!document.querySelector('#hud')""")
        assert page.locator('#practice').is_visible()

    evaluate("()=>{menu(0);start(true)}")
    configure(debug=True)
    tap('[data-k=j]')
    run(12)
    assert evaluate("P.pools.br.n===9&&shots.length>0&&!E.history.length")
    assert '入队 · 已出招' in page.locator('#inputLog').inner_text()
    tap('#leave')
    assert_clean()
    print('Player vs dummy, command log, one-tap exit with a live projectile and clean menu passed',flush=True)

    # Seed only the RNG. All actions and knockouts still come from the live game.
    evaluate("""()=>{
      window.originalRandom=Math.random
      let seed=701
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    }""")
    tap('#practice')
    configure(enemy_ai=True)
    tap('[data-k=k]')
    run(250)
    assert evaluate("""P.history.some(e=>e.type==='command'&&e.k==='k'&&e.source!=='ai')&&
      E.history.some(e=>e.source==='ai'&&e.resolvedAt!==undefined)""")
    configure(player_ai=True)
    run(500)
    assert evaluate("P.history.some(e=>e.source==='ai')&&P.bestDmg>0&&!E.history.length&&!P.pending.length"),evaluate('P.history')
    assert evaluate("P.hp===600")
    print('Player vs AI and AI vs dummy exercised both real decision paths',flush=True)

    configure(player_ai=True,enemy_ai=True)
    page.keyboard.press('j')
    page.keyboard.down('w')
    assert evaluate("!keys.size&&!holds.size&&!P.pending.length&&!P.history.length")
    page.keyboard.up('w')
    run(200)
    assert evaluate("bots.every(b=>b.history.some(e=>e.source==='ai'&&e.resolvedAt!==undefined))")
    assert evaluate("""()=>{
      for(let n=0;n<25000&&!restartIn;n++){
       simulate(.01)
       if(!bots.every(b=>b.energy>=0&&b.energy<=b.maxBP&&
         Object.values(b.pools).every(pool=>pool.n>=0&&pool.n<=pool.max)))throw Error('resource bounds')
      }
      drawHud()
      return restartIn===3&&(!P.hp||!E.hp)&&!holds.size
    }"""),evaluate('[combatTime,P.hp,E.hp]')
    ko=evaluate('[combatTime,P.hp,E.hp]')
    run(299)
    assert evaluate('[combatTime,P.hp,E.hp]')==ko
    assert '1 秒后重开' in page.locator('#callout').inner_text()
    run(1)
    assert evaluate("""!restartIn&&!combatTime&&!shots.length&&!fx.length&&
       bots.every(b=>b.hp===600&&b.energy===b.maxBP&&!b.history.length&&controller(b)==='ai')""")
    assert page.locator('#buttons').is_hidden() and page.locator('#boost').is_visible()
    run(25)
    assert evaluate("bots.every(b=>b.history.some(e=>e.source==='ai'))")
    print('AI vs AI produced a KO at %.2fs (%d/%d HP), froze for 2.99s and restarted at 3s'%tuple(ko),flush=True)
    # Exit a second KO countdown; a later frame must never resurrect the fight.
    evaluate("()=>{P.hp=0;simulate(.01);drawHud()}")
    assert evaluate("restartIn===3")
    tap('#leave')
    assert_clean()
    evaluate("()=>{Math.random=window.originalRandom;delete window.originalRandom}")
    tap('#practice')
    assert evaluate("controller(P)==='player'&&controller(E)==='dummy'&&!restartIn&&!matchAge")
    tap('#leave')
    assert_clean()
    print('Exiting the KO countdown cancelled the restart and cleared AI control',flush=True)
    for panel in ['#settings','#pause']:
        tap('#practice')
        tap(panel)
        tap('#leave')
        assert_clean()
    print('Training exit also remained available from settings and pause',flush=True)
