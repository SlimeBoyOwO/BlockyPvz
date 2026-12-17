from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri() + '#nomenu&lang=en')
    page.wait_for_function('window.__pvz?.R.renderer.info.render.frame>3')
    print(page.evaluate('''()=>{
      const {G,newGame,tick,UI,LAWN}=__pvz;
      const ok=(a,m)=>{if(!a)throw Error(m)};
      const arm=(level,diff)=>{
        G.difficulty=diff;newGame(level);G.wave=7;G.waveNext=0;tick(1);
      };
      // Only HARD and LUNATIC run special wave-8 events.
      for(const [level,type] of [[0,'pole'],[1,'dancer'],[2,'ra']]){
        for(const diff of ['easy','normal']){
          arm(level,diff);
          ok(!G.zombies.some(z=>z.type===type),`${level} ${diff} must not spawn special`);
          ok(!UI.U.msg?.warning,`${level} ${diff} must not warn`);
        }
      }
      // DAY: Zombie Sports Day
      for(const [diff,want] of [['hard',5],['lunatic',10]]){
        arm(0,diff);
        const specials=G.zombies.filter(z=>z.type==='pole');
        ok(specials.length===want,`day ${diff} count ${specials.length}`);
        ok(specials.every(z=>z.entry?.kind==='jump'&&z.y>0.2),'day jump start');
        ok(specials.every(z=>z.entry.x1>0&&z.entry.x1<LAWN.halfW),'day landing in right half');
        ok(specials.every(z=>Math.abs(z.entry.z1-(z.row-4.5)*2)<0.01),'day landing on row');
        ok(UI.U.msg?.warning&&UI.U.msg.text==='ZOMBIE SPORTS DAY!','day banner '+UI.U.msg?.text);
        ok(G.queue.length>0,'day wave queue still built');
        const x1=new Map(specials.map(z=>[z.id,z.entry.x1]));
        tick(45);
        const landed=G.zombies.filter(z=>x1.has(z.id));
        ok(landed.length===want,'day vaulters alive');
        ok(landed.every(z=>!z.entry&&z.y===0&&Math.abs(z.x-x1.get(z.id))<2),'day vaulters landed');
      }
      // NIGHT: Night Dancer
      for(const [diff,want] of [['hard',5],['lunatic',10]]){
        arm(1,diff);
        const specials=G.zombies.filter(z=>z.type==='dancer');
        ok(specials.length===want,`night ${diff} count ${specials.length}`);
        ok(specials.every(z=>z.riseT>0&&z.y<-0.8),'night underground start');
        ok(specials.every(z=>z.x>0&&z.x<LAWN.halfW),'night spawns in right half');
        ok(UI.U.msg?.warning&&UI.U.msg.text==='NIGHT DANCER!','night banner '+UI.U.msg?.text);
        const ids=new Set(specials.map(z=>z.id));
        tick(45);
        const risen=G.zombies.filter(z=>ids.has(z.id));
        ok(risen.length===want,'night dancers alive');
        ok(risen.every(z=>z.riseT===0&&z.y===0),'night dancers risen');
      }
      // EGYPT: Sandstorm
      for(const [diff,want] of [['hard',5],['lunatic',10]]){
        arm(2,diff);
        const specials=G.zombies.filter(z=>z.type==='ra');
        ok(specials.length===want,`egypt ${diff} count ${specials.length}`);
        ok(specials.every(z=>z.entry?.kind==='blow'),'egypt blow-in start');
        ok(specials.every(z=>z.entry.x1>0&&z.entry.x1<LAWN.halfW),'egypt landing in right half');
        ok(UI.U.msg?.warning&&UI.U.msg.text==='SANDSTORM!','egypt banner '+UI.U.msg?.text);
        const ids=new Set(specials.map(z=>z.id));
        tick(80);
        const landed=G.zombies.filter(z=>ids.has(z.id));
        ok(landed.length===want,'egypt ra alive');
        ok(landed.every(z=>!z.entry&&z.y===0&&z.x>-1.5&&z.x<=LAWN.halfW),'egypt ra landed');
      }
      // ---- Wave-10 events for worlds 3..7 ----
      const armAt=(level,diff,wave)=>{G.difficulty=diff;newGame(level);G.wave=wave-1;G.waveNext=0;tick(1);};
      const WATER=new Set([3,4,5,6]);
      const specialTitles=new Set(['POOL PARTY!','ALL ABOARD!','FLOCK FRENZY!','POOL DANCE PARTY!','AIR RAID!']);
      for(const [level,types] of [[3,['basic','dancer']],[4,['pirate']],[5,['flock']],[6,['basic','dancer']],[7,['bungee','bucket']]]){
        for(const diff of ['easy','normal']){
          armAt(level,diff,10);
          ok(!G.zombies.some(z=>types.includes(z.type)),`${level} ${diff} must not spawn special`);
          ok(!specialTitles.has(UI.U.msg?.text),`${level} ${diff} must not show special banner`);
        }
      }
      // Pool party
      for(const [diff,want,wantWater,wantLand] of [['hard',15,6,9],['lunatic',30,12,18]]){
        armAt(3,diff,10);
        const zs=G.zombies.filter(z=>z.type==='basic');
        ok(zs.length===want,`pool ${diff} count ${zs.length}`);
        ok(zs.every(z=>z.riseT>0&&z.y<-0.8),'pool rise start');
        ok(zs.every(z=>z.x>0&&z.x<LAWN.halfW),'pool right half');
        ok(zs.filter(z=>WATER.has(z.row)).length===wantWater,'pool water rows');
        ok(zs.filter(z=>!WATER.has(z.row)).length===wantLand,'pool land rows');
        ok(UI.U.msg?.warning&&UI.U.msg.text==='POOL PARTY!','pool banner '+UI.U.msg?.text);
        const ids=new Set(zs.map(z=>z.id));
        tick(45);
        const risen=G.zombies.filter(z=>ids.has(z.id));
        ok(risen.length===want,'pool alive');
        ok(risen.every(z=>z.riseT===0&&z.y===0),'pool risen');
      }
      // Night pool dance party
      for(const [diff,want,wd,wb,ww,wl] of [['hard',15,5,10,6,9],['lunatic',30,10,20,12,18]]){
        armAt(6,diff,10);
        const all=G.zombies.filter(z=>z.type==='basic'||z.type==='dancer');
        ok(all.length===want,`poolnight ${diff} total ${all.length}`);
        const ds=all.filter(z=>z.type==='dancer'), bs=all.filter(z=>z.type==='basic');
        ok(ds.length===wd&&bs.length===wb,`poolnight ${diff} types ${ds.length}/${bs.length}`);
        ok(all.every(z=>z.riseT>0&&z.y<-0.8&&z.x>0&&z.x<LAWN.halfW),'poolnight rise');
        ok(all.filter(z=>WATER.has(z.row)).length===ww&&all.filter(z=>!WATER.has(z.row)).length===wl,'poolnight rows');
        ok(UI.U.msg?.warning&&UI.U.msg.text==='POOL DANCE PARTY!','poolnight banner '+UI.U.msg?.text);
      }
      // Harbor ALL ABOARD
      for(const [diff,want] of [['hard',15],['lunatic',30]]){
        armAt(4,diff,10);
        const zs=G.zombies.filter(z=>z.type==='pirate');
        ok(zs.length===want,`harbor ${diff} count ${zs.length}`);
        ok(UI.U.msg?.warning&&UI.U.msg.text==='ALL ABOARD!','harbor banner '+UI.U.msg?.text);
        const ids=new Set(zs.map(z=>z.id));
        tick(210);
        const alive=G.zombies.filter(z=>ids.has(z.id)&&!z.dying);
        ok(alive.length>0,'harbor alive');
        ok(alive.every(z=>z.vaulted||z.misstep),'harbor swing finished');
      }
      // West Flock Frenzy
      for(const [diff,want] of [['hard',15],['lunatic',30]]){
        armAt(5,diff,10);
        const zs=G.zombies.filter(z=>z.type==='flock');
        ok(zs.length===want,`west ${diff} count ${zs.length}`);
        ok(UI.U.msg?.warning&&UI.U.msg.text==='FLOCK FRENZY!','west banner '+UI.U.msg?.text);
        ok(zs.every(z=>z.row>=0&&z.row<LAWN.rows),'west rows');
      }
      // Roof Air Raid: bungee zombies dive into the right half carrying a
      // buckethead, drop it, then leave immediately.
      for(const [diff,want] of [['hard',15],['lunatic',30]]){
        armAt(7,diff,10);
        const bg=G.zombies.filter(z=>z.type==='bungee'), bk=G.zombies.filter(z=>z.type==='bucket');
        ok(bg.length===want&&bk.length===0,`roof ${diff} initial counts ${bg.length}/${bk.length}`);
        ok(bg.every(z=>z.bungee?.airdrop&&z.bungee.target===null&&z.y>5),'roof bungee inbound');
        ok(bg.every(z=>z.x>0&&z.x<LAWN.halfW),'roof bungee over right half');
        ok(UI.U.msg?.warning&&UI.U.msg.text==='AIR RAID!','roof banner '+UI.U.msg?.text);
        tick(130);
        ok(!G.zombies.some(z=>z.type==='bungee'&&z.bungee?.airdrop),'roof bungees left');
        const bk2=G.zombies.filter(z=>z.type==='bucket'&&z.x<LAWN.halfW);
        ok(bk2.length===want,`roof ${diff} dropped buckets ${bk2.length}`);
        ok(bk2.every(z=>z.armor>0&&z.row>=0&&z.row<LAWN.rows),'roof dropped buckets');
      }
      // Normal bungee that steals a plant leaves silently (no death animation/kill).
      newGame(7);G.waveNext=999;__pvz.plantAt(5,0,'sun');
      const target=G.grid[5][0]?.rider, kills0=G.kills;
      const b=__pvz.spawnZombie(5,{type:'bungee'});
      ok(b?.bungee?.target===target,'bungee targets sun');
      for(let n=0;n<290&&!b.dead;n++)tick(1);
      ok(target&&target.dead&&!G.plants.includes(target),'bungee stole plant');
      ok(b.dead&&!b.dying&&G.kills===kills0,'bungee stole then left silently');
      return 'special wave events OK';
    }'''))
    assert not errors, errors
    print('No page errors')
    browser.close()
