#!/usr/bin/env python3
"""The tab «حساب الجمل» (content/jummal.json): the table of the letters of the abjad in its two orders — the eastern (أبجد هوز حطي كلمن سعفص قرشت ثخذ ضظغ) and the western (… صعفض قرست ثخذ ظغش).
Each row is [letter, value in the eastern order, value in the western order].  The app (src/lib/abjad.ts) only adds up the values of the letters of what is typed; it writes no text of knowledge.
The tab is the last of the tab bar (before the first of the side menu).   usage: python3 -I scripts/build_abjad.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
T = json.load(open('data/abjad/table.json', encoding='utf8'))
rows = [[c, str(T['east'][c]), str(T['west'][c])] for c in T['rows']]
assert len(rows) == 28
CL.publish('jummal', 'حساب الجمل', 'generic', {'h': rows}, len(rows), extra={'card': 'abjad', 'placeholder': 'اكتب هنا'})
p = 'content/manifest.json'; m = json.load(open(p, encoding='utf8'))
me = [t for t in m['tabs'] if t['id'] == 'jummal']; rest = [t for t in m['tabs'] if t['id'] != 'jummal']
at = next((i for i, t in enumerate(rest) if t.get('drawer')), len(rest))                # the end of the tab bar
m['tabs'] = rest[:at] + me + rest[at:]
json.dump(m, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
print('jummal is tab', at + 1, 'of the bar')
