#!/usr/bin/env python3
"""Smoke test for the rebuilt BDEngine model studio (studio.html)."""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = 'file://' + os.path.join(ROOT, 'studio.html').replace('\\', '/')

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.goto(PAGE)
    pg.wait_for_timeout(1600)

    print('models', pg.evaluate('__studio.instances.length'))
    print('list', pg.evaluate("document.querySelectorAll('#list .item').length"))
    print('stats', pg.evaluate("[stModels.textContent, stParts.textContent, stHeads.textContent]"))

    # sidebar focus
    pg.locator('#list .item').nth(5).click()
    pg.wait_for_timeout(700)
    print('focus title', pg.evaluate('tName.textContent'))
    print('focus hash', pg.evaluate('location.hash'))
    print('visible groups', pg.evaluate('__studio.instances.filter(i=>i.group.visible).length'))
    print('active item', pg.evaluate("document.querySelectorAll('#list .item.on').length"))
    pg.screenshot(path=os.path.join(ROOT, '.shots', 'studio_focus.png'))

    # overview
    pg.locator('#overview').click()
    pg.wait_for_timeout(800)
    print('after overview visible', pg.evaluate('__studio.instances.filter(i=>i.group.visible).length'))
    print('title hidden', pg.evaluate("titlecard.classList.contains('hide')"))

    # names toggle
    pg.locator('#names').click()
    pg.wait_for_timeout(200)
    print('labels shown', pg.evaluate("[...document.querySelectorAll('.tag')].filter(t=>t.style.display!=='none').length"))
    pg.screenshot(path=os.path.join(ROOT, '.shots', 'studio_names.png'))
    pg.locator('#names').click()

    # search
    pg.fill('#q', 'player')
    pg.wait_for_timeout(200)
    print('search player', pg.evaluate("[...document.querySelectorAll('#list .item')].filter(x=>x.style.display!=='none').length"))
    pg.fill('#q', '')
    pg.wait_for_timeout(150)

    # drag orbit
    y0 = pg.evaluate('__studio.cam.yaw')
    pg.mouse.move(900, 500)
    pg.mouse.down()
    pg.mouse.move(1000, 540, steps=10)
    pg.mouse.up()
    pg.wait_for_timeout(200)
    print('yaw', round(y0, 2), '->', round(pg.evaluate('__studio.cam.yaw'), 2))

    # wheel zoom
    r0 = pg.evaluate('__studio.cam.radius')
    pg.mouse.move(900, 500)
    pg.mouse.wheel(0, -400)
    pg.wait_for_timeout(200)
    print('radius', round(r0, 1), '->', round(pg.evaluate('__studio.cam.radius'), 1))

    # click a model in the 3D view (its head is solid, unlike some hollow props)
    pg.locator('#overview').click()
    pg.wait_for_timeout(700)
    pg.evaluate('''() => {
      const it = __studio.instances[5];
      const v = new THREE.Vector3();
      (it.group.getObjectByName('mcHead') || it.group).getWorldPosition(v);
      v.project(__studio.camera);
      const r = document.querySelector('#gl').getBoundingClientRect();
      window.__clickPt = [(v.x*.5+.5)*r.width + r.left, (-v.y*.5+.5)*r.height + r.top];
      return window.__clickPt;
    }''')
    pt = pg.evaluate('window.__clickPt')
    pg.mouse.click(pt[0], pt[1])
    pg.wait_for_timeout(700)
    print('click focused', pg.evaluate('tName.textContent'))

    # reset
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(700)
    print('esc title hidden', pg.evaluate("titlecard.classList.contains('hide')"))

    # mobile
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(500)
    pg.locator('#menu').click()
    pg.wait_for_timeout(300)
    pg.locator('#list .item').nth(5).click()
    pg.wait_for_timeout(700)
    print('mobile focus', pg.evaluate('tName.textContent'))
    pg.screenshot(path=os.path.join(ROOT, '.shots', 'studio_mobile.png'))

    print('errors:', errs[:10])
    b.close()
