import { useState } from 'react';
import { Layers, Search } from 'lucide-react';
import type { Engine } from '../lib/engine';
import { tashbih, type TGroup } from '../lib/tashbih';

const STEP = 25;
/** «التشبيه»: symbols are typed; for each one the lines «الرمز = ما قيل فيه» with their books. */
export function TashbihPanel({ engine, ready, placeholder = 'اكتب هنا' }: { engine: Engine; ready: boolean; placeholder?: string }) {
  const [q, setQ] = useState(''); const [res, setRes] = useState<TGroup[] | null>(null); const [shown, setShown] = useState<number[]>([]);
  const run = () => { if (!q.trim()) return; const r = tashbih(engine, q); setRes(r); setShown(r.map(() => STEP)); };
  return (
    <div className="space">
      <form className="sform" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <div className="field">
          <Layers size={20} className="field-ic" aria-hidden="true" />
          <label className="sr" htmlFor="q-tsh">{placeholder}</label>
          <input id="q-tsh" value={q} dir="rtl" enterKeyHint="search" autoComplete="off" placeholder={placeholder} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="form-row"><span />
          <button type="submit" className="go" disabled={!q.trim() || !ready}><Search size={16} />ابحث</button>
        </div>
      </form>
      {res && (res.length === 0 ? <div className="soft" role="status">لا توجد نتائج مطابقة.</div> : (
        <div className="space" role="region" aria-label="النتائج" aria-live="polite">
          {res.map((g, gi) => (
            <section className="space" key={gi}>
              <h3 className="group-title">{g.symbol} ({g.lines.length})</h3>
              {g.lines.slice(0, shown[gi] ?? STEP).map((l, i) => (
                <article className="verse-card tsh-line" key={i}>
                  <p dir="rtl" className="ist-text"><b className="ist-el">{g.symbol}</b> = {l.text}</p>
                  <p dir="rtl" className="ist-src">{l.source}</p>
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
