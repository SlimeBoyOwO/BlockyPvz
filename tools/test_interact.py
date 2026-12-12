#!/usr/bin/env python3
"""Smoke test: plant by clicking, orbit by dragging, zoom by wheel, reset button."""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, '.shots')
os.makedirs(SHOTS, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=1)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.goto('file://' + ROOT.replace('\\', '/') + '/index.html#nomenu')
    pg.wait_for_timeout(1000)

    cam0 = pg.evaluate('({...__pvz.CAM})')
    print('cam0', {k: round(cam0[k], 3) for k in ('yaw', 'elev', 'x', 'z', 'zoom')})

    # Project a lawn cell and the peashooter card, then click them.
    card = pg.evaluate('(()=>{const c=__pvz.UI.U.cards[0];return [c.x+c.w/2, c.y+c.h/2];})()')
    # Centre of lane 3, column 3 in the 10x18 lawn.
    cell = pg.evaluate('(()=>{const L=__pvz.LAWN; const q=__pvz.UI.proj((3-(L.cols-1)/2)*L.cell, 0, (3-(L.rows-1)/2)*L.cell); return [q.x,q.y];})()')
    print('card', card, 'cell', cell)
    pg.mouse.click(card[0], card[1])
    pg.wait_for_timeout(150)
    pg.mouse.click(cell[0], cell[1])
    pg.wait_for_timeout(250)
    print('planted', pg.evaluate('__pvz.G.plants.map(p=>[p.kind,p.row,p.col])'))

    # Drag to orbit.
    pg.mouse.move(800, 500)
    pg.mouse.down()
    pg.mouse.move(880, 540, steps=8)
    pg.mouse.up()
    pg.wait_for_timeout(200)
    cam1 = pg.evaluate('({...__pvz.CAM})')
    print('cam after orbit', {k: round(cam1[k], 3) for k in ('yaw', 'elev', 'x', 'z', 'zoom')})

    # Wheel zoom at a point.
    pg.mouse.move(640, 400)
    pg.mouse.wheel(0, -300)
    pg.wait_for_timeout(200)
    cam2 = pg.evaluate('({...__pvz.CAM})')
    print('cam after wheel', {k: round(cam2[k], 3) for k in ('yaw', 'elev', 'x', 'z', 'zoom')})

    # Left-drag only orbits while the look button is on. Right-drag and the
    # wheel keep working either way.
    pg.evaluate('__pvz.CAM.orbitOn = false; __pvz.camReset(); __pvz.applyCamera()')
    yaw0 = pg.evaluate('__pvz.CAM.yaw')
    pg.mouse.move(800, 500)
    pg.mouse.down()
    pg.mouse.move(880, 540, steps=6)
    pg.mouse.up()
    pg.wait_for_timeout(150)
    print('left drag, look off', round(yaw0, 3), '->', round(pg.evaluate('__pvz.CAM.yaw'), 3))
    pg.mouse.move(800, 500)
    pg.mouse.down(button='right')
    pg.mouse.move(880, 540, steps=6)
    pg.mouse.up(button='right')
    pg.wait_for_timeout(150)
    print('right drag pans with look off', pg.evaluate('({x:Math.round(__pvz.CAM.x*100)/100,z:Math.round(__pvz.CAM.z*100)/100})'))
    look = pg.evaluate('(()=>{const b=__pvz.UI.U.viewBtns.find(b=>b.id==="orbit");return [b.x+b.w/2,b.y+b.h/2];})()')
    pg.mouse.click(*look)
    pg.wait_for_timeout(120)
    print('look button on', pg.evaluate('__pvz.CAM.orbitOn'))
    pg.mouse.move(800, 500)
    pg.mouse.down()
    pg.mouse.move(880, 540, steps=6)
    pg.mouse.up()
    pg.wait_for_timeout(150)
    print('left drag, look on yaw', round(pg.evaluate('__pvz.CAM.yaw'), 3))

    # Plant again after the view changed, using the new projection.
    pg.evaluate('__pvz.G.cool.pea = 0; __pvz.G.sun = 999')
    cell2 = pg.evaluate('(()=>{const L=__pvz.LAWN; const q=__pvz.UI.proj((4-(L.cols-1)/2)*L.cell, 0, (4-(L.rows-1)/2)*L.cell); return [q.x,q.y];})()')
    pg.mouse.click(*card)
    pg.wait_for_timeout(100)
    pg.mouse.click(cell2[0], cell2[1])
    pg.wait_for_timeout(250)
    print('planted2', pg.evaluate('__pvz.G.plants.map(p=>[p.kind,p.row,p.col])'))

    # Sun collection after the view changed.
    pos = pg.evaluate("""()=>{ const s=__pvz.G.suns[0] || __pvz.spawnSun(0, 1.2, 0, false, 25);
      const q=__pvz.UI.proj(s.x, s.y, s.z); return [q.x, q.y, __pvz.G.sun]; }""")
    pg.mouse.click(pos[0], pos[1])
    pg.wait_for_timeout(150)
    print('sun collected', pos[2], '->', pg.evaluate('__pvz.G.sun'))

    # Reset via the view button.
    btn = pg.evaluate('(()=>{const b=__pvz.UI.U.viewBtns.find(b=>b.id==="reset");return [b.x+b.w/2,b.y+b.h/2];})()')
    pg.mouse.click(*btn)
    pg.wait_for_timeout(200)
    cam3 = pg.evaluate('({...__pvz.CAM})')
    print('cam after reset', {k: round(cam3[k], 3) for k in ('yaw', 'elev', 'x', 'z', 'zoom')})

    pg.screenshot(path=os.path.join(SHOTS, 'interact.png'))
    print('errors:', errs[:8])
    b.close()
