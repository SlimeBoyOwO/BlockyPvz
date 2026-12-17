from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page(viewport={'width':1440,'height':900})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri()+'#west')
    page.wait_for_function('window.__pvz?.R.renderer.info.render.frame>4')
    e=page.evaluate
    e('''()=>{const {G,plantAt,tick}=__pvz;G.waveNext=999;plantAt(4,2,'pea');plantAt(2,6,'sun');tick(1)}''')
    def point(col,row):
        return e('''([c,r])=>{const {R}=__pvz;const v=R.cam.position.clone().set(c*2-17,.25,r*2-9).project(R.cam);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]}''',[col,row])
    for col,source,target in [(2,4,7),(6,2,8),(7,7,3)]:
        page.mouse.move(*point(col,source));page.mouse.down();page.mouse.move(*point(col,target),steps=6);page.mouse.up()
    e('''()=>{const {G,plantAt,spawnZombie,tick,hitZombie,newGame}=__pvz;
      const ok=(a,m)=>{if(!a)throw Error(m)};
      ok(String(G.cartRows)==='7,5,5','drag '+G.cartRows);
      const pea=G.grid[7][2];ok(pea?.row===7&&pea.z===5&&G.grid[5][6]?.kind==='sun','transfer');
      plantAt(2,6,'sun');ok(!G.grid[2][6]&&!G.grid[4][2],'bare rail');
      spawnZombie(7,{type:'basic',x:3});pea.fire=0;tick(3);ok(G.peas.some(q=>q.row===7),'moved attack');
      newGame(5);G.waveNext=999;ok(String(G.cartRows)==='4,2,7','reset');
      for(let i=0;i<8;i++)plantAt(i,0,'wall');
      const walls=G.plants.filter(p=>p.kind==='wall');
      const shot=spawnZombie(9,{type:'revolver',x:14});shot.spd=0;
      tick(299);ok(!shot.gunslinger&&walls.every(p=>p.hp===p.maxHp),'early aim');
      tick(1);ok(shot.gunslinger?.phase==='aim'&&shot.gunslinger.targets.length===8,'10s aim marks 8');
      const redMeshes=()=>{let n=0;__pvz.R.scene.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex&&o.material.color.getHex()===0xff4438)n++});return n/3};
      ok(redMeshes()===8,'8 red reticles');
      tick(149);ok(shot.gunslinger?.phase==='aim'&&walls.every(p=>p.hp===p.maxHp),'5s windup');
      tick(1);ok(shot.gunslinger?.phase==='fire'&&walls.filter(p=>p.hp===p.maxHp-150).length===1,'first shot at 5s');
      for(let i=2;i<=8;i++){tick(29);ok(walls.filter(p=>p.hp===p.maxHp-150).length===i-1,'gap '+i);tick(1);ok(walls.filter(p=>p.hp===p.maxHp-150).length===i,'shot '+i);}
      ok(!shot.gunslinger&&shot.shotClock>9.9&&redMeshes()===0,'volley done');
      const helmet=spawnZombie(3,{type:'carthelm',x:12});tick(1);ok(helmet.armor===1600&&helmet.hp===650,'helmet');
      hitZombie(helmet,1600,true);tick(1);ok(!helmet.armor&&helmet.hp===650,'break');
    }''')
    assert not errors,errors
    print('Cart dragging, bounds, planting, moved attacks, gunslinger volley and armor OK')
    browser.close()
