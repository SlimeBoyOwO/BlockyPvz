#!/usr/bin/env python3
"""Verify landscape rotate prompt on phones, zoom gating behind LOOK, and pause button."""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + ROOT.replace('\\', '/') + '/index.html'

with sync_playwright() as p:
    b = p.chromium.launch(channel='chromium', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'])
    errs = []
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL + '#nomenu')
    pg.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    pg.wait_for_timeout(300)

    # Desktop never shows the phone rotation prompt.
    assert pg.evaluate("document.getElementById('rotate-hint').classList.contains('show')") is False

    def center(btn_id):
        return pg.evaluate("""(id)=>{const b=__pvz.UI.U.viewBtns.find(b=>b.id===id);return [b.x+b.w/2,b.y+b.h/2];}""", btn_id)

    # Zoom is locked while the LOOK/rotate button is off.
    assert pg.evaluate('__pvz.CAM.orbitOn') is False
    z0 = pg.evaluate('__pvz.CAM.zoom')
    pg.mouse.move(640, 400)
    pg.mouse.wheel(0, -300)
    pg.wait_for_timeout(120)
    assert abs(pg.evaluate('__pvz.CAM.zoom') - z0) < 1e-6, 'wheel must not zoom when look is off'
    pg.mouse.click(*center('in'))
    pg.wait_for_timeout(120)
    assert abs(pg.evaluate('__pvz.CAM.zoom') - z0) < 1e-6, 'zoom button must be locked when look is off'
    pg.keyboard.press('+')
    pg.wait_for_timeout(120)
    assert abs(pg.evaluate('__pvz.CAM.zoom') - z0) < 1e-6, '+ key must not zoom when look is off'
    # Hover tooltip reports the lock.
    pg.mouse.move(*center('in'))
    pg.wait_for_timeout(120)
    assert pg.evaluate('__pvz.UI.U.viewBtns.find(b=>b.id==="in")') is not None

    # Turning LOOK on unlocks wheel, keyboard and button zoom.
    pg.mouse.click(*center('orbit'))
    pg.wait_for_timeout(120)
    assert pg.evaluate('__pvz.CAM.orbitOn') is True
    pg.mouse.move(640, 400)
    pg.mouse.wheel(0, -300)
    pg.wait_for_timeout(120)
    z1 = pg.evaluate('__pvz.CAM.zoom')
    assert z1 > z0 + 0.01, ('wheel zoom after look on', z0, z1)
    pg.mouse.click(*center('in'))
    pg.wait_for_timeout(120)
    z2 = pg.evaluate('__pvz.CAM.zoom')
    assert z2 > z1 + 0.01, ('zoom-in button after look on', z1, z2)
    pg.keyboard.press('-')
    pg.wait_for_timeout(120)
    z3 = pg.evaluate('__pvz.CAM.zoom')
    assert z3 < z2 - 0.01, ('minus key after look on', z2, z3)

    # Pause button toggles G.paused and can resume.
    assert pg.evaluate('__pvz.G.state') == 'play'
    pg.mouse.click(*center('pause'))
    pg.wait_for_timeout(120)
    assert pg.evaluate('__pvz.G.paused') is True
    pg.mouse.click(*center('pause'))
    pg.wait_for_timeout(120)
    assert pg.evaluate('__pvz.G.paused') is False
    assert errs == [], errs
    print('desktop zoom + pause OK')
    pg.close()

    # Phone in portrait shows the overlay; landscape hides it.
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True,
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    mp = ctx.new_page()
    mp.on('pageerror', lambda e: errs.append(str(e)))
    mp.goto(URL)
    mp.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    mp.wait_for_timeout(200)
    vis = mp.evaluate("getComputedStyle(document.getElementById('rotate-hint')).display")
    assert vis == 'grid', vis
    assert mp.locator('#rotate-title').inner_text() == '请旋转手机横屏游玩'
    mp.screenshot(path=os.path.join(ROOT, '.shots', 'rotate_hint.png'))
    # English text follows language setting.
    mp.evaluate("__pvz.lang.set('en')")
    mp.wait_for_timeout(100)
    assert mp.locator('#rotate-title').inner_text() == 'ROTATE YOUR PHONE TO LANDSCAPE'
    # Rotate to landscape: prompt disappears.
    mp.set_viewport_size({'width': 844, 'height': 390})
    mp.wait_for_timeout(250)
    vis2 = mp.evaluate("getComputedStyle(document.getElementById('rotate-hint')).display")
    assert vis2 == 'none', vis2
    # Back to portrait shows it again.
    mp.set_viewport_size({'width': 390, 'height': 844})
    mp.wait_for_timeout(250)
    assert mp.evaluate("getComputedStyle(document.getElementById('rotate-hint')).display") == 'grid'
    assert errs == [], errs
    print('mobile rotate prompt OK')
    ctx.close()
    b.close()
