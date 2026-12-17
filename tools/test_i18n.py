from pathlib import Path
from playwright.sync_api import sync_playwright

URL = Path('index.html').resolve().as_uri()

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    ctx.add_init_script("""
      window.__drawn=[];
      const p=CanvasRenderingContext2D.prototype, f=p.fillText;
      p.fillText=function(s,...a){
        window.__drawn.push(String(s));
        if(window.__drawn.length>6000) window.__drawn.splice(0,3000);
        return f.call(this,s,...a);
      };
    """)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    page.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')

    # 1. Fresh profile defaults to Chinese.
    assert page.evaluate('__pvz.lang.get()') == 'zh'
    assert page.evaluate('document.documentElement.lang') == 'zh-CN'
    txt = page.locator('.lw-menu').inner_text()
    for s in ['图鉴', '进入草坪', '草坪在等待', '任务简报', '最佳纪录']:
        assert s in txt, s

    # 2. Menu language button switches to English and persists across reload.
    page.locator('.lw-lang').click()
    page.wait_for_timeout(150)
    assert page.evaluate('__pvz.lang.get()') == 'en'
    txt = page.locator('.lw-menu').inner_text()
    for s in ['ALMANAC', 'ENTER THE LAWN', 'THE LAWN AWAITS', 'BRIEFING']:
        assert s in txt, s
    page.reload()
    page.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    assert page.evaluate('__pvz.lang.get()') == 'en'
    assert page.evaluate('document.documentElement.lang') == 'en'

    # 3. Almanac: English, then switch to Chinese in place and check zombies.
    page.locator('.lw-almanac-btn').click()
    page.wait_for_timeout(300)
    al = page.locator('.al-root').inner_text()
    assert 'PEASHOOTER' in al and 'ALMANAC' in al
    page.locator('.al-side-foot button').first.click()
    page.wait_for_timeout(150)
    assert page.evaluate('__pvz.lang.get()') == 'zh'
    page.wait_for_timeout(150)
    al = page.locator('.al-root').inner_text()
    for s in ['豌豆射手', '图鉴', '简介', '阳光消耗', '回旋镖']:
        assert s in al, s
    page.locator('.al-tabs button').nth(1).click()
    page.wait_for_timeout(150)
    al = page.locator('.al-root').inner_text()
    for s in ['普通僵尸', '克制植物', '难度系数', '路障僵尸']:
        assert s in al, s
    page.locator('.al-side-foot button').nth(1).click()
    page.wait_for_timeout(150)
    assert not page.locator('.al-root').count()

    # 4. Chinese countdown and wave banners.
    page.evaluate('window.__drawn.length=0')
    page.locator('.lw-start').click()
    page.wait_for_function('__pvz.G.phase==="play"', timeout=60000)
    drawn = page.evaluate('window.__drawn')
    for s in ['准备', '安放', '种植！']:
        assert s in drawn, s
    r = page.evaluate('''()=>{
      const {G,newGame,tick,UI}=__pvz;
      const ok=(v,s)=>{if(!v)throw Error(s)};
      newGame(0); G.waveNext=0; tick(1);
      ok(UI.U.msg.text==='第 1 波','wave 1 '+UI.U.msg.text);
      G.wave=4; G.waveNext=0; tick(1); G.queue.length=0;
      ok(UI.U.msg.text==='一大波僵尸正在接近！','huge '+UI.U.msg.text);
      G.wave=9; G.waveNext=0; tick(1);
      ok(UI.U.msg.text==='最后一波！','final '+UI.U.msg.text);
      G.difficulty='hard'; newGame(0); G.wave=7; G.waveNext=0; tick(1);
      ok(UI.U.msg.text==='僵尸运动会！','special '+UI.U.msg.text);
      return UI.U.msg.text;
    }''')
    assert r == '僵尸运动会！'

    # 5. HUD language button toggles at runtime and re-lays out the HUD.
    rect = page.evaluate('''()=>{const U=__pvz.UI.U,b=U.viewBtns.find(b=>b.id==='lang');return {x:(b.x+b.w/2)/__pvz.R.dpr,y:(b.y+b.h/2)/__pvz.R.dpr};}''')
    page.mouse.click(rect['x'], rect['y'])
    page.wait_for_timeout(150)
    assert page.evaluate('__pvz.lang.get()') == 'en'
    r = page.evaluate('''()=>{
      const {G,newGame,tick,UI}=__pvz;
      const ok=(v,s)=>{if(!v)throw Error(s)};
      newGame(0); G.waveNext=0; tick(1);
      ok(UI.U.msg.text==='WAVE 1','en wave 1 '+UI.U.msg.text);
      return UI.U.msg.text;
    }''')
    assert r == 'WAVE 1'
    page.mouse.click(rect['x'], rect['y'])
    page.wait_for_timeout(150)
    assert page.evaluate('__pvz.lang.get()') == 'zh'

    # 6. Paused overlay and card tooltip draw Chinese text with the system font.
    page.evaluate('window.__drawn.length=0; __pvz.G.paused=true')
    page.wait_for_timeout(250)
    drawn = page.evaluate('window.__drawn')
    for s in ['暂停', '继续', '暂停时也能种植']:
        assert s in drawn, (s, drawn[-20:])
    page.evaluate('__pvz.G.paused=false; window.__drawn.length=0')
    card = page.evaluate('''()=>{const U=__pvz.UI.U,c=U.cards[1];return {x:(c.x+c.w/2)/__pvz.R.dpr,y:(c.y+c.h/2)/__pvz.R.dpr};}''')
    page.mouse.move(card['x'], card['y'])
    page.evaluate('__pvz.tick(1)')
    page.wait_for_timeout(250)
    drawn = page.evaluate('window.__drawn')
    assert '阳光' in drawn and any(n in drawn for n in ['坚果墙', '向日葵', '回旋镖', '打嗝豆', '裂隙豆荚']), drawn[-40:]

    assert not errors, errors
    browser.close()
    print('i18n default, toggle, persistence, almanac, banners, HUD and tooltips OK')
