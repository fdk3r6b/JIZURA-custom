"""Run from the project root after python build_custom.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    page = browser.new_page(viewport={'width': 1440, 'height': 950})
    page.set_default_timeout(3500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("localStorage.setItem('jizura.tourDone','1')")
    page.route('**/*', lambda route: route.abort() if route.request.resource_type != 'document' else route.continue_())
    page.goto((Path('zh-hant/index.html').resolve()).as_uri())
    text = page.locator('#lyrics')
    raw = '[ti:春，雨]\n[00:01.00]春，雨，春\n[00:07.00]夏天'
    text.fill(raw)
    page.evaluate("document.getElementById('lyrics').setSelectionRange(0,0)")

    def search(query):
        page.click('#lyricFindOpen')
        page.fill('#frQuery', query)

    search('春')
    assert page.inner_text('#lyricFind output') == '1 / 2'
    page.click('#frNext')
    page.fill('#frValue', '花')
    page.click('#frOne')
    assert text.input_value() == raw.replace('雨，春','雨，花')
    page.click('#btnUndoEdit')
    assert text.input_value() == raw
    search('00')
    assert page.is_disabled('#frAll')
    page.click('#frCancel')
    search('春')
    page.fill('#frValue', '$&')
    page.click('#frAll')
    assert text.input_value().count('$&') == 2
    page.click('#btnUndoEdit')
    search('，')
    page.check('#frBreak')
    assert page.locator('#lyricFind pre').last.text_content() == '[00:01.00]春\n雨，春'
    page.click('#frAll')
    expected = raw.replace('春，雨，春','春\n雨\n春')
    assert text.input_value() == expected
    get_project = "()=>JSON.parse(localStorage.getItem('jizura.project.v1'))"
    project = page.evaluate(get_project)
    assert len(project['timing']['lineTimes']) >= 2
    page.click('#btnUndoEdit')
    assert text.input_value() == raw
    page.keyboard.press('Control+y')
    assert text.input_value() == expected
    page.reload()
    assert text.input_value() == expected
    text.fill('[00:01][00:09]甲。乙\n[00:05]下一句')
    search('。')
    page.check('#frBreak')
    page.click('#frAll')
    assert text.input_value() == '[00:01]甲\n乙\n[00:09]甲\n乙\n[00:05]下一句'
    # Verify that subsequent manual markers and style overrides move with their text.
    page.add_init_script("""(() => {
      const P = JSON.parse(localStorage.getItem('jizura.project.v1'));
      P.lyrics = 'A,B\\nC'; P.timing.lineTimes = {0:1,1:6}; P.timing.lineEnds = {0:5};
      P.overrides = {1:{seed:42}}; P.exportRange = {from:1,to:1};
      localStorage.setItem('jizura.project.v1',JSON.stringify(P));
    })()""")
    page.reload()
    page.click('#tlAll')
    search(',')
    page.check('#frBreak')
    page.click('#frAll')
    project = page.evaluate(get_project)
    assert project['timing']['lineTimes'] == {'0':1,'1':3,'2':6}
    assert project['timing']['lineEnds'] == {'1':5}
    assert project['overrides']['2']['seed'] == 42
    assert project['exportRange'] == {'from':2,'to':2}
    assert '3' in page.inner_text('#tlSelectionCount')
    page.click('#btnUndoEdit')
    assert page.evaluate(get_project)['overrides']['1']['seed'] == 42
    assert not errors, errors
    print('PASS replace / newline / LRC / undo / redo / reload')
    browser.close()

