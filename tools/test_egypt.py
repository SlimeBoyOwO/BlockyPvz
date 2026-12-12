#!/usr/bin/env python3
"""Egypt test: the sand diorama, the mummy wardrobe and the five new plants."""
import os

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, '.shots')
os.makedirs(SHOTS, exist_ok=True)
URL = 'file://' + os.path.join(ROOT, 'index.html').replace('\\', '/') + '#egypt'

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

    print('egypt boot', js("({level:__pvz.G.level, egypt:__pvz.WORLD.egypt, night:__pvz.WORLD.night, sand:__pvz.WORLD.egyptGroup.visible, woods:__pvz.WORLD.woods.visible, street:__pvz.WORLD.streetMesh.visible, page:__pvz.G.cardPage, cards:__pvz.UI.U.cards.map(c=>c.kind)})"))
    print('egypt icons', js("['bonk','cabbage','kernel','melon','gatling'].map(k=>!!__pvz.PLANT_ICON.cvs[k])"))
    print('egypt stats', js("['bonk','cabbage','kernel','melon','gatling'].map(k=>[__pvz.PLANT[k].cost,__pvz.PLANT[k].hp,__pvz.PLANT[k].kind])"))
    print('tuning', js("[__pvz.PLANT.bonk.reach, __pvz.PLANT.gatling.cost, __pvz.PLANT.gatling.burstGap]"))

    # --- the whole Egypt roster wears the linen skin ---
    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves();
      window.__mum = ['basic','cone','bucket','pole','dog','necro'].map((t,i) => {
        const z = __pvz.spawnZombie(i, {x: 0, type: t});
        return [t, z.mummy, z.def.render.attachments.map(a=>a.slot || 'head')];
      });
    }""")
    print('mummies', js("__mum"))

    # --- bonk choy punches the closest zombie on either side ---
    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(4, 8, 'bonk');
      window.__bp = __pvz.G.plants[0];
      window.__bz = __pvz.spawnZombie(4, {x: __bp.x + 3.7});
      __pvz.tick(45, 1/30);
    }""")
    print('bonk', js("[__bz.hp < __bz.maxHp, __bz.hp, __bp.recoil >= 0]"))

    # --- cabbage-pult lobs over a screen door and hits the body ---
    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(3, 5, 'cabbage');
      window.__cp = __pvz.G.plants[0];
      window.__cz = __pvz.spawnZombie(3, {x: __cp.x + 8, type: 'door'});
      let max = 0;
      for (let i = 0; i < 110; i++) { __pvz.step(1/30); max = Math.max(max, __pvz.G.lobs.length); }
      window.__lobMax = max;
    }""")
    print('cabbage', js("[__lobMax, __cz.hp < __cz.maxHp, __cz.armor, __cz.armorMax]"))

    # --- a pult picks the zombie even when a gravestone is closer ---
    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(3, 5, 'cabbage');
      window.__pp = __pvz.G.plants[0];
      window.__nearGrave = __pvz.makeGrave(3, 6);
      window.__pz = __pvz.spawnZombie(3, {x: __pp.x + 7});
      __pvz.tick(75, 1/30);
    }""")
    print('pult skips grave', js("[__pz.hp < __pz.maxHp, __nearGrave.hp === __nearGrave.maxHp, __pvz.firstTargetAhead(3, __pp.x).type]"))

    # --- kernel butter stuns, melon splashes into the next lane ---
    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(3, 5, 'kernel');
      window.__kp = __pvz.G.plants[0];
      window.__kz = __pvz.spawnZombie(3, {x: __kp.x + 7});
      __pvz.fireLob(__kp, __kz, true);
      __pvz.tick(40, 1/30);
    }""")
    print('butter', js("[__kz.stun > 1, __kz.hp < __kz.maxHp, __pvz.PLANT.kernel.butterDmg]"))
    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(3, 5, 'melon');
      window.__mp = __pvz.G.plants[0];
      window.__mz = __pvz.spawnZombie(3, {x: __mp.x + 7});
      window.__mz2 = __pvz.spawnZombie(4, {x: __mp.x + 7});
      __pvz.tick(75, 1/30);
    }""")
    print('melon', js("[__mz.hp, __mz2.hp, __mz.maxHp - __mz.hp, __mz2.maxHp - __mz2.hp]"))

    # --- gatling pea fires four peas in a burst ---
    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(3, 2, 'gatling');
      window.__gp = __pvz.G.plants[0];
      window.__gz = __pvz.spawnZombie(3, {x: __gp.x + 16});
      let max = 0;
      for (let i = 0; i < 90; i++) { __pvz.step(1/30); max = Math.max(max, __pvz.G.peas.length); }
      window.__peaMax = max;
    }""")
    print('gatling', js("[__peaMax, __gz.hp < __gz.maxHp]"))

    # --- the four peas leave one at a time, not as one clump ---
    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999;
      __pvz.clearGraves(); __pvz.plantAt(3, 2, 'gatling');
      window.__bgp = __pvz.G.plants[0];
      window.__bgz = __pvz.spawnZombie(3, {x: __bgp.x + 30});
      window.__burst = [];
      for (let i = 0; i < 40; i++) {
        __pvz.step(1/30);
        window.__burst.push(__pvz.G.peas.length);
        if (__pvz.G.peas.length >= 4) break;
      }
    }""")
    print('gatling spacing', js("__burst"))

    # --- the Egypt waves use only the six wrapped kinds ---
    js("""() => {
      const allowed = new Set(['basic','cone','bucket','pole','dog','necro']);
      window.__roster = {};
      for (const w of [1,2,3,4,5,6,7,9]) {
        const seen = new Set();
        for (let i = 0; i < 80; i++) seen.add(__pvz.zombieTypeForWave(w, 2));
        window.__roster[w] = {types: [...seen], ok: [...seen].every(t => allowed.has(t))};
      }
    }""")
    print('roster', js("__roster"))
    js("__pvz.newGame(2); __pvz.G.wave = 5; __pvz.G.waveNext = .01; __pvz.tick(4, 1/30);")
    print('wave 6 intro', js("[__pvz.G.wave, __pvz.G.queue[0].type]"))

    # --- the seed tab cycles through all three pages ---
    js("__pvz.UI.setPage(0)")
    print('page 1', js("[__pvz.G.cardPage, __pvz.UI.U.cards[0].kind]"))
    js("__pvz.UI.setPage(1)")
    print('page 2', js("[__pvz.G.cardPage, __pvz.UI.U.cards[0].kind]"))
    js("__pvz.UI.setPage(2)")
    print('page 3', js("[__pvz.G.cardPage, __pvz.UI.U.cards.map(c=>c.kind)]"))
    print('chip', js("(()=>{const l=__pvz.LEVELS;return [l[0].name,l[1].name,l[2].name,__pvz.nextLevel(0),__pvz.nextLevel(1),__pvz.nextLevel(2)];})()"))

    # --- Egypt -> day -> night -> Egypt through the real terrain break ---
    js("__pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.startDay()")
    js("__pvz.tick(560, 1/30)")
    print('back to day', js("[__pvz.G.level, __pvz.G.state, __pvz.WORLD.egypt, __pvz.WORLD.egyptGroup.visible, __pvz.WORLD.meadowDay.visible, __pvz.WORLD.woods.visible]"))
    js("__pvz.startNight()")
    js("__pvz.tick(560, 1/30)")
    print('on to night', js("[__pvz.G.level, __pvz.G.state, __pvz.WORLD.night, __pvz.WORLD.meadowNight.visible, __pvz.WORLD.woods.visible]"))
    js("__pvz.startEgypt()")
    js("__pvz.tick(560, 1/30)")
    print('back to egypt', js("[__pvz.G.level, __pvz.G.state, __pvz.WORLD.egypt, __pvz.WORLD.egyptGroup.visible, __pvz.WORLD.woods.visible, __pvz.G.cardPage, __pvz.G.graves.length]"))

    # --- screenshots: the diorama, the wrapped roster and the new garden ---
    js("""() => {
      document.getElementById('hud').style.display = '';
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.camReset(); __pvz.applyCamera();
    }""")
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(SHOTS, 'egypt_wide.png'))

    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.clearGraves();
      ['basic','cone','bucket','pole','dog','necro'].forEach((t,i)=>__pvz.spawnZombie(i,{x:0,type:t}));
      __pvz.tick(2,1/30);
      __pvz.CAM.x=-1.0; __pvz.CAM.z=0; __pvz.CAM.zoom=3.2; __pvz.applyCamera();
    }""")
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(SHOTS, 'egypt_mummies.png'))

    js("""() => {
      __pvz.newGame(2); __pvz.G.waveNext = 9999; __pvz.G.skyNext = 9999; __pvz.clearGraves(); __pvz.G.sun = 99999;
      ['bonk','cabbage','kernel','melon','gatling'].forEach((k,i)=>__pvz.plantAt(i+1, 8, k));
      __pvz.tick(2,1/30);
      __pvz.CAM.x=-6; __pvz.CAM.z=-4; __pvz.CAM.zoom=2.4; __pvz.applyCamera();
    }""")
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(SHOTS, 'egypt_plants.png'))

    # --- mobile: nine Egypt cards, three rows, no overlap ---
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(600)
    print('mobile egypt', js("(()=>{const U=__pvz.UI.U;return {n:U.cards.length,rows:[...new Set(U.cards.map(c=>Math.round(c.y)))],clear:U.levelRect.x+U.levelRect.w<=U.bankRect.x&&U.pageRect.x+U.pageRect.w<=U.bankRect.x,overlap:U.cards.some(c=>c.x+c.w>U.waveRect.x&&c.y<U.waveRect.y+U.waveRect.h&&c.y+c.h>U.waveRect.y)}})()"))
    pg.screenshot(path=os.path.join(SHOTS, 'egypt_mobile.png'))

    print('errors:', errs[:10])
    b.close()
