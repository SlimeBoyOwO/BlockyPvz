#!/usr/bin/env python3
"""Verify the HUD fullscreen button and mobile default fullscreen on entering play."""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + ROOT.replace('\\', '/') + '/index.html'
PHONE_UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 '
            '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio']

with sync_playwright() as p:
    b = p.chromium.launch(channel='chromium', args=ARGS)
    errs = []

    # Desktop: the fullscreen button toggles document fullscreen.
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL + '#nomenu')
    pg.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    pg.wait_for_timeout(200)
    assert pg.evaluate("__pvz.UI.U.viewBtns.some(b=>b.id==='full')")
    assert pg.evaluate('!!document.fullscreenElement') is False

    def center(id_):
        return pg.evaluate("(id)=>{const b=__pvz.UI.U.viewBtns.find(b=>b.id===id);return [b.x+b.w/2,b.y+b.h/2];}", id_)

    pg.mouse.click(*center('full'))
    pg.wait_for_timeout(250)
    assert pg.evaluate('!!document.fullscreenElement') is True
    pg.mouse.click(*center('full'))
    pg.wait_for_timeout(250)
    assert pg.evaluate('!!document.fullscreenElement') is False
    print('desktop fullscreen button OK')
    pg.close()

    # Mobile: entering the battlefield from the menu goes fullscreen by default.
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, user_agent=PHONE_UA)
    mp = ctx.new_page()
    mp.on('pageerror', lambda e: errs.append(str(e)))
    mp.goto(URL)
    mp.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    mp.wait_for_timeout(250)
    assert mp.evaluate('__pvz.menu.state.open') is True
    assert mp.evaluate('!!document.fullscreenElement') is False
    mp.locator('.lw-start').click()
    mp.wait_for_timeout(400)
    assert mp.evaluate('__pvz.menu.state.open') is False
    assert mp.evaluate('!!document.fullscreenElement') is True
    # The fullscreen button exits even on mobile.
    bx, by = mp.evaluate("(()=>{const b=__pvz.UI.U.viewBtns.find(b=>b.id==='full');return [b.x+b.w/2,b.y+b.h/2];})()")
    dpr = mp.evaluate('__pvz.R.dpr')
    mp.touchscreen.tap(bx / dpr, by / dpr)
    mp.wait_for_timeout(300)
    assert mp.evaluate('!!document.fullscreenElement') is False
    print('mobile auto fullscreen from menu OK')
    ctx.close()

    # Mobile direct entry (#nomenu): the first tap grants the gesture and enters fullscreen.
    ctx2 = b.new_context(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, user_agent=PHONE_UA)
    mp2 = ctx2.new_page()
    mp2.on('pageerror', lambda e: errs.append(str(e)))
    mp2.goto(URL + '#nomenu')
    mp2.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    mp2.wait_for_timeout(250)
    assert mp2.evaluate('!!document.fullscreenElement') is False
    mp2.touchscreen.tap(422, 200)
    mp2.wait_for_timeout(350)
    assert mp2.evaluate('!!document.fullscreenElement') is True
    print('mobile direct-entry fallback OK')
    ctx2.close()

    assert errs == [], errs
    b.close()
