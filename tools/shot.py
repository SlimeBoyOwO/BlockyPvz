#!/usr/bin/env python3
"""Headless screenshots of the built game, for eyeballing changes.

Usage: python tools/shot.py out.png [width] [height] [hash] [wait_ms] [js]
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.shots', 'shot.png')
W = int(sys.argv[2]) if len(sys.argv) > 2 else 1280
H = int(sys.argv[3]) if len(sys.argv) > 3 else 720
hash_ = sys.argv[4] if len(sys.argv) > 4 else ''
wait = int(sys.argv[5]) if len(sys.argv) > 5 else 900
js = sys.argv[6] if len(sys.argv) > 6 else ''
page = sys.argv[7] if len(sys.argv) > 7 else os.path.join(ROOT, 'index.html')

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'])
    pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
    pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
    pg.goto('file://' + os.path.abspath(page).replace('\\', '/') + hash_)
    pg.wait_for_timeout(wait)
    if js:
        print('eval:', pg.evaluate(js))
        pg.wait_for_timeout(400)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    pg.screenshot(path=out)
    print('shot ->', out)
    for line in logs:
        print(line)
    b.close()
