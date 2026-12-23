"""Run from the built project root. Browser data lives only in temporary contexts."""
from pathlib import Path
from playwright.sync_api import sync_playwright

def select(p):
    ev = p.evaluate

    p.set_default_timeout(5000)
    ev('test.S.project.overrides={0:{cuts:2},2:{cuts:2}};test.replan()')

    def data():
        return ev('test.S.plan.cuts.filter(c=>c.line>=0&&!test.J.LAYOUTS[c.layout].special).map(c=>[c.line,c.enter,c.exit,c.hold,c.layout,c.cam,c.bg])')

    def clicktime(t):
        p.evaluate('() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))')
        r = p.locator('#timeline').bounding_box()
        p.mouse.click(r['x'] + r['width'] * t / ev('test.S.plan.duration'), r['y'] + 39)
    p.keyboard.press('Control+a')
    assert ev('test.S.selLines.size') == 3
    p.keyboard.press('Escape')
    assert ev('test.S.selLines.size') == 0
    before = data()


    def check(t, expected, key=None):
        if key:
            p.keyboard.down(key)
        clicktime(t)
        if key:
            p.keyboard.up(key)
        a = ev('[...test.S.selLines].sort()')

        assert a == expected, (t, key, expected, a)
    assert p.locator('#tlSelect').count() == 0
    check(1, [0])
    check(5, [1])
    check(5, [1])
    check(1, [0])
    check(9, [0, 2], 'Control')
    check(1, [2], 'Control')
    check(9, [0, 1, 2], 'Shift')
    check(5, [0, 1], 'Shift')
    check(9, [2])
    check(1, [0, 1, 2], 'Shift')
    check(1, [0])
    check(9, [0, 2], 'Control')

    def pick(g, key):
        p.click('#cutInfo button[data-g="' + g + '"]')
        p.locator('#cutPickGrid canvas[data-k="' + key + '"]').first.click()

        p.wait_for_timeout(100)
    pick('enter', 'blur')
    pick('exit', 'blur')
    pick('hold', 'still')
    pick('layout', 'center')
    after = data()
    assert all((c[1:5] == ['blur', 'blur', 'still', 'center'] for c in after if c[0] != 1))
    assert [c for c in after if c[0] == 1] == [c for c in before if c[0] == 1]
    ev('test.histGo(-1)')
    assert data() != after
    ev('test.histGo(1)')
    assert data() == after
    if p.is_visible('#cutPick.floating-picker'):
        p.keyboard.press('Escape')
        assert ev('test.S.selLines.size') == 2
    p.click('#tlClear')
    assert not ev('test.S.selLines.size')
    p.click('#modePro')
    clicktime(5)
    pick('enter', 'blur')
    assert data()[2][1] == 'blur'
    p.reload()
    assert data()[0][1] == 'blur'

def push(p):
    ev = p.evaluate

    def state():
        return ev('()=>test.S.plan.lines.map(l=>[l.start,l.visEnd])')

    def drag(start, to, y):
        p.evaluate('() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))')
        r = p.locator('#timeline').bounding_box()
        d = ev('test.S.plan.duration')

        def move(t):
            p.mouse.move(r['x'] + r['width'] * t / d, r['y'] + y)
        move(start)
        p.keyboard.down('Shift')
        p.mouse.down()
        for t in to:
            move(t)
            p.wait_for_timeout(75)
            assert ev('test.S.t') == 6.25
        p.mouse.up()
        p.keyboard.up('Shift')

        assert ev('test.S.t') == 6.25
    ev('test.S.t=6.25')
    initial = state()
    drag(4, [5.6, 4.8], 71)
    assert state()[0][1] == state()[1][0] and abs(state()[1][0] - 4.8) < 0.03 and (state()[1][1] == initial[1][1]) and (state()[2] == initial[2])
    drag(state()[1][0], [3.2], 4)
    assert abs(state()[0][1] - 3.2) < 0.03 and state()[0][1] == state()[1][0] and (state()[1][1] == initial[1][1])
    drag(state()[0][1], [4.2, 2.2], 71)
    assert abs(state()[1][0] - 3.2) < 0.03
    drag(state()[1][1], [9.6], 71)
    assert abs(state()[2][0] - 9.3) < 0.03 and abs(state()[2][1] - initial[2][1]) < 0.001
    ev('test.edGo(-1)')
    assert state()[2] == initial[2]
    ev('test.S.project.overrides={1:{cuts:2}};test.replan()')
    at = ev('test.S.plan.cuts.filter(c=>c.line==1&&c.utext!=null)[1].start')
    drag(at, [at + 0.3], 39)
    assert abs(ev('test.S.plan.cuts.filter(c=>c.line==1&&c.utext!=null)[1].start') - at - 0.3) < 0.03

def insert(p):
    ev = p.evaluate

    def state():
        return ev('()=>test.S.plan.lines.map(l=>[l.start,l.visEnd])')

    def add_line(t, cancel=False):
        p.evaluate('() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))')
        r = p.locator('#timeline').bounding_box()
        p.mouse.dblclick(r['x'] + r['width'] * t / ev('test.S.plan.duration'), r['y'] + 39)
        f = p.locator('dialog[open] input')
        f.fill('插入一句', timeout=1800)
        p.keyboard.press('Escape' if cancel else 'Enter')

    ev('Object.assign(test.S.project,{overrides:{1:{seed:123}},exportRange:{from:1,to:2}});test.S.project.timing.lineEnds={1:6.2};test.replan()')
    before = state()
    add_line(2, True)
    assert state() == before
    add_line(2)
    after = state()
    assert after[2:] == before[1:] and abs(after[1][0] - 2) < 0.03
    assert ev('test.S.project.overrides[2].seed===123 && test.S.project.exportRange.from===2')
    ev('test.edGo(-1)')
    assert state() == before
    ev('test.edGo(1)')
    assert state() == after
    p.reload()
    assert state() == after
    for raw in ['[00:01][00:08]A\n[00:04]B', 'A\nB\nC', '']:
        ev('raw=>{const {S,J,replan}=test;S.project=J.defaultProject();S.project.lyrics=raw;S.project.typeset=true;replan()}', raw)
        before = state()

        t = (before[0][0] + before[1][0]) / 2 if before else 0.8
        add_line(t)
        assert state()[2:] == before[1:] and len(state()) == len(before) + 1

    ev("()=>{let {S,replan}=test;S.project.typeset=false;S.project.lyrics='[00:02]One\\n[00:04]Two';S.project.timing.lineTimes={};S.project.timing.lastDur=1;replan()}")
    before = state()
    add_line(0.7)
    assert state()[1:] == before
    before = state()
    add_line(5.3)
    assert state()[:-1] == before
    before = state()
    r = p.locator('#timeline').bounding_box()
    p.mouse.dblclick(r['x'] + r['width'] * 3.9 / ev('test.S.plan.duration'), r['y'] + 39)
    assert state() == before and (not p.locator('dialog[open] input').count())


def main():
    html = Path('zh-hant/index.html').read_text(encoding='utf8')
    marker = 'const TL = {'
    assert html.count(marker) == 1, 'Update the in-memory editor hook for this upstream version'
    html = html.replace(marker, 'window.test={S,J,replan,edGo,histGo}; ' + marker)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', args=['--disable-gpu'])
        for case in (select, push, insert):
            page = browser.new_page(viewport={'width': 1440, 'height': 960})
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            page.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
                       if r.request.resource_type == 'document' else r.abort())
            page.add_init_script("localStorage.setItem('jizura.tourDone','1')")
            page.goto('http://localhost/test')
            page.evaluate("()=>{let {S,replan}=test;S.project.lyrics='One\\nTwo\\nThree';S.project.timing.lineTimes={0:0.5,1:4,2:8};replan()}")
            case(page)
            assert not errors, errors
            page.close()
            print('PASS', case.__name__)
        browser.close()


if __name__ == '__main__':
    main()
