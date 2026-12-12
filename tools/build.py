#!/usr/bin/env python3
"""Build studio.html from the archived JS sources.

The game itself is built with `npm run build` (Vite + TypeScript) and the
single-file output is copied to index.html by tools/publish.mjs.
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEGACY = os.path.join(ROOT, 'legacy', 'src')


def three_classic():
    src = open(os.path.join(ROOT, 'vendor', 'three.module.min.js'), encoding='utf-8').read()
    i = src.rfind('export{')
    j = src.rfind('}')
    body, names = src[:i], src[i + 7:j]
    pairs = []
    for item in names.split(','):
        item = item.strip()
        if not item:
            continue
        if ' as ' in item:
            local, public = item.split(' as ')
            pairs.append('%s:%s' % (public.strip(), local.strip()))
        else:
            pairs.append('%s:%s' % (item, item))
    out = 'var THREE=(function(){' + body + '\nreturn {' + ','.join(pairs) + '};})();'
    assert '</script' not in out
    return out


def studio():
    shell = open(os.path.join(ROOT, 'studio', 'shell.html'), encoding='utf-8').read()
    data = open(os.path.join(LEGACY, '35-mcdata.js'), encoding='utf-8').read()
    build = open(os.path.join(LEGACY, '38-mcbuild.js'), encoding='utf-8').read()
    app = open(os.path.join(ROOT, 'studio', 'app.js'), encoding='utf-8').read()
    for chunk in (data, build, app):
        assert '</script' not in chunk
    html = shell.replace('/*__THREE__*/', three_classic())
    html = html.replace('/*__DATA__*/', data).replace('/*__BUILDER__*/', build).replace('/*__APP__*/', app)
    return html


def main():
    stu = studio()
    with open(os.path.join(ROOT, 'studio.html'), 'w', encoding='utf-8') as f:
        f.write(stu)
    print('built %d bytes -> studio.html' % len(stu))
    print('game: run `npm run build` (writes index.html)')


if __name__ == '__main__':
    main()
