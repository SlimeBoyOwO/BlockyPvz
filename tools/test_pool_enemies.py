from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(channel='chromium', args=['--mute-audio'])
    t = b.new_page(viewport={'width':1440,'height':810})
    errors=[]
    t.on('pageerror',lambda e: errors.append(str(e)))
    t.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    t.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri()+'#pool')
    t.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame>4')
    t.keyboard.press('1'); t.mouse.click(735,265)
    def check(name, js):
        t.evaluate('''()=>{const {G,newGame,tick,spawnZombie,plantAt,view,hitZombie}=__pvz;
        const ok=(v,msg)=>{if(!v)throw Error(msg)};
        const reset=()=>{newGame(3);G.waveNext=100};reset();
        const spawn=(type,row,x)=>spawnZombie(row,{type,x});
        const water=(col,kind)=>{ok(plantAt(4,col,'lily'),'pad');ok(plantAt(4,col,kind),kind)};
        '''+js+'}')
        print(name,'OK')
    check('waves','''const types=new Set();for(let i=1;i<=15;i++){
        G.waveNext=0;tick(1);for(const q of G.queue){types.add(q.type);const wet=q.row>=3&&q.row<=6;
        if(['diver','dolphin'].includes(q.type))ok(wet,'water');if(q.type==='icecar')ok(!wet&&i>8,'land');
        if(q.type==='giant')ok(!wet&&i>=13,'giant');if(q.type==='brickhelm')ok(i>10,'brick')}
        ok(G.wave===i && G.queue.some(q=>q.type==='giant')===(i>=13),'wave '+i);
        if(i>10)ok(['brickhelm','dancer'].every(k=>G.queue.some(q=>q.type===k)),'late pool');
        G.queue.length=0}ok(['diver','dolphin','icecar','paper'].every(k=>types.has(k)),'intro');tick(1);ok(G.state==='won','15 waves');''')
    check('giant throw', '''const g=spawn('giant',1,9);ok(g.carryingImp,'back');hitZombie(g,g.hp/2);tick(22);
        ok(!g.carryingImp&&G.zombies.some(z=>z.type==='imp'&&z.flight),'throw');tick(60);
        ok(G.zombies.filter(z=>z.type==='imp'&&!z.flight&&z.x<3).length===1,'land');''')
    check('dolphin','''ok(!spawn('dolphin',1,0),'land spawn');water(9,'wall');water(8,'wall');
        const z=spawn('dolphin',4,2.4),v=z.spd;tick(12);ok(z.y>1&&!view.zombie(z).swim,'jump');tick(26);
        ok(z.vaulted&&z.spd===v/4&&!view.zombie(z).byKey.dolphin.visible&&z.x<1,'land');tick(60);ok(z.eat>0,'second wall');
        reset();water(9,'tallnut');const h=spawn('dolphin',4,2.3);tick(60);ok(h.x>=1&&h.eat>0&&h.y===0,'tallnut');''')
    check('diver','''water(4,'pea');const z=spawn('diver',4,6);tick(100);ok(z.submerged&&z.hp===z.maxHp&&!view.zombie(z).swim,'hidden');
        water(6,'cabbage');tick(130);ok(z.hp<z.maxHp&&z.submerged,'lob');
        reset();water(4,'pea');water(8,'wall');const d=spawn('diver',4,-.7);tick(100);ok(!d.submerged&&d.hp<d.maxHp,'surface');
        reset();const a1=spawn('diver',4,0);a1.spd=0;tick(1);ok(a1.submerged,'submerged');
        water(8,'jalapeno');tick(35);ok(a1.dying||a1.dead,'jalapeno affects submerged diver');ok(a1.submerged,'ash does not surface diver');
        reset();const a2=spawn('diver',4,0);a2.spd=0;tick(1);
        plantAt(2,8,'cherry');tick(40);ok(a2.dying||a2.dead,'cherry affects submerged diver');ok(a2.submerged,'cherry does not surface');
        reset();const a3=spawn('diver',4,0);a3.spd=0;tick(1);
        plantAt(2,8,'doom');tick(55);ok(a3.dying||a3.dead,'doom affects submerged diver');ok(a3.submerged,'doom does not surface');
        reset();const a4=spawn('diver',4,0);a4.spd=0;tick(1);
        plantAt(2,8,'icebomb');tick(40);ok(a4.freeze>0&&a4.submerged,'icebomb affects submerged diver without surfacing');''')
    check('ice','''plantAt(1,10,'wall');const car=spawn('icecar',1,3.7);tick(80);
        ok(!G.grid[1][10]&&!plantAt(1,10,'pea')&&G.craters.some(c=>c.ice),'crush');
        plantAt(1,2,'jalapeno');tick(35);ok(!G.craters.some(c=>c.ice)&&plantAt(1,10,'pea'),'melt');
        reset();const car2=spawn('icecar',1,3);tick(3);hitZombie(car2,9999);tick(610);ok(!G.craters.length,'expiry');''')
    check('squash and threepeater','''plantAt(1,8,'squash');const group=[.4,2.04,2.06].map(x=>spawn('basic',1,x-1));for(const z of group)z.spd=0;
        tick(25);ok(group[0].dying&&group[1].dying&&!group[2].dying,'width');
        reset();plantAt(1,5,'threepeater');spawn('basic',1,14);for(let i=0;i<100&&!G.peas.length;i++)tick(1);
        ok(new Set(G.peas.map(q=>q.row)).size===3,'three lanes');''')
    assert not errors,errors[:2]
    assert t.evaluate('__pvz.R.renderer.getContext().getError()===0')
    b.close()
