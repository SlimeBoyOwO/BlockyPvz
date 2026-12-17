from pathlib import Path
from playwright.sync_api import sync_playwright

URL = Path('index.html').resolve().as_uri()


def center(page, js):
    return page.evaluate(f'''()=>{{
      const r = {js};
      return {{x: (r.x + r.w / 2) / __pvz.R.dpr, y: (r.y + r.h / 2) / __pvz.R.dpr}};
    }}''')


def view_btn(page, bid):
    return center(page, f"__pvz.UI.U.viewBtns.find(b=>b.id==='{bid}')")


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chromium', args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    # 1. Normal mode: the sandbox controls are locked.
    page.goto(URL + '#nomenu')
    page.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    page.wait_for_timeout(200)
    assert page.evaluate('__pvz.G.sandbox===false && __pvz.G.noCool===false')

    for bid in ('wave', 'sun', 'cd'):
        c = view_btn(page, bid)
        page.mouse.click(c['x'], c['y'])
        page.wait_for_timeout(80)
    r = page.evaluate('''()=>{const {G,UI}=__pvz;return {wave:G.wave,saved:G.savedSun,noCool:G.noCool,deny:UI.U.deny>0}}''')
    assert r['wave'] == 0 and r['saved'] is None and r['noCool'] is False, r
    assert r['deny'] is True, r

    chip = center(page, '__pvz.UI.U.pageRect')
    page.mouse.click(chip['x'], chip['y'])
    page.wait_for_timeout(80)
    assert page.evaluate('__pvz.G.cardPage===0 && __pvz.UI.U.pageMenu===false')
    page.keyboard.press('Tab')
    page.wait_for_timeout(80)
    assert page.evaluate('__pvz.G.cardPage===0')

    r = page.evaluate('''()=>{const {G,tryPlant}=__pvz;G.sun=1000;
      G.selected='pea';const a=tryPlant(0,0);G.selected='pea';const b=tryPlant(0,1);
      return [a,b,G.cool.pea];}''')
    assert r[0] is True and r[1] is False and r[2] > 0, r

    # 2. Menu sandbox button arms the next run.
    page.goto(URL)
    page.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    btn = page.locator('.lw-sandbox')
    assert btn.get_attribute('aria-pressed') == 'false'
    btn.click()
    page.wait_for_timeout(120)
    assert btn.get_attribute('aria-pressed') == 'true'
    assert page.evaluate('__pvz.menu.state.sandbox===true')
    page.locator('.lw-start').click()
    page.wait_for_function('__pvz.G.phase==="play"', timeout=60000)
    page.wait_for_timeout(200)
    assert page.evaluate('__pvz.G.sandbox===true && __pvz.G.noCool===false')

    # 3. No-cooldown toggle lets the same seed plant back to back.
    c = view_btn(page, 'cd')
    page.mouse.click(c['x'], c['y'])
    page.wait_for_timeout(120)
    assert page.evaluate('__pvz.G.noCool===true')
    r = page.evaluate('''()=>{const {G,tryPlant,tick}=__pvz;G.waveNext=999;G.sun=1000;
      G.selected='sun';const a=tryPlant(0,0);G.selected='sun';const b=tryPlant(0,1);
      return [a,b,G.cool.sun];}''')
    assert r[0] is True and r[1] is True and r[2] == 0, r
    page.mouse.click(c['x'], c['y'])
    page.wait_for_timeout(120)
    assert page.evaluate('__pvz.G.noCool===false')

    # 4. Infinite sun toggle.
    c = view_btn(page, 'sun')
    before = page.evaluate('__pvz.G.sun')
    page.mouse.click(c['x'], c['y'])
    page.wait_for_timeout(120)
    r = page.evaluate('()=>[__pvz.G.savedSun, __pvz.G.sun]')
    assert r[0] is not None and r[1] == 99999, r
    page.mouse.click(c['x'], c['y'])
    page.wait_for_timeout(120)
    assert page.evaluate('__pvz.G.savedSun===undefined') and page.evaluate('__pvz.G.sun') == r[0]

    # 5. Next wave button starts the next wave early.
    page.evaluate('__pvz.newGame(0); __pvz.G.waveNext=999')
    page.wait_for_timeout(120)
    assert page.evaluate('__pvz.G.sandbox===true && __pvz.G.wave===0')
    c = view_btn(page, 'wave')
    page.mouse.click(c['x'], c['y'])
    page.wait_for_timeout(150)
    assert page.evaluate('__pvz.G.wave===1'), page.evaluate('__pvz.G.wave')

    # 6. Page chip opens a picker with all seed pages; Tab still cycles.
    page.evaluate('__pvz.G.waveNext=999')
    chip = center(page, '__pvz.UI.U.pageRect')
    page.mouse.click(chip['x'], chip['y'])
    page.wait_for_timeout(150)
    assert page.evaluate('__pvz.UI.U.pageMenu===true && __pvz.UI.U.pageItems.length===8')
    item = center(page, '__pvz.UI.U.pageItems[1]')
    page.mouse.click(item['x'], item['y'])
    page.wait_for_timeout(150)
    assert page.evaluate('__pvz.G.cardPage===1 && __pvz.UI.U.pageMenu===false')
    assert page.evaluate('__pvz.UI.U.cards[0].kind==="sunshroom"')
    page.keyboard.press('Tab')
    page.wait_for_timeout(150)
    assert page.evaluate('__pvz.G.cardPage===2 && __pvz.UI.U.cards[0].kind==="sun"')

    # 7. Hash entry also enables sandbox.
    page.close()
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL + '#west&sandbox')
    page.wait_for_function('window.__pvz && __pvz.R.renderer.info.render.frame > 3')
    page.wait_for_timeout(200)
    assert page.evaluate('__pvz.G.sandbox===true && __pvz.G.cardPage===5')
    page.keyboard.press('Tab')
    page.wait_for_timeout(120)
    assert page.evaluate('__pvz.G.cardPage===6')

    assert not errors, errors
    browser.close()
    print('Sandbox mode: locked controls, menu toggle, no cooldown, infinite sun, next wave, page picker OK')
