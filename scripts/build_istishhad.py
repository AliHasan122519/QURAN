#!/usr/bin/env python3
"""The tab «الاستشهاد المترابط» (content/istishhad.json, the last of the tab bar): a scene is typed, and the app (src/lib/istishhad.ts) quotes, from the references it holds, a text for each element
of the scene — one text for several elements when a text gathers them — never repeated, every line «العناصر = النص ومصدره». The row of the tab only lists the signs that separate the elements.
usage: python3 -I scripts/build_istishhad.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
rows = [['فواصل العناصر', 'سطر جديد ـ - — ، , ؛ ; /', '']]
CL.publish('istishhad', 'الاستشهاد المترابط', 'generic', {'h': rows}, len(rows), extra={'card': 'istishhad', 'placeholder': 'اكتب هنا'})
p = 'content/manifest.json'; m = json.load(open(p, encoding='utf8'))
me = [t for t in m['tabs'] if t['id'] == 'istishhad']; rest = [t for t in m['tabs'] if t['id'] != 'istishhad']
at = next((i for i, t in enumerate(rest) if t.get('drawer')), len(rest))
m['tabs'] = rest[:at] + me + rest[at:]
json.dump(m, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
print('istishhad is tab', at + 1)
