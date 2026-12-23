"""Run from the project root after build_custom.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    p = browser.new_page(viewport={'width':1440, 'height':960})
    p.set_default_timeout(3000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    hook = 'const TL = {'
    html = Path('zh-hant/index.html').read_text(encoding='utf8').replace(
        hook, 'window.test={S,J,edGo,replan,histGo,lyricLineCuts,cutGroupVal,get CHIP_GROUPS(){return CHIP_GROUPS}};'+hook)
    p.route('**/*', lambda r: r.fulfill(body=html,content_type='text/html')
            if r.request.resource_type=='document' else r.abort())
    p.add_init_script("localStorage.setItem('jizura.tourDone','1')")
    p.goto('http://localhost/test')
    ev = p.evaluate
    ev("""()=>{const {S,replan}=test;S.project.lyrics='A\\nB\\nC\\nD';
        S.project.timing.lineTimes={0:0.5,1:3,2:6,3:9};
        S.project.overrides={0:{cuts:1},1:{cuts:1},2:{cuts:1},3:{cuts:1}};
        S.t=7;replan()}""")
    def selected():
        return ev('[...test.S.selLines].sort()')
    def styles():
        return ev("""test.S.plan.lines.map(l=>test.lyricLineCuts(l.index).map(
            c=>test.CHIP_GROUPS.map(([g])=>test.cutGroupVal(c,g))))""")
    def point(t):
        ev('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
        r=p.locator('#timeline').bounding_box()
        return (r['x']+r['width']*t/ev('test.S.plan.duration'),r['y']+39)
    def drag(a,b,ctrl=False,cancel=False):
        if ctrl: p.keyboard.down('Control')
        p.mouse.move(*point(a))
        p.mouse.down()
        x,y=point(b)
        p.mouse.move(x,y+9,steps=5)
        assert p.is_visible('#trackMarquee')
        if cancel: p.keyboard.press('Escape')
        p.mouse.up()
        if ctrl: p.keyboard.up('Control')
        assert not p.is_visible('#trackMarquee')
        assert ev('test.S.t')==7
    def menu(t):
        p.mouse.click(*point(t),button='right')
        p.wait_for_selector('#styleMenu')
    def row(i):
        p.locator('#lineList .ln .txt').filter(has_text=i).first.click(button='right')
        p.wait_for_selector('#styleMenu')
    copy = '#styleMenu button:first-of-type'
    paste = '#styleMenu button:last-of-type'
    before=styles()
    timing=ev('test.S.project.timing')
    menu(1)
    assert p.is_disabled(paste)
    p.click(copy)
    drag(4,7)
    assert selected()==[1,2]
    drag(9.5,10,True)
    assert selected()==[1,2,3]
    drag(7,4,False,True)
    assert selected()==[1,2,3]
    drag(7,4)
    assert selected()==[1,2]
    row('B')
    p.click(paste)
    after=styles()
    assert after[1]==after[2]==before[0]
    assert after[3]==before[3] and after[0]==before[0]
    assert ev('test.S.project.timing')==timing
    assert ev('test.S.t')==7
    ev('test.histGo(-1)')
    assert styles()==before
    ev('test.histGo(1)')
    assert styles()==after
    row('D')
    p.click(copy)
    p.keyboard.press('Escape')
    menu(4)
    p.click(paste)
    assert styles()[1]==before[3]
    assert ev('test.S.project.lyrics')=='A\nB\nC\nD'
    p.reload()
    assert styles()[1]==before[3]
    ev('''()=>{const {S,replan}=test;S.project.lyrics='Alpha Fox\\nBravo Red\\nC\\nD';S.project.overrides={
        0:{cuts:2},1:{cuts:2},2:{cuts:1,lock:true},3:{cuts:1}};S.t=7;replan()}''')
    before=styles()
    assert len(before[0])==2, before
    row('Alpha Fox')
    p.click(copy)
    drag(3.3,7)
    menu(7)
    p.click(paste)
    assert styles()[1]==before[0] and styles()[2]==before[2], (before,styles())
    p.keyboard.press('Escape')
    row('C')
    assert p.is_disabled(paste)
    p.keyboard.press('Escape')
    assert not p.is_visible('#styleMenu')
    assert not errors, errors
    print('PASS marquee, Ctrl, cancel, menu, paste, undo, redo, reload')
    browser.close()


