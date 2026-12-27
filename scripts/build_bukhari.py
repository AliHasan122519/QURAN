"""Builds content/hadith/bukhari.json (the second source of the «السنة النبوية» tab): every numbered hadith of Sahih al-Bukhari, word for word from the digital text of OpenITI
(Shamela 1681, the Sultaniyya print with M. F. Abd al-Baqi's numbers), each with its number, book and chapter. Only page marks, «msNNN» marks and the print's lists of
repeated numbers are removed, and the Qur'anic braces become ﴿ ﴾. Every hadith is kept: the numbered ones, those the text prints without a number, and the mu'allaq matter under chapter headings
(marked as such, with no grade). Set BUKHARI_NUMBERS to a second digital copy (fawazahmed0/hadith-api ara-bukhari.json) to number the unnumbered ones.
An extra file (not a tab), so that apps of an earlier version ignore it.   usage: OITI=<dir> python3 -I scripts/build_bukhari.py"""
import re, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
from build_ruya_hadith import BUK, clean

HADDATHA = r'^(?:قال [^:]{0,30}: )?(?:و)?(?:حدثنا|حدثني|أخبرنا|أخبرني)\b'
def parse():
    """rows [number (None when the text prints none), text, book, chapter, kind]; kind 'h' = a hadith with its chain, 't' = the matter under a chapter heading (mu'allaq)"""
    L = [re.sub(r'</?span[^>]*>', '', re.sub(r' ?\bms\d+\b', '', l)) for l in open(BUK, encoding='utf8').read().split('\n')]
    i0 = next(k for k, l in enumerate(L) if re.match(r'^### \| بدء الوحي', l))
    rows = []; kitab = 'بدء الوحي'; bab = ''; cur = None; head = None; brk = False      # head: the chapter title may go on after a page mark
    def flush():
        nonlocal cur
        if cur and cur['paras']:
            t = clean(' '.join(cur['paras'])); t = re.sub(r'«\d+ - ', '«', t); t = re.sub(r'\s*\[\s*[\d،,\s/\-]+\]', '', t).strip()
            if len(t) > 3: rows.append([cur['num'], t, cur['kitab'], cur['bab'], cur['kind']])
        cur = None
    mark = None                                                  # rows there were when the current chapter heading appeared
    def lone():                                                  # a chapter title with no matter under it is still text of the book
        nonlocal mark
        if mark is not None and len(rows) == mark and len(bab) > 4: rows.append([None, bab, kitab, bab, 't'])
        mark = None
    for l in L[i0:]:
        l = re.sub(r'^(#? ?|~~)PageV\d+P\d+\s*', r'\1', l)
        if l.strip() in ('#', '~~', '', '### |') or re.match(r'^# \d+ - ?$', l): continue        # «# 1162 -»: the extra numbers of a hadith printed once
        if re.match(r'^### \| \[\s*(?:ص|تعليق)', l): brk = True; continue      # page marks and the modern editor's note marks are not the book
        m = re.match(r'^### \| (\d+) - ?$', l)
        if m: flush(); cur = {'num': int(m.group(1)), 'paras': [], 'kitab': kitab, 'bab': bab, 'kind': 'h'}; head = None; brk = False; continue
        m = re.match(r'^### \$ \d+ - ?(.*)$', l)
        if m: flush(); lone(); kitab = clean(m.group(1)); bab = ''; head = None; brk = False; continue
        m = re.match(r'^### \| (.+)$', l) or re.match(r'^# (باب(?:[ :].*)?)$', l)
        if m: flush(); lone(); bab = clean(m.group(1)); head = bab; brk = False; mark = len(rows); continue
        if not kitab and re.match(r'^# كتاب ', l): kitab = clean(l[2:]); continue
        if cur is not None and re.match(r'^# (?:(?:سورة|أبواب) .{0,60}|سورة|بسم الله الرحمن الرحيم)$', l):    # a surah's (or group's) heading inside a book: what follows is not part of the hadith above it
            flush(); lone(); bab = '' if l.endswith('الرحيم') else clean(l[2:]).strip(' "«:'); head = None; brk = False; continue     # a book whose title is printed on the next line
        para = l.startswith('# '); body = l[2:] if para or l.startswith('~~') else l
        if head is not None and bab.count('{') > bab.count('}'):          # a heading cut inside a quoted verse goes on in the next line
            bab = head = clean(bab + ' ' + body); brk = False; continue
        if head is not None and brk: bab = clean(head + ' ' + body); head = None; brk = False; continue
        head = None; brk = False
        if para and re.match(HADDATHA, body) and (cur is None or cur['kind'] == 't'):     # a hadith the text prints without a number
            flush(); cur = {'num': None, 'paras': [], 'kitab': kitab, 'bab': bab, 'kind': 'h'}
        elif cur is None: cur = {'num': None, 'paras': [], 'kitab': kitab, 'bab': bab, 'kind': 't'}
        cur['paras'].append(body)
    flush(); lone(); return rows

PB = r'(?:رسول الله|النبي|نبي الله) صلى الله عليه (?:و)?سلم'
RD = r'رضي الله (?:تعالى )?عن(?:هما|هم|ها|ه)'
CHAIN = r'(?:عن|سمعت|سمع|أن|حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا)'
BAD = set('قال قالت قالا يقول تقول سأل سألت سألنا كان كانت كنا رأيت رأى دخل دخلت خرج خرجنا خرجت أتى أتيت أن أنه إن في على إلى مع من عن ثم أم لما فقال فقالت سمع سمعت صلى صليت شهدت أراد زياد اختلف توفي توفيت حج مررت وكان فأخبرتني أخبرني حدثني أتي شكا سافر ما لا النبي رسول وهو عند أيضا أبيه أبيها جده أمه عمه حديث'.split())
NAMES = set()                                                   # the Companions: the names the book itself follows with «رضي الله عنه»

def norm_name(words):
    w = list(words)
    if not w: return None
    w[0] = {'أبا': 'أبي', 'أبو': 'أبي'}.get(w[0], w[0])
    n = ' '.join(w)
    if len(w) == 1 and n.endswith('ا') and n[:-1] in NAMES: n = n[:-1]          # «سمعت أنسا» → «أنس»
    return n

def collect(texts):
    import collections
    c = collections.Counter()
    for t in texts:
        for m in re.finditer(r'(?:عن|سمعت) ([^،:«"]{2,40}?)،? ' + RD, t):
            w = m.group(1).split()
            if len(w) <= 6 and not BAD & set(w): c[norm_name(w)] += 1
    NAMES.update(k for k, v in c.items() if v >= 3)

def tail(before):
    """the name that ends `before`, only when it follows «عن» or «سمعت» and is a known Companion"""
    m = re.search(r'(?:عن|سمعت|سمع) ((?:(?!عن |سمعت |سمع )[^،:«"]){2,40}?)\s*،?\s*$', before)
    if not m: return None
    n = norm_name(m.group(1).split())
    return n if n in NAMES else None

def split(t):
    """(matn, narrator, raised) only when the end of the chain is clear; the matn is a verbatim end of the hadith. Else None: the hadith is shown whole."""
    if not re.match(r'^(?:و)?(?:حدثنا|حدثني|أخبرنا|أخبرني)', t): return None
    q = t.find('«'); p = re.search(PB, t)
    stop = min(q if q >= 0 else len(t), p.start() if p else len(t))
    name = rest = None
    r = re.search(RD, t)
    if r and r.start() <= stop:                                    # «… عن عمر رضي الله عنه …»
        name = tail(t[:r.start()]); rest = t[r.end():]
    if not name:                                                   # «… عن عائشة، قالت: …» / «… عن أبي هريرة: أن …» / «… عن أنس، عن النبي …»
        link = r'(عن|سمعت|سمع|أن) ((?:(?!عن |سمعت |سمع |أن )[^،:«"]){2,40}?)'
        speaks = r'\s*(?:' + RD + r')?\s*(?:،\s*)?(?:أنه |أنها )?(?:قال|قالت|يقول|أخبره|أخبرته)\s*[:،]'      # «… عن عائشة، قالت:»
        joins = r'\s*(?:' + RD + r')?\s*(?:[:،]\s*(?=أن )|،?\s*(?=عن ' + PB + r'))'                         # «… عن ابن عمر، أن …»
        for a in re.finditer(r'(?<![\u0621-\u064A])' + link + r'(?=(' + speaks + r')|(' + joins + r'))', t):
            if a.start() > min(stop, 800): break
            n = norm_name(a.group(2).split())
            if n not in NAMES or (a.group(1) == 'أن' and not a.group(3)): continue             # «أن X …» names a narrator only when X is the one speaking
            name, rest = n, t[a.end() + len(a.group(3) or a.group(4)):]; break
    if not name: return None
    rest = re.sub(r'^[\s،:]+', '', rest)
    rest = re.sub(r'^(?:أيضا )?(?:أنه |أنها |أنهما )?(?:على المنبر )?(?:قال|قالت|قالا|يقول|تقول)\s*[:،]\s*', '', rest)
    raised = bool(re.search(PB, rest[:200]))
    for pat in (r'^عن ' + PB + r'،?\s*(?:أنه )?(?:قال|يقول)?\s*[:،]?\s*', r'^(?:قال|سمعت) ' + PB + r'،?\s*(?:يقول|قال)?\s*[:،]\s*', r'^أن ' + PB + r'،?\s*قال\s*[:،]\s*'):
        n = re.sub(pat, '', rest, count=1)
        if n != rest: rest = n; raised = True; break
    rest = rest.strip()
    if len(rest) < 12 or re.match(r'^(?:و)?(?:عن|حدثنا|حدثني|حدثه|حدثته|أخبرنا|أخبرني|أخبره|أخبرته|أن عبيد|مثله|نحوه|بهذا|ح |قال|سمع |رضي)', rest): return None
    assert t.endswith(rest)
    return rest, name, raised

def main():
    rows = parse()
    collect([r[1] for r in rows if r[4] == 'h'])
    out = []; titles = set()
    for num, t, kitab, bab, kind in rows:
        if bab.count('"') == 1: bab = bab.replace('"', '').strip()          # a lone quotation mark left by the print's heading
        if bab == 'باب': bab = ''
        ref = 'صحيح البخاري — ' + kitab + (f' — {bab}' if bab and bab != kitab else '')
        if kind == 't':
            # a heading that itself quotes the Prophet is kept with its matter; matter that is only verses or a basmala holds no hadith
            text = t
            if re.search(PB, bab) and '«' in bab and (kitab, bab) not in titles: text = f'{bab} — {t}'; titles.add((kitab, bab))
            bare = re.sub(r'﴿[^﴾]*﴾(?:\s*\[[^\]]*\])?', ' ', text)
            if re.search(PB, bare) or '«' in bare: out.append([0, ref, text, 'ذكره البخاري في ترجمة الباب', [], 'معلق', 'v', 0, 0, ''])
            else: out.append([0, ref, text, 'من ترجمة الباب في صحيح البخاري', [], 'ترجمة', 'v', 0, 0, ''])      # verses, sayings and titles: part of the book, with no ruling
            continue
        cut = split(t)
        if cut: matn, name, raised = cut; tk = f'رواه البخاري عن {name}' + (' عن النبي ﷺ' if raised else '')
        else: matn, tk = t, 'رواه البخاري'
        out.append([0, ref, matn, tk, [], 'صح', 'v', 0, num or 0, t if matn != t else ''])      # the whole hadith with its chain is always kept
    # headings that quote the Prophet and have no matter of their own are hadith of the book too
    for num, t, kitab, bab, kind in rows:
        if re.search(PB, bab) and '«' in bab and (kitab, bab) not in titles:
            titles.add((kitab, bab)); ref = 'صحيح البخاري — ' + kitab + f' — {bab}'
            at = next(i for i, r in enumerate(out) if r[1] == ref) if any(r[1] == ref for r in out) else len(out)
            out.insert(at, [0, ref, bab, 'ذكره البخاري في ترجمة الباب', [], 'معلق', 'v', 0, 0, ''])
    number_unprinted(out)
    CL.publish_file('hadith/bukhari.json', {'h': out})
    print('entries', len(out), 'tarjama', sum(r[5] == 'ترجمة' for r in out), 'numbered', sum(r[8] > 0 for r in out), "mu'allaq", sum(r[5] == 'معلق' for r in out), 'split', sum(r[3].startswith('رواه البخاري عن') for r in out))
    return rows

FAW = os.environ.get('BUKHARI_NUMBERS', '')         # optional: a second digital copy, used only to number the hadith the first one prints without a number
def number_unprinted(out):
    if not FAW: return
    def grams(x):
        x = re.sub(r'[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]', '', x).translate(str.maketrans('أإآٱىة', 'اااايه')); w = re.findall(r'[\u0621-\u064A]+', x)
        return {tuple(w[i:i + 4]) for i in range(len(w) - 3)}
    have = {r[8] for r in out if r[8]}
    free = [(int(h['hadithnumber']), grams(h['text'])) for h in json.load(open(FAW, encoding='utf8'))['hadiths'] if h['text'] and h['hadithnumber'] == int(h['hadithnumber']) and int(h['hadithnumber']) not in have]
    for r in out:
        if r[8] or r[5] != 'صح': continue
        g = grams(r[9] or r[2])
        if not g: continue
        best = max(free, key=lambda f: len(f[1] & g) / max(1, min(len(f[1]), len(g))), default=None)
        if best and len(best[1] & g) / max(1, min(len(best[1]), len(g))) >= 0.8 and best[0] not in have: r[8] = best[0]; have.add(best[0])

if __name__ == '__main__':
    rows = main()
