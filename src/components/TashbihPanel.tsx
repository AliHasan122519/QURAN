import { useState } from 'react';
import { Layers, Search } from 'lucide-react';
import { tashbih, splitLine, TITLE, type TGroup } from '../lib/tashbih';
import { FavToggle, PinButton } from './PinButton';
import { usePins } from '../lib/pins';
interface Line { symbol: string; text: string; source: string }
const lid = (x: Line) => x.symbol + '|' + x.source + '|' + x.text;
const LineText = ({ t }: { t: string }) => { const [a, b] = splitLine(t); return <p dir="rtl" className="ist-text"><b className="ist-el">{a}</b> ــ {b}</p>; };

const STEP = 25;
/** «التشبيه»: symbols are typed; for each one the lines «الرمز = ما قيل فيه» with their books. */
export function TashbihPanel({ api, placeholder = 'اكتب هنا' }: { api?: string; placeholder?: string }) {
  const { pins, has, toggle } = usePins<Line>('tashbih', lid); const favs = usePins<Line>('tashbih', lid, 'fav'); const [showFav, setShowFav] = useState(false); const [q, setQ] = useState(''); const [res, setRes] = useState<TGroup[] | null>(null); const [shown, setShown] = useState<number[]>([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState(false);
  const run = async () => { if (!q.trim() || busy) return; setBusy(true); setErr(false); try { if (!api) throw new Error('no api'); const r = await tashbih(api, q); setRes(r); setShown(r.map(() => STEP)); } catch { setRes(null); setErr(true); } finally { setBusy(false); } };
  return (
    <div className="space">
      <form className="sform" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <div className="field">
          <Layers size={20} className="field-ic" aria-hidden="true" />
          <label className="sr" htmlFor="q-tsh">{placeholder}</label>
          <input id="q-tsh" name="field-tashbih" type="text" autoCorrect="off" autoCapitalize="off" spellCheck={false} data-lpignore="true" data-1p-ignore="true" data-form-type="other" value={q} dir="rtl" enterKeyHint="search" autoComplete="off" placeholder={placeholder} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="form-row"><FavToggle open={showFav} onClick={() => setShowFav((v) => !v)} />
          <button type="submit" className="go" disabled={!q.trim() || busy}><Search size={16} />ابحث</button>
        </div>
      </form>
      {pins.length > 0 && <div className="space pins" role="region" aria-label="المثبَّت">{pins.map((l) => <article className="verse-card tsh-line" key={lid(l)}><LineText t={l.text} /><p dir="rtl" className="ist-src">{l.source}</p><PinButton on={true} onClick={() => toggle(l)} fav={favs.has(l)} onFav={() => favs.toggle(l)} /></article>)}</div>}
      {showFav && favs.pins.length > 0 && <div className="space pins favs" role="region" aria-label="المفضلة">{favs.pins.map((l) => <article className="verse-card tsh-line" key={lid(l)}><LineText t={l.text} /><p dir="rtl" className="ist-src">{l.source}</p><PinButton on={has(l)} onClick={() => toggle(l)} fav={true} onFav={() => favs.toggle(l)} /></article>)}</div>}
      {err && <div className="soft" role="status">تعذّر الاتصال.</div>}
      {res && (res.length === 0 ? <div className="soft" role="status">لا توجد نتائج مطابقة.</div> : (
        <div className="space" role="region" aria-label="النتائج" aria-live="polite">
          <h2 className="group-title">{TITLE}</h2>
          {res.map((g, gi) => (
            <section className="space" key={gi}>
              <h3 className="group-title">{g.symbol} ({g.lines.length})</h3>
              {g.lines.slice(0, shown[gi] ?? STEP).map((l, i) => (
                <article className="verse-card tsh-line" key={i}>
                  <LineText t={l.text} />
                  <p dir="rtl" className="ist-src">{l.source}</p>
                  <PinButton on={has({ symbol: g.symbol, text: l.text, source: l.source })} onClick={() => toggle({ symbol: g.symbol, text: l.text, source: l.source })} fav={favs.has({ symbol: g.symbol, text: l.text, source: l.source })} onFav={() => favs.toggle({ symbol: g.symbol, text: l.text, source: l.source })} />
                </article>
              ))}
              {g.lines.length > (shown[gi] ?? STEP) && <button type="button" className="more" onClick={() => setShown((s) => s.map((v, k) => (k === gi ? v + STEP : v)))}>عرض المزيد</button>}
            </section>
          ))}
        </div>
      ))}
    </div>
  );
}
