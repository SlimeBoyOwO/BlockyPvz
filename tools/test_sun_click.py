#!/usr/bin/env python3
"""Verify the sun auto-collect ring is gone, sun click radius is larger, and pulled suns are clickable."""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + ROOT.replace('\\', '/') + '/index.html'

with sync_playwright() as p:
    b = p.chromium.launch(channel='chromium', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL + '#nomenu')
    pg.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    pg.wait_for_timeout(300)

    def reset_lawn():
        pg.evaluate("""() => {
          __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
          __pvz.G.suns.length = 0; __pvz.G.zombies.length = 0;
        }""")

    # 1. No progress ring is drawn around a waiting sun.
    reset_lawn()
    pg.evaluate("""() => {
      window.__arcs = 0;
      const proto = CanvasRenderingContext2D.prototype;
      if (!proto.__sunTestArc) {
        const orig = proto.arc;
        proto.arc = function(...a) { window.__arcs++; return orig.apply(this, a); };
        proto.__sunTestArc = true;
      }
    }""")
    pg.wait_for_timeout(120)
    base = pg.evaluate("(()=>{window.__arcs=0; return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(window.__arcs))));})()")
    pg.evaluate("""() => {
      const s = __pvz.spawnSun(0, .55, 0, false, 25);
      s.landed = true; s.auto = 1; s.life = 20;
    }""")
    pg.wait_for_timeout(120)
    withsun = pg.evaluate("(()=>{window.__arcs=0; return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(window.__arcs))));})()")
    assert withsun <= base, ('sun ring should not add arcs', base, withsun)
    print('ring removed OK', base, withsun)

    # 2. Clicking outside the old 10*s radius but inside the new radius collects the sun.
    reset_lawn()
    setup = pg.evaluate("""() => {
      const s = __pvz.spawnSun(-5, .55, -1, false, 25);
      s.landed = true; s.auto = 0; s.life = 20;
      const p = __pvz.UI.proj(s.x, s.y, s.z);
      return { x: p.x, y: p.y, s: __pvz.UI.U.s, dpr: __pvz.R.dpr, sun: __pvz.G.sun };
    }""")
    old_r = 10 * setup['s']
    new_r = max(18 * setup['s'], 22 * setup['dpr'])
    off = (old_r + new_r) / 2
    pg.mouse.click(setup['x'] / setup['dpr'] + off / setup['dpr'], setup['y'] / setup['dpr'])
    pg.wait_for_timeout(80)
    assert pg.evaluate('__pvz.G.sun') == setup['sun'] + 25, 'larger sun hit radius'
    print('expanded hit radius OK', round(old_r), '->', round(new_r))

    # 3. A sun being pulled by Ra can still be collected by a click.
    reset_lawn()
    info = pg.evaluate("""() => {
      const ra = __pvz.spawnZombie(4, { type: 'ra', x: 5 }); ra.sumCd = 0;
      const sun = __pvz.spawnSun(0, 1, -1, true, 75);
      sun.landed = true; sun.auto = 0; sun.life = 20;
      window.__ra = ra; window.__sun = sun;
      for (let i = 0; i < 18; i++) __pvz.tick(1, 1 / 30);
      return { pulled: !!sun.pulledBy, sunBefore: __pvz.G.sun };
    }""")
    assert info['pulled'], 'Ra should be pulling the sun'
    clicked = pg.evaluate("""() => {
      const s = __sun, p = __pvz.UI.proj(s.x, s.y, s.z);
      const o = { pointerId: 77, pointerType: 'mouse', button: 0, clientX: p.x / __pvz.R.dpr, clientY: p.y / __pvz.R.dpr };
      window.dispatchEvent(new PointerEvent('pointerdown', o));
      window.dispatchEvent(new PointerEvent('pointerup', o));
      return { sun: __pvz.G.sun, gone: !__pvz.G.suns.includes(s), stolen: __ra.stolenSun || 0 };
    }""")
    assert clicked['gone'] and clicked['sun'] == info['sunBefore'] + 75 and clicked['stolen'] == 0, clicked
    print('pulled sun click OK')
    assert errs == [], errs
    b.close()
