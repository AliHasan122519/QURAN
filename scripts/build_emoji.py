#!/usr/bin/env python3
"""The emoji of the strip of symbols (content/emoji.json, a content file opened when something is written there): every emoji of the keyboards of Android and iPhone with its Arabic name and its Arabic
keywords, from the CLDR annotations (the Unicode consortium's own data: data/emoji/src/annotations_ar.json for the emoji, derived_ar.json for the flags and the compound ones) and the order of the keyboard
(emojibase: data/emoji/src/emojibase_en.json).  A row is [emoji, name, keywords].  The skin-tone variants are not rows (the base emoji stands for them).   usage: python3 -I scripts/build_emoji.py"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
S = 'data/emoji/src/'
a = json.load(open(S + 'annotations_ar.json', encoding='utf8'))['annotations']['annotations']
d = json.load(open(S + 'derived_ar.json', encoding='utf8'))['annotationsDerived']['annotations']
eb = json.load(open(S + 'emojibase_en.json', encoding='utf8'))
order = {x['emoji']: (x.get('group', 99), x.get('order', 9999)) for x in eb}
FULL = {x['emoji'].replace('\ufe0f', ''): x['emoji'] for x in eb}                       # the emoji as the keyboards write it (with the variation selector)
SKIN = re.compile('[\U0001F3FB-\U0001F3FF]')
rows = []
for src in (a, d):
    for e, v in src.items():
        if SKIN.search(e) or not v.get('tts'): continue
        name = v['tts'][0]; kw = [k for k in v.get('default', []) if k != name]
        rows.append([FULL.get(e.replace('\ufe0f', ''), e), name, ' '.join(kw)])
seen = set(); out = []
for r in sorted(rows, key=lambda r: order.get(r[0], (99, 9999))):
    if r[0] in seen: continue
    seen.add(r[0]); out.append(r)
print(len(out), 'emoji')
CL.publish_file('emoji.json', {'v': 1, 'h': out})
