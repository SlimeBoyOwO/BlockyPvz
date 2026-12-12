#!/usr/bin/env python3
"""Second roster test: seed pages, the new mushrooms, graves and football."""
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

    print('pages', js("[__pvz.G.cardPage, __pvz.UI.U.cards.length, __pvz.UI.U.cards.map(c=>c.kind)]"))
    print('new icons', js("['sweet','icebomb','doom','hypno','gravebuster'].map(k=>!!__pvz.PLANT_ICON.cvs[k])"))

    # Page tab click flips the bank; both pages hold nine packets.
    pgc = js("(()=>{const r=__pvz.UI.U.pageRect;return [r.x+r.w/2,r.y+r.h/2];})()")
    pg.mouse.click(*pgc)
    pg.wait_for_timeout(120)
    print('page tab', js("[__pvz.G.cardPage, __pvz.UI.U.cards[0].kind, __pvz.UI.U.cards.length]"))
    js("__pvz.UI.setPage(0); __pvz.G.sun = 9999;")

    # --- potato mine is fully buried until it arms ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(5, 5, 'potato'); window.__mine = __pvz.G.plants[0]; __pvz.tick(1, 1/30); window.__mineV = __pvz.view.plant(__mine);
    }""")
    print('mine buried', js("[__mine.armed, __mineV.visual.position.y < -.9, __mineV.mound.visible]"))
    js("__pvz.tick(380, 1/30)")
    print('mine armed', js("[__mine.armed, __mineV.visual.position.y > -.1, __mineV.mound.visible]"))
    js("window.__mz = __pvz.spawnZombie(5, {x: __mine.x + 1.0}); __pvz.tick(12, 1/30);")
    print('mine blast', js("[__pvz.G.plants.length, __mz.dying || __mz.dead]"))

    # --- sweet potato tugs an adjacent-lane walker into its row ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(5, 5, 'sweet'); window.__sw = __pvz.G.plants[0];
      window.__lz = __pvz.spawnZombie(6, {x: __sw.x + 2}); __pvz.tick(8, 1/30);
    }""")
    print('sweet pull', js("[__pvz.PLANT.sweet.hp, __pvz.PLANT.sweet.cost, __lz.lure === __sw, __lz.row]"))
    js("__pvz.tick(70, 1/30)")
    print('sweet arrived', js("[__lz.row, Math.abs(__lz.z - __pvz.G.plants[0].z) < .1, __lz.lure]"))

    # --- ice-shroom freezes the whole lawn ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(5, 5, 'icebomb'); window.__ice = __pvz.G.plants[0];
      window.__za = __pvz.spawnZombie(2, {x: 5}); window.__zb = __pvz.spawnZombie(7, {x: 5});
      __pvz.tick(50, 1/30);
    }""")
    print('icebomb', js("[__pvz.G.plants.length, __za.freeze > 6, __zb.freeze > 6]"))

    # --- doom-shroom clears a wide area and leaves a crater ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(5, 8, 'doom'); window.__doom = __pvz.G.plants[0];
      window.__dz1 = __pvz.spawnZombie(5, {x: __doom.x + 6});
      window.__dz2 = __pvz.spawnZombie(5, {x: __doom.x + 16});
      __pvz.tick(60, 1/30);
    }""")
    print('doom', js("[__doom.dead || __pvz.G.plants.length === 0, __dz1.dying || __dz1.dead, !(__dz2.dying || __dz2.dead), __pvz.G.craters.length]"))
    js("__pvz.G.sun = 9999; __pvz.G.selected = 'wall';")
    print('crater blocks', js("[__pvz.tryPlant(5, 8), __pvz.G.plants.length]"))

    # --- hypno-shroom turns the zombie that eats it ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(5, 5, 'hypno'); window.__hy = __pvz.G.plants[0];
      __hy.hp = 30;
      window.__hz = __pvz.spawnZombie(5, {x: __hy.x + 1.0});
      __pvz.tick(40, 1/30);
    }""")
    print('hypno', js("[__pvz.PLANT.hypno.hp, __pvz.G.plants.length, __hz.charmed, Math.abs(__hz.yaw - Math.PI / 2) < 1e-6]"))
    js("""() => {
      window.__hz2 = __pvz.spawnZombie(5, {x: __hz.x + 1.0});
      __pvz.tick(80, 1/30);
    }""")
    print('charmed fights', js("[__hz2.hp < __hz2.maxHp || __hz2.dying || __hz2.dead, __hz.x > -8]"))

    # --- football zombie: helmet armour plus fixed shoulder pads ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__fb = __pvz.spawnZombie(3, {x: 0, type: 'football'}); __pvz.tick(2, 1/30);
    }""")
    print('football', js("[__fb.hp, __fb.armor, __pvz.view.zombie(__fb).attachments.map(g=>g.userData.slot), __fb.spd > 1]"))
    js("__pvz.hitZombie(__fb, 900, true)")
    print('football helmet off', js("[__fb.armor, __fb.hp, __pvz.view.zombie(__fb).attachments.find(g=>g.userData.slot==='helmet').visible, __pvz.view.zombie(__fb).attachments.find(g=>g.userData.slot==='vest').visible]"))
    js("__pvz.newGame(0); __pvz.G.wave = 5; __pvz.G.waveNext = .01; __pvz.tick(4, 1/30);")
    print('day football wave', js("[__pvz.G.wave, __pvz.G.queue[0].type]"))
    js("__pvz.newGame(1); __pvz.G.wave = 5; __pvz.G.waveNext = .01; __pvz.tick(4, 1/30);")
    print('night football wave', js("[__pvz.G.wave, __pvz.G.queue[0].type]"))

    # --- gravestones block planting, can be shot, and the buster clears one ---
    js("""() => {
      __pvz.newGame(1); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__gv = __pvz.G.graves[0]; __pvz.G.sun = 9999; __pvz.G.selected = 'wall';
    }""")
    print('graves', js("[__pvz.G.graves.length, __gv.hp, __gv.maxHp]"))
    print('grave blocks', js("[__pvz.tryPlant(__gv.row, __gv.col), __pvz.G.plants.length]"))
    print('grave buster', js("[__pvz.G.selected = 'gravebuster', __pvz.tryPlant(__gv.row, __gv.col)]"))
    js("__pvz.tick(40, 1/30)")
    print('grave gone', js("[__pvz.G.graves.length, __pvz.G.plants.length]"))
    js("""() => {
      __pvz.newGame(1); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.G.sun = 9999;
      let g = null;
      for (let i = 0; i < 30 && !g; i++) {
        __pvz.clearGraves(); __pvz.spawnGraves();
        g = __pvz.G.graves.find(gv => gv.col >= 7 && !__pvz.graveAt(gv.row, gv.col - 4) && !__pvz.graveAt(gv.row, gv.col - 3));
      }
      window.__sg = g;
      window.__sp = __pvz.plantAt(g.row, g.col - 4, 'pea');
      __pvz.tick(120, 1/30);
    }""")
    print('peas auto-target grave', js("[__sp, __pvz.G.plants.some(p=>p.kind==='pea'), __sg.hp < __sg.maxHp, __sg.hp]"))

    # --- skeleton: three-quarter health, a quarter faster, bare bones ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__sk = __pvz.spawnZombie(3, {x: 2, type: 'skeleton'});
      window.__ba = __pvz.spawnZombie(4, {x: 2, type: 'basic'});
      __pvz.tick(2, 1/30);
    }""")
    print('skeleton', js("[__sk.hp, __sk.maxHp, __sk.spd > __ba.spd, __pvz.view.zombie(__sk).attachments.length]"))

    # --- dog-head throws a bone; a landing on a plant raises no grave ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves();
      window.__dg = __pvz.spawnZombie(4, {x: 2, type: 'dog'});
      __pvz.tick(2, 1/30);
      __dg.boneCd = 0; __pvz.tick(2, 1/30);
    }""")
    print('dog bone', js("[__pvz.view.zombie(__dg).attachments.map(g=>g.userData.slot), __pvz.G.bones.length]"))
    js("__pvz.tick(55, 1/30)")
    print('bone grave', js("[__pvz.G.bones.length, __pvz.G.graves.length]"))
    js("""() => {
      __pvz.clearGraves(); __pvz.G.sun = 9999;
      __pvz.plantAt(5, 3, 'wall');
      __pvz.throwBone(__dg, 5, 3);
      __pvz.tick(55, 1/30);
    }""")
    print('bone blocked by plant', js("[!!__pvz.graveAt(5, 3), __pvz.G.graves.length, __pvz.G.plants.length]"))

    # --- necromancer raises one to three undead out of nearby graves ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves();
      window.__ng = __pvz.makeGrave(5, 4);
      __pvz.makeGrave(5, 5); __pvz.makeGrave(4, 4);
      window.__ne = __pvz.spawnZombie(5, {x: __ng.x, type: 'necro'});
      __ne.sumCd = 0; __pvz.tick(70, 1/30);
    }""")
    print('necro summon', js("[__ne.sumCount, __pvz.G.zombies.length - 1, __pvz.G.zombies.slice(1).map(z=>z.type), __pvz.G.zombies.slice(1).every(z=>z.y === 0)]"))
    js("""() => {
      __pvz.newGame(0); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves();
      window.__ne2 = __pvz.spawnZombie(5, {x: 0, type: 'necro'});
      __ne2.sumCd = 0; __pvz.tick(90, 1/30);
    }""")
    print('necro no graves', js("[__ne2.sumCount, __pvz.G.zombies.length]"))

    # --- transition into night puts graves on the new lawn, back to day clears them ---
    js("__pvz.newGame(0); __pvz.G.waveNext = 9999;")
    js("__pvz.startNight()")
    js("__pvz.tick(540, 1/30)")
    print('night graves after rise', js("[__pvz.G.level, __pvz.G.state, __pvz.G.graves.length > 0]"))
    js("__pvz.startDay()")
    js("__pvz.tick(560, 1/30)")
    print('day clears graves', js("[__pvz.G.level, __pvz.G.graves.length, __pvz.G.state]"))

    # --- screenshots: pages, football, graves, fume spray ---
    js("""() => {
      document.getElementById('hud').style.display = '';
      __pvz.newGame(1); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.G.sun = 99999;
      __pvz.clearGraves();
      __pvz.plantAt(5, 4, 'fume'); window.__f = __pvz.G.plants[0];
      __pvz.spawnZombie(5, {x: __f.x + 18});
      for (let i = 0; i < 120; i++) { __pvz.step(1/30); if (__f.recoil > .8) break; }
      __pvz.CAM.x = __f.x + 11; __pvz.CAM.z = __f.z - 1; __pvz.CAM.zoom = 2.0; __pvz.applyCamera();
    }""")
    pg.wait_for_timeout(30)
    pg.screenshot(path=os.path.join(SHOTS, 'more_fume.png'))

    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(500)
    js("__pvz.UI.setPage(0)")
    print('mobile day page', js("(()=>{const U=__pvz.UI.U;return {n:U.cards.length, rows:[...new Set(U.cards.map(c=>Math.round(c.y)))], clear:U.levelRect.x+U.levelRect.w<=U.bankRect.x&&U.pageRect.x+U.pageRect.w<=U.bankRect.x, overlap:U.cards.some(c=>c.x+c.w>U.waveRect.x&&c.y<U.waveRect.y+U.waveRect.h&&c.y+c.h>U.waveRect.y)}})()"))
    pg.screenshot(path=os.path.join(SHOTS, 'more_mobile.png'))

    print('errors:', errs[:10])
    b.close()
