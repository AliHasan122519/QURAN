import { useState, type ReactNode } from 'react';
import type { SourceState } from './SearchPanel';

/** The two sources of the «السنة النبوية» tab. The second one (al-Bukhari) is loaded when it is first chosen. */
export function HadithSources({ main, bukhari, state, load }: { main: ReactNode; bukhari: ReactNode; state: SourceState | undefined; load: () => void }) {
  const [src, setSrc] = useState<'jami' | 'bukhari'>('jami'); const [used, setUsed] = useState(false);
  const pick = (s: 'jami' | 'bukhari') => { setSrc(s); if (s === 'bukhari') { setUsed(true); if (!state || state === 'error') load(); } };
  return (
    <>
      <div className="subsw" role="group" aria-label="مصدر الأحاديث">
        <button type="button" aria-pressed={src === 'jami'} onClick={() => pick('jami')}>الجامع الصغير</button>
        <button type="button" aria-pressed={src === 'bukhari'} onClick={() => pick('bukhari')}>صحيح البخاري</button>
      </div>
      <div hidden={src !== 'jami'}>{main}</div>
      {used && <div hidden={src !== 'bukhari'} data-sub="bukhari">{bukhari}</div>}
    </>
  );
}
