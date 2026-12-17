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

    # Inline harbor model, Dragon (peridot), custom head 128893.
    dragon = '561c5c3b9bc7ef3fe7d1b425e0dc8c7e9b2aee22e2f86eaab2aab7dac9c0fa90'
    if dragon not in head_keys:
        head_keys[dragon] = len(head_order)
        head_order.append((dragon, 'https://textures.minecraft.net/texture/' + dragon))

    # Inline plantern lantern head (minecraft-heads custom head 129484).
    plantern = '409bf63fa3f715c1e73a022c3316638d7293e716f8429227e94d74916b9480dc'
    if plantern not in head_keys:
        head_keys[plantern] = len(head_order)
        head_order.append((plantern, 'https://textures.minecraft.net/texture/' + plantern))

    # Download and pack.
    import gzip, colorsys
    with gzip.open(os.path.join(ROOT, 'models', '闪电芦苇.bdengine'), 'rb') as f:
        project = f.read()
    start = project.index(b'scene.json') + len('scene.json')
    size = int.from_bytes(project[start:start+4], 'little')
    reed = json.loads(project[start+4:start+4+size])[0]['children']
    reed_parts = [{'type': c['itemState']['name'].upper(), 'matrix': c['transforms']} for c in reed]
    skins = {
        'trunkHead': '5b4d1c0fe16a9d7f78b854183939c14ac758adcf530ca95038096631b07839d9',
        'beanHead': '33982cb4a238e1189fdb1829433a7143cfa198a276c8a9c342217cfcb2e3d38',
        'reedHead': '2b7eaef329dd934e67cf3d4813c9b89bffd794cfa5ef8b4e158f25bd5dd3e393',
        'zombieHead': 'e16ee8182c02438ea5356a0b39ee89365c115207afb2fdc1a5fb13c8a2ddc68c',
        'giantHead': 'cbee0bcec657ae9b7365e8fc787971ba8031e8b5a21650b3613fa1d993205116',
    }
    for key in skins.values():
        if key not in head_keys:
            head_keys[key] = len(head_order)
            head_order.append((key, 'https://textures.minecraft.net/texture/' + key))
    # Recolor separate atlas cells so the original fruit and its projectile stay green.
    ice_heads = {}
    for j in (7, 8):
        ice_heads[j] = len(head_order)
        head_order.append(head_order[j])
    # Sea-shroom reuses the puff-shroom model with a green cap: duplicate its
    # cap head cell and recolor that copy in the atlas.
    sea_heads = {}
    puff_heads = [p for p in models['小喷菇'].values() if p['Item'].get('type') == 'PLAYER_HEAD']
    if puff_heads:
        cap_part = max(puff_heads, key=lambda p: max(p['Transform']['Scale']))
        cap_value = cap_part['Item']['meta']['skull-owner']['properties'][0]['value']
        cap_key = json.loads(base64.b64decode(cap_value))['textures']['SKIN']['url'].rsplit('/', 1)[-1]
        if cap_key in head_keys:
            sea_heads[head_keys[cap_key]] = len(head_order)
            head_order.append(head_order[head_keys[cap_key]])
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
        if i in sea_heads.values():
            for x in range(CELL_W):
                for y in range(CELL_H):
                    r, g, b, a = cell.getpixel((x, y))
                    if not a:
                        continue
                    h, sat, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
                    # Magenta puff cap -> sea-green cap; pale spots stay pale.
                    rgb = colorsys.hsv_to_rgb(.31 - .05*v, min(1.0, sat * 1.02), min(1.0, v * 1.05 + .02))
                    cell.putpixel((x, y), (*[round(c*255) for c in rgb], a))
        elif i in ice_heads.values() or i == head_keys[skins['reedHead']]:
            cyan = i == head_keys[skins['reedHead']]
            for x in range(CELL_W):
                for y in range(CELL_H):
                    r, g, b, a = cell.getpixel((x, y))
                    h, sat, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
                    if a and v > .09 and (cyan or sat > .12):
                        rgb = colorsys.hsv_to_rgb((.56 if cyan else .63) - .07*v, .93-.25*v, min(1, v*1.16+.06))
                        cell.putpixel((x, y), (*[round(c*255) for c in rgb], a))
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
        'reedParts': reed_parts, 'iceHeads': ice_heads, 'seaHeads': sea_heads,
        'dragonHead': head_keys[dragon],
        'planternHead': head_keys[plantern],
        **{name: head_keys[key] for name, key in skins.items()},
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
