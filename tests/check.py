"""Run after python3 release.py. Requires Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from mobile import mobile_checks
from training import training_checks

root = Path(__file__).resolve().parents[1]
with ZipFile(root / 'skyline.zip') as archive:
    assert archive.testzip() is None
    assert archive.read('晴空交锋.html') == (root / 'index.html').read_bytes()
    assert '特殊射击' in archive.read('操作指南.txt').decode('utf-8-sig')

with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root)) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--use-gl=angle','--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    assert page.goto(f'http://127.0.0.1:{server.server_port}/').ok
    assert not errors, errors
    results = page.evaluate((root / 'tests/combat.js').read_text())
    print(*results, sep='\n', flush=True)
    assert not errors, errors
    print(f'{len(results)} combat checks passed')
    assert page.evaluate('R.info.render.triangles > 0 && !R.getContext().isContextLost()')
    print(page.evaluate((root / 'tests/cinder.js').read_text(encoding='utf-8')), flush=True)
    page.tap('#practice')
    client = page.context.new_cdp_session(page)

    def touch(kind, selector=None):
        points = []
        if selector:
            box = page.locator(selector).bounding_box()
            points.append({'x': box['x'] + box['width']/2, 'y': box['y'] + box['height']/2})
        client.send('Input.dispatchTouchEvent', {'type': 'touch'+kind, 'touchPoints': points})

    touch('Start', '[data-k=j]')
    touch('Move', '[data-k=k]')
    page.wait_for_function("E.hp < 600 && chargeLevel('j') > 0")
    assert page.evaluate('P.pools.br.n === 10')
    page.wait_for_function("chargeLevel('j') === 1")
    touch('End')
    page.wait_for_function("P.form === 'core'")
    touch('Start', '[data-k=k]')
    touch('Move', '#zone-o')
    touch('End')
    page.wait_for_function("P.form === 'sword'")
    print('Touch charge, melee, detach and recombine passed', flush=True)
    page.keyboard.press('Escape')
    page.get_by_role('button', name='重选机体').tap()
    page.locator('.pick').nth(1).tap()
    page.tap('#go')
    page.wait_for_function("state === 'play' && !training && P.id === 1 && time < rules.limit")
    page.evaluate('matchAge = rules.limit - .01')
    page.wait_for_function("state === 'end'")
    page.get_by_role('button', name='再战一局').tap()
    page.wait_for_function("state === 'ready' && time === rules.limit && P.hp === 600 && E.hp === 600")
    assert not errors, errors
    print('WebGL, pause, countdown, time up and rematch passed')
    page.evaluate('menu()')
    mobile_checks(page)
    training_checks(page)
    assert not errors, errors
    browser.close()
    server.shutdown()
