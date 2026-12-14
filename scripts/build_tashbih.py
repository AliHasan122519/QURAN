#!/usr/bin/env python3
"""The tab «التشبيه» (content/tashbih.json): symbols are typed, and the app (src/lib/tashbih.ts) shows «النظير ــ وجه الشبه» lines produced by a language model through the proxy of tashbih-proxy/ (its URL is the tab's `api`).
usage: TASHBIH_API=https://<proxy-url> python3 -I scripts/build_tashbih.py   (without TASHBIH_API the current `api` of the manifest is kept)"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
rows = [['فواصل العناصر', 'سطر جديد ـ - — ، , ؛ ; /', '']]
_old = next((t.get('api', '') for t in json.load(open('content/manifest.json', encoding='utf8'))['tabs'] if t['id'] == 'tashbih'), '')
CL.publish('tashbih', 'التشبيه', 'generic', {'h': rows}, len(rows), extra={'card': 'tashbih', 'placeholder': 'اكتب هنا', 'api': os.environ.get('TASHBIH_API', _old)})
p = 'content/manifest.json'; m = json.load(open(p, encoding='utf8'))
me = [t for t in m['tabs'] if t['id'] == 'tashbih']; rest = [t for t in m['tabs'] if t['id'] != 'tashbih']
at = next((i for i, t in enumerate(rest) if t['id'] == 'hikam'), len(rest))   # right before «الحكم»
m['tabs'] = rest[:at] + me + rest[at:]
json.dump(m, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
print('tashbih is tab', at + 1)
