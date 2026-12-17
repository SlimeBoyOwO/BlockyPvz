"""Run against the built offline game with Python Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 1440, 'height': 810})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto((Path(__file__).resolve().parents[1] / 'index.html').as_uri() + '#nomenu')
    page.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame>3')
    def check(js):
        return page.evaluate('()=>{const {G,LEVELS,newGame,spawnZombie,spawnSun,tick,killAll,throwBone,view}=__pvz;' + js + '}')
    result = check('''
        const day=LEVELS[0], types=new Set();
        for(let w=1;w<=10;w++) {
            if(day.intro(w)) types.add(day.intro(w));
            for(let i=0;i<1000;i++) types.add(day.roster(w,()=>i/1000));
        }
        newGame(2);const dog=spawnZombie(4,{type:'dog',x:13});
        let far=0;
        for(let i=0;i<500;i++) {if(throwBone(dog).col>=12) far++; G.bones.pop()}
        return [[...types].sort(),far];
    ''')
    print('Day, far throws / 500', result)
    assert result[0] == ['basic','bucket','cone','pole','torch'] and result[1] > 330
    page.keyboard.press('1')
    check('newGame(0)')
    page.keyboard.press('1')
    page.mouse.click(735,414)
    assert check('return G.plants.length') == 1
    assert check('''
        for (const r of [0,5,9]) {
            newGame(1); const lead=spawnZombie(r,{type:'dancer',x:10});
            const crew=()=>G.zombies.filter(b=>b.formation?.leader===lead&&!b.dying);
            tick(150);
            if(crew().length!==4 || crew().some(b=>b.row<0||b.row>=10||Math.abs(b.x-lead.x-[-2,2,0,0][b.formation.slot])>.12)) throw Error('formation');
            __pvz.hitZombie(crew()[0],10000);tick(150);
            if(crew().length!==4) throw Error('refill');
            __pvz.hitZombie(lead,10000);tick(30);
            if(crew().length) throw Error('release');
        } return true;
    ''')
    assert check('''
        newGame(2);const ra=spawnZombie(4,{type:'ra',x:4}),start=G.sun;
        ra.sumCd=0; const sun=spawnSun(-5,1,-1,false,75);tick(12);
        if(!(sun.x>-5 && sun.x<0 && sun.pulledBy===ra)) throw Error('sun movement');
        tick(65); if(ra.stolenSun!==75 || G.sun!==start) throw Error('absorption');
        __pvz.hitZombie(ra,10000);tick(2); if(G.sun!==start+75) throw Error('refund');
        const king=spawnZombie(5,{type:'pharaoh',x:4});tick(1);
        if(!view.zombie(king).armorGroup.visible) throw Error('shell');
        __pvz.hitZombie(king,1600);tick(2);
        return !view.zombie(king).armorGroup.visible && king.hp===650;
    ''')
    print('Formation, theft, refund and armor OK')
    assert check('''
        const {plantAt}=__pvz;
        newGame(3);
        if(plantAt(0,3,'kelp')||!plantAt(4,3,'kelp')) throw Error('kelp placement');
        const target=spawnZombie(4,{type:'bucket',x:-9}); tick(2);
        if(!target.dying||G.grid[4][3]) throw Error('kelp adjacent tile');
        newGame(3);plantAt(4,3,'kelp');const far=spawnZombie(4,{type:'bucket',x:-4});tick(2);
        if(far.dying||!G.grid[4][3]) throw Error('kelp out of range');
        const a=spawnZombie(2,{x:-10}),b=spawnZombie(2,{type:'football',x:16}),c=spawnZombie(3,{x:4});
        plantAt(2,7,'jalapeno');tick(34);
        if(!a.dying||!b.dying||c.dying||G.grid[2][7]) throw Error('jalapeno');
        newGame(3);plantAt(1,3,'pea');plantAt(1,4,'torchwood');plantAt(1,5,'torchwood');
        const x=spawnZombie(1,{x:1}),y=spawnZombie(1,{x:1.7});x.spd=y.spd=0;
        for(let i=0;i<180 && x.hp===x.maxHp;i++) tick(1);
        if(x.maxHp-x.hp!==40 || y.maxHp-y.hp!==20) throw Error('fire damage '+[x.maxHp-x.hp,y.maxHp-y.hp]);
        return __pvz.R.renderer.getContext().getError()===0;
    ''')
    print('Kelp, jalapeno, fire peas and WebGL OK')
    assert not errors, errors[:2]
    browser.close()
