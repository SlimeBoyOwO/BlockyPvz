from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 1440, 'height': 810})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:180]) if m.type == 'error' or 'MC model failed' in m.text else None)
    page.goto(Path('index.html').resolve().as_uri() + '#harbor&lang=en')
    page.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame>4')
    page.evaluate('''()=>{
      const {G,newGame,tick,plantAt,spawnZombie,fireLob}=__pvz;
      const ok=(v,s)=>{if(!v)throw Error(s)};
      const reset=()=>{newGame(4);G.waveNext=999};
      const spawn=(type,row,x)=>spawnZombie(row,{type,x});
      reset();ok(G.cardPage===4,'card page');
      const seen=new Set();
      ok(__pvz.MAX_WAVE===15,'harbor wave count');
      for(let i=1;i<=15;i++){
        G.waveNext=0;tick(1);
        ok(G.wave===i && G.state==='play','wave '+i);
        if(i%5===0)ok(__pvz.UI.U.msg.text===(i===15?'FINAL WAVE!':'A HUGE WAVE OF ZOMBIES IS APPROACHING!'),'banner '+i);
        if(i>=11)ok(G.queue.some(q=>q.type==='barrelhelm'),'helmet '+i);
        ok(G.queue.some(q=>q.type==='giant')===(i>=13),'giant '+i);
        if(i<=10)ok(!G.queue.some(q=>q.type==='barrelhelm'),'early armor');
        for(const q of G.queue){
          seen.add(q.type);
          const bridge=[2,3,4,6,7,8].includes(q.row);
          if(q.type==='pirate')ok(!bridge,'rope lane');
          else if(!['gull','impcannon'].includes(q.type))ok(bridge,'bridge');
        }
        G.queue.length=0;
      }
      ok(['pirate','gull','barrel','impcannon'].every(k=>seen.has(k)),'wave intros');
      tick(1);ok(G.state==='won' && G.best===15,'harbor victory');
      for(let level=0;level<3;level++){
        newGame(level);ok(__pvz.MAX_WAVE===10,'old level length');
        G.wave=9;G.waveNext=0;tick(1);
        ok(__pvz.UI.U.msg.text==='FINAL WAVE!','old level final warning');
        G.queue.length=0;tick(1);ok(G.state==='won','old level victory');
      }
      reset();const helm=spawn('barrelhelm',3,5);
      ok(helm.armor===1600 && helm.hp===650,'tier four');
      __pvz.hitZombie(helm,1600);ok(!helm.armor && helm.hp===650,'helmet break');
      plantAt(4,8,'wall');const wall=G.grid[4][8],giant=spawn('giant',4,-.8);tick(1);
      ok(giant.scale>1.9 && !giant.eat && wall.hp===wall.maxHp,'windup');
      tick(26);ok(wall.dead,'giant strike');
      reset();plantAt(4,8,'steelspike');const steel=G.grid[4][8],crusher=spawn('giant',4,.6);
      crusher.hp=crusher.maxHp=9000;
      for(let i=1;i<=9;i++){tick(48);ok(steel.charges===9-i && !!steel.dead===(i===9),'smash '+i)}
      reset();const push=spawn('barrel',2,7);push.spd=0;
      ok(!push.armor && G.barrels.length===1,'separate shield');
      plantAt(2,9,'pea');tick(45);ok(push.hp===280 && G.barrels[0].hp<600,'shield');
      plantAt(2,8,'cabbage');tick(65);ok(push.hp<280,'lob bypass');
      plantAt(2,11,'spike');tick(1);ok(!G.barrels.length,'pop');
      tick(38);ok(!G.zombies.some(z=>z.row===1&&!z.dying)&&G.zombies.some(z=>z.type==='imp'&&z.row===3&&!z.dying),'sea drop');
      reset();const gun=spawn('impcannon',5);tick(200);
      ok(gun.x>18 && G.zombies.some(z=>z.type==='imp' && z.row===5 && z.x<2 && !z.flight),'ordinary launch');
      for(const [kind,n] of [['spike',1],['steelspike',9]]){
        reset(); plantAt(3,8,kind); const p=G.grid[3][8];
        for(let i=0;i<n;i++){
          const b=spawn('barrel',3,0);tick(1);
          ok(!G.barrels.length && !b.armor && p.dead===(i===n-1),'charge '+i);
          ok(G.zombies.filter(z=>z.type==='imp').length===2*(i+1),'split');
        }
      }
      reset();plantAt(3,6,'dragon');
      const targets=[2,3,4,5].map(r=>spawn('basic',r,1));tick(20);
      ok(targets.every((z,i)=>z.maxHp-z.hp===(i===3?0:30)),'flame');
      reset();const cannon=spawn('impcannon',0);cannon.t=119.99;tick(1);
      const imps=G.zombies.filter(z=>z.type==='imp');
      ok(new Set(imps.map(z=>[z.row,z.flight.x].join())).size===8,'volley');
      ok(imps.every(z=>z.flight.x>=-9 && z.flight.x<=1),'volley landing columns 5-10');
      ok(cannon.dying,'cannon dies after complete volley');
      tick(50);ok(imps.every(z=>z.x<2 && !z.flight),'landing');
      reset();const a=spawn('pirate',0),b=spawn('pirate',5);a.misstep=false;b.misstep=true;tick(151);
      ok(a.vaulted && a.x<2 && b.dying,'swing');
      reset();plantAt(0,8,'spike'); const gull=spawn('gull',0,-1);tick(20);
      ok(gull.hp===gull.maxHp,'flight');plantAt(0,5,'kernel');fireLob(G.grid[0][5],gull,true);tick(42);ok(gull.dying,'butter');
      reset();plantAt(4,6,'coconut');G.selected=null;
      window.testTargets=[4,3,2].map(r=>{const z=spawn('basic',r,1);z.spd=0;z.hp=z.maxHp=1500;return z});
      for(const [i,k] of ['dragon','spike','steelspike'].entries())plantAt(6+i,5,k);
      spawn('pirate',0);spawn('gull',1);spawn('impcannon',9);spawn('barrel',7,8);
      spawn('barrelhelm',6,4);spawn('giant',8,5);
    }''')
    x,y=page.evaluate('''()=>{const {pickCell,R}=__pvz;let pts=[];
      for(let y=180;y<760;y+=5)for(let x=100;x<1350;x+=5){const c=pickCell(x*R.dpr,y*R.dpr);if(c?.row===4&&c.col===6)pts.push([x,y])}
      return pts[Math.floor(pts.length/2)]}''')
    page.mouse.click(x,y)
    page.evaluate('__pvz.tick(22)')
    assert page.evaluate('testTargets[0].deathImpulse===6 && !!testTargets[1].armLoss')
    hp=page.evaluate('testTargets.map(z=>z.hp)')
    assert hp==[0,750,1500], hp
    assert page.evaluate('__pvz.R.renderer.getContext().getError()')==0
    assert not errors, errors[:3]
    print('Harbor combat, pointer input and WebGL OK')
    browser.close()
