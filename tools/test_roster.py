#!/usr/bin/env python3
"""Roster test: 10x18 lawn, the six new plants and the armored zombies."""
import os

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, '.shots')
os.makedirs(SHOTS, exist_ok=True)
URL = 'file://' + os.path.join(ROOT, 'index.html').replace('\\', '/') + '#nomenu'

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

    print('lawn', js("({rows:__pvz.LAWN.rows, cols:__pvz.LAWN.cols, cell:__pvz.LAWN.cell, halfW:__pvz.LAWN.halfW, halfD:__pvz.LAWN.halfD})"))
    print('packet icons', js("({ready:__pvz.PLANT_ICON.ready, kinds:Object.keys(__pvz.PLANT_ICON.cvs), size:__pvz.PLANT_ICON.size})"))
    print('cards', js("[...document.querySelectorAll('canvas')].length && __pvz.UI.U.cards.map(c=>c.kind)"))

    # --- every plant sits at the centre of its cell ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      Object.keys(__pvz.PLANT).forEach((k,i) => __pvz.plantAt(Math.floor(i / __pvz.LAWN.cols), i % __pvz.LAWN.cols, k));
    }""")
    print('planted', js("__pvz.G.plants.map(p=>[p.kind,p.row,p.col,p.x,p.z])"))

    # --- one-use plants: iceberg freezes its own cell, cherry bomb clears a 3x3 ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(2, 2, 'ice');
      const ice = __pvz.G.plants[0];
      window.__zIce = __pvz.spawnZombie(2, {x: ice.x + .7});
      window.__zFar = __pvz.spawnZombie(2, {x: ice.x + 4});
      __pvz.plantAt(4, 4, 'cherry');
      window.__zCherry = __pvz.spawnZombie(4, {x: __pvz.G.plants[1].x + .7});
      __pvz.tick(45, 1/30);
    }""")
    print('ice plant gone', js("__pvz.G.plants.length"), 'freeze', js("[__zIce.freeze > 6, __zFar.freeze || 0]"), 'for', js("__pvz.PLANT.ice.freeze"))
    print('cherry kills', js("window.__zCherry.dying || window.__zCherry.dead"), 'kills', js("__pvz.G.kills"))

    # --- potato mine arms, then blasts a zombie that steps on it ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(5, 5, 'potato'); window.__mine = __pvz.G.plants[__pvz.G.plants.length - 1];
    }""")
    pg.wait_for_timeout(500)
    print('potato unarmed', js("!window.__mine.armed"))
    js("__pvz.tick(380, 1/30)")
    print('potato armed', js("window.__mine.armed"))
    js("window.__zm = __pvz.spawnZombie(5, {x: __pvz.G.plants[0].x + 1.0});")
    pg.wait_for_timeout(1200)
    print('mine exploded', js("__pvz.G.plants.length === 0"), 'mine kill', js("window.__zm.dying || window.__zm.dead"))

    # --- armor: absorbs first, explosions pierce, bucket overflows ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__cone = __pvz.spawnZombie(1, {x: 0, type: 'cone'});
      window.__bucket = __pvz.spawnZombie(2, {x: 0, type: 'bucket'});
      window.__pole = __pvz.spawnZombie(3, {x: 0, type: 'pole'});
      window.__torch = __pvz.spawnZombie(4, {x: 0, type: 'torch'});
    }""")
    print('spawned', js("[__cone.type,__bucket.type,__pole.type,__torch.type]"), 'armor', js("[__cone.armor,__bucket.armor]"))
    js("""() => { for (let i=0;i<3;i++) __pvz.hitZombie(__cone, 20); }""")
    print('cone pea armor', js("[__cone.armor,__cone.hp]"))
    js("__pvz.hitZombie(__bucket, 1200, true)")
    print('bucket pierce', js("[__bucket.armor,__bucket.hp,__bucket.dying]"))
    js("__pvz.hitZombie(__cone, 1800, true)")
    print('cone blast', js("[__cone.armor,__cone.dying]"))

    # --- torch: burns a plant down in one touch; ice puts the flame out ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(6, 8, 'wall');
      window.__tz = __pvz.spawnZombie(6, {x: __pvz.G.plants[0].x + 1.3, type: 'torch'});
      __pvz.tick(45, 1/30);
    }""")
    print('torch burned wall', js("[__pvz.G.plants.length, __tz.torchOut]"))
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(7, 2, 'snowpea');
      window.__t2 = __pvz.spawnZombie(7, {x: -4, type: 'torch'});
      __pvz.tick(150, 1/30);
    }""")
    print('torch iced', js("[__t2.torchOut, __t2.slow > 0]"))

    # --- chomper swallows a zombie whole, then chews and cannot bite ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(4, 6, 'chomp');
      window.__cp = __pvz.G.plants[0];
      window.__zc = __pvz.spawnZombie(4, {x: __pvz.G.plants[0].x + 1.1, type: 'bucket'});
      __pvz.tick(45, 1/30);
    }""")
    print('chomper ate', js("[__zc.dying||__zc.dead, __cp.chew > 10, __pvz.view.plant(__cp).chewVis.visible, __pvz.view.plant(__cp).visual.visible]"))
    js("""() => {
      window.__zc2 = __pvz.spawnZombie(4, {x: __cp.x + 1.1});
      __pvz.tick(30, 1/30);
    }""")
    print('chomper busy', js("[!__zc2.dying && !__zc2.dead, __cp.chew > 0]"))

    # --- widened reach: 1.75x for the chomper, cherry, iceberg and mine ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(3, 6, 'chomp');
      window.__cz = __pvz.spawnZombie(3, {x: __pvz.G.plants[0].x + 2.0});
      __pvz.tick(20, 1/30);
    }""")
    print('chomp long reach', js("__cz.dying || __cz.dead"))
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(4, 8, 'cherry');
      const cx = __pvz.G.plants[0].x;
      window.__near = __pvz.spawnZombie(4, {x: cx + 6});
      window.__far = __pvz.spawnZombie(4, {x: cx + 10});
      __pvz.tick(60, 1/30);
    }""")
    print('cherry wide blast', js("[__near.dying||__near.dead, !(__far.dying||__far.dead)]"))
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__f1 = __pvz.spawnZombie(3, {x: 6});
      window.__f2 = __pvz.spawnZombie(3, {x: 8.3});
      window.__f3 = __pvz.spawnZombie(3, {x: 8.8});
      __pvz.freezeCell(6, 3, 5);
    }""")
    print('ice wide freeze', js("[__f1.freeze > 0, __f2.freeze > 0, !(__f3.freeze > 0)]"))
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(5, 5, 'potato'); window.__mine = __pvz.G.plants[0];
      __pvz.tick(380, 1/30);
      const mx = __mine.x;
      window.__m1 = __pvz.spawnZombie(5, {x: mx + .8});
      window.__m2 = __pvz.spawnZombie(5, {x: mx + 3.9});
      __pvz.tick(12, 1/30);
    }""")
    print('mine wide blast', js("[__m1.dying||__m1.dead, __m2.dying||__m2.dead, __pvz.G.plants.length === 0]"))

    # --- ten waves, then the lawn is safe; wave 11 never starts ---
    js("""() => {
      __pvz.newGame(); __pvz.G.wave = 10; __pvz.G.waveTotal = 1; __pvz.G.waveKilled = 1;
      __pvz.G.waveNext = .04;
      const z = __pvz.spawnZombie(0, {x: -18});
      __pvz.hitZombie(z, 99999, true);
      __pvz.tick(75, 1/30);
    }""")
    print('final wave', js("[__pvz.MAX_WAVE, __pvz.G.wave, __pvz.G.state]"))
    js("""() => {
      __pvz.newGame(); __pvz.G.wave = 10; __pvz.G.waveNext = .01;
      __pvz.tick(12, 1/30);
    }""")
    print('no wave 11', js("[__pvz.G.wave, __pvz.G.queue.length, __pvz.G.state]"))
    print('progress bar', js("(()=>{const r=__pvz.UI.U.progRect;return [r.x > __pvz.R.dw*.6, r.y > __pvz.R.dh*.6, r.w > 0];})()"))

    # --- pole vaulter jumps the wall-nut and lands behind it ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(0, 12, 'wall'); window.__wall = __pvz.G.plants[__pvz.G.plants.length - 1];
      window.__vault = __pvz.spawnZombie(0, {x: __pvz.G.plants[0].x + 3.4, type: 'pole'});
      __pvz.tick(120, 1/30);
    }""")
    print('vault', js("[__vault.vaulted, __vault.x < __wall.x, __wall.hp]"), 'pole hidden', js("!__pvz.view.zombie(__vault).poleGroup.visible"))

    # --- repeater double shot and snow pea slow ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.plantAt(1, 2, 'repeater'); __pvz.plantAt(2, 2, 'snowpea');
      window.__zr = __pvz.spawnZombie(1, {x: 0});
      window.__zs = __pvz.spawnZombie(2, {x: 0});
      __pvz.tick(150, 1/30);
    }""")
    print('shooters', js("[__zr.hp < __zr.maxHp, __zs.hp < __zs.maxHp, __zs.slow > 0]"))

    # --- shovel: pick it up, dig a plant up, no refund ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.G.sun = 500; __pvz.plantAt(5, 5, 'wall');
      window.__sv = __pvz.G.sun;
      __pvz.tick(2, 1/30);
    }""")
    sv = js("(()=>{const r=__pvz.UI.U.shovelRect;return [r.x+r.w/2,r.y+r.h/2];})()")
    pg.mouse.click(*sv)
    pg.wait_for_timeout(100)
    print('shovel on', js("[__pvz.G.shovel, __pvz.G.selected, __pvz.G.plants.length]"))
    plant = js("(()=>{const p=__pvz.G.plants[0];const q=__pvz.UI.proj(p.x,0,p.z);return [q.x,q.y];})()")
    pg.mouse.click(*plant)
    pg.wait_for_timeout(150)
    print('shovel dug', js("[__pvz.G.plants.length, __pvz.G.grid[5][5], __pvz.G.sun - __sv, __pvz.G.shovel]"))
    c0 = js("(()=>{const c=__pvz.UI.U.cards[0];return [c.x+c.w/2,c.y+c.h/2];})()")
    pg.mouse.click(*c0)
    pg.wait_for_timeout(80)
    print('seed clears shovel', js("[__pvz.G.shovel, __pvz.G.selected]"))

    # --- a sun left on the lawn is collected automatically after five seconds ---
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__s0 = __pvz.G.sun;
      window.__sun = __pvz.spawnSun(0, .6, 0, false);
      __pvz.tick(90, 1/30);
    }""")
    print('sun waiting', js("[__pvz.G.suns.length, __pvz.G.sun - __s0]"))
    js("__pvz.tick(90, 1/30)")
    print('sun auto', js("[__pvz.G.suns.length, __pvz.G.sun - __s0]"))

    # --- a real wave mix, 45 seconds ---
    js("""() => {
      __pvz.newGame();
      for (let i=0;i<10;i++) __pvz.tick(150, 1/30);
    }""")
    print('after 50s', js("({wave:__pvz.G.wave, zombies:__pvz.G.zombies.length, kills:__pvz.G.kills, types:[...new Set(__pvz.G.zombies.map(z=>z.type))]})"))

    # screenshot a representative scene
    js("""() => {
      __pvz.newGame(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.G.sun = 99999;
      __pvz.plantAt(3, 7, 'wall'); __pvz.plantAt(3, 8, 'potato');
      __pvz.plantAt(4, 7, 'pea'); __pvz.plantAt(4, 8, 'sun');
      __pvz.plantAt(5, 7, 'repeater'); __pvz.plantAt(5, 8, 'snowpea');
      __pvz.plantAt(6, 7, 'cherry'); __pvz.plantAt(6, 8, 'ice');
      __pvz.spawnZombie(3, {x: 0, type: 'cone'});
      __pvz.spawnZombie(4, {x: 0, type: 'bucket'});
      __pvz.spawnZombie(5, {x: 0, type: 'pole'});
      __pvz.CAM.x = -4.5; __pvz.CAM.z = -1.5; __pvz.CAM.zoom = 3.2;
      __pvz.tick(2, 1/30); __pvz.applyCamera();
    }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(SHOTS, 'roster.png'))

    # --- mobile: two rows of cards, no overlap with the wave plate, all clickable ---
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(500)
    print('mobile layout', js("({cards:__pvz.UI.U.cards.length, rows:[...new Set(__pvz.UI.U.cards.map(c=>Math.round(c.y)))], waveY:Math.round(__pvz.UI.U.waveRect.y), overlap:__pvz.UI.U.cards.some(c=>c.x+c.w>__pvz.UI.U.waveRect.x && c.y<__pvz.UI.U.waveRect.y+__pvz.UI.U.waveRect.h && c.y+c.h>__pvz.UI.U.waveRect.y)})"))
    js("__pvz.G.sun = 9999;")
    sel = []
    for i in range(9):
        c = js(f"(()=>{{const c=__pvz.UI.U.cards[{i}];return [c.x+c.w/2,c.y+c.h/2];}})()")
        pg.mouse.click(c[0], c[1])
        pg.wait_for_timeout(80)
        sel.append(js("__pvz.G.selected"))
    print('mobile card picks', sel)
    pg.screenshot(path=os.path.join(SHOTS, 'mobile_roster.png'))

    print('errors:', errs[:10])
    b.close()
