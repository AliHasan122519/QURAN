import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import type { Doc } from '../lib/types';
import { compute, parseTable, type Order } from '../lib/abjad';

/** «حساب الجمل»: the value of what is typed, word by word and letter by letter, in the eastern or the western order of the abjad. */
export function AbjadPanel({ docs, placeholder = 'اكتب هنا' }: { docs: Doc[]; placeholder?: string }) {
  const table = useMemo(() => parseTable(docs), [docs]); const [q, setQ] = useState(''); const [order, setOrder] = useState<Order>('east');
  const r = useMemo(() => compute(q, table, order), [q, table, order]);
  return (
    <div className="space">
      <form className="sform" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <Calculator size={20} className="field-ic" aria-hidden="true" />
          <label className="sr" htmlFor="q-jummal">{placeholder}</label>
          <input id="q-jummal" value={q} dir="rtl" enterKeyHint="done" autoComplete="off" placeholder={placeholder} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="ab-order" role="group" aria-label="ترتيب الحروف">
          <button type="button" className="ab-opt" aria-pressed={order === 'east'} onClick={() => setOrder('east')}>المشرقي</button>
          <button type="button" className="ab-opt" aria-pressed={order === 'west'} onClick={() => setOrder('west')}>المغربي</button>
        </div>
      </form>
      {r.words.length > 0 && (
        <div className="space" role="region" aria-label="النتيجة" aria-live="polite">
          <div className="verse-card ab-total"><span className="ab-total-n" data-testid="ab-total">{r.total}</span></div>
          {r.words.map((w, i) => (
            <div className="verse-card ab-word" key={i}>
              <div className="ab-word-head"><b className="ab-word-t" dir="rtl">{w.text.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')}</b><span className="ab-word-n">{w.sum}</span></div>
              <div className="ab-letters" dir="rtl">{w.letters.map((l, k) => <span className="ab-letter" key={k}><b>{l.ch}</b><i>{l.v}</i></span>)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
