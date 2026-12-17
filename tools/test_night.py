#!/usr/bin/env python3
"""Night-level test: mushrooms, readers, screen doors and the terrain swap."""
import os

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, '.shots')
os.makedirs(SHOTS, exist_ok=True)
URL = 'file://' + os.path.join(ROOT, 'index.html').replace('\\', '/') + '#night'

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

    print('night boot', js("({level:__pvz.G.level, night:__pvz.WORLD.night, deck:__pvz.UI.U.cards.map(c=>c.kind), day:__pvz.WORLD.meadowDay.visible, mushroom:__pvz.WORLD.meadowNight.visible})"))
    print('night icons', js("[!!__pvz.PLANT_ICON.cvs.sunshroom, !!__pvz.PLANT_ICON.cvs.puff, !!__pvz.PLANT_ICON.cvs.fume, !!__pvz.PLANT_ICON.cvs.scare]"))
    print('reaches', js("[__pvz.PLANT.puff.range, __pvz.PLANT.fume.range, __pvz.PLANT.chomp.reach]"))
    print('night glow', js("[__pvz.WORLD.glowList.length > 100, __pvz.WORLD.meadowNight.children[1].children.length > 100]"))

    # --- the four mushrooms can be planted and animate without errors ---
    js("""() => {
      __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.G.sun = 9999;
      __pvz.plantAt(1, 3, 'sunshroom'); __pvz.plantAt(2, 3, 'puff');
      __pvz.plantAt(3, 3, 'fume'); __pvz.plantAt(4, 3, 'scare');
      __pvz.tick(60, 1/30);
    }""")
    print('planted', js("__pvz.G.plants.map(p=>[p.kind,!!__pvz.view.plant(p).head,__pvz.view.plant(p).headBase.y,__pvz.view.plant(p).mcS])"))
    print('sunshroom small', js("({grown:__pvz.G.plants[0].grown, prod:__pvz.G.plants[0].prod})"))

    # --- sun-shroom grows into the big model and makes 25 after that ---
    js("""() => {
      __pvz.newGame(1); __pvz.clearGraves(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.G.sun = 9999;
      __pvz.plantAt(0, 2, 'sunshroom'); window.__ss = __pvz.G.plants[0];
      __pvz.tick(2100, 1/30);
    }""")
    print('sunshroom grown', js("[__ss.grown, __pvz.view.plant(__ss).growVis.visible, !__pvz.view.plant(__ss).visual.visible, __pvz.G.suns.length > 0]"))

    # --- puff only spits at close range ---
    js("""() => {
      __pvz.newGame(1); __pvz.clearGraves(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.G.sun = 9999;
      __pvz.plantAt(5, 5, 'puff'); window.__puff = __pvz.G.plants[0];
      window.__far = __pvz.spawnZombie(5, {x: __puff.x + 18});
      __pvz.tick(90, 1/30);
    }""")
    print('puff out of range', js("[__far.hp === __far.maxHp, __pvz.G.peas.length]"))
    js("""() => {
      window.__far.x = __puff.x + 9;
      __pvz.tick(90, 1/30);
    }""")
    print('puff long range', js("[__far.hp < __far.maxHp, __pvz.G.peas.length]"))

    # --- fume passes through the screen door ---
    js("""() => {
      __pvz.newGame(1); __pvz.clearGraves(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.G.sun = 9999;
      __pvz.plantAt(6, 6, 'fume'); window.__fume = __pvz.G.plants[0];
      window.__door = __pvz.spawnZombie(6, {x: __fume.x + 2.4, type: 'door'});
      __pvz.tick(90, 1/30);
    }""")
    print('fume through door', js("[__door.hp < __door.maxHp, __door.armor, __door.armorMax]"))

    # --- scaredy-shroom ducks when a zombie is close, rises when it is safe ---
    js("""() => {
      __pvz.newGame(1); __pvz.clearGraves(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.G.sun = 9999;
      __pvz.plantAt(7, 8, 'scare'); window.__sc = __pvz.G.plants[0];
      window.__sz = __pvz.spawnZombie(7, {x: __sc.x + 1.5});
      __pvz.tick(6, 1/30);
    }""")
    print('scaredy duck', js("[__sc.hidden, __pvz.view.plant(__sc).fearVis.visible, !__pvz.view.plant(__sc).normalVis.visible]"))
    js("""() => { __sz.x = __sc.x + 9; __pvz.tick(6, 1/30); }""")
    print('scaredy up', js("[!__sc.hidden, !__pvz.view.plant(__sc).fearVis.visible, __pvz.view.plant(__sc).normalVis.visible]"))

    # --- newspaper: armor first, then an angry charge ---
    js("""() => {
      __pvz.newGame(1); __pvz.clearGraves(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__paper = __pvz.spawnZombie(2, {x: 0, type: 'paper'});
      __pvz.tick(2, 1/30);
    }""")
    print('paper spawn', js("[__paper.armor, __paper.armorMax, __pvz.view.zombie(__paper).armorGroup.visible, __paper.spd]"))
    js("__pvz.hitZombie(__paper, 400)")
    print('paper ripped', js("[__paper.armor, __paper.hp, __paper.raged, __pvz.view.zombie(__paper).armorGroup.visible, __paper.spd > .9]"))

    # --- screen door blocks peas but not blasts/fume ---
    js("""() => {
      __pvz.newGame(1); __pvz.clearGraves(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      window.__d = __pvz.spawnZombie(3, {x: 0, type: 'door'});
    }""")
    js("__pvz.hitZombie(__d, 40)")
    print('door blocks pea', js("[__d.armor < __d.armorMax, __d.hp === __d.maxHp]"))
    js("__pvz.hitZombie(__d, 40, true, {bypassDoor: true})")
    print('door bypass', js("[__d.hp < __d.maxHp, __d.armor < __d.armorMax]"))

    # --- night waves bring readers and screen doors ---
    js("""() => {
      __pvz.newGame(1); __pvz.G.wave = 1; __pvz.G.waveNext = .01;
      __pvz.tick(6, 1/30);
    }""")
    print('night wave intro', js("[__pvz.G.wave, __pvz.G.queue.map(q=>q.type)]"))

    # --- the level chip breaks the lawn instead of snapping levels ---
    js("__pvz.newGame(0)")
    print('chip day', js("[__pvz.G.level, __pvz.WORLD.night, __pvz.WORLD.meadowDay.visible]"))
    lv = js("(()=>{const r=__pvz.UI.U.levelRect;return [r.x+r.w/2,r.y+r.h/2];})()")
    pg.mouse.click(*lv)
    pg.wait_for_timeout(300)
    print('chip breaks lawn', js("[__pvz.G.state, __pvz.G.phase, __pvz.G.level]"))
    pg.screenshot(path=os.path.join(SHOTS, 'night_crumble.png'))
    js("__pvz.tick(520, 1/30)")
    pg.wait_for_timeout(400)
    print('transition done', js("[__pvz.G.state, __pvz.G.phase, __pvz.G.level, __pvz.WORLD.group.visible, __pvz.WORLD.meadowNight.visible]"))
    js("__pvz.startDay()")
    js("__pvz.tick(560, 1/30)")
    pg.wait_for_timeout(350)
    print('back to day', js("[__pvz.G.level, __pvz.G.state, __pvz.WORLD.night, __pvz.WORLD.meadowDay.visible, __pvz.UI.U.cards.length]"))

    # --- the win panel can advance or replay, with two buttons ---
    js("""() => {
      __pvz.newGame(0); __pvz.G.wave = 10; __pvz.G.waveTotal = 1; __pvz.G.waveKilled = 1;
      __pvz.G.queue.length = 0; __pvz.G.zombies.length = 0; __pvz.lawnDefended ? null : null;
      __pvz.G.state = 'won';
    }""")
    pg.wait_for_timeout(350)
    print('win buttons', js("[!!__pvz.UI.U.nextRect, !!__pvz.UI.U.restartRect, __pvz.UI.U.nextRect.x < __pvz.UI.U.restartRect.x]"))
    nb = js("(()=>{const r=__pvz.UI.U.nextRect;return [r.x+r.w/2,r.y+r.h/2];})()")
    pg.mouse.click(*nb)
    pg.wait_for_timeout(250)
    print('night button', js("[__pvz.G.state, __pvz.G.phase, __pvz.G.toLevel]"))
    js("__pvz.tick(560, 1/30)")
    pg.wait_for_timeout(300)
    print('night level after win', js("[__pvz.G.level, __pvz.G.state, __pvz.WORLD.night]"))

    # --- screenshot a representative night scene ---
    js("""() => {
      __pvz.newGame(1); __pvz.clearGraves(); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.G.sun = 9999;
      __pvz.plantAt(3, 6, 'sunshroom'); __pvz.plantAt(3, 7, 'puff');
      __pvz.plantAt(4, 6, 'fume'); __pvz.plantAt(4, 7, 'scare');
      __pvz.plantAt(5, 6, 'wall'); __pvz.plantAt(5, 7, 'sunshroom');
      __pvz.spawnZombie(3, {x: 0, type: 'paper'});
      __pvz.spawnZombie(4, {x: 0, type: 'door'});
      __pvz.spawnZombie(5, {x: 0, type: 'basic'});
      __pvz.CAM.x = -3.5; __pvz.CAM.z = -1.0; __pvz.CAM.zoom = 2.6;
      __pvz.tick(2, 1/30); __pvz.applyCamera();
    }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(SHOTS, 'night_scene.png'))
    # and a wide night view
    js("__pvz.camReset(); __pvz.applyCamera();")
    pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(SHOTS, 'night_wide.png'))

    # --- mobile: nine night cards, the level chip clear of the bank ---
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(700)
    print('mobile night layout', js("(()=>{const U=__pvz.UI.U;return {cards:U.cards.length,rows:[...new Set(U.cards.map(c=>Math.round(c.y)))],waveY:Math.round(U.waveRect.y),chipClear:U.levelRect.x+U.levelRect.w<=U.bankRect.x,overlap:U.cards.some(c=>c.x+c.w>U.waveRect.x&&c.y<U.waveRect.y+U.waveRect.h&&c.y+c.h>U.waveRect.y)}})()"))
    js("__pvz.G.sun = 9999;")
    picks = []
    for i in range(6):
        c = js(f"(()=>{{const c=__pvz.UI.U.cards[{i}];return [c.x+c.w/2,c.y+c.h/2];}})()")
        pg.mouse.click(c[0], c[1])
        pg.wait_for_timeout(80)
        picks.append(js("__pvz.G.selected"))
    print('mobile night picks', picks)
    pg.screenshot(path=os.path.join(SHOTS, 'night_mobile.png'))

    print('errors:', errs[:10])
    b.close()
