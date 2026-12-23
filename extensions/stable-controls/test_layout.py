"""Check the stage geometry as the active cut and edit state change."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser=w.chromium.launch(channel='chrome')
    page=browser.new_page()
    page.set_default_timeout(3000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("localStorage.setItem('jizura.tourDone','1')")
    page.route('**/*',lambda r:r.continue_() if r.request.resource_type=='document' else r.abort())
    def box(selectors):
        return page.evaluate("""async s=>{
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
          return s.map(q=>{ const el=document.querySelector(q),r=el.getBoundingClientRect();
          return [r.x,r.y,r.width,r.height]; });
        }""",selectors)
    stage=['#view','#viewport','#timeline','.tl-bar','.rate-slot','#cutInfo']
    controls=['#motionGroup','#motionBar input[type=range]','#motionRate','#motionBar button']
    for lang,width,height in [('zh-hant',1366,768),('zh-hant',1920,1080),('en',1280,720)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.goto(Path(lang,'index.html').resolve().as_uri())
        page.wait_for_selector('#timeline')
        initial=box(stage)
        page.click('#tlAll')
        assert box(stage)==initial
        buttons=box(['#cutInfo button[data-g="enter"]','#cutInfo button[data-g="cam"]'])
        base=box(controls)
        for group in ('enter','hold','exit','layout','trans','fx'):
            page.select_option('#motionGroup',group)
            assert box(stage)==initial
            assert box(controls)==base,(group,base,box(controls))
        page.click('#tlClear')
        page.click('#modePro')
        assert box(stage)==initial
        for position in (0,1500,4500,7100,9999):
            page.eval_on_selector('#scrub',"""(s,n)=>{s.value=n; s.dispatchEvent(new Event('input'));s.dispatchEvent(new Event('change'))}""",position)
            assert box(stage)==initial,(position,initial,box(stage))
            if page.locator('#cutInfo button[data-g="enter"]').count():
                assert box(['#cutInfo button[data-g="enter"]','#cutInfo button[data-g="cam"]'])==buttons
        print('PASS',lang,width,initial[2])
    assert not errors,errors
    browser.close()
