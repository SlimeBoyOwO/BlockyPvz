from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page(viewport={'width':1440,'height':900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(Path(__file__).resolve().parents[1].joinpath('index.html').as_uri() + '#poolnight')
    page.wait_for_function('window.__pvz?.R.renderer.info.render.frame>4')

    def check(name, js):
        page.evaluate('''()=>{const {G,newGame,tick,spawnZombie,plantAt,view,hitZombie,LEVELS,PLANT}=__pvz;
        const ok=(v,m)=>{if(!v)throw Error(m)};
        const reset=()=>{newGame(6);G.waveNext=999};
        const spawn=(type,row,x)=>spawnZombie(row,{type,x});
        ''' + js + '}')
        print(name, 'OK')

    check('setup', '''ok(G.level===6,'level '+G.level);ok(__pvz.MAX_WAVE===15,'waves');
        ok(G.cardPage===6,'page '+G.cardPage);ok(LEVELS.length===8,'levels');
        ok(String(LEVELS[6].waterRows)==='3,4,5,6','water');
        for(const k of ['seashroom','plantern','cactus','blover','starfruit','pumpkin','magnemush','kelp','sweet'])ok(PLANT[k],k);
        for(const k of ['balloon','clown','pogo','knight','joust','dancer'])ok(__pvz.ZOMBIE_TYPES[k],k);
        ok(PLANT.sunshroom.grow>22,'sunshroom growth longer');ok(PLANT.fume.range===18,'fume range -3 cells');''')
    check('clown fuse', '''reset();const c=spawn('clown',1,6);c.spd=0;tick(1);
        ok(c.boomT>9.9&&c.boomT<=36,'fuse range '+c.boomT);''')

    check('waves', '''reset();const types=new Set();
        for(let i=1;i<=15;i++){
          G.waveNext=0;tick(1);
          for(const q of G.queue){
            types.add(q.type);
            const wet=q.row>=3&&q.row<=6;
            if(['pogo','knight','joust'].includes(q.type))ok(!wet,'land '+q.type+' row '+q.row);
            if(['diver','dolphin'].includes(q.type))ok(wet,'water '+q.type);
            if(q.type==='balloon')ok(i>=4,'balloon '+i);
            if(q.type==='clown')ok(i>=5,'clown '+i);
            if(q.type==='pogo')ok(i>=6,'pogo '+i);
            if(q.type==='knight')ok(i>=9,'knight '+i);
            if(q.type==='dancer')ok(i>=9,'dancer '+i);
            if(q.type==='joust')ok(i>=11,'joust '+i);
            if(q.type==='giant')ok(i>=13&&!wet,'giant '+i);
          }
          G.queue.length=0;
        }
        ok(['balloon','clown','pogo','knight','joust'].every(k=>types.has(k)),'new roster');
        tick(1);ok(G.state==='won','15 waves');''')

    check('sea-shroom', '''reset();ok(plantAt(4,9,'seashroom'),'water plant');
        const sea=G.grid[4][9];ok(sea.kind==='seashroom','kind');ok(sea.def.cost===0,'cost');
        ok(!plantAt(1,9,'seashroom'),'land rejected');
        tick(1);ok(view.plant(sea),'view');''')

    check('cactus pierces six', '''reset();ok(plantAt(1,2,'cactus'),'cactus');
        const zs=[];for(let i=0;i<7;i++){const z=spawn('basic',1,3+i*2);z.hp=z.maxHp=1000;z.spd=0;zs.push(z)}
        tick(80);
        const hit=zs.filter(z=>z.hp<z.maxHp).length;
        ok(hit===6,'pierced '+hit);ok(zs[6].hp===zs[6].maxHp,'seventh untouched');''')

    check('balloon', '''reset();const b=spawn('balloon',1,8);const spd=b.spd;
        ok(b.armor===500&&b.y===0,'spawn');tick(2);ok(b.y>.5,'float');
        hitZombie(b,b.armor,true);tick(1);
        ok(!b.armor,'popped');ok(Math.abs(b.spd-spd*.5)<1e-9,'half speed');ok(b.y<.1,'grounded');
        reset();plantAt(1,2,'cactus');const c=spawn('balloon',1,6);c.spd=0;tick(60);
        ok(c.armor===0,'cactus pops balloon');''')

    check('blover', '''reset();const b=spawn('balloon',1,9);const g=spawn('basic',1,9);
        const pole=spawn('pole',0,9);pole.vaultT=.6;pole.vaultFrom=9;pole.vaultTo=7;
        const pg=spawn('pogo',2,9);pg.vaultT=.6;pg.vaultFrom=9;pg.vaultTo=7;pg.y=.8;
        const imp=spawn('imp',7,9);imp.y=2;imp.flight={x:7,from:9,z:imp.z,height:3.6,elapsed:0,duration:1.1};
        plantAt(1,5,'blover');const bl=G.grid[1][5];tick(3);
        ok(b.dying,'balloon blown away');
        ok(pole.dying,'vaulting pole zombie blown away');
        ok(pg.dying,'jumping pogo zombie blown away');
        ok(imp.dying,'thrown imp blown away');
        ok(!g.dying&&G.zombies.includes(g),'walker stays');
        ok(G.fogClear>29,'fog cleared for 30s');
        ok(bl.bloverT>0,'blover leaf spin');
        tick(40);ok(!G.grid[1][5],'blover consumed after spinning');''')

    check('pumpkin shell', '''reset();plantAt(1,5,'wall');const c=G.grid[1][5];
        plantAt(1,4,'wall');const l=G.grid[1][4];plantAt(1,6,'wall');const r=G.grid[1][6];
        ok(plantAt(1,5,'pumpkin'),'shell');ok(c.shellHp===4000,'shell hp');
        tick(1);ok(view.plant(c).group.visible,'inner plant stays visible');
        const clown=spawn('clown',1,c.x);clown.spd=0;clown.boomT=.01;tick(3);
        ok(clown.dying,'boom');ok(c.shellHp===2000&&c.hp===c.maxHp,'shell absorbed');
        ok(l.hp===l.maxHp-2000&&r.hp===r.maxHp-2000,'3x3 damage');
        ok(!plantAt(1,3,'pumpkin'),'needs a plant');
        reset();const late=spawn('clown',1,-15.5);late.spd=0;late.boomT=999;tick(2);
        ok(late.dying,'never reaches the house');
        reset();ok(plantAt(4,9,'lily'),'lily');ok(plantAt(4,9,'wall'),'wall on lily');
        const pad=G.grid[4][9],inner=pad.rider;ok(plantAt(4,9,'pumpkin'),'pad shell');
        ok(inner.shellHp===4000&&!pad.shellHp,'rider owns shell');tick(1);
        ok(view.plant(inner).group.visible,'rider visible');
        const bite=spawn('basic',4,inner.x+.3);bite.spd=0;tick(45);
        ok(inner.shellHp<4000&&inner.hp===inner.maxHp,'shell absorbs water bite');
        ok(__pvz.shovelAt(4,9)&&inner.shellHp===0&&!inner.dead,'shovel removes shell first');''')

    check('magnet-shroom', '''reset();const p=spawn('pogo',1,-4);p.freeze=5;
        plantAt(1,5,'magnemush');const m=G.grid[1][5];
        for(let i=0;i<40&&!p.pogoLost;i++)tick(1);
        ok(p.pogoLost,'pogo stick stolen');ok(p.spd>0,'still walks');
        ok(m.magnetHold&&m.magnetHold.zombieType==='pogo','stick carried to magnet');
        reset();const b=spawn('bucket',1,8);b.freeze=9;
        plantAt(1,5,'magnemush');const m2=G.grid[1][5];
        for(let i=0;i<200&&b.armor>0;i++)tick(1);
        ok(b.armor===0,'far bucket stripped (3x range)');
        ok(m2.magnetHold&&m2.magnetHold.zombieType==='bucket','bucket carried to magnet');
        tick(340);ok(!m2.magnetHold,'carried armor expires with magnet cooldown');''')

    check('pogo', '''ok(Math.abs(__pvz.ZOMBIE_TYPES.pogo.spd-1.275)<1e-9,'speed -25%');
        reset();plantAt(1,10,'sun');const s=G.grid[1][10];
        const p=spawn('pogo',1,4.2);tick(1);ok(p.pogoPrep!==undefined,'takeoff delay');const x0=p.x;
        tick(8);ok(p.x===x0&&p.y>0,'two hops in place');
        tick(25);ok(p.vaultT>0||p.x<x0,'vaults after two hops');
        for(let i=0;i<30&&p.vaultT>0;i++)tick(1);
        ok(p.x<s.x,'crossed over');
        reset();const g=spawn('pogo',1,0);tick(5);ok(g.y>0,'hop-by-hop gait');
        reset();plantAt(1,10,'tallnut');const t=G.grid[1][10];
        const q=spawn('pogo',1,4.3);tick(90);
        ok(q.y===0&&q.vaultT===0,'no jump');ok(q.x>t.x&&t.hp<t.maxHp,'eats tall-nut');''')

    check('joust', '''reset();plantAt(1,8,'wall');const w=G.grid[1][8];
        const j=spawn('joust',1,w.x+2.5);
        for(let i=0;i<150&&j.carryingImp;i++)tick(1);
        ok(j.carryingImp===false,'rider thrown off');
        ok(!j.dying&&G.zombies.includes(j),'horse remains independent');
        ok(w.hp===w.maxHp-2000,'lance 2000');
        const rider=G.zombies.find(z=>z.type==='knight'&&z!==j);
        ok(rider,'rider thrown');tick(60);ok(rider.y===0,'rider lands');
        ok(G.zombies.includes(j)&&G.zombies.includes(rider),'horse and knight coexist');
        const hv=view.zombie(j);ok(hv.byKey.warhorse.visible,'riderless horse drawn');
        ok(!hv.byKey.knighthelm.visible,'rider helm stays with knight');
        hitZombie(j,99999);tick(2);ok(j.dying&&!rider.dying,'horse can die independently');
        hitZombie(rider,99999,true);tick(2);ok(rider.dying,'knight can die independently');''')
    check('night giant', '''reset();const g=spawn('giant',1,6);g.spd=0;tick(1);
        const v=view.zombie(g);ok(v.byKey.utilityPole,'utility pole giant');
        ok(v.byKey.workVest,'work vest');ok(!v.byKey.shark&&!v.byKey.captain,'not harbor giant');''')

    check('plantern', '''reset();const d=spawn('diver',4,0);tick(1);ok(d.submerged,'hidden');
        plantAt(2,8,'plantern');for(let i=0;i<50&&!d.revealed;i++)tick(1);
        ok(d.revealed&&!d.submerged,'lit up');
        reset();const far=spawn('diver',4,8.5);tick(1);ok(far.submerged,'far hidden');
        plantAt(2,8,'plantern');for(let i=0;i<50&&!far.revealed;i++)tick(1);
        ok(far.revealed,'expanded light range again');''')

    check('starfruit', '''reset();plantAt(7,8,'starfruit');spawn('basic',7,10).spd=0;
        for(let i=0;i<30&&!G.peas.length;i++)tick(1);
        const stars=G.peas.filter(q=>q.star);
        ok(stars.length===5,'five stars '+G.peas.length);
        const seq=stars.map(q=>{let d=Math.round(Math.atan2(q.star.vz,q.star.vx)*180/Math.PI);return d<0?d+360:d;});
        const dirs=[...new Set(seq)].sort((a,b)=>a-b);
        ok(dirs.join(',')==='45,90,180,270,315','star angles '+dirs);
        ok(stars.every(q=>Math.abs(Math.hypot(q.star.vx,q.star.vz)-15)<1e-6),'star speed');
        ok(stars.every(q=>q.dmg===40),'double damage');
        const p=G.grid[7][8];for(let i=0;i<12;i++)tick(1);
        ok(G.peas.some(q=>q.star&&Math.abs(q.z-p.z)>.5),'stars fan across ground');
        reset();plantAt(2,8,'starfruit');const sp=G.grid[2][8];
        const zz=spawn('basic',0,sp.x+4.0);zz.freeze=9;
        for(let i=0;i<30&&zz.hp===zz.maxHp;i++)tick(1);
        ok(zz.hp<zz.maxHp,'diagonal star hits adjacent lane');''')

    assert not errors, errors[:3]
    assert page.evaluate('__pvz.R.renderer.getContext().getError()===0')

    page.evaluate('()=>{__pvz.newGame(6);__pvz.G.waveNext=999}')
    for key, kind in [('1', 'sunshroom'), ('2', 'lily'), ('3', 'puff'), ('4', 'fume'), ('q', 'icebomb'),
                      ('w', 'doom'), ('e', 'scare'), ('r', 'seashroom'), ('a', 'plantern'), ('s', 'cactus'),
                      ('d', 'blover'), ('f', 'starfruit'), ('z', 'pumpkin'), ('x', 'magnemush'), ('c', 'kelp'),
                      ('v', 'sweet')]:
        page.keyboard.press(key)
        assert page.evaluate('__pvz.G.selected') == kind, key
    print('deck shortcuts OK')

    page.evaluate("()=>{__pvz.newGame(6);__pvz.G.phase='ready';__pvz.G.phaseT=0;}")
    page.wait_for_timeout(90)
    e0 = page.evaluate('__pvz.R.mats.comp.uniforms.uFogEdge.value')
    page.evaluate("()=>{__pvz.G.phase='ready';__pvz.G.phaseT=.85;}")
    page.wait_for_timeout(70)
    e1 = page.evaluate('__pvz.R.mats.comp.uniforms.uFogEdge.value')
    page.evaluate("()=>{__pvz.G.phase='play';__pvz.G.state='play';}")
    page.wait_for_timeout(70)
    e2 = page.evaluate('__pvz.R.mats.comp.uniforms.uFogEdge.value')
    page.evaluate("()=>{__pvz.G.fogClear=30;__pvz.G.fogReturn=0;}")
    page.wait_for_timeout(80)
    ec = page.evaluate('__pvz.R.mats.comp.uniforms.uFogEdge.value')
    page.evaluate("()=>{__pvz.G.fogClear=0;__pvz.G.fogReturn=1;}")
    page.wait_for_timeout(80)
    er = page.evaluate('__pvz.R.mats.comp.uniforms.uFogEdge.value')
    shader = page.evaluate('__pvz.R.mats.comp.fragmentShader')
    assert e0 > 1.0 and e1 < e0 - .1 and e2 < .6 and e1 > e2, (e0, e1, e2)
    assert ec > 1.0 and er < ec - .05 and er > e2, (ec, er)
    assert 'fog * 0.95' in shader
    print('fog opacity, clear, return and slide-in OK')
    assert not errors, errors[:3]

    print('Night pool: 15 waves, eight plants and five zombies OK')
    browser.close()
