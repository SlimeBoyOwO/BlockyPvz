#!/usr/bin/env python3
"""Pool test: water lanes, lily pads and planting on top of them."""
import os

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, '.shots')
os.makedirs(SHOTS, exist_ok=True)
URL = 'file://' + os.path.join(ROOT, 'index.html').replace('\\', '/') + '#pool'

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'])
    pg = b.new_page(viewport={'width': 1400, 'height': 850}, device_scale_factor=1)
    errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.goto(URL)
    pg.wait_for_timeout(1200)
    pg.wait_for_function("__pvz.PLANT_ICON && __pvz.PLANT_ICON.ready", timeout=8000)

    def js(code):
        return pg.evaluate(code)

    print('pool boot', js("({level:__pvz.G.level, pool:__pvz.WORLD.pool, water:__pvz.WORLD.poolGroup.visible, woods:__pvz.WORLD.woods.visible, page:__pvz.G.cardPage, rows:__pvz.LEVELS[3].waterRows, cards:__pvz.UI.U.cards.map(c=>c.kind)})"))
    print('lily icon', js("!!__pvz.PLANT_ICON.cvs.lily"))
    print('lily def', js("[__pvz.PLANT.lily.cost, __pvz.PLANT.lily.hp, __pvz.PLANT.lily.kind, __pvz.PLANT.lily.page]"))
    print('pool plants', js("[['squash','threepeater','tallnut'].map(k => __pvz.PLANT[k] && [__pvz.PLANT[k].cost, __pvz.PLANT[k].hp, __pvz.PLANT[k].kind, __pvz.PLANT[k].page]), ['squash','threepeater','tallnut'].map(k => !!__pvz.PLANT_ICON.cvs[k])]"))
    print('levels', js("[__pvz.LEVELS.length, __pvz.nextLevel(2), __pvz.nextLevel(3)]"))

    # --- water only takes a lily pad; a pad then takes any other plant ---
    js("""() => {
      __pvz.newGame(3); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__steps = [];
      __steps.push(['pea dry', __pvz.plantAt(3, 4, 'pea')]);
      __steps.push(['lily land', __pvz.plantAt(0, 4, 'lily')]);
      __steps.push(['lily water', __pvz.plantAt(3, 4, 'lily')]);
      window.__pad = __pvz.G.plants[0];
      __steps.push(['pea on pad', __pvz.plantAt(3, 4, 'pea')]);
      window.__pea = __pvz.G.plants[1];
      __steps.push(['double pad', __pvz.plantAt(3, 4, 'lily')]);
      __steps.push(['wall on pad', __pvz.plantAt(3, 4, 'wall')]);
      __steps.push(['pea land', __pvz.plantAt(0, 4, 'pea')]);
    }""")
    js("__pvz.tick(1, 1/30)")
    print('steps', js("__steps"))
    print('links', js("[__pvz.G.grid[3][4].kind, __pad.rider === __pea, __pea.pad === __pad, __pvz.G.plants.length, __pvz.G.grid[0][4].kind]"))
    print('views', js("[!!__pvz.view.plant(__pad), !!__pvz.view.plant(__pea), __pvz.view.plant(__pea).group.position.y, __pvz.view.plant(__pad).group.position.y]"))

    # --- zombies chew the rider first, then the pad survives ---
    js("""() => {
      __pvz.newGame(3); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(3, 4, 'lily'); window.__pad2 = __pvz.G.plants[0];
      __pvz.plantAt(3, 4, 'wall'); window.__rider2 = __pvz.G.plants[1];
      window.__z = __pvz.spawnZombie(3, {x: __rider2.x + 0.3});
      __pvz.tick(60, 1/30);
    }""")
    print('bite rider', js("[__rider2.hp, __rider2.maxHp, __pad2.hp, __pad2.maxHp, !!__pad2.rider]"))

    # --- shovel digs the rider, leaves the pad, then digs the pad ---
    js("""() => {
      __pvz.newGame(3); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(3, 4, 'lily'); __pvz.plantAt(3, 4, 'pea');
      window.__sp = __pvz.G.plants[1]; window.__spad = __pvz.G.plants[0];
      window.__s1 = __pvz.shovelAt(3, 4);
    }""")
    print('shovel rider', js("[__s1, __sp.dead, __spad.dead, __pvz.G.grid[3][4] === __spad, !!__spad.rider]"))
    print('shovel pad', js("[__pvz.shovelAt(3, 4), __spad.dead, __pvz.G.grid[3][4]]"))

    # --- zombies in a water lane wear a swim ring; land lanes do not ---
    js("""() => {
      __pvz.newGame(3); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__sw = __pvz.spawnZombie(4, {x: 2});
      window.__swl = __pvz.spawnZombie(0, {x: 2});
      __pvz.tick(2, 1/30);
    }""")
    print('swim ring', js("[!!__pvz.view.zombie(__sw).swim, __pvz.view.zombie(__sw).swim.visible, __pvz.view.zombie(__swl).swim.visible]"))
    js("__sw.row = 0; __sw.z = 10; __pvz.tick(1, 1/30)")
    print('ring off water', js("__pvz.view.zombie(__sw).swim.visible"))

    # --- three-peater fires into its own lane and the two neighbours ---
    js("""() => {
      __pvz.newGame(3); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(1, 4, 'threepeater');
      window.__tp = __pvz.G.plants[0];
      __pvz.G.plants[0].fire = 0;
      __pvz.spawnZombie(0, {x: 14}); __pvz.spawnZombie(1, {x: 14}); __pvz.spawnZombie(2, {x: 14});
      __pvz.tick(10, 1/30);
    }""")
    print('threepeater', js("[__tp.kind, __pvz.G.peas.length, [...new Set(__pvz.G.peas.map(q => q.row))].sort()]"))

    # --- squash leaps at a nearby zombie and flattens it ---
    js("""() => {
      __pvz.newGame(3); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(1, 4, 'squash'); window.__sq = __pvz.G.plants[0];
      window.__sqz = __pvz.spawnZombie(1, {x: __sq.x + 1.2});
      __pvz.tick(40, 1/30);
    }""")
    print('squash', js("[__sq.dead, __sqz.dying || __sqz.dead, __sq.hp, __sqz.hp]"))

    # --- a cherry bomb on a pad goes off and leaves the pad ---
    js("""() => {
      __pvz.newGame(3); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(3, 4, 'lily'); __pvz.plantAt(3, 4, 'cherry');
      window.__cpad = __pvz.G.plants[0];
      __pvz.tick(80, 1/30);
    }""")
    print('bomb rider', js("[__cpad.dead, __pvz.G.grid[3][4] === __cpad, __cpad.rider]"))

    # --- pool waves use the pool roster and no graves ---
    js("""() => {
      const allowed = new Set(['basic','cone','bucket','pole','football']);
      window.__proster = {};
      for (const w of [1,2,3,4,5,6,8,10]) {
        const seen = new Set();
        for (let i = 0; i < 80; i++) seen.add(__pvz.zombieTypeForWave(w, 3));
        __proster[w] = {types: [...seen], ok: [...seen].every(t => allowed.has(t))};
      }
    }""")
    print('roster', js("__proster"))
    js("__pvz.newGame(3); __pvz.tick(3, 1/30)")
    print('no graves', js("[__pvz.G.graves.length, __pvz.LEVELS[3].graves]"))

    # --- Egypt -> pool -> day through the real terrain break ---
    js("__pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.startPool()")
    js("__pvz.tick(560, 1/30)")
    print('rise into pool', js("[__pvz.G.level, __pvz.G.state, __pvz.WORLD.pool, __pvz.WORLD.poolGroup.visible, __pvz.WORLD.egyptGroup.visible, __pvz.G.cardPage]"))
    js("__pvz.startDay()")
    js("__pvz.tick(560, 1/30)")
    print('back to day', js("[__pvz.G.level, __pvz.G.state, __pvz.WORLD.poolGroup.visible, __pvz.WORLD.meadowDay.visible]"))

    # --- screenshot the pool with pads, riders and a visitor ---
    js("""() => {
      document.getElementById('hud').style.display = '';
      __pvz.newGame(3); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.G.sun = 9999;
      __pvz.plantAt(3, 3, 'lily'); __pvz.plantAt(3, 3, 'sun');
      __pvz.plantAt(4, 2, 'lily'); __pvz.plantAt(4, 2, 'pea');
      __pvz.plantAt(5, 4, 'lily'); __pvz.plantAt(5, 4, 'wall');
      __pvz.plantAt(6, 3, 'lily'); __pvz.plantAt(6, 3, 'repeater');
      __pvz.plantAt(2, 4, 'sun');
      __pvz.plantAt(1, 2, 'squash');
      __pvz.plantAt(1, 6, 'threepeater');
      __pvz.plantAt(2, 6, 'tallnut');
      __pvz.spawnZombie(3, {x: 8, type: 'basic'});
      __pvz.spawnZombie(4, {x: 4, type: 'cone'});
      __pvz.spawnZombie(5, {x: 6, type: 'bucket'});
      __pvz.tick(30, 1/30);
      __pvz.camReset(); __pvz.applyCamera();
    }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(SHOTS, 'pool.png'))

    # Menu with four lawns.
    js("__pvz.menu.show()")
    pg.wait_for_timeout(350)
    pg.screenshot(path=os.path.join(SHOTS, 'pool_menu.png'))
    print('menu', js("(()=>{const n=[...document.querySelectorAll('.lw-nav-item')];return [__pvz.menu.state.level, n.length, n.map(b=>b.getAttribute('aria-current'))];})()"))

    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(SHOTS, 'pool_menu_mobile.png'))

    print('errors:', errs[:10])
    b.close()
