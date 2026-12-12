"""Registers the «المفضلة» list of the «المزيد» menu (content/favorites.json). The list holds no text of its own: the app shows what the user saved on the device, tab by tab. usage: python3 -I scripts/build_favorites.py"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content_lib as CL
def main():
    CL.publish('favorites', 'المفضلة', 'generic', {'h': [['المفضلة', '', '', '', '']]}, 1, extra={'drawer': True, 'card': 'favorites', 'menu': 'المفضلة'})
    p = os.path.join(CL.C, 'manifest.json'); m = json.load(open(p, encoding='utf8')); t = m['tabs']
    f = t.pop(next(i for i, x in enumerate(t) if x['id'] == 'favorites')); t.insert(next(i for i, x in enumerate(t) if x['id'] == 'assistant') + 1, f)
    json.dump(m, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(p, 'a').write('\n')
if __name__ == '__main__': main()
