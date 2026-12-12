#!/usr/bin/env python3
"""Rebuild the BDEngine plant models from pvzData.yml.

The YAML is a Bukkit item-display dump: every model is a flat list of
ItemDisplay parts (item type, translation, quaternion, scale).  Custom
player heads carry a base64 skin URL.  This script:

  * downloads every custom head skin into tools/.cache/heads (once),
  * packs the head part of each skin (base + hat layer, 64x16) into one
    atlas so the game stays a single self-contained HTML file,
  * writes legacy/src/35-mcdata.js for the studio and src/render/mcdata.ts for the game.

Run it when pvzData.yml changes, then rebuild with tools/build.py.
"""
import base64
import io
import json
import os
import urllib.request

import yaml
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
YML = os.path.join(ROOT, 'pvzData.yml')
OUT = os.path.join(ROOT, 'legacy', 'src', '35-mcdata.js')
GAME_OUT = os.path.join(ROOT, 'src', 'render', 'mcdata.ts')
CACHE = os.path.join(ROOT, 'tools', '.cache', 'heads')

# Average colours of the vanilla blocks used by the models.  Blocks are drawn
# as coloured boxes with a fine procedural noise, so one value per block type
# is enough and keeps the file small.
COLORS = {
    'LIME_CONCRETE': 0x7ab648,
    'LIME_TERRACOTTA': 0x7d8f4a,
    'LIGHT_BLUE_CONCRETE': 0x6ea8d8,
    'WHITE_CONCRETE': 0xd0d5d4,
    'GRAY_CONCRETE': 0x4f5459,
    'LIGHT_GRAY_CONCRETE': 0x8e918c,
    'GREEN_CONCRETE': 0x4d6f2f,
    'GREEN_TERRACOTTA': 0x62783c,
    'BLUE_ICE': 0x74a8f0,
    'BLACK_CONCRETE': 0x1c1d21,
    'YELLOW_WOOL': 0xf2c94c,
    'RED_CONCRETE': 0xa52c25,
    'BROWN_CONCRETE': 0x6f4a2f,
    'PURPLE_CONCRETE': 0x7b2f8d,
    'ORANGE_TERRACOTTA': 0xa1592a,
    'LIME_WOOL': 0xb4d34d,
    'LIME_CARPET': 0xb4d34d,
    'IRON_BLOCK': 0xd8d8d8,
    'DARK_OAK_WOOD': 0x453120,
    'STRIPPED_DARK_OAK_WOOD': 0x5e432b,
    'STRIPPED_BIRCH_LOG': 0xd7c48e,
    'PODZOL': 0x6b4e2e,
    'POLISHED_BLACKSTONE': 0x36343a,
    'ANDESITE': 0x8b8b8b,
    'MANGROVE_LEAVES': 0x5c7f3d,
    'MUSHROOM_STEM': 0xcbb38c,
    'MUD': 0x4b3d33,
    'BONE': 0xe6e0cd,
    'PAPER': 0xf0f0f0,
    'STICK': 0x8a6638,
    'REDSTONE': 0xa81c1c,
    'GOLD_NUGGET': 0xf5d53b,
    'IRON_DOOR': 0xb8bcbc,
    'IRON_BARS': 0x6f7374,
}

# The head part of a skin is x 0..32 (base) and x 32..64 (hat), y 0..16.
CELL_W, CELL_H = 64, 16
PAD = 1
COLS = 8


def fetch(url, path):
    if os.path.exists(path):
        return
    req = urllib.request.Request(url, headers={'User-Agent': 'LawnwatchModelStudio/1.0'})
    data = urllib.request.urlopen(req, timeout=30).read()
    if not data.startswith(b'\x89PNG\r\n\x1a\n'):
        raise ValueError('not a PNG: ' + url)
    with open(path, 'wb') as f:
        f.write(data)


def extrude(cell, x0, y0, atlas):
    """Paste a cell and clamp its border one pixel outwards."""
    atlas.paste(cell, (x0 + PAD, y0 + PAD))
    w, h = cell.size
    left = cell.crop((0, 0, 1, h)).resize((PAD, h))
    right = cell.crop((w - 1, 0, w, h)).resize((PAD, h))
    atlas.paste(left, (x0, y0 + PAD))
    atlas.paste(right, (x0 + PAD + w, y0 + PAD))
    top = cell.crop((0, 0, w, 1)).resize((w, PAD))
    bot = cell.crop((0, h - 1, w, h)).resize((w, PAD))
    atlas.paste(top, (x0 + PAD, y0))
    atlas.paste(bot, (x0 + PAD, y0 + PAD + h))
    xs = (x0, x0 + PAD + w)
    ys = (y0, y0 + PAD + h)
    for sx in range(2):
        for sy in range(2):
            px = cell.getpixel((sx * (w - 1), sy * (h - 1)))
            atlas.paste(tuple(px), (xs[sx], ys[sy], xs[sx] + PAD, ys[sy] + PAD))


def main():
    with open(YML, encoding='utf-8') as f:
        data = yaml.safe_load(f)
    models = data['PlantData']

    os.makedirs(CACHE, exist_ok=True)

    # Pass 1: head texture URLs in first-use order.
    head_keys = {}
    head_order = []
    for parts in models.values():
        for part in parts.values():
            item = part['Item']
            if item.get('type') != 'PLAYER_HEAD':
                continue
            value = item['meta']['skull-owner']['properties'][0]['value']
            url = json.loads(base64.b64decode(value))['textures']['SKIN']['url']
            key = url.rsplit('/', 1)[-1]
            if key not in head_keys:
                head_keys[key] = len(head_order)
                head_order.append((key, url))

    # Download and pack.
    n = len(head_order)
    rows = (n + COLS - 1) // COLS
    stride_x, stride_y = CELL_W + PAD * 2, CELL_H + PAD * 2
    atlas = Image.new('RGBA', (COLS * stride_x, rows * stride_y), (0, 0, 0, 0))
    cells = [None] * n
    hmasks = [None] * n
    for i, (key, url) in enumerate(head_order):
        path = os.path.join(CACHE, key + '.png')
        fetch(url, path)
        with Image.open(path) as im:
            skin = im.convert('RGBA')
        cell = skin.crop((0, 0, CELL_W, CELL_H))
        cx, cy = (i % COLS) * stride_x, (i // COLS) * stride_y
        extrude(cell, cx, cy, atlas)
        cells[i] = [cx + PAD, cy + PAD]
        # Opaque-pixel mask of the hat layer (cell-local 32x16, row-major,
        # MSB first) so the viewer can extrude each hat texel into a cube.
        alpha = cell.getchannel('A')
        bits = bytearray(64)
        for y in range(16):
            for x in range(32):
                if alpha.getpixel((x + 32, y)) > 127:
                    k = y * 32 + x
                    bits[k >> 3] |= 1 << (7 - (k & 7))
        hmasks[i] = base64.b64encode(bytes(bits)).decode('ascii')

    buf = io.BytesIO()
    atlas.save(buf, 'PNG', optimize=True)
    png = base64.b64encode(buf.getvalue()).decode('ascii')

    # Pass 2: models.  Round transforms; a block/head part is a 1x1x1 box
    # scaled by Scale and rotated by LeftRotation (x,y,z,w).
    out_models = {}
    part_count = 0
    for name, parts in models.items():
        plist = []
        for key in sorted(parts, key=lambda k: int(k)):
            part = parts[key]
            item = part['Item']
            tr = part['Transform']
            entry = {
                't': item.get('type', 'STONE'),
                'p': [round(v, 4) for v in tr['Translation']],
                'q': [round(v, 4) for v in tr['LeftRotation']],
                's': [round(v, 4) for v in tr['Scale']],
            }
            if item.get('type') == 'PLAYER_HEAD':
                value = item['meta']['skull-owner']['properties'][0]['value']
                url = json.loads(base64.b64decode(value))['textures']['SKIN']['url']
                entry['h'] = head_keys[url.rsplit('/', 1)[-1]]
            plist.append(entry)
            part_count += 1
        out_models[name] = plist

    meta = {
        'atlas': 'data:image/png;base64,' + png,
        'atlasW': atlas.width,
        'atlasH': atlas.height,
        'cellW': CELL_W,
        'cellH': CELL_H,
        'pad': PAD,
        'strideX': stride_x,
        'strideY': stride_y,
        'cells': cells,
        'hmasks': hmasks,
        'colors': {k: v for k, v in sorted(COLORS.items())},
        'models': out_models,
        'order': list(models.keys()),
    }
    js = ('// Generated by tools/mc_models.py from pvzData.yml -- do not edit.\n'
          'const MC_DATA = ' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n'
          'if (typeof globalThis !== "undefined") globalThis.MC_DATA = MC_DATA;\n')
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(js)
    ts = js.replace('const MC_DATA =', 'export const MC_DATA =', 1)
    ts = ts.replace('if (typeof globalThis !== "undefined") globalThis.MC_DATA = MC_DATA;\n', '')
    with open(GAME_OUT, 'w', encoding='utf-8') as f:
        f.write(ts)

    kb = os.path.getsize(OUT) / 1024
    print('models %d  parts %d  heads %d  atlas %dx%d  -> %s (%.1f KB)'
          % (len(out_models), part_count, n, atlas.width, atlas.height, os.path.relpath(OUT, ROOT), kb))


if __name__ == '__main__':
    main()
