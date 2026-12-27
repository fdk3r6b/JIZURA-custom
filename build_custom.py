"""Build in isolation, then publish only the generated pages."""
from pathlib import Path
import json
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parent
plugins = sorted(p.parent for p in (root / 'extensions').glob('*/editor.js'))
hook = '  bind(); initVolume(); syncUI(); syncLoopBtn(); replan();'

with tempfile.TemporaryDirectory() as temp:
    work = Path(temp)
    for name in ('VERSION', 'build.py'):
        shutil.copy2(root / name, work / name)
    for name in ('app', 'src', 'vendor'):
        shutil.copytree(root / name, work / name, ignore=shutil.ignore_patterns('__pycache__'))
    subprocess.run([sys.executable, '-X', 'utf8', 'build.py'], cwd=work, check=True)
    scripts, styles, hooks = [], [], []
    for plugin in plugins:
        subprocess.run(['node', '--check', str(plugin / 'editor.js')], check=True)
        scripts.append((plugin / 'editor.js').read_text(encoding='utf-8-sig'))
        styles.append((plugin / 'editor.css').read_text(encoding='utf-8-sig'))
        config = plugin / 'hooks.json'
        if config.exists():
            hooks.extend(json.loads(config.read_text(encoding='utf-8-sig')))
    js, css = '\n'.join(scripts), '\n'.join(styles)
    pages = [work / 'index.html', *work.glob('*/index.html')]
    for page in pages:
        html = page.read_text(encoding='utf8')
        required = [hook, '</style>', 'const edSnap =', 'function replan()', 'function syncOut()', 'function drawCenterGuide(ctx, k)', 'id="lyrics"', 'id="eCenter"', 'id="outCenter"', 'function flushSave()']
        for anchor in required:
            if html.count(anchor) != 1:
                raise SystemExit(f'Incompatible build {page.name}: {anchor}')
        for item in hooks:
            anchor = item.get('before') or item['replace']
            if html.count(anchor) != 1:
                raise SystemExit(f'Incompatible extension hook in {page}: {anchor}')
            if 'until' in item:
                end = item['until']
                start_at = html.index(anchor)
                if html.count(end) != 1 or html.index(end) <= start_at:
                    raise SystemExit(f'Incompatible extension range in {page}: {end}')
                html = html[:start_at] + item['code'] + html[html.index(end):]
                continue
            html = html.replace(anchor, item['code'] + ('\n' + anchor if 'before' in item else ''))
        html = html.replace(hook, hook + '\n' + js).replace('</style>', css + '\n</style>')
        page.write_text(html, encoding='utf8')
    for page in pages:
        dest = root / page.relative_to(work)
        dest.parent.mkdir(exist_ok=True)
        shutil.copyfile(page, dest)
    print('Enabled:', ', '.join(p.name for p in plugins), 'in', len(pages), 'editions')
