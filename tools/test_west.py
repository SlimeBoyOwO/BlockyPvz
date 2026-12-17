from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    p = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('''window.cues=new Set();const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText;
      proto.fillText=function(s,...args){if(['READY','SET','PLANT!'].includes(s))cues.add(s);return draw.call(this,s,...args)}''')
    p.goto(Path('index.html').resolve().as_uri() + '#lang=en')
    p.wait_for_function('window.__pvz?.R.renderer.info.render.frame>3')
    p.get_by_text('DUSTY FRONTIER',exact=False).first.click()
    p.locator('.lw-start').click()
    p.wait_for_function('__pvz.G.phase==="rise"', timeout=5000)
    p.wait_for_function('__pvz.G.phase==="play"', timeout=60000)
    e = p.evaluate
    assert e('[...cues]') == ['READY','SET','PLANT!']
    assert e('__pvz.G.level===5 && __pvz.MAX_WAVE===15 && __pvz.UI.U.cards.length===16')
    e('__pvz.G.sun=99999')
    for i,key in enumerate('1234qwerasdfzxcv'):
        p.keyboard.press(key)
        assert e(f'__pvz.G.selected===__pvz.UI.U.cards[{i}].kind'),key
    print('West entrance, countdown and shortcuts OK')
    e('''()=>{const {G,newGame,tick,spawnZombie,plantAt,hitZombie}=__pvz;
      const ok=(a,m)=>{if(!a)throw Error(m)}, reset=(l=5)=>{newGame(l);G.waveNext=999};
      const spawn=(type,x,row=4)=>spawnZombie(row,{type,x});
      for(const mode of ['easy','normal','hard']){G.difficulty=mode;reset();let last=0;
        for(let i=1;i<=15;i++){G.waveNext=0;tick(1);ok(G.wave===i&&G.waveBudget>last&&G.queue.length,'wave '+i);last=G.waveBudget;
          ok(G.queue.some(q=>q.type==='giant')===(i>=13),'giants');G.queue.length=0}}
      reset();const f=spawn('flock',8);hitZombie(f,1);hitZombie(f,1);tick(1);
      ok(G.zombies.filter(z=>z.type==='chick'&&Math.abs(z.row-4)===1).length===6,'chicks');
      const cards=__pvz.UI.U.cards.map(c=>c.kind);
      ok(cards.includes('spike')&&cards.includes('sniper')&&!cards.includes('bonk')&&!cards.includes('pea')&&!cards.includes('wall'),'west deck');
      reset();plantAt(4,9,'bean');let a=spawn('basic',1.4),b=spawn('basic',17),front=spawn('basic',-3),side=spawn('basic',6,3);
      for(let i=0;i<80&&!a.bean;i++)tick(1);
      const stop=a.x;tick(29);ok(!a.dying&&a.x===stop&&!b.stun,'bean delay');
      tick(1);ok(a.dying&&b.stun>7.9&&b.sporeTime>7.9&&!front.stun&&!side.stun,'bean plume');
      tick(242);ok(!b.stun&&!b.sporeTime,'spores cleared');
      for(const k of ['piano','barrel']){reset(k==='piano'?5:4);plantAt(4,9,'wall');const w=G.grid[4][9];spawn(k,2.4);tick(3);ok(w.maxHp-w.hp===150,k)}
      reset();let m=spawn('miner',-15);tick(10);ok(m.burrowing&&m.hp===180,'miner digging');
      while(m.burrowing&&m.t<1)tick(1);
      ok(m.reverse&&m.stun===5&&m.x===-17.5,'miner emergence');
      tick(149);ok(m.stun>0&&m.x===-17.5,'miner stunned');
      tick(3);ok(!m.stun&&m.x>-17.5,'miner walking');
      for(const k of ['wall','tallnut']){reset();plantAt(4,9,k);const bull=spawn('bull',2);tick(27);const imp=G.zombies.find(z=>z.type==='imp');ok(!bull.carryingImp&&imp&&!imp.flight&&(k==='wall'?imp.x<-1.9:imp.x>1),'bull '+k)}
      reset();for(let i=0;i<6;i++)plantAt(4,9,'stack');ok(G.grid[4][9].stacks===5,'stack');
      for(const [i,k] of ['bean','split','reed','frostmelon'].entries())plantAt(i,6,k);
      for(const [i,k] of ['piano','flock','miner','bull','giant','chick'].entries())spawn(k,8,i);tick(5);
    }''')
    p.wait_for_function('__pvz.R.renderer.getContext().getError()===0')
    assert not errors, errors
    print('45 waves, enemies, stun, five stacks and WebGL OK')
    browser.close()
