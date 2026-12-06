#!/usr/bin/env python3
"""The tab «التشبيه» (content/tashbih.json, the last of the tab bar): symbols are typed, and the app (src/lib/tashbih.ts) lists, clause by clause, what the dictionary of the books says of each: «الرمز = ما قيل فيه».
usage: python3 -I scripts/build_tashbih.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
rows = [['فواصل العناصر', 'سطر جديد ـ - — ، , ؛ ; /', '']]
CL.publish('tashbih', 'التشبيه', 'generic', {'h': rows}, len(rows), extra={'card': 'tashbih', 'placeholder': 'اكتب هنا'})
p = 'content/manifest.json'; m = json.load(open(p, encoding='utf8'))
me = [t for t in m['tabs'] if t['id'] == 'tashbih']; rest = [t for t in m['tabs'] if t['id'] != 'tashbih']
at = next((i for i, t in enumerate(rest) if t.get('drawer')), len(rest))
m['tabs'] = rest[:at] + me + rest[at:]
json.dump(m, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
print('tashbih is tab', at + 1)
