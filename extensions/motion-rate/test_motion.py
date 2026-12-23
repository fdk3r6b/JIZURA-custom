"""Run from the built project root with Playwright and Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser=w.chromium.launch(channel='chrome',args=['--disable-gpu'])
    p=browser.new_page(viewport={'width':1440,'height':960})
    p.set_default_timeout(3500)
    html=Path('zh-hant/index.html').read_text(encoding='utf8').replace(
        'const TL = {','window.test={J,S,replan,histGo,toggleLineLock}; const TL = {')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
    p.add_init_script("localStorage.setItem('jizura.tourDone','1')")
    p.goto('http://localhost/test')
    ev=p.evaluate
    ev("""()=>{const {S,replan}=test; Object.assign(S.project,{lyrics:'月光\\n星辰',centerFree:true,seed:1234});
      S.project.timing.lineTimes={0:0.5,1:5};S.project.timing.lastDur=4;
      for(let i=0;i<2;i++)S.project.overrides[i]={cuts:1,cutTech:{0:{layout:'center',enter:'blur',exit:'blur',hold:'still',trans:'none',cam:'push',fx:'block'}}};
      S.t=1;replan()}""")
    def state():
        return ev('test.S.plan.cuts.filter(c=>c.utext!=null).map(c=>[c.start,c.end,c.inDur,c.outDur,c.companion.start,c.companion.inDur])')
    def change(group,value,field='#motionRate'):
        p.select_option('#motionGroup',group)
        p.fill(field,str(value))
        ev('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
        assert float(p.input_value(field)) == value
        p.press(field,'Enter')

    ev('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
    slider = p.locator('#motionBar input[type=range]')
    rect = slider.bounding_box()
    y = rect['y'] + rect['height'] / 2
    for fraction in (0.65, 1.2):
        p.mouse.move(rect['x'] + rect['width'] * 0.3, y)
        p.mouse.down()
        p.mouse.move(rect['x'] + rect['width'] * fraction, y, steps=4)
        p.mouse.up()
        assert not slider.evaluate('el => document.activeElement === el')
        assert ev('test.S.plan.cuts.find(c=>c.utext!=null).motion.all') > 1
        p.keyboard.press('Space')
        assert ev('test.S.playing')
        p.keyboard.press('Space')
        assert not ev('test.S.playing')
    p.click('#motionBar button')
    print('PASS slider focus and Space playback')
    before=state()

    change('enter',0.5)
    assert state()[0][2]==2*before[0][2] and state()[1]==before[1],state()
    assert state()[0][4]==before[0][0] and state()[0][5]==state()[0][2]
    change('exit',1.2,'#motionSeconds')
    assert state()[0][3]==1.2,state()
    ev('test.histGo(-1)')
    assert state()[0][3]==before[0][3]
    ev('test.histGo(1)')
    p.click('#tlAll')
    change('all',0.5)
    for i,c in enumerate(state()):
        assert c[:2]==before[i][:2] and c[2]==2*before[i][2] and c[3]==2*before[i][3],state()
    assert ev('test.S.plan.events.filter(e=>e.type==="block").every(e=>e.motionRate===0.5)')
    change('hold',0.25)
    assert ev('test.S.plan.cuts.filter(c=>c.utext!=null).every(c=>c.motion.hold===0.25)')
    p.click('#motionBar button')
    assert ev('test.S.plan.cuts.filter(c=>c.utext!=null).every(c=>!c.motion.hold)')
    expected=state()
    p.reload()
    assert expected==state(),state()
    ev('test.toggleLineLock(0)')
    assert expected==state(),state()
    ev('test.toggleLineLock(0)')
    assert expected==state(),state()
    video=ev("""async()=>{const {J,S}=test;
        const result=await J.exportMP4({plan:S.plan,project:{...S.project,res:720},range:{t0:0.5,t1:2}});
        const v=document.createElement('video');
        const loaded=new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=()=>fail(Error('decode failed'))});
        v.src=URL.createObjectURL(result.blob);
        await loaded;URL.revokeObjectURL(v.src);
        return [result.codec,v.videoWidth,v.videoHeight,v.duration];
    }""")
    print('MP4',video)
    assert abs(video[3]-1.5)<0.06
    assert not errors,errors
    print('PASS speed + seconds + multi + history + reload + lock')
    browser.close()


