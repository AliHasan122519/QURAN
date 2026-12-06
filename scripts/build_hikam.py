#!/usr/bin/env python3
"""The sayings of the tab «الحكم» (content/hikam_refs.json, a content file opened on demand by that tab only): the wise sayings of the great Arabic books of wisdom and adab, copied word for word from the digital texts
of OpenITI (data/hikam/src/). A row is [saying, book — chapter/topic].  Nothing is written here.
  · غرر الحكم ودرر الكلم (الآمدي): each saying of the two editions (the one by topics gives the topic) — sayings that the book relates of Imam Ali, as its title says;
  · درر الحكم (الثعالبي)، نثر الدر (الآبي)، ربيع الأبرار (الزمخشري)، أدب الدنيا والدين (الماوردي): the passages that give the saying with its speaker («وقال X: …»، «قيل: …»).
usage: python3 -I scripts/build_hikam.py"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
S = 'data/hikam/src/'
JUNK = re.compile(r'PageV\d+P\d+|\bms\d+\b|@HAD\d+|~~')
def body(f): return open(f, encoding='utf8').read().split('#META#Header#End')[-1].split('\n')
def clean(t): return re.sub(r'\s+', ' ', JUNK.sub(' ', t)).strip()
AR = re.compile(r'^[؀-ۿ\s،؛؟!:ـ\-\.\(\)«»"\'\[\]{}/…,]+$')
rows = []; seen = set()
def add(text, src):
    t = text.strip(' -–')
    k = re.sub(r'[^ء-ي]', '', re.sub(r'[ً-ٰٟ]', '', t))
    if len(k) < 12 or k in seen or not AR.match(t.replace('¬', '')): return
    seen.add(k); rows.append([t, src])
def paras(lines):
    """[(heading, paragraph)]: a paragraph is a «# …» line with the «~~» lines that continue it; the heading is the last «### | …»"""
    head = ''; cur = None; out = []
    for l in lines:
        if l.startswith('###'):
            if cur is not None: out.append((head, cur)); cur = None
            head = clean(re.sub(r'^#+\s*\|*\s*', '', l)); continue
        if l.startswith('~~') and cur is not None: cur += ' ' + l[2:]; continue
        if l.startswith('#'):
            if cur is not None: out.append((head, cur))
            cur = l.lstrip('# ').strip(); continue
        if cur is not None and not l.strip(): out.append((head, cur)); cur = None
    if cur is not None: out.append((head, cur))
    return out
def src_of(book, head): return f'{book}' + (f' — {head[:60]}' if head and not head.startswith(('مقدمة', 'فهرس')) else '')
# --- غرر الحكم: the edition by topics («# @HADn number saying (page/ volume).»), then the alphabetical edition («# @HADn saying»)
G = 'غرر الحكم ودرر الكلم للآمدي'
f1 = glob.glob(S + '*GhurarHikam*004559*')[0]
for head, p in paras(body(f1)):
    m = re.match(r'^@HAD\d+\s+\d+\s+(.+?)\s*(?:\(\d+/\s*\d+\)\.?)?\s*$', p)
    if m: add(clean(re.sub(r'\[[^\]]*\]', '', m.group(1))), src_of(G, head))
n1 = len(rows)
f2 = glob.glob(S + '*GhurarHikam*004580*')[0]
for head, p in paras(body(f2)):
    m = re.match(r'^@HAD\d+\s+(.+)$', p)
    if m: add(clean(m.group(1)), G)
print('غرر الحكم', n1, '+', len(rows) - n1)
# --- the others: a paragraph that gives a saying with its speaker
START = re.compile(r'^(?:و?قال|و?قيل|و?يقال|و?قالت|و?كان يقال|و?من كلام|و?من حكم|و?أنشد)\b')
for pat, book in [('*DurarHikam*', 'درر الحكم للثعالبي'), ('*NathrDurr*', 'نثر الدر للآبي'), ('*RabicAbrar*', 'ربيع الأبرار للزمخشري'), ('*AdabDunyaWaDin*', 'أدب الدنيا والدين للماوردي')]:
    n0 = len(rows)
    for head, p in paras(body(glob.glob(S + pat)[0])):
        for t in re.split(r'\s[.؟!]\s+(?=و?(?:قال|قيل|يقال|قالت|كان يقال)\b)', clean(p)):                 # a paragraph holds many sayings: it is cut where a new «وقال X:» begins
            t = t.strip(' .')
            if not START.match(t) or not (40 <= len(t) <= 330): continue
            if re.search(r'[\{\}\[\]]|\(¬|http', t) or t.count(':') > 3: continue
            if re.match(r'^و?قال\s*[:،]', t) or re.match(r'^و?قيل\s*[:،]\s*$', t): continue                  # a saying whose speaker is not in it
            if re.search(r'فقال|فقلت|فقالت|قلت|قال له|قالت له|قال لي|مررت|دخلت|رأيت|أتيت|فأمر|وقف|مضى|ثم قال|قال:.*قال', t) or t.count(':') > 1 or t.count(' : ') > 1: continue          # a story, not a saying
            if re.search(r'[:،]\s*$', t) or len(t) > 260: continue                                                # cut off / too long
            add(t, src_of(book, head))
    print(book, len(rows) - n0)
print('rows', len(rows))
# the short sayings of «نهج البلاغة» already copied for the tab of the citations (the same digital text)
refs = json.load(open('content/istishhad_refs.json', encoding='utf8'))['h'] if os.path.exists('content/istishhad_refs.json') else []
for text, source, kind in refs:
    if kind == 'hikma': add(text, source)
print('rows', len(rows))
CL.publish_file('hikam_refs.json', {'v': 1, 'h': rows})
CL.publish('hikam', 'الحكم', 'generic', {'h': [['الحكم', '', '']]}, 1, extra={'card': 'hikam', 'placeholder': 'اكتب هنا'})
p = 'content/manifest.json'; m = json.load(open(p, encoding='utf8'))
me = [t for t in m['tabs'] if t['id'] == 'hikam']; rest = [t for t in m['tabs'] if t['id'] != 'hikam']
at = next((i for i, t in enumerate(rest) if t.get('drawer')), len(rest))                # the end of the tab bar
m['tabs'] = rest[:at] + me + rest[at:]
json.dump(m, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
