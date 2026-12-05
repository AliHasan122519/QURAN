import { useState } from 'react';
import { Link2, Search } from 'lucide-react';
import type { Engine } from '../lib/engine';
import { connect, type Line } from '../lib/istishhad';

/** «الاستشهاد المترابط»: a scene is typed; each line of the result is «العناصر = النص» with its source. */
export function IstishhadPanel({ engine, ready, placeholder = 'اكتب هنا' }: { engine: Engine; ready: boolean; placeholder?: string }) {
  const [q, setQ] = useState(''); const [res, setRes] = useState<Line[] | null>(null);
  const run = () => { if (q.trim()) setRes(connect(engine, q)); };
  return (
    <div className="space">
      <form className="sform" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <div className="field ist-field">
          <Link2 size={20} className="field-ic" aria-hidden="true" />
          <label className="sr" htmlFor="q-ist">{placeholder}</label>
          <textarea id="q-ist" rows={3} value={q} dir="rtl" placeholder={placeholder} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="form-row"><span />
          <button type="submit" className="go" disabled={!q.trim() || !ready}><Search size={16} />استشهد</button>
        </div>
      </form>
      {res && (res.length === 0 ? <div className="soft" role="status">لا توجد شواهد مطابقة.</div> : (
        <div className="space" role="region" aria-label="النتائج" aria-live="polite">
          {res.map((l, i) => (
            <article className="verse-card ist-line" key={i}>
              <p dir="rtl" className="ist-text"><b className="ist-el">{l.elements.join(' و')}</b> = {l.src === 'quran' ? <span className="quran-text">﴿{l.text}﴾</span> : l.text}</p>
              <p dir="rtl" className="ist-src">{l.source}</p>
            </article>
          ))}
        </div>
      ))}
    </div>
  );
}
