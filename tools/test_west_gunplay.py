from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri() + '#west')
    page.wait_for_function('window.__pvz?.R.renderer.info.render.frame > 4')
    page.evaluate('''()=>{
      const {G,PLANT,plantAt,spawnZombie,tick,newGame}=__pvz;
      const ok=(a,m)=>{if(!a)throw Error(m)};
      ok(PLANT.sniper.cost===500,'sniper cost '+PLANT.sniper.cost);
      newGame(5);G.waveNext=999;
      plantAt(4,2,'sniper');
      const sniper=G.grid[4][2];
      const zs=[0,1,2].map(i=>{const z=spawnZombie(4,{type:'basic',x:-5+i*5});z.spd=0;z.hp=z.maxHp=5000;return z;});
      const lineMeshes=()=>{let n=0;__pvz.R.scene.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex&&o.material.color.getHex()===0xff2d20)n++});return n};
      let sawAim=false,fired=false;
      for(let i=0;i<120&&!fired;i++){
        tick(1);
        if(sniper.aim>0){sawAim=true;ok(lineMeshes()===1,'red aim line during windup');}
        if(G.peas.some(q=>q.pierce?.kind==='sniper')){
          fired=true;
          ok(!sniper.aim&&lineMeshes()===0,'aim line hidden after shot');
        }
      }
      ok(sawAim&&fired,'sniper aim then shot');
      for(let i=0;i<60&&zs.some(z=>z.hp===5000);i++)tick(1);
      const dmg=zs.map(z=>5000-z.hp);
      ok(Math.abs(dmg[0]-400)<1e-6&&Math.abs(dmg[1]-280)<1e-6&&Math.abs(dmg[2]-196)<1e-6,'pierce falloff '+dmg);
      const gunner=spawnZombie(3,{type:'revolver',x:8});
      tick(2);
      const gv=__pvz.view.zombie(gunner);
      ok(gv.byKey.sixgun&&gv.cigarTip&&!gv.byKey.smokestack,'gunslinger custom rig and cigar');
    }''')
    assert not errors, errors
    print('Sniper cost, aim line, 400/280/196 pierce falloff and gunslinger custom rig OK')
    browser.close()
