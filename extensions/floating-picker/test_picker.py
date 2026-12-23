"""Run after build_custom.py from the project root."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    b=w.chromium.launch(channel='chrome')
    p=b.new_page()
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("localStorage.setItem('jizura.tourDone','1')")
    p.route('**/*', lambda r:r.continue_() if r.request.resource_type=='document' else r.abort())
    def bounds():
        p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
        return [p.locator(s).bounding_box() for s in ('#view','#viewport','#timeline')]
    def centered():
        r=p.locator('#cutPick').bounding_box()
        assert abs(2*r['x']+r['width']-width)<2 and abs(2*r['y']+r['height']-height)<2, r
    def check_grid():
        grid=p.locator('#cutPickGrid')
        grid.evaluate('g=>g.scrollTop=0')
        canvas=grid.locator('canvas').first
        assert canvas.evaluate('c=>Math.abs(c.clientHeight-c.clientWidth*c.height/c.width)<1 && c.clientWidth>=160')
        assert grid.evaluate('g=>g.scrollHeight>g.clientHeight')
        grid.hover()
        p.mouse.wheel(0,480)
        p.wait_for_function("document.querySelector('#cutPickGrid').scrollTop>0")
    for width,height in [(1366,768),(1920,1080)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.goto(Path('zh-hant/index.html').resolve().as_uri())
        p.click('#tlAll')
        chip='#cutInfo button[data-g="enter"]'
        p.wait_for_selector(chip)
        initial=bounds()
        p.click(chip)
        p.wait_for_selector('#cutPick')
        assert bounds()==initial,(initial,bounds())
        centered()
        check_grid()
        slider=p.locator('#pickerSize')
        rect=slider.bounding_box()
        def adjust(f):
            p.mouse.click(rect['x']+rect['width']*f,rect['y']+rect['height']/2)
            assert not slider.evaluate('el=>el===document.activeElement')
            c=p.locator('#cutPickGrid canvas').first
            assert c.evaluate('el=>Math.abs(el.clientHeight-el.clientWidth*el.height/el.width)<1')
            return c.bounding_box()['width']
        grid=p.locator('#cutPickGrid')
        def offset():
            bounds()
            return grid.evaluate('g=>g.scrollTop')
        for top in (0,480,1600):
            grid.evaluate('(g,y)=>g.scrollTop=y',top)
            for f in (.85,.4,.85,.4):
                adjust(f)
                assert offset()==top
        panel=p.locator('#cutPick')
        r=panel.bounding_box()
        grip=p.locator('.picker-grip').bounding_box()
        assert grid.bounding_box()['y']+grid.bounding_box()['height']<=grip['y']
        for inset in (4,18):
            x,y=r['x']+r['width']-9,r['y']+r['height']-inset
            p.mouse.move(x,y)
            p.mouse.down()
            for dx in (90,-180,0):
                p.mouse.move(x+dx,y+dx/3,steps=6)
                p.wait_for_timeout(550)
                assert offset()==top
                assert abs(panel.bounding_box()['width']-r['width']-dx)<2
                assert abs(panel.bounding_box()['height']-r['height']-dx/3)<2
            p.mouse.up()
            assert offset()==top
        check_grid()
        assert adjust(0.1)<adjust(0.85)
        saved=slider.input_value()
        assert bounds()==initial
        p.fill('#cutPickFilter','blur')
        p.wait_for_selector('#cutPickGrid canvas[data-k="blur"]')
        p.fill('#cutPickFilter','')
        p.click('#cutInfo button[data-g="exit"]')
        assert bounds()==initial
        h=p.locator('.cut-pick-h').bounding_box()
        x,y=h['x']+5,h['y']+10
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x-120,y+25,steps=5)
        p.mouse.up()
        assert abs(p.locator('.cut-pick-h').bounding_box()['x']-h['x']+120)<2
        assert bounds()==initial
        p.keyboard.press('Escape')
        assert p.is_hidden('#cutPick') and p.is_visible('#tlClear')
        assert bounds()==initial
        p.click(chip)
        centered()
        assert slider.input_value()==saved
        p.click('#cutPickClose')
        assert p.is_hidden('#cutPick') and bounds()==initial
        p.click(chip)
        p.mouse.click(15,15)
        assert p.is_hidden('#cutPick')
        print('PASS',width,height,initial)
    p.add_init_script('''{const k='jizura.project.v1', P=JSON.parse(localStorage.getItem(k));
        P.aspect='9:16'; localStorage.setItem(k,JSON.stringify(P));}''')
    p.reload()
    p.click('#tlAll')
    p.click(chip)
    assert slider.input_value()==saved
    c=p.locator('#cutPickGrid canvas').first
    assert c.evaluate('el=>Math.abs(el.clientHeight/el.clientWidth-16/9)<0.015')
    print('PASS portrait and saved size')
    assert not errors,errors
    b.close()
