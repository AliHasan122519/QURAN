"""Builds the list «ما عبّره النبي ﷺ» of the «المزيد» menu (content/nabawi.json): the dreams that the Prophet ﷺ himself interpreted (his own and other people's),
chosen from the hadiths of «أحاديث الرؤيا» (content/ruyahadith.json, built from OpenITI) which narrate a dream together with the Prophet's own interpretation of it.
The texts are copied word for word from that list with their chapter heading and source; nothing is added. A hadith in which the dream is interpreted by someone else (e.g. Abu Bakr) is not included.
The choice of the hadiths is in data/nabawi/selection.json (a group of rows = the parts of one narration that the source splits); every entry is checked against the first words of its source.
usage: python3 -I scripts/build_nabawi.py   (after build_ruya_hadith.py)"""
import json, os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def main():
    H = json.load(open(f'{ROOT}/content/ruyahadith.json', encoding='utf8'))['h']
    sel = json.load(open(f'{ROOT}/data/nabawi/selection.json', encoding='utf8'))
    rows = []
    for g in sel:
        parts = []
        for e in g['rows']:
            r = H[e['i']]; assert r[1].startswith(e['prefix']) and r[4] == e['book'], ('selection no longer matches the source', e)
            parts.append(r)
        txts = [p[1].split('\t')[0] for p in parts]; labs = [p[1].split('\t')[1] for p in parts]
        lab = labs[0]
        for l in labs[1:]:
            m = re.search(r'حديث (\S+)$', l)
            if m and re.search(r'حديث \S+$', lab): lab += '، ' + m.group(1)
        rows.append([parts[0][0], ' '.join(txts) + '\t' + lab, '', '', parts[0][4]])
    CL.publish('nabawi', 'ما عبّره النبي ﷺ', 'generic', {'h': rows}, len(rows), extra={'drawer': True, 'card': 'rule', 'menu': 'ما عبّره النبي ﷺ', 'placeholder': 'اكتب هنا', 'unit': 'حديثاً', 'l1': 'الحديث', 'l2': ''})
    m = json.load(open(f'{ROOT}/content/manifest.json', encoding='utf8')); t = m['tabs']      # right after «أحاديث الرؤيا»
    n = t.pop(next(i for i, x in enumerate(t) if x['id'] == 'nabawi')); t.insert(next(i for i, x in enumerate(t) if x['id'] == 'ruyahadith') + 1, n)
    json.dump(m, open(f'{ROOT}/content/manifest.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(f'{ROOT}/content/manifest.json', 'a').write('\n')
    return rows
if __name__ == '__main__':
    rows = main(); print(len(rows), 'hadith')
