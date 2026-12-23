"""Reapply the timeline delta in a fresh working copy. No network or Git checkout required."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

KIT = Path(__file__).resolve().parent
FILES = ('app/style.css', 'src/08_planner.js', 'src/12_ui.js')


def lf(raw):
    return raw.replace(b'\r\n', b'\n')


def prepare(core, out):
    if out.exists() or core == out or core in out.parents:
        raise SystemExit('Choose a NEW output folder outside the source tree.')
    for name in (*FILES, 'VERSION', 'build.py'):
        if not (core / name).is_file():
            raise SystemExit(f'Missing JIZURA source: {name}')
    manifest = json.loads((KIT / 'manifest.json').read_text(encoding='utf8'))
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        with zipfile.ZipFile(KIT / 'base.zip') as base:
            for name in FILES:
                dest = work / name
                dest.parent.mkdir(exist_ok=True)
                dest.write_bytes(lf(base.read(name)))
        subprocess.run(['git', '-c', 'core.autocrlf=false', 'apply', '--no-index',
                        str(KIT / 'timeline.patch')], cwd=work, check=True)
        merged = {}
        conflicts = []
        for name in FILES:
            custom = work / name
            if hashlib.sha256(lf(custom.read_bytes())).hexdigest() != manifest['sha256_lf'][name]:
                raise SystemExit(f'Patch integrity failure: {name}')
            raw = (core / name).read_bytes()
            with zipfile.ZipFile(KIT / 'base.zip') as base:
                original = lf(base.read(name))
            (work / 'original').write_bytes(original)
            (work / 'incoming').write_bytes(lf(raw))
            result = subprocess.run(['git', 'merge-file', '-p', '--diff3',
                '-L', 'NEW CORE', '-L', manifest['base'], '-L', 'TIMELINE',
                'incoming', 'original', name], cwd=work, stdout=subprocess.PIPE)
            if result.returncode:
                if not 1 <= result.returncode <= 127 or b'<<<<<<< NEW CORE' not in result.stdout:
                    raise SystemExit(f'Merge failed: {name}')
                conflicts.append(name)
            merged[name] = result.stdout.replace(b'\n', b'\r\n') if b'\r\n' in raw else result.stdout
        if not conflicts and all(lf(merged[n]) == lf((core / n).read_bytes()) for n in FILES):
            raise SystemExit('Already applied. No output created.')
        shutil.copytree(core, out, ignore=shutil.ignore_patterns('.git', '.codegraph', '__pycache__', 'node_modules'))
        for name in FILES:
            (out / name).write_bytes(merged[name])
        if conflicts:
            raise SystemExit('CONFLICT: resolve markers in the output copy before building: ' + ', '.join(conflicts))


def verify(out):
    for name in FILES:
        data = (out / name).read_bytes()
        if any(line.startswith((b'<<<<<<< ', b'>>>>>>> ', b'||||||| ')) for line in data.splitlines()):
            raise SystemExit(f'Unresolved conflict: {name}')
        if name.endswith('.js'):
            subprocess.run(['node', '--check', name], cwd=out, check=True)
    subprocess.run([sys.executable, '-X', 'utf8', 'build.py'], cwd=out, check=True)
    subprocess.run([sys.executable, '-X', 'utf8', str(KIT / 'test_timeline.py')], cwd=out, check=True)
    print('Verified:', out)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('core', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--resume', action='store_true', help='Rebuild and test a resolved copy')
    args = parser.parse_args()
    core, out = args.core.resolve(), args.output.resolve()
    if not args.resume:
        prepare(core, out)
    elif out == core or core in out.parents or not (out / 'VERSION').is_file():
        parser.error('Resume requires a separate existing JIZURA output copy')
    verify(out)
