import { useEffect, useMemo, useState } from 'react';
import { Quote, Search } from 'lucide-react';
import { buildHikam, searchHikam, type Hikam } from '../lib/hikam';
import { parseJson } from '../lib/data';
import { FavToggle, PinButton } from './PinButton';
import { usePins } from '../lib/pins';
import type { Saying } from '../lib/hikam';
const sid = (x: Saying) => x.source + '|' + x.text;

const STEP = 25;
/** «الحكم»: a word is typed; the sayings of the great books of wisdom that hold it, and those of its meaning, each with its book. */
export function HikamPanel({ active, load, placeholder = 'اكتب هنا' }: { active: boolean; load: (rel: string) => Promise<ArrayBuffer | null>; placeholder?: string }) {
  const [q, setQ] = useState(''); const [asked, setAsked] = useState(''); const [h, setH] = useState<Hikam | null | undefined>(undefined); const [shown, setShown] = useState(STEP); const { pins, has, toggle } = usePins<Saying>('hikam', sid); const favs = usePins<Saying>('hikam', sid, 'fav'); const [showFav, setShowFav] = useState(false);
  useEffect(() => { if (!active || h !== undefined) return; let dead = false; load('hikam_refs.json').then((b) => { if (!dead) setH(b ? buildHikam(parseJson<{ h: [string, string][] }>(b).h) : null); }).catch(() => !dead && setH(null)); return () => { dead = true; }; }, [active, load, h]);
  const hits = useMemo(() => (h && asked ? searchHikam(h, asked) : []), [h, asked]);
  const run = () => { if (q.trim()) { setAsked(q.trim()); setShown(STEP); } };
  return (
    <div className="space">
      <form className="sform" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <div className="field">
          <Quote size={20} className="field-ic" aria-hidden="true" />
          <label className="sr" htmlFor="q-hikam">{placeholder}</label>
          <input id="q-hikam" name="field-hikam" type="text" autoCorrect="off" autoCapitalize="off" spellCheck={false} data-lpignore="true" data-1p-ignore="true" data-form-type="other" value={q} dir="rtl" enterKeyHint="search" autoComplete="off" placeholder={placeholder} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="form-row"><FavToggle open={showFav} onClick={() => setShowFav((v) => !v)} /><button type="submit" className="go" disabled={!q.trim() || h === undefined}><Search size={16} />ابحث</button></div>
      </form>
      {pins.length > 0 && <div className="space pins" role="region" aria-label="المثبَّت">{pins.map((x) => <article className="verse-card hk-line" key={sid(x)}><p dir="rtl" className="hk-text">«{x.text}»</p><p dir="rtl" className="ist-src">{x.source}</p><PinButton on={true} onClick={() => toggle(x)} fav={favs.has(x)} onFav={() => favs.toggle(x)} /></article>)}</div>}
      {showFav && favs.pins.length > 0 && <div className="space pins favs" role="region" aria-label="المفضلة">{favs.pins.map((x) => <article className="verse-card hk-line" key={sid(x)}><p dir="rtl" className="hk-text">«{x.text}»</p><p dir="rtl" className="ist-src">{x.source}</p><PinButton on={has(x)} onClick={() => toggle(x)} fav={true} onFav={() => favs.toggle(x)} /></article>)}</div>}
      {asked && h && (hits.length === 0 ? <div className="soft" role="status">لا توجد حكم مطابقة.</div> : (
        <div className="space" role="region" aria-label="النتائج" aria-live="polite">
          <div className="stats"><div><span>عدد الحكم: <b>{hits.length}</b></span></div></div>
          {hits.slice(0, shown).map((x, i) => (
            <article className="verse-card hk-line" key={i}>
              <p dir="rtl" className="hk-text">«{x.saying.text}»</p>
              <p dir="rtl" className="ist-src">{x.saying.source}</p>
              <PinButton on={has(x.saying)} onClick={() => toggle(x.saying)} fav={favs.has(x.saying)} onFav={() => favs.toggle(x.saying)} />
            </article>
          ))}
          {hits.length > shown && <button type="button" className="more" onClick={() => setShown((n) => n + STEP)}>عرض المزيد</button>}
        </div>
      ))}
    </div>
  );
}
