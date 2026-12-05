#!/usr/bin/env python3
"""The private references of the tab «الاستشهاد المترابط» (content/istishhad_refs.json, a content file opened on demand by that tab only — no other tab or list holds it):
the verses of the pre-Islamic poets (المفضليات, الأصمعيات), of the great poets of the Abbasid age (المتنبي، أبو تمام، البحتري، أبو فراس، الشافعي), and the short sayings of «نهج البلاغة» (the chapter of the
sayings, as selected by al-Sharif al-Radi). Copied word for word from the digital texts of OpenITI (data/istishhad/src/); nothing is written here: a row is [text, source, kind].
A verse: «hemistich … hemistich»; the source: the book, the poem (or the page) as the text gives it.   usage: python3 -I scripts/build_istishhad_refs.py"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
S = 'data/istishhad/src/'
def body(path):
    t = open(path, encoding='utf8').read(); return t.split('#META#Header#End')[-1].split('\n')
PG = re.compile(r'PageV\d+P(\d+)'); JUNK = re.compile(r'\bms\d+\b|PageV\d+P\d+|~~')
def clean(s): return re.sub(r'\s+', ' ', JUNK.sub(' ', s)).strip(' %')
OK = re.compile(r'^[؀-ۿ\s،؛؟!:ـ\-\.\(\)«»"]+$')
def good(a, b):
    return 8 <= len(a) <= 120 and 8 <= len(b) <= 120 and OK.search(a) and OK.search(b) and not re.search(r'\d', a + b)
rows = []; seen = set()
def add(text, source, kind):
    k = re.sub(r'\W', '', text)
    if k in seen: return
    seen.add(k); rows.append([text, source, kind])
# the diwans of the JK edition: «# % hemistich % hemistich % n»
for f, title in [('Mutanabbi', 'ديوان المتنبي'), ('AbuTamam', 'ديوان أبي تمام'), ('Buhturi', 'ديوان البحتري'), ('AbuFiras', 'ديوان أبي فراس الحمداني'), ('Shafici', 'ديوان الإمام الشافعي')]:
    path = glob.glob(S + f'*{f}*')[0]; page = 0; n0 = len(rows)
    for line in body(path):
        m = PG.search(line)
        if m: page = int(m.group(1))
        if not line.startswith('#') or '%' not in line: continue
        toks = [clean(t) for t in line.lstrip('# ').split('%')]; toks = [t for t in toks if t and not t.isdigit() and not t.startswith('البحر')]
        if len(toks) >= 2 and good(toks[0], toks[1]): add(f'{toks[0]} … {toks[1]}', f'{title}' + (f' — ص{page}' if page else ''), 'poem')
    print(title, len(rows) - n0)
# المفضليات / الأصمعيات: «### | (1) قال تأبط شرا» then «# (hemistich ... hemistich)»
for f, title in [('Mufaddaliyyat', 'المفضليات'), ('Asmaciyyat', 'الأصمعيات')]:
    path = glob.glob(S + f'*{f}*')[0]; head = ''; n0 = len(rows)
    for line in body(path):
        if line.startswith('### |') and not line.startswith('### ||'):
            h = clean(line[5:]); m = re.match(r'^\(?(\d+)\)?\s*-?\s*(?:قال|وقال)?\s*(.+)$', h); head = f'قصيدة {m.group(1)} — {m.group(2).strip()}' if m else ''
            continue
        m = re.match(r'^#\s*\((.+?)\s+\.\.\.\s+(.+)\)\s*$', line)
        if m and head:
            a, b = clean(m.group(1)), clean(m.group(2))
            if good(a, b): add(f'{a} … {b}', f'{title} — {head}', 'poem')
    print(title, len(rows) - n0)
# نهج البلاغة: the chapter of the sayings (after «باب المختار من حكم»), each «### || وقال عليه السلام:» followed by its text
path = glob.glob(S + '*NahjBalagha*')[0]; lines = body(path); start = next(i for i, l in enumerate(lines) if l.startswith('### |') and 'المختار من حكم' in l)
cur = []; n0 = len(rows)
def flush():
    t = clean(' '.join(cur)); t = re.sub(r'\s+\d+\s*-?\s*$', '', t).strip()
    t = re.sub(r'\s\d+\s*-?(?=\s)', ' ', t)
    if 25 <= len(t) <= 420 and OK.search(t.replace('(', '').replace(')', '')): add(t, 'نهج البلاغة — قصار الحكم (جمع الشريف الرضي)', 'hikma')
for line in lines[start + 1:]:
    if line.startswith('###'): flush(); cur = []; continue
    if line.startswith('#') or line.startswith('~~'): cur.append(line.lstrip('# '))
flush(); print('نهج البلاغة', len(rows) - n0)
CL.publish_file('istishhad_refs.json', {'v': 1, 'h': rows})
print('rows', len(rows))
