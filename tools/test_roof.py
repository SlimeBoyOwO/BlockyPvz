from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page(viewport={'width':1440,'height':900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(Path(__file__).resolve().parents[1].joinpath('index.html').as_uri() + '#roof')
    page.wait_for_function('window.__pvz?.R.renderer.info.render.frame>4')
    page.wait_for_function('window.__pvz?.PLANT_ICON.ready')

    def check(name, js):
        page.evaluate('''()=>{const {G,newGame,tick,spawnZombie,plantAt,view,hitZombie,LEVELS,PLANT,UI,PLANT_ICON,WORLD,ZOMBIE_TYPES}=__pvz;
        const ok=(v,m)=>{if(!v)throw Error(m)};
        const reset=()=>{newGame(7);G.waveNext=999;G.skyNext=999};
        const spawn=(type,row,x)=>spawnZombie(row,{type,x});
        ''' + js + '}')
        print(name, 'OK')

    check('setup', '''ok(G.level===7,'level '+G.level);ok(__pvz.MAX_WAVE===20,'waves '+__pvz.MAX_WAVE);
        ok(G.cardPage===7,'page '+G.cardPage);ok(LEVELS.length===9 && LEVELS[7].key==='roof','levels');
        ok(WORLD.roofStage.visible && !WORLD.ground.visible && !WORLD.house.visible,'roof world');
        for(const k of ['umbrella','garlic','flowerpot'])ok(PLANT[k],k);
        for(const k of ['ladder','bungee','basketball','clown','gentleman','giant'])ok(ZOMBIE_TYPES[k],k);
        ok(ZOMBIE_TYPES.ladder.armor===ZOMBIE_TYPES.door.armor/2,'ladder armor');
        for(const k of ['umbrella','garlic','flowerpot'])ok(PLANT_ICON.cvs[k],'icon '+k);
        ok(ZOMBIE_TYPES.bungee.hp===ZOMBIE_TYPES.basic.hp*2,'bungee hp x2');
        const cards=UI.U.cards.map(c=>c.kind);
        ok(cards[0]==='sun' && cards[1]==='flowerpot' && cards[cards.length-1]==='potato','deck ends '+cards);
        ok(cards.join(',')==='sun,flowerpot,cabbage,kernel,melon,frostmelon,cherry,starfruit,bonk,wall,jalapeno,icebomb,magnemush,umbrella,garlic,squash,potato','deck '+cards);''')

    check('waves', '''reset();const seen=new Set();
        for(let i=1;i<=20;i++){
          G.waveNext=0;tick(1);
          ok(G.wave===i,'wave '+i);
          for(const q of G.queue){
            seen.add(q.type);
            if(q.type==='ladder')ok(i>=5,'ladder '+i);
            if(q.type==='bungee')ok(i>=8,'bungee '+i);
            if(q.type==='basketball')ok(i>=10,'basketball '+i);
            if(q.type==='clown')ok(i>=6,'clown '+i);
            if(q.type==='gentleman')ok(i>=6,'gentleman '+i);
            if(q.type==='giant')ok(i>=10,'giant '+i);
          }
          G.queue.length=0;
        }
        ok(['ladder','bungee','basketball','clown','gentleman','giant'].every(k=>seen.has(k)),'new roster '+[...seen]);
        tick(1);ok(G.state==='won','20 waves won');
        newGame(0);G.waveNext=999;ok(!spawn('bungee',1,5),'bungee only roof');''')

    check('flower pots', '''reset();
        ok(G.sun===150,'prepots are free');
        let pots=0;for(let r=0;r<10;r++)for(let c=0;c<6;c++)if(G.grid[r][c]?.kind==='flowerpot')pots++;
        ok(pots===60,'60 prepots '+pots);
        ok(!plantAt(1,6,'sun'),'roof needs a pot');
        ok(plantAt(1,0,'sun'),'plant on prepot');
        ok(G.grid[1][0].kind==='flowerpot' && G.grid[1][0].rider.kind==='sun','rider on pot');
        ok(plantAt(1,6,'flowerpot'),'new pot');
        ok(plantAt(1,6,'wall'),'wall on new pot');
        ok(!plantAt(1,6,'flowerpot'),'no stacked pots');
        ok(!plantAt(1,6,'sun'),'occupied pot');
        ok(!plantAt(1,7,'pumpkin'),'pumpkin needs a plant');
        ok(plantAt(1,6,'pumpkin'),'pumpkin wraps plant on pot');
        ok(G.grid[1][6].rider.shellHp===4000,'shell on rider');
        tick(1);
        ok(__pvz.shovelAt(1,6) && G.grid[1][6].rider && !G.grid[1][6].rider.shellHp,'dig shell first');
        ok(__pvz.shovelAt(1,6) && G.grid[1][6].kind==='flowerpot' && !G.grid[1][6].rider,'dig leaves pot');
        ok(__pvz.shovelAt(1,6) && !G.grid[1][6],'dig empty pot');''')

    check('pots appear after entrance', '''reset();
        const count=()=>{let n=0;for(const row of G.grid)for(const c of row)if(c?.kind==='flowerpot')n++;return n};
        ok(count()===60,'direct pots');
        __pvz.menu.start(7);
        ok(G.phase==='rise'&&count()===0,'no pots during rise '+G.phase+' '+count());
        let guard=0;while(G.phase==='rise'&&guard++<700)tick(1);
        ok(G.phase==='ready'&&count()===60,'pots after rise '+G.phase+' '+count());
        while(G.phase==='ready'&&guard++<1200)tick(1);
        ok(G.phase==='play'&&count()===60,'pots stay in play');
        newGame(0);G.waveNext=999;__pvz.startLevelTransition(7);
        guard=0;while(G.phase!=='ready'&&guard++<1600)tick(1);
        ok(G.level===7&&G.phase==='ready'&&count()===60,'transition pots '+G.phase+' '+count());''')

    check('roof heights', '''reset();
        ok(plantAt(0,2,'sun'),'sun on prepot');
        ok(plantAt(0,5,'sun'),'sun on prepot 5');
        for(const [c,k] of [[9,'sun'],[10,'sun'],[17,'sun']]){ok(plantAt(0,c,'flowerpot'),'pot '+c);ok(plantAt(0,c,k),'sun '+c);}
        tick(1);
        const h=c=>view.plant(G.grid[0][c].rider).group.position.y;
        ok(h(2)<h(5) && h(5)<h(9),'left terraces rise '+[h(2),h(5),h(9)]);
        ok(Math.abs(h(9)-h(10))<1e-6 && Math.abs(h(10)-h(17))<1e-6,'flat top '+[h(9),h(10),h(17)]);
        ok(Math.abs(h(5)-(0.24*6+0.5))<1e-6 && Math.abs(h(9)-(0.24*10+0.5))<1e-6,'pot heights');''')

    check('slope blocks flat shots', '''reset();
        plantAt(1,2,'starfruit');const s=G.grid[1][2].rider;
        const z=spawn('basic',1,s.x+5);z.freeze=99;
        for(let i=0;i<90;i++)tick(1);ok(z.hp===z.maxHp,'starfruit slope blocked');
        reset();
        plantAt(1,2,'pea');const p=G.grid[1][2].rider;
        const z2=spawn('basic',1,p.x+5);z2.freeze=99;
        for(let i=0;i<90;i++)tick(1);ok(z2.hp===z2.maxHp,'pea slope blocked');
        reset();
        plantAt(1,12,'flowerpot');plantAt(1,12,'pea');const p2=G.grid[1][12].rider;
        const z3=spawn('basic',1,p2.x+4);z3.freeze=99;
        for(let i=0;i<90;i++)tick(1);ok(z3.hp<z3.maxHp,'pea downhill hits');
        reset();
        plantAt(1,9,'flowerpot');plantAt(1,9,'pea');const p2b=G.grid[1][9].rider;
        const z3b=spawn('basic',1,p2b.x+4);z3b.freeze=99;
        for(let i=0;i<90;i++)tick(1);ok(z3b.hp<z3b.maxHp,'pea from flat col 9 hits');
        reset();
        plantAt(1,8,'flowerpot');plantAt(1,8,'pea');const p2c=G.grid[1][8].rider;
        const z3c=spawn('basic',1,p2c.x+4);z3c.freeze=99;
        for(let i=0;i<90;i++)tick(1);ok(z3c.hp===z3c.maxHp,'pea from stepped col 8 blocked');
        reset();
        plantAt(1,2,'cabbage');const p3=G.grid[1][2].rider;
        const z4=spawn('basic',1,p3.x+5);z4.freeze=99;
        for(let i=0;i<150;i++)tick(1);ok(z4.hp<z4.maxHp,'lob works on slope');''')

    check('ladder', '''reset();plantAt(1,8,'flowerpot');plantAt(1,8,'wall');const w=G.grid[1][8].rider;
        const l=spawn('ladder',1,w.x+1.8);l.spd=1;tick(1);
        ok(l.hasLadder && view.zombie(l).byKey.ladder.visible,'carries ladder');
        for(let i=0;i<45&&!w.ladder;i++)tick(1);
        ok(w.ladder && !l.hasLadder,'ladder placed');tick(1);
        ok(!view.zombie(l).byKey.ladder.visible,'carried ladder hidden');
        for(let i=0;i<90;i++)tick(1);
        ok(l.x<w.x && w.hp===w.maxHp,'ladder zombie bypasses wall');
        const g=spawn('basic',1,w.x+0.9);g.spd=1;
        for(let i=0;i<70;i++)tick(1);
        ok(g.x<w.x && w.hp===w.maxHp,'all zombies use the ladder');
        reset();plantAt(2,4,'wall');const weak=G.grid[2][4].rider;weak.hp=1800;
        const l2=spawn('ladder',2,weak.x+0.95);l2.spd=1;
        for(let i=0;i<60;i++)tick(1);
        ok(!weak.ladder && weak.hp<weak.maxHp,'hp<=1800 is eaten, not laddered');''')

    check('garlic', '''reset();plantAt(3,0,'garlic');const ga=G.grid[3][0].rider;
        const z=spawn('basic',3,ga.x+0.35);z.spd=0;
        const r0=z.row;
        for(let i=0;i<30&&z.row===r0;i++)tick(1);
        ok(z.row===r0-1||z.row===r0+1,'lane changed '+z.row);
        ok(ga.hp<ga.maxHp,'garlic was bitten');
        ok(Math.abs(z.x-ga.x)<0.6,'zombie stays near the tile');''')

    check('bungee', '''reset();plantAt(5,0,'sun');const sun=G.grid[5][0].rider;
        const b=spawn('bungee',5,10);
        ok(b.bungee && b.bungee.target===sun,'targets a plant');
        ok(b.hp===360,'double hp');
        ok(b.bungee.phase==='aim','aim first');
        tick(1);
        const v=view.zombie(b);ok(v?.byKey.bungeePack&&v.byKey.bungeeHelmet,'bungee model');
        for(let i=0;i<89;i++)tick(1);
        ok(b.bungee.phase==='drop'||b.bungee.phase==='hang','drops after 3s '+b.bungee.phase);
        for(let i=0;i<140;i++)tick(1);
        ok(b.bungee.phase==='hang' && !sun.dead,'hangs on plant');
        for(let i=0;i<12;i++)tick(1);
        ok(sun.dead && !G.plants.includes(sun),'stolen after 5s '+b.bungee.phase);
        reset();plantAt(5,0,'sun');const sun2=G.grid[5][0].rider;
        const b2=spawn('bungee',5,10);b2.bungee.target=sun2;
        tick(20);hitZombie(b2,9999);
        for(let i=0;i<260;i++)tick(1);
        ok(!sun2.dead,'killed bungee drops nothing');
        reset();plantAt(1,4,'wall');const w=G.grid[1][4].rider;
        plantAt(2,4,'umbrella');
        const b3=spawn('bungee',5,10);b3.bungee.target=w;
        tick(2);ok(b3.dying||b3.dead,'umbrella bounces bungee');
        for(let i=0;i<260;i++)tick(1);ok(!w.dead,'umbrella saves the plant');''')

    check('umbrella airborne', '''newGame(6);G.waveNext=999;G.skyNext=999;
        plantAt(1,8,'umbrella');const um=G.grid[1][8];
        const bal=spawnZombie(1,{type:'balloon',x:um.x+1.2});bal.spd=0;bal.freeze=99;tick(1);
        ok(bal.dying&&bal.y===0&&!bal.flight,'bounces balloon');
        const g=spawnZombie(2,{type:'basic',x:um.x+1.2});g.spd=0;tick(3);
        ok(!g.dying,'ground zombie stays');
        const pg=spawnZombie(2,{type:'pogo',x:um.x+1.2});pg.spd=0;tick(3);ok(pg.y>0,'pogo hops');
        tick(2);ok(pg.dying,'bounces airborne pogo');''')

    check('umbrella 5x5 and opening animation', '''reset();
        ok(plantAt(5,5,'umbrella'),'umbrella planted');
        const um=G.grid[5][5].rider; tick(1);
        const uv=view.plant(um); ok(uv.canopy && uv.canopy.length===11,'canopy parts '+uv.canopy?.length);
        ok(um.openAt===undefined,'closed initially');
        ok(plantAt(7,7,'flowerpot') && plantAt(7,7,'wall'),'far wall');
        const w=G.grid[7][7].rider;
        const bz=spawn('basketball',7,15.5); bz.spd=1;
        for(let i=0;i<120 && !G.balls.length;i++)tick(1);
        ok(G.balls.length>0,'ball thrown');
        ok(G.balls[0].targetId===w.id,'targets far wall');
        for(let i=0;i<45;i++)tick(1);
        ok(w.hp===w.maxHp,'umbrella protects 5x5 corner');
        ok(um.openAt!==undefined,'canopy opens on deflect');
        newGame(6);G.waveNext=999;G.skyNext=999;
        plantAt(1,8,'umbrella'); const u2=G.grid[1][8];
        const far=spawnZombie(1,{type:'balloon',x:u2.x+7.2}); far.spd=0; far.freeze=99; tick(1);
        ok(!far.dying,'outside 5x5 not bounced');
        const near=spawnZombie(1,{type:'balloon',x:u2.x+3.2}); near.spd=0; near.freeze=99; tick(1);
        ok(near.dying||near.dead,'inside 5x5 bounced');
        ok(u2.openAt!==undefined,'canopy opens on bounce');''')

    check('basketball targets rearmost', '''reset();
        ok(plantAt(5,3,'wall'),'rear wall');
        const rear=G.grid[5][3].rider;
        ok(plantAt(5,8,'flowerpot') && plantAt(5,8,'wall'),'front wall');
        const front=G.grid[5][8].rider;
        const bz=spawn('basketball',5,15.5);
        for(let i=0;i<120 && !G.balls.length;i++)tick(1);
        ok(G.balls.length>0,'ball thrown');
        ok(G.balls[0].targetId===rear.id,'rearmost targeted '+[G.balls[0].targetId,rear.id,front.id]);''')


    check('magnet pulls ladders', '''reset();
        ok(plantAt(1,5,'magnemush'),'magnet planted');const m=G.grid[1][5].rider;
        const carried=spawn('ladder',1,0);carried.spd=0;carried.freeze=99;
        for(let i=0;i<80&&carried.hasLadder;i++)tick(1);
        ok(!carried.hasLadder&&carried.armor===0,'carried ladder pulled '+carried.hasLadder+' '+carried.armor);
        ok(m.magnetHold&&m.magnetHold.zombieType==='ladder','ladder carried to magnet');
        tick(1);ok(!view.zombie(carried).byKey.ladder.visible,'pulled ladder hidden on zombie');
        reset();plantAt(2,4,'wall');const w=G.grid[2][4].rider;
        const l=spawn('ladder',2,w.x+1.0);l.spd=1;
        for(let i=0;i<90&&!w.ladder;i++)tick(1);
        ok(w.ladder&&!l.hasLadder,'ladder placed first');
        ok(plantAt(2,5,'magnemush'),'second magnet planted');const m2=G.grid[2][5].rider;
        for(let i=0;i<90&&w.ladder;i++)tick(1);
        ok(!w.ladder,'placed ladder pulled');
        ok(m2.magnetHold&&m2.magnetHold.zombieType==='ladder','placed ladder carried to magnet');
        tick(1);ok(__pvz.view.plant(w),'plant stays');
        reset();ok(plantAt(3,5,'magnemush'),'third magnet planted');const m3=G.grid[3][5].rider;
        const gent=spawn('gentleman',3,0);gent.spd=0;gent.freeze=99;
        for(let i=0;i<80&&gent.umbrellaCharges>0;i++)tick(1);
        ok(gent.umbrellaCharges===0,'umbrella pulled from gentleman');
        ok(m3.magnetHold&&m3.magnetHold.zombieType==='umbrella','umbrella carried to magnet');
        tick(1);ok(!view.zombie(gent).byKey.gentlemanUmbrella.visible,'umbrella hidden after pull');''')

    check('ladder armor', '''reset();const l=spawn('ladder',1,4);l.spd=0;tick(1);
        ok(l.armor===450&&l.armorMax===450,'shield hp');ok(view.zombie(l).byKey.ladder.visible,'shield visible');
        const h0=l.hp;hitZombie(l,40);ok(l.armor===410&&l.hp===h0,'pea hits ladder');
        hitZombie(l,40,false,{bypassDoor:true});ok(l.armor===410&&l.hp===h0-40,'lob bypasses ladder');
        hitZombie(l,40,true,{both:true});ok(l.armor===370&&l.hp===h0-80,'fume hits both');
        hitZombie(l,500);ok(!l.armor&&!l.hasLadder,'ladder breaks');tick(1);
        ok(!view.zombie(l).byKey.ladder.visible,'broken ladder hidden');''')

    check('gentleman umbrella', '''reset();const g=spawn('gentleman',1,6);g.spd=0;tick(1);
        const v=view.zombie(g);ok(v.byKey.gentlemanHat&&v.byKey.gentlemanUmbrella&&v.byKey.gentlemanSuit,'gentleman model');
        ok(g.umbrellaCharges===30,'30 blocks');
        plantAt(1,2,'cabbage');const p=G.grid[1][2].rider;p.dead=true;
        for(let i=0;i<30;i++){__pvz.fireLob(p,g);tick(30);}
        ok(g.hp===g.maxHp&&g.umbrellaCharges===0,'30 lobs blocked');
        ok(!v.byKey.gentlemanUmbrella.visible,'umbrella gone');
        __pvz.fireLob(p,g);tick(30);
        ok(g.hp<g.maxHp,'31st lob hurts');
        reset();const g2=spawn('gentleman',1,6);g2.spd=0;tick(1);const h=g2.hp;
        plantAt(1,10,'flowerpot');ok(plantAt(1,10,'pea'),'pea flat top');
        for(let i=0;i<80;i++)tick(1);
        ok(g2.hp<h&&g2.umbrellaCharges===30,'peas bypass umbrella');
        newGame(0);G.waveNext=999;ok(!spawn('gentleman',1,4),'gentleman only roof');''')

    check('gentleman 3x3 shield and snap', '''reset();
        const g=spawn('gentleman',2,4);g.spd=0;
        const near=spawn('basic',1,g.x+.2);near.spd=0;near.freeze=99;
        const near2=spawn('basic',3,g.x+.2);near2.spd=0;near2.freeze=99;
        plantAt(2,2,'cabbage');const p=G.grid[2][2].rider;p.dead=true;
        tick(1);
        const mel={...p,kind:'melon',def:PLANT.melon};
        const nh=near.hp,n2=near2.hp;
        __pvz.fireLob(mel,near);tick(30);
        ok(near.hp===nh&&near2.hp===n2,'3x3 protects adjacent lanes');
        ok(g.umbrellaCharges===29,'one lob costs one charge');
        const gv=view.zombie(g);const m0=gv.byKey.gentlemanUmbrella.matrix.elements.slice();
        const c1=g.umbrellaCharges;
        __pvz.fireLob(mel,near);
        for(let i=0;i<40&&g.umbrellaCharges===c1;i++)tick(1);
        ok(g.umbrellaCharges===c1-1,'second block');
        tick(2);
        ok(gv.byKey.gentlemanUmbrella.matrix.elements.some((v,i)=>Math.abs(v-m0[i])>1e-4),'umbrella snap animation');
        const farCol=spawn('basic',2,g.x+4);farCol.spd=0;farCol.freeze=99;
        const fch=farCol.hp;__pvz.fireLob(mel,farCol);tick(30);
        ok(farCol.hp<fch,'outside 3x3 not protected');
        const farRow=spawn('basic',4,g.x+.2);farRow.spd=0;farRow.freeze=99;
        const frh=farRow.hp;__pvz.fireLob({...mel,row:4},farRow);tick(30);
        ok(farRow.hp<frh,'outside row not protected');''')

    check('roof giant skin', '''reset();const gg=spawn('giant',1,10);gg.spd=0;tick(2);
        const gv=view.zombie(gg);ok(gv.byKey.utilityPole&&gv.byKey.workVest,'utility pole giant skin');''')

    check('basketball cart drives after 20 shots', '''reset();
        plantAt(5,8,'flowerpot');plantAt(5,8,'wall');const w=G.grid[5][8].rider;
        const bz=spawn('basketball',5,15);bz.spd=1;tick(1);
        ok(bz.bballShots===0&&!bz.bballDrive,'starts parked');
        for(let i=0;i<35;i++){bz.bballCd=0;tick(1);}
        ok(bz.bballShots===35&&bz.bballDrive,'drives after 35 throws');
        const x0=bz.x,balls=G.balls.length;
        tick(30);
        ok(bz.x<x0,'cart drives forward');
        ok(G.balls.length<=balls,'no more throws after 20');''')

    check('ice-shroom chill', '''reset();ok(plantAt(2,3,'icebomb'),'icebomb');
        const zs=[1,2,3,4].map(r=>{const z=spawn('basic',r,8);z.spd=0;return z;});
        tick(40);
        for(const z of zs)ok(z.freeze>0&&z.freeze<=10,'freeze roll '+z.freeze);
        ok(zs.some(z=>z.freeze<9.7),'random freeze duration');
        ok(PLANT.icebomb.freeze===10,'total chill 10s');
        let sawSlow=false;
        for(let i=0;i<330;i++){tick(1);for(const z of zs)if(z.freeze===0&&z.slow>0)sawSlow=true;}
        ok(sawSlow,'thaws into slowed chill');
        for(const z of zs)ok(z.freeze===0,'thawed');''')

    check('front armor rules', '''newGame(1);G.waveNext=999;G.skyNext=999;
        const p=spawnZombie(2,{type:'paper',x:0}); tick(1);
        const a0=p.armor,h0=p.hp;
        hitZombie(p,40); ok(p.armor===a0-40 && p.hp===h0,'pea hits newspaper');
        hitZombie(p,40,false,{bypassDoor:true}); ok(p.armor===a0-40 && p.hp===h0-40,'lob bypasses newspaper');
        hitZombie(p,40,true,{both:true}); ok(p.armor===a0-80 && p.hp===h0-80,'fume hits newspaper and body');
        const d=spawnZombie(3,{type:'door',x:0}); tick(1);
        const da=d.armor,dh=d.hp;
        hitZombie(d,40,true,{both:true}); ok(d.armor===da-40 && d.hp===dh-40,'fume hits door and body');
        hitZombie(d,40,false,{bypassDoor:true}); ok(d.armor===da-40 && d.hp===dh-80,'lob bypasses door');
        const p2=spawnZombie(4,{type:'paper',x:0}); tick(1);
        hitZombie(p2,400); ok(p2.armor===0 && p2.raged && p2.spd>1,'newspaper rips');''')

    check('frozen ice model', '''reset();
        const z=spawn('basic',2,6); tick(2); ok(!view.zombie(z).ice,'no ice initially');
        z.freeze=5; tick(1);
        const v=view.zombie(z); ok(v.ice && v.ice.visible,'ice shown under frozen zombie');
        z.freeze=0; z.stun=3; tick(1); ok(!v.ice.visible,'stun is not ice');
        z.stun=0; reset();
        const z2=spawn('basic',2,6); tick(1);
        __pvz.freezeCell(z2.x,2,8); tick(1);
        ok(view.zombie(z2).ice?.visible,'freezeCell shows ice');
        const z3=spawn('basic',4,6); tick(1);
        plantAt(4,3,'jalapeno'); tick(35);
        ok(!view.zombie(z3)?.ice?.visible,'no ice after thaw');''')

    check('basketball cart', '''reset();plantAt(5,8,'flowerpot');plantAt(5,8,'wall');const w=G.grid[5][8].rider;
        const bz=spawn('basketball',5,15.5);bz.spd=1;
        tick(1);ok(view.zombie(bz).byKey.bballcart,'cart model');
        for(let i=0;i<120;i++)tick(1);
        ok(Math.abs(bz.x-15)<1e-6,'parks at second-last column '+bz.x);
        ok(G.balls.length>0 && w.hp<w.maxHp,'throws basketballs');
        ok(w.maxHp-w.hp===40 || w.maxHp-w.hp===80,'40 damage each '+ (w.maxHp-w.hp));
        reset();plantAt(5,8,'flowerpot');plantAt(5,8,'wall');const w2=G.grid[5][8].rider;
        plantAt(4,8,'flowerpot');plantAt(4,8,'umbrella');
        const bz2=spawn('basketball',5,15.5);bz2.spd=1;
        for(let i=0;i<300;i++)tick(1);
        ok(w2.hp===w2.maxHp,'umbrella deflects basketball');
        reset();plantAt(5,8,'flowerpot');plantAt(5,8,'wall');const w3=G.grid[5][8].rider;
        const bz3=spawn('basketball',5,15.5);
        tick(1);const lv=spawn('ladder',5,14); // should not matter
        for(let i=0;i<100;i++)tick(1);
        ok(bz3.x<=15.0001,'still parked');''')

    check('potato on roof', '''reset();ok(plantAt(3,5,'potato'),'potato on pot');
        const p=G.grid[3][5].rider;ok(p.kind==='potato'&&!p.armed,'buried');
        tick(380);ok(p.armed,'armed');
        const z=spawn('basic',3,p.x+1.0);z.spd=0;tick(5);
        ok(z.dying&&!G.grid[3][5]?.rider,'roof mine blast');''')

    check('day ice-shroom', '''reset();ok(plantAt(2,3,'icebomb'),'ice-shroom in daylight');
        const z=spawn('basic',7,10);z.spd=0;z.freeze=0;tick(40);
        ok(z.freeze>0,'roof daylight ice-shroom freezes');''')

    assert not errors, errors[:3]
    assert page.evaluate('__pvz.R.renderer.getContext().getError()===0')

    page.evaluate('()=>{__pvz.newGame(7);__pvz.G.waveNext=999}')
    for key, kind in [('1','sun'),('2','flowerpot'),('3','cabbage'),('4','kernel'),('q','melon'),
                      ('w','frostmelon'),('e','cherry'),('r','starfruit'),('a','bonk'),('s','wall'),
                      ('d','jalapeno'),('f','icebomb'),('z','magnemush'),('x','umbrella'),('c','garlic'),
                      ('v','squash'),('g','potato')]:
        page.keyboard.press(key)
        assert page.evaluate('__pvz.G.selected') == kind, key
    print('deck shortcuts OK')

    # Click a roof tile found through the stepped ray picker.
    pos = page.evaluate('''()=>{
      const {G,newGame,pickCell,R}=__pvz;
      newGame(7);G.waveNext=999;G.skyNext=999;G.sun=999;
      for(let y=120;y<760;y+=8)for(let x=90;x<1350;x+=8){
        const c=pickCell(x*R.dpr,y*R.dpr);
        if(c && c.col===6 && c.row===4) return {x,y,row:c.row,col:c.col};
      }
      return null;
    }''')
    assert pos, 'pickCell roof cell'
    page.keyboard.press('2')
    page.mouse.click(pos['x'], pos['y'])
    page.wait_for_timeout(120)
    assert page.evaluate("__pvz.G.grid[4][6] && __pvz.G.grid[4][6].kind === 'flowerpot'"), 'click plants pot on roof'
    print('stepped roof click planting OK')
    assert not errors, errors[:3]
    assert page.evaluate('__pvz.R.renderer.getContext().getError()===0')

    print('Roof: 20 waves, three plants and three zombies OK')
    browser.close()
